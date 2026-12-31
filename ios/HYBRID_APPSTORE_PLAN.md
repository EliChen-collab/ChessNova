# ChessNova iOS — Hybrid App Store Build

This branch is the App Store preparation track for ChessNova's hybrid iOS app.

## Product direction

Keep the existing ChessNova web application as the shared chess product layer:
- chess rules and gameplay
- bots and rating logic
- Learn lessons and opening content
- board themes and piece skins
- Supabase authentication and account data

Build a native SwiftUI iOS shell around that shared layer. Do not fork or reimplement the chess engine or Supabase backend without a clear need.

## Native iOS experience goals

1. Native launch, navigation, settings, account, and support surfaces.
2. A native home/dashboard entry point with clear routes into Play, Bots, Learn, and Profile.
3. A secure, controlled WKWebView bridge only if required; prefer a narrow message contract and validate every message.
4. Restrict in-app web navigation to the trusted ChessNova origin. Open unrelated external links using the system browser.
5. Handle offline state, failed loads, retries, safe-area layout, keyboard behavior, and iPad multitasking/orientation.
6. Preserve web account sessions without exposing Supabase service-role credentials or other secrets in the app.

## App Review requirements to complete

- Add in-app account deletion, including deletion of associated personal data where applicable.
- Publish and link a privacy policy, terms, and support contact.
- Audit actual data collection and complete App Store privacy disclosures accurately.
- If digital Nova Plus features or skins are purchasable in the iOS app, use StoreKit in-app purchases and provide restore-purchases behavior.
- Ensure the app provides meaningful native functionality beyond a thin website wrapper (Guideline 4.2).
- Review third-party notices/licenses, privacy manifest requirements, required-reason APIs, and all SDKs.

## Build and release

- Keep the bundle ID `com.elichen.chessnova` unless a deliberate migration is approved.
- Keep minimum iOS 16.0 unless compatibility testing justifies a change.
- Increment build numbers for every TestFlight upload.
- Use App Store distribution signing for App Store Connect; development-signed IPAs are for device testing only.
- Test on physical iPhone and iPad hardware and distribute through TestFlight before App Review.

## Current baseline

The existing `ios/ChessNova` target is SwiftUI + WKWebView and loads the live GitHub Pages ChessNova site. This is the baseline to evolve, not the final App Store submission. The current IPA is development-signed and is not App Store upload-ready.
