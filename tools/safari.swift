// La página en el motor de Safari, en una ventana fuera de la pantalla: carga, marca, portada, cuento y cabezada. Dice en qué está, a cuántos
// fotogramas por segundo va y qué falla; las fotos van a la carpeta.
//   swiftc -O -o /tmp/safari tools/safari.swift && /tmp/safari http://127.0.0.1:8431/ /tmp/fotos
import AppKit
import WebKit
setbuf(stdout, nil)
let url = URL(string: CommandLine.arguments[1])!, dir = CommandLine.arguments[2]
final class D: NSObject, WKScriptMessageHandler { func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) { print("  ·", m.body) } }
let app = NSApplication.shared; app.setActivationPolicy(.prohibited)
let d = D(), cfg = WKWebViewConfiguration(); cfg.websiteDataStore = .nonPersistent(); cfg.mediaTypesRequiringUserActionForPlayback = []
cfg.userContentController.add(d, name: "di")
cfg.userContentController.addUserScript(WKUserScript(source: "globalThis.__n=0;globalThis.__t=performance.now();(function f(){globalThis.__n++;requestAnimationFrame(f)})();addEventListener('error',e=>webkit.messageHandlers.di.postMessage('ERROR '+e.message+' '+(e.filename||'').slice(-40)+':'+e.lineno));addEventListener('unhandledrejection',e=>webkit.messageHandlers.di.postMessage('PROMESA '+(e.reason&&(e.reason.stack||e.reason.message)||e.reason)));for(const k of ['error','warn']){const o=console[k];console[k]=(...a)=>{webkit.messageHandlers.di.postMessage(k+' '+a.map(String).join(' ').slice(0,300));o.apply(console,a)}}", injectionTime: .atDocumentStart, forMainFrameOnly: true))
let w = WKWebView(frame: NSRect(x: 0, y: 0, width: 1280, height: 720), configuration: cfg)
if w.responds(to: NSSelectorFromString("_setWindowOcclusionDetectionEnabled:")) { w.setValue(false, forKey: "windowOcclusionDetectionEnabled") }
let win = NSWindow(contentRect: NSRect(x: -4000, y: -4000, width: 1280, height: 720), styleMask: .borderless, backing: .buffered, defer: false); win.contentView = w; win.orderBack(nil)
let est = "JSON.stringify({m:globalThis.G?.mode,lid:+(globalThis.G?.ui?.lid??-1).toFixed(2),cab:globalThis.G?.cab?.est,cu:!!globalThis.G?.cuento,a:document.getElementById('a')?.className==='v'?document.getElementById('a').textContent:'',video:+(document.querySelector('video')?.currentTime??-1).toFixed(2),lvl:globalThis.G?.lvl?.name,bub:globalThis.G?.ui?.bub?.flat?.map(q=>q.c).join('')||'',esc:globalThis.G?.gl?.esc,fps:Math.round(globalThis.__n*1000/(performance.now()-globalThis.__t)),r:(globalThis.__n=0,globalThis.__t=performance.now(),0)})"
func tecla(_ t: String, _ c: String, _ k: String) -> String { "dispatchEvent(new KeyboardEvent('\(t)',{code:'\(c)',key:'\(k)',bubbles:true}));0" }
func foto(_ n: String, _ f: @escaping () -> Void) { w.takeSnapshot(with: nil) { im, e in if let im, let t = im.tiffRepresentation, let b = NSBitmapImageRep(data: t), let j = b.representation(using: .jpeg, properties: [.compressionFactor: 0.8]) { try? j.write(to: URL(fileURLWithPath: "\(dir)/\(n).jpg")) } else { print("sin foto", n, e as Any) }; f() } }
var pasos: [(Double, String, String?)] = [
  (2.6, "0", "a"), (0.3, tecla("keydown", "Space", " "), nil), (0.1, tecla("keyup", "Space", " "), nil), (2.4, "0", "b"),
  (0.2, tecla("keydown", "Space", " "), nil), (0.1, tecla("keyup", "Space", " "), nil), (2.6, "0", "c"),
  (0.3, tecla("keydown", "Enter", "Enter"), nil), (0.1, tecla("keyup", "Enter", "Enter"), nil), (1.2, tecla("keydown", "Enter", "Enter"), nil), (0.1, tecla("keyup", "Enter", "Enter"), nil), (1.2, "if(G.mode==='title')G.nueva();0", nil), (3.4, "0", "d"),
  (0.1, tecla("keydown", "Space", " "), nil), (1.0, "0", "e"), (0.9, "0", "f"), (0.1, tecla("keyup", "Space", " "), nil), (1.6, "0", "g"), (2.4, "0", "h")]
func sigue(_ i: Int) { if i >= pasos.count { print("fin"); exit(0) }; let (t, js, f) = pasos[i]; DispatchQueue.main.asyncAfter(deadline: .now() + t) { w.evaluateJavaScript(js) { _, e in if let e { print("js", i, e.localizedDescription) }
  if let f { w.evaluateJavaScript(est) { r, _ in print(f, r ?? "nada"); foto(f) { sigue(i + 1) } } } else { sigue(i + 1) } } } }
w.load(URLRequest(url: url)); sigue(0); DispatchQueue.main.asyncAfter(deadline: .now() + 45) { print("corte"); exit(1) }; app.run()
