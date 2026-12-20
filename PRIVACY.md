# Privacy and data

Updated: 6 December 2026. AvoCook has no advertising or analytics tools. Some features use network services as described below.

## My kitchen, voice and local reminders

Meal plans, stock, dates, personal ratings, notes, dietary labels, menus and cooking history are stored locally, separately for each recipe account. These private notes are excluded from community publishing and PDF cookbooks. The complete My kitchen backup includes this information and recipes; the usual recipe backup does not include My kitchen data.

Optional cooking commands request microphone and speech permissions. Recognition runs only on a supported on-device recognizer; there is no network fallback. Audio and transcripts are not saved by AvoCook. Listening stops when the cooking screen closes or the app enters the background.

Automatic backups keep up to seven daily copies of your recipes and My kitchen data in the app's own storage on the device; they are not uploaded. They follow your device backup settings. Photos stored only on the device are embedded; online images stay as links. You can turn automatic backups off in My kitchen > Backup.

With a Nextcloud account, optional My kitchen sync stores meals, stock, journal notes, menus and food preferences in `AvoCook/kitchen.json` in your Nextcloud files, exchanged directly with your server like recipes. Running timers, reminder settings and shopping-group identifiers stay on each device. Turning sync off stops future exchanges; the file on your server remains until you delete it.

