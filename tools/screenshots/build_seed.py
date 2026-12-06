"""Writes seed-<lang>.json (demo kitchen backup) for the screenshot build."""
import base64
import json
import sys
from pathlib import Path

from content import RECIPES, T

HERE = Path(__file__).parent
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / ".out"
OUT.mkdir(parents=True, exist_ok=True)


def duration(minutes):
    return f"PT{minutes // 60}H{minutes % 60}M0S"


for lang, text in T.items():
    entries, assets, keys = [], {}, {}
    for index, (key, photo, prep, cook, servings) in enumerate(RECIPES):
        name, category, description, ingredients, steps = text["recipes"][key]
        keys[key] = name
        asset = f"asset-{key}"
        assets[asset] = {
            "id": asset,
            "data": base64.b64encode((HERE / "photos" / photo).read_bytes()).decode(),
            "extension": "jpg",
            "mimeType": "image/jpeg",
        }
        entries.append({
            "imageAssetId": asset,
            "recipe": {
                "id": f"demo-{key}",
                "name": name,
                "description": description,
                "sourceName": "",
                "url": "",
                "image": "",
                "imageUrl": "",
                "imagePlaceholderUrl": "",
                "keywords": "",
                "dateCreated": f"2026-10-{20 - index:02d}T18:00:00.000Z",
                "dateModified": f"2026-10-{20 - index:02d}T18:00:00.000Z",
                "prepTime": duration(prep),
                "cookTime": duration(cook) if cook else None,
                "totalTime": duration(prep + cook),
                "recipeYield": servings,
                "recipeCategory": text["categories"][category],
                "tool": [],
                "recipeIngredient": ingredients,
                "recipeInstructions": steps,
                "nutrition": None,
            },
        })
    rid = lambda key: f"demo-{key}"
    simple_title, simple_ingredients = text["simple"]
    meals = [
        {"id": "m1", "day": 0, "slot": "lunch", "recipeId": rid("salmon"), "servings": 2},
        {"id": "m2", "day": 0, "slot": "dinner", "recipeId": rid("pumpkin_soup"), "servings": 4},
        {"id": "m3", "day": 1, "slot": "lunch", "kind": "leftovers", "recipeId": "", "linkedRecipeId": rid("pumpkin_soup"), "title": text["leftovers"], "servings": 2},
        {"id": "m4", "day": 1, "slot": "dinner", "recipeId": rid("shakshuka"), "servings": 2},
        {"id": "m5", "day": 2, "slot": "lunch", "kind": "simple", "recipeId": "", "title": simple_title, "ingredients": simple_ingredients, "servings": 2},
        {"id": "m6", "day": 2, "slot": "dinner", "recipeId": rid("risotto"), "servings": 4},
        {"id": "m7", "day": 3, "slot": "dinner", "recipeId": rid("ratatouille"), "servings": 4},
        {"id": "m8", "day": 4, "slot": "dinner", "recipeId": rid("pasta"), "servings": 2},
        {"id": "m9", "day": 5, "slot": "lunch", "recipeId": rid("pancakes"), "servings": 4},
        {"id": "m10", "day": -1, "slot": "dinner", "recipeId": rid("pasta"), "servings": 2},
    ]
    stock = [
        {"id": f"s{i}", "name": n, "quantity": q, "location": loc, **({"expiresIn": e} if e is not None else {})}
        for i, (n, q, loc, e) in enumerate(text["stock"])
    ]
    journals = {
        rid("pumpkin_soup"): {"rating": 5, "notes": "", "changes": "", "difficulty": "easy", "cost": "", "cooked": ["2026-10-12", "2026-11-02"], "diets": ["vegetarian"]},
        rid("ratatouille"): {"rating": 5, "notes": "", "changes": "", "difficulty": "easy", "cost": "", "cooked": ["2026-09-20"], "diets": ["vegan", "glutenFree"]},
        rid("chocolate_cake"): {"rating": 4, "notes": "", "changes": "", "difficulty": "medium", "cost": "", "cooked": ["2026-10-30"], "diets": ["vegetarian"]},
    }
    kitchen = {
        "version": 1,
        "country": {"fr": "FR", "de": "DE", "es": "ES", "it": "IT", "da": "DK", "en": "GB"}[lang],
        "meals": meals,
        "stock": stock,
        "journals": journals,
        "menus": [{"id": "menu1", "title": text["menu"], "recipeIds": [rid("pumpkin_soup"), rid("risotto"), rid("tiramisu")]}],
    }
    # Fictional cellar for screenshots; it contains no account or personal data.
    notes = {
        "fr": "Frais, avec des notes d'agrumes. À servir avec du poisson.",
        "en": "Fresh, with citrus notes. Serve with fish.",
        "de": "Frisch, mit Zitrusnoten. Passt zu Fisch.",
        "es": "Fresco, con notas cítricas. Para acompañar pescado.",
        "it": "Fresco, con note agrumate. Da abbinare al pesce.",
        "da": "Frisk med citrusnoter. Server til fisk.",
    }
    wine_rows = [
        ("chablis", "Chablis", "white", 2022, 6, 22, (2023, 2025, 2028, 2031), "Bourgogne", ["Chardonnay"]),
        ("saint-emilion", "Saint-Émilion", "red", 2019, 4, 29, (2022, 2025, 2030, 2034), "Bordeaux", ["Merlot", "Cabernet franc"]),
        ("gigondas", "Gigondas", "red", 2020, 3, 24, (2023, 2026, 2031, 2035), "Vallée du Rhône", ["Grenache", "Syrah"]),
        ("sancerre", "Sancerre", "white", 2023, 3, 21, (2024, 2025, 2027, 2029), "Loire", ["Sauvignon blanc"]),
        ("champagne", "Champagne brut", "sparkling", None, 2, 35, None, "Champagne", ["Chardonnay", "Pinot noir"]),
        ("cotes-de-provence", "Côtes de Provence", "rose", 2024, 2, 14, (2024, 2025, 2026, 2027), "Provence", ["Grenache", "Cinsault"]),
    ]
    kitchen["wines"] = []
    kitchen["wineMoves"] = []
    for i, (key, name, color, vintage, qty, price, window, region, grapes) in enumerate(wine_rows):
        wid = f"demo-{key}"
        wine = {"id": wid, "name": name, "appellation": name, "region": region, "country": "FR", "color": color,
                "quantity": qty, "size": 75, "purchasePrice": price, "location": f"A{i + 1}", "grapes": grapes, "addedAt": "2026-11-15"}
        if vintage: wine["vintage"] = vintage
        if window: wine["window"] = dict(zip(["from", "peakFrom", "peakUntil", "until"], window), source="user")
        if key == "chablis":
            wine["notes"] = notes[lang]
            wine["tastings"] = [{"id": "demo-tasting", "date": "2026-11-20", "rating": 4, "notes": notes[lang]}]
        kitchen["wines"].append(wine)
        kitchen["wineMoves"].append({"id": f"demo-move-{key}", "wineId": wid, "date": "2026-11-15", "delta": qty, "reason": "purchase", "price": price})
    kitchen["cellarRemindersEnabled"] = False
    shopping = [{"label": label, "checked": checked} for label, checked in text["shopping"]]
    backup = {
        "app": "AvoCook",
        "schemaVersion": 1,
        "createdAt": "2026-11-01T12:00:00.000Z",
        "source": "local",
        "recipes": entries,
        "customCategories": list(text["categories"].values()),
        "favoriteCategories": list(text["categories"].values()),
        "assets": assets,
        "kitchen": kitchen,
    }
    seed = {"backup": backup, "keys": keys, "kitchen": kitchen, "shopping": shopping}
    (OUT / f"seed-{lang}.json").write_text(json.dumps(seed, ensure_ascii=False))
    print(f"seed-{lang}.json")
