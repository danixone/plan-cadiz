// Abre una lista de páginas con el motor de Safari (WKWebView), espera a que el marco de pruebas acabe y guarda el resultado y una captura.
// Con el Mac muy cargado, el motor deja a veces de cargar páginas: si pasa con dos, sale con lo que tenga y qa_safari.py repite el resto con otro proceso.
import Cocoa
import WebKit
struct Item: Codable { let id: String; let url: String; let w: Int; let h: Int; let png: String }
final class Vista: NSObject, WKNavigationDelegate {
  let it: Item; let web: WKWebView; let win: NSWindow; let fin: (String) -> Void; var t0 = Date(); var listo = false, visto = false
  init(_ it: Item, _ fin: @escaping (String) -> Void) {
    self.it = it; self.fin = fin
    let c = WKWebViewConfiguration(); c.websiteDataStore = .nonPersistent(); c.preferences.inactiveSchedulingPolicy = .none
    c.mediaTypesRequiringUserActionForPlayback = []
    let r = NSRect(x: 0, y: 0, width: it.w, height: it.h)
    web = WKWebView(frame: r, configuration: c)
    web.customUserAgent = it.w < 700 ? "Mozilla/5.0 (iPhone; CPU iPhone OS 26_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Mobile/15E148 Safari/604.1" : nil
    win = NSWindow(contentRect: NSRect(x: -9000, y: -9000, width: it.w, height: it.h), styleMask: [.borderless], backing: .buffered, defer: false)
    win.isReleasedWhenClosed = false; win.contentView = web
    super.init(); web.navigationDelegate = self
    let q = NSSelectorFromString("_setWindowOcclusionDetectionEnabled:")   // que una ventana tapada no congele las animaciones
    if web.responds(to: q) { typealias F = @convention(c) (AnyObject, Selector, Bool) -> Void; unsafeBitCast(web.method(for: q), to: F.self)(web, q, false) }
    win.ignoresMouseEvents = true; win.alphaValue = 0.01; win.setFrameOrigin(NSPoint(x: 0, y: 0)); win.orderBack(nil)
    web.load(URLRequest(url: URL(string: it.url)!)); mira()
  }
  func mira() {
    if !visto && Date().timeIntervalSince(t0) > 20 { atascos += 1; return acaba("{\"error\":\"el motor de Safari no cargó la página\"}") }
    if Date().timeIntervalSince(t0) > 60 { return acaba("{\"error\":\"60 s sin acabar en WebKit\"}") }
    web.evaluateJavaScript("(function(){if(!document.getElementById('res'))return'';var d=document.documentElement,r=(document.getElementById('res')||{}).textContent||'';return d.hasAttribute('data-fin')||d.hasAttribute('data-listo')||r.indexOf('{\"error\"')===0?r:'…'})()") { v, _ in
      if let s = v as? String, !s.isEmpty { self.visto = true; if s != "…" { return self.acaba(s) } }
      DispatchQueue.main.asyncAfter(deadline: .now() + 0.2) { self.mira() }
    }
  }
  func acaba(_ s: String) {
    if listo { return }; listo = true
    let cierra = { self.win.orderOut(nil); self.web.stopLoading(); self.fin(s) }
    if it.png.isEmpty { return cierra() }
    web.takeSnapshot(with: nil) { im, _ in
      if let t = im?.tiffRepresentation, let b = NSBitmapImageRep(data: t), let d = b.representation(using: .png, properties: [:]) { try? d.write(to: URL(fileURLWithPath: self.it.png)) }
      cierra()
    }
  }
}
let a = CommandLine.arguments, L = try! JSONDecoder().decode([Item].self, from: Data(contentsOf: URL(fileURLWithPath: a[1]))), salida = a[2], tope = Int(a[3])!
var res = [String: String](), i = 0, vivas = [String: Vista]()
var atascos = 0
let despierto = ProcessInfo.processInfo.beginActivity(options: [.userInitiated, .latencyCritical], reason: "pruebas de la web")
let app = NSApplication.shared; app.setActivationPolicy(.prohibited)
func sigue() {
  while vivas.count < tope && i < L.count && atascos < 2 {
    let it = L[i]; i += 1
    vivas[it.id] = Vista(it) { s in res[it.id] = s; DispatchQueue.main.async { vivas[it.id] = nil; sigue() } }
  }
  if vivas.isEmpty && (i >= L.count || atascos > 1) { try! JSONEncoder().encode(res).write(to: URL(fileURLWithPath: salida)); exit(0) }
}
DispatchQueue.main.async { sigue() }
app.run()
