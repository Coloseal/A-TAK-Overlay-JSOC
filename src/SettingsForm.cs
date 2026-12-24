// The settings window. The window itself (title strip, moving, closing) is ordinary Windows; everything inside is one page
// (settings.html, built into the program) shown by the same engine as the map, so it is drawn by the graphics card.
// The page can only ASK for things: every request is checked here against a fixed list before anything happens.
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Globalization;
using System.IO;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

namespace TacOverlay
{
    static class Json
    {
        public static string S(string v)
        {
            StringBuilder b = new StringBuilder("\"");
            foreach (char c in v ?? "")
                if (c == '"' || c == '\\') b.Append('\\').Append(c);
                else if (c < ' ' || c == '<' || c == '>' || c == '&' || c > 126) b.Append("\\u").Append(((int)c).ToString("x4"));
                else b.Append(c);
            return b.Append('"').ToString();
        }
        public static string B(bool v) { return v ? "true" : "false"; }
        public static string A(IEnumerable<string> v) { List<string> l = new List<string>(); foreach (string s in v) l.Add(S(s)); return "[" + string.Join(",", l.ToArray()) + "]"; }
    }

    class SettingsForm : Form
    {
        readonly OverlayForm owner;
        readonly Config cfg;
        public bool QuitRequested;
        public bool MoveLiveRequested;     // "Move it by hand" was pressed: the app minimizes and lets you drag the live view

        readonly Panel head = new Panel(), host = new Panel();
        readonly UiButton close = new UiButton(Ui.Icon.Close);
        CoreWebView2Controller view;
        bool internalNav, pageReady, busy;
        readonly float k;                  // screen scaling
        System.Windows.Forms.Timer fade;
        Updater.Info found; string updateText = "";
        volatile int thumbRun;             // the current round of theme pictures (a new layout or wrap starts a new one)

        public bool PageReady { get { return pageReady; } }
        public CoreWebView2 PageForTest { get { return view != null ? view.CoreWebView2 : null; } }

        public SettingsForm(OverlayForm o, Config c)
        {
            owner = o; cfg = c;
            using (Graphics g = CreateGraphics()) k = Math.Max(1f, g.DpiX / 96f);
            Text = "Tac Map - Settings";
            FormBorderStyle = FormBorderStyle.None; ShowInTaskbar = false; TopMost = true; KeyPreview = true;
            StartPosition = FormStartPosition.Manual; BackColor = Ui.Bg; ForeColor = Ui.Fg; AutoScaleMode = AutoScaleMode.None;
            Rectangle wa = Screen.FromRectangle(owner.Frame).WorkingArea;
            Size = new Size(Math.Min(wa.Width - 20, (int)(1040 * k)), Math.Min(wa.Height - 20, (int)(720 * k)));
            Location = new Point(wa.Left + (wa.Width - Width) / 2, wa.Top + (wa.Height - Height) / 2);

            int hh = (int)(44 * k);
            head.SetBounds(0, 0, Width, hh); head.BackColor = Ui.Bg; head.Paint += PaintHead; head.MouseDown += Drag;
            host.SetBounds(0, hh, Width, Height - hh); host.BackColor = Ui.Bg;
            close.Danger = true; close.TabStop = false; close.SetBounds(Width - (int)(40 * k), (int)(8 * k), (int)(32 * k), (int)(28 * k));
            close.Click += delegate { Close(); };
            head.Controls.Add(close); Controls.Add(head); Controls.Add(host);
            if (cfg.Animate) Opacity = 0;
        }

        protected override CreateParams CreateParams { get { CreateParams cp = base.CreateParams; cp.ClassStyle |= 0x20000; return cp; } }   // a soft shadow round the window

        void Drag(object s, MouseEventArgs e)
        {
            if (e.Button != MouseButtons.Left) return;
            Native.ReleaseCapture();
            Native.SendMessage(Handle, 0x00A1, (IntPtr)2, IntPtr.Zero);
        }

