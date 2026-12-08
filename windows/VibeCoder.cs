using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Вайбкодер: Студия")]
[assembly: AssemblyProduct("Вайбкодер: Студия")]
[assembly: AssemblyDescription("A single-player offline life simulation")]
[assembly: AssemblyCompany("Emoculture")]
[assembly: AssemblyVersion("0.4.0.0")]
[assembly: AssemblyFileVersion("0.4.0.0")]

internal static class Program
{
    [STAThread]
    static int Main(string[] args)
    {
        bool smoke = args.Length == 1 && args[0] == "--smoke-test";
        CoreWebView2Environment.SetLoaderDllFolderPath(AppDomain.CurrentDomain.BaseDirectory);
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        using (var game = new GameWindow(smoke))
        {
            Application.Run(game);
            return game.ExitStatus;
        }
    }
}

internal sealed class GameWindow : Form
{
    private const string Host = "studio.vibecoder.invalid";
    private const string StartUrl = "https://" + Host + "/index.html";
    private const string Creator = "https://github.com/Emoculture";
    private readonly bool smoke;
    private readonly WebView2 web;
    private CoreWebView2Environment env;
    private readonly Timer timer = new Timer();
    internal int ExitStatus { get; private set; }

    internal GameWindow(bool isSmoke)
    {
        smoke = isSmoke;
        ExitStatus = smoke ? 1 : 0;
        Text = "Вайбкодер: Студия";
        BackColor = Color.FromArgb(22, 38, 34);
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        AutoScaleMode = AutoScaleMode.Dpi;
        ClientSize = new Size(1120, 760);
        MinimumSize = new Size(390, 430);
        web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = BackColor };
        web.AllowExternalDrop = false;
        Controls.Add(web);
        Shown += Start;
        timer.Interval = 45000;
        timer.Tick += delegate { Fail("WebView2 did not load within 45 seconds."); };
    }

    private async void Start(object sender, EventArgs args)
    {
        if (smoke) timer.Start();
        try
        {
            var assets = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "assets");
            if (!File.Exists(Path.Combine(assets, "index.html")))
                throw new IOException("Не найдена папка assets рядом с VibeCoder.exe. Распакуйте весь ZIP в одну папку.");
            string profile = smoke ? Path.Combine(Path.GetTempPath(), "VibeCoder-Smoke-" + Guid.NewGuid().ToString("N"))
                : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "VibeCoderStudio", "WebView2");
            env = await CoreWebView2Environment.CreateAsync(null, profile, null);
            if (IsDisposed) return;
            await web.EnsureCoreWebView2Async(env);
            if (IsDisposed) return;
            var core = web.CoreWebView2;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.IsWebMessageEnabled = false;
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.AreBrowserAcceleratorKeysEnabled = false;
            core.Settings.IsZoomControlEnabled = true;
            core.SetVirtualHostNameToFolderMapping(Host, assets, CoreWebView2HostResourceAccessKind.DenyCors);
            core.NavigationStarting += delegate(object s, CoreWebView2NavigationStartingEventArgs e) {
                if (e.Uri == StartUrl || (e.Uri != null && e.Uri.StartsWith(StartUrl + "#", StringComparison.Ordinal))) return;
                e.Cancel = true;
                OpenCreator(e.Uri, e.IsUserInitiated);
            };
            core.NewWindowRequested += delegate(object s, CoreWebView2NewWindowRequestedEventArgs e) {
                e.Handled = true;
                OpenCreator(e.Uri, e.IsUserInitiated);
            };
            core.PermissionRequested += delegate(object s, CoreWebView2PermissionRequestedEventArgs e) {
                e.State = CoreWebView2PermissionState.Deny;
            };
            core.DownloadStarting += delegate(object s, CoreWebView2DownloadStartingEventArgs e) {
                e.Cancel = true;
                e.Handled = true;
            };
            core.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
            core.WebResourceRequested += delegate(object s, CoreWebView2WebResourceRequestedEventArgs e) {
                Uri u;
                if (Uri.TryCreate(e.Request.Uri, UriKind.Absolute, out u) && u.Scheme == "https" &&
                    u.Host == Host && u.IsDefaultPort && u.UserInfo.Length == 0) return;
                e.Response = env.CreateWebResourceResponse(null, 403, "Blocked", "Content-Length: 0");
            };
            core.NavigationCompleted += Loaded;
            core.Navigate(StartUrl);
        }
        catch (WebView2RuntimeNotFoundException)
        {
            Fail("Для запуска нужен Microsoft Edge WebView2 Runtime (Evergreen x64). Ссылка на официальный установщик есть в WINDOWS.txt.");
        }
        catch (Exception ex) { Fail(ex.Message); }
    }

    private void OpenCreator(string url, bool isUserInitiated)
    {
        if (smoke || !isUserInitiated || url != Creator) return;
        try { Process.Start(new ProcessStartInfo(Creator) { UseShellExecute = true }); }
        catch (Exception) { MessageBox.Show(this, Creator, "GitHub автора"); }
    }

    private async void Loaded(object sender, CoreWebView2NavigationCompletedEventArgs args)
    {
        if (!args.IsSuccess)
        {
            if (args.WebErrorStatus != CoreWebView2WebErrorStatus.OperationCanceled)
                Fail("Не удалось открыть интерфейс игры: " + args.WebErrorStatus);
            return;
        }
        if (!smoke) return;
        try
        {
            string result = await web.CoreWebView2.ExecuteScriptAsync(
                "(()=>{const q=s=>document.querySelector(s);localStorage.setItem('__smoke','ok');" +
                "const saved=localStorage.getItem('__smoke')==='ok';localStorage.removeItem('__smoke');" +
                "return location.origin==='https://studio.vibecoder.invalid' && !window.VibeGemini && saved && " +
                "!!q('#room').getContext('2d') && !!q('#panel').childElementCount && !!q('#stats').childElementCount && !!q('#day').textContent.trim();})()");
            if (result != "true") { Fail("Smoke test: game did not render or could not save."); return; }
            ExitStatus = 0;
            timer.Stop();
            Close();
        }
        catch (Exception ex) { Fail(ex.Message); }
    }

    private void Fail(string message)
    {
        if (IsDisposed) return;
        ExitStatus = 1;
        timer.Stop();
        if (!smoke) MessageBox.Show(this, message, "Вайбкодер: Студия", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        Console.Error.WriteLine(message);
        Close();
    }
    protected override void Dispose(bool disposing)
    {
        if (disposing) timer.Dispose();
        base.Dispose(disposing);
    }
}
