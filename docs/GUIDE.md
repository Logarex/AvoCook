# Kitchen guide

The four tabs are Recipes, Meals, Stores and Shopping. Community is at the top of Recipes and the cellar is in Stores; both can get a tab of their own in Settings › Appearance, where you also choose the app’s colour. Wide screens can use side navigation and split layouts; text size is taken into account. Supported iPhones use native Liquid Glass controls.

## Organize a recipe

In the recipe editor, fill in the quantity separately (for example, `250 g`). Enter the same group name for ingredients that go together, such as Dough or Sauce. Add your tools and use **Link ingredients and tools** under each step. The tags appear on the recipe and in cooking mode. You can also add an ingredient or a tool from the step itself. **Add and link** saves it to the recipe and attaches it to the current step.

With Nextcloud Cookbook, ingredient quantities are included in the synced ingredient text. The separate fields, groups and links are stored on your device and included in AvoCook JSON exports and backups.

## Markdown

In recipe text, use `**bold**`, `*italic*` and links such as `[https://example.com](https://example.com)`. Markdown is optional: plain text works too.

## Keep track of your food

Open Stores and add food to the fridge, pantry or freezer. Enter the name and quantity, then the date printed on the pack. You can scan a barcode to fill available product information. Enable expiry reminders if you want them; marking food as used can be undone. To share the inventory with your household, open the inventory options at the top of the list and choose Nextcloud Pantry: each place is matched to a Pantry inventory and changes go both ways. Used-up products stay in Pantry at zero, listed under “Used up in Pantry”, so you can add them to the shopping list.

## Plan today and the week

Open Meals to see Today or choose a week. Add a recipe, a simple meal, leftovers or eating out. Set the day, lunch or dinner and the portions. Tap a meal to edit it, or hold and drag it to another visible day. Mark meals as eaten to keep them in the history.

From the plan, review the proposed ingredients and choose what to buy. Check quantities against your actual stock. Leftovers and eating out do not add groceries. In local mode, updating the week’s groceries keeps manual items and other weeks.

## Cook step by step

Open a recipe and start cooking mode. Follow one step at a time, show the ingredients when needed and set a timer. Timers continue when you leave the screen. Activate voice commands only if you want them; they need permission and a compatible local speech engine.

## Find ideas for everyday meals

In meal ideas, search using ingredients you have. For seasonal produce, choose an area and month, then select foods to find recipes or add them to shopping. Conversions and baking substitutions are available in the tools.

## An optional fridge assistant

The optional fridge assistant uses your configured provider and API key. Enter ingredients or analyze a photo, correct the recognized list, then request a draft. Open it in the recipe editor to check and save it. Nothing is added to your stock or shopping automatically.

## Your own illustrated cookbook

Open the cookbook tool, enter a title and choose up to 50 recipes. Confirm the selection and export the PDF. Available local and Nextcloud photos are included; private notes are not. You can share the file or print it.

## Shopping, alone or together

In Shopping, open the mode selector. Keep a local list, create or join an AvoCook shared list, or choose a Nextcloud Pantry household list. Items carry over when changing modes. For AvoCook sharing, enable notifications to hear about other participants’ additions and removals. Apple Reminders is optional on iOS.

## Your wine cellar

Open Stores and choose Cellar. Add a wine by scanning its label, its barcode or an AvoCook QR sticker, from an invoice photo or PDF, from a spreadsheet saved as CSV, or by typing it in. Labels and invoices are read on your phone; check the fields marked “to check” before saving. AvoCook recognises the appellation, fills in the region, grapes and cellaring window from its built-in catalogue, and sorts your bottles by stage: keep, ready, at its peak, drink soon. Every figure can be corrected. Open a bottle, add a tasting note, print QR stickers or export the cellar as a spreadsheet. Reminders tell you which bottles to drink this year and when wines reach their peak.

## Food and wine pairing

Under each planned meal, AvoCook suggests a bottle from your cellar with the reason why. Tap it to see the other options. These pairings are worked out on your phone, without AI. With an AI key, you can also ask the sommelier your own questions; you choose what it can read and can see the exact text before sending. To get a free key, follow [Add a free AI](AI_GUIDE.md).

## Your data and connections

Recipes work locally without creating an account. Connect Nextcloud Cookbook if you want to sync recipes with your own server. By default the recipe list refreshes from Nextcloud every minute while the app is open; in Settings → Advanced → Storage and maintenance you can lengthen that interval or turn automatic refresh off and use the refresh button or pull-to-refresh instead. Meal plans, stock and private notes are kept separately for each account. They stay on the device unless you turn on My kitchen sync with your Nextcloud server or inventory sync with Pantry. Export recipes alone or make a complete kitchen backup with available photos and private data.

From the backup screen, export recipes and My kitchen. Save the JSON file to iCloud Drive or share it to Google Drive if available. Each export is a copy you can restore later, even when Nextcloud sync is active.

To bring your Nextcloud recipes and photos with you, choose **Settings → Account → Switch to Local Mode → Copy and switch to local**. Keep the connection until the download finishes. Existing local recipes are kept. You can then turn on iCloud on iOS or export a JSON backup to Google Drive on Android.

On iPhone and iPad, turn on **Settings → Account → Sync with iCloud** on each device using the same Apple Account. AvoCook syncs your personal recipes and photos, categories and favourites, meal plans, stock, notes, cellar, personal groceries and reminder preferences while the app is open. It picks up changes when you return to the app. iCloud pauses when you switch to a Nextcloud Cookbook library. Shared Firebase and Pantry lists continue to sync through their own services.

Community and shared lists use Firebase, including an anonymous session at startup. Web imports, product lookup and the optional assistant contact their respective services. Voice recognition uses a compatible on-device engine, without a cloud fallback.

[README](../README.md)