        void PaintHead(object s, PaintEventArgs e)
        {
            Graphics g = e.Graphics; g.SmoothingMode = SmoothingMode.AntiAlias; g.InterpolationMode = InterpolationMode.HighQualityBicubic;
            g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.ClearTypeGridFit;
            try { g.DrawImage(OverlayForm.EmblemPicture, 16 * k, 10 * k, 24 * k, 24 * k); } catch { }
            using (Font f = new Font(Ui.Face, 14f * k, FontStyle.Bold, GraphicsUnit.Pixel)) TextRenderer.DrawText(g, "Tac Map settings", f, new Point((int)(48 * k), (int)(13 * k)), Ui.Fg);
            using (Font f = new Font(Ui.Face, 12f * k, FontStyle.Regular, GraphicsUnit.Pixel)) TextRenderer.DrawText(g, "v" + Updater.Version, f, new Point((int)(172 * k), (int)(15 * k)), Ui.Dim);
        }

        protected override void OnShown(EventArgs e)
        {
            base.OnShown(e);
            Ui.RoundCorners(Handle, false);
            if (!Program.TestMode) { Native.ForceForeground(Handle); }
            if (cfg.Animate)
            {
                fade = new System.Windows.Forms.Timer(); fade.Interval = 15;
                fade.Tick += delegate { Opacity = Math.Min(1.0, Opacity + 0.12); if (Opacity >= 1.0) fade.Stop(); };
                fade.Start();
            }
            LoadPage();
        }

        protected override bool ProcessCmdKey(ref Message msg, Keys keyData)
        {
            if (keyData == Keys.Escape) { Close(); return true; }
            return base.ProcessCmdKey(ref msg, keyData);
        }

        async void LoadPage()
        {
            try
            {
                for (int i = 0; i < 200 && owner.WebEnv == null; i++) await System.Threading.Tasks.Task.Delay(100);   // opened in the first second: the engine is still starting
                if (IsDisposed) return;
                CoreWebView2Controller c = await owner.WebEnv.CreateCoreWebView2ControllerAsync(host.Handle);
                if (IsDisposed) { c.Close(); return; }
                view = c;
                c.DefaultBackgroundColor = Ui.Bg;
                OverlayForm.LockDown(owner.WebEnv, c.CoreWebView2, delegate { bool ok = internalNav; internalNav = false; return ok; });
                c.CoreWebView2.WebMessageReceived += delegate (object s, CoreWebView2WebMessageReceivedEventArgs e)
                {
                    if (!OverlayForm.IsOwnPage(e.Source)) return;
                    string m = null; try { m = e.TryGetWebMessageAsString(); } catch { }
                    if (m != null && m.Length < 6000) BeginInvoke((MethodInvoker)delegate { if (!IsDisposed) Ask(m); });
                };
                c.Bounds = host.ClientRectangle;
                string html;
                using (StreamReader r = new StreamReader(Assembly.GetExecutingAssembly().GetManifestResourceStream("TacOverlay.settings.html"), Encoding.UTF8)) html = r.ReadToEnd();
                internalNav = true;
                c.CoreWebView2.NavigateToString(html);
                if (!Program.TestMode) c.MoveFocus(CoreWebView2MoveFocusReason.Programmatic);
            }
            catch (Exception ex)
            {
                AppLog.Write("settings window: " + ex.Message);
                if (!IsDisposed) { MessageBox.Show(this, "The settings page could not be opened:\r\n" + ex.Message, "Tac Map", MessageBoxButtons.OK, MessageBoxIcon.Warning); Close(); }
            }
        }

        void Post(string json) { try { if (view != null) view.CoreWebView2.PostWebMessageAsJson(json); } catch { } }
        void Toast(string text, bool bad) { Post("{\"toast\":{\"t\":" + Json.S(text) + ",\"bad\":" + Json.B(bad) + "}}"); }

