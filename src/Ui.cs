// The look and feel: colours and fonts, drawn buttons and icons, the screen-synchronised animation clock, and the tablet's
// own controls (glowing buttons, tooltips, the screen "waking up", panels sliding in).
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;

namespace TacOverlay
{
    static class Ui
    {
        public static readonly Color Bg = Color.FromArgb(15, 18, 13), Raised = Color.FromArgb(29, 34, 25), Field = Color.FromArgb(9, 11, 8), Line = Color.FromArgb(52, 60, 44),
            Fg = Color.FromArgb(222, 229, 208), Dim = Color.FromArgb(138, 149, 122), Green = Color.FromArgb(162, 222, 92), Amber = Color.FromArgb(255, 166, 38), Red = Color.FromArgb(240, 98, 78);

        static string face;
        // Bahnschrift comes with Windows 10 and 11; anything older gets Segoe UI
        public static string Face
        {
            get
            {
                if (face != null) return face;
                face = "Segoe UI";
                try { using (FontFamily f = new FontFamily("Bahnschrift")) face = f.Name; } catch { }
                return face;
            }
        }

        public static Color Mix(Color a, Color b, float t)
        {
            t = Math.Max(0f, Math.Min(1f, t));
            return Color.FromArgb((int)(a.A + (b.A - a.A) * t), (int)(a.R + (b.R - a.R) * t), (int)(a.G + (b.G - a.G) * t), (int)(a.B + (b.B - a.B) * t));
        }

        public static float Smooth(float t) { t = Math.Max(0f, Math.Min(1f, t)); return t * t * (3f - 2f * t); }
        public static float Out(float t) { t = Math.Max(0f, Math.Min(1f, t)); float u = 1f - t; return 1f - u * u * u * u; }

        public static GraphicsPath Round(RectangleF r, float rad)
        {
            float d = Math.Max(0.1f, Math.Min(rad * 2f, Math.Min(r.Width, r.Height)));
            GraphicsPath p = new GraphicsPath();
            p.AddArc(r.X, r.Y, d, d, 180, 90); p.AddArc(r.Right - d, r.Y, d, d, 270, 90);
            p.AddArc(r.Right - d, r.Bottom - d, d, d, 0, 90); p.AddArc(r.X, r.Bottom - d, d, d, 90, 90);
            p.CloseFigure();
            return p;
        }

        // a soft round light
        public static void Glow(Graphics g, float cx, float cy, float r, Color c, float strength)
        {
            int a = (int)(255 * Math.Max(0f, Math.Min(1f, strength)));
            if (a < 3 || r < 1f) return;
            using (GraphicsPath p = new GraphicsPath())
            {
                p.AddEllipse(cx - r, cy - r, r * 2, r * 2);
                using (PathGradientBrush b = new PathGradientBrush(p))
                {
                    b.CenterPoint = new PointF(cx, cy);
                    ColorBlend cb = new ColorBlend(3);
                    cb.Positions = new float[] { 0f, 0.45f, 1f };
                    cb.Colors = new Color[] { Color.FromArgb(0, c), Color.FromArgb(a / 3, c), Color.FromArgb(a, c) };
                    b.InterpolationColors = cb;
                    g.FillPath(b, p);
                }
            }
        }

        // ---------- icons (drawn, so they are crisp at any size) ----------
        public enum Icon { None, Gear, Globe, Live, Timer, Notes, Game, Back, Forward, Reload, Stop, Home, Shield, Close, Lock, Warn, Side, Full }

