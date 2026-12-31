import SwiftUI
import WebKit

private enum ChessNovaStyle {
    static let ink = Color(red: 0.20, green: 0.14, blue: 0.12)
    static let cream = Color(red: 0.973, green: 0.941, blue: 0.890)
    static let rose = Color(red: 0.85, green: 0.65, blue: 0.63)
}

struct ContentView: View {
    @State private var isLoading = true
    @State private var loadFailed = false
    @State private var reloadToken = UUID()

    var body: some View {
        ZStack {
            ChessNovaStyle.cream.ignoresSafeArea()
            ChessNovaWebView(
                onLoadingChanged: { loading in
                    isLoading = loading
                    if loading { loadFailed = false }
                },
                onFailure: { failed in
                    loadFailed = failed
                    isLoading = false
                }
            )
            .id(reloadToken)
            .ignoresSafeArea(edges: .bottom)

            if isLoading {
                VStack(spacing: 14) {
                    Image(systemName: "chessboard")
                        .font(.system(size: 42, weight: .medium))
                        .foregroundStyle(ChessNovaStyle.ink)
                    Text("ChessNova")
                        .font(.system(size: 27, weight: .bold, design: .rounded))
                        .foregroundStyle(ChessNovaStyle.ink)
                    ProgressView().tint(ChessNovaStyle.rose)
                    Text("Preparing your board…")
                        .font(.system(size: 13, weight: .medium))
                        .foregroundStyle(ChessNovaStyle.ink.opacity(0.65))
                }
                .padding(28)
                .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 24))
                .transition(.opacity)
            }

            if loadFailed {
                VStack(spacing: 16) {
                    Image(systemName: "wifi.exclamationmark")
                        .font(.system(size: 38))
                        .foregroundStyle(ChessNovaStyle.ink)
                    Text("Can't reach ChessNova")
                        .font(.title3.bold())
                        .foregroundStyle(ChessNovaStyle.ink)
                    Text("Check your internet connection, then try again.")
                        .font(.subheadline)
                        .multilineTextAlignment(.center)
                        .foregroundStyle(ChessNovaStyle.ink.opacity(0.7))
                    Button {
                        reloadToken = UUID()
                        isLoading = true
                        loadFailed = false
                    } label: {
                        Label("Try Again", systemImage: "arrow.clockwise")
                            .font(.headline)
                            .foregroundStyle(.white)
                            .padding(.horizontal, 24)
                            .padding(.vertical, 12)
                            .background(ChessNovaStyle.ink, in: Capsule())
                    }
                    .buttonStyle(.plain)
                }
                .padding(30)
                .frame(maxWidth: 340)
                .background(.regularMaterial, in: RoundedRectangle(cornerRadius: 24))
            }
        }
        .background(ChessNovaStyle.cream)
    }
}

private struct ChessNovaWebView: UIViewRepresentable {
    let onLoadingChanged: (Bool) -> Void
    let onFailure: (Bool) -> Void

    func makeCoordinator() -> Coordinator {
        Coordinator(onLoadingChanged: onLoadingChanged, onFailure: onFailure)
    }

    func makeUIView(context: Context) -> WKWebView {
        let configuration = WKWebViewConfiguration()
        configuration.preferences.javaScriptCanOpenWindowsAutomatically = true
        configuration.defaultWebpagePreferences.allowsContentJavaScript = true

        let webView = WKWebView(frame: .zero, configuration: configuration)
        webView.navigationDelegate = context.coordinator
        webView.allowsBackForwardNavigationGestures = true
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 0.973, green: 0.941, blue: 0.890, alpha: 1)
        webView.scrollView.backgroundColor = webView.backgroundColor
        if let url = URL(string: "https://elichen-collab.github.io/ChessNova/") {
            webView.load(URLRequest(url: url, cachePolicy: .useProtocolCachePolicy, timeoutInterval: 30))
        }
        return webView
    }

    func updateUIView(_ webView: WKWebView, context: Context) {
        context.coordinator.onLoadingChanged = onLoadingChanged
        context.coordinator.onFailure = onFailure
    }

    final class Coordinator: NSObject, WKNavigationDelegate {
        var onLoadingChanged: (Bool) -> Void
        var onFailure: (Bool) -> Void

        init(onLoadingChanged: @escaping (Bool) -> Void, onFailure: @escaping (Bool) -> Void) {
            self.onLoadingChanged = onLoadingChanged
            self.onFailure = onFailure
        }

        func webView(_ webView: WKWebView, didStartProvisionalNavigation navigation: WKNavigation!) {
            onLoadingChanged(true)
        }

        func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
            onLoadingChanged(false)
            onFailure(false)
        }

        func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
            handle(error)
        }

        func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            handle(error)
        }

        func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                     decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            guard let url = navigationAction.request.url else {
                decisionHandler(.cancel)
                return
            }
            if url.scheme == "https" || url.scheme == "http" {
                if navigationAction.targetFrame == nil {
                    webView.load(navigationAction.request)
                }
                decisionHandler(.allow)
            } else if ["mailto", "tel"].contains(url.scheme?.lowercased() ?? "") {
                UIApplication.shared.open(url)
                decisionHandler(.cancel)
            } else {
                decisionHandler(.cancel)
            }
        }

        private func handle(_ error: Error) {
            let nsError = error as NSError
            if nsError.code == NSURLErrorCancelled { return }
            onLoadingChanged(false)
            onFailure(true)
        }
    }
}
