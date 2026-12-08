"""
Generate seluruh ikon Android (adaptive foreground, legacy square/round, splash)
serta ikon Web/PWA dari content/logo_app.png.
"""

from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
SRC_LOGO = ROOT / "content" / "logo_app.png"
RES_DIR = ROOT / "android" / "app" / "src" / "main" / "res"
PUBLIC_DIR = ROOT / "public"

KERTAS_BG = (247, 243, 235, 255)  # #F7F3EB
TRANSPARENT_BG = (0, 0, 0, 0)


def fit_emblem(emblem: Image.Image, target_width: int) -> Image.Image:
    w, h = emblem.size
    target_height = max(1, round(h * (target_width / w)))
    return emblem.resize((target_width, target_height), Image.Resampling.LANCZOS)


def render_centered(
    emblem: Image.Image,
    canvas_size: tuple[int, int],
    emblem_width: int,
    bg_color: tuple[int, int, int, int],
) -> Image.Image:
    cw, ch = canvas_size
    canvas = Image.new("RGBA", (cw, ch), bg_color)
    resized = fit_emblem(emblem, emblem_width)
    rw, rh = resized.size
    x = (cw - rw) // 2
    y = (ch - rh) // 2
    canvas.alpha_composite(resized, (x, y))
    return canvas


def render_round_icon(emblem: Image.Image, size: int) -> Image.Image:
    base = render_centered(emblem, (size, size), round(size * 0.72), KERTAS_BG)
    scale = 4
    mask_hi = Image.new("L", (size * scale, size * scale), 0)
    draw = ImageDraw.Draw(mask_hi)
    draw.ellipse((0, 0, size * scale - 1, size * scale - 1), fill=255)
    mask = mask_hi.resize((size, size), Image.Resampling.LANCZOS)
    out = Image.new("RGBA", (size, size), TRANSPARENT_BG)
    out.paste(base, (0, 0), mask)
    return out


def main() -> None:
    if not SRC_LOGO.exists():
        raise FileNotFoundError(f"Logo tidak ditemukan: {SRC_LOGO}")

    raw = Image.open(SRC_LOGO).convert("RGBA")
    bbox = raw.getbbox()
    emblem = raw.crop(bbox) if bbox else raw

    generated: list[Path] = []

    # 1. Android Adaptive Foregrounds (108dp grid; aman di dalam zona 66dp)
    adaptive_sizes = {
        "mipmap-mdpi": 108,
        "mipmap-hdpi": 162,
        "mipmap-xhdpi": 216,
        "mipmap-xxhdpi": 324,
        "mipmap-xxxhdpi": 432,
    }
    for folder, size in adaptive_sizes.items():
        out = RES_DIR / folder / "ic_launcher_foreground.png"
        out.parent.mkdir(parents=True, exist_ok=True)
        render_centered(emblem, (size, size), round(size * 0.56), TRANSPARENT_BG).save(out, "PNG")
        generated.append(out)

    # 2. Android Legacy Launcher Icons (Square & Round)
    legacy_sizes = {
        "mipmap-mdpi": 48,
        "mipmap-hdpi": 72,
        "mipmap-xhdpi": 96,
        "mipmap-xxhdpi": 144,
        "mipmap-xxxhdpi": 192,
    }
    for folder, size in legacy_sizes.items():
        square_out = RES_DIR / folder / "ic_launcher.png"
        round_out = RES_DIR / folder / "ic_launcher_round.png"
        render_centered(emblem, (size, size), round(size * 0.76), KERTAS_BG).save(square_out, "PNG")
        render_round_icon(emblem, size).save(round_out, "PNG")
        generated.extend([square_out, round_out])

    # 3. Android Splash Screens
    splash_sizes = {
        "drawable": (480, 320),
        "drawable-land-mdpi": (480, 320),
        "drawable-land-hdpi": (800, 480),
        "drawable-land-xhdpi": (1280, 720),
        "drawable-land-xxhdpi": (1600, 960),
        "drawable-land-xxxhdpi": (1920, 1280),
        "drawable-port-mdpi": (320, 480),
        "drawable-port-hdpi": (480, 800),
        "drawable-port-xhdpi": (720, 1280),
        "drawable-port-xxhdpi": (960, 1600),
        "drawable-port-xxxhdpi": (1280, 1920),
    }
    for folder, (w, h) in splash_sizes.items():
        out = RES_DIR / folder / "splash.png"
        out.parent.mkdir(parents=True, exist_ok=True)
        emblem_w = round(min(w, h) * 0.42)
        render_centered(emblem, (w, h), emblem_w, KERTAS_BG).save(out, "PNG")
        generated.append(out)

    # 4. Web & PWA Icons
    PUBLIC_DIR.mkdir(parents=True, exist_ok=True)
    web_specs = [
        ("icon-512.png", 512, 0.76, KERTAS_BG),
        ("icon-192.png", 192, 0.76, KERTAS_BG),
        ("apple-touch-icon.png", 180, 0.76, KERTAS_BG),
        ("favicon.png", 64, 0.90, TRANSPARENT_BG),
    ]
    for name, size, ratio, bg in web_specs:
        out = PUBLIC_DIR / name
        render_centered(emblem, (size, size), round(size * ratio), bg).save(out, "PNG")
        generated.append(out)

    print(f"Sukses menghasilkan {len(generated)} berkas ikon & splash dari {SRC_LOGO.name}.")


if __name__ == "__main__":
    main()
