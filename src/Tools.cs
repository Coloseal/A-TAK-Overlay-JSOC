// Offline tools panel (bearing / distance between grids, 9-line template, checklist) and the actions that go with the
// pilot-display buttons: mission log, bookmarks, layout presets.
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Diagnostics;
using System.IO;
using System.Text;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;

namespace TacOverlay
{
    // Anything that slides in beside the page (notes pad, tools).
    abstract class SidePanel : Panel
    {
        protected SidePanel() { BackColor = Ui.Bg; DoubleBuffered = true; }
        public abstract void Relayout(int w, int h, double sc);

        // a bright edge on the left, and a rounded well behind every text field
        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            foreach (Control c in Controls)
            {
                if (!c.Visible || !(c is TextBox || c is CheckedListBox)) continue;
                RectangleF r = RectangleF.Inflate(c.Bounds, 4f, 3f);
                using (GraphicsPath p = Ui.Round(r, 6f))
                {
                    using (Brush b = new SolidBrush(c.BackColor)) g.FillPath(b, p);
                    using (Pen pn = new Pen(c.Focused ? Color.FromArgb(170, Ui.Green) : Ui.Line, 1f)) g.DrawPath(pn, p);
                }
            }
            using (LinearGradientBrush b = new LinearGradientBrush(new Rectangle(0, 0, 2, Math.Max(1, Height)), Ui.Green, Color.FromArgb(0, Ui.Green), 90f)) g.FillRectangle(b, 0, 0, 2, Height);
        }

