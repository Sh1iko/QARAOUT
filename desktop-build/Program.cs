using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Security.Cryptography;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("QARAOUT")]
[assembly: AssemblyProduct("QARAOUT")]
[assembly: AssemblyDescription("QARAOUT — Арқа-07")]
[assembly: AssemblyVersion("1.2.0.0")]

static class Program
{
    internal static string Home, Content;
    internal static bool Check;
    internal static int Result;

    [STAThread]
    static int Main(string[] args)
    {
        Check = args.Length == 1 && args[0] == "--check";
        Home = Check ? Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "smoke")
            : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "QARAOUT");
        bool first;
        using (var mutex = new Mutex(true, Check ? @"Local\QARAOUT-Check" : @"Local\QARAOUT-Game", out first))
        {
            if (!first) return 0;
            try
            {
                Directory.CreateDirectory(Home);
                Content = Unpack();
                AppDomain.CurrentDomain.AssemblyResolve += ResolveSDK;
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                GameWindow.Launch();
            }
            catch (Exception error) { Report(error); }
            finally { mutex.ReleaseMutex(); }
        }
        return Result;
    }

    static string Unpack()
    {
        using (var data = Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip"))
        using (var sha = SHA256.Create())
        {
            var id = BitConverter.ToString(sha.ComputeHash(data), 0, 10).Replace("-", "");
            var destination = Path.Combine(Home, "Build-" + id);
            if (Directory.Exists(destination)) return destination;
            data.Position = 0;
            string staging = Path.Combine(Home, Guid.NewGuid().ToString("N"));
            using (var archive = new ZipArchive(data, ZipArchiveMode.Read))
                archive.ExtractToDirectory(staging);
            Directory.Move(staging, destination);
            return destination;
        }
    }

    static Assembly ResolveSDK(object sender, ResolveEventArgs args)
    {
        var name = new AssemblyName(args.Name).Name;
        if (name == "Microsoft.Web.WebView2.Core" || name == "Microsoft.Web.WebView2.WinForms")
            return Assembly.LoadFrom(Path.Combine(Content, name + ".dll"));
        return null;
    }

    internal static void Report(Exception error)
    {
        Result = 1;
        if (Check) File.WriteAllText(Path.Combine(Home, "result.txt"), error.ToString());
        else MessageBox.Show("Ойын ашылмады. Microsoft Edge WebView2 Runtime орнатылғанын тексеріңіз.\n\n" +
            error.Message, "QARAOUT", MessageBoxButtons.OK, MessageBoxIcon.Error);
    }
}

sealed class GameWindow : Form
{
    const string Host = "qaraout.example";
    const string StartPage = "https://" + Host + "/index.html";
    readonly WebView2 browser = new WebView2();
    Rectangle previousBounds;
    FormWindowState previousState;

    internal static void Launch()
    {
        CoreWebView2Environment.SetLoaderDllFolderPath(Program.Content);
        using (var game = new GameWindow())
        {
            if (Program.Check)
            {
                // Create native handles but never show the window or touch a player's save.
                var handle = game.Handle;
                var child = game.browser.Handle;
                game.BeginInvoke((Action)game.LoadGame);
                Application.Run();
            }
            else
            {
                game.Shown += delegate { game.LoadGame(); };
                Application.Run(game);
            }
        }
    }

    GameWindow()
    {
        Text = "QARAOUT — Арқа-07";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        BackColor = Color.FromArgb(5, 13, 22);
        MinimumSize = new Size(720, 450);
        ClientSize = new Size(1280, 720);
        if (!Program.Check) WindowState = FormWindowState.Maximized;
        browser.Dock = DockStyle.Fill;
        browser.DefaultBackgroundColor = BackColor;
        browser.AllowExternalDrop = false;
        Controls.Add(browser);
    }

