// Daylog for Mac: a window on the live web app, plus the one thing a web page cannot do: count which app is in front.
// Rules and reasons: "LLM wiki from karpathy/devices-plan.md". The interface is never built here, it comes from the web.
//
// Counted: the front app's name and bundle id, how long, how often opened, per hour. Never window titles, addresses, keys or the screen,
// so macOS asks for no permission. Kept in ~/Library/Application Support/Daylog/apps/<date>.json on this Mac.
import AppKit
import WebKit
import IOKit.pwr_mgt
import ServiceManagement

let HOME = "https://kishore2494.github.io/daily-pulse/index.html"
let VERSION = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? "dev"

// MARK: - The counter (no macOS calls in here, so --selftest can run it with a pretend clock)

struct AppUse { var label: String; var ms = 0.0; var opens = 0; var hours = [Double](repeating: 0, count: 24) }
struct Day { var total = 0.0; var hours = [Double](repeating: 0, count: 24); var first: Int?; var last: Int?; var apps: [String: AppUse] = [:] }

final class Counter {
  static let idleLimit = 180.0, filmLimit = 3 * 3600.0, gap = 20.0   // seconds
  var days: [String: Day] = [:], dirty = Set<String>()
  private var lastTick: Date?, lastApp: String?
  let cal: Calendar, load: (String) -> Day?
  init(calendar: Calendar, load: @escaping (String) -> Day?) { cal = calendar; self.load = load }
  func key(_ d: Date) -> String { let c = cal.dateComponents([.year, .month, .day], from: d); return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!) }
  /// `film`: something keeps the screen awake (a video, a call), so no key or mouse does not mean nobody is there.
  func tick(_ now: Date, app: String?, label: String, idle: Double, film: Bool, away: Bool) {
    defer { lastTick = now }
    guard let app = app, !away, idle < (film ? Counter.filmLimit : Counter.idleLimit) else { lastApp = nil; return }
    var dt = lastTick.map { now.timeIntervalSince($0) } ?? 0
    if dt < 0 || dt > Counter.gap || lastApp == nil { dt = 0 }   // asleep, the clock moved, or just back: that time was not use
    let k = key(now), c = cal.dateComponents([.hour, .minute], from: now), h = c.hour!, m = h * 60 + c.minute!
    var day = days[k] ?? load(k) ?? Day(), a = day.apps[app] ?? AppUse(label: label)
    if app != lastApp { a.opens += 1 }
    a.label = label; a.ms += dt * 1000; a.hours[h] += dt * 1000; day.total += dt * 1000; day.hours[h] += dt * 1000
    day.first = min(day.first ?? m, m); day.last = max(day.last ?? m, m)
    day.apps[app] = a; days[k] = day; dirty.insert(k); lastApp = app
  }
}

func json(_ d: Day, _ date: String) -> [String: Any] {
  let r = { (x: Double) in Int(x.rounded()) }
  var o: [String: Any] = ["date": date, "totalMs": r(d.total), "hours": d.hours.map(r),
    "apps": d.apps.map { ["id": $0.key, "label": $0.value.label, "ms": r($0.value.ms), "opens": $0.value.opens, "hours": $0.value.hours.map(r)] as [String: Any] }]
  if let f = d.first { o["firstUseMin"] = f }; if let l = d.last { o["lastUseMin"] = l }
  return o
}
func day(_ o: [String: Any]) -> Day {
  let nums = { (v: Any?) -> [Double] in let a = (v as? [NSNumber])?.map { $0.doubleValue } ?? []; return a.count == 24 ? a : [Double](repeating: 0, count: 24) }
  var d = Day(); d.total = (o["totalMs"] as? NSNumber)?.doubleValue ?? 0; d.hours = nums(o["hours"]); d.first = o["firstUseMin"] as? Int; d.last = o["lastUseMin"] as? Int
  for a in o["apps"] as? [[String: Any]] ?? [] { if let id = a["id"] as? String { d.apps[id] = AppUse(label: a["label"] as? String ?? id, ms: (a["ms"] as? NSNumber)?.doubleValue ?? 0, opens: a["opens"] as? Int ?? 0, hours: nums(a["hours"])) } }
  return d
}

