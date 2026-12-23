using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

namespace Shengban
{
    // One offline GPU worker per selection. All communication uses anonymous pipes.
    internal sealed class VoiceActor : IDisposable
    {
        internal const string Preview = "哎呀，小星星，你来啦？快来陪我聊会儿天吧。";
        private static readonly string Folder = Path.GetFullPath(Path.Combine(
            AppDomain.CurrentDomain.BaseDirectory, "..", "Shengban-Voice"));
        private static readonly string Python = Path.Combine(Folder, "runtime", "python.exe");
        private static readonly string Script = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "app", "voice", "perform.py");
        internal static readonly Dictionary<string, string> Voices = new JavaScriptSerializer()
            .Deserialize<Dictionary<string, string>>(File.ReadAllText(Path.Combine(Path.GetDirectoryName(Script), "actors.json")));

        internal static bool Installed
        {
            get { return File.Exists(Python) && File.Exists(Script)
                && File.Exists(Path.Combine(Folder, "model", "model.safetensors"))
                && File.Exists(Path.Combine(Folder, "model", "speech_tokenizer", "model.safetensors")); }
        }

        private readonly Process worker;
        private readonly SemaphoreSlim serial = new SemaphoreSlim(1);
        internal readonly Task Ready;

        internal VoiceActor(bool lowVram, string voice, string mood)
        {
            string args = "-I -B -X utf8 -u \"" + Script + "\"" + (lowVram ? " --low-vram" : "");
            if (Voices.ContainsKey(voice) && Array.IndexOf(VoiceCatalog.Moods, mood) >= 0)
                args += " --prime " + voice + " " + mood;
            worker = Process.Start(new ProcessStartInfo(Python, args) {
                WorkingDirectory = Folder, UseShellExecute = false, CreateNoWindow = true,
                RedirectStandardInput = true, RedirectStandardOutput = true, RedirectStandardError = true
            });
            worker.BeginErrorReadLine();
            Ready = StartAsync();
        }

        private async Task StartAsync()
        {
            var line = worker.StandardOutput.ReadLineAsync();
            if (await Task.WhenAny(line, Task.Delay(150000)) != line || await line != "ready")
                throw new InvalidOperationException("本地情感女声未能加载");
        }

        internal async Task<byte[]> RenderAsync(string voice, string text, string mood, Action<string> onPcm)
        {
            if (Array.IndexOf(VoiceCatalog.Moods, mood) < 0) mood = "original";
            if (text == Preview)
                return File.ReadAllBytes(Path.Combine("app", "voice", "preview", voice == "yelan" ? "" : voice, mood + ".wav"));
            await Ready;
            await serial.WaitAsync();
            try
            {
                string input = Convert.ToBase64String(Encoding.UTF8.GetBytes(text));
                string prefix = onPcm == null ? "" : "stream ";
                await worker.StandardInput.WriteLineAsync(prefix + voice + " " + mood + " " + input);
                while (true)
                {
                    string result = await worker.StandardOutput.ReadLineAsync();
                    if (result == null || result == "failed") throw new InvalidDataException("本地情感女声合成失败");
                    if (onPcm == null) return Convert.FromBase64String(result);
                    if (result == "end") return null;
                    if (!result.StartsWith("pcm ")) throw new InvalidDataException("无效的语音数据");
                    onPcm(result.Substring(4));
                }
            }
            finally { serial.Release(); }
        }

        public void Dispose()
        {
            try { if (!worker.HasExited) worker.Kill(); }
            catch (InvalidOperationException) { }
            finally { worker.Dispose(); }
        }
    }
}