        // ---------- what the page is told ----------
        void SendState()
        {
            StringBuilder b = new StringBuilder("{\"state\":{");
            Action<string, string> P = delegate (string n, string v) { b.Append(b[b.Length - 1] == '{' ? "" : ",").Append(Json.S(n)).Append(':').Append(v); };
            P("v", Json.S(Updater.Version));
            P("layout", Json.S(owner.CurrentLayoutId)); P("theme", Json.S(Themes.Normalize(owner.CurrentTheme))); P("themes", Json.A(Themes.Names)); P("custom", Json.S(Themes.CustomName)); P("hasWrap", Json.B(owner.HasWrap));
            List<string> mons = new List<string>(); Screen[] sc = Screen.AllScreens; int mon = 0;
            for (int i = 0; i < sc.Length; i++)
            {
                mons.Add((i + 1) + ":  " + sc[i].Bounds.Width + " x " + sc[i].Bounds.Height + (sc[i].Primary ? "  (main)" : ""));
                if (string.IsNullOrEmpty(cfg.Monitor) ? sc[i].Primary : sc[i].DeviceName == cfg.Monitor) mon = i;
            }
            P("monitors", Json.A(mons)); P("monitor", mon.ToString()); P("anchor", Json.S(cfg.Anchor));
            P("openSize", cfg.OpenSize.ToString()); P("opacity", cfg.Opacity.ToString()); P("pageWidth", cfg.PageWidth.ToString());
            P("animate", Json.B(cfg.Animate)); P("autostart", Json.B(OverlayForm.IsAutostart())); P("dock", Json.B(cfg.ShowDock)); P("lock", Json.B(cfg.LockMouse));
            P("dockWidth", cfg.DockWidth.ToString()); P("dockPeek", cfg.DockPeek.ToString()); P("dockOpacity", cfg.DockOpacity.ToString()); P("dockRaise", Math.Min(600, owner.GetDockRaise()).ToString());
            P("liveMini", Json.B(owner.LiveMiniOn)); P("livePct", cfg.LivePct.ToString());
            P("panel", Json.B(cfg.ShowPanel)); P("beep", Json.B(cfg.AlertBeep)); P("zulu", Json.B(cfg.Zulu)); P("labels", Json.B(cfg.ShowLabels)); P("inset", Json.B(cfg.LabelInset));
            P("timers", Json.A(Array.ConvertAll(cfg.TimerSecs, delegate (int s) { return OverlayForm.DurationText(s); })));
            P("ads", Json.B(owner.AdBlockOn)); P("https", Json.B(cfg.HttpsOnly)); P("url", Json.S(cfg.Url)); P("blocked", owner.BlockedCount.ToString());
            P("sleep", Json.B(cfg.SleepWhenMinimized)); P("gameOnly", Json.B(cfg.GameOnly)); P("gameVolume", cfg.GameVolume.ToString()); P("gameMuted", Json.B(cfg.GameMuted)); P("gameBest", cfg.GameBest.ToString());
            P("bookmarks", Json.A(cfg.Bookmarks)); P("presets", "[" + string.Join(",", Array.ConvertAll(cfg.Presets, delegate (string s) { return Json.B(s.Length > 0); })) + "]");
            P("pages", "[" + string.Join(",", Array.ConvertAll(cfg.Pages, delegate (string[] pg) { return Json.A(pg); })) + "]");
            P("actions", "[" + string.Join(",", Array.ConvertAll(OverlayForm.ActionList, delegate (string[] a) { return Json.A(a); })) + "]");
            b.Append(",\"keys\":{"); foreach (string n in KeyNames) b.Append(n == KeyNames[0] ? "" : ",").Append(Json.S(n)).Append(':').Append(Json.S(GetKey(cfg, n))); b.Append('}');
            P("update", "{\"text\":" + Json.S(updateText) + ",\"ready\":" + Json.B(found != null) + "}");
            Post(b.Append("}}").ToString());
        }

        // Pictures of the tablet in every theme, made from the real art on a background thread and sent one by one.
        void SendThumbs()
        {
            int mine = ++thumbRun; string layout = owner.CurrentLayoutId;
            Thread t = new Thread(delegate ()
            {
                foreach (string name in Themes.Names)
                {
                    if (mine != thumbRun) return;
                    if (name == Themes.CustomName && !Themes.HasWrap()) continue;
                    string data = null;
                    try { using (Bitmap b = DeviceArt.Thumb(layout, name, 460)) using (MemoryStream ms = new MemoryStream()) { b.Save(ms, ImageFormat.Png); data = Convert.ToBase64String(ms.ToArray()); } }
                    catch (Exception ex) { AppLog.Write("theme picture " + name + ": " + ex.Message); }
                    if (data == null || mine != thumbRun) continue;
                    string json = "{\"thumb\":{\"layout\":" + Json.S(layout) + ",\"name\":" + Json.S(name) + ",\"data\":\"" + data + "\"}}";
                    try { BeginInvoke((MethodInvoker)delegate { if (mine == thumbRun) Post(json); }); } catch { return; }
                }
            });
            t.IsBackground = true; t.Priority = ThreadPriority.BelowNormal; t.Start();
        }

