package com.trainingchamber.app;
import android.content.*;

public final class StepControl extends BroadcastReceiver {
    @Override public void onReceive(Context ctx,Intent intent){
        if("com.trainingchamber.STOP_STEPS".equals(intent.getAction()))PhoneSteps.stop(ctx);
        if(Intent.ACTION_BOOT_COMPLETED.equals(intent.getAction()) && PhoneSteps.prefs(ctx).getBoolean("enabled",false))
            try{PhoneSteps.start(ctx);}catch(RuntimeException ignored){/* Foreground launch retries on next open. */}
    }
}
