import AppKit
import Foundation
import WebKit

private let productName = "JavaScript-edu Lite"
private let learningPort = 48179
private let startupTimeout: TimeInterval = 15

@main
private struct JavaScriptEduLiteApplication {
    private static let delegate = AppDelegate()

    static func main() {
        let application = NSApplication.shared
        application.delegate = delegate
        application.run()
    }
}

final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate {
    private var window: NSWindow?
    private var webView: WKWebView?
    private var service: Process?
    private var outputPipe: Pipe?
    private var errorPipe: Pipe?
    private var stdoutBuffer = ""
    private var stderrBuffer = ""
    private var allowedOrigins = Set<String>()
    private var ready = false
    private var shuttingDown = false

    func applicationDidFinishLaunching(_ notification: Notification) {
        NSApp.setActivationPolicy(.regular)
        installMenu()
        do { try startLearningService() }
        catch { failAndQuit(describe(error)) }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    func applicationWillTerminate(_ notification: Notification) {
        shuttingDown = true
        stopLearningService()
    }

    private func startLearningService() throws {
        guard let resources = Bundle.main.resourceURL else { throw AppError("앱 리소스 경로를 찾지 못했습니다.") }
        let node = resources.appendingPathComponent("runtime/node")
        let appRoot = resources.appendingPathComponent("app", isDirectory: true)
        let server = appRoot.appendingPathComponent("desktop/lite-service.mjs")
        guard FileManager.default.isExecutableFile(atPath: node.path), FileManager.default.fileExists(atPath: server.path) else {
            throw AppError("포함된 학습 실행기를 찾지 못했습니다.")
        }

        let output = Pipe(), errors = Pipe(), process = Process()
        process.executableURL = node
        process.arguments = [server.path, "--port", String(learningPort), "--parent-pid", String(ProcessInfo.processInfo.processIdentifier)]
        process.currentDirectoryURL = appRoot
        process.standardOutput = output
        process.standardError = errors
        process.environment = serviceEnvironment()
        process.terminationHandler = { [weak self] task in
            DispatchQueue.main.async {
                guard let self, !self.shuttingDown, !self.ready else { return }
                let detail = self.stderrBuffer.trimmingCharacters(in: .whitespacesAndNewlines)
                let message = task.terminationStatus == 73 || detail.contains("EADDRINUSE")
                    ? "학습용 포트 \(learningPort)를 다른 프로그램이 사용 중입니다. 실행 중인 JavaScript-edu나 개발 서버를 종료한 뒤 다시 열어 주세요."
                    : (detail.isEmpty ? "학습 실행 서버를 시작하지 못했습니다. (종료 코드 \(task.terminationStatus))" : detail)
                self.failAndQuit(message)
            }
        }
        output.fileHandleForReading.readabilityHandler = { [weak self] handle in self?.consume(handle, isError: false) }
        errors.fileHandleForReading.readabilityHandler = { [weak self] handle in self?.consume(handle, isError: true) }
        outputPipe = output
        errorPipe = errors
        service = process
        try process.run()

        DispatchQueue.main.asyncAfter(deadline: .now() + startupTimeout) { [weak self] in
            guard let self, !self.ready else { return }
            self.failAndQuit("학습 실행 서버의 시작 시간이 초과되었습니다.")
        }
    }

    private func consume(_ handle: FileHandle, isError: Bool) {
        let data = handle.availableData
        guard !data.isEmpty, let text = String(data: data, encoding: .utf8) else { return }
        DispatchQueue.main.async { [weak self] in
            guard let self else { return }
            if isError { stderrBuffer = String((stderrBuffer + text).suffix(8192)); return }
            stdoutBuffer = String((stdoutBuffer + text).suffix(8192))
            guard !ready, stdoutBuffer.contains("\"type\":\"ready\"") else { return }
            configureBrowserOrigins()
        }
    }

    private func configureBrowserOrigins() {
        let mainOrigin = "http://127.0.0.1:\(learningPort)"
        let configURL = URL(string: "\(mainOrigin)/_browser/config")!
        var request = URLRequest(url: configURL, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 5)
        request.setValue(mainOrigin, forHTTPHeaderField: "Origin")
        URLSession.shared.dataTask(with: request) { [weak self] data, response, _ in
            guard let self else { return }
            let payload = data.flatMap { try? JSONSerialization.jsonObject(with: $0) as? [String: Any] }
            let browserOrigin = payload?["origin"] as? String
            let status = (response as? HTTPURLResponse)?.statusCode
            DispatchQueue.main.async {
                guard status == 200, let browserOrigin, self.isLoopbackOrigin(browserOrigin), browserOrigin != mainOrigin else {
                    self.failAndQuit("브라우저 실습 서버를 준비하지 못했습니다.")
                    return
                }
                self.allowedOrigins = [mainOrigin, browserOrigin]
                self.showWindow(URL(string: "\(mainOrigin)/")!)
            }
        }.resume()
    }

    private func showWindow(_ url: URL) {
        let configuration = WKWebViewConfiguration()
        configuration.websiteDataStore = .default()
        configuration.preferences.javaScriptCanOpenWindowsAutomatically = false
        configuration.defaultWebpagePreferences.allowsContentJavaScript = true
        let view = WKWebView(frame: .zero, configuration: configuration)
        view.navigationDelegate = self
        view.uiDelegate = self

        let window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 1280, height: 860),
                              styleMask: [.titled, .closable, .miniaturizable, .resizable],
                              backing: .buffered, defer: false)
        window.title = productName
        window.minSize = NSSize(width: 360, height: 420)
        window.contentView = view
        window.center()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        self.window = window
        self.webView = view
        ready = true
        view.load(URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData))
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else { decisionHandler(.cancel); return }
        if url.absoluteString == "about:blank" || allowedOrigins.contains(origin(of: url)) {
            decisionHandler(.allow); return
        }
        openDocumentation(url)
        decisionHandler(.cancel)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url { openDocumentation(url) }
        return nil
    }

    private func openDocumentation(_ url: URL) {
        guard url.scheme == "https", allowedDocumentationHosts.contains(url.host ?? "") else { return }
        NSWorkspace.shared.open(url)
    }

    private func isLoopbackOrigin(_ value: String) -> Bool {
        guard let url = URL(string: value), url.scheme == "http", url.host == "127.0.0.1", url.port != nil else { return false }
        return origin(of: url) == value
    }

    private func origin(of url: URL) -> String {
        guard let scheme = url.scheme, let host = url.host else { return "" }
        return "\(scheme)://\(host)\(url.port.map { ":\($0)" } ?? "")"
    }

    private func serviceEnvironment() -> [String: String] {
        let source = ProcessInfo.processInfo.environment
        var result = ["PATH": "/usr/bin:/bin", "LANG": "ko_KR.UTF-8"]
        for key in ["HOME", "TMPDIR", "USER"] { if let value = source[key] { result[key] = value } }
        return result
    }

    private func stopLearningService() {
        outputPipe?.fileHandleForReading.readabilityHandler = nil
        errorPipe?.fileHandleForReading.readabilityHandler = nil
        guard let service, service.isRunning else { return }
        service.terminate()
        let deadline = Date().addingTimeInterval(4)
        while service.isRunning && Date() < deadline {
            RunLoop.current.run(until: Date().addingTimeInterval(0.05))
        }
        if service.isRunning { kill(service.processIdentifier, SIGKILL) }
    }

    private func installMenu() {
        let main = NSMenu(), appItem = NSMenuItem(), appMenu = NSMenu()
        main.addItem(appItem)
        appMenu.addItem(withTitle: "\(productName) 정보", action: #selector(NSApplication.orderFrontStandardAboutPanel(_:)), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "\(productName) 종료", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        appItem.submenu = appMenu
        let editItem = NSMenuItem(), edit = NSMenu(title: "편집")
        main.addItem(editItem)
        edit.addItem(withTitle: "실행 취소", action: Selector(("undo:")), keyEquivalent: "z")
        edit.addItem(withTitle: "다시 실행", action: Selector(("redo:")), keyEquivalent: "Z")
        edit.addItem(.separator())
        edit.addItem(withTitle: "잘라내기", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        edit.addItem(withTitle: "복사", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        edit.addItem(withTitle: "붙여넣기", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edit.addItem(withTitle: "전체 선택", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        editItem.submenu = edit
        let viewItem = NSMenuItem(), view = NSMenu(title: "보기")
        main.addItem(viewItem)
        view.addItem(withTitle: "확대", action: #selector(zoomIn), keyEquivalent: "+")
        view.addItem(withTitle: "축소", action: #selector(zoomOut), keyEquivalent: "-")
        view.addItem(withTitle: "실제 크기", action: #selector(resetZoom), keyEquivalent: "0")
        viewItem.submenu = view
        NSApp.mainMenu = main
    }

    @objc private func zoomIn() { if let webView { webView.pageZoom = min(3, webView.pageZoom + 0.25) } }
    @objc private func zoomOut() { if let webView { webView.pageZoom = max(0.5, webView.pageZoom - 0.25) } }
    @objc private func resetZoom() { webView?.pageZoom = 1 }

    private func describe(_ error: Error) -> String {
        let value = error as NSError
        return "\(value.localizedDescription) (\(value.domain) \(value.code))"
    }

    private func failAndQuit(_ message: String) {
        guard !shuttingDown else { return }
        shuttingDown = true
        stopLearningService()
        let alert = NSAlert()
        alert.alertStyle = .critical
        alert.messageText = productName
        alert.informativeText = message
        alert.runModal()
        NSApp.terminate(nil)
    }
}

private struct AppError: LocalizedError {
    let message: String
    init(_ message: String) { self.message = message }
    var errorDescription: String? { message }
}

private let allowedDocumentationHosts: Set<String> = [
    "tc39.es", "262.ecma-international.org", "ecma-international.org", "www.ecma-international.org",
    "developer.mozilla.org", "nodejs.org", "r2.nodejs.org", "402.ecma-international.org", "www.rfc-editor.org",
    "storage.spec.whatwg.org", "www.typescriptlang.org", "html.spec.whatwg.org", "dom.spec.whatwg.org",
    "fetch.spec.whatwg.org", "url.spec.whatwg.org", "streams.spec.whatwg.org", "encoding.spec.whatwg.org",
    "w3c.github.io", "www.w3.org", "web.dev", "v8.dev", "github.com", "docs.github.com",
    "docs.npmjs.com", "eslint.org", "vitest.dev", "playwright.dev", "react.dev"
]
