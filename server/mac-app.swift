import AppKit
import Network
import UniformTypeIdentifiers
import WebKit

final class GameServer {
    private let listener: NWListener
    private let root: URL
    private let queue = DispatchQueue(label: "nyc.loopback")

    init(root: URL, port: UInt16) throws {
        self.root = root.resolvingSymlinksInPath()
        let parameters = NWParameters.tcp
        parameters.requiredLocalEndpoint = .hostPort(host: "127.0.0.1", port: NWEndpoint.Port(rawValue: port)!)
        listener = try NWListener(using: parameters)
    }

    func start(state: @escaping (NWListener.State) -> Void) {
        listener.stateUpdateHandler = { status in DispatchQueue.main.async { state(status) } }
        listener.newConnectionHandler = { [weak self] connection in
            guard let self else { connection.cancel(); return }
            connection.start(queue: self.queue)
            self.receive(connection, Data())
        }
        listener.start(queue: queue)
    }

    private func receive(_ connection: NWConnection, _ pending: Data) {
        connection.receive(minimumIncompleteLength: 1, maximumLength: 8192) { [weak self] data, _, ended, error in
            guard let self, let data, error == nil else { connection.cancel(); return }
            let request = pending + data
            if let end = request.range(of: Data("\r\n\r\n".utf8)) {
                self.respond(connection, header: String(decoding: request[..<end.lowerBound], as: UTF8.self))
            } else if ended || request.count >= 16384 {
                connection.cancel()
            } else {
                self.receive(connection, request)
            }
        }
    }

    private func respond(_ connection: NWConnection, header: String) {
        func send(_ status: String, _ headers: [String] = [], _ body: Data = Data(), head: Bool = false) {
            var data = Data((["HTTP/1.1 " + status, "Connection: close", "X-Content-Type-Options: nosniff",
                              "Content-Length: \(body.count)"] + headers).joined(separator: "\r\n").appending("\r\n\r\n").utf8)
            if !head { data.append(body) }
            connection.send(content: data, completion: .contentProcessed { _ in connection.cancel() })
        }
        let lines = header.components(separatedBy: "\r\n")
        guard let first = lines.first else { send("400 Bad Request"); return }
        let fields = first.split(separator: " ")
        guard fields.count == 3, fields[0] == "GET" || fields[0] == "HEAD",
              fields[1].hasPrefix("/"),
              let path = fields[1].split(separator: "?", maxSplits: 1).first?.removingPercentEncoding,
              !path.contains("\0") else {
            send("400 Bad Request"); return
        }
        let file = root.appendingPathComponent(path == "/" ? "index.html" : String(path.dropFirst()))
            .standardizedFileURL.resolvingSymlinksInPath()
        guard file.path.hasPrefix(root.path + "/"), (try? file.resourceValues(forKeys: [.isRegularFileKey]).isRegularFile) == true,
              let data = try? Data(contentsOf: file, options: .mappedIfSafe) else {
            send("404 Not Found", head: fields[0] == "HEAD"); return
        }
        let types = ["js": "text/javascript", "css": "text/css", "html": "text/html; charset=utf-8",
                     "wav": "audio/wav", "woff2": "font/woff2", "glb": "model/gltf-binary"]
        let mime = types[file.pathExtension] ?? UTType(filenameExtension: file.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
        var headers = ["Content-Type: \(mime)", "Accept-Ranges: bytes", "Cache-Control: no-cache"]
        let rangeHeader = lines.first { $0.lowercased().hasPrefix("range: bytes=") }
        if let range = rangeHeader, !range.contains(",") {
            let parts = range.dropFirst("Range: bytes=".count).split(separator: "-", omittingEmptySubsequences: false)
            if parts.count == 2 {
                let suffix = parts[0].isEmpty ? Int(parts[1]) : nil
                let start = suffix.map { max(0, data.count - $0) } ?? Int(parts[0])
                let end = suffix != nil || parts[1].isEmpty ? data.count - 1 : min(Int(parts[1]) ?? -1, data.count - 1)
                if let start, start >= 0, start <= end {
                    headers.append("Content-Range: bytes \(start)-\(end)/\(data.count)")
                    send("206 Partial Content", headers, data.subdata(in: start..<(end + 1)), head: fields[0] == "HEAD")
                    return
                }
            }
            send("416 Range Not Satisfiable", ["Content-Range: bytes */\(data.count)"])
            return
        }
        send("200 OK", headers, data, head: fields[0] == "HEAD")
    }
}

final class GameApp: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate {
    private let origin = URL(string: "http://127.0.0.1:8727")!
    private var server: GameServer?
    private var window: NSWindow!
    private var web: WKWebView!