        protected override void OnControlAdded(ControlEventArgs e)
        {
            base.OnControlAdded(e);
            if (!(e.Control is TextBox || e.Control is CheckedListBox)) return;
            e.Control.GotFocus += delegate { Invalidate(); }; e.Control.LostFocus += delegate { Invalidate(); };
            e.Control.VisibleChanged += delegate { Invalidate(); };
        }
    }

    static class FontUtil
    {
        // Give controls a font of this pixel size. A new Font object is made only when the size really changes (WinForms ignores
        // an "equal" font and would keep pointing at the old object - which must not be disposed then).
        public static void Apply(ref Font field, string family, float px, FontStyle style, System.Collections.Generic.IEnumerable<Control> targets)
        {
            if (field != null && Math.Abs(field.Size - px) < 0.01f) return;
            Font old = field;
            field = new Font(family, px, style, GraphicsUnit.Pixel);
            foreach (Control c in targets) c.Font = field;
            if (old != null) old.Dispose();
        }
    }

    class ToolsPanel : SidePanel
    {
        public event Action CloseClicked;
        public event Action EscPressed;
        readonly UiButton[] tabs = new UiButton[3];
        readonly UiButton close = new UiButton(Ui.Icon.Close);
        int tab;
        string clearArmed;
        Font uiFont, boxFont;
        System.Windows.Forms.Timer saveTimer;

        // tab 0: bearing / distance
        readonly Label lFrom = new Label(), lTo = new Label(), lHelp = new Label();
        readonly TextBox tFrom = new TextBox(), tTo = new TextBox(), tRes = new TextBox();
        readonly UiButton bCopyRes = new UiButton();

        // tab 1: 9-line
        static readonly string[] NineLabels = new string[] { "1 IP / BP", "2 HEADING", "3 DISTANCE", "4 TGT ELEV", "5 TGT DESC", "6 TGT LOC", "7 MARK", "8 FRIENDLIES", "9 EGRESS", "REMARKS" };
        readonly Label[] nl = new Label[10];
        readonly TextBox[] nt = new TextBox[10];
        readonly UiButton bCopyNine = new UiButton(), bClearNine = new UiButton();

        // tab 2: checklist
        readonly CheckedListBox chk = new CheckedListBox();
        readonly TextBox edit = new TextBox();
        readonly UiButton bEdit = new UiButton(), bReset = new UiButton();
        bool editing, loadingChk;

        static readonly Color Field = Ui.Field, Fg = Ui.Fg, Green = Ui.Green, Dim = Ui.Dim;

        static string FileFor(string name) { return Path.Combine(NotesPanel.Dir, name); }

        public ToolsPanel()
        {
            string[] names = new string[] { "Bearing", "9-line", "Checklist" };
            for (int i = 0; i < 3; i++)
            {
                UiButton b = tabs[i] = new UiButton(); b.Text = names[i]; b.Tag = i;
                b.Click += delegate (object s, EventArgs e) { SelectTab((int)((Button)s).Tag); };
                Controls.Add(b);
            }
            close.Danger = true; close.Click += delegate { SaveAll(); if (CloseClicked != null) CloseClicked(); };
            Controls.Add(close);

            // --- bearing / distance ---
            tFrom.Name = "brgFrom"; tTo.Name = "brgTo"; tRes.Name = "brgRes";
            lFrom.Text = "From grid"; lTo.Text = "To grid";
            lHelp.Text = "Type grids like 123456 or 123 456 (digits are split in half). 6 digits = 100 m squares, 8 = 10 m.";
            tRes.Multiline = true; tRes.ReadOnly = true; tRes.ScrollBars = ScrollBars.None;
            bCopyRes.Text = "Copy";
            bCopyRes.Click += delegate { try { if (tRes.Text.Length > 0) Clipboard.SetText(tRes.Text.Replace("\r\n", "  |  ")); } catch { } };
            tFrom.TextChanged += delegate { Compute(); }; tTo.TextChanged += delegate { Compute(); };
            Controls.AddRange(new Control[] { lFrom, lTo, lHelp, tFrom, tTo, tRes, bCopyRes });

            // --- 9-line ---
            string[] saved = new string[10];
            try { if (File.Exists(FileFor("nineline.txt"))) { string[] ln = File.ReadAllLines(FileFor("nineline.txt")); for (int i = 0; i < 10 && i < ln.Length; i++) saved[i] = ln[i]; } } catch { }
            for (int i = 0; i < 10; i++)
            {
                nl[i] = new Label(); nl[i].Text = NineLabels[i];
                nt[i] = new TextBox(); nt[i].Name = "nine" + i; nt[i].Text = saved[i] ?? "";
                nt[i].TextChanged += delegate { if (saveTimer != null) { saveTimer.Stop(); saveTimer.Start(); } };
                Controls.Add(nl[i]); Controls.Add(nt[i]);
            }
            bCopyNine.Text = "Copy 9-line"; bClearNine.Text = "Clear";
            bCopyNine.Click += delegate { try { Clipboard.SetText(NineLineText()); } catch { } };
            bClearNine.Click += delegate
            {
                if (clearArmed == null) { clearArmed = "x"; bClearNine.Text = "Sure?"; bClearNine.ForeColor = Ui.Amber; return; }
                clearArmed = null; bClearNine.Text = "Clear"; bClearNine.ForeColor = Fg;
                foreach (TextBox t in nt) t.Text = "";
            };
            Controls.AddRange(new Control[] { bCopyNine, bClearNine });

            // --- checklist ---
            chk.Name = "chkList";
            chk.CheckOnClick = true; chk.BorderStyle = BorderStyle.None; chk.IntegralHeight = false;
            edit.Multiline = true; edit.AcceptsReturn = true; edit.ScrollBars = ScrollBars.Vertical; edit.BorderStyle = BorderStyle.None; edit.Visible = false;
            bEdit.Text = "Edit list"; bReset.Text = "Untick all";
            bEdit.Click += delegate { ToggleEdit(); };
            bReset.Click += delegate { loadingChk = true; for (int i = 0; i < chk.Items.Count; i++) chk.SetItemChecked(i, false); loadingChk = false; SaveChecks(); };
            chk.ItemCheck += delegate (object s, ItemCheckEventArgs e) { if (!loadingChk) BeginInvoke((MethodInvoker)delegate { SaveChecks(); }); };
            Controls.AddRange(new Control[] { chk, edit, bEdit, bReset });
            LoadChecklist();

            foreach (Control c in Controls)
            {
                if (c is Button) c.TabStop = false;
                else if (c is TextBox) { TextBox t = (TextBox)c; t.BorderStyle = BorderStyle.None; t.BackColor = Field; t.ForeColor = Fg; }
                else if (c is Label) { c.ForeColor = Dim; }
            }
            tRes.ForeColor = Green; Ui.DarkScroll(edit); Ui.DarkScroll(chk);
            chk.BackColor = Field; chk.ForeColor = Fg;
            foreach (Control c in new Control[] { tFrom, tTo, tRes }) c.KeyDown += NavKeys;
            foreach (TextBox t in nt) t.KeyDown += NavKeys;
            edit.KeyDown += NavKeys;

            saveTimer = new System.Windows.Forms.Timer(); saveTimer.Interval = 800;
            saveTimer.Tick += delegate { saveTimer.Stop(); SaveAll(); };
            SelectTab(0);
        }

        void NavKeys(object s, KeyEventArgs e)
        {
            if (e.KeyCode == Keys.Escape) { e.SuppressKeyPress = true; if (EscPressed != null) EscPressed(); }
            else if (e.Control && e.KeyCode == Keys.A && s is TextBox) { ((TextBox)s).SelectAll(); e.SuppressKeyPress = true; }
        }

        public int Tab { get { return tab; } }

        public void SelectTab(int i)
        {
            tab = i; clearArmed = null; bClearNine.Text = "Clear"; bClearNine.ForeColor = Fg;
            for (int k = 0; k < 3; k++) tabs[k].Selected = k == i;
            foreach (Control c in new Control[] { lFrom, lTo, lHelp, tFrom, tTo, tRes, bCopyRes }) c.Visible = i == 0;
            for (int k = 0; k < 10; k++) { nl[k].Visible = i == 1; nt[k].Visible = i == 1; }
            bCopyNine.Visible = i == 1; bClearNine.Visible = i == 1;
            chk.Visible = i == 2 && !editing; edit.Visible = i == 2 && editing; bEdit.Visible = i == 2; bReset.Visible = i == 2;
            if (i == 0) tFrom.Focus(); else if (i == 1) nt[0].Focus();
        }

        // ---------- bearing / distance ----------
        static bool ParseGrid(string s, out double e, out double n)
        {
            e = n = 0;
            if (string.IsNullOrWhiteSpace(s)) return false;
            string[] t = s.Trim().Split(new char[] { ' ', ',', ';', '/' }, StringSplitOptions.RemoveEmptyEntries);
            string a, b;
            if (t.Length == 2) { a = t[0]; b = t[1]; }
            else if (t.Length == 1 && t[0].Length >= 2 && t[0].Length % 2 == 0) { a = t[0].Substring(0, t[0].Length / 2); b = t[0].Substring(t[0].Length / 2); }
            else return false;
            if (a.Length != b.Length || a.Length < 1 || a.Length > 5) return false;
            foreach (char c in a + b) if (c < '0' || c > '9') return false;
            double unit = Math.Pow(10, 5 - a.Length);   // metres per grid unit
            e = double.Parse(a) * unit; n = double.Parse(b) * unit;
            return true;
        }

        static readonly string[] Points = new string[] { "N", "NE", "E", "SE", "S", "SW", "W", "NW" };

        void Compute()
        {
            double e1, n1, e2, n2;
            if (!ParseGrid(tFrom.Text, out e1, out n1) || !ParseGrid(tTo.Text, out e2, out n2)) { tRes.Text = ""; return; }
            double de = e2 - e1, dn = n2 - n1;
            double dist = Math.Sqrt(de * de + dn * dn);
            double brg = Math.Atan2(de, dn) * 180.0 / Math.PI; if (brg < 0) brg += 360.0;
            if (dist < 0.5) brg = 0;
            double back = (brg + 180.0) % 360.0;
            Func<double, string> mils = delegate (double d) { return ((int)Math.Round(d * 6400.0 / 360.0) % 6400).ToString("0000"); };
            Func<double, string> deg = delegate (double d) { return (((int)Math.Round(d)) % 360).ToString("000"); };
            tRes.Text = "DISTANCE  " + ((int)Math.Round(dist)).ToString("N0") + " m   (" + (dist / 1000.0).ToString("0.00") + " km)\r\n" +
                        "BEARING   " + deg(brg) + " deg   " + mils(brg) + " mils   " + Points[(int)Math.Round(brg / 45.0) % 8] + "\r\n" +
                        "BACK AZ   " + deg(back) + " deg   " + mils(back) + " mils";
        }

        // ---------- 9-line ----------
        string NineLineText()
        {
            StringBuilder sb = new StringBuilder("9-LINE CAS\r\n");
            for (int i = 0; i < 10; i++) if (nt[i].Text.Trim().Length > 0) sb.Append("LINE ").Append(NineLabels[i]).Append(": ").Append(nt[i].Text.Trim()).Append("\r\n");
            return sb.ToString();
        }

        // ---------- checklist ----------
        static readonly string[] DefaultItems = new string[] { "Radio check done", "Weapons and ammo loaded", "Medical kit", "Map and route loaded", "Brief understood (task, ROE)", "Comms plan / frequencies", "Rally and extraction points known", "Vehicle / aircraft pre-checks" };

        void LoadChecklist()
        {
            string[] items = DefaultItems;
            try { if (File.Exists(FileFor("checklist.txt"))) { string[] ln = File.ReadAllLines(FileFor("checklist.txt")); List<string> l = new List<string>(); foreach (string s in ln) if (s.Trim().Length > 0) l.Add(s.Trim()); if (l.Count > 0) items = l.ToArray(); } } catch { }
            HashSet<int> ticked = new HashSet<int>();
            try { if (File.Exists(FileFor("checklist_state.txt"))) foreach (string p in File.ReadAllText(FileFor("checklist_state.txt")).Split(',')) { int v; if (int.TryParse(p, out v)) ticked.Add(v); } } catch { }
            loadingChk = true;
            chk.Items.Clear();
            for (int i = 0; i < items.Length; i++) chk.Items.Add(items[i], ticked.Contains(i));
            loadingChk = false;
        }

        void SaveChecks()
        {
            try
            {
                Directory.CreateDirectory(NotesPanel.Dir);
                List<string> idx = new List<string>();
                for (int i = 0; i < chk.Items.Count; i++) if (chk.GetItemChecked(i)) idx.Add(i.ToString());
                File.WriteAllText(FileFor("checklist_state.txt"), string.Join(",", idx.ToArray()));
            }
            catch { }
        }

        void ToggleEdit()
        {
            if (!editing)
            {
                StringBuilder sb = new StringBuilder();
                foreach (object o in chk.Items) sb.Append(o.ToString()).Append("\r\n");
                edit.Text = sb.ToString(); editing = true; bEdit.Text = "Save list";
                chk.Visible = false; edit.Visible = true; edit.Focus();
            }
            else
            {
                try { Directory.CreateDirectory(NotesPanel.Dir); File.WriteAllText(FileFor("checklist.txt"), edit.Text); File.WriteAllText(FileFor("checklist_state.txt"), ""); } catch { }
                editing = false; bEdit.Text = "Edit list";
                LoadChecklist();
                edit.Visible = false; chk.Visible = true;
            }
        }

        public void SaveAll()
        {
            try
            {
                Directory.CreateDirectory(NotesPanel.Dir);
                string[] ln = new string[10]; for (int i = 0; i < 10; i++) ln[i] = nt[i].Text.Replace("\r", " ").Replace("\n", " ");
                File.WriteAllLines(FileFor("nineline.txt"), ln);
            }
            catch { }
            SaveChecks();
        }

        public override void Relayout(int w, int h, double sc)
        {
            int row = (int)Math.Max(28, Math.Min(50, Math.Round(12.5 * sc))), p = Math.Max(4, row / 7);
            List<Control> uiCtl = new List<Control>(), boxCtl = new List<Control>();
            foreach (Control c in Controls) { if (c is Button || c is Label) uiCtl.Add(c); else if (c is TextBox || c is CheckedListBox) boxCtl.Add(c); }
            FontUtil.Apply(ref uiFont, Ui.Face, Math.Max(11f, row * 0.40f), FontStyle.Regular, uiCtl);
            FontUtil.Apply(ref boxFont, "Consolas", (float)Math.Max(12.0, Math.Round(6.6 * sc)), FontStyle.Regular, boxCtl);

            int bs = row - 2 * p, x = p;
            for (int i = 0; i < 3; i++)
            {
                int tw = TextRenderer.MeasureText(tabs[i].Text, uiFont).Width + 14;
                tabs[i].SetBounds(x, p, tw, bs); x += tw + p;
            }
            close.SetBounds(w - p - bs, p, bs, bs);
            int top = row + p * 2, cw = Math.Max(40, w - 2 * p - 12); p += 6;   // (fields sit inside a rounded well, so keep them off the edges)
            int fh = (int)Math.Max(22, Math.Round(boxFont.Size * 1.9));   // height of one text box

            // bearing / distance
            lFrom.SetBounds(p, top, cw, (int)(uiFont.Size * 1.5)); tFrom.SetBounds(p, lFrom.Bottom + 2, cw, fh);
            lTo.SetBounds(p, tFrom.Bottom + p * 2, cw, (int)(uiFont.Size * 1.5)); tTo.SetBounds(p, lTo.Bottom + 2, cw, fh);
            tRes.SetBounds(p, tTo.Bottom + p * 2, cw, (int)(boxFont.Size * 4.9));
            bCopyRes.SetBounds(p, tRes.Bottom + p, TextRenderer.MeasureText("Copy", uiFont).Width + 16, bs);
            lHelp.SetBounds(p, bCopyRes.Bottom + p * 2, cw, Math.Max(20, h - bCopyRes.Bottom - p * 3));

            // 9-line: label on the left, box on the right
            int lw = (int)(cw * 0.36), rh = Math.Max(fh + 2, (h - top - bs - p * 3) / 10);
            for (int i = 0; i < 10; i++)
            {
                int y = top + i * rh;
                nl[i].SetBounds(p, y + 2, lw, rh - 2);
                nt[i].SetBounds(p + lw, y, cw - lw, fh);
            }
            int by = top + 10 * rh + p;
            bCopyNine.SetBounds(p, by, TextRenderer.MeasureText("Copy 9-line", uiFont).Width + 16, bs);
            bClearNine.SetBounds(bCopyNine.Right + p, by, TextRenderer.MeasureText("Sure?", uiFont).Width + 16, bs);

            // checklist
            int cb = h - bs - p * 2;
            chk.SetBounds(p, top, cw, Math.Max(30, cb - top));
            edit.SetBounds(p, top, cw, Math.Max(30, cb - top));
            bEdit.SetBounds(p, cb + p, TextRenderer.MeasureText("Save list", uiFont).Width + 16, bs);
            bReset.SetBounds(bEdit.Right + p, cb + p, TextRenderer.MeasureText("Untick all", uiFont).Width + 16, bs);
            chk.ItemHeight = (int)Math.Max(18, Math.Round(boxFont.Size * 1.7));
        }
    }

    // The game panel: a title strip (restart / close) and, under it, a second page view that fills the rest.
    class GamePanel : SidePanel
    {
        public event Action CloseClicked, ReloadClicked, BackClicked, WideClicked;
        readonly Label title = new Label();
        readonly UiButton reload = new UiButton(Ui.Icon.Reload), close = new UiButton(Ui.Icon.Close), back = new UiButton(Ui.Icon.Back), wide = new UiButton(Ui.Icon.Side);
        static readonly string[] Names = { "Games", "Run Away From Nive", "Roll Call", "Night Watch" };
        int pick;
        readonly ToolTip tips = new ToolTip();
        Font uiFont;
        Rectangle viewArea = new Rectangle(0, 0, 10, 10);
        public Rectangle ViewArea { get { return viewArea; } }     // where the game's page view goes (in this panel's own coordinates)
        public void ClickClose() { InvokeOnClick(close, EventArgs.Empty); }          // (the self-test presses the button this way)

        public GamePanel()
        {
            title.Text = Names[0]; title.ForeColor = Ui.Green; title.TextAlign = ContentAlignment.MiddleLeft; title.AutoEllipsis = true;
            reload.Click += delegate { if (ReloadClicked != null) ReloadClicked(); };
            close.Click += delegate { if (CloseClicked != null) CloseClicked(); };
            back.Click += delegate { if (BackClicked != null) BackClicked(); };
            wide.Click += delegate { if (WideClicked != null) WideClicked(); };
            reload.TabStop = close.TabStop = back.TabStop = wide.TabStop = false; close.Danger = true;
            tips.SetToolTip(reload, "Restart the game"); tips.SetToolTip(close, "Close the game"); tips.SetToolTip(back, "All games");
            Controls.AddRange(new Control[] { title, reload, close, back, wide });
            SetGame(0, false);
        }

        // which page is showing: 0 the list of games, 1 the runner, 2 Roll Call, 3 Night Watch (those two can fill the whole screen)
        public void SetGame(int n, bool isWide)
        {
            pick = n;
            title.Text = Names[n];
            back.Visible = reload.Visible = n != 0;
            wide.Visible = n >= 2;
            wide.Glyph = isWide ? Ui.Icon.Side : Ui.Icon.Full; wide.Invalidate();
            tips.SetToolTip(wide, isWide ? "Make it a side panel" : "Fill the screen");
        }

        public override void Relayout(int w, int h, double sc)
        {
            int row = (int)Math.Max(26, Math.Min(46, Math.Round(11.5 * sc))), p = Math.Max(3, row / 8);
            FontUtil.Apply(ref uiFont, Ui.Face, Math.Max(11f, row * 0.42f), FontStyle.Bold, new Control[] { title });
            int bs = row - 2 * p;
            close.SetBounds(w - p - bs, p, bs, bs);
            reload.SetBounds(close.Left - p - bs, p, bs, bs);
            wide.SetBounds(reload.Left - p - bs, p, bs, bs);
            back.SetBounds(p, p, bs, bs);
            int tl = pick == 0 ? p * 2 : back.Right + p, tr = pick == 0 ? close.Left : (pick >= 2 ? wide.Left : reload.Left);
            title.SetBounds(tl, p, Math.Max(10, tr - p - tl), bs);
            viewArea = new Rectangle(0, row, Math.Max(10, w), Math.Max(20, h - row));
        }

        protected override void Dispose(bool disposing) { if (disposing) tips.Dispose(); base.Dispose(disposing); }
    }

    // The game's sound files. They are NOT part of the program source: it looks in a "sounds" folder next to the program,
    // then in %LocalAppData%\TacOverlay\sounds, and hands what it finds to the game page, which plays it inside its sandbox.
    // A missing file just means that sound is silent.
    static class GameSounds
    {
        public static readonly string[][] Files = new string[][]
        {
            new string[] { "enrique", "enrique.mp3" },          // you trip or hit something
            new string[] { "ambience", "fnaf2-ambience.mp3" },  // loops while the chaser is on screen
            new string[] { "slowed", "enrique-slowed.mp3" },    // caught
            new string[] { "voice1", "nive-start-1.mp3" },      // a run starts: one of these, shuffled (VOICES in game.js)
            new string[] { "voice2", "nive-start-2.mp3" },
            new string[] { "voice3", "nive-start-3.mp3" },
            new string[] { "voice4", "nive-start-4.mp3" },
            new string[] { "voice5", "nive-start-5.mp3" },
            new string[] { "voice6", "nive-start-6.mp3" }
        };
        // his lines in Roll Call (each one is optional)
        public static readonly string[][] RollFiles = new string[][]
        {
            new string[] { "v:roll", "nive-roll-1.mp3" }, new string[] { "v:att", "nive-roll-2.mp3" }, new string[] { "v:ease", "nive-roll-3.mp3" }, new string[] { "v:hear", "nive-roll-4.mp3" },
            new string[] { "v:there", "nive-roll-5.mp3" }, new string[] { "v:left", "nive-roll-6.mp3" }, new string[] { "v:turn", "nive-roll-7.mp3" }, new string[] { "v:scream", "nive-roll-8.mp3" }
        };
        const long MaxBytes = 12 * 1024 * 1024;

        // ---------- the songs that play while you run ----------
        // An update brings them in sounds\music, with playlist.txt naming the ones that belong to it (one file name per line), so a
        // song that was taken out of a later update stops playing. No songs there: sounds\game-music.mp3, if there is one.
        public static List<string> Songs()
        {
            List<string> all = new List<string>();
            try
            {
                string dir = Path.Combine(Folders()[0], "music"), list = Path.Combine(dir, "playlist.txt");
                if (Directory.Exists(dir))
                {
                    string[] names = File.Exists(list) ? File.ReadAllLines(list, Encoding.UTF8) : Directory.GetFiles(dir, "*.mp3");
                    foreach (string line in names)
                    {
                        string n = Path.GetFileName(line.Trim());
                        if (n.Length == 0 || !n.EndsWith(".mp3", StringComparison.OrdinalIgnoreCase)) continue;
                        string p = Path.Combine(dir, n);
                        if (File.Exists(p) && new FileInfo(p).Length <= MaxBytes && !all.Contains(p)) all.Add(p);
                    }
                }
            }
            catch (Exception ex) { AppLog.Write("game songs: " + ex.Message); }
            if (all.Count == 0)
                foreach (string folder in Folders())
                    try { string p = Path.Combine(folder, "game-music.mp3"); if (File.Exists(p) && new FileInfo(p).Length <= MaxBytes) { all.Add(p); break; } } catch { }
            return all;
        }

        static List<string> queue = new List<string>();
        static string lastSong = "";
        static readonly Random dice = new Random();

        // the next song in a shuffled round: every song comes once before any comes again
        public static string NextSong(List<string> songs)
        {
            queue.RemoveAll(delegate (string q) { return !songs.Contains(q); });
            if (queue.Count == 0)
            {
                queue.AddRange(songs);
                for (int i = queue.Count - 1; i > 0; i--) { int j = dice.Next(i + 1); string t = queue[i]; queue[i] = queue[j]; queue[j] = t; }
                if (queue.Count > 1 && queue[0] == lastSong) { queue.RemoveAt(0); queue.Add(lastSong); }
            }
            if (queue.Count == 0) return null;
            lastSong = queue[0]; queue.RemoveAt(0);
            return lastSong;
        }

        public static string[] Folders()
        {
            return new string[]
            {
                Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "sounds"),
                Path.Combine(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "TacOverlay"), "sounds")
            };
        }

        // the file's contents as base64 text, or null when it isn't there (or is far too big to be a game sound)
        public static string Read(string file)
        {
            foreach (string folder in Folders())
            {
                try
                {
                    string p = Path.Combine(folder, file);
                    if (!File.Exists(p)) continue;
                    if (new FileInfo(p).Length > MaxBytes) { AppLog.Write("game sound too big, skipped: " + file); continue; }
                    return Convert.ToBase64String(File.ReadAllBytes(p));
                }
                catch (Exception ex) { AppLog.Write("game sound " + file + ": " + ex.Message); }
            }
            return null;
        }
    }

    // The game itself: an original 3-lane runner, written for this app. Its source is in src\game (engine, pictures, soldier, world,
    // rules) and build.ps1 joins it into one page. It runs with no internet at all: nothing is downloaded, there are no ads, and the
    // page view it runs in is not allowed to reach the network.
    static class RunnerGame
    {
        static string page;
        public static string Html { get { return page ?? (page = Text("TacOverlay.game.html")); } }
        public static string PickerHtml { get { return Text("TacOverlay.games.html"); } }
        // Roll Call: a first-person horror game, also written for this app (src\rollcall). Big, so it is not kept in memory.
        public static string RollCallHtml { get { return Text("TacOverlay.rollcall.html"); } }
        // Night Watch: the same engine, another game (src\nightwatch).
        public static string NightWatchHtml { get { return Text("TacOverlay.nightwatch.html"); } }

        static string Text(string name)
        {
            using (StreamReader r = new StreamReader(System.Reflection.Assembly.GetExecutingAssembly().GetManifestResourceStream(name), Encoding.UTF8)) return r.ReadToEnd();
        }
    }

    partial class OverlayForm
    {
        // ---------- game panel ----------
        GamePanel game;
        CoreWebView2Controller gameCtl;
        bool gameVisible, gameCreating, gameInternalNav, gameLoaded;
        int gamePick;              // what the game panel shows: 0 the list of games, 1 the runner, 2 Roll Call, 3 Night Watch
        bool gameHeld;             // a game is waiting, paused and frozen, while the tablet is minimized or something else is on screen
        bool gameBack;             // ...and it comes back by itself when the tablet is opened again
        long gameHeldAt; bool gameFreezing;
        bool gameWide = true;      // Roll Call and Night Watch fill the whole screen (a button turns them into a side panel)
        int testPick = 1;          // (the developer tests open this one directly)
        bool GameFills { get { return gameVisible && gamePick >= 2 && gameWide; } }

        void InitGame()
        {
            game = new GamePanel();
            game.Visible = false;
            webHost.Controls.Add(game);
            game.CloseClicked += delegate { ShowGame(false); };
            game.ReloadClicked += delegate { GameLoad(true); FocusGame(); };
            game.BackClicked += delegate { PickGame(0); };
            game.WideClicked += delegate { SetGameWide(!gameWide); };
        }

        void ToggleGame()
        {
            if (gameVisible) { HoldGame(false); if (webShown) PositionWeb(); lastSig = ""; RenderState(true); FocusPageNow(); return; }   // a running game waits, the X button ends it
            if (!gameHeld) { gamePick = Program.TestMode ? testPick : 0; game.SetGame(gamePick, gameWide); }
            ShowGame(true);
        }

        // Another page in the game panel: the list, or one of the games.
        void PickGame(int n)
        {
            if (!gameVisible || n < 0 || n > 3) return;
            gamePick = n;
            game.SetGame(n, gameWide);
            if (webShown) PositionWeb();
            GameLoad(true);
            lastSig = ""; RenderState(true);
            FocusGame();
        }

        void SetGameWide(bool on)
        {
            gameWide = on;
            game.SetGame(gamePick, gameWide);
            if (webShown) PositionWeb();
            lastSig = ""; RenderState(true);
            FocusGame();
        }

        void ShowGame(bool show)
        {
            if (game == null) return;
            if (!show)
            {
                bool was = gameVisible;
                CloseGame();
                if (was) { if (webShown) PositionWeb(); lastSig = ""; RenderState(true); FocusPageNow(); }
                return;
            }
            if (notesVisible) { notesVisible = false; if (notes != null) notes.Save(); }
            if (toolsVisible) { toolsVisible = false; if (tools != null) tools.SaveAll(); }
            gameVisible = true;
            gameHeld = gameBack = false;            // (a waiting game carries on)
            EnsureGameView();                       // makes the game's page view (it loads the game when ready)
            if (gameCtl != null) GameLoad(false);
            if (!open && !animating) OpenTablet();   // asked for while minimized: bring the tablet up
            else if (webShown) PositionWeb();
            lastSig = ""; RenderState(true);
            if (!Program.TestMode && open) { Native.ForceForeground(webHost.Handle); FocusGame(); }
        }

        // Stops the game and hides the panel. Safe to call any time.
        void CloseGame()
        {
            if (!gameVisible && !gameHeld) return;
            gameVisible = false;
            if (game != null) game.Visible = false;
            DisposeGameView();
        }

        // Puts the game aside without losing it: it pauses itself, is hidden, and a moment later it is frozen (no processor or
        // graphics time at all). Only the list of games is simply closed.
        void HoldGame(bool comeBack)
        {
            if (!gameVisible) return;
            if (gamePick == 0 || gameCtl == null || !gameLoaded) { CloseGame(); return; }
            gameVisible = false;
            gameHeld = true; gameBack = comeBack; gameHeldAt = Now;
            if (game != null) game.Visible = false;
            try { gameCtl.IsVisible = false; } catch { }
        }

        bool GameFrozen { get { try { return gameCtl != null && gameCtl.CoreWebView2.IsSuspended; } catch { return false; } } }

        // From the slow timer: the waiting game has had a moment to pause itself, now stop it completely.
        async void FreezeGame()
        {
            if (!gameHeld || gameFreezing || gameCtl == null || Now - gameHeldAt < 1500 || GameFrozen) return;
            gameFreezing = true;
            try { await gameCtl.CoreWebView2.TrySuspendAsync(); } catch { }
            gameFreezing = false;
            gameHeldAt = Now;   // (did not work: try again a bit later)
            if (gameVisible && GameFrozen) try { gameCtl.CoreWebView2.Resume(); } catch { }   // it was opened in the meantime
        }

        // The game's page view is thrown away when the panel closes: the sound stops at once and the memory comes back.
        void DisposeGameView()
        {
            gameLoaded = false; gameHeld = gameBack = false;
            if (gameCtl == null) return;
            CoreWebView2Controller c = gameCtl;
            gameCtl = null;
            try { c.IsVisible = false; c.Close(); }
            catch (Exception ex) { AppLog.Write("closing the game view: " + ex.Message); }
        }

        void GameLoad(bool force)
        {
            if (gameCtl == null) return;
            if (gameLoaded && !force) return;
            try
            {
                gameInternalNav = true;
                gameLoaded = true;
                gameCtl.CoreWebView2.NavigateToString(gamePick == 0 ? RunnerGame.PickerHtml : (gamePick == 1 ? RunnerGame.Html : (gamePick == 2 ? RunnerGame.RollCallHtml : RunnerGame.NightWatchHtml)));
            }
            catch (Exception ex) { gameInternalNav = false; gameLoaded = false; AppLog.Write("game page " + gamePick + ": " + ex.Message); }
        }

        void FocusGame()
        {
            if (gameCtl == null || !gameVisible) return;
            try { gameCtl.MoveFocus(CoreWebView2MoveFocusReason.Programmatic); } catch { }
        }

        async void EnsureGameView()
        {
            if (gameCtl != null || gameCreating || webEnv == null || game == null) return;
            gameCreating = true;
            try
            {
                CoreWebView2Controller c = await webEnv.CreateCoreWebView2ControllerAsync(game.Handle);
                if (!gameVisible) { c.Close(); return; }   // closed again while it was being made
                c.DefaultBackgroundColor = Color.FromArgb(11, 14, 9);
                c.IsVisible = false;
                SecureGameView(c.CoreWebView2);
                gameCtl = c;
                if (webShown) PositionWeb();
                GameLoad(false);
                if (open && !Program.TestMode) FocusGame();
            }
            catch (Exception ex)
            {
                AppLog.Write("game view: " + ex.Message);
                gameVisible = false;
                if (game != null) game.Visible = false;
                if (webShown) PositionWeb();
                HotkeyNote("Could not start the game panel");
            }
            finally { gameCreating = false; }
        }

        // The game's page view is locked right down: it can only show the game page itself (no web addresses, no frames, no
        // pop-ups, no downloads, no permissions, no dialogs) and every network request is refused. The page may only tell the app
        // a few numbers: the volume, mute, a new best score, how far you are in Roll Call and its settings, and which game to open.
        void SecureGameView(CoreWebView2 wv)
        {
            LockDown(webEnv, wv, delegate { bool ok = gameInternalNav; gameInternalNav = false; return ok; });
            wv.WebMessageReceived += delegate (object s, CoreWebView2WebMessageReceivedEventArgs e)
            {
                if (!IsOwnPage(e.Source)) return;
                string m = null;
                try { m = e.TryGetWebMessageAsString(); } catch { }
                GameMessage(m);
            };
            wv.NavigationCompleted += delegate (object s, CoreWebView2NavigationCompletedEventArgs e) { if (e.IsSuccess && gameLoaded) PrepareGamePage(); };
            wv.ProcessFailed += delegate (object s, CoreWebView2ProcessFailedEventArgs e)
            {
                AppLog.Write("game view problem: " + e.ProcessFailedKind);
                BeginInvoke((MethodInvoker)delegate
                {
                    if (gameHeld) CloseGame();
                    if (!gameVisible) return;
                    ShowGame(false);
                    HotkeyNote("The game stopped - open it again");
                });
            };
        }

        // Only a page this program loaded from itself has no web address.
        public static bool IsOwnPage(string source)
        {
            string s = source ?? "";
            return s.StartsWith("about:", StringComparison.OrdinalIgnoreCase) || s.StartsWith("data:", StringComparison.OrdinalIgnoreCase);
        }

        // For pages that are part of the program (the game, the settings): they can show themselves and nothing else.
        // ownLoad says whether the navigation that is starting is one this program just asked for.
        public static void LockDown(CoreWebView2Environment env, CoreWebView2 wv, Func<bool> ownLoad)
        {
            CoreWebView2Settings st = wv.Settings;
            st.AreDevToolsEnabled = false;
            st.IsStatusBarEnabled = false;
            st.IsWebMessageEnabled = true;
            st.AreHostObjectsAllowed = false;
            st.IsZoomControlEnabled = false;
            st.IsPasswordAutosaveEnabled = false;
            st.IsGeneralAutofillEnabled = false;
            st.AreDefaultContextMenusEnabled = false;
            st.AreDefaultScriptDialogsEnabled = false;
            st.AreBrowserAcceleratorKeysEnabled = false;
            st.IsBuiltInErrorPageEnabled = false;
            wv.NavigationStarting += delegate (object s, CoreWebView2NavigationStartingEventArgs e)
            {
                if (e.Uri.StartsWith("about:blank", StringComparison.OrdinalIgnoreCase)) return;
                if (e.Uri.StartsWith("data:", StringComparison.OrdinalIgnoreCase) && ownLoad()) return;
                e.Cancel = true;
            };
            wv.FrameNavigationStarting += delegate (object s, CoreWebView2NavigationStartingEventArgs e) { if (!e.Uri.StartsWith("about:blank", StringComparison.OrdinalIgnoreCase)) e.Cancel = true; };
            wv.NewWindowRequested += delegate (object s, CoreWebView2NewWindowRequestedEventArgs e) { e.Handled = true; };
            wv.LaunchingExternalUriScheme += delegate (object s, CoreWebView2LaunchingExternalUriSchemeEventArgs e) { e.Cancel = true; };
            wv.PermissionRequested += delegate (object s, CoreWebView2PermissionRequestedEventArgs e) { e.State = CoreWebView2PermissionState.Deny; e.Handled = true; };
            wv.DownloadStarting += delegate (object s, CoreWebView2DownloadStartingEventArgs e) { e.Cancel = true; e.Handled = true; };
            wv.AddWebResourceRequestedFilter("http*", CoreWebView2WebResourceContext.All);
            wv.WebResourceRequested += delegate (object s, CoreWebView2WebResourceRequestedEventArgs e)
            {
                e.Response = env.CreateWebResourceResponse(null, 403, "Blocked", "Content-Type: text/plain");
            };
        }

        // The page has loaded: give it the saved volume and best score, then its sound files.
        async void PrepareGamePage()
        {
            CoreWebView2Controller view = gameCtl;
            if (view == null) return;
            try
            {
                CoreWebView2 wv = view.CoreWebView2;
                int pick = gamePick;
                if (pick == 0) { await wv.ExecuteScriptAsync("window.__gmConfig&&window.__gmConfig({best:" + cfg.GameBest + ",save:" + cfg.RollSave + ",night:" + cfg.NightSave + "})"); return; }
                if (pick >= 2)
                {
                    await wv.ExecuteScriptAsync("window.__rcConfig&&window.__rcConfig({volume:" + cfg.GameVolume + "/100,muted:" + (cfg.GameMuted ? "true" : "false") + ",save:" + (pick == 2 ? cfg.RollSave : cfg.NightSave) + ",set:" + cfg.RollSet + (cfg.PlayTest ? ",test:1" : "") + "})");
                    foreach (string[] f in GameSounds.RollFiles)
                    {
                        string file = f[1];
                        string data = await System.Threading.Tasks.Task.Run(() => GameSounds.Read(file));
                        if (view != gameCtl || gamePick != pick) return;
                        if (data != null) await wv.ExecuteScriptAsync("window.__rcSound&&window.__rcSound('" + f[0] + "','" + data + "')");
                    }
                    return;
                }
                await wv.ExecuteScriptAsync("window.__rrConfig&&window.__rrConfig({volume:" + cfg.GameVolume + ",muted:" + (cfg.GameMuted ? "true" : "false") + ",best:" + cfg.GameBest + "})");
                await SendSong(view);
                foreach (string[] f in GameSounds.Files)
                {
                    string name = f[0], file = f[1];
                    string data = await System.Threading.Tasks.Task.Run(() => GameSounds.Read(file));
                    if (view != gameCtl || gamePick != pick) return;   // closed, or another game was opened meanwhile
                    if (data != null) await wv.ExecuteScriptAsync("window.__rrSound&&window.__rrSound('" + name + "','" + data + "')");   // base64: only letters, digits, + / =
                }
            }
            catch (Exception ex) { AppLog.Write("game page: " + ex.Message); }
        }

        bool sendingSong;

        // Hands the game its next song. The page asks for one ahead of time, so there is no gap between songs.
        async System.Threading.Tasks.Task SendSong(CoreWebView2Controller view)
        {
            if (sendingSong || view == null) return;
            sendingSong = true;
            try
            {
                List<string> songs = await System.Threading.Tasks.Task.Run(() => GameSounds.Songs());
                string path = GameSounds.NextSong(songs);
                if (path == null) return;
                string data = await System.Threading.Tasks.Task.Run(() => Convert.ToBase64String(File.ReadAllBytes(path)));
                if (view != gameCtl) return;                    // the panel was closed meanwhile
                await view.CoreWebView2.ExecuteScriptAsync("window.__rrSong&&window.__rrSong('" + data + "'," + (songs.Count > 1 ? "true" : "false") + ")");
            }
            catch (Exception ex) { AppLog.Write("game song: " + ex.Message); }
            finally { sendingSong = false; }
        }

        // "vol:0-100", "mute:0|1", "best:<score>", "song:1" (the next song, please); from the list "play:1|2|3"; from Roll Call
        // "rc:<progress>", from Night Watch "nw:<progress>", from both "rs:<their settings>". Anything else is ignored, and so is a page that is not the one open now.
        void GameMessage(string m)
        {
            if (m == null || m.Length > 14) return;
            int colon = m.IndexOf(':');
            if (colon < 1) return;
            int v;
            if (!int.TryParse(m.Substring(colon + 1), System.Globalization.NumberStyles.None, System.Globalization.CultureInfo.InvariantCulture, out v)) return;
            string key = m.Substring(0, colon);
            if (key == "play") { if (gamePick == 0 && v >= 1 && v <= 3) BeginInvoke((MethodInvoker)delegate { PickGame(v); }); return; }
            if (gamePick >= 2)
            {
                if (key == "vol" && v <= 100) { cfg.GameVolume = v; cfg.GameMuted = false; }
                else if (key == "rc" && gamePick == 2 && v < 1 << 27) cfg.RollSave = v;
                else if (key == "nw" && gamePick == 3 && v < 1 << 17) cfg.NightSave = v;
                else if (key == "rs" && v < 1 << 17) cfg.RollSet = v;
                else return;
                SaveState();
                return;
            }
            if (gamePick != 1) return;
            if (key == "song") { BeginInvoke((MethodInvoker)async delegate { await Delay(400); await SendSong(gameCtl); }); return; }
            if (key == "vol" && v <= 100) cfg.GameVolume = v;
            else if (key == "mute" && v <= 1) cfg.GameMuted = v == 1;
            else if (key == "best" && v <= 9999999 && v > cfg.GameBest) cfg.GameBest = v;
            else return;
            SaveState();
        }

        // ---------- developer test: --gametest <folder> [atak|pilot] ----------
        async System.Threading.Tasks.Task<string> GameEval(string js)
        {
            if (gameCtl == null) return "NO GAME VIEW";
            try { return await gameCtl.CoreWebView2.ExecuteScriptAsync(js); } catch (Exception ex) { return "ERR " + ex.Message; }
        }

        // a key sent straight to the game's page view (no keyboard focus needed, so it can never land in another program)
        async System.Threading.Tasks.Task GameKey(string key, string code, int vk, string text)
        {
            string common = "\"key\":\"" + key + "\",\"code\":\"" + code + "\",\"windowsVirtualKeyCode\":" + vk + ",\"nativeVirtualKeyCode\":" + vk;
            string down = text != null ? "{\"type\":\"keyDown\"," + common + ",\"text\":\"" + text + "\"}" : "{\"type\":\"rawKeyDown\"," + common + "}";
            await gameCtl.CoreWebView2.CallDevToolsProtocolMethodAsync("Input.dispatchKeyEvent", down);
            await gameCtl.CoreWebView2.CallDevToolsProtocolMethodAsync("Input.dispatchKeyEvent", "{\"type\":\"keyUp\"," + common + "}");
        }

        async System.Threading.Tasks.Task GameClick(double x, double y)
        {
            string at = "\"x\":" + x.ToString("0.#", System.Globalization.CultureInfo.InvariantCulture) + ",\"y\":" + y.ToString("0.#", System.Globalization.CultureInfo.InvariantCulture) + ",\"button\":\"left\",\"clickCount\":1";
            await gameCtl.CoreWebView2.CallDevToolsProtocolMethodAsync("Input.dispatchMouseEvent", "{\"type\":\"mousePressed\"," + at + "}");
            await gameCtl.CoreWebView2.CallDevToolsProtocolMethodAsync("Input.dispatchMouseEvent", "{\"type\":\"mouseReleased\"," + at + "}");
        }

        async System.Threading.Tasks.Task<bool> GameReady(int maxMs)
        {
            int t = 0;
            while (t < maxMs)
            {
                if (gameCtl != null && (await GameEval("typeof window.__rr==='function'&&JSON.parse(window.__rr()).ready===true")) == "true") return true;
                await Delay(150); t += 150;
            }
            return false;
        }

        static double Num(string json, string name)
        {
            System.Text.RegularExpressions.Match m = System.Text.RegularExpressions.Regex.Match(json.Replace("\\\"", "\""), "\"" + name + "\":(-?[\\d\\.]+)");
            return m.Success ? double.Parse(m.Groups[1].Value, System.Globalization.CultureInfo.InvariantCulture) : -999;
        }

        // ---------- developer test: --rolltest <folder> [atak|pilot] : the list of games, then Roll Call inside the real program ----------
        async System.Threading.Tasks.Task<bool> GameUntil(string js, int maxMs)
        {
            for (int t = 0; t < maxMs; t += 150) { if (gameCtl != null && (await GameEval(js)) == "true") return true; await Delay(150); }
            return false;
        }

        async System.Threading.Tasks.Task GameClickOn(string find)
        {
            string at = (await GameEval("(function(){var e=" + find + ";if(!e)return '';var r=e.getBoundingClientRect();return (r.left+r.width/2).toFixed(1)+','+(r.top+r.height/2).toFixed(1);})()")).Trim('"');
            string[] xy = at.Split(',');
            if (xy.Length != 2) return;
            await GameClick(double.Parse(xy[0], System.Globalization.CultureInfo.InvariantCulture), double.Parse(xy[1], System.Globalization.CultureInfo.InvariantCulture));
        }

        public async void RunRollTest(string dir)
        {
            StringBuilder log = new StringBuilder();
            Action<string> L = delegate (string s) { log.AppendLine(s); try { File.WriteAllText(Path.Combine(dir, "rolltest.txt"), log.ToString()); } catch { } };
            Func<string, System.Threading.Tasks.Task<string>> fps = async delegate (string what)
            {
                await GameEval("window.__f=[];(function(){var a=performance.now(),e=a+4000;(function k(t){window.__f.push(performance.now()-a);a=performance.now();if(a<e)requestAnimationFrame(k);})();})()");
                await Delay(4400);
                return what + ": " + await GameEval("(function(){var f=window.__f.slice(3).sort(function(a,b){return a-b;}),s=f.reduce(function(a,b){return a+b;},0);return (1000*f.length/s).toFixed(1)+' fps, 95% of frames under '+f[Math.floor(f.length*0.95)].toFixed(1)+' ms, worst '+f[f.length-1].toFixed(0)+' ms, scale '+GFX.scale+', '+GFX.w+'x'+GFX.h;})()");
            };
            try
            {
                int waited = 0;
                while ((ctl == null || !webShown || animating) && waited < 20000) { await Delay(200); waited += 200; }
                await Delay(1200);
                testPick = 0; cfg.GameBest = 12345;
                PressExtra("GAME");
                L("list of games ready: " + await GameUntil("window.__gm===1", 12000) + "  panel " + game.Width + " of " + webHost.ClientSize.Width);
                await Delay(700); Shot(Path.Combine(dir, "r01_list.png"));
                System.Diagnostics.Stopwatch sw = System.Diagnostics.Stopwatch.StartNew();
                await GameClickOn("document.getElementById('g2')");
                bool ok = await GameUntil("window.__rcReady===true", 45000);
                L("Roll Call ready: " + ok + " after " + sw.ElapsedMilliseconds + " ms; pick=" + gamePick + "; panel " + game.Width + " of " + webHost.ClientSize.Width + "; map page visible=" + ctl.IsVisible + " (expect False)");
                L("page errors: " + await GameEval("(window.__err||[]).join('; ')") + "  gl error " + await GameEval("GFX.gl.getError()") + "  card " + await GameEval("(function(){var g=GFX.gl,x=g.getExtension('WEBGL_debug_renderer_info');return x?g.getParameter(x.UNMASKED_RENDERER_WEBGL):'?';})()"));
                await Delay(1500); Shot(Path.Combine(dir, "r02_title.png"));
                L(await fps("title screen"));
                if (Path.GetFileName(dir).Contains("perf"))
                {
                    // the heavy places of every chapter, looking round, with him in view
                    await GameEval("window.__bot=1");
                    string[][] spots =
                    {
                        new string[] { "2", "8,0,10.5", "8,0,4" }, new string[] { "3", "0,0,11.2", "-9,0,11.2" }, new string[] { "4", "-2,0,-1.5", "-8,0,-1.5" }, new string[] { "5", "-5.6,0,4.8", "3,0,-3.6" }, new string[] { "1", "3,0,-1.8", "10,0,-1.8" }
                    };
                    foreach (string[] sp in spots)
                    {
                        await GameEval("G.begin(" + sp[0] + ",0);window.__s=0"); bool up = await GameUntil("G.state==='play'", 15000); await Delay(700);
                        await GameEval("(function(){G.co=[];G.ghost=true;var P=G.P,N=G.N;P.p=[" + sp[1] + "];if(!N.on){N.form('torn');N.place([" + sp[2] + "],P.p);N.brainy=false;}var a=P.yaw;setInterval(function(){P.yaw+=0.02;},16);Q.fix=0;})()");
                        await Delay(1500); L("chapter " + sp[0] + " ready=" + up + "  " + await fps("looking round"));
                        L("    errors: " + await GameEval("(window.__err||[]).join('; ')"));
                        Shot(Path.Combine(dir, "p" + sp[0] + ".png"));
                    }
                    L("DONE"); Quit(); return;
                }
                Native.ForceForeground(webHost.Handle); await Delay(300); FocusGame(); await Delay(300);
                await GameClickOn("[].filter.call(document.querySelectorAll('#title button'),function(b){return /NEW GAME/.test(b.textContent);})[0]");
                await Delay(6500);
                L("new game: " + await GameEval("G.state+' chapter '+G.ch+', mouse held by the game: '+(document.pointerLockElement!==null)+', sound '+(SND.ac?SND.ac.state:'none')"));
                Shot(Path.Combine(dir, "r03_play.png"));
                L(await fps("playing, whole screen"));
                // real key and mouse events, the way they reach the page when you play
                string was = await GameEval("G.P.p[2].toFixed(2)+' '+G.P.yaw.toFixed(2)+' torch '+G.P.torch");
                await gameCtl.CoreWebView2.CallDevToolsProtocolMethodAsync("Input.dispatchKeyEvent", "{\"type\":\"keyDown\",\"key\":\"w\",\"code\":\"KeyW\",\"windowsVirtualKeyCode\":87,\"text\":\"w\"}");
                for (int i = 1; i <= 12; i++) await gameCtl.CoreWebView2.CallDevToolsProtocolMethodAsync("Input.dispatchMouseEvent", "{\"type\":\"mouseMoved\",\"x\":" + (300 + i * 12) + ",\"y\":200}");
                L(await fps("walking"));
                await gameCtl.CoreWebView2.CallDevToolsProtocolMethodAsync("Input.dispatchKeyEvent", "{\"type\":\"keyUp\",\"key\":\"w\",\"code\":\"KeyW\",\"windowsVirtualKeyCode\":87}");
                await GameKey("f", "KeyF", 70, "f"); await Delay(300);
                L("real keys: place, look, torch  " + was + " -> " + await GameEval("G.P.p[2].toFixed(2)+' '+G.P.yaw.toFixed(2)+' torch '+G.P.torch") + ", still holding W: " + await GameEval("!!IN.k.KeyW"));
                SetGameWide(false); await Delay(900);
                L("side panel: " + game.Width + " of " + webHost.ClientSize.Width + "; map page visible=" + ctl.IsVisible + " (expect True); state " + await GameEval("G.state"));
                Shot(Path.Combine(dir, "r04_side.png"));
                L(await fps("side panel"));
                SetGameWide(true); await Delay(500);
                await GameEval("window.chrome.webview.postMessage('play:1');window.chrome.webview.postMessage('best:9999999');window.chrome.webview.postMessage('rc:999999999')"); await Delay(500);
                L("messages it may not send are ignored: pick=" + gamePick + " best=" + cfg.GameBest + " save=" + cfg.RollSave);
                await GameEval("G.top=3;G.ch=2;G.cp=1;APP.save()"); await Delay(400);
                PickGame(0); L("back to the list: " + await GameUntil("window.__gm===1", 8000) + "  panel " + game.Width + ", map page visible=" + ctl.IsVisible + ", progress line " + await GameEval("document.getElementById('t2').textContent"));
                await Delay(500); Shot(Path.Combine(dir, "r05_list.png"));
                cfg.PlayTest = true;
                PickGame(2); ok = await GameUntil("window.__rcReady===true", 45000); await Delay(300);
                L("play test: god=" + await GameEval("!!G.god") + ", buttons " + await GameEval("[].map.call(document.querySelectorAll('#title button'),function(b){return b.textContent}).join(', ')"));
                L("opened again: " + ok + ", first button: " + await GameEval("document.querySelector('#title button').textContent"));
                await GameClickOn("document.querySelector('#title button')"); await Delay(3000);
                bool held = await GameEval("document.pointerLockElement!==null") == "true";
                L("playing: " + (Path.GetFileName(dir).Contains("card") ? await GameEval("G.state") : (await GameUntil("G.state==='play'", 15000)).ToString())); await GameEval("window.__mark=4242"); string at0 = await GameEval("G.ch+' '+G.cp+' '+G.P.p.map(function(v){return v.toFixed(2)}).join()");
                CloseTablet(); await Delay(900);
                L("minimized while playing (mouse held " + held + "): waiting=" + gameHeld + " view kept=" + (gameCtl != null) + ", mouse free again=" + (Cursor.Clip == SystemInformation.VirtualScreen || Cursor.Clip.Width >= Screen.PrimaryScreen.Bounds.Width) + " " + Cursor.Clip);
                for (int i = 0; i < 40 && !GameFrozen; i++) await Delay(200);
                L("frozen while minimized=" + GameFrozen + " (expect True)");
                await Delay(6000);
                OpenTablet(); await Delay(1500);
                L("opened again: game open=" + gameVisible + " (expect True), frozen=" + GameFrozen + ", same game=" + await GameEval("window.__mark") + ", state " + await GameEval("G.state") + ", place " + at0 + " -> " + await GameEval("G.ch+' '+G.cp+' '+G.P.p.map(function(v){return v.toFixed(2)}).join()"));
                Shot(Path.Combine(dir, "r06_back.png"));
                Native.ForceForeground(webHost.Handle); await Delay(300); FocusGame(); await Delay(300);   // (a real click does this by itself)
                await GameClickOn("document.querySelector('#pause .bt button')"); await Delay(1200);
                L("GO ON -> state " + await GameEval("G.state") + ", sound " + await GameEval("SND.ac.state") + ", mouse held " + await GameEval("document.pointerLockElement!==null"));
                ToggleGame(); await Delay(500); L("GAME button: map visible=" + ctl.IsVisible + " waiting=" + gameHeld); ToggleGame(); await Delay(800); L("GAME button again: open=" + gameVisible + " same game=" + await GameEval("window.__mark"));
                game.ClickClose(); await Delay(600); L("X button: ended=" + (gameCtl == null && !gameHeld) + ", map visible=" + ctl.IsVisible);
                string tmpIni = Path.Combine(dir, "roll.ini"); cfg.Save(tmpIni); Config back = Config.Load(tmpIni);
                L("saved: " + back.RollSave + " = " + cfg.RollSave + ", settings " + back.RollSet + ", play test kept=" + back.PlayTest);
                L("DONE");
            }
            catch (Exception ex) { L("FAILED: " + ex); }
            Quit();
        }

        // ---------- developer test: --nighttest <folder> [atak|pilot] : Night Watch inside the real program ----------
        public async void RunNightTest(string dir)
        {
            StringBuilder log = new StringBuilder();
            Action<string> L = delegate (string s) { log.AppendLine(s); try { File.WriteAllText(Path.Combine(dir, "nighttest.txt"), log.ToString()); } catch { } };
            Func<string, System.Threading.Tasks.Task<string>> fps = async delegate (string what)
            {
                await GameEval("window.__f=[];(function(){var a=performance.now(),e=a+3500;(function k(t){window.__f.push(performance.now()-a);a=performance.now();if(a<e)requestAnimationFrame(k);})();})()");
                await Delay(3900);
                return what + ": " + await GameEval("(function(){var f=window.__f.slice(3).sort(function(a,b){return a-b;}),s=f.reduce(function(a,b){return a+b;},0);return (1000*f.length/s).toFixed(1)+' fps, 95% of frames under '+f[Math.floor(f.length*0.95)].toFixed(1)+' ms, worst '+f[f.length-1].toFixed(0)+' ms, scale '+GFX.scale+', '+GFX.w+'x'+GFX.h;})()");
            };
            try
            {
                int waited = 0;
                while ((ctl == null || !webShown || animating) && waited < 20000) { await Delay(200); waited += 200; }
                await Delay(1000);
                testPick = 0; cfg.NightSave = 0; cfg.RollSave = 777;
                PressExtra("GAME");
                L("list of games ready: " + await GameUntil("window.__gm===1", 12000));
                await Delay(500); Shot(Path.Combine(dir, "n01_list.png"));
                System.Diagnostics.Stopwatch sw = System.Diagnostics.Stopwatch.StartNew();
                await GameClickOn("document.getElementById('g3')");
                bool ok = await GameUntil("window.__rcReady===true", 45000);
                L("Night Watch ready: " + ok + " after " + sw.ElapsedMilliseconds + " ms; pick=" + gamePick + "; panel " + game.Width + " of " + webHost.ClientSize.Width + "; map page visible=" + ctl.IsVisible + " (expect False)");
                L("page errors: " + await GameEval("(window.__err||[]).join('; ')") + "  gl error " + await GameEval("GFX.gl.getError()"));
                await Delay(1200); L(await fps("title screen"));
                Native.ForceForeground(webHost.Handle); await Delay(300); FocusGame(); await Delay(300);
                await GameClickOn("[].filter.call(document.querySelectorAll('#title button'),function(b){return /NEW GAME/.test(b.textContent);})[0]");
                L("night one starts: " + await GameUntil("G.state==='play'", 15000) + ", mouse held " + await GameEval("document.pointerLockElement!==null") + ", sound " + await GameEval("SND.ac.state"));
                await Delay(900); L(await fps("guard room")); Shot(Path.Combine(dir, "n02_room.png"));
                await GameKey("Tab", "Tab", 9, null); await Delay(500);
                L("TAB: camera " + await GameEval("NW.cam")); L(await fps("one camera"));
                await GameKey("9", "Digit9", 57, "9"); await Delay(300); L("9: camera " + await GameEval("NW.cam"));
                await GameKey("e", "KeyE", 69, "e"); await Delay(300); L("E: camera " + await GameEval("NW.cam"));
                await GameEval("window.__bot=1;G.begin(3,0)"); L("night three: " + await GameUntil("G.state==='play'", 15000));
                await GameEval("(function(){G.god=true;['ai','ev','gh','fuse'].forEach(function(t){G.cancel(t);});NW.ring=null;var P=G.P,N=G.N;P.p=[-0.8,0,2.6];P.torch=true;N.place([-3.4,0,2.7],Math.PI/2);N.look=function(){return P.cam;};setInterval(function(){if(!NW.cam)P.yaw+=0.02;},16);})()");
                await Delay(600); L(await fps("looking round with him at the door")); Shot(Path.Combine(dir, "n03_him.png"));
                await GameEval("G.P.p=[-4,0,2]"); await Delay(500); L(await fps("out in the corridor"));
                L("errors: " + await GameEval("(window.__err||[]).join('; ')") + "  gl error " + await GameEval("GFX.gl.getError()"));
                await GameEval("window.chrome.webview.postMessage('rc:5');window.chrome.webview.postMessage('nw:999999')"); await Delay(300);
                L("messages it may not send are ignored: " + (cfg.RollSave == 777) + " " + (cfg.NightSave < 1 << 17));
                await GameEval("G.ch=3;G.top=3;NW.learn={W:2,E:0,H:4};APP.save()"); await Delay(400);
                PickGame(0); L("back to the list: " + await GameUntil("window.__gm===1", 8000) + ", progress line " + await GameEval("document.getElementById('t3').textContent"));
                cfg.PlayTest = true; PickGame(3); ok = await GameUntil("window.__rcReady===true", 45000); await Delay(300);
                L("opened again: " + ok + ", god=" + await GameEval("!!G.god") + ", learned " + await GameEval("JSON.stringify(NW.learn)") + ", buttons " + await GameEval("[].map.call(document.querySelectorAll('#title button'),function(b){return b.textContent}).join(', ')"));
                Native.ForceForeground(webHost.Handle); await Delay(200); FocusGame(); await Delay(200);
                await GameClickOn("document.querySelector('#title button')"); await GameUntil("G.state==='play'", 15000); await Delay(500);
                CloseTablet(); await Delay(900); for (int i = 0; i < 40 && !GameFrozen; i++) await Delay(200);
                L("minimized: waiting=" + gameHeld + ", frozen=" + GameFrozen + " (expect True)");
                OpenTablet(); await Delay(1500);
                L("opened again: game open=" + gameVisible + ", state " + await GameEval("G.state") + " (expect pause), night " + await GameEval("G.ch"));
                game.ClickClose(); await Delay(600); L("X button: ended=" + (gameCtl == null && !gameHeld) + ", map visible=" + ctl.IsVisible);
                string tmpIni = Path.Combine(dir, "night.ini"); cfg.Save(tmpIni); Config back = Config.Load(tmpIni);
                L("saved: " + back.NightSave + " = " + cfg.NightSave + ", Roll Call's own save untouched=" + (back.RollSave == 777));
                L("DONE");
            }
            catch (Exception ex) { L("FAILED: " + ex); }
            Quit();
        }

        public async void RunGameTest(string dir)
        {
            StringBuilder log = new StringBuilder();
            Action<string> L = delegate (string s) { log.AppendLine(s); try { File.WriteAllText(Path.Combine(dir, "gametest.txt"), log.ToString()); } catch { } };
            try
            {
                int waited = 0;
                while ((ctl == null || !webShown || animating) && waited < 20000) { await Delay(200); waited += 200; }
                L("ready after " + waited + " ms; open=" + open + " webShown=" + webShown + " layout=" + cfg.Layout);
                await Delay(2500);
                int mainW0 = ctl.Bounds.Width, hostW = webHost.ClientSize.Width;
                Shot(Path.Combine(dir, "g01_before.png"));
                if (!IsPilot)
                {
                    PointF gb = GameBtnCenter(frame.Width);
                    L("GAME button hit-test: " + HitExtra(new Point((int)gb.X, (int)gb.Y)) + "  others: " + HitExtra(Point.Round(LiveBtnCenter(frame.Width))) + " " + HitExtra(Point.Round(TimerBtnCenter(frame.Width))) + " " + HitExtra(Point.Round(NotesBtnCenter(frame.Width))));
                    hoverKey = "GAME"; RenderState(true); await Delay(300); Shot(Path.Combine(dir, "g02_hover_hint.png")); hoverKey = null; RenderState(true);
                    menu.Show(new Point(frame.Left + 60, frame.Top + 60)); await Delay(400); ShotRect(menu.Bounds, Path.Combine(dir, "g02b_menu.png")); menu.Close(); await Delay(200);
                }

                PressExtra("GAME");
                bool ready = await GameReady(10000);
                L("game opened: ready=" + ready + "  label=" + KeyTextFor("GAME"));
                await Delay(1500);
                L("panel " + game.Width + " of " + hostW + " = " + (game.Width / (double)hostW).ToString("0.000") + " (expect about 0.33); page view " + mainW0 + " -> " + ctl.Bounds.Width + "; game view " + gameCtl.Bounds + " vs " + game.ViewArea);
                L("page errors: " + await GameEval("window.__err.join('; ')"));
                L("sounds loaded: " + await GameEval("window.__rrAudio()"));
                Shot(Path.Combine(dir, "g03_title.png"));

                // ---------- steering and keys ----------
                await GameEval("window.__rrFreeze(true)");
                await GameKey("Enter", "Enter", 13, null); await Delay(250);
                L("a key on the title screen starts: " + Short(await GameEval("window.__rr()")));
                await Delay(200); L("his voice as it starts (expect one voice, music at 0.3): " + await GameEval("window.__rrAudio()"));
                await GameEval("window.__rrBest(99999);window.__rrFreeze(true);window.__rrClear();window.__rrSpawn('train',1,0.1);for(var i=0;i<150;i++)window.__rrStep(0.01);"); await Delay(200);
                L("caught (expect no voice): " + await GameEval("window.__rrAudio()"));
                string heard = "";
                for (int v = 0; v < 6; v++)
                {
                    if (v > 0) { await GameEval("window.__rrClear();window.__rrSpawn('train',1,0.1);for(var i=0;i<150;i++)window.__rrStep(0.01);"); await Delay(100); }
                    await GameKey(" ", "Space", 32, " "); await Delay(300);
                    heard += await GameEval("JSON.parse(window.__rrAudio()).voice") + " ";
                }
                L("six more runs (expect no 0 and no number twice in a row): " + heard);
                await Delay(6800); L("he has finished (expect no voice, music at 0.75): " + await GameEval("window.__rrAudio()"));
                await GameEval("window.__rrBest(0)");
                string setup = "window.__rrStart();window.__rrFreeze(true);window.__rrClear();";
                await GameEval(setup);
                string st = "";
                await GameKey("ArrowLeft", "ArrowLeft", 37, null); st += "left->" + Num(await GameEval("window.__rr()"), "lane") + " ";
                await GameKey("ArrowLeft", "ArrowLeft", 37, null); st += "left->" + Num(await GameEval("window.__rr()"), "lane") + " ";
                await GameKey("d", "KeyD", 68, "d"); st += "D->" + Num(await GameEval("window.__rr()"), "lane") + " ";
                await GameKey("ArrowRight", "ArrowRight", 39, null); st += "right->" + Num(await GameEval("window.__rr()"), "lane") + " ";
                await GameKey("a", "KeyA", 65, "a"); st += "A->" + Num(await GameEval("window.__rr()"), "lane");
                L("steering (expect 0 0 1 2 1): " + st);

                // ---------- the rules (stepped by hand, so the result never depends on timing) ----------
                Func<int, string> step = delegate (int n) { return "(function(){for(var i=0;i<" + n + ";i++)window.__rrStep(0.01);return window.__rr();})()"; };
                L("rules:");
                await GameEval(setup + "window.__rrSpawn('bar',1,0.2);");
                L("  hurdle, no jump (TRIP, gap 0.48)          -> " + Short(await GameEval(step(70))));
                await GameEval(setup + "window.__rrSpawn('bar',1,0.2);"); await GameKey("ArrowUp", "ArrowUp", 38, null);
                L("  hurdle, jumped (clean, gap 1)             -> " + Short(await GameEval(step(70))));
                await GameEval(setup + "window.__rrSpawn('duck',1,0.2);"); await GameKey("ArrowDown", "ArrowDown", 40, null);
                L("  low bar, slid under (clean)               -> " + Short(await GameEval(step(70))));
                await GameEval(setup + "window.__rrSpawn('over',1,0.2);");
                L("  gantry, standing (TRIP)                   -> " + Short(await GameEval(step(70))));
                await GameEval(setup + "window.__rrSpawn('train',1,0.2);");
                L("  train head-on (CAUGHT)                    -> " + Short(await GameEval(step(70))));
                await GameEval(setup + "window.__rrSpawn('train',0,-0.1,0.9);"); await GameKey("ArrowLeft", "ArrowLeft", 37, null);
                L("  into a train's side (TRIP, back lane 1)   -> " + Short(await GameEval(step(30))));
                await GameEval(setup + "window.__rrSpawn('ramp',1,0.2,0.28);window.__rrSpawn('train',1,0.48,0.9);");
                L("  ramp then train (on the roof, pos 1.5)    -> " + Short(await GameEval(step(120))));
                await GameEval(setup + "window.__rrGate(0.3,'closed,open,train');");
                L("  open tunnel (clean)                       -> " + Short(await GameEval(step(130))));
                await GameEval(setup + "window.__rrGate(0.3,'closed,open,train');"); await GameKey("ArrowLeft", "ArrowLeft", 37, null);
                L("  shuttered tunnel (CAUGHT)                 -> " + Short(await GameEval(step(80))));
                L("  300 random walls (bad 0): " + await GameEval("window.__rrGateStats()"));

                // ---------- power-ups ----------
                L("power-ups:");
                await GameEval(setup + "window.__rrPower('magnet');window.__rrSpawn('coin',0,0.3);window.__rrSpawn('coin',2,0.35);");
                L("  magnet pulls coins from other lanes (coins 2)       -> " + Short(await GameEval(step(90))));
                await GameEval(setup + "window.__rrPower('sneakers');window.__rrSpawn('train',1,0.5,0.9);"); await GameEval(step(20)); await GameKey("ArrowUp", "ArrowUp", 38, null);
                L("  super sneakers jump onto a train (play, pos 1.5)     -> " + Short(await GameEval(step(110))));
                await GameEval(setup + "window.__rrPower('shield');window.__rrSpawn('bar',1,0.2);");
                L("  shield takes a trip (gap 1, shield gone)             -> " + Short(await GameEval(step(70))));
                await GameEval(setup + "window.__rrPower('shield');window.__rrSpawn('train',1,0.2);");
                L("  shield smashes through a train (play, shield gone)   -> " + Short(await GameEval(step(70))));
                await GameEval(setup + "window.__rrPower('shield');window.__rrGate(0.3,'closed,open,open');"); await GameKey("ArrowLeft", "ArrowLeft", 37, null);
                L("  shield smashes through a shutter (play)              -> " + Short(await GameEval(step(100))));
                await GameEval(setup + "window.__rrSpawn('coin',1,0.2);");
                string plain = await GameEval(step(60));
                await GameEval(setup + "window.__rrPower('x2');window.__rrSpawn('coin',1,0.2);");
                string doubled = await GameEval(step(60));
                L("  2x score: plain " + Num(plain, "score") + " vs doubled " + Num(doubled, "score"));
                await GameEval(setup + "window.__rrSpawn('power',1,0.2,0,0,'magnet');");
                L("  picking one up in the lane (magnet true)             -> " + Short(await GameEval(step(60))));

                await GameEval(setup + "window.__rrPower('jeep');window.__rrSpawn('train',1,0.3);window.__rrSpawn('bar',1,0.6);window.__rrSpawn('over',1,0.9);");
                L("  jeep drives through everything (play, gap 1)         -> " + Short(await GameEval(step(150))));
                L("  jeep runs out, back on foot (jeep false)             -> " + Num(await GameEval(step(650)), "gap") + " " + (await GameEval("JSON.parse(window.__rr()).jeep")));
                await GameEval(setup + "window.__rrSetGap(0.3);"); await GameKey("e", "KeyE", 69, "e");
                L("  smoke grenade loses him (gap 1, smoke 1 -> 0)        -> gap " + Num(await GameEval("window.__rr()"), "gap") + " smoke " + Num(await GameEval("window.__rr()"), "smoke"));
                await GameEval(setup + "window.__rrTube(-0.1,3);"); double nvIn = Num(await GameEval(step(80)), "nv"), nvOut = Num(await GameEval(step(600)), "nv");
                L("  dark tunnel: night vision " + nvIn + " inside, " + nvOut + " after (expect 1 then 0)");
                await GameEval(setup + "for(var i=0;i<34;i++)window.__rrSpawn('coin',1,0.1+i*0.05);");
                L("  coins in a row raise the combo (expect 2 or more)    -> x" + Num(await GameEval(step(330)), "combo"));
                L("  a long run by itself, 60 s of game time              -> " + await GameEval("(function(){window.__rrStart();window.__rrFreeze(true);var most=0,mode='';for(var i=0;i<6000;i++){window.__rrPower('shield');window.__rrStep(0.01);var r=i%50?0:JSON.parse(window.__rr());if(r){most=Math.max(most,r.items+r.scn);mode=r.mode;}}return mode+', most things at once '+most+', errors '+window.__err.length;})()"));

                // ---------- sound ----------
                L("sound:");
                await GameKey("w", "KeyW", 87, "w");   // (any key press lets the page start its sound)
                await GameEval(setup + "window.__rrStep(0.01);"); await Delay(500);
                L("  running            (music)                 -> " + await GameEval("window.__rrAudio()"));
                await GameEval("window.__rrSpawn('bar',1,0.05);" + step(10).Replace("return window.__rr();", "return 0;")); await Delay(300);
                L("  tripped            (music low, theme, sting) -> " + await GameEval("window.__rrAudio()"));
                await GameEval("window.__rrSetGap(0.97);window.__rrStep(0.01);"); await Delay(300);
                L("  chaser gone        (music only)            -> " + await GameEval("window.__rrAudio()"));
                await GameEval("window.__rrSpawn('train',1,0.01);window.__rrStep(0.02);"); await Delay(300);
                L("  caught             (slowed only)           -> " + await GameEval("window.__rrAudio()"));
                await GameEval(setup); await Delay(300);
                await GameKey("p", "KeyP", 80, "p"); await Delay(300);
                L("  P pauses           (suspended)             -> " + await GameEval("window.__rrAudio()") + "  " + Short(await GameEval("window.__rr()")));
                await GameKey("w", "KeyW", 87, "w"); await Delay(100);
                L("  any key: countdown                         -> " + Short(await GameEval("window.__rr()")));
                await GameEval(step(140)); await Delay(300);
                L("  then it runs again (running)               -> " + await GameEval("window.__rrAudio()") + "  " + Short(await GameEval("window.__rr()")));

                // ---------- volume meter and mute ----------
                int v0 = cfg.GameVolume;
                await GameKey("-", "Minus", 189, "-"); await Delay(300);
                L("volume: '-' key " + v0 + " -> saved " + cfg.GameVolume + " (expect " + (v0 - 10) + ")  page " + Num(await GameEval("window.__rr()"), "vol"));
                await GameKey("m", "KeyM", 77, "m"); await Delay(300);
                L("  M mutes: saved muted=" + cfg.GameMuted + "  " + await GameEval("window.__rrAudio()"));
                await GameKey("m", "KeyM", 77, "m"); await Delay(300);
                L("  M again: saved muted=" + cfg.GameMuted);
                string uij = await GameEval("window.__rrUi()");
                double u = Num(uij, "u"), mx = Num(uij, "mx"), mw = Num(uij, "mw"), sy = Num(uij, "sy"), sx = Num(uij, "sx"), px = Num(uij, "px");
                await GameClick(mx + mw * 0.5, sy + u / 2); await Delay(400);
                L("  click the middle of the meter -> saved " + cfg.GameVolume + " (expect 50)");
                await GameClick(sx + u / 2, sy + u / 2); await Delay(400);
                L("  click the speaker -> muted=" + cfg.GameMuted + " (expect True)");
                await GameClick(mx + mw * 0.8, sy + u / 2); await Delay(400);
                L("  click the meter while muted -> muted=" + cfg.GameMuted + " volume " + cfg.GameVolume + " (expect False 80)");
                await GameEval(setup); await Delay(200);
                await GameClick(px + u / 2, sy + u / 2); await Delay(300);
                L("  pause button -> " + Short(await GameEval("window.__rr()")));

                // ---------- the screen is only redrawn when something moves ----------
                await GameEval("window.__rrFreeze(false)");
                await Delay(1500);
                int d0 = (int)Num("{\"d\":" + await GameEval("window.__rrDraws") + "}", "d");
                await Delay(1000);
                int d1 = (int)Num("{\"d\":" + await GameEval("window.__rrDraws") + "}", "d");
                L("redraws while paused for 1 s: " + (d1 - d0) + " (expect 0)");

                // ---------- pictures ----------
                string pics = "for(var i=0;i<260;i++){window.__rrStep(0.02);window.__rrClear();}";
                await GameEval(setup + pics + "window.__rrSpawn('ramp',0,0.3,0.28);window.__rrSpawn('train',0,0.58,0.9);window.__rrSpawn('train',2,0.75,0.5);window.__rrSpawn('coin',1,0.35);window.__rrSpawn('coin',1,0.45);window.__rrSpawn('power',1,0.7,0,0,'magnet');window.__rrPower('shield');window.__rrPower('x2');window.__rrStep(0.001);");
                await Delay(1300); Shot(Path.Combine(dir, "g04_play.png"));
                await GameEval(setup + pics + "window.__rrSetDist(20);window.__rrSpawn('bar',0,0.3);window.__rrSpawn('duck',2,0.45);window.__rrPower('magnet');window.__rrPower('sneakers');window.__rrStep(0.001);");
                await Delay(1300); Shot(Path.Combine(dir, "g05_night.png"));
                await GameEval(setup + pics + "window.__rrSetDist(47);window.__rrGate(0.55,'closed,open,train');window.__rrStep(0.001);");
                await Delay(1300); Shot(Path.Combine(dir, "g06_day_gate.png"));
                await GameKey("p", "KeyP", 80, "p"); await Delay(400); Shot(Path.Combine(dir, "g07_paused.png"));
                await GameEval(setup + "window.__rrSpawn('bar',1,0.2);" + step(65).Replace("return window.__rr();", "return 0;")); await Delay(500);
                Shot(Path.Combine(dir, "g08_tripped.png"));
                await GameEval(step(110)); await GameEval("window.__rrSpawn('bar',1,0.0);"); await GameEval(step(40));
                await GameEval("(function(){var n=0;while(n<400){window.__rrStep(0.01);n++;if(JSON.parse(window.__rr()).mode==='over')break;}return n;})()");
                await GameEval("window.__rrStep(0.15);"); await Delay(300);
                Shot(Path.Combine(dir, "g09_caught.png"));

                // ---------- saved best score ----------
                await GameEval(setup + "window.__rrFreeze(true);");
                await GameEval(step(300));
                await GameEval("window.__rrSpawn('train',1,0.0);window.__rrStep(0.01);"); await Delay(400);
                int saved = cfg.GameBest;
                L("best score: saved " + saved + " after a run (expect above 0), page says " + Num(await GameEval("window.__rr()"), "best"));

                // ---------- a new best plays the jeep film, then it goes back to the camp ----------
                await GameEval("(function(){for(var i=0;i<860;i++)window.__rrStep(0.01);})()"); await Delay(300);
                L("new best -> " + await GameEval("(function(){for(var i=0;i<20;i++)window.__rrStep(0.01);return JSON.parse(window.__rr()).mode;})()") + " (expect cine)");
                await GameEval("(function(){for(var i=0;i<450;i++)window.__rrStep(0.01);window.__rrFreeze(false);})()"); await Delay(700); await GameEval("window.__rrFreeze(true)"); await Delay(200);
                Shot(Path.Combine(dir, "g09b_film.png"));
                L("film over -> " + await GameEval("(function(){for(var i=0;i<1000;i++)window.__rrStep(0.01);window.__rrFreeze(false);return JSON.parse(window.__rr()).mode;})()") + " (expect title)  errors: " + await GameEval("window.__err.join('; ')"));
                L("speed: " + await GameEval("window.__rrStats()"));

                // ---------- the real keyboard, only if this window really has it (never into another program) ----------
                await GameEval("window.__rrStart();window.__rrFreeze(true);window.__rrClear();");
                Native.ForceForeground(webHost.Handle); await Delay(500);
                FocusGame(); await Delay(400);
                IntPtr fg = Native.GetForegroundWindow(); uint fpid; Native.GetWindowPid(fg, out fpid);
                if (fpid == myPid)
                {
                    string real = "";
                    foreach (string k in new string[] { "{LEFT}", "{RIGHT}", "d", "a" })
                    {
                        Native.GetWindowPid(Native.GetForegroundWindow(), out fpid);
                        if (fpid != myPid) { real += "[keyboard lost to another window, stopped]"; break; }
                        SendKeys.SendWait(k); await Delay(150);
                        real += k + "=" + Num(await GameEval("window.__rr()"), "lane") + " ";
                    }
                    L("real keyboard lanes (expect 0 1 2 1): " + real);
                }
                else L("real-keyboard check skipped (this program was not in front)");

                // ---------- the lock-down ----------
                await GameEval("window.__net='pending';fetch('https://example.com/').then(function(){window.__net='REACHED';}).catch(function(){window.__net='refused';});window.__pop=String(window.open('https://example.com/'));var f=document.createElement('iframe');f.src='https://example.com/';document.body.appendChild(f);");
                await Delay(1500);
                L("page tries the internet -> " + await GameEval("window.__net") + "  window.open -> " + await GameEval("window.__pop"));
                gameCtl.CoreWebView2.Navigate("https://example.com/"); await Delay(1200);
                L("navigating away -> still the game: " + (await GameEval("typeof window.__rr")).Contains("function"));
                await GameEval("window.chrome.webview.postMessage('best:99999999');window.chrome.webview.postMessage('vol:500');window.chrome.webview.postMessage('url:https://evil');"); await Delay(400);
                L("bad messages ignored: best " + cfg.GameBest + " (was " + saved + "), volume " + cfg.GameVolume);

                // ---------- closing, reopening, taking turns ----------
                game.ClickClose(); await Delay(700);
                L("close button -> visible=" + gameVisible + " view thrown away=" + (gameCtl == null) + "  page view back to " + ctl.Bounds.Width + " (was " + mainW0 + ")");
                PressExtra("GAME"); bool again = await GameReady(10000); await Delay(1200);
                L("reopened -> ready=" + again + " best on the title " + Num(await GameEval("window.__rr()"), "best") + " (expect " + cfg.GameBest + "), volume " + Num(await GameEval("window.__rr()"), "vol"));
                ShowNotes(true); await Delay(500);
                L("notes opened -> game visible=" + gameVisible + " waiting=" + gameHeld);
                ShowGame(true); await GameReady(10000);
                L("game again -> notes=" + notesVisible + " game=" + gameVisible);
                ShowTools(0); await Delay(400);
                L("tools opened -> game visible=" + gameVisible);
                ShowGame(true); await GameReady(10000);
                await GameEval("window.__rrStart();window.__mark=77"); await Delay(600);
                CloseTablet(); await Delay(800);
                L("tablet minimized -> game=" + gameVisible + " waiting=" + gameHeld);
                OpenTablet(); await Delay(1200); L("opened again -> game=" + gameVisible + " same=" + await GameEval("window.__mark") + " " + await GameEval("window.__rr()")); CloseTablet(); await Delay(800);
                PressExtra("GAME"); await GameReady(10000); await Delay(800);
                L("pressed GAME while minimized -> open=" + open + " game=" + gameVisible);
                Shot(Path.Combine(dir, "g10_from_minimized.png"));
                // open and close quickly many times: nothing may break
                for (int i = 0; i < 6; i++) { ShowGame(false); await Delay(30); ShowGame(true); await Delay(30); ShowGame(false); await Delay(10); }
                ShowGame(true); bool stable = await GameReady(10000);
                L("after fast open/close x6 -> ready=" + stable);
                ShowGame(false);

                // ---------- several songs ----------
                List<string> songs = GameSounds.Songs();
                L("songs found: " + songs.Count);
                if (songs.Count > 1)
                {
                    ShowGame(true); await GameReady(10000); await Delay(2500);
                    await GameEval("window.__rrStart()"); await Delay(1500);
                    string s1 = await GameEval("window.__rrSongs()"); await Delay(6000); string s2 = await GameEval("window.__rrSongs()");
                    await GameEval("window.__rrMenu('',0)"); await Delay(1500); await GameEval("window.__rrStart()"); await Delay(1200); string s3 = await GameEval("window.__rrSongs()");
                    L("  first run " + s1 + "  after a song ended " + s2 + "  next run " + s3 + "   (expect the number to go up, always playing)");
                    ShowGame(false);
                }

                // ---------- settings file ----------
                string tmpIni = Path.Combine(dir, "game.ini");
                cfg.Save(tmpIni); Config back = Config.Load(tmpIni);
                L("settings round trip: volume " + back.GameVolume + " muted " + back.GameMuted + " best " + back.GameBest);
                File.WriteAllText(tmpIni, "Page3=MAP,WEB,NOTE,TIME,LIVE,PAGE,SET,UPD,CLRD,NONE,NONE,NONE,BACK,FWD,RFSH,ADS,LOCK,XPAR,PR1,PR2,PR3,UTC,SHOT,CPY\r\nGameVolume=900\r\nGameBest=-5\r\n");
                back = Config.Load(tmpIni);
                L("old page 3 -> " + back.Pages[2][9] + " (expect GAME); out-of-range values -> volume " + back.GameVolume + " best " + back.GameBest);

                // ---------- security checks of the other fixes ----------
                L("plain-http allowed only on your network: localhost=" + IsLocalHost("localhost") + " 192.168.1.5=" + IsLocalHost("192.168.1.5") + " 172.20.0.1=" + IsLocalHost("172.20.0.1") + " nas=" + IsLocalHost("nas") +
                    " | 10.example.com=" + IsLocalHost("10.example.com") + " 127.evil.net=" + IsLocalHost("127.evil.net") + " 192.168.evil.org=" + IsLocalHost("192.168.evil.org") + " 8.8.8.8=" + IsLocalHost("8.8.8.8"));
                Config mine = new Config(), theirs = new Config();
                theirs.Url = "https://phish.example/gate"; theirs.UpdateUrl = "https://evil.example/version.txt"; theirs.Bookmarks[0] = "x|https://bad.example"; theirs.HttpsOnly = false;
                L("import warning lists: " + ImportRisks(mine, theirs).Replace("\r\n", " | "));
                KeepOwnSensitive(mine, theirs);
                L("  'No' keeps own: url ok=" + (theirs.Url == mine.Url) + " https-only=" + theirs.HttpsOnly + " bookmarks cleared=" + (theirs.Bookmarks[0].Length == 0) + "; unchanged settings warn nothing: " + (ImportRisks(mine, new Config()).Length == 0));
                L("DONE");
            }
            catch (Exception ex) { L("EXCEPTION " + ex); }
            Quit();
        }

        // the interesting parts of the game's state, for the test log
        static string Short(string json)
        {
            string j = json.Replace("\\\"", "\"").Trim('"');
            Func<string, string> f = delegate (string name)
            {
                System.Text.RegularExpressions.Match mm = System.Text.RegularExpressions.Regex.Match(j, "\"" + name + "\":\"?([\\w\\.\\-]+)");
                return mm.Success ? mm.Groups[1].Value : "?";
            };
            if (!j.StartsWith("{")) return json;
            string extra = "";
            foreach (string k in new string[] { "shield", "magnet", "paused", "countdown", "stumble" }) if (f(k) == "true") extra += " " + k;
            return "mode=" + f("mode") + " lane=" + f("lane") + " pos=" + f("pos") + " gap=" + f("gap") + " coins=" + f("coins") + " score=" + f("score") + extra;
        }

        ToolsPanel tools;
        bool toolsVisible;
        int toolsTab;

        void InitTools()
        {
            tools = new ToolsPanel();
            tools.Visible = false;
            webHost.Controls.Add(tools);
            tools.CloseClicked += delegate { ShowTools(false); };
            tools.EscPressed += delegate { FocusPageNow(); };
            InitGame();
        }

        // a tab number (0 bearing/distance, 1 nine-line, 2 checklist) shows it; pressing the same tab again hides the panel
        void ShowTools(int tabIndex)
        {
            if (tools == null) return;
            if (toolsVisible && toolsTab == tabIndex) { ShowTools(false); return; }
            toolsTab = tabIndex;
            tools.SelectTab(tabIndex);
            ShowTools(true);
        }

        void ShowTools(bool show)
        {
            if (tools == null) return;
            if (show && notesVisible) { notesVisible = false; if (notes != null) notes.Save(); }
            if (show) HoldGame(false);
            toolsVisible = show;
            if (!show) tools.SaveAll();
            if (!open && !animating && show) { focusNotesOnOpen = false; OpenTablet(); }   // asked for while minimized: bring it up
            else if (webShown) PositionWeb();
            lastSig = ""; RenderState(true);
            if (show && !Program.TestMode && open) Native.ForceForeground(webHost.Handle);
            if (!show) FocusPageNow();
        }

        // ---------- mission log (page 4 of the notes pad) ----------
        void AddLogLine()
        {
            if (notes == null) return;
            DateTime d = cfg.Zulu ? DateTime.UtcNow : DateTime.Now;
            notes.AppendLog("[" + d.ToString("HH:mm:ss") + (cfg.Zulu ? "Z" : "") + "] ");
            if (toolsVisible) { toolsVisible = false; tools.SaveAll(); }
            HoldGame(false);
            notesVisible = true; focusNotesOnOpen = true;
            notes.GotoPage(3);
            if (!open && !animating) OpenTablet();
            else { if (webShown) PositionWeb(); if (!Program.TestMode) { Native.ForceForeground(webHost.Handle); notes.FocusBox(); } }
            lastSig = ""; RenderState(true);
        }

        void CopyLog()
        {
            try
            {
                if (notes != null && notes.LogText.Length > 0) { Clipboard.SetText(notes.LogText); HotkeyNote("Mission log copied"); }
                else HotkeyNote("The mission log is empty");
            }
            catch { }
        }

        // ---------- bookmarks ----------
        void OpenBookmark(int i)
        {
            string b = cfg.Bookmarks[i];
            int bar = b.IndexOf('|');
            string url = bar >= 0 ? b.Substring(bar + 1).Trim() : "";
            if (url.Length == 0) { HotkeyNote("Bookmark " + (i + 1) + " is empty - set it in Settings"); return; }
            string u = ResolveInput(url);
            if (u == null || ctl == null) return;
            try { ctl.CoreWebView2.Navigate(u); } catch { }
            FocusPageNow();
        }

        // ---------- game-aware: only show while the game is the window in front ----------
        bool gameHidden;

        bool GameInFront()
        {
            IntPtr fg = Native.GetForegroundWindow();
            if (fg == IntPtr.Zero) return !gameHidden;           // Windows is mid-switch: keep what we have
            uint pid; Native.GetWindowPid(fg, out pid);
            if (pid == myPid || (browserPid != 0 && pid == browserPid)) return true;   // our own windows (settings, menus) count
            try
            {
                string name = System.Diagnostics.Process.GetProcessById((int)pid).ProcessName;
                string want = cfg.GameProcess.EndsWith(".exe", StringComparison.OrdinalIgnoreCase) ? cfg.GameProcess.Substring(0, cfg.GameProcess.Length - 4) : cfg.GameProcess;
                return string.Equals(name, want, StringComparison.OrdinalIgnoreCase);
            }
            catch { return true; }
        }

        // Called from the 500 ms timer while the tablet is minimized.
        void ApplyGameVisibility()
        {
            bool hideIt = cfg.GameOnly && !GameInFront();
            if (hideIt && !gameHidden)
            {
                gameHidden = true;
                if (bezelShown) Native.ShowWindow(Handle, Native.SW_HIDE);
                if (LiveShown && webHost != null) Native.ShowWindow(webHost.Handle, Native.SW_HIDE);
            }
            else if (!hideIt && gameHidden) RestoreFromGameHidden();
        }

        void RestoreFromGameHidden()
        {
            gameHidden = false;
            if (bezelShown) { Native.ShowWindow(Handle, Native.SW_SHOWNOACTIVATE); RaiseBezel(); }
            if (LiveShown) WakeEngine();
            if (LiveShown && ctl == null) LiveShown = false;   // it was shut down meanwhile: the live view returns as soon as the page is back
            if (LiveShown && webHost != null) { ctl.IsVisible = true; Native.ShowWindow(webHost.Handle, Native.SW_SHOWNOACTIVATE); RaiseLive(); }
        }

        public void SetGameOnly(bool on)
        {
            cfg.GameOnly = on; SaveState();
            if (!on && gameHidden) RestoreFromGameHidden();
        }

        // ---------- settings: export / import / log folder / restart ----------
        bool noSave;   // set while importing, so closing the app doesn't overwrite what was just imported

        public void ExportSettings(IWin32Window parent)
        {
            using (SaveFileDialog dlg = new SaveFileDialog())
            {
                dlg.Title = "Export your Tac Map Overlay settings";
                dlg.Filter = "Settings file (*.ini)|*.ini"; dlg.FileName = "TacOverlay-settings.ini";
                if (dlg.ShowDialog(parent) != DialogResult.OK) return;
                try { SaveState(); FlushState(); File.Copy(cfgPath, dlg.FileName, true); HotkeyNote("Settings exported"); }
                catch (Exception ex) { MessageBox.Show(parent, "Couldn't export: " + ex.Message, "Tac Map Overlay"); }
            }
        }

        // returns true when the app is restarting with the imported settings
        public bool ImportSettings(IWin32Window parent)
        {
            using (OpenFileDialog dlg = new OpenFileDialog())
            {
                dlg.Title = "Import Tac Map Overlay settings"; dlg.Filter = "Settings file (*.ini)|*.ini|All files|*.*"; dlg.CheckFileExists = true;
                if (dlg.ShowDialog(parent) != DialogResult.OK) return false;
                try
                {
                    string text = File.ReadAllText(dlg.FileName);
                    if (text.IndexOf("ToggleKey", StringComparison.OrdinalIgnoreCase) < 0 && text.IndexOf("Url=", StringComparison.OrdinalIgnoreCase) < 0)
                    { MessageBox.Show(parent, "That doesn't look like a Tac Map Overlay settings file.", "Tac Map Overlay"); return false; }
                    if (MessageBox.Show(parent, "Replace your current settings with this file and restart the app?", "Tac Map Overlay",
                        MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) return false;
                    Config incoming = Config.Load(dlg.FileName);
                    // A settings file may come from someone else. It never changes where updates come from, and anything that
                    // changes where the tablet goes (or weakens the browser) is shown first.
                    incoming.UpdateUrl = cfg.UpdateUrl;
                    string changes = ImportRisks(cfg, incoming);
                    if (changes.Length > 0)
                    {
                        DialogResult r = MessageBox.Show(parent, "This file changes where the tablet goes or how safe it is:\r\n" + changes +
                            "\r\n\r\nOnly press Yes if you trust whoever gave you the file.\r\n\r\nYes = use these too.   No = keep your own for these, import the rest.",
                            "Tac Map Overlay - check this settings file", MessageBoxButtons.YesNoCancel, MessageBoxIcon.Warning, MessageBoxDefaultButton.Button2);
                        if (r == DialogResult.Cancel) return false;
                        if (r == DialogResult.No) KeepOwnSensitive(cfg, incoming);
                    }
                    File.Copy(cfgPath, cfgPath + ".bak", true);
                    incoming.Save(cfgPath);
                    noSave = true;
                    RestartApp();
                    return true;
                }
                catch (Exception ex) { MessageBox.Show(parent, "Couldn't import: " + ex.Message, "Tac Map Overlay"); return false; }
            }
        }

        // what an imported file would change that matters for safety (empty = nothing)
        static string ImportRisks(Config mine, Config theirs)
        {
            StringBuilder s = new StringBuilder();
            if (!theirs.Url.Trim().TrimEnd('/').Equals(mine.Url.Trim().TrimEnd('/'), StringComparison.OrdinalIgnoreCase)) s.Append("\r\n  Map address:  " + Cut(theirs.Url));
            if (!theirs.SearchUrl.Equals(mine.SearchUrl, StringComparison.OrdinalIgnoreCase)) s.Append("\r\n  Search page:  " + Cut(theirs.SearchUrl));
            for (int i = 0; i < 6; i++)
                if (theirs.Bookmarks[i].Length > 0 && theirs.Bookmarks[i] != mine.Bookmarks[i]) s.Append("\r\n  Bookmark " + (i + 1) + ":  " + Cut(theirs.Bookmarks[i]));
            if (mine.HttpsOnly && !theirs.HttpsOnly) s.Append("\r\n  Turns OFF 'only allow secure (https) sites'");
            if (mine.AdBlock && !theirs.AdBlock) s.Append("\r\n  Turns OFF the ad / tracker blocker");
            return s.ToString();
        }

        static string Cut(string s) { return s.Length > 90 ? s.Substring(0, 90) + "..." : s; }

        static void KeepOwnSensitive(Config mine, Config theirs)
        {
            theirs.Url = mine.Url; theirs.SearchUrl = mine.SearchUrl;
            theirs.Bookmarks = (string[])mine.Bookmarks.Clone();
            theirs.HttpsOnly = mine.HttpsOnly; theirs.AdBlock = mine.AdBlock;
        }

        // Restart with default settings. The old settings are kept as TacOverlay.ini.bak.
        public bool RestartInSafeMode(IWin32Window parent)
        {
            if (MessageBox.Show(parent, "Restart the app with DEFAULT settings?\r\n\r\nYour current settings are kept as TacOverlay.ini.bak.", "Tac Map Overlay",
                MessageBoxButtons.YesNo, MessageBoxIcon.Question) != DialogResult.Yes) return false;
            noSave = true;   // don't overwrite the settings file on the way out
            RestartApp("--safe");
            return true;
        }

        void RestartApp() { RestartApp(""); }

        void RestartApp(string extra)
        {
            try
            {
                ProcessStartInfo psi = new ProcessStartInfo(Application.ExecutablePath, ("--after-update " + System.Diagnostics.Process.GetCurrentProcess().Id + " " + extra).Trim());
                psi.WorkingDirectory = AppDomain.CurrentDomain.BaseDirectory;
                System.Diagnostics.Process.Start(psi);
            }
            catch { }
            Quit();
            Environment.Exit(0);
        }

        public void OpenLogFolder()
        {
            try { Directory.CreateDirectory(AppLog.Dir); System.Diagnostics.Process.Start("explorer.exe", "\"" + AppLog.Dir + "\""); } catch { }
        }

        // ---------- saved layouts ----------
        public void SavePreset(int i)
        {
            cfg.Presets[i] = string.Join("|", new string[] {
                cfg.OpenSize.ToString(), cfg.Anchor, (cfg.CX == int.MinValue ? "" : cfg.CX.ToString()), (cfg.CY == int.MinValue ? "" : cfg.CY.ToString()),
                cfg.Opacity.ToString(), cfg.PageWidth.ToString(), cfg.ShowPanel ? "1" : "0", cfg.ShowLabels ? "1" : "0", cfg.LabelInset ? "1" : "0" });
            SaveState();
            HotkeyNote("Layout saved as preset " + (i + 1));
        }

        void ApplyPreset(int i)
        {
            string s = cfg.Presets[i];
            if (s.Length == 0) { HotkeyNote("Preset " + (i + 1) + " is empty - save one in Settings"); return; }
            string[] p = s.Split('|');
            if (p.Length < 9) return;
            int n;
            if (int.TryParse(p[0], out n)) cfg.OpenSize = Math.Max(25, Math.Min(90, n));
            if (p[1] == "center" || p[1] == "bottomright" || p[1] == "custom") cfg.Anchor = p[1];
            if (int.TryParse(p[2], out n)) cfg.CX = n; else cfg.CX = int.MinValue;
            if (int.TryParse(p[3], out n)) cfg.CY = n; else cfg.CY = int.MinValue;
            if (cfg.Anchor == "custom" && (cfg.CX == int.MinValue || cfg.CY == int.MinValue)) cfg.Anchor = "center";
            if (int.TryParse(p[4], out n)) cfg.Opacity = Math.Max(25, Math.Min(100, n));
            if (int.TryParse(p[5], out n)) cfg.PageWidth = Math.Max(500, Math.Min(2400, n));
            cfg.ShowPanel = p[6] == "1"; cfg.ShowLabels = p[7] == "1"; cfg.LabelInset = p[8] == "1";
            ApplyMode();
            MoveToOpenRect();                  // re-places the tablet (open or minimized) with the new size / position
            if (webShown) PositionWeb();
            lastSig = ""; RenderState(true);
            HotkeyNote("Preset " + (i + 1) + " applied");
        }
    }
}
