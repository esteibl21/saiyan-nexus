package com.trainingchamber.app;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.health.connect.*;
import android.health.connect.datatypes.*;
import android.os.OutcomeReceiver;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Comparator;
import java.util.function.ToDoubleFunction;
import java.util.function.Consumer;

import static android.health.connect.HealthPermissions.*;

// Loaded only on Android 14 and later, where Health Connect is built into the OS.
final class CardioHealth {
    static final int PERMISSION_REQUEST = 26;
    private final Activity activity;
    private final HealthConnectManager manager;
    private final Consumer<JSONObject> send;
    private int permissionId;
    private boolean sleepPermission;

    CardioHealth(Activity activity, Consumer<JSONObject> send) {
        this.activity = activity;
        this.manager = activity.getSystemService(HealthConnectManager.class);
        this.send = send;
    }
    boolean granted(String permission) {
        return activity.checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED;
    }
    String status() {
        if (manager == null) return "unavailable";
        return granted(READ_EXERCISE) ? "connected" : "available";
    }
    void request(int id) {
        if (manager == null) { fail(id, "Health Connect is unavailable on this phone."); return; }
        if (permissionId != 0) { fail(id, "Finish the open permission request first."); return; }
        List<String> missing = new ArrayList<>();
        for (String permission : new String[]{READ_EXERCISE, READ_HEART_RATE, READ_ACTIVE_CALORIES_BURNED, READ_DISTANCE, READ_STEPS})
            if (!granted(permission)) missing.add(permission);
        if (missing.isEmpty()) { list(id); return; }
        permissionId = id;
        try { activity.requestPermissions(missing.toArray(new String[0]), PERMISSION_REQUEST); }
        catch (RuntimeException e) { permissionId = 0; fail(id, "Open Health Connect permissions and allow exercise sessions."); }
    }
    void permissionResult() {
        int id = permissionId;
        permissionId = 0;
        boolean sleep = sleepPermission;
        sleepPermission = false;
        if (id != 0) {
            if (sleep) readSleep(id); else list(id);
        }
    }
    String sleepStatus() {
        if (manager == null) return "unavailable";
        return granted(READ_SLEEP) ? "connected" : "available";
    }
    void sleep(int id) {
        if (manager == null) { fail(id,"Health Connect is unavailable."); return; }
        if (granted(READ_SLEEP)) { readSleep(id); return; }
        if (permissionId != 0) { fail(id,"Finish the open permission request first."); return; }
        permissionId = id;
        sleepPermission = true;
        try { activity.requestPermissions(new String[]{READ_SLEEP}, PERMISSION_REQUEST); }
        catch (RuntimeException e) {
            permissionId = 0; sleepPermission = false;
            fail(id,"Open Health Connect permissions and allow sleep.");
        }
    }
    private void readSleep(int id) {
        if (!granted(READ_SLEEP)) { fail(id,"Allow sleep access in Health Connect to import sessions."); return; }
        Instant now = Instant.now();
        sleepPage(id,range(now.minus(Duration.ofDays(28)),now),-1L,new JSONArray());
    }
    private void sleepPage(int id, TimeInstantRangeFilter period, long token, JSONArray rows) {
        ReadRecordsRequestUsingFilters.Builder<SleepSessionRecord> builder =
            new ReadRecordsRequestUsingFilters.Builder<>(SleepSessionRecord.class).setTimeRangeFilter(period).setPageSize(100);
        if (token == -1L) builder.setAscending(false); else builder.setPageToken(token);
        manager.readRecords(builder.build(), activity.getMainExecutor(), receive(id, page -> {
            for (SleepSessionRecord entry : page.getRecords()) {
                String origin = entry.getMetadata().getDataOrigin().getPackageName();
                rows.put(new JSONObject().put("origin",origin).put("source",sourceLabel(origin))
                    .put("id",entry.getMetadata().getId()).put("start",entry.getStartTime().toEpochMilli())
                    .put("end",entry.getEndTime().toEpochMilli())
                    .put("day",entry.getEndTime().atOffset(entry.getEndZoneOffset()).toLocalDate().toString()));
            }
            if (page.getNextPageToken() == -1L) reply(id,"rows",rows);
            else sleepPage(id,period,page.getNextPageToken(),rows);
        }));
    }
    void settings() {
        try { activity.startActivity(new Intent(HealthConnectManager.ACTION_MANAGE_HEALTH_PERMISSIONS)
                .putExtra(Intent.EXTRA_PACKAGE_NAME, activity.getPackageName())); }
        catch (RuntimeException e) { android.widget.Toast.makeText(activity,"Open Health Connect in Android Settings.",android.widget.Toast.LENGTH_LONG).show(); }
    }
    interface Result<T> { void accept(T value) throws JSONException; }
    private <T> OutcomeReceiver<T,HealthConnectException> receive(int id, Result<T> next) {
        return new OutcomeReceiver<T,HealthConnectException>() {
            public void onResult(T result) {
                try { next.accept(result); }
                catch (JSONException | RuntimeException e) { fail(id, "Could not read the health record. Check permissions and try again."); }
            }
            public void onError(HealthConnectException e) { fail(id, "Health Connect could not read the health record. Check permissions and try again."); }
        };
    }
    private <T> OutcomeReceiver<T,HealthConnectException> optional(int id, Runnable skip, Result<T> next) {
        OutcomeReceiver<T,HealthConnectException> success=receive(id,next);
        return new OutcomeReceiver<T,HealthConnectException>(){
            public void onResult(T value){success.onResult(value);}
            public void onError(HealthConnectException error){skip.run();}
        };
    }
    private void reply(int id, String key, Object value) {
        try { send.accept(new JSONObject().put("id",id).put(key,value)); }
        catch (JSONException ignored) { }
    }
    private void fail(int id, String message) { reply(id,"error",message); }
    private boolean allowed(int id) {
        if (manager != null && granted(READ_EXERCISE)) return true;
        fail(id, "Allow Exercise in Health Connect permissions, then try again.");
        return false;
    }
    private TimeInstantRangeFilter range(Instant start, Instant end) {
        return new TimeInstantRangeFilter.Builder().setStartTime(start).setEndTime(end).build();
    }
    void list(int id) {
        if (!allowed(id)) return;
        Instant now = Instant.now();
        readPage(id, range(now.minus(Duration.ofDays(28)),now), -1L, new JSONArray());
    }
    private void readPage(int id, TimeInstantRangeFilter period, long token, JSONArray rows) {
        ReadRecordsRequestUsingFilters.Builder<ExerciseSessionRecord> builder =
            new ReadRecordsRequestUsingFilters.Builder<>(ExerciseSessionRecord.class).setTimeRangeFilter(period).setPageSize(100);
        if (token == -1L) builder.setAscending(false);
        else builder.setPageToken(token);
        manager.readRecords(builder.build(), activity.getMainExecutor(), receive(id, page -> {
            for (ExerciseSessionRecord entry : page.getRecords()) rows.put(summary(entry));
            if (page.getNextPageToken() != -1L) readPage(id,period,page.getNextPageToken(),rows);
            else reply(id,"rows",rows);
        }));
    }
    private String sourceLabel(String source) {
        String label = source;
        try {
            PackageManager pm = activity.getPackageManager();
            label = pm.getApplicationLabel(pm.getApplicationInfo(source,0)).toString();
        } catch (PackageManager.NameNotFoundException ignored) { }
        return label;
    }
    private JSONObject summary(ExerciseSessionRecord entry) throws JSONException {
        String source = entry.getMetadata().getDataOrigin().getPackageName();
        return new JSONObject().put("id",entry.getMetadata().getId()).put("origin",source).put("source",sourceLabel(source))
            .put("title",entry.getTitle() == null ? "" : entry.getTitle().toString())
            .put("modified",entry.getMetadata().getLastModifiedTime().toEpochMilli()).put("type",entry.getExerciseType()).put("start",entry.getStartTime().toEpochMilli())
            .put("end",entry.getEndTime().toEpochMilli());
    }
    void details(int id, String recordId) {
        if (!allowed(id)) return;
        ReadRecordsRequestUsingIds<ExerciseSessionRecord> request =
            new ReadRecordsRequestUsingIds.Builder<>(ExerciseSessionRecord.class).addId(recordId).build();
        manager.readRecords(request, activity.getMainExecutor(), receive(id, page -> {
            if (page.getRecords().isEmpty()) { fail(id,"That workout is no longer available. Refresh the list."); return; }
            ExerciseSessionRecord entry = page.getRecords().get(0);
            JSONObject data = summary(entry);
            metrics(id,entry,data,0);
        }));
    }
    // Health Connect can omit an aggregate for a source outside its daily priority list.
    // A selected exercise can still have its own raw samples. Only use records wholly
    // inside this session, and never add overlapping records together.
    private <T extends IntervalRecord> void sourceTotal(int id, ExerciseSessionRecord session, Class<T> type,
            ToDoubleFunction<T> amount, String key, JSONObject data, Runnable next, long token, List<T> records) {
        ReadRecordsRequestUsingFilters.Builder<T> request=new ReadRecordsRequestUsingFilters.Builder<>(type)
            .setTimeRangeFilter(range(session.getStartTime(),session.getEndTime()))
            .addDataOrigins(session.getMetadata().getDataOrigin());
        if(token!=-1)request.setPageToken(token);
        manager.readRecords(request.build(),activity.getMainExecutor(),optional(id,next,page->{
            for(T r:page.getRecords())if(!r.getStartTime().isBefore(session.getStartTime())
                    && !r.getEndTime().isAfter(session.getEndTime()))records.add(r);
            if(page.getNextPageToken()!=-1){
                sourceTotal(id,session,type,amount,key,data,next,page.getNextPageToken(),records);return;
            }
            records.sort(Comparator.comparing((T r)->r.getMetadata().getLastModifiedTime()).reversed());
            for(T r:records)if(r.getStartTime().equals(session.getStartTime()) && r.getEndTime().equals(session.getEndTime())){
                data.put(key,Math.round(amount.applyAsDouble(r)));next.run();return;
            }
            records.sort(Comparator.comparing((T r)->r.getStartTime()).thenComparing(r->r.getEndTime()));
            Instant lastStart=null,lastEnd=null;double total=0;
            for(T r:records){
                if(r.getStartTime().equals(lastStart) && r.getEndTime().equals(lastEnd))continue;
                if(lastEnd!=null && r.getStartTime().isBefore(lastEnd)){next.run();return;}
                total+=amount.applyAsDouble(r);lastStart=r.getStartTime();lastEnd=r.getEndTime();
            }
            if(!records.isEmpty())data.put(key,Math.round(total));
            next.run();
        }));
    }
    // Match the session's source and time interval so another app's calories or distance
    // cannot be added on top of the watch workout.
    private void metrics(int id, ExerciseSessionRecord session, JSONObject data, int step) {
        TimeInstantRangeFilter period = range(session.getStartTime(),session.getEndTime());
        DataOrigin source = session.getMetadata().getDataOrigin();
        if (step == 0 && granted(READ_HEART_RATE)) {
            manager.aggregate(new AggregateRecordsRequest.Builder<Long>(period).addDataOriginsFilter(source)
                .addAggregationType(HeartRateRecord.BPM_AVG).addAggregationType(HeartRateRecord.BPM_MAX).build(),
                activity.getMainExecutor(),optional(id,()->metrics(id,session,data,1), result -> {
                    data.put("avgHr",result.get(HeartRateRecord.BPM_AVG)); data.put("maxHr",result.get(HeartRateRecord.BPM_MAX));
                    metrics(id,session,data,1);
                }));
        } else if (step == 1 && granted(READ_ACTIVE_CALORIES_BURNED)) {
            manager.aggregate(new AggregateRecordsRequest.Builder<android.health.connect.datatypes.units.Energy>(period)
                .addDataOriginsFilter(source).addAggregationType(ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL).build(),
                activity.getMainExecutor(),optional(id,()->metrics(id,session,data,2), result -> {
                    android.health.connect.datatypes.units.Energy value = result.get(ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL);
                    if(value==null){sourceTotal(id,session,ActiveCaloriesBurnedRecord.class,r->r.getEnergy().getInCalories()/1000.0,"calories",data,()->metrics(id,session,data,2),-1,new ArrayList<>());return;}
                    data.put("calories",Math.round(value.getInCalories()/1000.0));
                    metrics(id,session,data,2);
                }));
        } else if (step == 2 && granted(READ_DISTANCE)) {
            manager.aggregate(new AggregateRecordsRequest.Builder<android.health.connect.datatypes.units.Length>(period)
                .addDataOriginsFilter(source).addAggregationType(DistanceRecord.DISTANCE_TOTAL).build(),
                activity.getMainExecutor(),optional(id,()->metrics(id,session,data,3), result -> {
                    android.health.connect.datatypes.units.Length value = result.get(DistanceRecord.DISTANCE_TOTAL);
                    if(value==null){sourceTotal(id,session,DistanceRecord.class,r->r.getDistance().getInMeters(),"meters",data,()->metrics(id,session,data,3),-1,new ArrayList<>());return;}
                    data.put("meters",value.getInMeters());
                    metrics(id,session,data,3);
                }));
        } else if (step == 3 && granted(READ_STEPS)) {
            manager.aggregate(new AggregateRecordsRequest.Builder<Long>(period)
                .addDataOriginsFilter(source).addAggregationType(StepsRecord.STEPS_COUNT_TOTAL).build(),
                activity.getMainExecutor(),optional(id,()->reply(id,"workout",data), result -> {
                    Long steps=result.get(StepsRecord.STEPS_COUNT_TOTAL);
                    if(steps==null){sourceTotal(id,session,StepsRecord.class,r->r.getCount(),"steps",data,()->reply(id,"workout",data),-1,new ArrayList<>());return;}
                    data.put("steps",steps);
                    reply(id,"workout",data);
                }));
        } else if (step < 3) metrics(id,session,data,step+1);
        else reply(id,"workout",data);
    }
}
