// 基礎練習の中身を、人が読んで確かめるための一覧（Markdown）にする: node tools/practice_md.js > 一覧.md
const { PRACTICE, NEW_WORDS } = require("../js/practice-data.js");
const L = (l) => `${l[0]}  \n  ${l[1]}  \n  ${l[2]}`;
const T = { guess: "見当をつける", next: "続きはどっち", stance: "本音はどっち", grow: "文を育てる", trim: "すっきり言う", reply: "あいづちを打つ", table: "注文を聞く", story: "ひと話" };
let cur = "";
for (const x of PRACTICE) {
  if (x.type !== cur) { cur = x.type; console.log(`\n## ${T[cur]}\n`); }
  console.log(`### ${x.id}（${x.words.join("、")}）\n`);
  if (x.type === "guess") console.log(`- ${x.w} ${x.py}\n- ${L(x.line)}\n- 選択肢: **${x.opts[0]}** / ${x.opts.slice(1).join(" / ")}\n- 解説: ${x.note}`);
  if (x.type === "next") { x.ways.forEach((w) => console.log(`- ${w.head[0]} → **${w.end[0]}**  \n  ${w.head[1]} ${w.end[1]}  \n  ${w.ja} ／ 解説: ${w.why}`)); (x.extra || []).forEach((e) => console.log(`- 余分な選択肢: ${e[0]} ${e[1]}`)); }
  if (x.type === "stance") [x.a, x.b].forEach((s) => console.log(`- ${L(s.line)}\n  ${x.ask} **${s.means}**`));
  if (x.type === "grow") { console.log(`- はじめ: ${x.start.map((t) => t.join(" ")).join(" ｜ ")}（${x.ja}）`); x.steps.forEach((s) => console.log(`- ＋${s.add} ${s.py}（入れてよい位置 ${s.at.join("、")}）→ ${L(s.line)}\n  解説: ${s.note}`)); }
  if (x.type === "trim") console.log(`- ${L(x.long)}\n- 省く: ${x.drop.map((i) => x.parts[i]).join("、")}\n- ${L(x.short)}\n- 解説: ${x.note}`);
  if (x.type === "reply") { console.log(`- 相手: ${L(x.p)}`); x.r.forEach((r) => console.log(`- ${r.ok ? "○" : "×"} ${L(r.line)}\n  → 相手: ${r.back.join(" ／ ")}`)); }
  if (x.type === "table") x.orders.forEach((o) => console.log(`- ${o.who}: ${L(o.line)}\n  → ${x.items[o.item]}`)), console.log(`- 並ぶ品: ${x.items.join("、")}`);
  if (x.type === "story") { x.lines.forEach((l, i) => console.log(`${i === x.stop ? `- （ここで止めて質問: ${x.ask} **${x.opts[0]}** / ${x.opts.slice(1).join(" / ")}）\n` : ""}- ${L(l)}`)); }
  console.log("");
}
console.log("\n## 語の一覧に足す語\n"); NEW_WORDS.forEach((w) => console.log(`- ${w.w} ${w.py} ${w.ja}（${w.kind}、${w.hsk}級）`));
