using System;
using System.Threading;
using System.Windows.Forms;

namespace Shengban
{
    internal sealed partial class Program
    {
        internal readonly NotifyIcon TrayIcon = new NotifyIcon();
        private bool exiting;

        private void InitializeTray(EventWaitHandle show)
        {
            var menu = new ContextMenuStrip();
            menu.Items.Add("打开" + Text, null, (s, e) => RestoreWindow());
            menu.Items.Add(new ToolStripSeparator());
            menu.Items.Add("退出" + Text, null, (s, e) => ExitApplication());
            TrayIcon.Icon = Icon;
            TrayIcon.Text = Text;
            TrayIcon.ContextMenuStrip = menu;
            TrayIcon.MouseDoubleClick += (s, e) => {
                if (e.Button == MouseButtons.Left) RestoreWindow();
            };
            TrayIcon.Visible = true;

            // A second launch requests the existing window, even when it has no taskbar button.
            RegisteredWaitHandle listener = null;
            Shown += delegate {
                var ui = SynchronizationContext.Current;
                listener = ThreadPool.RegisterWaitForSingleObject(show,
                    (state, timedOut) => ui.Post(_ => RestoreWindow(), null), null, Timeout.Infinite, false);
            };
            FormClosing += (s, e) => {
                if (exiting || e.CloseReason != CloseReason.UserClosing) return;
                e.Cancel = true;
                Hide();
            };
            FormClosed += delegate {
                if (listener != null) listener.Unregister(null);
                TrayIcon.Visible = false;
                TrayIcon.Dispose();
                menu.Dispose();
            };
        }

        private void RestoreWindow()
        {
            if (exiting || IsDisposed) return;
            Show();
            if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal;
            Activate();
        }

        private void ExitApplication()
        {
            exiting = true;
            Close();
        }
    }
}
