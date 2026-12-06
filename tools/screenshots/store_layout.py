"""Frame real screenshots with a background and a short feature caption."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from store_captions import CAPTIONS, SCREENS
from device_frames import iphone_frame

FONT = "/System/Library/Fonts/SFNS.ttf"
ROOT = Path(__file__).resolve().parents[2]


def font(size, weight="Bold"):
    value = ImageFont.truetype(FONT, max(12, round(size)))
    value.set_variation_by_name(weight)
    return value


def lines(draw, text, face, width):
    result, current = [], ""
    for word in text.split():
        candidate = f"{current} {word}".strip()
        if current and draw.textlength(candidate, font=face) > width:
            result.append(current)
            current = word
        else:
            current = candidate
    return result + [current]


def fit(draw, text, width, size, maximum=2, weight="Bold"):
    while size >= 16:
        face = font(size, weight)
        wrapped = lines(draw, text, face, width)
        if len(wrapped) <= maximum and all(draw.textlength(line, font=face) <= width for line in wrapped):
            return face, wrapped
        size -= 2
    raise ValueError(f"Caption too long: {text}")


def gradient(size, cellar=False):
    w, h = size
    start, end = ((249, 246, 241), (237, 222, 225)) if cellar else ((249, 248, 243), (219, 236, 226))
    ramp = Image.new("RGB", (1, h))
    ramp.putdata([tuple(round(a + (b - a) * y / (h - 1)) for a, b in zip(start, end)) for y in range(h)])
    return ramp.resize(size).convert("RGBA")


def rounded(image, radius):
    mask = Image.new("L", image.size)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, image.width, image.height), radius, fill=255)
    result = Image.new("RGBA", image.size)
    result.paste(image, (0, 0), mask)
    return result


def poster(source, lang, screen, device=None):
    shot = Image.open(source).convert("RGB")
    w, h = shot.size
    if device is None:
        device = "iphone" if shot.size == (1320, 2868) else "other"
    cellar = screen in ("cellar", "wine")
    accent = (108, 57, 70) if cellar else (38, 89, 68)
    canvas = gradient(shot.size, cellar)
    draw = ImageDraw.Draw(canvas)
    margin = round(w * .075)
    scale = w / 1320
    brand = Image.open(ROOT / "assets/logo-transparent.png").convert("RGBA")
    brand.thumbnail((round(52 * scale), round(52 * scale)), Image.Resampling.LANCZOS)
    canvas.alpha_composite(brand, (margin, round(h * .035)))
    draw.text((margin + round(68 * scale), round(h * .035)), "AvoCook", font=font(40 * scale, "Semibold"), fill=accent)
    title, subtitle = CAPTIONS[lang][SCREENS.index(screen)]
    title_font, title_lines = fit(draw, title, w - 2 * margin, min(w * .082, h * .045))
    y = round(h * .09)
    for line in title_lines:
        draw.text((margin, y), line, font=title_font, fill=(29, 35, 33), stroke_width=0)
        y += round(title_font.size * 1.13)
    y += round(h * .015)
    sub_font, sub_lines = fit(draw, subtitle, w - 2 * margin, min(w * .036, h * .022), weight="Regular")
    for line in sub_lines:
        draw.text((margin, y), line, font=sub_font, fill=(77, 89, 82))
        y += round(sub_font.size * 1.3)
    top = max(round(h * .225), y + round(h * .024))
    max_w, max_h = w - 2 * margin, h - top - round(h * .035)
    if device == "iphone":
        frame = iphone_frame(shot)
        frame.thumbnail((max_w, max_h), Image.Resampling.LANCZOS)
        outer_radius = round(frame.width * .14)
    else:
        ratio = min(max_w / w, max_h / h)
        sw, sh = round(w * ratio), round(h * ratio)
        border = max(5, round(w * .007))
        image = shot.resize((sw, sh), Image.Resampling.LANCZOS).convert("RGBA")
        radius = round(min(sw, sh) * (.035 if w / h < .6 else .025))
        outer_radius = radius + border
        frame = rounded(Image.new("RGBA", (sw + 2 * border, sh + 2 * border), (36, 40, 37, 255)), outer_radius)
        frame.alpha_composite(rounded(image, radius), (border, border))
    x = (w - frame.width) // 2
    shadow = Image.new("RGBA", canvas.size)
    ImageDraw.Draw(shadow).rounded_rectangle((x, top + 18 * scale, x + frame.width, top + frame.height + 18 * scale), outer_radius, fill=(23, 45, 32, 60))
    canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(round(20 * scale))))
    canvas.alpha_composite(frame, (x, top))
    return canvas.convert("RGB")


def play_feature(source, lang):
    canvas = gradient((1024, 500))
    draw = ImageDraw.Draw(canvas)
    title, subtitle = CAPTIONS[lang][0]
    draw.text((55, 42), "AvoCook", font=font(31, "Semibold"), fill=(38, 89, 68))
    face, text = fit(draw, title, 550, 57)
    y = 110
    for line in text:
        draw.text((55, y), line, font=face, fill=(29, 35, 33))
        y += round(face.size * 1.15)
    face, text = fit(draw, subtitle, 530, 25, maximum=3, weight="Regular")
    for line in text:
        draw.text((55, y + 22), line, font=face, fill=(77, 89, 82))
        y += 34
    shot = Image.open(source).convert("RGBA")
    shot.thumbnail((340, 450), Image.Resampling.LANCZOS)
    canvas.alpha_composite(rounded(shot, 5), (710, 32))
    return canvas.convert("RGB")
