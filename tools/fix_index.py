"""音声の索引の後始末: 中身が空の束を AUDIO_VER から外し、聞き取りが怪しい見出し語（--drop）を索引から外す。
外した語は録音がない扱いになり、録り直すまで新しい語の予定に入らない。"""
import json, re, os, sys
idx = os.path.join(os.path.dirname(__file__), "..", "js", "audio-index.js")
drop = set(sys.argv[1:])
s = open(idx, encoding="utf8").read()
A = json.loads(re.search(r"window\.AUDIO = (\{.*?\});", s, re.S).group(1))
V = json.loads(re.search(r"window\.AUDIO_VER = (\{.*?\});", s, re.S).group(1))
for z in drop: A.pop(z, None)
used = {v[0] for v in A.values()}
V = {k: v for k, v in V.items() if k in used and os.path.getsize(os.path.join(os.path.dirname(idx), "..", "audio", k + ".mp3")) > 0}
head = s.split("window.AUDIO = ")[0]
with open(idx, "w", encoding="utf8") as w:
    w.write(head + "window.AUDIO = "); json.dump(A, w, ensure_ascii=False, separators=(",", ":")); w.write(";\n")
    w.write("window.AUDIO_VER = "); json.dump(V, w, separators=(",", ":")); w.write(";\n")
print(len(A), "lines,", len(V), "bundles; dropped", sorted(drop & set()), len(drop))
