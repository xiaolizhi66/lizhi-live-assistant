using System;

namespace Shengban
{
    internal static class SpeechAudio
    {
        // Process the entire utterance before PCM conversion, including preview generation.
        internal static void Clean(float[] samples, int rate)
        {
            // Remove the slowly moving DC offset and the narrow tones measured at 4.8/9.6 kHz.
            Filter(samples, rate, 50, Math.Sqrt(0.5), true);
            Filter(samples, rate, 4800, 22, false);
            Filter(samples, rate, 9600, 9, false);

            // Use one gain per utterance to keep natural pauses and avoid boosting quiet gaps.
            double power = 0, peak = 0;
            foreach (float sample in samples)
            {
                power += sample * sample;
                peak = Math.Max(peak, Math.Abs(sample));
            }
            if (peak < 0.001) return;
            double rms = Math.Sqrt(power / samples.Length);
            double gain = Math.Min(2.5, Math.Min(0.8 / peak, 0.078 / rms));
            int edge = rate / 200;
            for (int i = 0; i < samples.Length; i++)
            {
                int distance = Math.Min(i, samples.Length - 1 - i);
                samples[i] *= (float)(gain * Math.Min(1.0, (double)distance / edge));
            }
        }

        // Forward and reverse biquad passes cancel phase shift in the speech band.
        private static void Filter(float[] samples, int rate, double hz, double q, bool highPass)
        {
            if (hz >= rate / 2.0) return;
            double w = 2 * Math.PI * hz / rate;
            double c = Math.Cos(w), alpha = Math.Sin(w) / (2 * q);
            double b0 = (highPass ? (1 + c) / 2 : 1) / (1 + alpha);
            double a1 = -2 * c / (1 + alpha), a2 = (1 - alpha) / (1 + alpha);
            double b1 = highPass ? -2 * b0 : a1;
            for (int pass = 0; pass < 2; pass++)
            {
                double z1 = 0, z2 = 0;
                for (int j = 0; j < samples.Length; j++)
                {
                    int i = pass == 0 ? j : samples.Length - 1 - j;
                    double x = samples[i];
                    double y = b0 * x + z1;
                    z1 = b1 * x - a1 * y + z2;
                    z2 = b0 * x - a2 * y;
                    samples[i] = (float)y;
                }
            }
        }
    }
}
