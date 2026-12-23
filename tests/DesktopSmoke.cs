using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using Shengban;

class DesktopSmoke
{
    [STAThread]
    static void Main(string[] args)
    {
        Console.OutputEncoding = System.Text.Encoding.UTF8;
        bool fixture = args.Length == 0 || args[0] == "--embedded";
        Environment.SetEnvironmentVariable("WEBVIEW2_USER_DATA_FOLDER",
            Path.GetFullPath(fixture ? "../test-embedded-web" : "../test-web"));
        Application.EnableVisualStyles();
        var show = new System.Threading.AutoResetEvent(false);
        var app = new Shengban.Program(show) { Opacity = 0, ShowInTaskbar = false };
        var web = (WebView2)app.Controls[0];
        app.Shown += async (sender, e) =>
        {
            try
            {
                for (int i = 0; i < 60; i++)
                {
                    await Task.Delay(250);
                    if (web.CoreWebView2 != null && await web.ExecuteScriptAsync("!!document.querySelector('#voice option[value]')") == "true") break;
                }
                web.CoreWebView2.IsMuted = true;
                await web.ExecuteScriptAsync("document.querySelector('#room').value = ''");
                await Task.Delay(500);
                using (var file = File.Create("dashboard.png"))
                    await web.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png, file);
                Console.WriteLine(await web.ExecuteScriptAsync("({width: innerWidth, height: innerHeight, content:document.body.scrollHeight})"));
                if (await web.ExecuteScriptAsync("document.querySelectorAll('#rows .row').length") != "6") throw new Exception("UI did not initialize");
                if (fixture)
                {
                    await TestChatAsync(web, show);
                    await TestPhrasesAsync(web);
                    if (args.Length != 0) return;
                    await web.ExecuteScriptAsync("document.querySelector('#clear').click()");
                }
                await TestVoicesAsync(web);
                var ui = await web.ExecuteScriptAsync(@"(() => {
                    const byId = id => document.getElementById(id);
                    document.querySelector('[aria-label=编辑进场欢迎]').click();
                    const previous = byId('template').value;
                    byId('template').value = '欢迎{昵称}！';
                    byId('editForm').requestSubmit();
                    const saved = document.querySelector('#rows p').textContent;
                    document.querySelector('[aria-label=编辑进场欢迎]').click();
                    byId('template').value = previous;
                    byId('editForm').requestSubmit();
                    byId('master').click();
                    const disabled = document.querySelector('#rows input').disabled;
                    byId('master').click();
                    byId('pads').firstElementChild.click();
                    byId('stop').click();
                    return saved === '欢迎{昵称}！' && disabled && byId('stop').disabled;
                })()");
                if (ui != "true") throw new Exception("Editor, master or stop test failed");
                if (!fixture)
                {
                    string number = args[0];
                    if (!System.Text.RegularExpressions.Regex.IsMatch(number, @"^\d+$")) throw new Exception("Invalid test room");
                    await web.ExecuteScriptAsync(@"window.types = {};
                        import('../live/messages.js').then(({parseRow}) => {
                          window.chrome.webview.addEventListener('message', ({data}) => {
                            if (data.type !== 'reader') return;
                            const line = JSON.parse(data.data);
                            const event = parseRow(line);
                            const type = line.status || event?.kind || 'other';
                            types[type] = (types[type] || 0) + 1;
                          });
                        });");
                    await web.ExecuteScriptAsync("document.querySelector('#room').value='" + number + "';document.querySelector('#connect').click()");
                    await Task.Delay(25000);
                    Console.WriteLine(await web.ExecuteScriptAsync("document.getElementById('connection').textContent"));
                    Console.WriteLine(await web.ExecuteScriptAsync("types"));
                    Console.WriteLine(await web.ExecuteScriptAsync("Array.from(document.querySelectorAll('.log strong')).map(x=>x.textContent)"));
                    await web.ExecuteScriptAsync("document.querySelector('#connect').click()");
                }
            }
            catch (Exception ex) { Console.Error.WriteLine(ex); Environment.ExitCode = 1; }
            finally { app.TrayIcon.ContextMenuStrip.Items[2].PerformClick(); }
        };
        Application.Run(app);
        show.Dispose();
        if (!app.IsDisposed || app.TrayIcon.Visible) throw new Exception("Tray exit left the application running");
        NeuralSpeech.Shutdown();
    }

    static async Task TestVoicesAsync(WebView2 web)
    {
        var initial = await web.ExecuteScriptAsync("document.querySelector('#voice').value");
        var moods = await web.ExecuteScriptAsync(@"(() => {
            const select = document.getElementById('voice');
            const groups = Array.from(select.querySelectorAll('optgroup'), g => g.label);
            const selectMood = mood => document.querySelector('[data-mood=' + mood + ']').click();
            selectMood('warm');
            const saved = JSON.parse(localStorage.getItem('settings-v2')).mood;
            selectMood('auto');
            return saved === 'warm' && ['御姐音','夹子音','可爱音'].every(g => groups.includes(g));
        })()");
        if (moods != "true") throw new Exception("Voice groups or mood selection failed");
        foreach (var voice in VoiceCatalog.Voices)
        {
            await web.ExecuteScriptAsync("document.querySelector('#voice').value='" + voice.id + "';" +
                "document.querySelector('#voice').dispatchEvent(new Event('change'));document.querySelector('#listen').click()");
            for (int i = 0; i < 40; i++)
            {
                await Task.Delay(150);
                if (await web.ExecuteScriptAsync("document.querySelector('#stop').disabled") == "true") break;
            }
            var result = await web.ExecuteScriptAsync("document.querySelector('.log')?.textContent");
            if (!result.Contains("已播报")) throw new Exception("Audio playback failed for " + voice.name);
            Console.WriteLine("Played " + voice.name);
        }
        if (await web.ExecuteScriptAsync("document.querySelectorAll('.log').length") != VoiceCatalog.Voices.Length.ToString())
            throw new Exception("Some previews did not play");
        await web.ExecuteScriptAsync("document.querySelector('#voice').value=" + initial + ";document.querySelector('#voice').dispatchEvent(new Event('change'))");
    }

    // Serve a local fixture to the embedded browser, including its real navigation and reader.
    static async Task TestChatAsync(WebView2 web, System.Threading.EventWaitHandle show)
    {
        var permissions = await web.CoreWebView2.Profile.GetNonDefaultPermissionSettingsAsync();
        if (!permissions.Any(p => p.PermissionKind == CoreWebView2PermissionKind.Autoplay &&
            p.PermissionState == CoreWebView2PermissionState.Allow && p.PermissionOrigin.TrimEnd('/') == "https://shengban.local"))
            throw new Exception("The local dashboard must be able to play before the first click on reconnect");
        if (await web.ExecuteScriptAsync("!!document.getElementById('roomViewport')") != "true")
            throw new Exception("Missing embedded room viewport");
        var app = (Shengban.Program)web.FindForm();
        if (app.Text != "荔枝直播助手" || !app.TrayIcon.Visible || app.TrayIcon.Text != app.Text ||
            await web.ExecuteScriptAsync("document.title === '荔枝直播助手'") != "true")
            throw new Exception("Window, dashboard and tray names must agree");
        WebView2 room = null;
        int navigations = 0;
        app.ControlAdded += (sender, e) =>
        {
            room = (WebView2)e.Control;
            room.CoreWebView2InitializationCompleted += async delegate
            {
                var core = room.CoreWebView2;
                core.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
                core.WebResourceRequested += (s, request) =>
                {
                    var page = Encoding.UTF8.GetBytes("<!doctype html><div class=webcast-chatroom></div>");
                    request.Response = core.Environment.CreateWebResourceResponse(new MemoryStream(page),
                        200, "OK", "Content-Type: text/html; charset=utf-8");
                };
                core.NavigationStarting += delegate { navigations++; };
                await core.AddScriptToExecuteOnDocumentCreatedAsync(@"
                    window.WebSocket = window.MockSocket = class extends EventTarget {
                        constructor(url) { super(); this.url = url; }
                    };");
            };
        };
        await web.ExecuteScriptAsync("document.querySelector('#room').value='123'; document.querySelector('#connect').click()");
        await WaitForAsync(web, "document.querySelector('#connection').textContent === '等待互动'");
        if (room == null || !room.CoreWebView2.IsMuted || Application.OpenForms.Count != 1 || app.Controls[0] != web)
            throw new Exception("Room must open muted behind the dashboard without a popup");
        await web.ExecuteScriptAsync("document.querySelector('#showRoom').click()");
        await Task.Delay(300);
        if (app.Controls[0] != room || room.Top < 50 || room.Width < 450 || room.Bottom >= web.Height)
            throw new Exception("Room not embedded between navigation and player");
        await web.ExecuteScriptAsync("document.querySelector('#guide').click()");
        await Task.Delay(300);
        if (app.Controls[0] != web) throw new Exception("Room covered the help dialog");
        await web.ExecuteScriptAsync("document.querySelector('#help').close()");
        await Task.Delay(300);
        if (app.Controls[0] != room) throw new Exception("Room did not return after closing help");
        await web.ExecuteScriptAsync("document.querySelector('#backToConsole').click()");
        await Task.Delay(300);
        if (app.Controls[0] != web || room.IsDisposed) throw new Exception("Return did not preserve the room");
        // Minimize before the first announcement, with no voice preview to initialize audio.
        app.WindowState = FormWindowState.Minimized;
        await WaitForAsync(web, "document.hidden");
        await room.ExecuteScriptAsync(@"document.querySelector('.webcast-chatroom').innerHTML =
            '<div class=webcast-chatroom___bottom-message><div class=webcast-chatroom___bottom-message-text>风铃 来了</div></div>'");
        await WaitForAsync(web, "document.querySelector('#line').textContent.includes('风铃')");
        app.Close();
        if (app.IsDisposed || app.Visible || room.IsDisposed || web.IsDisposed)
            throw new Exception("Close must hide the window and keep both WebViews alive");
        await web.ExecuteScriptAsync("document.querySelector('#showRoom').click(); document.querySelector('[data-page=scripts]').click()");
        await room.ExecuteScriptAsync(@"document.querySelector('.webcast-chatroom').innerHTML =
            '<div class=webcast-chatroom___item><span class=webcast-chatroom___nickname>星星：</span>' +
            '<span><span>送出了</span>&nbsp;<span>小心心</span>&nbsp;<span>×</span><span>3</span><img alt=小心心></span></div>' +
            '<div class=webcast-chatroom___item><span class=webcast-chatroom___nickname>普通观众：</span>' +
            '<span class=content-with-emoji-text>送出了 小心心 × 3</span></div>'");
        await web.ExecuteScriptAsync("document.querySelector('[data-page=history]').click()");
        await WaitForAsync(web, @"[['进场欢迎','风铃'], ['礼物感谢','星星','3个小心心']].every(parts =>
            Array.from(document.querySelectorAll('.log')).filter(row =>
                parts.every(part => row.textContent.includes(part)) && row.textContent.includes('已播报')).length === 1)");
        if (navigations != 1 || app.Controls[0] != web) throw new Exception("Room reloaded or covered the history");
        if (await web.ExecuteScriptAsync("document.querySelectorAll('.log').length") != "2")
            throw new Exception("Unexpected extra announcement");
        await room.ExecuteScriptAsync(@"document.querySelector('.webcast-chatroom').innerHTML =
            '<div class=webcast-chatroom___item><span class=webcast-chatroom___nickname>小北：</span>' +
            '<span class=webcast-chatroom___follow>关注了 主播</span></div>'");
        await WaitForAsync(web, @"['关注感谢','小北','已播报'].every(part =>
            document.querySelector('.log').textContent.includes(part))");
        // Deliver a social event through the page's mock channel without adding a chat row.
        if (await room.ExecuteScriptAsync(@"(() => {
            if (window.WebSocket.prototype !== window.MockSocket?.prototype) return false;
            const socket = new WebSocket('wss://test.douyin.com/webcast/im/push/v2/');
            const field = (tag, data) => [tag, data.length, ...data];
            const utf8 = text => new TextEncoder().encode(text);
            const social = [...field(18, field(26, utf8('山茶'))), 32, 1];
            const message = [...field(10, utf8('WebcastSocialMessage')), ...field(18, social)];
            const data = Uint8Array.from(field(66, field(10, message))).buffer;
            socket.dispatchEvent(new MessageEvent('message', { data }));
            return true;
        })()") != "true") throw new Exception("Missing mock live channel");
        await WaitForAsync(web, @"['关注感谢','山茶','已播报'].every(part =>
            document.querySelector('.log').textContent.includes(part))");
        if (app.Visible || navigations != 1) throw new Exception("Background announcements reopened the room");
        app.TrayIcon.ContextMenuStrip.Items[0].PerformClick();
        if (!app.Visible || app.WindowState == FormWindowState.Minimized)
            throw new Exception("Tray menu did not restore the minimized window");
        app.Close();
        if (app.Visible) throw new Exception("Closing a restored window should hide it");
        show.Set();
        // WebView visibility may still describe the previous Show() until the next render.
        for (int i = 0; i < 100 && !app.Visible; i++) await Task.Delay(50);
        if (!app.Visible) throw new Exception("Second launch did not show the window");
        await WaitForAsync(web, "!document.hidden");
        if (room.IsDisposed || navigations != 1)
            throw new Exception("Second launch must restore the existing room");
        await web.ExecuteScriptAsync("document.querySelector('[data-page=console]').click(); document.querySelector('#connect').click()");
        await WaitForAsync(web, "document.querySelector('#connection').textContent === '未连接'");
        if (!room.IsDisposed) throw new Exception("Disconnect must release the embedded room");
        Console.WriteLine("Tray hide, background playback, menu and second-launch restore, disconnect passed.");
    }

    static async Task TestPhrasesAsync(WebView2 web)
    {
        var result = await web.ExecuteScriptAsync(@"(() => {
            const byId = id => document.getElementById(id);
            const field = byId('template');
            for (const row of Array.from(byId('rows').children)) {
                const name = row.querySelector('strong').firstChild.textContent;
                const open = () => byId('rows').querySelector('[aria-label=编辑' + name + ']').click();
                open();
                const initial = field.value;
                if (initial.split('\n').length !== 8) return 'missing defaults for ' + name;
                const custom = name === '礼物感谢' ? '谢谢{昵称}的{数量}个{礼物}' : '嗨，{昵称}';
                field.value += '\n' + custom;
                field.setSelectionRange(field.value.length, field.value.length);
                field.dispatchEvent(new Event('input', {bubbles:true}));
                if (name === '礼物感谢' && !byId('example').textContent.includes('谢谢小星星的3个小心心'))
                    return 'wrong gift placeholders';
                byId('editForm').requestSubmit();
                open();
                const saved = field.value;
                field.value = initial;
                byId('editForm').requestSubmit();
                if (saved !== initial + '\n' + custom) return 'failed to save ' + name;
            }
            const edit = () => document.querySelector('#scriptList [aria-label=编辑欢迎大家]').click();
            byId('editQuick').click();
            edit();
            const previous = field.value;
            if (previous.split('\n').length !== 8) return 'missing defaults';
            field.value = '第一句\n第二句\n \n第一句';
            field.setSelectionRange(5, 5);
            field.dispatchEvent(new Event('input', {bubbles:true}));
            byId('preview').click();
            const preview = byId('line').textContent;
            byId('stop').click();
            byId('editForm').requestSubmit();
            const saved = JSON.parse(localStorage.getItem('settings-v2')).rules.hello.lines;
            const picks = [];
            for (let n = 0; n < 3; n++) {
                byId('pads').firstElementChild.click();
                picks.push(byId('line').textContent);
                byId('stop').click();
            }
            edit();
            const reopened = field.value;
            byId('reset').click();
            const reset = field.value;
            byId('editForm').requestSubmit();
            document.querySelector('[data-page=console]').click();
            if (preview !== '第二句') return 'wrong preview';
            if (saved.join('\n') !== '第一句\n第二句' || reopened !== saved.join('\n')) return 'wrong saved lines';
            if (reset !== previous) return 'reset failed';
            return picks.every((s,i) => saved.includes(s) && s !== picks[i-1]) ? 'ok' : 'wrong shortcut rotation';
        })()");
        if (result != "\"ok\"") throw new Exception("Phrase editor or shortcut failed: " + result);
        Console.WriteLine("Phrase editing, selected preview, shortcut rotation and reset passed.");
    }

    static async Task WaitForAsync(WebView2 web, string condition)
    {
        for (int i = 0; i < 300; i++)
        {
            if (await web.ExecuteScriptAsync(condition) == "true") return;
            await Task.Delay(100);
        }
        throw new Exception("Timed out waiting for " + condition);
    }
}
