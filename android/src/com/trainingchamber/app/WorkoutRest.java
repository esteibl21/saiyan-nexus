package com.trainingchamber.app;

import android.app.*;
import android.content.*;
import android.content.res.AssetFileDescriptor;
import android.media.*;
import android.os.*;
import java.io.File;
import java.io.IOException;

/** Keeps only the currently running set's rest timer alive when the workout is backgrounded. */
public final class WorkoutRest extends Service {
    static String clipKey;
    private static final String CHANNEL = "workout-rest";
    private static final int NOTICE = 418;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private PowerManager.WakeLock lock;
    private MediaPlayer player;
    private AudioFocusRequest focus;

    static boolean schedule(Context context, long remaining, String sound, float volume) {
        if (remaining <= 0 || remaining > 180000 || !(volume > 0)) return false;
        Intent i = new Intent(context, WorkoutRest.class)
            .putExtra("deadline", SystemClock.elapsedRealtime() + remaining)
            .putExtra("sound", sound).putExtra("volume", Math.min(1f, volume));
        try { context.startForegroundService(i); return true; }
        catch (RuntimeException e) { return false; }
    }

    @Override public int onStartCommand(Intent intent, int flags, int startId) {
        clear();
        NotificationManager manager = getSystemService(NotificationManager.class);
        manager.createNotificationChannel(new NotificationChannel(CHANNEL, "Workout rest timer", NotificationManager.IMPORTANCE_LOW));
        long deadline = intent == null ? 0 : intent.getLongExtra("deadline", 0);
        long remaining = Math.max(0, deadline - SystemClock.elapsedRealtime());
        PendingIntent open = PendingIntent.getActivity(this, NOTICE, new Intent(this, ChamberActivity.class)
            .addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_IMMUTABLE);
        Notification notice = new Notification.Builder(this, CHANNEL)
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm).setContentTitle("Workout rest timer")
            .setContentText("Rest between sets").setContentIntent(open).setOnlyAlertOnce(true)
            .setOngoing(true).setUsesChronometer(true).setChronometerCountDown(true)
            .setWhen(System.currentTimeMillis() + remaining).build();
        startForeground(NOTICE, notice);
        if (deadline == 0 || intent == null) { stopSelf(startId); return START_NOT_STICKY; }
        lock = getSystemService(PowerManager.class).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "TrainingChamber:WorkoutRest");
        lock.acquire(remaining + 10000);
        handler.postDelayed(() -> play(intent.getStringExtra("sound"), intent.getFloatExtra("volume", 0), startId), remaining);
        return START_NOT_STICKY;
    }

    private void play(String sound, float volume, int startId) {
        AudioAttributes attrs = new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build();
        try {
            player = new MediaPlayer();
            player.setAudioAttributes(attrs);
            player.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK);
            File clip = new File(getCacheDir(), "workout-rest-clip");
            boolean cached;
            synchronized (WorkoutRest.class) {
                cached = sound != null && sound.equals(clipKey) && clip.isFile();
                if (cached) player.setDataSource(clip.getAbsolutePath());
            }
            if (!cached) {
                String name = "voice".equals(sound) ? "workout-start-voice.wav"
                    : "beep".equals(sound) ? "rest-double-beep.wav" : "rest-chime.wav";
                try (AssetFileDescriptor fd = getAssets().openFd("www/" + name)) {
                    player.setDataSource(fd.getFileDescriptor(), fd.getStartOffset(), fd.getLength());
                }
            }
            player.setVolume(volume, volume);
            player.setOnCompletionListener(p -> stopSelf(startId));
            player.setOnErrorListener((p, what, extra) -> { stopSelf(startId); return true; });
            player.setOnPreparedListener(p -> {
                focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK)
                    .setAudioAttributes(attrs).setOnAudioFocusChangeListener(change -> {
                        if (change == AudioManager.AUDIOFOCUS_LOSS || change == AudioManager.AUDIOFOCUS_LOSS_TRANSIENT) stopSelf(startId);
                    }).build();
                if (getSystemService(AudioManager.class).requestAudioFocus(focus) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED) p.start();
                else stopSelf(startId);
            });
            player.prepareAsync();
        } catch (IOException | RuntimeException e) { stopSelf(startId); }
    }

    private void clear() {
        handler.removeCallbacksAndMessages(null);
        if (player != null) { player.release(); player = null; }
        if (focus != null) { getSystemService(AudioManager.class).abandonAudioFocusRequest(focus); focus = null; }
        if (lock != null && lock.isHeld()) lock.release();
        lock = null;
    }
    @Override public void onDestroy() { clear(); super.onDestroy(); }
    @Override public IBinder onBind(Intent i) { return null; }
}