        public static void DrawIcon(Graphics g, Icon ic, float cx, float cy, float r, Color c, float weight)
        {
            using (Pen p = new Pen(c, Math.Max(1.1f, weight)))
            using (Brush b = new SolidBrush(c))
            {
                p.StartCap = p.EndCap = LineCap.Round; p.LineJoin = LineJoin.Round;
                switch (ic)
                {
                    case Icon.Gear:
                        for (int i = 0; i < 8; i++)
                        {
                            double a = i * Math.PI / 4; float co = (float)Math.Cos(a), si = (float)Math.Sin(a);
                            using (Pen t = new Pen(c, r * 0.36f)) g.DrawLine(t, cx + co * r * 0.62f, cy + si * r * 0.62f, cx + co * r, cy + si * r);
                        }
                        using (Pen ring = new Pen(c, r * 0.38f)) g.DrawEllipse(ring, cx - r * 0.56f, cy - r * 0.56f, r * 1.12f, r * 1.12f);
                        break;
                    case Icon.Globe:
                        g.DrawEllipse(p, cx - r, cy - r, r * 2, r * 2);
                        g.DrawEllipse(p, cx - r * 0.44f, cy - r, r * 0.88f, r * 2);
                        g.DrawLine(p, cx - r, cy, cx + r, cy);
                        break;
                    case Icon.Live:
                        using (GraphicsPath s = Round(new RectangleF(cx - r, cy - r * 0.76f, r * 2, r * 1.52f), r * 0.24f)) g.DrawPath(p, s);
                        using (GraphicsPath s = Round(new RectangleF(cx + r * 0.02f, cy - r * 0.02f, r * 0.74f, r * 0.54f), r * 0.12f)) g.FillPath(b, s);
                        break;
                    case Icon.Timer:
                        g.DrawEllipse(p, cx - r * 0.86f, cy - r * 0.70f, r * 1.72f, r * 1.72f);
                        g.DrawLine(p, cx, cy + r * 0.16f, cx + r * 0.36f, cy - r * 0.26f);
                        g.DrawLine(p, cx - r * 0.26f, cy - r * 1.02f, cx + r * 0.26f, cy - r * 1.02f);
                        break;
                    case Icon.Notes:
                        using (GraphicsPath s = Round(new RectangleF(cx - r * 0.76f, cy - r, r * 1.52f, r * 2f), r * 0.24f)) g.DrawPath(p, s);
                        for (int i = 0; i < 3; i++) g.DrawLine(p, cx - r * 0.38f, cy - r * 0.44f + i * r * 0.44f, cx + (i == 2 ? 0f : r * 0.38f), cy - r * 0.44f + i * r * 0.44f);
                        break;
                    case Icon.Game:
                        using (GraphicsPath s = Round(new RectangleF(cx - r * 1.08f, cy - r * 0.68f, r * 2.16f, r * 1.36f), r * 0.62f)) g.DrawPath(p, s);
                        g.DrawLine(p, cx - r * 0.74f, cy, cx - r * 0.22f, cy); g.DrawLine(p, cx - r * 0.48f, cy - r * 0.26f, cx - r * 0.48f, cy + r * 0.26f);
                        g.FillEllipse(b, cx + r * 0.20f, cy - r * 0.02f, r * 0.26f, r * 0.26f); g.FillEllipse(b, cx + r * 0.52f, cy - r * 0.28f, r * 0.26f, r * 0.26f);
                        break;
                    case Icon.Back: g.DrawLines(p, new PointF[] { new PointF(cx + r * 0.35f, cy - r * 0.8f), new PointF(cx - r * 0.45f, cy), new PointF(cx + r * 0.35f, cy + r * 0.8f) }); break;
                    case Icon.Forward: g.DrawLines(p, new PointF[] { new PointF(cx - r * 0.35f, cy - r * 0.8f), new PointF(cx + r * 0.45f, cy), new PointF(cx - r * 0.35f, cy + r * 0.8f) }); break;
                    case Icon.Reload:
                        g.DrawArc(p, cx - r * 0.8f, cy - r * 0.8f, r * 1.6f, r * 1.6f, -30, 290);
                        g.FillPolygon(b, new PointF[] { new PointF(cx + r * 0.98f, cy - r * 0.92f), new PointF(cx + r * 0.98f, cy - r * 0.10f), new PointF(cx + r * 0.22f, cy - r * 0.36f) });
                        break;
                    case Icon.Close:
                    case Icon.Stop: g.DrawLine(p, cx - r * 0.62f, cy - r * 0.62f, cx + r * 0.62f, cy + r * 0.62f); g.DrawLine(p, cx - r * 0.62f, cy + r * 0.62f, cx + r * 0.62f, cy - r * 0.62f); break;
                    case Icon.Home:
                        g.DrawLines(p, new PointF[] { new PointF(cx - r, cy), new PointF(cx, cy - r * 0.88f), new PointF(cx + r, cy) });
                        g.DrawLines(p, new PointF[] { new PointF(cx - r * 0.66f, cy - r * 0.18f), new PointF(cx - r * 0.66f, cy + r * 0.84f), new PointF(cx + r * 0.66f, cy + r * 0.84f), new PointF(cx + r * 0.66f, cy - r * 0.18f) });
                        break;
                    case Icon.Shield:
                        using (GraphicsPath s = new GraphicsPath())
                        {
                            s.AddLine(cx, cy - r, cx + r * 0.82f, cy - r * 0.66f);
                            s.AddBezier(cx + r * 0.82f, cy - r * 0.66f, cx + r * 0.86f, cy + r * 0.34f, cx + r * 0.44f, cy + r * 0.78f, cx, cy + r);
                            s.AddBezier(cx, cy + r, cx - r * 0.44f, cy + r * 0.78f, cx - r * 0.86f, cy + r * 0.34f, cx - r * 0.82f, cy - r * 0.66f);
                            s.CloseFigure(); g.DrawPath(p, s);
                        }
                        g.DrawLines(p, new PointF[] { new PointF(cx - r * 0.34f, cy + r * 0.02f), new PointF(cx - r * 0.06f, cy + r * 0.30f), new PointF(cx + r * 0.38f, cy - r * 0.26f) });
                        break;
                    case Icon.Lock:
                        using (GraphicsPath s = Round(new RectangleF(cx - r * 0.72f, cy - r * 0.10f, r * 1.44f, r * 1.04f), r * 0.2f)) g.FillPath(b, s);
                        g.DrawArc(p, cx - r * 0.44f, cy - r * 0.92f, r * 0.88f, r * 1.2f, 180, 180);
                        break;
                    case Icon.Side:
                    case Icon.Full:
                        using (GraphicsPath s = Round(new RectangleF(cx - r, cy - r * 0.72f, r * 2f, r * 1.44f), r * 0.2f)) g.DrawPath(p, s);
                        if (ic == Icon.Side) g.FillRectangle(b, cx + r * 0.30f, cy - r * 0.60f, r * 0.60f, r * 1.20f);
                        else g.FillRectangle(b, cx - r * 0.72f, cy - r * 0.44f, r * 1.44f, r * 0.88f);
                        break;
                    case Icon.Warn:
                        g.DrawPolygon(p, new PointF[] { new PointF(cx, cy - r * 0.86f), new PointF(cx + r, cy + r * 0.82f), new PointF(cx - r, cy + r * 0.82f) });
                        g.DrawLine(p, cx, cy - r * 0.2f, cx, cy + r * 0.24f); g.FillEllipse(b, cx - r * 0.1f, cy + r * 0.44f, r * 0.2f, r * 0.2f);
                        break;
                }
            }
        }

