// node tools/tests/core.test.js
const assert = require("assert"), path = require("path");
global.window = {};
require(path.join(__dirname, "../../js/core.js")); require(path.join(__dirname, "../../js/words.js"));
const C = window.XMCore, W = window.WORDS, D = C.DAY, H = C.HOUR;
const mem = {}; const st = { get: (k, d) => k in mem ? JSON.parse(mem[k]) : d, set: (k, v) => mem[k] = JSON.stringify(v) };
mem.prog = JSON.stringify({ "w:还是": { b: 3, n: 4, t: 1, g: 2, due: 5 }, "s:你好": { b: 1, n: 1, t: 1, g: 0, due: 5 } });
const R = C.Records(st);
assert.equal(R.get("w:还是").st, 2); assert.equal(R.get("w:还是").b, 2);
const items = W.map((w) => ({ key: "w:" + w.w }));
const t0 = new Date(2027, 0, 4, 21, 0).getTime(); // 夜9時
let p = C.plan(R, items, { now: t0 });
assert.ok(p.review.find((x) => x.key === "w:还是")); assert.equal(p.fresh.length, 5);
// 新しい語: 出会う→聞いて正解(わかる)→同じ日にもう一度正解しても進まない
const k = p.fresh[0]; R.meet(k, t0);
R.grade(k, 2, "hear", t0); assert.equal(R.get(k).st, 1); assert.equal(R.get(k).b, 1);
R.grade(k, 2, "say", t0 + 10 * 60000); assert.equal(R.get(k).b, 1, "same day correct does not advance"); assert.equal(R.get(k).st, 2);
assert.ok(!C.plan(R, items, { now: t0 + H }).review.find((x) => x.key === k), "correct word not shown again same day");
// 1日後に正解→4日後、さらに正解→12日後（覚えた）
R.grade(k, 2, "say", t0 + D); assert.equal(R.get(k).b, 2);
R.grade(k, 2, "say", t0 + 5 * D); assert.equal(R.get(k).b, 3);
const gap = R.get(k).due - (t0 + 5 * D); assert.ok(gap > 9.5 * D && gap < 13.5 * D, "12 days ±10%"); assert.equal(new Date(R.get(k).due).getHours(), 4);
// 間違えたら1段だけ戻り、翌日の午前4時以降に出る
R.grade(k, 0, "say", t0 + 17 * D); assert.equal(R.get(k).b, 2); assert.equal(R.get(k).lapse, 1);
assert.equal(new Date(R.get(k).due).getHours(), 4);
assert.ok(R.get(k).due - (t0 + 17 * D) < D);
// 夜中の1時は前の日として数える
const late = new Date(2027, 0, 5, 1, 0).getTime();
assert.equal(C.dayOf(late), C.dayOf(t0));
// 会話で使えた → 1回分の正解、段階は「使えた」
R.used(k, t0 + 18 * D); assert.equal(R.get(k).st, 3); assert.equal(R.get(k).b, 3);
R.grade(k, 2, "say", t0 + 30 * D); R.grade(k, 2, "say", t0 + 70 * D); assert.equal(R.get(k).b, 5); assert.equal(R.get(k).due, C.NEVER);
// 知っている語は列に入らず、35日後に1回だけ確認
R.known("w:" + W[302].w, t0); assert.ok(!C.plan(R, items, { now: t0 + D }).fresh.includes("w:" + W[302].w));
assert.ok(!C.plan(R, items, { now: t0 + 20 * D, minutes: 999 }).review.find((x) => x.key === "w:" + W[302].w));
assert.ok(C.plan(R, items, { now: t0 + 36 * D, minutes: 999 }).review.find((x) => x.key === "w:" + W[302].w));
// 復習が多い日は1回15問まで（残りは次の日）、新しい語句を減らす
items.slice(10, 40).forEach((it) => { R.meet(it.key, t0); R.grade(it.key, 2, "hear", t0); });
p = C.plan(R, items, { now: t0 + 2 * D });
console.log("heavy day:", p.review.length, "reviews,", p.fresh.length, "new,", p.later, "later,", p.minutes, "min");
assert.equal(p.review.length, 15); assert.ok(p.later >= 15); assert.ok(p.fresh.length < 5 && p.fresh.length > 0);
items.slice(40, 120).forEach((it) => { R.meet(it.key, t0); R.grade(it.key, 2, "hear", t0); });
p = C.plan(R, items, { now: t0 + 2 * D });
console.log("very heavy day:", p.review.length, "reviews,", p.fresh.length, "new,", p.later, "later,", p.minutes, "min");
assert.equal(p.fresh.length, 0); assert.ok(p.minutes <= 15);
// もう出さなくていい
R.setOff(items[10].key, true); assert.ok(!C.plan(R, items, { now: t0 + 2 * D }).review.find((x) => x.key === items[10].key));
// 間違えた日に言い直して正解しても、箱と次の日は変わらない（35日の確認で間違え→1分後に正解）
{ const q = "w:" + W[300].w; R.meet(q, t0); [0, 1, 5, 17].forEach((d) => R.grade(q, 2, "say", t0 + d * D));
  assert.equal(R.get(q).b, 4); const tm = t0 + 60 * D; R.grade(q, 0, "say", tm); assert.equal(R.get(q).b, 3);
  R.grade(q, 2, "say", tm + 60000); assert.equal(R.get(q).b, 3); assert.ok(R.get(q).due - tm < D, "still tomorrow");
  R.grade(q, 0, "say", tm + 120000); assert.equal(R.get(q).b, 3, "only one step back per day");
  R.grade(q, 2, "say", tm + D); assert.equal(R.get(q).b, 4, "next day correct advances"); }
