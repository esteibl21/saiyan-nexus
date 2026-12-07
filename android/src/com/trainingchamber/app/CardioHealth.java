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
import java.util.function.Consumer;

import static android.health.connect.HealthPermissions.*;

// Loaded only on Android 14 and later, where Health Connect is built into the OS.
final class CardioHealth {
    static final int PERMISSION_REQUEST = 26;
    private final Activity activity;
    private final HealthConnectManager manager;
    private final Consumer<JSONObject> send;
    private int permissionId;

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
        if (id != 0) list(id);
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
                catch (JSONException | RuntimeException e) { fail(id, "Could not read this workout. Check permissions and try again."); }
            }
            public void onError(HealthConnectException e) { fail(id, "Health Connect could not read the workout. Check permissions and try again."); }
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
    private JSONObject summary(ExerciseSessionRecord entry) throws JSONException {
        String source = entry.getMetadata().getDataOrigin().getPackageName();
        String label = source;
        try {
            PackageManager pm = activity.getPackageManager();
            label = pm.getApplicationLabel(pm.getApplicationInfo(source,0)).toString();
        } catch (PackageManager.NameNotFoundException ignored) { }
        return new JSONObject().put("id",entry.getMetadata().getId()).put("origin",source).put("source",label)
            .put("title",entry.getTitle() == null ? "" : entry.getTitle().toString())
            .put("type",entry.getExerciseType()).put("start",entry.getStartTime().toEpochMilli())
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
    // Match the session's source and time interval so another app's calories or distance
    // cannot be added on top of the watch workout.
    private void metrics(int id, ExerciseSessionRecord session, JSONObject data, int step) {
        TimeInstantRangeFilter period = range(session.getStartTime(),session.getEndTime());
        DataOrigin source = session.getMetadata().getDataOrigin();
        if (step == 0 && granted(READ_HEART_RATE)) {
            manager.aggregate(new AggregateRecordsRequest.Builder<Long>(period).addDataOriginsFilter(source)
                .addAggregationType(HeartRateRecord.BPM_AVG).addAggregationType(HeartRateRecord.BPM_MAX).build(),
                activity.getMainExecutor(),receive(id, result -> {
                    data.put("avgHr",result.get(HeartRateRecord.BPM_AVG)); data.put("maxHr",result.get(HeartRateRecord.BPM_MAX));
                    metrics(id,session,data,1);
                }));
        } else if (step == 1 && granted(READ_ACTIVE_CALORIES_BURNED)) {
            manager.aggregate(new AggregateRecordsRequest.Builder<android.health.connect.datatypes.units.Energy>(period)
                .addDataOriginsFilter(source).addAggregationType(ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL).build(),
                activity.getMainExecutor(),receive(id, result -> {
                    android.health.connect.datatypes.units.Energy value = result.get(ActiveCaloriesBurnedRecord.ACTIVE_CALORIES_TOTAL);
                    if (value != null) data.put("calories",Math.round(value.getInCalories()/1000.0));
                    metrics(id,session,data,2);
                }));
        } else if (step == 2 && granted(READ_DISTANCE)) {
            manager.aggregate(new AggregateRecordsRequest.Builder<android.health.connect.datatypes.units.Length>(period)
                .addDataOriginsFilter(source).addAggregationType(DistanceRecord.DISTANCE_TOTAL).build(),
                activity.getMainExecutor(),receive(id, result -> {
                    android.health.connect.datatypes.units.Length value = result.get(DistanceRecord.DISTANCE_TOTAL);
                    if (value != null) data.put("meters",value.getInMeters());
                    metrics(id,session,data,3);
                }));
        } else if (step == 3 && granted(READ_STEPS)) {
            manager.aggregate(new AggregateRecordsRequest.Builder<Long>(period)
                .addDataOriginsFilter(source).addAggregationType(StepsRecord.STEPS_COUNT_TOTAL).build(),
                activity.getMainExecutor(),receive(id, result -> {
                    data.put("steps",result.get(StepsRecord.STEPS_COUNT_TOTAL));
                    reply(id,"workout",data);
                }));
        } else if (step < 3) metrics(id,session,data,step+1);
        else reply(id,"workout",data);
    }
}
