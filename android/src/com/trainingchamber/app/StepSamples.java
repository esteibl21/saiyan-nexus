package com.trainingchamber.app;

/** Android sensor event times use the monotonic clock for the current boot. */
final class StepSamples {
    static boolean newer(long timestamp, int boot, long previousTimestamp, int previousBoot) {
        return timestamp >= 0 && (boot != previousBoot || timestamp > previousTimestamp);
    }

    static long counterDelta(long reading, long previous, int boot, int previousBoot) {
        if (boot != previousBoot || previous < 0 || reading < previous) return 0;
        return reading - previous;
    }

    private double gravity;
    private long lastPeak = -1;
    private boolean armed = true;

    boolean motionStep(double x, double y, double z, long time) {
        double magnitude = Math.sqrt(x*x + y*y + z*z);
        if (!Double.isFinite(magnitude)) return false;
        if (gravity == 0) gravity = magnitude;
        gravity += .08 * (magnitude - gravity);
        double peak = magnitude - gravity;
        if (peak < .35) armed = true;
        if (!armed || peak < 1.75 || (lastPeak >= 0 && time - lastPeak < 300000000L)) return false;
        armed = false;
        lastPeak = time;
        return true;
    }
}