// MARK: - What macOS says

final class Watcher {
  let dir: URL, counter: Counter
  private var timer: Timer?, away = false, saved = Date.distantPast
  init(dir: URL) {
    self.dir = dir; try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
    counter = Counter(calendar: Calendar(identifier: .gregorian)) { k in Watcher.read(dir, k).map(day) }
    let d = DistributedNotificationCenter.default(), w = NSWorkspace.shared.notificationCenter
    for (n, v) in [("com.apple.screenIsLocked", true), ("com.apple.screenIsUnlocked", false)] { d.addObserver(forName: .init(n), object: nil, queue: .main) { [weak self] _ in self?.setAway(v) } }
    for (n, v) in [(NSWorkspace.screensDidSleepNotification, true), (NSWorkspace.screensDidWakeNotification, false), (NSWorkspace.sessionDidResignActiveNotification, true), (NSWorkspace.sessionDidBecomeActiveNotification, false)] {
      w.addObserver(forName: n, object: nil, queue: .main) { [weak self] _ in self?.setAway(v) } }
    w.addObserver(forName: NSWorkspace.didActivateApplicationNotification, object: nil, queue: .main) { [weak self] _ in self?.look() }
  }
  var on: Bool { timer != nil }
  func start() { guard timer == nil else { return }; let t = Timer(timeInterval: 5, repeats: true) { [weak self] _ in self?.look() }; t.tolerance = 1; RunLoop.main.add(t, forMode: .common); timer = t; look() }
  func stop() { timer?.invalidate(); timer = nil; save() }
  private func setAway(_ v: Bool) { away = v; if on { look(); save() } }
  private func look() {
    guard on else { return }
    let a = NSWorkspace.shared.frontmostApplication, id = a?.bundleIdentifier ?? a?.localizedName
    let idle = CGEventSource.secondsSinceLastEventType(.combinedSessionState, eventType: CGEventType(rawValue: ~0)!)
    // the lock screen and the login window are nobody's app
    let none = id == "com.apple.loginwindow" || id == "com.apple.ScreenSaver.Engine"
    counter.tick(Date(), app: none ? nil : id, label: a?.localizedName ?? id ?? "", idle: idle, film: idle > Counter.idleLimit && Watcher.film(), away: away)
    if Date().timeIntervalSince(saved) > 30 { save() }
  }
  static func film() -> Bool {
    var s: Unmanaged<CFDictionary>?; guard IOPMCopyAssertionsStatus(&s) == kIOReturnSuccess, let d = s?.takeRetainedValue() as? [String: Int] else { return false }
    return (d["PreventUserIdleDisplaySleep"] ?? 0) > 0 || (d["NoDisplaySleepAssertion"] ?? 0) > 0
  }
  static func read(_ dir: URL, _ k: String) -> [String: Any]? { (try? Data(contentsOf: dir.appendingPathComponent(k + ".json"))).flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] } }
  func save() {
    saved = Date()
    for k in counter.dirty { if let d = counter.days[k], let b = try? JSONSerialization.data(withJSONObject: json(d, k)) { if (try? b.write(to: dir.appendingPathComponent(k + ".json"), options: .atomic)) != nil { counter.dirty.remove(k) } } }
    let today = counter.key(Date()); for k in counter.days.keys where k != today && !counter.dirty.contains(k) { counter.days[k] = nil }
  }
  func record(_ k: String) -> [String: Any]? {
    guard k.range(of: #"^\d{4}-\d\d-\d\d$"#, options: .regularExpression) != nil else { return nil }
    if let d = counter.days[k] { return json(d, k) }
    return Watcher.read(dir, k)
  }
}

