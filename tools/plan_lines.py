"""教材担当の *-lines.json から、まだ録音のない文を、学ぶ順（ord の小さい語で使う文から）に並べて bundle に分ける。
使い方: python3 tools/plan_lines.py OUT.json 04-ex-lines.json 05-basic-lines.json ... [--prefix c] [--size 50]
見出し語（role=word）は w の束、文は x の束に、それぞれ順番に詰める。"""
import json, re, sys, os, argparse
ap = argparse.ArgumentParser()
ap.add_argument("out"); ap.add_argument("src", nargs="+")
ap.add_argument("--all", default="/mnt/project-files/materials/all.json")
ap.add_argument("--prefix", default="c"); ap.add_argument("--size", type=int, default=50); ap.add_argument("--wsize", type=int, default=120)
ap.add_argument("--skip", nargs="*", default=[], help="録音中・録音ずみの lines ファイル（重複を除く）")
a = ap.parse_args()
idx = open(os.path.join(os.path.dirname(__file__), "..", "js", "audio-index.js"), encoding="utf8").read()
have = set(json.loads(re.search(r"window\.AUDIO\s*=\s*(\{.*?\});", idx, re.S).group(1)).keys())
for f in a.skip: have |= {l["zh"] for l in json.load(open(f, encoding="utf8"))}
items = json.load(open(a.all, encoding="utf8"))
first = {}  # 文 → それを使う項目のいちばん小さい ord
for it in items:
    o = it.get("ord") or 10**6
    for e in (it.get("ex") or []) + (it.get("pair") or []):
        first[e[0]] = min(first.get(e[0], 10**9), o)
    w = re.sub(r"…+", "，", it["w"]); first[w] = min(first.get(w, 10**9), o)
lines, seen = [], set()
for f in a.src:
    for l in json.load(open(f, encoding="utf8")):
        if l.get("role") == "word": l = dict(l, zh=re.sub(r"…+", "，", l["zh"]))  # 見出し語の「…」は間をあけて読む（アプリの wordAudio と同じ）
        if l["zh"] in have or l["zh"] in seen: continue
        seen.add(l["zh"]); lines.append(l)
lines.sort(key=lambda l: first.get(l["zh"], 10**8))
out, n = [], {"w": 0, "x": 0}
for l in lines:
    k = "w" if l.get("role") == "word" else "x"
    size = a.wsize if k == "w" else a.size
    l = dict(l); l.pop("ja", None)
    l["bundle"] = f"{a.prefix}-{k}{n[k] // size + 1:02d}"; n[k] += 1
    out.append(l)
json.dump(out, open(a.out, "w", encoding="utf8"), ensure_ascii=False, indent=0)
print(len(out), "lines", {k: (v + (a.wsize if k == 'w' else a.size) - 1) // (a.wsize if k == 'w' else a.size) for k, v in n.items()}, "bundles; unused-by-items:", sum(1 for l in out if l["zh"] not in first))
