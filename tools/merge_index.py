"""音声の索引に、別の担当が作った束の断片を足す: python3 tools/merge_index.py tools/audio-index-add.json
断片の形は {"AUDIO": {文: [束, 開始, 長さ]}, "AUDIO_VER": {束: 版}}。同じ文があれば断片のほうに差し替わる（録り直しの反映）。
束の mp3 が audio/ にあり、版（中身の sha1 の先頭8字）が合うときだけ書き込む。"""
import hashlib, json, os, re, sys
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
IDX = os.path.join(ROOT, "js", "audio-index.js")
add = json.load(open(sys.argv[1], encoding="utf8"))
size = {}
for name, ver in add["AUDIO_VER"].items():
    data = open(os.path.join(ROOT, "audio", name + ".mp3"), "rb").read()
    if hashlib.sha1(data).hexdigest()[:8] != ver:
        sys.exit(f"{name}.mp3 の中身が断片の版と違います")
    size[name] = len(data)
for zh, (name, off, n) in add["AUDIO"].items():
    if off + n > size[name]:
        sys.exit(f"{zh} の位置が {name}.mp3 の外です")
s = open(IDX, encoding="utf8").read()
A = json.loads(re.search(r"window\.AUDIO = (\{.*?\});", s, re.S).group(1))
V = json.loads(re.search(r"window\.AUDIO_VER = (\{.*?\});", s, re.S).group(1))
old = sum(zh in A for zh in add["AUDIO"])
A.update(add["AUDIO"]); V.update(add["AUDIO_VER"])
with open(IDX, "w", encoding="utf8") as w:
    w.write(s.split("window.AUDIO = ")[0] + "window.AUDIO = "); json.dump(A, w, ensure_ascii=False, separators=(",", ":")); w.write(";\n")
    w.write("window.AUDIO_VER = "); json.dump(V, w, separators=(",", ":")); w.write(";\n")
print(f"{len(add['AUDIO'])} 文を反映（新しい文 {len(add['AUDIO']) - old}、差し替え {old}）。全部で {len(A)} 文、{len(V)} 束")