// MARK: - The window

final class App: NSObject, NSApplicationDelegate, NSWindowDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandlerWithReply, WKDownloadDelegate {
  let home: URL, watcher: Watcher, prefs = UserDefaults.standard, arg: (String) -> String?
  var window: NSWindow!, web: WKWebView!, item: NSStatusItem!, saved: [ObjectIdentifier: URL] = [:]
  init(arg: @escaping (String) -> String?) {
    self.arg = arg; home = URL(string: arg("--url") ?? HOME)!
    let base = arg("--data").map { URL(fileURLWithPath: $0) } ?? FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("Daylog")
    watcher = Watcher(dir: base.appendingPathComponent("apps")); super.init()
  }
  var counting: Bool { prefs.bool(forKey: "counting") }

  func applicationDidFinishLaunching(_ n: Notification) {
    let c = WKWebViewConfiguration()
    c.limitsNavigationsToAppBoundDomains = home.host == URL(string: HOME)!.host   // lets the web app work offline (its service worker) and keeps every other site out of this window
    if arg("--probe") != nil && arg("--url") != nil { c.websiteDataStore = .nonPersistent() }   // a test starts with an empty Daylog and leaves none behind
    c.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "daylog")
    let js = (try? String(contentsOf: Bundle.main.url(forResource: "bridge", withExtension: "js") ?? URL(fileURLWithPath: arg("--bridge") ?? ""), encoding: .utf8)) ?? ""
    c.userContentController.addUserScript(WKUserScript(source: js.replacingOccurrences(of: "'KIND'", with: "'mac'").replacingOccurrences(of: "'VERSION'", with: "'\(VERSION)'"), injectionTime: .atDocumentStart, forMainFrameOnly: true))
    c.mediaTypesRequiringUserActionForPlayback = []
    web = WKWebView(frame: .zero, configuration: c); web.navigationDelegate = self; web.uiDelegate = self; web.allowsBackForwardNavigationGestures = false
    if #available(macOS 13.3, *) { web.isInspectable = arg("--url") != nil }
    window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1240, height: 820), styleMask: [.titled, .closable, .miniaturizable, .resizable], backing: .buffered, defer: false)
    window.title = "Daylog"; window.contentView = web; window.minSize = NSSize(width: 380, height: 520); window.isReleasedWhenClosed = false; window.delegate = self
    window.center(); window.setFrameAutosaveName("main")
    menus(); item = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
    let img = NSImage(systemSymbolName: "sun.horizon.fill", accessibilityDescription: "Daylog"); img?.isTemplate = true; item.button?.image = img; tray()
    web.load(URLRequest(url: home))
    if let f = arg("--probe"), let js = try? String(contentsOfFile: f, encoding: .utf8) {   // for tests: run this in the page once it is up, print what it says, stop
      DispatchQueue.main.asyncAfter(deadline: .now() + 5) { self.web.callAsyncJavaScript(js, arguments: [:], in: nil, in: .page) { r in
        switch r { case .success(let v): print(v); case .failure(let e): print("probe failed:", e) }; self.watcher.save(); exit(0) } }
    }
    if counting { watcher.start() }
    // opened by the system at sign-in: stay in the menu bar. Opened by hand: show the window.
    let atLogin = NSAppleEventManager.shared().currentAppleEvent.map { $0.eventID == kAEOpenApplication && $0.paramDescriptor(forKeyword: keyAEPropData)?.enumCodeValue == keyAELaunchedAsLogInItem } ?? false
    if atLogin && counting { NSApp.setActivationPolicy(.accessory) } else { show() }
  }
  func applicationShouldHandleReopen(_ a: NSApplication, hasVisibleWindows v: Bool) -> Bool { show(); return false }
  func applicationShouldTerminateAfterLastWindowClosed(_ a: NSApplication) -> Bool { !counting }
  func applicationWillTerminate(_ n: Notification) { watcher.save() }
  func windowWillClose(_ n: Notification) { if counting { NSApp.setActivationPolicy(.accessory) } }
  @objc func show() { NSApp.setActivationPolicy(.regular); window.makeKeyAndOrderFront(nil); NSApp.activate(ignoringOtherApps: true) }
  @objc func reload() { if web.url == nil { web.load(URLRequest(url: home)) } else { web.reload() } }

  func menus() {
    func add(_ m: NSMenu, _ t: String, _ s: Selector?, _ k: String, _ to: AnyObject? = nil) { let i = m.addItem(withTitle: t, action: s, keyEquivalent: k); i.target = to }
    let bar = NSMenu(), a = NSMenu(), e = NSMenu(title: "Edit"), v = NSMenu(title: "View"), w = NSMenu(title: "Window")
    add(a, "About Daylog", #selector(NSApplication.orderFrontStandardAboutPanel(_:)), ""); a.addItem(.separator()); add(a, "Hide Daylog", #selector(NSApplication.hide(_:)), "h"); a.addItem(.separator()); add(a, "Quit Daylog", #selector(NSApplication.terminate(_:)), "q")
    for (t, s, k) in [("Undo", "undo:", "z"), ("Redo", "redo:", "Z"), ("Cut", "cut:", "x"), ("Copy", "copy:", "c"), ("Paste", "paste:", "v"), ("Select All", "selectAll:", "a")] { add(e, t, Selector((s)), k) }
    add(v, "Reload", #selector(reload), "r", self); add(v, "Enter Full Screen", #selector(NSWindow.toggleFullScreen(_:)), "f")
    add(w, "Close", #selector(NSWindow.performClose(_:)), "w"); add(w, "Minimize", #selector(NSWindow.performMiniaturize(_:)), "m")
    for m in [a, e, v, w] { let i = NSMenuItem(); i.submenu = m; bar.addItem(i) }
    NSApp.mainMenu = bar; NSApp.windowsMenu = w
  }
  func tray() {
    let m = NSMenu(); let o = m.addItem(withTitle: "Open Daylog", action: #selector(show), keyEquivalent: ""); o.target = self
    let c = m.addItem(withTitle: "Count app time", action: #selector(toggle), keyEquivalent: ""); c.target = self; c.state = counting ? .on : .off
    m.addItem(.separator()); m.addItem(withTitle: "Quit Daylog", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "")
    item.menu = m; item.isVisible = counting
  }
  /// From the menu bar only off: the yes is given in the app, next to the text that says what is counted.
  @objc func toggle() { if counting { count(false) } else { show() } }
  func count(_ on: Bool) {
    prefs.set(on, forKey: "counting"); on ? watcher.start() : watcher.stop(); tray()
    if arg("--data") == nil { try? on ? SMAppService.mainApp.register() : SMAppService.mainApp.unregister() }   // starts with the Mac only while it counts
  }

  // the page asks (bridge.js); only Daylog's own address, only the main frame
  func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage, replyHandler r: @escaping (Any?, String?) -> Void) {
    guard m.frameInfo.isMainFrame, m.frameInfo.securityOrigin.host == home.host, let b = m.body as? [String: Any], let op = b["op"] as? String else { return r(nil, "refused") }
    switch op {
    case "apps": r(watcher.record(b["arg"] as? String ?? "") ?? NSNull(), nil)
    case "count": count(b["arg"] as? Bool ?? false); r(counting, nil)
    default: r(nil, "unknown")
    }
  }
  // other addresses open in the normal browser
  func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, preferences p: WKWebpagePreferences, decisionHandler d: @escaping (WKNavigationActionPolicy, WKWebpagePreferences) -> Void) {
    if a.shouldPerformDownload { return d(.download, p) }
    guard let u = a.request.url, a.targetFrame?.isMainFrame ?? true, let s = u.scheme, ["http", "https", "mailto"].contains(s) else { return d(.allow, p) }
    if u.host == home.host && s != "mailto" && a.targetFrame != nil { return d(.allow, p) }
    NSWorkspace.shared.open(u); d(.cancel, p)
  }
  func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures f: WKWindowFeatures) -> WKWebView? { if let u = a.request.url, ["http", "https", "mailto"].contains(u.scheme ?? "") { NSWorkspace.shared.open(u) }; return nil }
  func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) {
    if (e as NSError).code == NSURLErrorCancelled || (e as NSError).code == 102 { return }
    w.loadHTMLString("<body style='font:17px -apple-system;background:#0c0e21;color:#fff4e6;display:grid;place-items:center;height:96vh;text-align:center'><div><h2>Daylog needs the internet to start the first time</h2><p>Connect, then press Command-R.</p></div>", baseURL: nil)
  }
  func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.reload() }
  func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler d: @escaping () -> Void) { let a = NSAlert(); a.messageText = m; a.runModal(); d() }
  func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler d: @escaping (Bool) -> Void) { d(box(m).runModal() == .alertFirstButtonReturn) }
  func webView(_ w: WKWebView, runJavaScriptTextInputPanelWithPrompt m: String, defaultText t: String?, initiatedByFrame f: WKFrameInfo, completionHandler d: @escaping (String?) -> Void) {
    let a = box(m), i = NSTextField(frame: NSRect(x: 0, y: 0, width: 260, height: 24)); i.stringValue = t ?? ""; a.accessoryView = i; a.window.initialFirstResponder = i; d(a.runModal() == .alertFirstButtonReturn ? i.stringValue : nil)
  }
  func box(_ m: String) -> NSAlert { let a = NSAlert(), p = m.components(separatedBy: "\n\n"); a.messageText = p[0]; a.informativeText = p.dropFirst().joined(separator: "\n\n"); a.addButton(withTitle: "OK"); a.addButton(withTitle: "Cancel"); return a }
  func webView(_ w: WKWebView, runOpenPanelWith p: WKOpenPanelParameters, initiatedByFrame f: WKFrameInfo, completionHandler d: @escaping ([URL]?) -> Void) { let o = NSOpenPanel(); o.allowsMultipleSelection = p.allowsMultipleSelection; o.canChooseDirectories = p.allowsDirectories; d(o.runModal() == .OK ? o.urls : nil) }
  func webView(_ w: WKWebView, requestMediaCapturePermissionFor o: WKSecurityOrigin, initiatedByFrame f: WKFrameInfo, type: WKMediaCaptureType, decisionHandler d: @escaping (WKPermissionDecision) -> Void) { d(o.host == home.host ? .grant : .deny) }   // macOS still asks the person the first time
  // backup files and pictures go to Downloads
  func webView(_ w: WKWebView, navigationAction a: WKNavigationAction, didBecome d: WKDownload) { d.delegate = self }
  func webView(_ w: WKWebView, navigationResponse r: WKNavigationResponse, didBecome d: WKDownload) { d.delegate = self }
  func download(_ d: WKDownload, decideDestinationUsing r: URLResponse, suggestedFilename n: String, completionHandler c: @escaping (URL?) -> Void) {
    let dir = arg("--data").map { URL(fileURLWithPath: $0) } ?? FileManager.default.urls(for: .downloadsDirectory, in: .userDomainMask)[0], u = URL(fileURLWithPath: n)
    var to = dir.appendingPathComponent(u.lastPathComponent), i = 1
    while FileManager.default.fileExists(atPath: to.path) { i += 1; to = dir.appendingPathComponent("\(u.deletingPathExtension().lastPathComponent) \(i).\(u.pathExtension)") }
    saved[ObjectIdentifier(d)] = to; c(to)
  }
  func downloadDidFinish(_ d: WKDownload) { if let u = saved.removeValue(forKey: ObjectIdentifier(d)), arg("--data") == nil { NSWorkspace.shared.activateFileViewerSelecting([u]) } }
}