        // ---------- Windows look: dark title bars and scroll bars, rounded corners (ignored where Windows doesn't have them) ----------
        [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h, int attr, ref int v, int size);
        [DllImport("dwmapi.dll")] public static extern int DwmFlush();
        [DllImport("uxtheme.dll", CharSet = CharSet.Unicode)] static extern int SetWindowTheme(IntPtr h, string app, string ids);

        public static void DarkTitle(Form f) { try { int on = 1; DwmSetWindowAttribute(f.Handle, 20, ref on, 4); } catch { } }
        public static void RoundCorners(IntPtr h, bool small) { try { int v = small ? 3 : 2; DwmSetWindowAttribute(h, 33, ref v, 4); } catch { } }
        public static void DarkScroll(Control c)
        {
            if (c.IsHandleCreated) { try { SetWindowTheme(c.Handle, "DarkMode_Explorer", null); } catch { } }
            c.HandleCreated += delegate { try { SetWindowTheme(c.Handle, "DarkMode_Explorer", null); } catch { } };
        }
    }

    // Calls back on the window's own thread once per screen refresh (60, 144 ... times a second) while something is moving, and
    // sleeps the rest of the time. Windows' ordinary timers drift against the screen, which shows as tiny stutters.
    class FrameClock
    {
        readonly Control ui; readonly Action tick;
        volatile int run;       // 0 = stopped, otherwise the number of the current run
        int runs;

        public FrameClock(Control ui, Action tick) { this.ui = ui; this.tick = tick; }
        public bool Running { get { return run != 0; } }
        public void Stop() { run = 0; }

        public void Start()
        {
            if (run != 0) return;
            int mine = ++runs; run = mine;
            Thread t = new Thread(delegate ()
            {
                Stopwatch sw = Stopwatch.StartNew();
                while (run == mine)
                {
                    long before = sw.ElapsedMilliseconds;
                    bool ok = false;
                    try { ok = Ui.DwmFlush() == 0; } catch { }
                    if (!ok || sw.ElapsedMilliseconds - before < 2) Thread.Sleep(7);   // no screen to follow (or it didn't wait): pace ourselves
                    if (run != mine) return;
                    try { ui.Invoke((MethodInvoker)delegate { if (run == mine) tick(); }); }
                    catch { return; }   // the window is gone
                }
            });
            t.IsBackground = true; t.Name = "frame clock"; t.Start();
        }
    }

