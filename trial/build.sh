#!/bin/sh
# 試作の公開用フォルダを作る: sh trial/build.sh 出力先
set -e
cd "$(dirname "$0")/.."; O="$1"; mkdir -p "$O/js" "$O/audio"
cp trial/index.html trial/trial.css trial/trial.js "$O/"; cp js/practice-data.js js/practice-core.js js/core.js "$O/js/"
node - "$O" <<'J'
const fs = require("fs"), crypto = require("crypto"), O = process.argv[2];
global.window = {}; require(process.cwd() + "/js/words.js"); require(process.cwd() + "/js/audio-index.js");
const X = require(process.cwd() + "/js/practice-core.js"), lines = JSON.parse(fs.readFileSync("work/practice-lines.json", "utf8"));
const out = [], idx = {}; let off = 0; const miss = [];
const put = (zh, b) => { idx[zh] = [off, b.length]; off += b.length; out.push(b); };
lines.forEach((l) => { const f = "work/zipvoice/mp3/" + crypto.createHash("sha1").update(l.zh).digest("hex").slice(0, 10) + ".mp3"; fs.existsSync(f) ? put(l.zh, fs.readFileSync(f)) : miss.push(l.zh); });
const old = (zh) => { const [n, o, len] = window.AUDIO[zh]; return fs.readFileSync("audio/" + n + ".mp3").subarray(o, o + len); };
const { PRACTICE } = require(process.cwd() + "/js/practice-data.js"), want = new Set();
JSON.stringify(PRACTICE, (k, v) => { if (typeof v === "string" && window.AUDIO[v]) want.add(v); return v; });
want.forEach((zh) => idx[zh] || put(zh, old(zh)));
const used = new Set(PRACTICE.flatMap((x) => x.words));
const tones = X.toneItems(window.WORDS.filter((w) => w.kind === "単語"), (w) => window.AUDIO[w]);
tones.forEach((t) => idx[t.w] || put(t.w, old(t.w)));
const words = window.WORDS.filter((w) => used.has(w.w) || /接続|つなぎ/.test(w.kind) || tones.some((t) => t.w === w.w)).map((w) => ({ w: w.w, py: w.py, ja: w.ja, kind: w.kind, hsk: w.hsk, ex: [] }));
fs.writeFileSync(O + "/audio/practice.mp3", Buffer.concat(out));
fs.writeFileSync(O + "/js/trial-audio.js", "window.TRIAL_AUDIO = " + JSON.stringify(idx) + ";\nwindow.WORDS = " + JSON.stringify(words) + ";\n");
console.log(Object.keys(idx).length + " 文, " + (off / 1e6).toFixed(1) + " MB, 音声なし " + miss.length, miss.slice(0, 3).join(" "));
J
