"""Crop a preprocessed image into overlapping tiles for detailed reading."""
import sys
from PIL import Image
from pathlib import Path

SRC = Path(r"D:/Unity/Oracle/un-pu-so/src-images")
OUT = Path(r"D:/Unity/Oracle/un-pu-so/src-images/crops")
OUT.mkdir(parents=True, exist_ok=True)

def crop(name, rows=3, cols=2, overlap=0.15):
    img = Image.open(SRC / f"{name}.jpg")
    w, h = img.size
    tw = int(w / cols * (1 + overlap))
    th = int(h / rows * (1 + overlap))
    for r in range(rows):
        for c in range(cols):
            x = int(c * w / cols)
            y = int(r * h / rows)
            x2 = min(x + tw, w)
            y2 = min(y + th, h)
            tile = img.crop((x, y, x2, y2))
            # upscale 1.3x for clarity
            tile = tile.resize((int((x2-x)*1.3), int((y2-y)*1.3)), Image.LANCZOS)
            out = OUT / f"{name}_r{r}c{c}.jpg"
            tile.convert("RGB").save(out, "JPEG", quality=90)
            print(out.name, tile.size)

if __name__ == "__main__":
    name = sys.argv[1] if len(sys.argv) > 1 else "p01"
    rows = int(sys.argv[2]) if len(sys.argv) > 2 else 3
    cols = int(sys.argv[3]) if len(sys.argv) > 3 else 2
    crop(name, rows, cols)
