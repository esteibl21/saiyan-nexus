package com.trainingchamber.app;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.hardware.*;
import android.os.*;
import android.provider.Settings;
import java.time.*;
import org.json.JSONObject;

public final class PhoneSteps extends Service implements SensorEventListener {
    static final String PREFS="phone-steps", CHANNEL="cardio-tracking";
    static final int NOTIFICATION=413, PERMISSION=27;
    private SensorManager manager;
    private Sensor sensor;
    private PowerManager.WakeLock motionLock;
    private SharedPreferences prefs;
    private final StepSamples samples=new StepSamples();
    private int boot;
    private static String day(long millis) {return Instant.ofEpochMilli(millis).atZone(ZoneId.systemDefault()).toLocalDate().toString();}
    static SharedPreferences prefs(Context c) {return c.getSharedPreferences(PREFS,MODE_PRIVATE);}
    static boolean allowed(Context c) {return c.checkSelfPermission(Manifest.permission.ACTIVITY_RECOGNITION)==PackageManager.PERMISSION_GRANTED;}
    private static java.util.List<Sensor> sensors(Context c) {
        java.util.List<Sensor> result=new java.util.ArrayList<>();
        SensorManager m=(SensorManager)c.getSystemService(SENSOR_SERVICE);
        if(m==null)return result;
        for(int type:new int[]{Sensor.TYPE_STEP_COUNTER,Sensor.TYPE_STEP_DETECTOR,Sensor.TYPE_ACCELEROMETER}){
            Sensor s=m.getDefaultSensor(type,true);
            if(s==null)s=m.getDefaultSensor(type);
            if(s!=null)result.add(s);
        }
        return result;
    }
    static void start(Context c) {
        if(!allowed(c)||sensors(c).isEmpty())return;
        c.startForegroundService(new Intent(c,PhoneSteps.class));
    }
    static void stop(Context c) {
        prefs(c).edit().putBoolean("enabled",false).putBoolean("wanted",false).remove("raw").remove("eventNs").apply();
        c.stopService(new Intent(c,PhoneSteps.class));
    }
    static String history(Context context, int count) {
        SharedPreferences saved = prefs(context);
        LocalDate today = LocalDate.now();
        JSONObject result = new JSONObject();
        try {
            if (count == 0) {
                for (java.util.Map.Entry<String, ?> entry : saved.getAll().entrySet()) {
                    if (entry.getKey().startsWith("day/") && entry.getValue() instanceof Long)
                        result.put(entry.getKey().substring(4), entry.getValue());
                }
                return result.toString();
            }
            for (int i = 0; i < Math.min(count, 56); i++) {
                String date = today.minusDays(i).toString();
                String key = "day/" + date;
                if (saved.contains(key)) result.put(date, saved.getLong(key, 0));
            }
        } catch (org.json.JSONException ignored) {}
        return result.toString();
    }
    static String snapshot(Context c) {
        SharedPreferences p=prefs(c);
        try {
            java.util.List<Sensor> available=sensors(c);
            boolean supported=!available.isEmpty(),enabled=supported && allowed(c) && p.getBoolean("enabled",false);
            return new JSONObject().put("supported",supported).put("enabled",enabled).put("allowed",allowed(c))
                .put("estimated",supported && (enabled?p.getInt("source",available.get(0).getType()):available.get(0).getType())==Sensor.TYPE_ACCELEROMETER)
                .put("today",p.getLong("day/"+day(System.currentTimeMillis()),0)).put("total",p.getLong("total",0)).toString();
        } catch(Exception e){return "{}";}
    }
    @Override public void onCreate() {super.onCreate();boot=Settings.Global.getInt(getContentResolver(),Settings.Global.BOOT_COUNT,-1);prefs=prefs(this);manager=(SensorManager)getSystemService(SENSOR_SERVICE);}
    @Override public int onStartCommand(Intent action,int flags,int startId) {
        if(!allowed(this)||!prefs.getBoolean("enabled",false)){stopSelf();return START_NOT_STICKY;}
        NotificationManager nm=getSystemService(NotificationManager.class);
        nm.createNotificationChannel(new NotificationChannel(CHANNEL,"Step tracking",NotificationManager.IMPORTANCE_LOW));
        Intent open=new Intent(this,ChamberActivity.class).setAction("com.trainingchamber.CARDIO").setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent view=PendingIntent.getActivity(this,413,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        PendingIntent off=PendingIntent.getBroadcast(this,414,new Intent(this,StepControl.class).setAction("com.trainingchamber.STOP_STEPS"),PendingIntent.FLAG_IMMUTABLE);
        Notification n=new Notification.Builder(this,CHANNEL).setSmallIcon(android.R.drawable.ic_menu_directions)
            .setContentTitle("Training Chamber is counting steps").setContentText("Open Cardio to see today’s steps.")
            .setContentIntent(view).setOngoing(true).setOnlyAlertOnce(true)
            .addAction(new Notification.Action.Builder(null,"Turn off",off).build()).build();
        startForeground(NOTIFICATION,n);
        if(sensor==null){
            for(Sensor candidate:sensors(this)){
                int delay=candidate.getType()==Sensor.TYPE_ACCELEROMETER?40000:SensorManager.SENSOR_DELAY_NORMAL;
                if(manager.registerListener(this,candidate,delay)){sensor=candidate;break;}
            }
            if(sensor==null){
                prefs.edit().putBoolean("enabled",false).remove("raw").remove("eventNs").apply();stopSelf();return START_NOT_STICKY;
            }
            SharedPreferences.Editor source=prefs.edit();
            if(prefs.getInt("source",sensor.getType())!=sensor.getType())source.remove("raw").remove("eventNs");
            source.putInt("source",sensor.getType()).apply();
            // Accelerometer-only phones need the CPU awake for software step detection.
            // The low-power hardware counter continues accumulating without this lock.
            if(sensor.getType()==Sensor.TYPE_ACCELEROMETER && !sensor.isWakeUpSensor()){
                motionLock=getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"TrainingChamber:MotionSteps");
                motionLock.acquire();
            }
        }
        return START_STICKY;
    }
    @Override public void onSensorChanged(SensorEvent e) {
        if(!prefs.getBoolean("enabled",false))return;
        int previousBoot=prefs.getInt("boot",-2);
        if(!StepSamples.newer(e.timestamp,boot,prefs.getLong("eventNs",-1),previousBoot))return;
        long count,raw=-1;
        if(e.sensor.getType()==Sensor.TYPE_STEP_COUNTER){
            if(!Float.isFinite(e.values[0]) || e.values[0]<0)return;
            raw=(long)e.values[0];
            count=StepSamples.counterDelta(raw,prefs.getLong("raw",-1),boot,previousBoot);
        }else if(e.sensor.getType()==Sensor.TYPE_STEP_DETECTOR){
            if(e.values[0]!=1)return;
            count=1;
        }else{
            if(!samples.motionStep(e.values[0],e.values[1],e.values[2],e.timestamp))return;
            count=1;
        }
        SharedPreferences.Editor update=prefs.edit().putInt("boot",boot).putLong("eventNs",e.timestamp);
        if(raw>=0)update.putLong("raw",raw);
        if(count>0){
            long bootMs=System.currentTimeMillis()-SystemClock.elapsedRealtime();
            String date=day(bootMs+e.timestamp/1000000L);
            update.putLong("day/"+date,prefs.getLong("day/"+date,0)+count).putLong("total",prefs.getLong("total",0)+count);
        }
        update.apply();
    }
    @Override public void onAccuracyChanged(Sensor s,int accuracy){}
    @Override public IBinder onBind(Intent intent){return null;}
    @Override public void onDestroy(){if(manager!=null)manager.unregisterListener(this);if(motionLock!=null && motionLock.isHeld())motionLock.release();super.onDestroy();}
}
