package com.trainingchamber.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.os.Bundle;

public final class HealthPermissionInfo extends Activity {
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        AlertDialog info = new AlertDialog.Builder(this).setTitle("Cardio and Health Connect")
            .setMessage("Training Chamber reads the workouts you choose, including duration, heart rate, active calories, steps and distance when available. Imported sessions are saved on this phone and included in your fitness backups. Friends cannot see these measurements. You can remove sessions in Training → Cardio and change access in Health Connect.")
            .setPositiveButton("Done",(dialog,which)->finish()).create();
        info.setOnCancelListener(dialog->finish());
        info.show();
    }
}
