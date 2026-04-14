"""Rotate + enhance family tree photos for readable transcription."""
from PIL import Image, ImageEnhance, ImageOps
from pathlib import Path

SRC = Path(r"C:/Users/DELL/Downloads/ผัง-20260414T142157Z-3-001/ผัง")
OUT = Path(r"D:/Unity/Oracle/un-pu-so/src-images")
OUT.mkdir(parents=True, exist_ok=True)

files = sorted(SRC.glob("*.jpg"))
print(f"found {len(files)} images")

for i, f in enumerate(files, 1):
    img = Image.open(f)
    # EXIF auto-rotate
    img = ImageOps.exif_transpose(img)
    w, h = img.size
    # If landscape but content is sideways, rotate 90° CCW to make portrait readable
    if w > h:
        img = img.rotate(-90, expand=True)
    # downscale to max 1800 on long side (to fit read tool)
    long = max(img.size)
    if long > 1800:
        s = 1800 / long
        img = img.resize((int(img.size[0]*s), int(img.size[1]*s)), Image.LANCZOS)
    # enhance contrast + sharpness
    img = ImageEnhance.Contrast(img).enhance(1.6)
    img = ImageEnhance.Sharpness(img).enhance(2.0)
    img = ImageEnhance.Brightness(img).enhance(1.05)
    out_path = OUT / f"p{i:02d}.jpg"
    img.convert("RGB").save(out_path, "JPEG", quality=88, optimize=True)
    print(f"p{i:02d} <- {f.name}  ({img.size})")

print("done")