On iPhone, the Today widget reads a small summary (today's meals, a few foods to use soon and the number of items left to buy) from the app's shared App Group storage on the device. Saved recipe titles, descriptions and keywords are indexed by Spotlight on the device so you can search them; the index is removed when you sign out. Cooking timers can appear as Live Activities on the Lock Screen and in the Dynamic Island; they are started locally and no push service is used.

Optional stock reminders are scheduled on the device. Product names may appear on the lock screen according to system settings. Generated ingredients use your selected shopping mode, including any sharing or Apple Reminders sync you enabled.

## Recipes, Nextcloud and backups

Local recipes and photos are stored on your device. They are sent elsewhere when you choose to sync, share, export or publish them. With Nextcloud Cookbook or Pantry, data is exchanged directly with your selected server. Pantry caches and migration progress are stored separately for each Nextcloud account; signing out does not automatically copy Pantry items into the local shopping list. With Pantry inventory sync on, your inventory (names, quantities, dates, barcodes and places) is exchanged with the Pantry inventories you chose and visible to that household; nutrition details from Open Food Facts stay on the device.

Nextcloud credentials and AI API keys are kept in the operating system's secure storage through Expo SecureStore. Recipes, photos and ordinary preferences use SQLite, files or app storage. Your recipe refresh interval is stored locally with your other preferences and is not transmitted. iOS can retain secure storage after reinstalling; device backups may also restore data. Export a recipe backup before uninstalling.

HTTPS is the default. An explicitly configured HTTP server sends credentials, recipes and images without transport encryption. The app warns about HTTP when connecting. Recipe exports may contain photos and personal information: choose where you share them.

## Firebase community and shared shopping lists

AvoCook starts an anonymous Firebase authentication session at launch, including in local mode. Firebase receives the anonymous identifier and the network information needed to handle the connection. No email address or password is required for this session.

Community recipes, author names, profiles, ratings, reports and shared shopping lists use Firebase. Published recipes are visible to other users. People with a shopping list's sharing code can join that list. Avoid including private information in published content. Firebase's server access rules and retention settings are managed separately from this app; signing out does not delete remote content.

In Settings > Account, Delete my community data removes your published recipes, their uploaded photos, your reserved pseudonym and the anonymous Firebase account itself. Ratings and reports you made remain as anonymous moderation and rating records that are no longer linked to an identity. A new, unrelated anonymous identity is created if you use the community again. Authors you block are stored only on your device and their recipes are hidden from your community view.

## Recipe import, AI and translation

Scanning a recipe photo or PDF happens on the device: the text is read by the operating system (Apple Vision on iOS, ML Kit on Android) and, when the device offers it, arranged by its built-in AI (Apple Intelligence or Gemini Nano). Nothing is sent, no account or API key is needed, and the photos are not kept. The draft is saved only when you choose Save.

URL import downloads the selected page directly from its website. That site receives normal network request information.

Optional AI scanning and generation send the selected photo or entered text to the API provider configured in Settings, using your API key. Camera and photo access also let you add recipe images locally. Images in recipes you sync, share or publish may leave the device.

Automatic community translation sends recipe text to Google Translate, with MyMemory as a fallback. It does not use your configured AI API key. Previously loaded community recipes and successful translations are cached on the device for offline reading. These providers process requests under their own terms and privacy policies.

The optional fridge assistant sends a photo only when you choose Analyze, then sends the confirmed ingredient text and visible constraints only when you choose Generate. The photo is not attached to the recipe or saved in My kitchen data. Saving the editable recipe draft is a separate action and follows your normal storage and sync settings. Your configured provider may charge for these requests.

## Wine cellar and sommelier

Your wines, cellar book, tastings, prices and cellaring windows are stored in My kitchen on the device, included in My kitchen backups and in the optional My kitchen sync with your Nextcloud. Label and invoice photos are read on the device and are not kept. Barcode lookup sends only the barcode to Open Food Facts. Cellar reminders are local notifications.

The optional sommelier sends a short summary of the wines still in your cellar, the dish you ask about and your question to the AI provider configured in Settings, with your key. Planned meals, notes and prices are sent only if you allow them, and you can read the exact text before sending. On free plans, providers may use requests to improve their models.

## iCloud

If you turn on iCloud sync on iOS, AvoCook sends your personal recipes and photos, categories and favourites, meal plans, stock, notes, cellar, personal shopping list and reminder preferences to the private CloudKit database of your Apple Account. Apple hosts this data. Device permissions, push tokens and running timers stay on the device. Turning sync off stops exchanges from that device. The copy in iCloud remains available to other devices using the same account.

## Apple Reminders, updates and diagnostics

If enabled, shopping sync reads and writes Apple Reminders. Apple may sync those items through your account, including shared iCloud lists, according to your settings.

Sideloaded Android installations check GitHub for releases. Store installations use their app store for updates. Opening a source, support or provider link contacts that destination.

Diagnostic logs keep up to 500 entries in memory for the current session. Known secrets are masked. Enhanced privacy also hides URLs and addresses, but free text may still contain personal details. Review the report before sharing. Nothing is sent automatically.

## Barcode lookup

Optional barcode lookup sends only the scanned or entered barcode and app language to Open Food Facts, which also receives normal network information such as your IP address. Camera frames stay on the device. Your inventory, storage locations and expiry dates are not sent. Product names and scores from Open Food Facts are stored locally with source attribution under ODbL; missing scores are left blank.

## Shopping-list push notifications

When notifications are enabled for a Firebase shared shopping list, AvoCook registers a device push token with a Cloudflare Workers relay. Shopping lists remain in Firebase. The relay checks the caller's Firebase identity and list access, reads list changes, and stores technical item identifiers, list versions, notification language, installation identifiers and push tokens in Cloudflare D1. It does not retain product names. A server task checks for missed changes once per minute using a read-only Google service account. No Nextcloud credentials are sent to this relay.

The relay sends generic list-change notifications through Expo Push Service and Apple Push Notification service or Firebase Cloud Messaging, including when the app is closed. Product names are not included in push messages. Turning off shopping notifications or leaving the shared list removes the registration when the device next connects. Registrations expire after 90 days without refresh; delivery records are removed after two days. Local stock reminders and cooking timers are scheduled on the device.

## Contact

For questions, use [the GitHub repository](https://github.com/Logarex/AvoCook) or the contact button in the app.

## Website visits and feedback

The website uses GoatCounter at stats.nephoos.com to measure visits. GoatCounter documents the information it collects in its [privacy policy](https://www.goatcounter.com/help/privacy). This website counter is separate from the app; the app has no usage analytics.

Give feedback in Settings opens an email or a GitHub issue with your message and app and OS versions. You can review it before sending. GitHub issues are public. Diagnostics are not attached automatically.
