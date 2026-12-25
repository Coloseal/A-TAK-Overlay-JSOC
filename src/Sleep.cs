// Tac Map Overlay - doing nothing while it isn't needed.
//
// Minimized (no live view on screen), the tablet goes to sleep in two steps:
//   1. after a few seconds the page is frozen: its scripts, timers and drawing all stop, but it is still there, so opening
//      the tablet again is instant;
//   2. a little later the whole page engine is shut down: none of its processes are left and all its memory (and graphics
//      memory) is free. That happens after 5 minutes while the game is running, and after 15 seconds when it isn't.
// Opening the tablet starts the engine again on the page you were on. Sound that is still playing keeps the page awake.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

namespace TacOverlay
{
    partial class OverlayForm
    {
        int freezeAfterMs = 3000, unloadInGameMs = 300000, unloadNoGameMs = 15000;
        bool sleepAllowed = !Program.TestMode;     // (tests switch it on when they want it)
        bool engineStarting, freezing, gameRunning = true;
        long neededAt, gameCheckedAt = -100000, freezeRetryAt;
        string sleepUrl;                           // the page to go back to when the engine starts again

        bool EngineNeeded
        {
            get { return open || animating || inSettings || inSizeMove || engineStarting || gameVisible || gameCreating || (LiveShown && !gameHidden); }
        }

        public bool SleepOn { get { return cfg.SleepWhenMinimized; } }
        public void SetSleep(bool on) { cfg.SleepWhenMinimized = on; SaveState(); if (!on) WakeEngine(); }

        // Called from the same slow timer that looks after the minimized tablet.
        void IdleTick()
        {
            long now = Now;
            FreezeGame();
            bool counting = AnyAlert; foreach (Tmr t in tmrs) if (t.Running) counting = true;
            bool asleep = ctl == null && !engineStarting;
            SetInterval(infoTimer, open || animating || counting ? 250 : 1000);
            if (EngineNeeded || !sleepAllowed || !cfg.SleepWhenMinimized) { neededAt = now; SetInterval(dockTimer, 500); return; }

            if (now - gameCheckedAt >= 5000)
            {
                gameCheckedAt = now;
                bool was = gameRunning;
                gameRunning = GameIsRunning();
                if (gameRunning && !was) ScheduleWarmup();   // the game was started: get the open animation ready again
            }
            SetInterval(dockTimer, asleep && !gameRunning ? 2000 : 500);
            if (ctl == null) return;

            long idle = now - neededAt;
            if (idle < freezeAfterMs || freezing) return;
            try { if (ctl.CoreWebView2.IsDocumentPlayingAudio) { neededAt = now; return; } } catch { }   // music in the background: leave it alone
            if (!gameHeld && idle >= (gameRunning ? unloadInGameMs : unloadNoGameMs)) { StopEngine(); return; }
            if (!PageFrozen && now >= freezeRetryAt) FreezePage();
        }

        static void SetInterval(System.Windows.Forms.Timer t, int ms) { if (t != null && t.Interval != ms) t.Interval = ms; }

        bool GameIsRunning()
        {
            try
            {
                string n = cfg.GameProcess;
                if (n.EndsWith(".exe", StringComparison.OrdinalIgnoreCase)) n = n.Substring(0, n.Length - 4);
                Process[] ps = Process.GetProcessesByName(n);
                foreach (Process p in ps) p.Dispose();
                return ps.Length > 0;
            }
            catch { return true; }
        }

        bool PageFrozen { get { try { return ctl != null && ctl.CoreWebView2.IsSuspended; } catch { return false; } } }

        async void FreezePage()
        {
            freezing = true;
            try
            {
                ctl.IsVisible = false;
                SetWebMemory(true);
                if (!await ctl.CoreWebView2.TrySuspendAsync()) freezeRetryAt = Now + 10000;
            }
            catch { freezeRetryAt = Now + 10000; }
            freezing = false;
            if (EngineNeeded) WakeEngine();   // it was opened in the meantime
        }

        // Shut the page engine down completely.
        void StopEngine()
        {
            if (ctl == null || engineStarting) return;
            try
            {
                string s = ctl.CoreWebView2.Source ?? "";
                sleepUrl = s.StartsWith("https://", StringComparison.OrdinalIgnoreCase) || s.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ? s : null;
            }
            catch { sleepUrl = null; }
            DropEngine();
            if (!gameRunning)
            {
                // nobody is playing: the prepared pictures for the open animation can go as well (they are made again when needed)
                if (mips != null) { foreach (Bitmap m in mips) m.Dispose(); mips = null; }
                for (int i = artCaches.Count - 1; i >= 0; i--)
                    if (artCaches[i].W != dockRect.Width) { artCaches[i].B.Dispose(); artCaches.RemoveAt(i); }
            }
            TrimMemory(true);
        }

