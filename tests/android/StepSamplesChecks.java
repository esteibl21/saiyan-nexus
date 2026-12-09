package com.trainingchamber.app;

public final class StepSamplesChecks {
    private static void check(boolean ok) { if (!ok) throw new AssertionError(); }
    public static void main(String[] args) {
        // An existing counter starts at its current reading. Only subsequent steps count.
        check(StepSamples.counterDelta(2001, -1, 8, 8) == 0);
        check(StepSamples.counterDelta(2101, 2001, 8, 8) == 100);
        check(StepSamples.counterDelta(2101, 2101, 8, 8) == 0);
        check(!StepSamples.newer(500, 8, 500, 8));
        check(!StepSamples.newer(480, 8, 500, 8));
        check(StepSamples.newer(12, 9, 500, 8));
        check(StepSamples.counterDelta(3, 2101, 9, 8) == 0);
        check(StepSamples.counterDelta(7, 3, 9, 9) == 4);
        check(StepSamples.counterDelta(1, 70, 9, 9) == 0);
        StepSamples motion = new StepSamples();
        int count = 0;
        for (int i=0; i<200; i++) if (motion.motionStep(0,0,9.81,i*40000000L)) count++;
        check(count == 0);
        for (int i=0; i<1000; i++) {
            double z = i%10==2 || i%10==3 ? 13 : 9.6;
            if (motion.motionStep(0,0,z,(i+200L)*40000000)) count++;
        }
        check(count == 100);
        System.out.println("100 counter steps, 100 simulated motion steps, stationary input, duplicates and reboot passed.");
    }
}
