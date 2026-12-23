using System;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using Windows.Media.SpeechSynthesis;

namespace Shengban
{
    internal static class Speech
    {
        internal static readonly VoiceInformation[] Voices = SpeechSynthesizer.AllVoices
            .Where(v => v.Language.StartsWith("zh-", StringComparison.OrdinalIgnoreCase))
            .OrderByDescending(v => v.Language == "zh-CN").ToArray();

        internal static bool IsNeural(string voiceId)
        {
            int speaker;
            return int.TryParse(voiceId, out speaker) && VoiceCatalog.Voices.Any(v => v.id == speaker);
        }

        internal static async Task<byte[]> RenderAsync(string text, string voiceId, float speed = 1f, string mood = "original")
        {
            if (IsNeural(voiceId))
            {
                int speaker = int.Parse(voiceId);
                if (!VoiceCatalog.Moods.Contains(mood)) mood = "original";
                string preview = Path.Combine("voices", "previews", VoiceCatalog.Sample(speaker, mood));
                if (speed == 1f && text == NeuralSpeech.Preview && File.Exists(preview)) return File.ReadAllBytes(preview);
                return await NeuralSpeech.RenderAsync(text, speaker, speed, mood);
            }

            var voice = Voices.FirstOrDefault(v => v.Id == voiceId);
            if (voice == null) throw new InvalidOperationException("请在 Windows 语音设置中安装中文语音包。");
            using (var synth = new SpeechSynthesizer())
            {
                synth.Voice = voice;
                using (var audio = await synth.SynthesizeTextToStreamAsync(text))
                using (var input = audio.AsStreamForRead())
                using (var output = new MemoryStream())
                {
                    await input.CopyToAsync(output);
                    return output.ToArray();
                }
            }
        }
    }
}
