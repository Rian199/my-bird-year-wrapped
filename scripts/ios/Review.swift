import UIKit
import WebKit

// A disposable iOS test host for the public demo. No personal library is loaded.
@main
final class Review: UIResponder, UIApplicationDelegate, WKNavigationDelegate, WKScriptMessageHandler {
    var window: UIWindow?
    let web = WKWebView(frame: .zero, configuration: WKWebViewConfiguration())

    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let w = UIWindow(frame: UIScreen.main.bounds)
        let root = UIViewController()
        root.view.backgroundColor = .white
        w.rootViewController = root
        self.window = w
        w.makeKeyAndVisible()
        web.navigationDelegate = self
        web.configuration.userContentController.add(self, name: "review")
        web.translatesAutoresizingMaskIntoConstraints = false
        root.view.addSubview(web)
        let safe = root.view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            web.leadingAnchor.constraint(equalTo: safe.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: safe.trailingAnchor),
            web.topAnchor.constraint(equalTo: safe.topAnchor),
            web.bottomAnchor.constraint(equalTo: safe.bottomAnchor)
        ])
        web.load(URLRequest(url: URL(string: "http://127.0.0.1:4173/#recaps")!))
        return true
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        let script = try! String(contentsOf: Bundle.main.url(forResource: "review", withExtension: "js")!, encoding: .utf8)
        webView.evaluateJavaScript(script)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let value = message.body as? String, let data = value.data(using: .utf8) else { return }
        let file = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("result.json")
        try? data.write(to: file, options: .atomic)
        guard let info = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let key = info["key"] as? String else { return }
        waitForSnapshot(key, in: file.deletingLastPathComponent().appendingPathComponent("captured"))
    }

    func waitForSnapshot(_ key: String, in file: URL) {
        if (try? String(contentsOf: file, encoding: .utf8)) == key {
            web.callAsyncJavaScript("window.lastSnapshot = key", arguments: ["key": key], in: nil, contentWorld: .page, completionHandler: nil)
        } else {
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.1) { [weak self] in
                self?.waitForSnapshot(key, in: file)
            }
        }
    }
}
