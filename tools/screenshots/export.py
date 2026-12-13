"""Export the current simulator captures for stores, README files and the website.

Usage: python3 tools/screenshots/export.py <raw-dir>
All six languages and all ten screens must be captured before replacing files.
"""
import shutil
import sys
import tempfile
from pathlib import Path
from PIL import Image
from store_captions import SCREENS, PLAY_SCREENS
from store_layout import poster, play_feature
from device_frames import documentation_capture

ROOT = Path(__file__).resolve().parents[2]
RAW = Path(sys.argv[1])
LANGS = {"fr": ("fr-FR", "fr-FR"), "en": ("en-US", "en-US"), "de": ("de-DE", "de-DE"),
         "es": ("es-ES", "es-ES"), "it": ("it-IT", "it"), "da": ("da-DK", "da")}
IOS = {"iphone": ("iphone", (1320, 2868)), "ipad": ("ipad", (2064, 2752)),
       "duo-outer": ("duo-out", (1398, 2034)), "duo-inner": ("duo-int", (2007, 2853))}
SIZES = {key: value[1] for key, value in IOS.items()} | {"android": (1080, 1920)}
DEVICES = [device for device in SIZES if (RAW / device).is_dir()]
for required in ("iphone", "ipad", "android"):
    if required not in DEVICES:
        raise SystemExit(f"Missing required capture set: {required}")

# Validate the complete source set before touching any existing image.
for device in DEVICES:
    for lang in LANGS:
        for screen in SCREENS:
            path = RAW / device / lang / f"{screen}.png"
            if not path.is_file():
                raise SystemExit(f"Missing screenshot: {path}")
            with Image.open(path) as image:
                if image.size != SIZES[device]:
                    raise SystemExit(f"{path}: {image.size}, expected {SIZES[device]}")
                image.verify()

stage = Path(tempfile.mkdtemp(prefix="avocook-screenshots-", dir=ROOT / "store"))
store = stage / "screenshots"
docs = stage / "docs"
count = 0
try:
    for lang, (ios_locale, play_locale) in LANGS.items():
        for device in DEVICES:
            screens = PLAY_SCREENS if device == "android" else SCREENS
            destination = store / "android" / play_locale / "phoneScreenshots" if device == "android" else store / "ios" / ios_locale / IOS[device][0]
            destination.mkdir(parents=True, exist_ok=True)
            for index, screen in enumerate(screens, 1):
                source = RAW / device / lang / f"{screen}.png"
                poster(source, lang, screen, device=device).save(destination / f"{index:02d}_{screen}.png", optimize=True)
                count += 1
            raw_target = store / "raw" / device / lang
            raw_target.mkdir(parents=True, exist_ok=True)
            for screen in SCREENS:
                shutil.copy2(RAW / device / lang / f"{screen}.png", raw_target / f"{screen}.png")
        feature = store / "android" / play_locale / "featureGraphic.png"
        play_feature(RAW / "android" / lang / "recipe_list.png", lang).save(feature, optimize=True)
        target = docs / lang
        target.mkdir(parents=True, exist_ok=True)
        for screen in SCREENS:
            with Image.open(RAW / "iphone" / lang / f"{screen}.png") as image:
                documentation_capture(image).save(target / f"{screen}.png", optimize=True)
                count += 1

    # Keep one local rollback copy outside the repository until the work is reviewed.
    backup = Path(tempfile.mkdtemp(prefix="avocook-previous-images-"))
    replacements = [(ROOT / "store/screenshots", store, "stores"), (ROOT / "assets/screenshots", docs, "docs")]
    for _, _, name in replacements:
        previous = backup / name
        if previous.exists():
            raise SystemExit(f"Refusing to overwrite the previous-image backup: {previous}")
    for current, replacement, name in replacements:
        previous = backup / name
        if current.exists():
            shutil.move(str(current), str(previous))
        shutil.move(str(replacement), str(current))
finally:
    shutil.rmtree(stage)
print(f"{count} screenshots and {len(LANGS)} Google Play feature graphics exported")
print(f"Previous images preserved in {backup}")