    // One shared timer that eases every hovered / un-hovered button.
    static class HoverAnim
    {
        static readonly List<UiButton> live = new List<UiButton>();
        static System.Windows.Forms.Timer timer;
        public static void Kick(UiButton b)
        {
            if (!live.Contains(b)) live.Add(b);
            if (timer == null) { timer = new System.Windows.Forms.Timer(); timer.Interval = 15; timer.Tick += delegate { Step(); }; }
            timer.Start();
        }
        static void Step()
        {
            for (int i = live.Count - 1; i >= 0; i--) if (live[i].IsDisposed || !live[i].Ease()) live.RemoveAt(i);
            if (live.Count == 0) timer.Stop();
        }
    }

    // A flat, rounded button that lights up smoothly. Text and / or a drawn icon.
    // a slim progress line
    class UiProgress : Control
    {
        int val;
        public UiProgress() { SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer, true); }
        public int Value { get { return val; } set { val = Math.Max(0, Math.Min(100, value)); Invalidate(); } }
        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics; g.Clear(Parent != null ? Parent.BackColor : Ui.Bg); g.SmoothingMode = SmoothingMode.AntiAlias;
            RectangleF r = new RectangleF(0.5f, 0.5f, Width - 1f, Height - 1f);
            using (GraphicsPath p = Ui.Round(r, Height / 2f - 0.5f)) using (Brush b = new SolidBrush(Ui.Field)) g.FillPath(b, p);
            r.Width = Math.Max(r.Height, r.Width * val / 100f);
            if (val > 0) using (GraphicsPath p = Ui.Round(r, Height / 2f - 0.5f)) using (Brush b = new SolidBrush(Ui.Green)) g.FillPath(b, p);
        }
    }

    class UiButton : Button
    {
        public Ui.Icon Glyph = Ui.Icon.None;
        public bool Danger, Primary;
        bool sel, over, down;
        float hot;

        public UiButton()
        {
            SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint | ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw | ControlStyles.SupportsTransparentBackColor, true);
            FlatStyle = FlatStyle.Flat; FlatAppearance.BorderSize = 0; UseVisualStyleBackColor = false;
            BackColor = Color.Transparent; ForeColor = Ui.Fg; Cursor = Cursors.Hand; Padding = Padding.Empty;
        }

        public UiButton(Ui.Icon g) : this() { Glyph = g; }
        public bool Selected { get { return sel; } set { if (sel != value) { sel = value; Invalidate(); } } }

        protected override void OnMouseEnter(EventArgs e) { over = true; HoverAnim.Kick(this); base.OnMouseEnter(e); }
        protected override void OnMouseLeave(EventArgs e) { over = false; down = false; HoverAnim.Kick(this); base.OnMouseLeave(e); }
        protected override void OnMouseDown(MouseEventArgs e) { down = true; Invalidate(); base.OnMouseDown(e); }
        protected override void OnMouseUp(MouseEventArgs e) { down = false; Invalidate(); base.OnMouseUp(e); }

        public bool Ease()
        {
            float to = over && Enabled ? 1f : 0f, was = hot;
            hot += (to - hot) * 0.32f;
            if (Math.Abs(to - hot) < 0.02f) hot = to;
            if (hot != was) Invalidate();
            return hot != to;
        }

        protected override void OnPaint(PaintEventArgs e)
        {
            Graphics g = e.Graphics;
            g.Clear(Parent != null ? Parent.BackColor : Ui.Bg);
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.TextRenderingHint = System.Drawing.Text.TextRenderingHint.ClearTypeGridFit;
            Color accent = Danger ? Ui.Red : Ui.Green;
            RectangleF r = new RectangleF(0.5f, 0.5f, Width - 1.5f, Height - 1.5f);
            if (down) r.Inflate(-1f, -1f);
            float rad = Math.Min(Height * 0.32f, 9f);
            Color top = Ui.Mix(Color.FromArgb(38, 44, 33), Color.FromArgb(58, 69, 46), hot), bot = Ui.Mix(Color.FromArgb(28, 33, 24), Color.FromArgb(42, 51, 34), hot);
            if (sel) { top = Ui.Mix(Color.FromArgb(62, 84, 38), Color.FromArgb(74, 100, 44), hot); bot = Color.FromArgb(44, 60, 28); }
            if (Primary) { top = Ui.Mix(Color.FromArgb(150, 208, 84), Color.FromArgb(180, 238, 108), hot); bot = Ui.Mix(Color.FromArgb(116, 168, 60), Color.FromArgb(138, 196, 74), hot); }
            if (Danger && hot > 0) { top = Ui.Mix(top, Color.FromArgb(122, 48, 38), hot); bot = Ui.Mix(bot, Color.FromArgb(88, 34, 28), hot); }
            using (GraphicsPath p = Ui.Round(r, rad))
            {
                using (LinearGradientBrush b = new LinearGradientBrush(new RectangleF(0, 0, Math.Max(1, Width), Math.Max(1, Height)), top, bot, 90f)) g.FillPath(b, p);
                using (Pen pn = new Pen(sel ? Color.FromArgb(150, accent) : Ui.Mix(Color.FromArgb(56, 64, 48), Color.FromArgb(150, accent), hot), 1f)) g.DrawPath(pn, p);
            }
            Color ink = !Enabled ? Color.FromArgb(84, 92, 74) : Primary ? Color.FromArgb(16, 24, 8) : sel ? Ui.Green : ForeColor;
            if (Glyph != Ui.Icon.None)
            {
                float s = Math.Min(Width, Height) * 0.23f;
                float gx = Text.Length == 0 ? Width / 2f : Height * 0.52f;
                Ui.DrawIcon(g, Glyph, gx, Height / 2f, s, ink, s * 0.27f);
            }
            if (Text.Length > 0)
            {
                int left = Glyph == Ui.Icon.None ? 0 : (int)(Height * 0.86f);
                TextRenderer.DrawText(g, Text, Font, new Rectangle(left, 0, Width - left - (left > 0 ? 6 : 0), Height), ink,
                    (left > 0 ? TextFormatFlags.Left : TextFormatFlags.HorizontalCenter) | TextFormatFlags.VerticalCenter | TextFormatFlags.SingleLine | TextFormatFlags.NoPadding | TextFormatFlags.NoPrefix | TextFormatFlags.EndEllipsis);
            }
        }
    }

    partial class OverlayForm
    {
        // ---------- the round buttons along the top of the tablet ----------
        class HudBtn { public string Key; public float Off; public Ui.Icon Icon; public float Hot, On; }
        readonly HudBtn[] hud = new HudBtn[]
        {
            new HudBtn { Key = "SET", Off = 0, Icon = Ui.Icon.Gear }, new HudBtn { Key = "BAR", Off = -31, Icon = Ui.Icon.Globe },
            new HudBtn { Key = "LIVE", Off = -62, Icon = Ui.Icon.Live }, new HudBtn { Key = "TIMERMENU", Off = -93, Icon = Ui.Icon.Timer },
            new HudBtn { Key = "NOTES", Off = -124, Icon = Ui.Icon.Notes }, new HudBtn { Key = "GAME", Off = -155, Icon = Ui.Icon.Game }
        };
        int HudCount { get { return IsPilot ? 2 : hud.Length; } }

        bool HudHover(HudBtn b) { return b.Key == "SET" ? gearHover : b.Key == "BAR" ? globeHover : hoverKey == b.Key; }

        bool HudActive(HudBtn b)
        {
            switch (b.Key)
            {
                case "BAR": return barVisible;
                case "LIVE": return cfg.LiveMini;
                case "NOTES": return notesVisible;
                case "GAME": return gameVisible;
                case "TIMERMENU": if (stwRunning || msnRunning || AnyAlert) return true; foreach (Tmr t in tmrs) if (t.Running) return true; return false;
            }
            return false;
        }

        string HudLabel(HudBtn b)
        {
            switch (b.Key)
            {
                case "SET": return "Settings";
                case "BAR": return barVisible ? "Hide address bar" : "Address bar";
                case "LIVE": return cfg.LiveMini ? "Live corner view: on" : "Live corner view: off";
                case "TIMERMENU": return "Timers";
                case "NOTES": return notesVisible ? "Close notes" : "Notes";
                case "GAME": return gameVisible ? "Hide game" : (gameHeld ? "Back to the game" : "Games");
            }
            return "";
        }

        void DrawHud(Graphics g, int w, double sc, bool overPage)
        {
            float gr = GearRadius(w), step = (float)(31 * sc);
            PointF gear = GearCenter(w);
            int n = HudCount;
            // a dark glass strip that holds the buttons together
            RectangleF strip = new RectangleF(gear.X - (n - 1) * step - gr * 1.42f, gear.Y - gr * 1.42f, (n - 1) * step + gr * 2.84f, gr * 2.84f);
            using (GraphicsPath p = Ui.Round(strip, strip.Height / 2f))
            {
                using (LinearGradientBrush b = new LinearGradientBrush(RectangleF.Inflate(strip, 1, 1), Color.FromArgb(205, 10, 12, 9), Color.FromArgb(165, 26, 30, 22), 90f)) g.FillPath(b, p);
                using (Pen pn = new Pen(Color.FromArgb(70, 255, 255, 240), Math.Max(1f, gr * 0.05f))) g.DrawPath(pn, p);
            }
            for (int i = 0; i < n; i++)
            {
                HudBtn b = hud[i];
                float cx = gear.X + (float)(b.Off * sc), cy = gear.Y, t = Ui.Smooth(b.Hot), on = Ui.Smooth(b.On);
                Color accent = b.Key == "TIMERMENU" && AnyAlert ? StateColor(3) : Ui.Green;
                Ui.Glow(g, cx, cy, gr * (1.75f + 0.25f * t), accent, 0.62f * t + 0.42f * on * (1f - t));
                float r = gr * (0.94f + 0.12f * t);
                RectangleF c = new RectangleF(cx - r, cy - r, r * 2, r * 2);
                using (LinearGradientBrush lb = new LinearGradientBrush(RectangleF.Inflate(c, 1, 1), Ui.Mix(Ui.Mix(Color.FromArgb(58, 64, 50), Color.FromArgb(78, 104, 48), on), Color.FromArgb(94, 122, 60), t * 0.7f),
                    Ui.Mix(Color.FromArgb(24, 28, 20), Color.FromArgb(36, 52, 22), Math.Max(on, t)), 90f)) g.FillEllipse(lb, c);
                using (Pen ring = new Pen(Ui.Mix(Color.FromArgb(110, 214, 222, 196), accent, Math.Max(t, on)), Math.Max(1f, gr * 0.075f))) g.DrawEllipse(ring, c);
                using (Pen shine = new Pen(Color.FromArgb((int)(50 + 50 * t), 255, 255, 255), Math.Max(1f, gr * 0.06f))) g.DrawArc(shine, cx - r * 0.84f, cy - r * 0.84f, r * 1.68f, r * 1.68f, 205, 130);
                Ui.DrawIcon(g, b.Icon, cx, cy, r * 0.47f, Ui.Mix(Color.FromArgb(222, 229, 208), Ui.Mix(accent, Color.White, 0.35f), Math.Max(t, on)), gr * 0.105f);
            }
            // name of the button under the mouse, on a small tag below it
            for (int i = 0; i < n; i++)
            {
                HudBtn b = hud[i];
                float t = Ui.Smooth(b.Hot);
                if (t < 0.03f || !open) continue;
                float cx = gear.X + (float)(b.Off * sc), px = (float)Math.Max(11.0, 9.2 * sc);
                using (Font f = new Font(Ui.Face, px, FontStyle.Regular, GraphicsUnit.Pixel))
                {
                    string text = HudLabel(b);
                    SizeF sz = g.MeasureString(text, f);
                    float pw = sz.Width + px * 1.1f, ph = sz.Height + px * 0.55f;
                    float x = Math.Max(6f, Math.Min(cx - pw / 2f, w - pw - (float)(10 * sc))), y = gear.Y + gr * 1.75f + (1f - t) * gr * 0.5f;
                    using (GraphicsPath p = Ui.Round(new RectangleF(x, y, pw, ph), ph * 0.32f))
                    {
                        p.AddPolygon(new PointF[] { new PointF(cx - ph * 0.22f, y + 1), new PointF(cx, y - ph * 0.22f), new PointF(cx + ph * 0.22f, y + 1) });
                        p.FillMode = FillMode.Winding;
                        using (Brush bb = new SolidBrush(Color.FromArgb((int)(238 * t), 16, 20, 13))) g.FillPath(bb, p);
                    }
                    using (GraphicsPath p = Ui.Round(new RectangleF(x, y, pw, ph), ph * 0.32f)) using (Pen pn = new Pen(Color.FromArgb((int)(150 * t), Ui.Green), 1f)) g.DrawPath(pn, p);
                    using (Brush tb = new SolidBrush(Color.FromArgb((int)(255 * t), 232, 240, 218))) g.DrawString(text, f, tb, x + px * 0.55f, y + px * 0.32f);
                }
            }
        }

        // ---------- small effects: button lights, the screen waking up, panels sliding in ----------
        FrameClock fxClock;
        readonly Stopwatch fxSw = Stopwatch.StartNew();
        long fxLast;
        float bootT = 1f;                 // 0 = the screen has just been switched on, 1 = fully awake
        float slideT = 1f;                // 0 = the side panel is still off the edge, 1 = in place
        Control slidePanel; int slideX;

        readonly System.Collections.Generic.List<double> FxAt = new System.Collections.Generic.List<double>(), FxCost = new System.Collections.Generic.List<double>();   // tests only

        string FxReport()
        {
            double gap = 0, cost = 0; for (int i = 1; i < FxAt.Count; i++) gap = Math.Max(gap, FxAt[i] - FxAt[i - 1]); foreach (double c in FxCost) cost = Math.Max(cost, c);
            string s = FxAt.Count + " frames, " + (FxAt.Count > 1 ? ((FxAt.Count - 1) * 1000.0 / (FxAt[FxAt.Count - 1] - FxAt[0])).ToString("0") : "?") + " fps, longest gap " + gap.ToString("0") + " ms, dearest frame " + cost.ToString("0.0") + " ms";
            FxAt.Clear(); FxCost.Clear(); return s;
        }

        void KickFx()
        {
            if (fxClock == null) fxClock = new FrameClock(this, FxTick);
            if (!fxClock.Running) { fxLast = fxSw.ElapsedTicks; fxClock.Start(); }
        }

        void FxTick()
        {
            float dt = Math.Min(0.05f, (fxSw.ElapsedTicks - fxLast) / (float)Stopwatch.Frequency); fxLast = fxSw.ElapsedTicks;
            if (animating || !bezelShown) { if (!animating) fxClock.Stop(); return; }
            bool redraw = false, busy = false;
            for (int i = 0; i < hud.Length; i++)
            {
                HudBtn b = hud[i];
                redraw |= Step(ref b.Hot, HudHover(b) ? 1f : 0f, dt / 0.13f, ref busy);
                redraw |= Step(ref b.On, open && HudActive(b) ? 1f : 0f, dt / 0.22f, ref busy);
            }
            if (bootT < 1f) { bootT = Math.Min(1f, bootT + dt / 0.55f); redraw = true; busy |= bootT < 1f; }
            if (slideT < 1f)
            {
                slideT = Math.Min(1f, slideT + dt / 0.24f); busy |= slideT < 1f;
                if (slidePanel != null && slidePanel.Visible) slidePanel.Left = slideX + (int)Math.Round((1f - Ui.Out(slideT)) * slidePanel.Width);
            }
            if (redraw) RenderState(true);
            if (Program.TestMode) { FxAt.Add(fxLast * 1000.0 / Stopwatch.Frequency); FxCost.Add((fxSw.ElapsedTicks - fxLast) * 1000.0 / Stopwatch.Frequency); }
            if (!busy) fxClock.Stop();
        }

        static bool Step(ref float v, float to, float by, ref bool busy)
        {
            if (v == to) return false;
            v = v < to ? Math.Min(to, v + by) : Math.Max(to, v - by);
            if (v != to) busy = true;
            return true;
        }

        // no animation wanted: jump to the end state
        void SettleHud() { foreach (HudBtn b in hud) { b.Hot = HudHover(b) ? 1f : 0f; b.On = open && HudActive(b) ? 1f : 0f; } }

        void StartBoot() { if (cfg.Animate && cfg.AnimMs > 0) { bootT = 0f; KickFx(); } else bootT = 1f; }

        // LayoutBar has just put a side panel in place: if it wasn't there before, let it slide in from the edge
        void SlideIn(Control panel, bool isNew)
        {
            slidePanel = panel; slideX = panel.Left;
            if (isNew && cfg.Animate && open && !animating) { slideT = 0f; panel.Left = slideX + panel.Width; KickFx(); }
            else if (slideT < 1f) panel.Left = slideX + (int)Math.Round((1f - Ui.Out(slideT)) * panel.Width);
        }

        public static Image EmblemPicture { get { return Emblem; } }
        static Image emblem;
        static Image Emblem
        {
            get
            {
                if (emblem == null) try { using (System.IO.Stream s = System.Reflection.Assembly.GetExecutingAssembly().GetManifestResourceStream("TacOverlay.emblem.png")) using (Image i = Image.FromStream(s)) emblem = new Bitmap(i, 256, 256 * i.Height / i.Width); } catch { emblem = new Bitmap(1, 1); }
                return emblem;
            }
        }

        // The tablet's screen while it is off. Painted once into the tablet art (BakeScreen), so moving frames cost nothing extra.
        static void BakeScreen(Bitmap art)
        {
            using (Graphics g = Graphics.FromImage(art))
            {
                g.SmoothingMode = SmoothingMode.AntiAlias; g.InterpolationMode = InterpolationMode.HighQualityBicubic;
                double sc = art.Width / (double)ImgW;
                RectangleF hr = new RectangleF((float)(HoleRect.X * sc), (float)(HoleRect.Y * sc), (float)(HoleRect.Width * sc), (float)(HoleRect.Height * sc));
                using (GraphicsPath hole = RoundRectF(hr, (float)(HoleRadius * sc)))
                {
                    using (LinearGradientBrush b = new LinearGradientBrush(RectangleF.Inflate(hr, 1, 1), Color.FromArgb(17, 22, 14), Color.FromArgb(6, 8, 5), 90f)) g.FillPath(b, hole);
                    g.SetClip(hole, CombineMode.Intersect);
                    Ui.Glow(g, hr.X + hr.Width / 2f, hr.Y + hr.Height * 0.46f, hr.Height * 0.62f, Ui.Green, 0.20f);
                }
                RectangleF em, bar; ScreenParts(hr, sc, out em, out bar);
                g.DrawImage(Emblem, em);
                using (Brush back = new SolidBrush(Color.FromArgb(50, 220, 230, 200))) g.FillRectangle(back, bar);
            }
        }

        static void ScreenParts(RectangleF hr, double sc, out RectangleF em, out RectangleF bar)
        {
            float cx = hr.X + hr.Width / 2f, cy = hr.Y + hr.Height * 0.46f, s = hr.Height * 0.34f, eh = s * Emblem.Height / Emblem.Width, bw = hr.Width * 0.22f;
            em = new RectangleF(cx - s / 2f, cy - eh * 0.62f, s, eh);
            bar = new RectangleF(cx - bw / 2f, cy + s * 0.62f, bw, Math.Max(2f, (float)(1.8 * sc)));
        }

        // Waking up: fade the dark screen (already in bmp) away over the live page behind it; the bar fills and a line sweeps down.
        void WakeScreen(Graphics g, Bitmap bmp, RectangleF hr, float rad, double sc)
        {
            float t = bootT, fade = 1f - Ui.Smooth((t - 0.42f) / 0.58f);
            RectangleF em, bar; ScreenParts(hr, sc, out em, out bar);
            using (Brush b = new SolidBrush(Ui.Green)) g.FillRectangle(b, bar.X, bar.Y, bar.Width * Ui.Out(t / 0.5f), bar.Height);
            float y = hr.Y + hr.Height * Ui.Smooth(t / 0.7f), th = (float)(26 * sc);
            RectangleF band = RectangleF.Intersect(new RectangleF(hr.X, y - th, hr.Width, th), hr);
            if (band.Height > 1f) using (LinearGradientBrush lb = new LinearGradientBrush(new RectangleF(hr.X, y - th - 1f, hr.Width, th + 2f), Color.FromArgb(0, Ui.Green), Color.FromArgb((int)(120 * (1f - t)), Ui.Green), 90f)) g.FillRectangle(lb, band);
            g.Flush(FlushIntention.Sync);
            if (fade < 1f) FadeRounded(bmp, hr, rad, (int)(256 * fade));
        }

        // Multiplies the pixels inside a rounded rectangle by k / 256 (premultiplied, so this is a true fade).
        static unsafe void FadeRounded(Bitmap bmp, RectangleF r, float rad, int k)
        {
            int top = Math.Max(0, (int)Math.Round(r.Top)), bottom = Math.Min(bmp.Height, (int)Math.Round(r.Bottom)), W = bmp.Width;
            BitmapData bd = bmp.LockBits(new Rectangle(0, 0, W, bmp.Height), ImageLockMode.ReadWrite, PixelFormat.Format32bppPArgb);
            IntPtr p0 = bd.Scan0; int stride = bd.Stride;
            System.Threading.Tasks.Parallel.For(top, Math.Max(top, bottom), delegate (int y)
            {
                float d = Math.Max(0f, Math.Max(r.Top + rad - (y + 0.5f), (y + 0.5f) - (r.Bottom - rad)));
                float inset = d <= 0f ? 0f : rad - (float)Math.Sqrt(Math.Max(0f, rad * rad - d * d));
                int x0 = Math.Max(0, (int)Math.Round(r.Left + inset)), x1 = Math.Min(W, (int)Math.Round(r.Right - inset));
                uint* q = (uint*)((byte*)p0.ToPointer() + (long)y * stride) + x0; uint uk = (uint)k;
                for (int x = x0; x < x1; x++, q++)
                {
                    uint v = *q;
                    *q = ((((v & 0x00FF00FF) * uk) >> 8) & 0x00FF00FF) | ((((v >> 8) & 0x00FF00FF) * uk) & 0xFF00FF00);
                }
            });
            bmp.UnlockBits(bd);
        }
    }
}