        void DropEngine()
        {
            DisposeGameView();
            CoreWebView2Controller c = ctl;
            ctl = null; webEnv = null; browserPid = 0;
            homeScriptId = null; adScriptId = null;
            fullscreenEl = false; loadingNow = false;
            if (c != null) try { c.Close(); } catch { }
        }

        // The tablet (or the settings window, the live view, the game) is about to need the page.
        void WakeEngine()
        {
            neededAt = Now;
            SetInterval(infoTimer, 250); SetInterval(dockTimer, 500);
            if (ctl != null) { try { if (ctl.CoreWebView2.IsSuspended) ctl.CoreWebView2.Resume(); } catch { } return; }
            if (engineStarting || webHost == null || !engineOnce) return;
            RestartEngine();
        }

        bool engineOnce;   // the first start (InitWeb) is through

        async void RestartEngine()
        {
            webHost.Note = "LOADING";
            try
            {
                await StartEngine();
                string back = sleepUrl; sleepUrl = null;
                if (back != null) ctl.CoreWebView2.Navigate(back); else NavigateConfigured();
                if (gameVisible) EnsureGameView();
                if (open && !animating)
                {
                    ShowWeb();
                    lastSig = ""; RenderState(true);
                    if (grabbed && !inSettings && !gameVisible && !(notesVisible || toolsVisible)) ctl.MoveFocus(CoreWebView2MoveFocusReason.Programmatic);
                }
                else if (!open && !animating && cfg.LiveMini) ShowLive();
            }
            catch (Exception ex)
            {
                AppLog.Write("starting the page engine again: " + ex);
                webHost.Note = "COULD NOT START THE PAGE - CLOSE AND OPEN THE TABLET TO TRY AGAIN";
            }
        }

