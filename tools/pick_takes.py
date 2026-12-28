"""見出し語の録り直しで、同じ語を何回か作った中から一番よいものを選ぶ。
ZipVoice は毎回少し違う読みになるので、make_audio.py を --work を変えて何回か回し（--redo で同じ語を作り直す）、
その mp3 を比べる。比べるのは 1) 声調の高さの形 2) 終わりの音の小ささ（大きいまま切れていないか）3) 長さ。
選んだものの終わりがまだ大きければ、25ミリ秒の音量の下げと60ミリ秒の無音を足す。
  python3 tools/pick_takes.py --lines fix.json --takes work/t1 work/t2 ... [--cache work/zipvoice/mp3] [--dry]
今の録音（--cache の中）も候補に入れる。結果は --cache に書き、選んだ理由を表で出す。"""
import argparse, hashlib, json, os, re, shutil, subprocess, sys
import numpy as np
from pypinyin import lazy_pinyin, Style

ap = argparse.ArgumentParser()
ap.add_argument("--lines", required=True)
ap.add_argument("--takes", nargs="+", required=True, help="make_audio の --work に使ったフォルダ（中の mp3/ を見る）")
ap.add_argument("--cache", default="work/zipvoice/mp3")
ap.add_argument("--dry", action="store_true")
ap.add_argument("--tail", type=float, default=-12, help="終わりがこれより大きい (dB) と音量の下げを足す。候補なし（--takes に空のフォルダ）でかけるだけにも使える")
a = ap.parse_args()
SR = 16000
key = lambda zh: hashlib.sha1(zh.encode()).hexdigest()[:10]

def pcm(path):
    o = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "s16le", "-"], capture_output=True).stdout
    return np.frombuffer(o, np.int16).astype(np.float32) / 32768

def f0(x, N=640):
    out = []
    for i in range(0, len(x) - N, 160):
        s = x[i:i + N]; rms = float(np.sqrt((s ** 2).mean())); s = s - s.mean()
        c = np.correlate(s, s, "full")[N - 1:]
        if c[0] <= 0: continue
        c = c / c[0] * N / (N - np.arange(N)); lo, hi = SR // 420, SR // 70
        k = lo + int(np.argmax(c[lo:hi]))
        for d in (2, 3):   # オクターブの取り違え
            if k // d >= lo and c[max(lo, k // d - 2):k // d + 3].max() > .88 * c[k]: k = k // d; break
        out.append((i / SR, SR / k, float(c[k]), rms))
    return out

def measure(path, ref=None):
    x = pcm(path); F = f0(x)
    mx = max((v[3] for v in F), default=0)
    voiced = [(t, q) for t, q, c, r in F if c > .6 and r > mx * .06]
    # 検証担当の測り方にそろえる: 20ミリ秒ごとの音量で、最後の区切りがいちばん大きい所より何dB小さいか。長さは -35dB までの声の幅
    fr = x[:len(x) // 320 * 320].reshape(-1, 320); e = 20 * np.log10(np.sqrt((fr ** 2).mean(1)) + 1e-6)
    v = np.where(e > e.max() - 35)[0]
    return {"dur": (v[-1] - v[0] + 1) * .02, "tail": float(e[-1] - e.max()), "voiced": voiced}

def tones(zh):
    han = re.sub(r"[^\u3400-\u9fff]", "", zh)
    t = [int(p[-1]) if p[-1:].isdigit() else 5 for p in lazy_pinyin(han, style=Style.TONE3, neutral_tone_with_five=True)]
    for i in range(len(t) - 1):   # 3声が続くと前は2声、一・不 の変化
        if t[i] == 3 and t[i + 1] == 3: t[i] = 2
    for i, c in enumerate(han[:-1]):
        if c == "不" and t[i + 1] == 4: t[i] = 2
        elif c == "一" and t[i + 1] != 5: t[i] = 2 if t[i + 1] == 4 else 4
    return t

def score(m, tn, ref):
    """小さいほどよい。中身は (合計, 声調, 終わり, 長さ)"""
    v = m["voiced"]; n = len(tn); pen = 0.0
    if len(v) < 4 * n: pen += 5
    else:
        t0, t1 = v[0][0], v[-1][0]; seg = (t1 - t0) / n
        for i, t in enumerate(tn):
            q = [12 * np.log2(f / ref) for tt, f in v if t0 + i * seg <= tt <= t0 + (i + 1) * seg + 1e-9]
            if len(q) < 3: pen += 2; continue
            k = max(1, len(q) // 3); mean = float(np.mean(q)); slope = float(np.mean(q[-k:]) - np.mean(q[:k]))
            last = i == n - 1
            if t == 1: pen += max(0, -mean) / 2 + max(0, abs(slope) - 3) / 2
            elif t == 2: pen += max(0, 2 - slope) / 2
            elif t == 3: pen += max(0, mean + 1) / 2 if last else max(0, mean + 2) / 3 + max(0, slope - 2) / 2   # 前に来る3声は低いまま
            elif t == 4: pen += max(0, slope + 3) / 2
    tail = max(0, m["tail"] + 12) / 3   # 終わりは後から下げられるので、声調より軽く見る
    short = max(0, (0.32 if len(tn) == 1 else 0.26 * len(tn)) - m["dur"]) * 20
    return pen + tail + short, round(pen, 1), round(m["tail"]), round(float(m["dur"]), 2)

def soften(src, dst, tempo=1.0):
    tmp = dst + ".tmp.mp3"
    af = ("atempo=%.3f," % tempo if tempo < 1 else "") + "areverse,afade=t=in:d=0.025,areverse,apad=pad_dur=0.06"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-af", af,
                    "-ac", "1", "-ar", "24000", "-codec:a", "libmp3lame", "-b:a", "48k", "-write_xing", "0", "-id3v2_version", "0", tmp], check=True)
    os.replace(tmp, dst)

lines = json.load(open(a.lines, encoding="utf8"))
cands = {}
for ln in lines:
    k = key(ln["zh"])
    cands[ln["zh"]] = [p for p in [os.path.join(a.cache, k + ".mp3")] + [os.path.join(d, "mp3", k + ".mp3") for d in a.takes] if os.path.exists(p)]
M = {p: measure(p) for ps in cands.values() for p in ps}
ref = float(np.median([q for m in M.values() for t, q in m["voiced"]]))
print("基準の高さ", round(ref), "Hz、候補", len(M))
for ln in lines:
    zh, tn = ln["zh"], tones(ln["zh"])
    rows = sorted((score(M[p], tn, ref), p) for p in cands[zh])
    (best_s, best), now = rows[0], next(s for s, p in rows if p.startswith(a.cache))
    # どの候補も短いままなら、少しだけ伸ばす（0.8倍まで）
    need = 0.30 if len(tn) == 1 else 0.25 * len(tn)
    tempo = max(0.8, best_s[3] / need) if best_s[3] < need else 1.0
    soft = best_s[2] > a.tail or tempo < 1
    print(f"{zh}\t今 {now[1:]}\t選んだ {best_s[1:]}{' +下げ' if soft else ''}{' 伸ばす%.2f' % tempo if tempo < 1 else ''}\t{'（今のまま）' if best.startswith(a.cache) else os.path.basename(os.path.dirname(os.path.dirname(best)))}")
    if a.dry: continue
    dst = os.path.join(a.cache, key(zh) + ".mp3")
    if not best.startswith(a.cache): shutil.copyfile(best, dst)
    if soft: soften(dst, dst, tempo)
