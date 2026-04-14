"""Crop every preprocessed image into tiles for readable OCR."""
from PIL import Image
from pathlib import Path

SRC = Path(r"D:/Unity/Oracle/un-pu-so/src-images")
OUT = SRC / "crops"
OUT.mkdir(parents=True, exist_ok=True)

# config per image: (rows, cols)
# Default 3x2 for most; big spreads 4x3
CONFIG = {
    "p01": (3, 1),  # intro text
    "p13": (4, 3),  # big spread
    "p14": (4, 3),  # big list
    "p15": (4, 3),  # name list
    "p16": (3, 2),  # cover+list
}

for i in range(1, 17):
    name = f"p{i:02d}"
    rows, cols = CONFIG.get(name, (3, 2))
    img = Image.open(SRC / f"{name}.jpg")
    w, h = img.size
    overlap = 0.18
    tw = int(w / cols * (1 + overlap))
    th = int(h / rows * (1 + overlap))
    for r in range(rows):
        for c in range(cols):
            x = int(c * w / cols)
            y = int(r * h / rows)
            x2 = min(x + tw, w)
            y2 = min(y + th, h)
            tile = img.crop((x, y, x2, y2))
            # Upscale for OCR clarity
            tile = tile.resize((int((x2-x)*1.35), int((y2-y)*1.35)), Image.LANCZOS)
            tile.convert("RGB").save(OUT / f"{name}_r{r}c{c}.jpg", "JPEG", quality=90)
    print(name, "->", rows*cols, "tiles")

print("done")
