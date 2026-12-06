"""Draw an iPhone frame around an unmodified simulator screenshot."""
from PIL import Image, ImageDraw


def iphone_frame_size(size):
    width, height = size
    bezel = max(8, round(width * .012))
    buttons = max(3, round(width * .004))
    return width + 2 * bezel + 2 * buttons, height + 2 * bezel


def iphone_frame(screenshot):
    screen = screenshot.convert("RGBA").copy()
    width, height = screen.size
    bezel = max(8, round(width * .012))
    buttons = max(3, round(width * .004))
    radius = round(width * .128)
    body_width, body_height = width + 2 * bezel, height + 2 * bezel
    frame = Image.new("RGBA", iphone_frame_size(screen.size))
    draw = ImageDraw.Draw(frame)

    # Action and volume buttons on the left, side button on the right.
    for top, length in ((.135, .028), (.205, .05), (.275, .05)):
        draw.rounded_rectangle((0, round(body_height * top), buttons + 3,
                                round(body_height * (top + length))),
                               buttons // 2, fill=(68, 69, 73, 255))
    draw.rounded_rectangle((buttons + body_width - 3, round(body_height * .225),
                            frame.width - 1, round(body_height * .31)),
                           buttons // 2, fill=(68, 69, 73, 255))
    draw.rounded_rectangle((buttons, 0, buttons + body_width - 1, body_height - 1),
                           radius + bezel, fill=(74, 75, 79, 255),
                           outline=(113, 114, 118, 255), width=max(1, round(width * .0015)))
    inset = max(2, round(width * .003))
    draw.rounded_rectangle((buttons + inset, inset, buttons + body_width - inset - 1,
                            body_height - inset - 1),
                           radius + bezel - inset, fill=(12, 12, 14, 255))

    # Simulator captures omit the physical camera cutout. Keep it in the
    # hardware frame, within the empty centre of the iOS status bar.
    island_width, island_height = round(width * .285), round(width * .083)
    left, top = (width - island_width) // 2, round(width * .028)
    ImageDraw.Draw(screen).rounded_rectangle(
        (left, top, left + island_width, top + island_height),
        island_height // 2, fill=(0, 0, 0, 255))

    mask = Image.new("L", screen.size)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, width - 1, height - 1), radius, fill=255)
    screen.putalpha(mask)
    frame.alpha_composite(screen, (buttons + bezel, bezel))
    return frame


def documentation_capture(screenshot):
    """Use the same iPhone frame on the website and in every README."""
    frame = iphone_frame(screenshot)
    frame.thumbnail((424, 940), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (440, 956))
    canvas.alpha_composite(frame, ((440 - frame.width) // 2, (956 - frame.height) // 2))
    return canvas
