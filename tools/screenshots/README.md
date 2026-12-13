# Store screenshots

Builds a demo kitchen (10 recipes with photos, planning, stock, shopping list and six fictional wines) in every app language, captures the same 10 screens on each device and exports them for the App Store, Google Play, the README and the website.

Screens: `recipe_list`, `recipe`, `today`, `planning`, `cooking`, `stock`, `shopping`, `cellar`, `wine`, `seasonal`.

| Target | Device | Size |
| --- | --- | --- |
| App Store iPhone 6.9" | iPhone 18 Pro Max (iOS 27.2) | 1320 × 2868 |
| App Store iPad 13" | iPad Pro 13-inch (M5) | 2064 × 2752 |
| App Store iPhone Duo | iPhone Duo, outer / inner display (portrait) | 1398 × 2034 / 2007 × 2853 |
| Google Play phone | AVD 1080 × 1920, 420 dpi, no cutout | 1080 × 1920 |

## 1. Demo data

```sh
python3 tools/screenshots/build_seed.py          # writes tools/screenshots/.out/seed-<lang>.json
python3 tools/screenshots/serve.py
```

Texts live in `content.py`; photos in `photos/` (Unsplash License, free to use without attribution).

## 2. Screenshot build

`EXPO_PUBLIC_SCREENSHOT_HOST` turns on `src/features/screenshots/ScreenshotHarness.tsx`. Without it the harness is not mounted. With it, the first launch switches to local mode and imports the demo kitchen; the capture script then opens each screen through `avocook://shot/...` links (Android) or `.out/nav.txt` (used by the capture script on both platforms). Never ship this build.

```sh
export EXPO_PUBLIC_SCREENSHOT_HOST=http://localhost:8765
# iOS simulator, signed to run locally (SecureStore needs keychain entitlements)
xcodebuild -workspace ios/AvoCook.xcworkspace -scheme AvoCook -configuration Release \
  -sdk iphonesimulator -destination 'generic/platform=iOS Simulator' -derivedDataPath /tmp/avocook-shots \
  CODE_SIGN_IDENTITY=- CODE_SIGN_STYLE=Manual DEVELOPMENT_TEAM= PROVISIONING_PROFILE_SPECIFIER=
# Android
(cd android && ./gradlew assembleRelease)
adb reverse tcp:8765 tcp:8765
```

The capture script sets 9:41, full Wi-Fi and a full battery that is not charging. Use dedicated disposable simulators: the script clears the installed app’s local data. Capture one device at a time; the helper acknowledges each screen before it is saved. Each navigation command has its own identifier and is retried if startup takes longer.

## 3. Capture and export

```sh
tools/screenshots/capture.sh <ios-udid|android> <lang> <raw-dir>/<device>/<lang> [screen…]
# iPhone Duo: DISPLAY_ID=1 for the outer display, DISPLAY_ID=3 for the inner one
python3 tools/screenshots/export.py <raw-dir>
```

Capture all ten screens in all six languages on iPhone, iPad and Android before exporting. Duo captures are optional; previous Duo assets are removed when they are not recaptured.

`export.py` adds a background and a short localized caption to store images. iPhone images and Apple banners share a frame with rounded display corners, side buttons and the Dynamic Island. App Store sets contain ten images; Google Play sets contain eight and a 1024 × 500 feature graphic. Raw captures remain in `store/screenshots/raw/`. The exporter checks every source before replacing assets and prints the location of a rollback copy in the system temporary directory.

`export.py` writes `store/screenshots/ios/<locale>/{iphone,ipad,duo-int,duo-out}/` and `store/screenshots/android/<locale>/phoneScreenshots/` (ignored by Git, upload them by hand or with Fastlane) and replaces `assets/screenshots/<lang>/` used by the README and the website. These images use the same iPhone frame without the store background or captions; transparent corners work on both light and dark pages.

## 4. App Store creative assets (iOS 27)

```sh
python3 tools/screenshots/creative.py <raw-dir>
```

Writes `store/screenshots/ios/<locale>/creative/` from the iPhone captures and `assets/icon.png`:

| File | Use in App Store Connect | Size | Art safe area |
| --- | --- | --- | --- |
| `header_3840x1646.png` | Product page header (PNG: App Store Connect rejects .jpg) | 3840 × 1646 (21:9) | 1646 × 661 at (1097, 493) |
| `search_3840x2560.jpg` | Search results | 3840 × 2560 (3:2) | 2168 × 1030 at (836, 765) |
| `universal_5244x2950.png` | Universal asset (replaces both) | 5244 × 2950 (16:9, PNG) | 1402 × 962 at (1921, 660) |

The icon, the text and the main screens stay inside the safe area; side phones may be cropped. Short phrases only: no prices, URLs or other platforms (App Review 2.3). The universal asset can be used for both placements instead of the header and search files.

Allow notifications once per simulator (open a recipe timer and accept the prompt), otherwise the recipe screen shows a "notifications disabled" hint.
