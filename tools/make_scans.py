"""Create web-friendly scans for gallery (compressed ~800KB each)."""
from PIL import Image, ImageOps
from pathlib import Path

SRC = Path(r"C:/Users/DELL/Downloads/ผัง-20260414T142157Z-3-001/ผัง")
OUT = Path(r"D:/Unity/Oracle/un-pu-so/scans")
OUT.mkdir(parents=True, exist_ok=True)

for i, f in enumerate(sorted(SRC.glob("*.jpg")), 1):
    img = Image.open(f)
    img = ImageOps.exif_transpose(img)
    w, h = img.size
    if w > h:
        img = img.rotate(-90, expand=True)
    long = max(img.size)
    if long > 2200:
        s = 2200 / long
        img = img.resize((int(img.size[0]*s), int(img.size[1]*s)), Image.LANCZOS)
    img.convert("RGB").save(OUT / f"p{i:02d}.jpg", "JPEG", quality=82, optimize=True)
    print(f"p{i:02d}.jpg", img.size)
