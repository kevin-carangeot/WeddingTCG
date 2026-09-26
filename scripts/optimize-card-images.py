"""Generate lightweight card portraits. Run with Python 3 and Pillow installed."""

import json
from pathlib import Path

from PIL import Image, ImageOps

root = Path(__file__).resolve().parent.parent
images = root / "public/images"
output = images / "optimized"
output.mkdir(exist_ok=True)
manifest = {}
portraits = json.loads((root / "prisma/data/cards.json").read_text())
urls = sorted({card["imageUrl"] for card in portraits})
original_bytes = optimized_bytes = 0
for url in urls:
    source = root / "public" / url.lstrip("/")
    if source.suffix.lower() not in {".jpg", ".jpeg", ".png"}:
        continue
    target = output / f"{source.name}.webp"
    with Image.open(source) as image:
        image = ImageOps.exif_transpose(image)
        image.thumbnail((960, 1600), Image.Resampling.LANCZOS)
        image.save(target, "WEBP", quality=82, method=6)
    manifest[url] = f"/images/optimized/{target.name}"
    original_bytes += source.stat().st_size
    optimized_bytes += target.stat().st_size

(root / "app/assets/card-images.json").write_text(
    json.dumps(manifest, indent=2, ensure_ascii=False) + "\n"
)
print(
    f"{len(manifest)} portraits: {original_bytes / 1024**2:.1f} MiB -> "
    f"{optimized_bytes / 1024**2:.1f} MiB "
    f"({100 * (1 - optimized_bytes / original_bytes):.1f}% smaller)"
)