    func applicationDidFinishLaunching(_ notification: Notification) {
        guard let resources = Bundle.main.resourceURL else { NSApp.terminate(nil); return }
        do {
            server = try GameServer(root: resources.appendingPathComponent("game"), port: 8727)
            server?.start { [weak self] status in
                switch status {
                case .ready: self?.openWindow()
                case .failed(let error): self?.fail(error)
                default: break
                }
            }
        } catch { fail(error) }
    }

    private func fail(_ error: Error) {
        let alert = NSAlert(error: error)
        alert.messageText = "NYC Free Roam couldn’t start"
        alert.runModal()
        NSApp.terminate(nil)
    }

    private func openWindow() {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.uiDelegate = self
        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1280, height: 800),
                          styleMask: [.titled, .closable, .resizable, .miniaturizable], backing: .buffered, defer: false)
        window.title = "NYC Free Roam"
        window.minSize = NSSize(width: 640, height: 440)
        window.contentView = web
        window.center()
        makeMenus()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        let firstLaunch = !UserDefaults.standard.bool(forKey: "openedFifthPreview")
        UserDefaults.standard.set(true, forKey: "openedFifthPreview")
        load(firstLaunch ? "/?manhattan=1&fifth=1" : "/?manhattan=1")
    }

    private func load(_ path: String) {
        web.load(URLRequest(url: URL(string: path, relativeTo: origin)!))
    }

    @objc private func explore() { load("/?manhattan=1") }
    @objc private func preview() { load("/?manhattan=1&fifth=1") }

    @objc private func transfer() { load("/save-transfer.html") }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String,
                 initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        let alert = NSAlert()
        alert.messageText = message
        alert.addButton(withTitle: "Import")
        alert.addButton(withTitle: "Cancel")
        alert.beginSheetModal(for: window) { completionHandler($0 == .alertFirstButtonReturn) }
    }

    private func makeMenus() {
        let bar = NSMenu()
        let app = NSMenuItem()
        let appMenu = NSMenu(title: "NYC Free Roam")
        appMenu.addItem(withTitle: "Quit NYC Free Roam", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        app.submenu = appMenu
        bar.addItem(app)
        let game = NSMenuItem(title: "Game", action: nil, keyEquivalent: "")
        let gameMenu = NSMenu(title: "Game")
        gameMenu.addItem(withTitle: "Continue Manhattan", action: #selector(explore), keyEquivalent: "1").target = self
        gameMenu.addItem(withTitle: "Fifth and 38th in the Rain", action: #selector(preview), keyEquivalent: "2").target = self
        gameMenu.addItem(withTitle: "Save Transfer", action: #selector(transfer), keyEquivalent: "").target = self
        gameMenu.addItem(.separator())
        gameMenu.addItem(withTitle: "Toggle Full Screen", action: #selector(NSWindow.toggleFullScreen(_:)), keyEquivalent: "f")
            .keyEquivalentModifierMask = [.control, .command]
        game.submenu = gameMenu
        bar.addItem(game)
        NSApp.mainMenu = bar
    }

    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = action.request.url
        decisionHandler(url?.scheme == origin.scheme && url?.host == origin.host && url?.port == origin.port ? .allow : .cancel)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
}

let app = NSApplication.shared
let delegate = GameApp()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
