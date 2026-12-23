using System;
using System.Drawing;
using System.IO;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace Shengban
{
    // Room content has a one-way channel. It cannot send commands to the desktop.
    internal sealed class RoomView : WebView2
    {
        private readonly Action<object> send;
        private readonly string url;

        internal RoomView(string number, Action<object> send)
        {
            this.send = send;
            url = "https://live.douyin.com/" + number;
            Size = new Size(1160, 720);
            Enabled = TabStop = false;
        }

        internal void SetViewport(Rectangle area)
        {
            // Keep the page rendered behind the dashboard so the chat reader stays attached.
            if (area.Width <= 0 || area.Height <= 0)
            {
                SendToBack();
                Enabled = TabStop = false;
                return;
            }
            Bounds = area;
            Enabled = TabStop = true;
            BringToFront();
        }

        private bool IsRoom(string address)
        {
            Uri uri;
            return Uri.TryCreate(address, UriKind.Absolute, out uri) &&
                uri.GetLeftPart(UriPartial.Path).TrimEnd('/') == url;
        }

        internal async Task OpenAsync(CoreWebView2Environment environment)
        {
            try
            {
                await EnsureCoreWebView2Async(environment);
                if (IsDisposed) return;
                var view = CoreWebView2;
                view.IsMuted = true;
                view.NewWindowRequested += (s, e) => e.Handled = true;
                view.NavigationStarting += (s, e) =>
                {
                    e.Cancel = !IsRoom(e.Uri);
                    if (!e.Cancel && !IsDisposed) send(new { type = "room", status = "loading" });
                };
                view.NavigationCompleted += CheckRoom;
                view.WebMessageReceived += (s, e) =>
                {
                    if (!IsDisposed && IsRoom(e.Source) && IsRoom(view.Source) && e.WebMessageAsJson.Length < 4096)
                        send(new { type = "reader", data = e.WebMessageAsJson });
                };
                view.ProcessFailed += (s, e) => { if (!IsDisposed) send(new { type = "room", status = "failed" }); };
                var follows = File.ReadAllText(Path.Combine(Application.StartupPath, "app", "live", "follows.js"));
                await view.AddScriptToExecuteOnDocumentCreatedAsync(follows);
                if (!IsDisposed) view.Navigate(url);
            }
            catch (Exception) { if (!IsDisposed) send(new { type = "room", status = "failed" }); }
        }

        private async void CheckRoom(object sender, CoreWebView2NavigationCompletedEventArgs e)
        {
            if (IsDisposed) return;
            try
            {
                if (e.IsSuccess && IsRoom(CoreWebView2.Source))
                {
                    var reader = File.ReadAllText(Path.Combine(Application.StartupPath, "app", "live", "reader.js"));
                    await ExecuteScriptAsync(reader);
                    return;
                }
            }
            catch (Exception) { if (IsDisposed) return; }
            send(new { type = "room", status = "failed" });
        }
    }
}
