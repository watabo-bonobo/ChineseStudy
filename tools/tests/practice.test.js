// node tools/tests/practice.test.js
const assert = require("assert");
global.window = {};
require("../../js/words.js"); require("../../js/audio-index.js");
const { PRACTICE, NEW_WORDS } = require("../../js/practice-data.js");
const X = require("../../js/practice-core.js");
let s = 7; const rng = () => ((s = (s * 16807) % 2147483647) / 2147483647);
const words = window.WORDS.concat(NEW_WORDS);
const E = X.create({ practice: PRACTICE, words, hasAudio: () => true }, rng);
const REV = ["不过", "所以", "难怪", "堵车", "虽然…但是…", "因为", "马上"];

for (let day = 0; day < 300; day++) {
  const hist = { i: {}, w: {} };
  for (let turn = 0; turn < 6; turn++) {
    const review = REV.slice(0, turn ? 3 + (day % 3) : 0).map((w) => ({ w, why: "x", n: turn }));
    const before = Object.assign({}, hist.w);
    const list = E.compose({ review, fresh: ["随便", "打折", "汤"], hist, size: 8, rng });
    assert.strictEqual(list[list.length - 1].type, "story", "最後はひと話");
    assert(list.length >= 5 && list.length <= 14 && list.filter((c) => c.type === "choice").length <= 3, "長さ " + list.length);
    const flat = list.flatMap((c) => (c.type === "choice" ? c.options : [c])), ids = flat.map((c) => c.id);
    assert.strictEqual(new Set(ids).size, ids.length, "同じ問題が1回に2度出ない");
    review.forEach((r) => {
      const c = list.find((x) => x.review && x.target === r.w);
      assert(c, "復習が落ちない " + r.w);
      if (before[r.w] && E.forms(r.w).some((f) => f.type !== before[r.w] && (turn > 1 ? true : ["next", "cloze", "catch"].includes(f.type)) && f.type !== "guess")) assert.notStrictEqual(c.type, before[r.w], "前回と違う種類 " + r.w);
    });
    list.forEach((c, i) => { if (c.check) assert(i > list.findIndex((x) => x.fresh && x.target === c.target), "出会う前に確かめない"); });
    list.forEach((c, i) => { if (i && c.type !== "choice" && c.type === list[i - 1].type) (global.clash = (global.clash || 0) + 1); });
    list.forEach((c) => E.seen(hist, c.type === "choice" ? c.options[0] : c, day * 10 + turn + 1));
  }
}
console.log("同じ種類が続いた回数（1800回中）", global.clash || 0);
assert((global.clash || 0) < 36);

// 毎日使っても、ひと話は全部聞き終わるまで戻ってこない
{
  const hist = { i: {}, w: {} }, all = PRACTICE.filter((x) => x.type === "story").length, heard = [];
  for (let d = 0; d < all; d++) { const list = E.compose({ review: [], fresh: ["随便"], hist, size: 7 }); list.forEach((c) => E.seen(hist, c.type === "choice" ? c.options[0] : c, d + 1)); heard.push(list[list.length - 1].id); }
  assert.strictEqual(new Set(heard).size, all); assert(all >= 30, "ひと話は1か月分");
}

// 聞こえた語の問題: 選択肢が文に入っていない、近い意味の語が並ばない
let n = 0;
words.forEach((w) => E.clozes(w.w).forEach((c) => {
  const f = E.foils(c); n++;
  if (n % 8 === 0) { const m = E.meanings(c); assert.strictEqual(new Set(m.concat(c.line[2])).size, 3, "意味の選択肢 " + c.id); }
  assert.strictEqual(f.length, 2, w.w); assert(!f.includes(w.w));
  f.forEach((x) => { assert(!X.near(x, w.w)); assert(!X.parts(x).every((p) => c.line[0].includes(p)), w.w + " / " + x); });
}));
const none = words.filter((w) => !E.forms(w.w).length).map((w) => w.w);
console.log("聞こえた語の問題", n, "件。復習の形がない語", none.length, none.slice(0, 12).join("、"));
const tones = X.toneItems(window.WORDS, (w) => window.AUDIO[w]);
tones.forEach((t) => t.foils.forEach((f) => assert.notDeepStrictEqual(f, t.tones)));
console.log("音の形", tones.length, "語。OK");

// まちがい探し・どちらの声: 替えた語は1か所（2つで1組の語は両方）で、もとの文と必ず違う。画面がない時は出さない
{
  assert(!E.forms("不过").some((f) => ["spot", "pair"].includes(f.type)));
  const F = X.create({ kinds: ["spot", "pair"], practice: PRACTICE, words, hasAudio: () => true }, rng); let k = 0;
  words.forEach((w) => F.forms(w.w).forEach((c, i) => {
    if (i % 3) return;
    if (c.type === "spot") { const s2 = F.swapped(c); if (!s2) return; k++; assert.notStrictEqual(s2.zh, c.line[0]); assert.strictEqual(s2.cells.filter((x) => x.hit).length, X.parts(w.w).length, w.w); assert(s2.cells.some((x) => !x.hit)); }
    if (c.type === "pair" && k % 5 === 0) { const o = F.rival(c); assert(o && o[2] !== c.line[2], c.id); }
  }));
  console.log("まちがい探し", k, "件を確認。OK");
}