        // ---------- what the page may ask for:  set|name|value   key|name|modifiers|key   act|name|value ----------
        void Ask(string m)
        {
            string[] p = m.Split(new char[] { '|' }, 3);
            string verb = p[0], name = p.Length > 1 ? p[1] : "", val = p.Length > 2 ? p[2] : "";
            if (busy) return;       // a file picker or question is open
            busy = true;
            bool full = true;
            try
            {
                if (verb == "ready") { pageReady = true; SendState(); SendThumbs(); return; }
                if (verb == "set") full = Set(name, val);
                else if (verb == "key") SetKey(name, val);
                else if (verb == "act") Act(name, val);
                else return;
            }
            catch (Exception ex) { AppLog.Write("settings '" + verb + " " + name + "': " + ex); Toast("That didn't work: " + ex.Message, true); }
            finally { busy = false; }
            if (IsDisposed || QuitRequested) return;
            if (full) SendState();
            Post("{\"done\":true}");       // the page sends its next slider step only now, so it can never run ahead
        }

        // returns true when the page needs the whole state again
        bool Set(string name, string val)
        {
            bool on = val == "1"; int n; if (!int.TryParse(val, NumberStyles.AllowLeadingSign, CultureInfo.InvariantCulture, out n)) n = 0;
            switch (name)
            {
                case "layout": owner.SetLayout(val); SendThumbs(); return true;
                case "theme":
                    val = Themes.Normalize(val);
                    if (val == Themes.CustomName && !owner.HasWrap) { PickWrap(); return true; }
                    owner.SetTheme(val); return true;
                case "monitor": if (n >= 0 && n < Screen.AllScreens.Length) owner.SetMonitor(Screen.AllScreens[n].DeviceName); return true;
                case "anchor": if (val == "center" || val == "bottomright" || val == "custom") owner.SetAnchor(val); return true;
                case "openSize": owner.SetOpenSize(n); return false;
                case "opacity": owner.SetOpacity(n); return false;
                case "pageWidth": owner.SetPageWidth(n); return false;
                case "animate": cfg.Animate = on; owner.SaveSoon(); return false;
                case "autostart": OverlayForm.SetAutostart(on); return true;
                case "dock": owner.SetShowDock(on); return false;
                case "lock": owner.SetLockMouse(on); return false;
                case "dockWidth": owner.SetDockWidth(n); return false;
                case "dockPeek": owner.SetDockPeek(n); return false;
                case "dockOpacity": owner.SetDockOpacity(n); return false;
                case "dockRaise": owner.SetDockRaise(Math.Max(0, Math.Min(600, n))); return false;
                case "liveMini": owner.SetLiveMini(on); return false;
                case "livePct": owner.SetLivePct(n); return false;
                case "panel": owner.SetShowPanel(on); return false;
                case "beep": owner.SetAlertBeep(on); return false;
                case "zulu": owner.SetZulu(on); return false;
                case "labels": owner.SetShowLabels(on); return false;
                case "inset": owner.SetLabelInset(on); return false;
                case "timer0": case "timer1": case "timer2": case "timer3":
                    int sec = OverlayForm.ParseDuration(val);
                    if (sec > 0) owner.SetTimerPreset(name[5] - '0', sec); else Toast("Type a time like 5:00 or 1:30:00", true);
                    return true;
                case "ads": owner.SetAdBlock(on); return false;
                case "https": owner.SetHttpsOnly(on); return false;
                case "sleep": owner.SetSleep(on); return false;
                case "gameOnly": owner.SetGameOnly(on); return false;
                case "gameVolume": cfg.GameVolume = Math.Max(0, Math.Min(100, n)); owner.SaveSoon(); return false;
                case "gameMuted": cfg.GameMuted = on; owner.SaveSoon(); return false;
                case "url":
                    string err = owner.SetMapUrl(val);
                    Toast(err ?? "Map address saved", err != null); return true;
                case "bookmarks": SetBookmarks(val); return true;
                case "slot":   // page,button,action
                    string[] q = val.Split(','); int pg, sl;
                    if (q.Length == 3 && int.TryParse(q[0], out pg) && int.TryParse(q[1], out sl) && pg >= 0 && pg < 3 && sl >= 0 && sl < 24)
                        foreach (string[] a in OverlayForm.ActionList) if (a[0] == q[2]) { cfg.Pages[pg][sl] = a[0]; owner.RefreshButtons(); break; }
                    return true;
            }
            return true;
        }

