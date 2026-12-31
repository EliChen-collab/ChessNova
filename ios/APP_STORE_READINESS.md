# ChessNova App Store Readiness

Audit date: 2026-12-31
Repository: https://github.com/EliChen-collab/ChessNova

## Current iOS build

- App: ChessNova
- Bundle ID: com.elichen.chessnova
- Marketing version/build: 1.0.0 (1)
- Minimum iOS: 16.0
- Current uploaded IPA: development-signed; not suitable for App Store Connect submission.
- The iOS target is a SwiftUI shell that loads the live GitHub Pages site in WKWebView.

## Findings from repository review

### Release blockers / high risk

1. Minimum Functionality (App Review Guideline 4.2): The current native app is primarily a WKWebView wrapper around the website. A wrapper with little native functionality risks rejection. Build meaningful native iOS functionality before submission.
2. Account deletion: The website has account/privacy settings, but the reviewed source did not expose an in-app account deletion flow. If account creation is offered, add a clear in-app way to initiate account deletion and delete associated data.
3. Privacy policy and support: The reviewed page source did not expose a clear privacy-policy or support link. Publish both and link them in-app and in App Store Connect.
4. Distribution signing: Archive/export with an Apple Developer Program App Store distribution profile and upload the resulting archive to App Store Connect. Do not submit the current development-signed IPA.
5. StoreKit: If Nova Plus or paid digital skins are sold in the iOS app, implement Apple's required in-app purchase flow and restore-purchases handling.

### Technical review notes

- The native wrapper uses SwiftUI and WKWebView; it loads https://elichen-collab.github.io/ChessNova/.
- JavaScript is enabled because the chess experience runs in the web view. Keep navigation restricted to trusted origins and validate any future JavaScript/native bridge.
- The web app loads Supabase JS from jsDelivr and uses the public Supabase publishable/anon key. This key is designed to be public; security depends on correctly configured Row Level Security and server-side authorization. Never put service-role credentials or encryption secrets in client code.
- The inspected index.html had no detected eval() or new Function() calls and no obvious common analytics/tracking SDK references.
- The project includes chess.js license text. Preserve required third-party notices in the distributed app / acknowledgements as appropriate.
- The current app requires internet access because the game is hosted remotely. Add an offline/connection state and make the limitation clear.

## Work plan

### Phase A — Product and policy
- Add a genuine native iOS home/navigation layer and at least one useful native chess feature, rather than only embedding the website.
- Add account deletion, privacy policy, terms, support/contact, and an accessible privacy settings screen.
- Review all data collected by Supabase and complete App Store privacy disclosures accurately.
- Decide whether Nova Plus and cosmetic purchases will be available in the first release; if yes, integrate StoreKit.

### Phase B — App engineering
- Restrict WKWebView navigation to the ChessNova origin; open external links safely outside the app.
- Add robust offline/error handling, loading states, and accessibility labels.
- Add a privacy manifest if required by the final SDK/dependency/API usage; audit required-reason APIs.
- Test on current iPhone and iPad devices, including sign-in, verification, password reset, account deletion, and gameplay.

### Phase C — Submission
- Set a new build number.
- Archive using App Store distribution signing.
- Validate the archive and upload through Xcode Organizer / Transporter.
- Complete App Store Connect metadata, screenshots, age rating, privacy details, support URL, and review notes.
- Submit to TestFlight first, then App Review.

## Important limitation

This checklist is a repository-level preliminary review, not a guarantee of App Store approval or a complete security audit. Re-audit the final website scripts, backend policies, and release archive before submission.
