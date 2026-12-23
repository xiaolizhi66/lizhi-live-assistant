using System;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: System.Reflection.AssemblyTitle("荔枝直播助手")]
[assembly: System.Reflection.AssemblyProduct("荔枝直播助手")]
[assembly: System.Reflection.AssemblyVersion("1.0.0.0")]

namespace Shengban
{
    internal sealed partial class Program : Form
    {
        [DllImport("user32.dll")]
        private static extern bool SetProcessDPIAware();

        [STAThread]
        private static void Main()
        {
            bool first;
            using (var show = new EventWaitHandle(false, EventResetMode.AutoReset, @"Local\ShengbanLiveAssistant.Show"))
            using (var mutex = new Mutex(true, @"Local\ShengbanLiveAssistant", out first))
            {
                if (!first) { show.Set(); return; }
                SetProcessDPIAware();
                // The native speech engine resolves its model files relative to the executable.
                Environment.CurrentDirectory = Application.StartupPath;
                Application.EnableVisualStyles();
                Application.Run(new Program(show));
                NeuralSpeech.Shutdown();
            }
        }

        private const string Home = "https://shengban.local/ui/index.html";
        private readonly WebView2 dashboard = new WebView2 { Dock = DockStyle.Fill };
        private readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = 16000000 };
        private CoreWebView2Environment environment;
        private RoomView room;
        private VoiceActor actor;

        internal Program(EventWaitHandle show)
        {
            Text = "荔枝直播助手";
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            StartPosition = FormStartPosition.CenterScreen;
            var bounds = Screen.PrimaryScreen.WorkingArea;
            float scale = DeviceDpi / 96f;
            ClientSize = new Size(Math.Min((int)(1240 * scale), bounds.Width - 48),
                                  Math.Min((int)(860 * scale), bounds.Height - 80));
            MinimumSize = new Size(650, 550);
            Controls.Add(dashboard);
            InitializeTray(show);
            Shown += Start;
            FormClosed += delegate {
                if (room != null) room.Dispose();
                if (actor != null) { actor.Dispose(); actor = null; }
            };
        }

        private async void Start(object sender, EventArgs args)
        {
            try
            {
                var data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Shengban", "WebView");
                environment = await CoreWebView2Environment.CreateAsync(null, data);
                await dashboard.EnsureCoreWebView2Async(environment);
                var view = dashboard.CoreWebView2;
                view.SetVirtualHostNameToFolderMapping("shengban.local", Path.Combine(Application.StartupPath, "app"),
                    CoreWebView2HostResourceAccessKind.Deny);
                view.Settings.AreDefaultContextMenusEnabled = false;
                view.Settings.AreBrowserAcceleratorKeysEnabled = false;
                view.NavigationStarting += (s, e) => e.Cancel = e.Uri != Home;
                view.NewWindowRequested += (s, e) => e.Handled = true;
                view.WebMessageReceived += Receive;
                // On automatic reconnect the dashboard can receive speech before any user gesture.
                await view.Profile.SetPermissionStateAsync(CoreWebView2PermissionKind.Autoplay, Home, CoreWebView2PermissionState.Allow);
                view.Navigate(Home);
            }
            catch (Exception ex)
            {
                MessageBox.Show("无法打开控制台，请检查 Edge WebView2 运行时和程序文件。\n" + ex.Message);
                ExitApplication();
            }
        }

        private void Send(object message)
        {
            if (!IsDisposed && !Disposing && !dashboard.IsDisposed)
                dashboard.CoreWebView2.PostWebMessageAsJson(json.Serialize(message));
        }

        private async void Receive(object sender, CoreWebView2WebMessageReceivedEventArgs args)
        {
            if (args.Source != Home) return;
            var msg = json.Deserialize<Command>(args.WebMessageAsJson);
            try
            {
                switch (msg.type)
                {
                    case "init":
                        Send(new { type = "voices", resume = Environment.GetCommandLineArgs().Contains("--resume"),
                            actor = VoiceActor.Installed ? new { voices = VoiceActor.Voices, preview = VoiceActor.Preview } : null,
                            preview = NeuralSpeech.Preview, natural = VoiceCatalog.Voices, voices = Speech.Voices.Select(v =>
                            new { id = v.Id, name = v.DisplayName, language = v.Language, gender = v.Gender.ToString() }) });
                        break;
                    case "actor":
                        if (actor != null) { actor.Dispose(); actor = null; }
                        if (!VoiceActor.Installed || !VoiceActor.Voices.ContainsKey(msg.voice)) break;
                        var current = actor = new VoiceActor(msg.lowVram, msg.voice, msg.mood);
                        try { await current.Ready; }
                        catch
                        {
                            if (current != actor) return;
                            actor.Dispose();
                            actor = null;
                            throw;
                        }
                        if (current == actor) Send(new { type = "actorReady" });
                        break;
                    case "pin":
                        TopMost = !TopMost;
                        Send(new { type = "pin", pinned = TopMost });
                        break;
                    case "giftTimer":
                        // Minimized WebView2 windows can throttle JavaScript timers by a full second.
                        await System.Threading.Tasks.Task.Delay(msg.delay == 500 ? 500 : 1100);
                        Send(new { type = "giftTimer", id = msg.id });
                        break;
                    case "speak":
                        if (String.IsNullOrWhiteSpace(msg.text) || msg.text.Length > 400) throw new ArgumentException();
                        float speed = msg.speed >= 0.6f && msg.speed <= 1.6f ? msg.speed : 1f;
                        Action<string> onPcm = null;
                        if (msg.stream && speed == 1f)
                            onPcm = pcm => Send(new { type = "audio", id = msg.id, pcm });
                        var render = actor != null && VoiceActor.Voices.ContainsKey(msg.voice)
                            ? actor.RenderAsync(msg.voice, msg.text, msg.mood, onPcm)
                            : Speech.RenderAsync(msg.text, msg.voice, speed, msg.mood);
                        byte[] audio = await render;
                        if (audio == null) { onPcm(""); break; }
                        Send(new { type = "audio", id = msg.id, nativeRate = Speech.IsNeural(msg.voice),
                            wav = Convert.ToBase64String(audio) });
                        break;
                    case "connect":
                        if (!Regex.IsMatch(msg.room, @"^[0-9]{1,20}$")) throw new ArgumentException();
                        if (room != null) room.Dispose();
                        room = new RoomView(msg.room, Send);
                        Controls.Add(room);
                        await room.OpenAsync(environment);
                        break;
                    case "roomBounds":
                        if (room != null)
                            room.SetViewport(Rectangle.Intersect(ClientRectangle, msg.bounds));
                        break;
                    case "disconnect":
                        if (room != null) room.Dispose();
                        room = null;
                        Send(new { type = "room", status = "closed" });
                        break;
                }
            }
            catch (Exception)
            {
                Send(new { type = "error", command = msg.type, id = msg.id });
            }
        }

        private class Command
        {
            public string type { get; set; }
            public string room { get; set; }
            public Rectangle bounds { get; set; }
            public string text { get; set; }
            public string voice { get; set; }
            public bool lowVram { get; set; }
            public bool stream { get; set; }
            public int delay { get; set; }
            public string mood { get; set; }
            public float speed { get; set; }
            public int id { get; set; }
        }
    }
}