        void SetBookmarks(string val)
        {
            string[] lines = val.Replace("\r", "").Split('\n');
            for (int i = 0; i < 6; i++)
            {
                string ln = i < lines.Length ? lines[i].Trim().Trim('|') : "";
                if (ln.Length > 300) ln = ln.Substring(0, 300);
                if (ln.Length > 0 && ln.IndexOf('|') < 0)
                {   // only an address: use its host as the name
                    string nm = ln; int sl = nm.IndexOf("://"); if (sl >= 0) nm = nm.Substring(sl + 3);
                    int cut = nm.IndexOfAny(new char[] { '/', '?' }); if (cut > 0) nm = nm.Substring(0, cut);
                    ln = nm + "|" + ln;
                }
                cfg.Bookmarks[i] = ln;
            }
            owner.RefreshButtons();
        }

        void Act(string name, string val)
        {
            int n; if (!int.TryParse(val, out n)) n = -1;
            switch (name)
            {
                case "wrap": PickWrap(); break;
                case "moveLive": MoveLiveRequested = true; Close(); break;
                case "dockPreset": if (val == "left" || val == "center" || val == "right") owner.SetDockPreset(val); break;
                case "liveCorner": if (val == "br" || val == "bl" || val == "tr" || val == "tl") owner.SetLiveCorner(val); break;
                case "clearData": owner.ClearBrowsingData(); Toast("Browsing data cleared", false); break;
                case "resetPos": owner.ResetPosition(); Toast("Back to the centre", false); break;
                case "refresh": owner.RefreshPage(); Toast("Page refreshed", false); break;
                case "savePreset": if (n >= 0 && n < 3) { owner.SavePreset(n); Toast("Saved as layout " + (n + 1), false); } break;
                case "applyPreset": if (n >= 0 && n < 3) owner.ApplyPresetFromSettings(n); break;
                case "resetPage": if (n >= 0 && n < 3) { cfg.Pages[n] = Config.DefaultPages()[n]; owner.RefreshButtons(); } break;
                case "resetPages": cfg.Pages = Config.DefaultPages(); owner.RefreshButtons(); break;
                case "resetKeys": { Config d = new Config(); foreach (string k2 in KeyNames) PutKey(k2, GetKey(d, k2)); owner.SaveSoon(); } break;
                case "clearKey": if (Array.IndexOf(KeyNames, name) < 0 && Array.IndexOf(KeyNames, val) >= 3) { PutKey(val, ""); owner.SaveSoon(); } break;
                case "export": owner.ExportSettings(this); break;
                case "import": if (owner.ImportSettings(this)) { QuitRequested = true; Close(); } break;
                case "logs": owner.OpenLogFolder(); break;
                case "safe": if (owner.RestartInSafeMode(this)) { QuitRequested = true; Close(); } break;
                case "checkUpdate": CheckUpdate(); break;
                case "update": if (found != null) { owner.SetUpdate(found); BeginInvoke((MethodInvoker)delegate { owner.RunUpdate(); }); } break;
                case "quit": QuitRequested = true; Close(); break;
                case "close": Close(); break;
            }
        }

        void CheckUpdate()
        {
            updateText = "Checking...";
            string url = cfg.UpdateUrl.Length > 0 ? cfg.UpdateUrl : Updater.DefaultInfoUrl;
            ThreadPool.QueueUserWorkItem(delegate
            {
                Updater.Info i = Updater.Check(url, 5000);
                try
                {
                    BeginInvoke((MethodInvoker)delegate
                    {
                        bool newer = i.Ok && (Updater.IsNewer(i) || Updater.IsRequired(i));
                        found = newer ? i : null;
                        updateText = !i.Ok ? "Couldn't reach GitHub. Check your internet connection." : newer ? "Version " + (i.Latest ?? i.Minimum) + " is available" + (i.Notes.Length > 0 ? ": " + i.Notes : "") : "You have the newest version.";
                        SendState();
                    });
                }
                catch { }
            });
        }

