package com.trainingchamber.app;
import android.content.*;

public final class StepControl extends BroadcastReceiver {
    @Override public void onReceive(Context ctx,Intent intent){
        if("com.trainingchamber.STOP_STEPS".equals(intent.getAction()))PhoneSteps.stop(ctx);
        if(Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction()) && PhoneSteps.prefs(ctx).getBoolean("enabled",false)){
            // A few devices withhold BOOT_COUNT. Their elapsed-time clock still restarts at boot.
            if(android.provider.Settings.Global.getInt(ctx.getContentResolver(),android.provider.Settings.Global.BOOT_COUNT,-1)<0)
                PhoneSteps.prefs(ctx).edit().remove("raw").remove("eventNs").apply();
            try{PhoneSteps.start(ctx);}catch(RuntimeException ignored){PhoneSteps.prefs(ctx).edit().putBoolean("enabled",false).apply();}
        }
    }
}
