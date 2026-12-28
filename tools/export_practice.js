// 基礎練習（js/practice-data.js）の中身を確かめて、音声にする文の一覧を書き出す
//   node tools/export_practice.js work/practice-lines.json
//   python3 tools/make_audio.py --models M --lines work/practice-lines.json --zv-voices p=k102,me=k25,word=k25,man=man --check
const fs = require("fs"), path = require("path");
const { PRACTICE, NEW_WORDS } = require("../js/practice-data.js");
global.window = {};
require("../js/words.js"); require("../js/lexicon.js"); require("../js/audio-index.js");
// 語は表記（w）か、同じ字で意味の違う語なら語彙表の id（才#やっと など）で書く
const known = new Set(window.WORDS.concat(NEW_WORDS, window.LEX).flatMap((w) => [w.w, w.id]));
const errs = [], out = new Map();
const bare = (s) => s.replace(/[^\u3400-\u9fff]/g, "");
const line = (l, role, id) => {
  if (!Array.isArray(l) || l.length < 2 || l.some((x) => typeof x !== "string" || !x)) errs.push(id + ": 文の形が違う " + JSON.stringify(l));
  const [zh, py] = l;
  if (window.AUDIO[zh]) return; // 台本にすでに録音がある文
  if (out.has(zh) && out.get(zh).py !== py) errs.push(id + ": 同じ文に別のピンイン " + zh);
  if (!out.has(zh)) out.set(zh, { zh, py, role, bundle: "practice" });
};
const ids = new Set();
for (const x of PRACTICE) {
  if (ids.has(x.id)) errs.push("id が重複 " + x.id); ids.add(x.id);
  x.words.forEach((w) => { if (!known.has(w)) errs.push(x.id + ": 語の一覧にない " + w); });
  if (x.opts && new Set(x.opts).size !== 3) errs.push(x.id + ": 選択肢は3つ");
  if (x.type === "guess") { line([x.w, x.py], "word", x.id); line(x.line, "p", x.id); if (!x.line[0].includes(x.w)) errs.push(x.id + ": 文に語がない"); }
  if (x.type === "next") {
    if (x.words.length !== x.ways.length) errs.push(x.id + ": words と ways の数が違う");
    if (x.ways.length + (x.extra || []).length < 3) errs.push(x.id + ": 選択肢が3つ未満");
    x.ways.forEach((w) => { line(w.head, "p", x.id); line([w.head[0] + w.end[0], w.head[1] + " " + w.end[1]], "p", x.id); });
  }
  if (x.type === "stance") {
    [x.a, x.b].forEach((s) => line(s.line, "me", x.id));
    if ([...bare(x.a.line[0])].sort().join("") !== [...bare(x.b.line[0])].sort().join("")) errs.push(x.id + ": 2文の材料が違う");
  }
  if (x.type === "grow") {
    const toks = x.start.map((t) => t[0]);
    x.steps.forEach((s) => {
      if (s.at.some((n) => n < 0 || n > toks.length)) errs.push(x.id + ": 位置が範囲外 " + s.add);
      toks.splice(s.at[0], 0, s.add);
      if (toks.join("") !== bare(s.line[0])) errs.push(x.id + ": 組み立てと文が違う " + toks.join("") + " / " + s.line[0]);
      line(s.line, "me", x.id);
    });
  }
  if (x.type === "trim") {
    [x.long, x.short].forEach((l) => line(l, "me", x.id));
    if (bare(x.parts.join("")) !== bare(x.long[0])) errs.push(x.id + ": 断片と文が違う");
    if (bare(x.parts.filter((_, i) => !x.drop.includes(i)).join("")) !== bare(x.short[0])) errs.push(x.id + ": 省いた結果と文が違う");
  }
  if (x.type === "reply") { line(x.p, "p", x.id); x.r.forEach((r) => { line(r.line, "me", x.id); line(r.back, "p", x.id); }); if (x.r.filter((r) => !r.ok).length !== 1) errs.push(x.id + ": 合わない返事は1つ"); }
  if (x.type === "table") x.orders.forEach((o) => { line(o.line, o.voice, x.id); if (!x.items[o.item]) errs.push(x.id + ": 品がない"); });
  if (x.type === "story") { x.lines.forEach((l) => line(l, l[3] || "p", x.id)); if (!(x.stop > 0 && x.stop < x.lines.length)) errs.push(x.id + ": stop の位置"); }
}
if (errs.length) { console.error(errs.join("\n")); process.exit(1); }
const f = process.argv[2];
if (f) { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, JSON.stringify([...out.values()], null, 1)); }
console.log(PRACTICE.length + " 件の練習、新しく音声にする文 " + out.size);
