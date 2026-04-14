"""Merge all agent JSON outputs into a single family.json."""
import json
from pathlib import Path

DATA = Path(r"D:/Unity/Oracle/un-pu-so/data")

def load(name):
    p = DATA / name
    if not p.exists():
        print(f"  missing: {name}")
        return {}
    return json.loads(p.read_text(encoding="utf-8"))

def count_tree(node):
    if not node: return 0
    n = 1
    for c in node.get("children", []) or []:
        n += count_tree(c)
    return n

intro = load("p01-p02.json")
s12 = load("sai-01-02.json")
s34 = load("sai-03-04.json")
s57 = load("sai-05-07.json")
s810 = load("sai-08-10.json")
s1112 = load("sai-11-12-index.json")

family = {
    "version": "0.1.0",
    "title": "แผนผังเครือญาติ ตระกูลอุ่นเรือน-ปันสุข",
    "subtitle": "บรรพบุรุษและเชื้อสายของ นายปวน นางอิ่ม นางจันทร์เป็ง นายภู่ นางนิ่ม นางใหม นางอุ่น",
    "preface": intro.get("preface_thai", ""),
    "overview": intro.get("overview", {}),
    "sai": {},
    "index_lists": s1112.get("index_lists", []),
    "back_cover": s1112.get("back_cover", {}),
    "overview_spread": s1112.get("overview_spread", {}),
}

def add_sai(src, keys):
    for k in keys:
        v = src.get(k)
        if v:
            family["sai"][k] = v

add_sai(s12,   ["sai1", "sai2"])
add_sai(s34,   ["sai3", "sai4"])
add_sai(s57,   ["sai5", "sai6", "sai7"])
add_sai(s810,  ["sai8", "sai9", "sai10"])
add_sai(s1112, ["sai11", "sai12"])

# Remove any สาย that only has a placeholder (no real data)
for key in list(family["sai"].keys()):
    tree = family["sai"][key].get("tree") or {}
    name = (tree.get("name") or "").strip()
    has_kids = bool(tree.get("children"))
    # Drop if single placeholder node with no children and generic name
    if not has_kids and (not name or name.startswith("สายที่") or name == "[?]"):
        print(f"dropping empty: {key}")
        del family["sai"][key]

# Ensure node ids
def ensure_ids(node, prefix="n"):
    if not node: return
    if not node.get("id"):
        ensure_ids._c += 1
        node["id"] = f"{prefix}{ensure_ids._c}"
    for c in node.get("children", []) or []:
        ensure_ids(c, prefix)

ensure_ids._c = 0
for k, s in family["sai"].items():
    ensure_ids._c = 0
    ensure_ids(s.get("tree"), prefix=k + "_")

out = DATA / "family.json"
out.write_text(json.dumps(family, ensure_ascii=False, indent=2), encoding="utf-8")

total = sum(count_tree(s.get("tree")) for s in family["sai"].values())
print(f"merged → {out}")
print(f"สาย count: {len(family['sai'])}")
print(f"total persons: {total}")
print(f"preface chars: {len(family['preface'])}")
for k in sorted(family['sai'].keys(), key=lambda x: int(x[3:])):
    print(f"  {k}: {count_tree(family['sai'][k].get('tree'))} persons")
