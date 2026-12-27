// Daylog for Windows: a window on the live web app, plus the one thing a web page cannot do: count which app is in front.
// The twin of mac/Daylog.swift: same counting rules, same file format, same bridge. C# 5, so the compiler every Windows already has can build it.
//
// Counted: the front program's file name and its own name, how long, how often opened, per hour. Never window titles, addresses, keys or the screen.
// Kept in %LOCALAPPDATA%\Daylog\apps\<date>.json on this computer. One file: it installs itself for this person only, without admin rights.
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Win32;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Daylog")]
[assembly: AssemblyProduct("Daylog")]
[assembly: AssemblyDescription("Daylog")]
[assembly: AssemblyFileVersion("1.0.0.0")]
[assembly: AssemblyVersion("1.0.0.0")]

// ---- The counter (no Windows calls in here, so --selftest can run it with a pretend clock) ----
class AppUse { public string Label = ""; public double Ms; public int Opens; public double[] Hours = new double[24]; }
class Day { public double Total; public double[] Hours = new double[24]; public int First = -1, Last = -1; public Dictionary<string, AppUse> Apps = new Dictionary<string, AppUse>(); }
class Counter {
  public const double IdleLimit = 180, FilmLimit = 3 * 3600, Gap = 20;   // seconds
  public Dictionary<string, Day> Days = new Dictionary<string, Day>(); public HashSet<string> Dirty = new HashSet<string>();
  DateTime lastUtc = DateTime.MinValue; string lastApp; readonly Func<string, Day> load;
  public Counter(Func<string, Day> load) { this.load = load; }
  public static string Key(DateTime d) { return d.ToString("yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture); }
  /// film: something keeps the screen awake (a video, a call), so no key or mouse does not mean nobody is there.
  public void Tick(DateTime utc, DateTime local, string app, string label, double idle, bool film, bool away) {
    double dt = lastUtc == DateTime.MinValue ? 0 : (utc - lastUtc).TotalSeconds; lastUtc = utc;
    if (app == null || away || idle >= (film ? FilmLimit : IdleLimit)) { lastApp = null; return; }
    if (dt < 0 || dt > Gap || lastApp == null) dt = 0;   // asleep, the clock moved, or just back: that time was not use
    string k = Key(local); int h = local.Hour, m = h * 60 + local.Minute; Day day; AppUse a;
    if (!Days.TryGetValue(k, out day)) Days[k] = day = load(k) ?? new Day();
    if (!day.Apps.TryGetValue(app, out a)) day.Apps[app] = a = new AppUse();
    if (app != lastApp) a.Opens++;
    a.Label = label; a.Ms += dt * 1000; a.Hours[h] += dt * 1000; day.Total += dt * 1000; day.Hours[h] += dt * 1000;
    day.First = day.First < 0 ? m : Math.Min(day.First, m); day.Last = Math.Max(day.Last, m); Dirty.Add(k); lastApp = app;
  }
}
static class Json {
  static readonly JavaScriptSerializer S = new JavaScriptSerializer { MaxJsonLength = 50000000 };
  static long R(double x) { return (long)Math.Round(x); }
  public static Dictionary<string, object> Of(Day d, string date) {
    var o = new Dictionary<string, object> { { "date", date }, { "totalMs", R(d.Total) }, { "hours", d.Hours.Select(R).ToArray() },
      { "apps", d.Apps.Select(p => new Dictionary<string, object> { { "id", p.Key }, { "label", p.Value.Label }, { "ms", R(p.Value.Ms) }, { "opens", p.Value.Opens }, { "hours", p.Value.Hours.Select(R).ToArray() } }).ToArray() } };
    if (d.First >= 0) o["firstUseMin"] = d.First; if (d.Last >= 0) o["lastUseMin"] = d.Last; return o;
  }
  static double N(object v) { try { return Convert.ToDouble(v); } catch { return 0; } }
  static object G(Dictionary<string, object> o, string k) { object v; return o.TryGetValue(k, out v) ? v : null; }
  static double[] Nums(object v) { var a = v as System.Collections.IEnumerable; var l = a == null || v is string ? new double[0] : a.Cast<object>().Select(N).ToArray(); return l.Length == 24 ? l : new double[24]; }
  public static Day Day(string text) {
    var o = S.DeserializeObject(text) as Dictionary<string, object>; if (o == null) return null; var d = new Day { Total = N(G(o, "totalMs")), Hours = Nums(G(o, "hours")) };
    if (G(o, "firstUseMin") != null) d.First = (int)N(G(o, "firstUseMin")); if (G(o, "lastUseMin") != null) d.Last = (int)N(G(o, "lastUseMin"));
    var l = G(o, "apps") as object[]; if (l != null) foreach (var x in l) { var a = x as Dictionary<string, object>; var id = a == null ? null : G(a, "id") as string; if (id != null) d.Apps[id] = new AppUse { Label = G(a, "label") as string ?? id, Ms = N(G(a, "ms")), Opens = (int)N(G(a, "opens")), Hours = Nums(G(a, "hours")) }; }
    return d;
  }
  public static string Text(object o) { return S.Serialize(o); }
  public static Dictionary<string, object> Parse(string t) { try { return S.DeserializeObject(t) as Dictionary<string, object>; } catch { return null; } }
}

// ---- What Windows says ----
static class Win {
  [StructLayout(LayoutKind.Sequential)] struct LASTINPUTINFO { public uint cbSize; public uint dwTime; }
  [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LASTINPUTINFO i);
  delegate bool Each(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr h, Each f, IntPtr l);
  [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint access, bool inherit, uint pid);
  [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool QueryFullProcessImageName(IntPtr h, uint flags, StringBuilder s, ref uint size);
  [DllImport("powrprof.dll")] static extern uint CallNtPowerInformation(int level, IntPtr i, uint il, out uint state, uint ol);
  static readonly Dictionary<string, string> names = new Dictionary<string, string>();
  static string PathOf(uint pid) {
    IntPtr h = OpenProcess(0x1000, false, pid); if (h == IntPtr.Zero) return null;   // PROCESS_QUERY_LIMITED_INFORMATION: also allowed for programs run as admin
    try { var s = new StringBuilder(1024); uint n = 1024; return QueryFullProcessImageName(h, 0, s, ref n) ? s.ToString() : null; } finally { CloseHandle(h); }
  }
  public static string Front(out string label) {
    label = null; IntPtr w = GetForegroundWindow(); if (w == IntPtr.Zero) return null; uint pid; GetWindowThreadProcessId(w, out pid); string p = PathOf(pid);
    // Store apps (WhatsApp, Settings) sit inside a frame that belongs to Windows: the app is the child
    if (p != null && Path.GetFileName(p).Equals("ApplicationFrameHost.exe", StringComparison.OrdinalIgnoreCase)) { uint kid = 0; EnumChildWindows(w, (h, l) => { uint q; GetWindowThreadProcessId(h, out q); if (q != pid) { kid = q; return false; } return true; }, IntPtr.Zero); if (kid == 0) return null; p = PathOf(kid); }
    if (p == null) return null; string f = Path.GetFileName(p), low = f.ToLowerInvariant();
    if (low == "lockapp.exe" || low == "logonui.exe" || low.EndsWith(".scr")) return null;
    if (!names.TryGetValue(p, out label)) { try { label = FileVersionInfo.GetVersionInfo(p).FileDescription; } catch { } if (String.IsNullOrWhiteSpace(label) || label.Length > 60) label = Path.GetFileNameWithoutExtension(f); names[p] = label = label.Trim(); }
    return f;
  }
  public static double Idle() { var i = new LASTINPUTINFO { cbSize = 8 }; return GetLastInputInfo(ref i) ? unchecked((uint)Environment.TickCount - i.dwTime) / 1000.0 : 0; }
  public static bool Film() { uint s; return CallNtPowerInformation(16, IntPtr.Zero, 0, out s, 4) == 0 && (s & 2) != 0; }   // SystemExecutionState, ES_DISPLAY_REQUIRED
}
class Watcher {
  readonly string dir; public readonly Counter Counter; readonly System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer { Interval = 5000 }; bool away; DateTime saved = DateTime.MinValue;
  public Watcher(string dir) {
    this.dir = dir; Directory.CreateDirectory(dir); Counter = new Counter(k => { var t = Read(k); try { return t == null ? null : Json.Day(t); } catch { return null; } }); timer.Tick += (s, e) => Look();
    SystemEvents.SessionSwitch += (s, e) => { if (e.Reason == SessionSwitchReason.SessionLock || e.Reason == SessionSwitchReason.ConsoleDisconnect || e.Reason == SessionSwitchReason.RemoteDisconnect) Away(true); else if (e.Reason == SessionSwitchReason.SessionUnlock || e.Reason == SessionSwitchReason.ConsoleConnect || e.Reason == SessionSwitchReason.RemoteConnect) Away(false); };
    SystemEvents.PowerModeChanged += (s, e) => { if (e.Mode == PowerModes.Suspend) Save(); };
  }
  public void Start() { if (!timer.Enabled) { timer.Start(); Look(); } }
  public void Stop() { timer.Stop(); Save(); }
  void Away(bool v) { away = v; if (timer.Enabled) { Look(); Save(); } }
  void Look() { string label; string id = Win.Front(out label); double idle = Win.Idle(); Counter.Tick(DateTime.UtcNow, DateTime.Now, id, label, idle, idle > Counter.IdleLimit && Win.Film(), away); if ((DateTime.UtcNow - saved).TotalSeconds > 30) Save(); }
  string File_(string k) { return Path.Combine(dir, k + ".json"); }
  string Read(string k) { try { return File.Exists(File_(k)) ? File.ReadAllText(File_(k)) : null; } catch { return null; } }
  public void Save() {
    saved = DateTime.UtcNow;
    foreach (var k in Counter.Dirty.ToArray()) { try { string f = File_(k), t = f + ".tmp"; File.WriteAllText(t, Json.Text(Json.Of(Counter.Days[k], k))); if (File.Exists(f)) File.Replace(t, f, null); else File.Move(t, f); Counter.Dirty.Remove(k); } catch { } }
    string today = Counter.Key(DateTime.Now); foreach (var k in Counter.Days.Keys.Where(x => x != today && !Counter.Dirty.Contains(x)).ToArray()) Counter.Days.Remove(k);
  }
  public object Record(string k) { if (!Regex.IsMatch(k ?? "", @"^\d{4}-\d\d-\d\d\z")) return null; Day d; if (Counter.Days.TryGetValue(k, out d)) return Json.Of(d, k); var t = Read(k); return t == null ? null : Json.Parse(t); }
}

// ---- The window ----
class Main_ : Form {
  readonly string home, data; readonly Watcher watcher; readonly WebView2 web = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Color.FromArgb(12, 14, 33) }; readonly NotifyIcon tray = new NotifyIcon(); readonly MenuItem countItem; bool quit, quiet;
  const string REG = @"Software\Daylog", RUN = @"Software\Microsoft\Windows\CurrentVersion\Run";
  bool Counting { get { using (var k = Registry.CurrentUser.OpenSubKey(REG)) return k != null && (k.GetValue(Program.Arg("--data") == null ? "counting" : "countingTest") as string) == "1"; } }
  public Main_(string home, string data, bool quiet) {
    this.home = home; this.data = data; this.quiet = quiet; watcher = new Watcher(Path.Combine(data, "apps"));
    Text = "Daylog"; Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); BackColor = Color.FromArgb(12, 14, 33); ClientSize = new Size(1240, 820); MinimumSize = new Size(400, 560); StartPosition = FormStartPosition.CenterScreen; Controls.Add(web);
    countItem = new MenuItem("Count app time", (s, e) => { if (Counting) Count(false); else Open(); });   // only off from here: the yes is given in the app, next to the text that says what is counted
    tray.Icon = Icon; tray.Text = "Daylog"; tray.ContextMenu = new ContextMenu(new[] { new MenuItem("Open Daylog", (s, e) => Open()) { DefaultItem = true }, countItem, new MenuItem("-"), new MenuItem("Quit Daylog", (s, e) => { quit = true; Close(); }) }); tray.DoubleClick += (s, e) => Open();
    if (Counting) watcher.Start(); Tray(); Load_();
  }
  protected override void SetVisibleCore(bool v) { if (quiet && Counting) { quiet = false; if (!IsHandleCreated) CreateHandle(); v = false; } base.SetVisibleCore(v); }
  public void Open() { quiet = false; Show(); if (WindowState == FormWindowState.Minimized) WindowState = FormWindowState.Normal; Activate(); }
  public void Bye() { quit = true; Close(); }
  void Tray() { countItem.Checked = Counting; tray.Visible = Counting; }
  protected override void OnFormClosing(FormClosingEventArgs e) { if (!quit && Counting && e.CloseReason == CloseReason.UserClosing) { e.Cancel = true; Hide(); return; } watcher.Save(); tray.Visible = false; base.OnFormClosing(e); }
  void Count(bool on) {
    bool test = Program.Arg("--data") != null; using (var k = Registry.CurrentUser.CreateSubKey(REG)) k.SetValue(test ? "countingTest" : "counting", on ? "1" : "0");
    if (!test) using (var k = Registry.CurrentUser.CreateSubKey(RUN)) { if (on) k.SetValue("Daylog", "\"" + Application.ExecutablePath + "\" --quiet"); else k.DeleteValue("Daylog", false); }   // starts with Windows only while it counts
    if (on) watcher.Start(); else watcher.Stop(); Tray();
  }
  async void Load_() {
    try {
      var env = await CoreWebView2Environment.CreateAsync(null, Path.Combine(data, "web")); await web.EnsureCoreWebView2Async(env); var c = web.CoreWebView2; var host = new Uri(home).Host;
      c.Settings.AreDevToolsEnabled = Program.Arg("--url") != null; c.Settings.IsStatusBarEnabled = false; c.Settings.AreBrowserAcceleratorKeysEnabled = true;
      await c.AddScriptToExecuteOnDocumentCreatedAsync("if(location.host===" + Json.Text(new Uri(home).Authority) + "){" + Program.Resource("bridge.js").Replace("'KIND'", "'win'").Replace("'VERSION'", "'" + Application.ProductVersion.Substring(0, 5) + "'") + "}");
      c.WebMessageReceived += (s, e) => {   // the page asks (bridge.js); only Daylog's own address
        Uri from; if (!Uri.TryCreate(e.Source, UriKind.Absolute, out from) || from.Host != host) return; var m = Json.Parse(e.WebMessageAsJson); if (m == null || !m.ContainsKey("id")) return; object op, arg; m.TryGetValue("op", out op); m.TryGetValue("arg", out arg); object r = null;
        if ((op as string) == "apps") r = watcher.Record(arg as string); else if ((op as string) == "count") { Count(arg is bool && (bool)arg); r = Counting; }
        c.PostWebMessageAsJson(Json.Text(new Dictionary<string, object> { { "id", m["id"] }, { "r", r } })); };
      c.NewWindowRequested += (s, e) => { e.Handled = true; Out(e.Uri); };   // other addresses open in the normal browser
      c.NavigationStarting += (s, e) => { Uri u; if (Uri.TryCreate(e.Uri, UriKind.Absolute, out u) && (u.Scheme == "http" || u.Scheme == "https" || u.Scheme == "mailto") && u.Host != host) { e.Cancel = true; Out(e.Uri); } };
      c.Navigate(home); Probe();
    } catch (Exception e) {
      if (Program.Arg("--out") != null) { File.WriteAllText(Program.Arg("--out"), "start failed: " + e); Environment.Exit(1); }
      if (e is WebView2RuntimeNotFoundException && MessageBox.Show("Daylog needs Microsoft's WebView2, which is missing on this computer.\n\nOpen Microsoft's download page?", "Daylog", MessageBoxButtons.YesNo) == DialogResult.Yes) Out("https://developer.microsoft.com/microsoft-edge/webview2/consumer/"); else if (!(e is WebView2RuntimeNotFoundException)) MessageBox.Show("Daylog could not start its window.\n\n" + e.Message, "Daylog"); quit = true; Close();
    }
  }
  static void Out(string u) { if (Regex.IsMatch(u ?? "", "^(https?|mailto):", RegexOptions.IgnoreCase)) try { Process.Start(u); } catch { } }
  async void Probe() {   // for tests: run this in the page once it is up, write what it says, stop
    string f = Program.Arg("--probe"); if (f == null) return; await System.Threading.Tasks.Task.Delay(6000); string r;
    try { r = await web.CoreWebView2.CallDevToolsProtocolMethodAsync("Runtime.evaluate", Json.Text(new Dictionary<string, object> { { "expression", "(async()=>{" + File.ReadAllText(f) + "})()" }, { "awaitPromise", true }, { "returnByValue", true } })); } catch (Exception e) { r = "probe failed: " + e.Message; }
    watcher.Save(); File.WriteAllText(Program.Arg("--out"), r); tray.Visible = false; Environment.Exit(0);
  }
}

// ---- Start, install, remove ----
static class Program {
  static string[] args; static Mutex one;
  public static string Arg(string n) { int i = Array.IndexOf(args, n); return i >= 0 && i + 1 < args.Length ? args[i + 1] : null; }
  static Stream Res(string n) { return Assembly.GetExecutingAssembly().GetManifestResourceStream(n); }
  public static string Resource(string n) { using (var r = new StreamReader(Res(n))) return r.ReadToEnd(); }
  static byte[] Bytes(string n) { using (var s = Res(n)) { if (s == null) return null; var m = new MemoryStream(); s.CopyTo(m); return m.ToArray(); } }
  static readonly string Local = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), Dir = Path.Combine(Local, "Programs", "Daylog"), Exe = Path.Combine(Dir, "Daylog.exe"), Link = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "Daylog.lnk");
  const string UN = @"Software\Microsoft\Windows\CurrentVersion\Uninstall\Daylog";
  [STAThread] static int Main(string[] a) {
    args = a; AppDomain.CurrentDomain.AssemblyResolve += (s, e) => { var b = Bytes(new AssemblyName(e.Name).Name + ".dll"); return b == null ? null : Assembly.Load(b); };   // Microsoft's two WebView2 files travel inside this one
    if (a.Contains("--selftest")) { int bad = SelfTest.Run(); return bad; }
    if (a.Contains("--uninstall")) return Uninstall();
    bool test = Arg("--data") != null; if (!test && !String.Equals(Application.ExecutablePath, Exe, StringComparison.OrdinalIgnoreCase)) return Install();
    return Run(test);
  }
  static int Run(bool test) {
    bool first; one = new Mutex(true, test ? "Daylog.test" : "Daylog.one", out first); var show = new EventWaitHandle(false, EventResetMode.AutoReset, test ? "Daylog.test.show" : "Daylog.show"); var stop = new EventWaitHandle(false, EventResetMode.AutoReset, test ? "Daylog.test.stop" : "Daylog.stop");
    if (!first) { if (!args.Contains("--quiet")) show.Set(); return 0; }
    string data = Arg("--data") ?? Path.Combine(Local, "Daylog"); Directory.CreateDirectory(data);
    string loader = Path.Combine(data, "bin", Environment.Is64BitProcess ? (RuntimeInformationArm() ? "arm64" : "x64") : "x86"); Directory.CreateDirectory(loader); string dll = Path.Combine(loader, "WebView2Loader.dll"); var lb = Bytes("loader." + Path.GetFileName(loader) + ".dll");
    if (!File.Exists(dll) || new FileInfo(dll).Length != lb.Length) File.WriteAllBytes(dll, lb);
    Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false); return Go(loader, data, show, stop);
  }
  static bool RuntimeInformationArm() { return (Environment.GetEnvironmentVariable("PROCESSOR_ARCHITECTURE") ?? "") == "ARM64"; }
  static int Go(string loader, string data, EventWaitHandle show, EventWaitHandle stop) {   // apart from Run, so nothing of WebView2 is looked up before AssemblyResolve is in place
    CoreWebView2Environment.SetLoaderDllFolderPath(loader); var f = new Main_(Arg("--url") ?? "https://kishore2494.github.io/daily-pulse/index.html", data, args.Contains("--quiet")); IntPtr h = f.Handle;
    var t = new Thread(() => { while (true) { int i = WaitHandle.WaitAny(new WaitHandle[] { show, stop }); try { f.BeginInvoke((Action)(() => { if (i == 0) f.Open(); else f.Bye(); })); } catch { return; } } }) { IsBackground = true }; t.Start();
    Application.Run(f); GC.KeepAlive(one); return 0;
  }
  static void StopRunning() { EventWaitHandle s; if (EventWaitHandle.TryOpenExisting("Daylog.stop", out s)) { s.Set(); for (int i = 0; i < 40; i++) { Mutex m; if (!Mutex.TryOpenExisting("Daylog.one", out m)) return; m.Dispose(); Thread.Sleep(250); } } }
  static int Install() {
    try {
      StopRunning(); Directory.CreateDirectory(Dir); for (int i = 0; ; i++) { try { File.Copy(Application.ExecutablePath, Exe, true); break; } catch (IOException) { if (i > 10) throw; Thread.Sleep(500); } }
      var sh = Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell")); var l = sh.GetType().InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, sh, new object[] { Link }); l.GetType().InvokeMember("TargetPath", BindingFlags.SetProperty, null, l, new object[] { Exe }); l.GetType().InvokeMember("Save", BindingFlags.InvokeMethod, null, l, null);
      using (var k = Registry.CurrentUser.CreateSubKey(UN)) { k.SetValue("DisplayName", "Daylog"); k.SetValue("DisplayIcon", Exe); k.SetValue("DisplayVersion", Application.ProductVersion); k.SetValue("Publisher", "Kishore"); k.SetValue("UninstallString", "\"" + Exe + "\" --uninstall"); k.SetValue("NoModify", 1); k.SetValue("NoRepair", 1); }
      if (!args.Contains("--no-start")) Process.Start(Exe); return 0;
    } catch (Exception e) { MessageBox.Show("Daylog could not be installed.\n\n" + e.Message, "Daylog"); return 1; }
  }
  static int Uninstall() {
    bool ask = !args.Contains("--yes"); if (ask && MessageBox.Show("Remove Daylog from this computer?", "Daylog", MessageBoxButtons.OKCancel) != DialogResult.OK) return 0;
    bool wipe = ask && MessageBox.Show("Also delete what Daylog keeps on this computer: your days, photos and app times?\n\nNo keeps them, in case you install Daylog again.", "Daylog", MessageBoxButtons.YesNo, MessageBoxIcon.Warning, MessageBoxDefaultButton.Button2) == DialogResult.Yes;
    StopRunning(); try { File.Delete(Link); } catch { } Registry.CurrentUser.DeleteSubKeyTree(UN, false); using (var k = Registry.CurrentUser.CreateSubKey(@"Software\Microsoft\Windows\CurrentVersion\Run")) k.DeleteValue("Daylog", false); Registry.CurrentUser.DeleteSubKeyTree(@"Software\Daylog", false);
    // a running program cannot delete its own file: a small command does it a moment later
    string cmd = "/c timeout /t 3 /nobreak >nul & del /q \"" + Exe + "\" & rmdir \"" + Dir + "\"" + (wipe ? " & rmdir /s /q \"" + Path.Combine(Local, "Daylog") + "\"" : ""); Process.Start(new ProcessStartInfo("cmd.exe", cmd) { CreateNoWindow = true, UseShellExecute = false }); return 0;
  }
}
static class SelfTest {
  [DllImport("kernel32.dll")] static extern bool AttachConsole(int pid);
  public static int Run() {
    int bad = 0; var log = new StringBuilder(); Action<string, bool> ok = (n, v) => { log.AppendLine((v ? "ok   " : "FAIL ") + n); if (!v) bad++; };
    DateTime t = new DateTime(2026, 12, 27, 9, 59, 0); var c = new Counter(k => null); Action<int, string, double, bool, bool> run = (s, app, idle, film, away) => { for (int i = 0; i < s / 5; i++) { t = t.AddSeconds(5); c.Tick(t, t, app, app, idle, film, away); } };
    c.Tick(t, t, "a", "a", 0, false, false); run(120, "a", 0, false, false); run(60, "b", 0, false, false); run(30, "a", 0, false, false); var d = c.Days["2026-12-27"];
    ok("time goes to the app in front", d.Apps["a"].Ms == 150000 && d.Apps["b"].Ms == 60000 && d.Total == 210000); ok("opens: coming back is a new one", d.Apps["a"].Opens == 2 && d.Apps["b"].Opens == 1); ok("hours are local, and add up", d.Hours[9] == 55000 && d.Hours[10] == 155000 && d.Hours.Sum() == d.Total); ok("first and last use", d.First == 599 && d.Last == 602);
    double was = d.Total; run(600, "a", 400, false, false); ok("nobody at the keyboard: not counted", d.Total == was); run(600, "a", 0, false, true); ok("locked: not counted", d.Total == was); run(600, "a", 400, true, false); ok("a film without a key press counts", d.Total == was + 595000); was = d.Total; run(600, "a", 4 * 3600, true, false); ok("but not for hours after nobody touched anything", d.Total == was);
    run(10, "a", 0, false, false); was = d.Total; t = t.AddHours(8); c.Tick(t, t, "a", "a", 0, false, false); ok("a lid closed for hours adds nothing", d.Total == was);
    t = new DateTime(2026, 12, 27, 23, 59, 50); c.Tick(t, t, "a", "a", 0, false, false); run(20, "a", 0, false, false); ok("midnight starts a new day", c.Days["2026-12-28"].Total == 15000 && c.Days["2026-12-28"].First == 0);
    var b = Json.Day(Json.Text(Json.Of(d, "2026-12-27"))); ok("a saved day reads back the same", b.Total == d.Total && b.Apps["a"].Opens == d.Apps["a"].Opens && b.Hours.SequenceEqual(d.Hours) && b.First == d.First);
    string f = Program.Arg("--out"); if (f != null) File.WriteAllText(f, log.ToString()); else { AttachConsole(-1); Console.Write(log); } return bad;
  }
}
