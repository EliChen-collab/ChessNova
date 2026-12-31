# ChessNova for iOS

ChessNova for iOS is a native SwiftUI app shell around the existing ChessNova web experience. The app loads the live GitHub Pages site in WKWebView, so game rules, bots, profiles, Learn, skins and account features stay in sync with the web release.

## Build

Open ChessNova.xcodeproj in Xcode, select the ChessNova scheme and an iPhone/iPad destination, then build. For a device IPA, configure an Apple Development or Distribution team and a provisioning profile for com.elichen.chessnova.

## Requirements

- Xcode 16 or later
- iOS 16 or later
- Internet connection (the game is served from GitHub Pages)

The app does not bundle private keys or Supabase service credentials.
