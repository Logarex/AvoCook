# Release checklist

## Prepare the version

Keep app.json, package.json, package-lock.json and store/release.json aligned. Check the iOS build number and Android version code. Update the in-app release notes in all six languages; permanent descriptions should describe the app without a release announcement.

## Automated checks

```sh
npm ci
npm ci --prefix notification-relay
npm run typecheck
npm run lint -- --max-warnings=0
npm test
npm test --prefix notification-relay
npm run store:check
node tools/scripts/build-site.mjs
npx expo export --platform ios --platform android --output-dir dist/app
```

## Device checks

Test local recipes offline, URL imports, Nextcloud Cookbook sync and images, all three shopping modes, Apple Reminders, shared-list push with a locked recipient, barcode entry, expiry reminders, voice permissions, timer restoration, PDF photos and backup restoration. Check small screens, tablets, large text and both themes.

With an AI key, check that Automatic (the default model choice) works for each provider you can test, and that a removed model chosen by hand is replaced by the recommended one.

Also check the free on-device import: a cookbook page photo (straight and askew, one and two pages, two columns), a dish photo without text (clear message), a text PDF, a scanned PDF and a password-protected PDF, and pasted text without an AI key; with Apple Intelligence on (iPhone 15 Pro or later) and off, and on an Android device with and without Gemini Nano. The draft must open in the editor and nothing is saved before Save.

Since 5.1, also check: putting checked groceries away and the stock review after cooking; My kitchen sync between two devices on the same Nextcloud account (including an edit made offline on each); an automatic backup version and its restoration; on iPhone, a cooking timer as a Live Activity on the Lock Screen and in the Dynamic Island (start, pause, reset, finish), the Today widget after planning a meal, the four Siri / Shortcuts actions from a cold start, and opening a recipe from Spotlight; community report while offline, blocking and unblocking an author, and Delete my community data.

Pantry inventory sync (Pantry 0.39 or later): on devices, check turning the sync on with existing products, two devices on two accounts of the same household, a product marked as used (it must stay in "Used up in Pantry"), restocking it, a read-only inventory, airplane mode and stopping the sync.

Since 6.0, also check: the four default tabs, palettes in both themes, choosing and hiding tabs (swipes follow the bar), Community from Recipes; the cellar with a label photo (straight and askew), a wine barcode, an invoice photo and PDF, a CSV from Excel and from another cellar app, QR stickers printed and scanned back; opening a bottle on two devices with My kitchen sync; the pairing under a planned meal; the sommelier with Gemini, Mistral and Groq free keys, with and without meals, notes and prices; cellar reminders.

Since 6.1, also create a recipe with a fractional quantity, repeated ingredient groups and both kinds of step links. Reorder steps, remove a linked item, reopen the recipe offline, change the portions and verify the tags in cooking mode and the PDF. Restore a JSON export and verify that a legacy recipe still opens and saves. With Nextcloud Cookbook, check that the ingredient lines still include the quantities.

## iCloud on iOS

- Check that the App ID is associated with `iCloud.org.epimac.avocook` and that the distribution build is signed for the CloudKit Production environment.
- In the Development environment, sync a library with a recipe photo to create the `AvoCookCloudFile` record type and its `payload` Asset field. In [CloudKit Console](https://icloud.developer.apple.com/), deploy this schema to Production.
- With a distribution build on two devices signed in to the same test Apple Account, check the first sync, a recipe photo, edits made offline on both devices, a deletion, a meal plan, groceries and a reminder preference. Also check that iCloud pauses upon switching to Nextcloud Cookbook and stops on a change of Apple Account.

## Native targets and App Store Connect

5.1 adds the `AvoCookWidgets` WidgetKit extension (`targets/widgets`, bundle `org.epimac.avocook.widgets`, same App Group as the app) through `@bacons/apple-targets`, and App Intents compiled into the app by `tools/plugins/withAppIntents.js`. Run `npx expo prebuild --clean` after native changes. EAS must create a provisioning profile for the new extension the first time; let EAS manage credentials or create the identifier with the App Group in the Apple Developer portal.

The iOS privacy manifest (`ios.privacyManifests` in app.json) now declares the community data: anonymous user ID, recipes and ratings (other user content), recipe photos and product interaction (reports and votes), all for app functionality, not linked to identity and not used for tracking. Keep the App Store Connect privacy answers consistent with it. Server-side moderation is described in [Community moderation](COMMUNITY_MODERATION.md).

## Build and submit

Rebuild native apps after native dependency or permission changes. Store texts are prepared separately from binaries. Follow the store guide for metadata upload; review the destination and version before sending.

```sh
npm run store:prepare
npx eas build --platform all --profile production
```

[Store / Fastlane](../store/README.md) · [Privacy](../PRIVACY.md) · [Notifications](../docs/NOTIFICATIONS.md)