        // Choose a picture and wrap the tablet in it.
        void PickWrap()
        {
            using (OpenFileDialog dlg = new OpenFileDialog())
            {
                dlg.Title = "Pick a picture to wrap the tablet in";
                dlg.Filter = "Pictures (png, jpg, webp, bmp, gif)|*.png;*.jpg;*.jpeg;*.webp;*.bmp;*.gif|All files|*.*";
                dlg.CheckFileExists = true;
                if (dlg.ShowDialog(this) != DialogResult.OK) return;
                string err;
                if (!owner.SetCustomWrap(dlg.FileName, out err)) { Toast(err, true); return; }
            }
            SendThumbs();
        }

        // ---------- shortcuts ----------
        // the first three must always have a key; the rest may be empty (= switched off)
        public static readonly string[] KeyNames = new string[] { "toggle", "size", "opacity", "peek", "notes", "live", "drag", "timer1", "timer2", "stopwatch" };

        static string GetKey(Config c, string n)
        {
            switch (n)
            {
                case "toggle": return c.ToggleKey; case "size": return c.SizeKey; case "opacity": return c.OpacityKey; case "peek": return c.PeekKey; case "notes": return c.NotesKey;
                case "live": return c.LiveKey; case "drag": return c.DragKey; case "timer1": return c.Timer1Key; case "timer2": return c.Timer2Key; default: return c.StopwatchKey;
            }
        }

        void PutKey(string n, string v)
        {
            switch (n)
            {
                case "toggle": cfg.ToggleKey = v; break; case "size": cfg.SizeKey = v; break; case "opacity": cfg.OpacityKey = v; break; case "peek": cfg.PeekKey = v; break; case "notes": cfg.NotesKey = v; break;
                case "live": cfg.LiveKey = v; break; case "drag": cfg.DragKey = v; break; case "timer1": cfg.Timer1Key = v; break; case "timer2": cfg.Timer2Key = v; break; case "stopwatch": cfg.StopwatchKey = v; break;
            }
        }

        // val = "<modifiers>,<Windows key code>"   (1 = Alt, 2 = Ctrl, 4 = Shift)
        void SetKey(string name, string val)
        {
            string[] q = val.Split(','); int mods, vk;
            if (Array.IndexOf(KeyNames, name) < 0 || q.Length != 2 || !int.TryParse(q[0], out mods) || !int.TryParse(q[1], out vk) || mods < 0 || mods > 7 || vk < 8 || vk > 254) return;
            string key = KeyText(mods, vk);
            if (key == null) { Toast("That key can't be used", true); return; }
            foreach (string other in KeyNames)
                if (other != name && string.Equals(GetKey(cfg, other), key, StringComparison.OrdinalIgnoreCase)) { Toast(key + " is already used here for something else", true); return; }
            if (!owner.KeyIsFree(key)) { Toast(key + " is taken by another program", true); return; }
            PutKey(name, key); owner.SaveSoon();
            if (mods == 0 && !(vk >= 0x70 && vk <= 0x87) && !(vk >= 0x21 && vk <= 0x24)) Toast(key + " alone won't reach your game while this app runs", true);
        }

        public static string KeyText(int mods, int vk)
        {
            Keys code = (Keys)vk;
            if (code == Keys.ControlKey || code == Keys.ShiftKey || code == Keys.Menu || code == Keys.LWin || code == Keys.RWin || code == Keys.Escape || (vk >= 0xA0 && vk <= 0xA5) || !Enum.IsDefined(typeof(Keys), code)) return null;
            string n = code == Keys.Oemtilde ? "`" : vk >= '0' && vk <= '9' ? ((char)vk).ToString() : code.ToString();
            return ((mods & 2) != 0 ? "Ctrl+" : "") + ((mods & 1) != 0 ? "Alt+" : "") + ((mods & 4) != 0 ? "Shift+" : "") + n;
        }

        protected override void OnFormClosed(FormClosedEventArgs e)
        {
            thumbRun++;
            if (fade != null) fade.Dispose();
            if (view != null) { try { view.Close(); } catch { } view = null; }
            base.OnFormClosed(e);
        }
    }
}
