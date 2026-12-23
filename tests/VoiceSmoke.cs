using System;
using Shengban;
class VoiceSmoke {
    private const int Rate = 24000;

    private static double Tone(float[] samples, int hz) {
        double real = 0, imaginary = 0;
        for (int i = 0; i < samples.Length; i++) {
            double angle = 2 * Math.PI * hz * i / Rate;
            real += samples[i] * Math.Cos(angle);
            imaginary += samples[i] * Math.Sin(angle);
        }
        return Math.Sqrt(real * real + imaginary * imaginary) / samples.Length;
    }

    private static void CheckNoiseFilter() {
        var samples = new float[Rate];
        for (int i = 0; i < Rate; i++) {
            double t = 2 * Math.PI * i / Rate;
            samples[i] = (float)(0.05 + 0.1 * Math.Sin(1000 * t)
                + 0.02 * Math.Sin(4800 * t) + 0.02 * Math.Sin(9600 * t));
        }
        SpeechAudio.Clean(samples, Rate);
        if (Tone(samples, 1000) < 0.04 || Tone(samples, 4800) > 0.0001 ||
            Tone(samples, 9600) > 0.0001 || Tone(samples, 0) > 0.0001)
            throw new Exception("Noise suppression or speech-band check failed");
        if (samples[0] != 0 || samples[Rate-1] != 0) throw new Exception("Non-zero audio edge");
    }

    static void Main(string[] args) {
        Environment.CurrentDirectory = AppDomain.CurrentDomain.BaseDirectory;
        Console.OutputEncoding = System.Text.Encoding.UTF8;
        CheckNoiseFilter();
        bool samples = args.Length == 1 && args[0] == "--samples";
        var unique = new System.Collections.Generic.HashSet<string>();
        var slots = new System.Collections.Generic.HashSet<int>();
        foreach (var voice in VoiceCatalog.Voices) {
            foreach (var mood in VoiceCatalog.Moods) {
                int slot = VoiceCatalog.Slot(voice.id, mood);
                if (slot < 3 || slot >= 103 || !slots.Add(slot)) throw new Exception("Invalid pack slot");
                string path = "previews/" + VoiceCatalog.Sample(voice.id, mood);
                if (samples) {
                    System.IO.Directory.CreateDirectory(System.IO.Path.GetDirectoryName(path));
                    var wave = NeuralSpeech.RenderAsync(NeuralSpeech.Preview, voice.id, 1f, mood).GetAwaiter().GetResult();
                    System.IO.File.WriteAllBytes(path, wave);
                }
                var bytes = System.IO.File.ReadAllBytes(samples ? path : "voices/" + path);
                if (bytes.Length < 24000 || BitConverter.ToInt32(bytes, 24) != Rate || !unique.Add(Convert.ToBase64String(bytes)))
                    throw new Exception("Invalid or duplicate preview " + path);
                int peak = 0;
                for (int i = 44; i < bytes.Length; i += 2)
                    peak = Math.Max(peak, Math.Abs((int)BitConverter.ToInt16(bytes, i)));
                if (peak < 1000 || peak > 26215) throw new Exception("Invalid peak level for " + path);
            }
            if (!samples) {
                var mood = voice.id % 2 == 0 ? "bright" : "warm";
                var live = Speech.RenderAsync("欢迎小星星来到直播间！", voice.id.ToString(), 1f, mood).GetAwaiter().GetResult();
                if (live.Length < 24000 || BitConverter.ToInt32(live, 24) != Rate)
                    throw new Exception("Invalid live voice " + voice.name);
            }
            Console.WriteLine(voice.name + " OK");
        }
        Console.WriteLine(unique.Count + " unique previews checked.");
        if (samples) return;
        var normal = Speech.RenderAsync(NeuralSpeech.Preview, "52", 1f).GetAwaiter().GetResult();
        var faster = Speech.RenderAsync(NeuralSpeech.Preview, "52", 1.2f).GetAwaiter().GetResult();
        if (faster.Length >= normal.Length || faster.Length < 24000)
            throw new Exception("Changing voice speed must change the synthesized audio");
        foreach (var v in Speech.Voices) {
            var bytes = Speech.RenderAsync("谢谢小星星送来的三朵玫瑰，欢迎来到直播间。",v.Id).GetAwaiter().GetResult();
            if (bytes.Length < 5000 || System.Text.Encoding.ASCII.GetString(bytes,0,4)!="RIFF") throw new Exception("Invalid wave.");
            Console.WriteLine(v.DisplayName+" "+bytes.Length);
        }
    }
}