    async void LoadGame()
    {
        try
        {
            var env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(Program.Home, "Profile"));
            if (IsDisposed) return;
            await browser.EnsureCoreWebView2Async(env);
            if (IsDisposed) return;
            var core = browser.CoreWebView2;
            var settings = core.Settings;
            settings.IsStatusBarEnabled = settings.IsZoomControlEnabled = false;
            settings.IsGeneralAutofillEnabled = settings.IsPasswordAutosaveEnabled = false;
            settings.AreDefaultContextMenusEnabled = settings.AreBrowserAcceleratorKeysEnabled = false;
            settings.AreDevToolsEnabled = settings.AreHostObjectsAllowed = settings.IsWebMessageEnabled = false;
            core.PermissionRequested += (s, e) => e.State = CoreWebView2PermissionState.Deny;
            core.DownloadStarting += (s, e) => e.Cancel = true;
            core.FrameNavigationStarting += (s, e) => e.Cancel = true;
            core.NavigationStarting += (s, e) => e.Cancel = e.Uri != StartPage;
            core.NewWindowRequested += OpenCredit;
            core.DocumentTitleChanged += (s, e) => Text = core.DocumentTitle;
            core.ContainsFullScreenElementChanged += (s, e) => Fullscreen(core.ContainsFullScreenElement);
            core.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All,
                CoreWebView2WebResourceRequestSourceKinds.All);
            core.WebResourceRequested += (s, e) =>
            {
                if (!e.Request.Uri.StartsWith("https://" + Host + "/", StringComparison.Ordinal))
                    e.Response = env.CreateWebResourceResponse(Stream.Null, 403, "Offline", "");
            };
            core.SetVirtualHostNameToFolderMapping(Host, Path.Combine(Program.Content, "game"),
                CoreWebView2HostResourceAccessKind.DenyCors);
            if (Program.Check) core.NavigationCompleted += CheckLoaded;
            core.Navigate(StartPage);
            browser.Focus();
        }
        catch (Exception error)
        {
            if (!IsDisposed) Program.Report(error);
            if (Program.Check) Application.ExitThread();
            else if (!IsDisposed) Close();
        }
    }

    static void OpenCredit(object sender, CoreWebView2NewWindowRequestedEventArgs e)
    {
        e.Handled = true;
        Uri link;
        if (!e.IsUserInitiated || !Uri.TryCreate(e.Uri, UriKind.Absolute, out link)
            || link.Scheme != "https" || !link.IsDefaultPort || link.UserInfo.Length != 0
            || (link.Host != "incompetech.com" && link.Host != "creativecommons.org")) return;
        try { Process.Start(new ProcessStartInfo(link.AbsoluteUri) { UseShellExecute = true }); }
        catch (System.ComponentModel.Win32Exception) { }
    }

    void Fullscreen(bool enable)
    {
        if (enable && FormBorderStyle != FormBorderStyle.None)
        {
            var monitor = Screen.FromControl(this);
            previousState = WindowState;
            previousBounds = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.None;
            Bounds = monitor.Bounds;
        }
        else if (!enable && FormBorderStyle == FormBorderStyle.None)
        {
            FormBorderStyle = FormBorderStyle.Sizable;
            Bounds = previousBounds;
            WindowState = previousState;
        }
    }

    async void CheckLoaded(object sender, CoreWebView2NavigationCompletedEventArgs e)
    {
        try
        {
            if (!e.IsSuccess) throw new InvalidOperationException(e.WebErrorStatus.ToString());
            var result = await browser.CoreWebView2.ExecuteScriptAsync(
                "document.querySelector('#menu')!==null && !!document.querySelector('canvas') && " +
                "document.fullscreenEnabled && typeof document.getElementById('audio').onclick==='function' && " +
                "(localStorage.setItem('smoke','ok'),localStorage.getItem('smoke')==='ok') && " +
                "['/station.png','/game.js','/style.css'].every(name => performance.getEntriesByName(location.origin+name).length>0)");
            if (result != "true") throw new InvalidOperationException("Game load check failed: " + result);
            // Hidden views can defer HTMLAudioElement preload. Decode the actual files instead.
            await browser.CoreWebView2.ExecuteScriptAsync(
                "window.audioCheck='pending';const decoder=new OfflineAudioContext(1,1,22050);" +
                "Promise.all(['darkest-child.mp3','qaraout-pursuit-intense.wav','qaraout-station.wav'," +
                "'qaraout-radio.wav','qaraout-floor-creak.wav'].map(async f=>{" +
                "const r=await fetch('./audio/'+f);if(!r.ok) throw Error(f+' '+r.status);" +
                "return (await decoder.decodeAudioData(await r.arrayBuffer())).duration;" +
                "})).then(times=>window.audioCheck=times.every(t=>t>0)).catch(e=>window.audioCheck=e.message);void 0");
            for (int i = 0; i < 40; ++i)
            {
                await System.Threading.Tasks.Task.Delay(125);
                result = await browser.CoreWebView2.ExecuteScriptAsync("window.audioCheck");
                if (result == "true") break;
            }
            if (result != "true") throw new InvalidOperationException("Audio check failed: " + result);
            result = await browser.CoreWebView2.ExecuteScriptAsync(
                "(()=>{const id=s=>document.getElementById(s);" +
                "id('audio').click();id('player').value='Арман';id('start').click();" +
                "if(!id('speech').textContent.includes('Арман'))return 'intro';" +
                "for(let k=0;k<3;k++)id('next').click();" +
                "if(id('game').hidden||!id('veil').hidden||id('map').width<200)return 'game';" +
                "id('radar').click();if(id('legend').hidden)return 'map';id('radar').click();" +
                "id('hold').click();id('resume').click();return id('veil').hidden;})()");
            if (result != "true") throw new InvalidOperationException("Mission check failed: " + result);
            File.WriteAllText(Path.Combine(Program.Home, "result.txt"),
                "OK " + browser.CoreWebView2.Source + " script, canvas, menu, storage, fullscreen, CSS, PNG, five audio files, mission, map, pause");
        }
        catch (Exception error) { Program.Report(error); }
        finally { Application.ExitThread(); }
    }
}
