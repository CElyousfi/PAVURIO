# Pavurio iOS 1.0.0: release log

Read this first when resuming. Branch: `release/ios-1.0.0`.

## Current phase

Phase 6 (build uploaded and attached; waiting on the owner before App Review), 9 Dec 2026.

Done so far:

- App Store Connect: app record **Pavurio: Pet Care Tracker**, Apple ID `6845113402`, SKU `pavurio-ios`, version 1.0.0. Identifiers `com.pavurio.app` and `com.pavurio.app.ExpoWidgetsTarget`.
- Listing text in en-US, fr-FR, es-ES, pt-BR, pt-PT (`tools/store/app-store.mjs push`), categories Lifestyle / Productivity, copyright, review contact and notes, age rating 4+ (all answers None; "health or wellness topics" answered No: the owner should confirm), free app, 175 territories, release after approval.
- Screenshots: the seven store panels the owner supplied on 5 Nov 2026 (the same ones as the Play listing, same order, English for every language), resized to 1290x2796, in `docs/store/screenshots/app-store/iphone-6.9/`, uploaded with `tools/store/app-store-screenshots.mjs`. The eighth panel (walk with km, kcal and a route map) is left out, as on Play, because the app has no such screen. The panels were captured from the owner's chat attachments at 852x1846 and scaled up 1.5x.
- Purchases: group "Pavurio Pro", `pavurio_pro_yearly` (7-day free trial), `pavurio_pro_monthly`, `pavurio_pro_lifetime`, prices and 5 languages (`tools/store/app-store-iap.mjs`), paywall capture attached as the review screenshot (`tools/store/app-store-iap-review.mjs`).
- App Privacy: 8 data types filled in, **not published** (the owner must press "Publier").
- Simulator: Release build compiles with no code change, launches, onboarding and paywall render (iPhone 17 Pro, iOS 26.5). No purchase was tested.

## Waiting on the owner (nothing else can unblock these)

| # | What | Where | Why it blocks |
|---|---|---|---|
| 1 | Update the legal entity, then sign the **Paid Apps Agreement** and fill in banking and tax | App Store Connect → Business | Status is "Nouveau" (not signed). In-app purchases don't load, even in sandbox, until it is active |
| 2 | Declare **trader status** (EU Digital Services Act) | App Store Connect → Business (banner) | Without it the app can't be distributed in the EU, France included |
| 3 | Create an **In-App Purchase key** and give it to RevenueCat | Users and Access → Integrations → In-App Purchase | RevenueCat can't validate Apple purchases without it |
| 4 | Decide: enable **Cloud Storage** in Firebase, or change the listing text | Firebase console | The bucket `pavurio.firebasestorage.app` answers 404, so photo and document backup can't complete, but the listing says it does |
| 5 | Fix the npm cache ownership (optional): `sudo chown -R $(whoami) ~/.npm` | Terminal | Root-owned files break `npm ci`; this log's commands use `NPM_CONFIG_CACHE=~/.npm-cache-pavurio` instead |

## Facts found (9 Dec 2026)

- Mac: macOS 26.6.2, Xcode 26.5 (17F42), Node 24.18.0, npm 11.16.0, CocoaPods 1.16.2, gh 2.102.0. Maestro not installed. Simulators: iOS 26.5 (iPhone 17 family, iPads), 18.2, 17.x.
- Apple account: individual, seller name **JAMAL-EDDINE RACHID**, Team ID `7WMQ2ZFT77`.
- App Store Connect API team key: Key ID `TY9RNJY28M`, Issuer ID `14cd6189-dc39-40ab-8b48-6314fc8b64c4`, role App Manager, file in `~/.appstoreconnect/private_keys/`. It was created for another app of the same account and works for this one.
- Signing: an "Apple Distribution" certificate (ID `JS7623SLZ2`, expires 8 Dec 2027) exists and its private key is in this Mac's keychain.
- App Store Connect: no Pavurio app record, no `com.pavurio.app` identifier, no in-app purchases yet.
- Free Apps Agreement: active (16 Nov 2026 to 16 Nov 2027). Paid Apps Agreement: not signed.
- Expo: `eas whoami` says not logged in on this Mac. Plan: build and upload with Xcode locally instead of EAS (Xcode 26.5 meets Apple's minimum). EAS stays the Android path, untouched.
- RevenueCat project `proj97e73396`: iOS app `app5515ead05e`, no App Store Connect key and no In-App Purchase key configured.
- Site URLs (root, support, privacy, terms; `/fr/`, `/es/`, `/pt/` privacy and support) all return 200.
- `npx expo config --type introspect`: bundle `com.pavurio.app`, `extra.firebase` true, entitlements = App Attest (production), Sign in with Apple, App Group `group.com.pavurio.app`. Background modes `fetch`, `processing` (expo-background-task). No tracking key. `NSLocalNetworkUsageDescription` and `NSBonjourServices` come from expo-dev-client and must not be in the release binary: check the archive.

## Baseline (commit `8c363a1`)

- `npm run typecheck`: pass. `npm run lint`: 0 errors, 2 warnings. `npm test`: 236 tests pass in each of the 3 time zones.
- `npx expo-doctor`: 1 check fails (28 packages have newer SDK 58 patch versions). Not upgraded: it would change the Android app too.

## Builds

| Build | Commit | Made with | Result |
|---|---|---|---|
| 1.0.0 (1) | `89c86b7fe14f06382a821e0727bbe6481aa0ceea` | Xcode 26.5 on this Mac, manual signing (see below) | Uploaded 9 Dec 2026 (delivery `3f987c91-effb-4e22-abd8-b0fea9e90ca3`), processed VALID, attached to version 1.0.0. One warning: from April 2027 Apple requires the iOS 27 SDK. |

### How the build was made

```
PAVURIO_STORE_BUILD=1 EXPO_PUBLIC_RC_IOS_KEY=<public appl_ key> EXPO_PUBLIC_APP_STORE_ID=6845113402 npx expo prebuild -p ios
git checkout package.json
ruby tools/store/ios-manual-signing.rb
/usr/libexec/PlistBuddy -c "Set :aps-environment production" ios/Pavurio/Pavurio.entitlements
xcodebuild -workspace ios/Pavurio.xcworkspace -scheme Pavurio -configuration Release -destination generic/platform=iOS -archivePath ios/build/Pavurio.xcarchive archive
xcodebuild -exportArchive ... (manual, profiles below) ; xcrun altool --upload-app ...
```

- Xcode's automatic signing with the API key failed ("Authentication failed"), so signing is manual: profiles **Pavurio App Store v2** and **Pavurio Widgets App Store v2** (App Store, certificate `JS7623SLZ2`).
- In the developer portal: App Group `group.com.pavurio.app` registered and assigned to both identifiers, App Attest enabled on `com.pavurio.app`.
- The old keychain `~/.appstoreconnect/signing/syndicup-signing.keychain-db` would not unlock with its stored passphrase. A new one, `pavurio-signing.keychain-db` (same folder, passphrase in `pavurio-kc.pass`), holds the same distribution key and certificate. The old keychain was taken out of the keychain search list, not deleted; the other app's builds must add it back or use the new one.
- Signed entitlements checked: push production, App Attest production, Sign in with Apple, App Group. No `NSLocalNetworkUsageDescription` / `NSBonjourServices` in the store build.

## Submissions and review messages

None yet.