// MARK: - Start

func selftest() -> Int32 {
  var cal = Calendar(identifier: .gregorian); cal.timeZone = TimeZone(identifier: "Asia/Kolkata")!
  var bad: Int32 = 0; func ok(_ n: String, _ v: Bool) { print((v ? "ok   " : "FAIL ") + n); if !v { bad += 1 } }
  let t0 = cal.date(from: DateComponents(year: 2026, month: 12, day: 27, hour: 9, minute: 59, second: 0))!
  let c = Counter(calendar: cal) { _ in nil }; var t = t0
  func run(_ s: Int, _ app: String?, idle: Double = 0, film: Bool = false, away: Bool = false, step: Int = 5) { for _ in 0..<(s / step) { t += Double(step); c.tick(t, app: app, label: app ?? "", idle: idle, film: film, away: away) } }
  c.tick(t, app: "a", label: "a", idle: 0, film: false, away: false); run(120, "a"); run(60, "b"); run(30, "a")
  var d = c.days["2026-12-27"]!
  ok("time goes to the app in front", d.apps["a"]!.ms == 150_000 && d.apps["b"]!.ms == 60_000 && d.total == 210_000); ok("opens: coming back is a new one", d.apps["a"]!.opens == 2 && d.apps["b"]!.opens == 1)
  ok("hours are local, and add up", d.hours[9] == 55_000 && d.hours[10] == 155_000 && d.hours.reduce(0, +) == d.total); ok("first and last use", d.first == 599 && d.last == 602)
  let was = d.total; run(600, "a", idle: 400); ok("nobody at the keyboard: not counted", c.days["2026-12-27"]!.total == was); run(600, "a", away: true); ok("locked: not counted", c.days["2026-12-27"]!.total == was)
  run(600, "a", idle: 400, film: true); d = c.days["2026-12-27"]!; ok("a film without a key press counts", d.total == was + 595_000); let w2 = d.total; run(600, "a", idle: 4 * 3600, film: true); ok("…but not for hours after nobody touched anything", c.days["2026-12-27"]!.total == w2)
  run(10, "a"); let w3 = c.days["2026-12-27"]!.total; t += 8 * 3600; c.tick(t, app: "a", label: "a", idle: 0, film: false, away: false); ok("a lid closed for hours adds nothing", c.days["2026-12-27"]!.total == w3)
  t = cal.date(from: DateComponents(year: 2026, month: 12, day: 27, hour: 23, minute: 59, second: 50))!; c.tick(t, app: "a", label: "a", idle: 0, film: false, away: false); run(20, "a"); ok("midnight starts a new day", c.days["2026-12-28"]!.total == 15_000 && c.days["2026-12-28"]!.first == 0)
  let j = json(d, "2026-12-27"), back = day(try! JSONSerialization.jsonObject(with: JSONSerialization.data(withJSONObject: j)) as! [String: Any]); ok("a saved day reads back the same", back.total == d.total && back.apps["a"]!.opens == d.apps["a"]!.opens && back.hours == d.hours && back.first == d.first)
  return bad
}

let args = CommandLine.arguments
func option(_ n: String) -> String? { args.firstIndex(of: n).flatMap { $0 + 1 < args.count ? args[$0 + 1] : nil } }
if args.contains("--selftest") { exit(selftest()) }
if let s = option("--watch"), let secs = Double(s), let dir = option("--data") {   // count for a few seconds into a folder, no window: checks what macOS really answers
  let w = Watcher(dir: URL(fileURLWithPath: dir).appendingPathComponent("apps")); w.start(); RunLoop.main.run(until: Date() + secs); w.stop(); print("counted", w.counter.days.values.first.map { "\($0.apps.count) app(s), \(Int($0.total / 1000)) s" } ?? "nothing"); exit(0)
}
let delegate = App(arg: option), app = NSApplication.shared
app.delegate = delegate; app.run()