// 知っている語を後で間違えたら、また出る
{ const q = "w:" + W[301].w; R.known(q, t0); R.grade(q, 0, "hear", t0 + D); assert.ok(!R.get(q).known);
  assert.ok(C.plan(R, items, { now: t0 + 2 * D, minutes: 999 }).review.find((x) => x.key === q)); }
// 午前0〜4時の練習でも、翌日は「明日」。終わった語は「もう出ません」
{ const night = new Date(2027, 0, 5, 1, 30).getTime(); assert.equal(C.nextLabel(C.nextDay(night), night), "明日");
  assert.equal(C.nextLabel(C.NEVER, night), "もう出ません"); }
// 保存して読み直しても「もう出さない」「知っている」語は戻らない
const R2 = C.Records(st);
const p2 = C.plan(R2, items, { now: t0 + 400 * D, minutes: 999 });
assert.ok(!p2.review.find((x) => x.key === k), "done words stay out after reload");
assert.ok(!C.plan(R2, items, { now: t0 + 20 * D, minutes: 999 }).review.find((x) => x.key === "w:" + W[302].w), "known stays out after reload");
// 「明日」の語は、翌日の同じ時刻には必ず出る（500語）
const mem3 = {}; const st3 = { get: (q, d) => q in mem3 ? JSON.parse(mem3[q]) : d, set: (q, v) => mem3[q] = JSON.stringify(v) };
const R3 = C.Records(st3); const its = items.slice(0, 500);
its.forEach((it) => { R3.meet(it.key, t0); R3.grade(it.key, 2, "hear", t0); });
assert.ok(its.every((it) => R3.get(it.key).due <= t0 + D), "all tomorrow words due next evening");
assert.equal(C.plan(R3, its, { now: t0 + D }).review.length + C.plan(R3, its, { now: t0 + D }).later, 500);
console.log(C.tally(R, items));
console.log(C.why(R.get("w:还是"), t0), "/", C.nextLabel(t0 + D, t0), C.nextLabel(t0 + 3 * D, t0), C.nextLabel(t0 + 20 * D, t0));
const txt = C.prepText({ scene: { title: "初めての会食", setting: "取引先と" }, words: W.slice(0, 4) });
assert.deepEqual(C.parseUsed(txt + "\n\n好的！\n熊猫:还是、的话、不存在", W.map((w) => w.w)), ["还是", "的话"]);
assert.deepEqual(C.parseUsed("熊猫：なし", W.map((w) => w.w)), []);
console.log("ok");
