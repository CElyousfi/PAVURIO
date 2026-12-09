# Pavurio iOS 1.0.0: release log

Read this first when resuming. Branch: `release/ios-1.0.0`.

## Current phase

Phase 1 (local iOS build on the simulator), started 9 Dec 2026.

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

## Submissions and review messages

None yet.
