package com.trainingchamber.app;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.ContextWrapper;
import android.content.SharedPreferences;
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
            // Existing owner installations already have this unprefixed 1.4.3 preference.
            check(context.getSharedPreferences("invitation", Context.MODE_PRIVATE).edit()
                .putString("approvedDevice", id).commit(), "legacy approval fixture");
            String grant = approval.issue(id);
            check(approval.activate(grant), "approved phone unlocks");
            check(new DeviceApproval(context).allowed(), "approval persists");
            try {
                approval.issue(other);
                throw new AssertionError("second device issued");
            } catch (IllegalStateException expected) { }
            // Use the same key fingerprint with the second package name. Even identical
            // fingerprints must produce distinct requests and non-interchangeable grants.
            DeviceApproval second = new DeviceApproval(new ContextWrapper(context) {
                @Override public String getPackageName() { return "com.trainingchamber.shared2"; }
                @Override public SharedPreferences getSharedPreferences(String name, int mode) {
                    return context.getSharedPreferences("second-" + name, mode);
                }
            });
            String secondRequest = second.device();
            check(secondRequest.equals("R2-" + id), "second edition request");
            check(!second.allowed() && !second.activate(grant), "first grant rejected by second edition");
            check(!DeviceApproval.validRequest("R3-" + id), "unknown recipient rejected");
            String secondGrant = approval.issue(secondRequest);
            check(!approval.activate(secondGrant), "second grant rejected by first edition");
            check(second.activate(secondGrant) && second.allowed(), "second approved phone unlocks");
            check(approval.allowed(), "first recipient remains active");
            try {
                approval.issue("R2-" + other);
                throw new AssertionError("second edition issued to an additional device");
            } catch (IllegalStateException expected) { }
            check(approval.activate(approval.issue(id)), "first approval can be reissued");
            check(second.activate(approval.issue(secondRequest)), "second approval can be reissued");
            // Rotate only this test installation's device key to represent a forwarded code.
            java.security.KeyStore keys = java.security.KeyStore.getInstance("AndroidKeyStore");
            keys.load(null);
            keys.deleteEntry("chamber-device");
            check(!id.equals(approval.device()), "new installation identity");
            check(!approval.allowed() && !approval.activate(grant), "reject forwarded grant");
            check(!second.allowed() && !second.activate(secondGrant), "reject forwarded second grant");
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
