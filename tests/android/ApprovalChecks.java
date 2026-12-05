package com.trainingchamber.app;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.os.Bundle;
import java.io.InputStream;

/** Runs in a QA-only package with its own test certificate and isolated device keys. */
public final class ApprovalChecks extends Instrumentation {
    @Override public void onCreate(Bundle args) {
        super.onCreate(args);
        start();
    }

    @Override public void onStart() {
        Bundle result = new Bundle();
        try {
            Context context = getTargetContext();
            DeviceApproval approval = new DeviceApproval(context);
            check(!approval.allowed(), "fresh installation");
            check(!approval.canApprove(), "owner key required");
            String id = approval.device();
            check(id.matches("[0-9A-F]{32}"), "device fingerprint");
            check(!approval.activate("invalid"), "reject malformed grant");
            try (InputStream key = context.getAssets().open("test-owner.p12")) {
                approval.importOwner(key);
            }
            check(approval.canApprove(), "owner key imported");
            String other = id.equals("00000000000000000000000000000000")
                ? "11111111111111111111111111111111" : "00000000000000000000000000000000";
            String grant = approval.issue(id);
            check(approval.activate(grant), "approved phone unlocks");
            check(new DeviceApproval(context).allowed(), "approval persists");
            try {
                approval.issue(other);
                throw new AssertionError("second device issued");
            } catch (IllegalStateException expected) { }
            // Rotate only this test installation's device key to represent a forwarded code.
            java.security.KeyStore keys = java.security.KeyStore.getInstance("AndroidKeyStore");
            keys.load(null);
            keys.deleteEntry("chamber-device");
            check(!id.equals(approval.device()), "new installation identity");
            check(!approval.allowed() && !approval.activate(grant), "reject forwarded grant");
            result.putString("checks", "PASS");
            finish(Activity.RESULT_OK, result);
        } catch (Throwable e) {
            result.putString("checks", e.toString());
            finish(Activity.RESULT_CANCELED, result);
        }
    }

    private static void check(boolean condition, String label) {
        if (!condition) throw new AssertionError(label);
    }
}