        async Task StartEngine()
        {
            engineStarting = true;
            try
            {
                string dataDir = Environment.GetEnvironmentVariable("TACOVERLAY_DATA");   // (tests keep their browser data elsewhere)
                if (string.IsNullOrEmpty(dataDir)) dataDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "TacOverlay");
                CoreWebView2EnvironmentOptions opts = new CoreWebView2EnvironmentOptions();
                try { opts.EnableTrackingPrevention = true; } catch { }
                CoreWebView2Environment env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(dataDir, "WebView2"), opts);
                CoreWebView2Controller c = await env.CreateCoreWebView2ControllerAsync(webHost.Handle);
                c.DefaultBackgroundColor = Color.Black;
                c.IsVisible = false;
                ctl = c;
                try { browserPid = (uint)c.CoreWebView2.BrowserProcessId; } catch { }
                SetupBrowser(env, c.CoreWebView2);   // security rules, ad blocking, address bar (Browser.cs)
                engineOnce = true;
            }
            finally { engineStarting = false; neededAt = Now; }
        }

        // The page engine died by itself: start a fresh one (straight away if the tablet is open, otherwise when it is opened).
        void EngineLost()
        {
            if (ctl == null) return;
            sleepUrl = null;
            if (gameVisible) ShowGame(false);
            DropEngine();
            if (EngineNeeded) WakeEngine();
        }

        // ---------- developer test (--sleeptest <folder>): what does each state cost, and does everything come back? ----------
        public async void RunSleepTest(string dir)
        {
            StringBuilder log = new StringBuilder();
            Action<string> L = delegate (string s) { log.AppendLine(s); try { File.WriteAllText(Path.Combine(dir, "sleeptest.txt"), log.ToString()); } catch { } };
            Func<bool, string> ok = delegate (bool b) { return b ? "PASS  " : "FAIL  "; };
            try
            {
                List<int> pids = new List<int>();
                Func<string, Task> cost = async delegate (string what)
                {
                    try { if (webEnv != null) foreach (CoreWebView2ProcessInfo pi in webEnv.GetProcessInfos()) if (!pids.Contains(pi.ProcessId)) pids.Add(pi.ProcessId); } catch { }
                    double cpuMe = 0, cpuWeb = 0; long memMe = 0, memWeb = 0; int alive = 0; int me = Process.GetCurrentProcess().Id;
                    for (int pass = 0; pass < 2; pass++)
                    {
                        memMe = memWeb = 0; alive = 0; double a = 0, b = 0;
                        foreach (int id in new List<int>(pids) { me })
                            try { using (Process p = Process.GetProcessById(id)) { if (id == me) { a = p.TotalProcessorTime.TotalMilliseconds; memMe = p.PrivateMemorySize64; } else { b += p.TotalProcessorTime.TotalMilliseconds; memWeb += p.PrivateMemorySize64; alive++; } } } catch { }
                        if (pass == 0) { cpuMe = a; cpuWeb = b; await Delay(5000); } else { cpuMe = a - cpuMe; cpuWeb = b - cpuWeb; }
                    }
                    L(string.Format("COST  {0,-34} cpu: app {1,5:0.00}% + page {2,5:0.00}% of one core   memory: app {3,4} MB + page {4,4} MB in {5} processes", what, cpuMe / 50, cpuWeb / 50, memMe >> 20, memWeb >> 20, alive));
                };
                Func<Func<bool>, int, Task<int>> until = async delegate (Func<bool> f, int max) { Stopwatch w = Stopwatch.StartNew(); while (!f() && w.ElapsedMilliseconds < max) await Delay(20); return f() ? (int)w.ElapsedMilliseconds : -1; };

                await until(delegate { return ctl != null && webShown && !animating; }, 20000);
                await WaitLoaded(10000); await Delay(2500);
                await cost("open");
                string url0 = ctl.CoreWebView2.Source;

                sleepAllowed = true; cfg.GameProcess = "TacOverlay";   // "the game is running"
                CloseTablet();
                int t = await until(delegate { return PageFrozen; }, 9000);
                L(ok(t > 0) + "minimized, game running: page frozen after " + t + " ms");
                await Delay(2500); await cost("minimized, frozen (game running)");
                OpenTablet(); t = await until(delegate { return webShown && !animating && !PageFrozen; }, 5000);
                await Delay(300);
                L(ok(t >= 0 && await Eval("1+1") == "2") + "opened from frozen in " + t + " ms, page answers");

                cfg.GameProcess = "ThisProgramDoesNotExist"; unloadNoGameMs = 4500; gameCheckedAt = -100000;
                CloseTablet();
                t = await until(delegate { return ctl == null; }, 15000);
                L(ok(t > 0) + "minimized, game not running: engine shut down after " + t + " ms");
                await Delay(3500);
                int left = 0; foreach (int id in pids) try { using (Process p = Process.GetProcessById(id)) if (p.ProcessName.StartsWith("msedgewebview2")) left++; } catch { }
                L(ok(left == 0) + "page engine processes left: " + left);
                pids.Clear(); await cost("minimized, game not running");
                L(ok(dockTimer.Interval == 2000 && mips == null) + "slow timer and prepared pictures released");

                Stopwatch sw = Stopwatch.StartNew();
                OpenTablet(); await until(delegate { return !animating && open; }, 5000);
                long shown = sw.ElapsedMilliseconds; await Delay(60); Shot(Path.Combine(dir, "s1_waking.png"));
                t = await until(delegate { return ctl != null && webShown && ctl.IsVisible; }, 15000);
                L(ok(t >= 0) + "opened from shut down: tablet up in " + shown + " ms, page engine back in " + sw.ElapsedMilliseconds + " ms");
                await WaitLoaded(10000); await Delay(1500);
                L(ok(ctl.CoreWebView2.Source == url0 && await Eval("document.readyState") == "\"complete\"") + "same page as before");
                Shot(Path.Combine(dir, "s2_awake.png"));

                CloseTablet(); await until(delegate { return ctl == null; }, 15000); await Delay(1500);
                ToggleGame(); bool gr = await GameReady(15000);
                L(ok(gr) + "mini game opened while everything was shut down"); await Delay(800); Shot(Path.Combine(dir, "s3_game.png"));
                await cost("open with the mini game");
                ShowGame(false); await Delay(1500); L(ok(gameCtl == null) + "mini game closed: its view is gone"); await cost("open, mini game closed again");

                ToggleGame(); await GameReady(15000); CloseTablet(); await until(delegate { return GameFrozen && PageFrozen; }, 15000); await Delay(unloadNoGameMs > 8000 ? 2000 : unloadNoGameMs + 1500);
                L(ok(gameHeld && GameFrozen && ctl != null) + "minimized in a game: game frozen and kept, engine not shut down"); await cost("minimized, a game waiting");
                OpenTablet(); await Delay(1500); L(ok(gameVisible && !GameFrozen) + "opened: the game is back"); ShowGame(false); await Delay(500);
                CloseTablet(); await until(delegate { return ctl == null; }, 15000); await Delay(1000);
                SetLiveMini(true); t = await until(delegate { return LiveShown && ctl != null; }, 15000);
                L(ok(t >= 0) + "live view switched on while shut down: back in " + t + " ms");
                await Delay(6500); L(ok(ctl != null && !PageFrozen) + "live view on screen: page stays awake");
                SetLiveMini(false); t = await until(delegate { return ctl == null; }, 15000); L(ok(t >= 0) + "live view off: shut down again");
                await Delay(1000); WakeEngine(); await until(delegate { return ctl != null; }, 15000);
                L(ok(ctl != null && webEnv != null) + "settings can get the engine while minimized");
                tmrs[0].Preset = 1; tmrs[0].Running = true; tmrs[0].EndMs = Now + 1500; await Delay(2700);
                L(ok(tmrs[0].Done) + "a countdown still rings while asleep");
                SetSleep(false); CloseTablet(); await Delay(6500); L(ok(ctl != null && !PageFrozen) + "sleep switched off in the settings: page stays awake");
                L("DONE");
            }
            catch (Exception ex) { L("EXCEPTION " + ex); }
            Quit();
        }
    }
}
