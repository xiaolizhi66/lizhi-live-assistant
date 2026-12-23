using System;
using System.IO;
using System.Text;
using System.Threading.Tasks;
using SherpaOnnx;

namespace Shengban
{
    internal static class NeuralSpeech
    {
        internal const string Preview = "晚上好呀，今天过得怎么样？";

        // Load the model once, on the first request. The same engine serves every speaker.
        private static readonly Lazy<OfflineTts> Engine = new Lazy<OfflineTts>(CreateEngine);
        private static readonly object Gate = new object();
        private static bool closing;

        internal static void Shutdown()
        {
            lock (Gate)
            {
                closing = true;
                if (Engine.IsValueCreated) Engine.Value.Dispose();
            }
        }

        private static OfflineTts CreateEngine()
        {
            var config = Activator.CreateInstance<OfflineTtsConfig>();
            config.Model.NumThreads = 4;
            config.Model.Kokoro.Model = "voices/model.onnx";
            config.Model.Kokoro.Voices = "voices/voices.bin";
            config.Model.Kokoro.Tokens = "voices/tokens.txt";
            config.Model.Kokoro.DataDir = "voices/espeak-ng-data";
            config.Model.Kokoro.DictDir = "voices/dict";
            config.Model.Kokoro.Lexicon = "voices/lexicon-us-en.txt,voices/lexicon-zh.txt";
            config.RuleFsts = "voices/number-zh.fst";
            return new OfflineTts(config);
        }

        internal static Task<byte[]> RenderAsync(string text, int speaker, float speed = 1f, string mood = "original")
        {
            return Task.Run(() =>
            {
                lock (Gate)
                {
                    if (closing) throw new OperationCanceledException();
                    float pace = mood == "bright" ? 1.15f : mood == "warm" ? 1.045f : 1.1f;
                    var options = new OfflineTtsGenerationConfig {
                        Sid = VoiceCatalog.Slot(speaker, mood), Speed = pace * speed,
                        SilenceScale = mood == "bright" ? 0.18f : mood == "warm" ? 0.32f : 0.25f
                    };
                    var audio = Engine.Value.GenerateWithConfig(text, options, null);
                    try
                    {
                        if (audio.NumSamples == 0) throw new InvalidDataException("没有生成可播放的语音");
                        return ToWave(audio.Samples, audio.SampleRate);
                    }
                    finally { audio.Dispose(); }
                }
            });
        }

        // The dashboard plays mono PCM WAV from memory. No viewer text or audio is saved.
        private static byte[] ToWave(float[] samples, int rate)
        {
            SpeechAudio.Clean(samples, rate);
            int bytes = samples.Length * sizeof(short);
            using (var stream = new MemoryStream(44 + bytes))
            using (var writer = new BinaryWriter(stream))
            {
                writer.Write(Encoding.ASCII.GetBytes("RIFF"));
                writer.Write(36 + bytes);
                writer.Write(Encoding.ASCII.GetBytes("WAVEfmt "));
                writer.Write(16);
                writer.Write((short)1);
                writer.Write((short)1);
                writer.Write(rate);
                writer.Write(rate * 2);
                writer.Write((short)2);
                writer.Write((short)16);
                writer.Write(Encoding.ASCII.GetBytes("data"));
                writer.Write(bytes);
                foreach (float sample in samples)
                    writer.Write((short)(Math.Max(-1f, Math.Min(1f, sample)) * short.MaxValue));
                return stream.ToArray();
            }
        }
    }
}
