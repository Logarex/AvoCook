# Wine cellar: data, reliability and pairing

The cellar (6.0) lives in Stores next to the fridge, cupboard and freezer, or in its own tab (Settings › Appearance › Tabs). It works offline and needs no account. This page explains where each piece of information comes from and how reliable it is.

## Principle: the person’s entries are the reference

Everything the person types, scans and confirms is stored in My kitchen (`wines` and `wineMoves` in the kitchen data), on the device. It is included in automatic and manual My kitchen backups and in the optional My kitchen sync through Nextcloud (`AvoCook/kitchen.json`).

Outside sources only **pre-fill** a form. Every field read from a photo, a barcode or an invoice is marked “to check” until the person saves it. Each window and value keeps its source (`user`, `catalog`, `barcode`, `label`, `invoice`, `file`, `assistant`), shown on screen.

### Cellar book and sync

Every change of bottle count is a line in the cellar book (`WineMove`: purchase, opened, gift, lost, import, count). After a sync merge, the count of each wine is rebuilt from the book, so two phones that each open a bottle add two lines and the count drops by two. Deleting a wine deletes its lines.

## Sources

| Need | Source | Network | Reliability |
| --- | --- | --- | --- |
| Appellation, region, colours, grapes | Built-in catalogue (`src/features/cellar/appellations.ts`): names and areas follow the official French (INAO) and European (eAmbrosia) registers; 188 appellations, France first, then the main wine countries | None | Very good for names and colours |
| Cellaring window | Same catalogue: four offsets after the vintage (open, peak from, peak until, drink by), indicative averages for a good vintage; a default per colour otherwise | None | Indicative, always correctable |
| Taste profile for pairing | Same catalogue: body, acidity, tannin, sweetness (1–3) per appellation, defaults per colour | None | Indicative |
| Label | On-device OCR (Apple Vision, ML Kit) through the existing scan module, then catalogue matching and vintage detection | None | Good, confirmed by the person |
| Barcode | Open Food Facts (only the barcode and language are sent). One barcode often covers several vintages, so the vintage is always asked | Open Food Facts | Partial coverage |
| Invoice | On-device OCR of a photo or text of a PDF. Each line with a wine name, quantity and prices becomes a suggestion; shipping, totals, taxes and discounts are ignored | None | Good, reviewed line by line |
| Spreadsheet | CSV with comma, semicolon or tab; columns recognised by name in six languages and in common cellar-app exports (CellarTracker-style `BeginConsume`, `EndConsume`, `Varietal`…) | None | Very good |
| Value | Price paid, or a value the person enters. No free and reliable price API exists: Vivino and Wine-Searcher have no open API and their terms forbid scraping | None | Shown as “estimated”, with its source |

## Stages

`wait` (before the window), `ready` (open but before its peak), `peak`, `drinkSoon` (after the peak or in the last year), `past` (after the window), `unknown` (no vintage and no window). The summary bar, “Open now”, reminders and pairing bonuses use these stages.

## Reminders

Local notifications only, merged with stock reminders in one plan (iOS keeps 64 pending local notifications):

- on the first day of each of the next three months, the bottles to drink this year (grouped, three names at most);
- on 10 January, the bottles reaching their peak that year (next three years).

Tapping a reminder opens Stores. Reminders can be turned off in the cellar.

## Pairing

`src/features/cellar/pairing.ts` reads the dish (title, category, keywords and ingredients) with word stems in the six app languages: fish, shellfish, poultry, pork, red meat, game, cheese, blue cheese, vegetables, mushrooms, eggs, pasta, dessert, and whether it is rich, spicy, acidic or smoky. Each wine gets a score from a colour table and sommelier rules:

- acidity balances richness; a soft wine with a rich dish loses points;
- tannin needs protein: firm reds with red meat and game, never with fish (a light red is fine);
- a touch of sweetness tames spice; tannin makes it worse;
- the wine must be at least as sweet as the dessert; sweet wines with blue cheese;
- stage: peak and “drink soon” bottles are preferred, bottles still too young are penalised.

Every suggestion shows its reasons. Nothing is sent anywhere.

## Sommelier (optional AI)

The sommelier uses the AI provider and key from Settings › Recipe assistant. It receives:

- always: up to 60 wines still in the cellar (name, producer, appellation, region, colour, grapes, count, stage, window), the dish when the question is about one, and the question;
- only if the person allows it: the planned meals of the next 7 days, notes and tastings, prices and values.

The exact text can be read before sending (“See what is sent”). The model must answer in JSON with references `w1`, `w2`…; any reference that is not a bottle of the cellar is dropped, and references in the text are replaced by the wine names. A plain-text answer is shown without recommendations. Offline pairings stay available without a key.

A free key guide is in Settings › Recipe assistant and in [AI_GUIDE.md](AI_GUIDE.md).

## QR stickers

Stickers encode `avocook://wine/<id>` (QR generated on the device with `toqr`). The sheet is A4, 3 × 8, one sticker per wine or per bottle. Scanning a sticker in “Barcode or sticker” opens the wine; the same link opens it from the camera app.

## Contributing to the catalogue

Add or correct an `entry(...)` in `appellations.ts`: name, region, country, colours with their four offsets (or `true` for the colour’s default), grapes per colour, profile overrides and aliases. Keep windows as averages for a good vintage, cite your source in the pull request, and add a test when matching changes (`src/__tests__/cellar.test.ts`).
