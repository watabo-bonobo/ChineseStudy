#!/usr/bin/env python3
"""Build js/lexicon.js from the old word list (js/words.js) and the teaching materials (content/*.json).

Materials are JSON arrays of items {id, w, py, ja, pos, kind, hsk, old, stage, ex, pair, ...}.
Files are applied in name order; an item whose id already exists replaces it, otherwise it is added.
Usage: python3 tools/build_lexicon.py [--from /mnt/project-files/materials/]   (copies *.json except *-lines.json into content/ first)
"""
import argparse, glob, json, os, re, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ap = argparse.ArgumentParser()
ap.add_argument("--from", dest="src", default="")
a = ap.parse_args()
if a.src:
    for f in sorted(glob.glob(os.path.join(a.src, "*.json"))):
        if not f.endswith("-lines.json"):
            shutil.copy(f, os.path.join(ROOT, "content", os.path.basename(f)))

src = open(os.path.join(ROOT, "js/words.js"), encoding="utf8").read()
s0 = src.index("[", src.index("window.WORDS")); base = json.loads(src[s0:src.rindex("]") + 1])
KEEP = ["id", "w", "py", "ja", "pos", "kind", "hsk", "old", "stage", "ord", "listen", "ex", "pair"]
items, order = {}, []
def put(x, origin):
    x = dict(x); x.setdefault("id", x["w"])
    y = {k: x[k] for k in KEEP if x.get(k) not in (None, [], "")}
    y["src"] = origin
    if y["id"] not in items: order.append(y["id"])
    items[y["id"]] = y
ALL = os.path.join(ROOT, "content", "all.json")
if os.path.exists(ALL):  # 教材担当がまとめた全体（出す順 ord つき）。これがあれば words.js と個別のファイルは使わない
    for x in sorted(json.load(open(ALL, encoding="utf8")), key=lambda x: x.get("ord", 1e9)):
        put(x, "all")
    files = [f for f in sorted(glob.glob(os.path.join(ROOT, "content", "*.json"))) if os.path.basename(f) > "all.json"]
else:
    for w in base:
        put(w, "words")
    files = sorted(glob.glob(os.path.join(ROOT, "content", "*.json")))
for f in files:
    for x in json.load(open(f, encoding="utf8")):
        put(x, os.path.basename(f)[:-5])
out = [items[i] for i in order]
# sanity: every example sentence must contain the headword (each part of a pattern)
bad = [x["id"] for x in out for e in x.get("ex", []) if not all(p in e[0] for p in re.split(r"…+", x["w"]) if p)]
with open(os.path.join(ROOT, "js/lexicon.js"), "w", encoding="utf8") as w:
    w.write("/* 熊猫 ことばのデータ。tools/build_lexicon.py が js/words.js と content/*.json から作ります。手で直さないでください。 */\n")
    w.write("window.LEX = ")
    json.dump(out, w, ensure_ascii=False, separators=(",", ":"))
    w.write(";\n")
print(len(out), "items from", len(files), "material files;", "examples without headword:", len(bad), bad[:8])
