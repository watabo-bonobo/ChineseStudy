/* 熊猫 基礎練習の「出し方」。画面には依存しない。
 *
 * 何をいつ復習するかは js/core.js（XMCore.plan）が決め、ここは「どの形で出すか」だけを決める:
 *  - 戻ってきた語は、前回と違う種類・違う文で出す
 *  - 同じ種類を続けて出さない。1回の中で同じ問題は出さない
 *  - 途中に、本人が次の練習を選ぶ場所を入れる
 *  - 最後は必ず「ひと話」（できた・できなかったに関係なく聞ける）
 */
(function (root) {
  "use strict";
  // 種類 → 学習記録に渡す力（XMCore.SKILL の名前）。null の種類は記録を上げ下げしない（出会うだけ）
  const TYPES = {
    guess:  { name: "見当をつける",   skill: null },
    next:   { name: "続きはどっち",   skill: "hear" },
    stance: { name: "本音はどっち",   skill: "link" },
    grow:   { name: "文を育てる",     skill: "order" },
    trim:   { name: "すっきり言う",   skill: "link" },
    reply:  { name: "あいづちを打つ", skill: null },
    table:  { name: "注文を聞く",     skill: null },
    cloze:  { name: "どの語が聞こえた", skill: "hear" },
    catch:  { name: "何と言った",     skill: "meaning" },
    say:    { name: "言ってみる",     skill: "say" },
    spot:   { name: "まちがい探し",   skill: "hear" },
    pair:   { name: "どちらの声",     skill: "meaning" },
    tone:   { name: "音の形",         skill: null },
    story:  { name: "今夜のひと話",   skill: null }
  };
  // 復習に使える種類。最初の復習（まだ1回しか思い出していない語）はやさしい形だけ
  // cloze・catch・say は、録音のある例文からどの語にも作れる。専用の練習がない語も、この3つで形が変わる
  // spot（音と違う語を文から見つける）と pair（日本語に合う声を2つから選ぶ）は、画面がある時だけ create の kinds に入れて使う
  const REVIEW = ["next", "stance", "trim", "grow", "cloze", "catch", "say", "spot", "pair"], REVIEW_EASY = ["next", "cloze", "catch", "spot", "pair"];
  const BASE = ["cloze", "catch", "say"];
  // 意味が近く、同じ問題の選択肢に並べない組
  const NEAR = [["不过", "但是", "可是", "虽然…但是…", "是…，不过", "只是"], ["比如", "比如说"], ["还好", "还行"], ["差点儿", "差一点儿就"], ["决定", "定"], ["刚", "刚才"], ["因为", "是因为"], ["所以", "所以才"], ["一边…一边…", "边…边…"], ["恭喜", "加油"]];
  const near = (a, b) => NEAR.some((g) => g.includes(a) && g.includes(b));

  const parts = (w) => String(w).split(/[…，]+/).filter(Boolean);
  // 文の中で語が入っている範囲 [[始,終]…]。入っていない・2回以上出る語は null（穴にすると答えが見えるため）
  function spans(zh, w) {
    const out = []; let i = 0;
    for (const p of parts(w)) {
      const j = zh.indexOf(p, i);
      if (j < 0) return null;
      out.push([j, j + p.length]); i = j + p.length;
    }
    const first = parts(w)[0];
    if (parts(w).length === 1 && zh.split(first).length > 2) return null;
    return out;
  }

  // 文を語に分ける。ピンインの区切りに漢字を合わせる。字数が合わない文は null
  const SYL = /(?:[zcs]h|[bpmfdtnlgkhjqxrzcsyw])?(?:iang|iong|uang|ueng|ang|eng|ing|ong|iao|ian|uai|uan|üan|ai|ei|ao|ou|an|en|in|un|ün|er|ia|ie|iu|ua|uo|ui|ue|üe|a|o|e|i|u|ü)(?![aeiouü]*[\u0300-\u036f])/g;
  function tokens(zh, py) {
    const bare = (x) => x.normalize("NFD").replace(/[\u0304\u0301\u030c\u0300]/g, "").normalize("NFC").toLowerCase();
    const out = []; let i = 0;
    const skip = () => { while (i < zh.length && !/[\u3400-\u9fff]/.test(zh[i])) i++; };
    for (const w of String(py).split(/\s+/)) {
      const p = bare(w).replace(/[^a-zü'’]/g, ""); if (!p) continue;
      let n = p.split(/['’]/).reduce((k, x) => k + (x.match(SYL) || []).length, 0);
      skip(); if (!n) return null;
      const from = i;
      while (n > 0) { if (!/[\u3400-\u9fff]/.test(zh[i] || "")) return null; if (!(zh[i] === "儿" && i > from && /r$|r[^aeiouü]/.test(p) && !/er/.test(p.slice(0, 2)))) n--; i++; }
      if (zh[i] === "儿" && /r$/.test(p) && !/^(er|.*[^a-zü]er)$/.test(p)) i++;
      out.push([from, i]);
    }
    skip(); return i === zh.length ? out : null;
  }

  /* data: { kinds（使える画面のある追加の種類。例 ["spot","pair"]）, practice, words: [{w,py,ja,kind,ex}], hasAudio(zh), skipEx: Set("語|文")（意味と合わない例文） } */
  function create(data, rng) {
    rng = rng || Math.random;
    const P = data.practice, BY = new Map(P.map((x) => [x.id, x]));
    const WORDS = data.words, W = new Map(WORDS.map((w) => [w.w, w]));
    const hasAudio = data.hasAudio || (() => true), skipEx = data.skipEx || new Set();
    const GENERIC = BASE.concat(data.kinds || []);
    const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

    // 練習の中の、録音のある完全な文
    const LINES = [];
    P.forEach((x) => {
      const put = (l) => LINES.push([l[0], l[1], l[2], x.id]);
      if (x.type === "guess") put(x.line);
      if (x.type === "next") x.ways.forEach((v) => put([v.head[0] + v.end[0], v.head[1] + " " + v.end[1], v.ja]));
      if (x.type === "stance") { put(x.a.line); put(x.b.line); }
      if (x.type === "trim") put(x.long);
      if (x.type === "grow") put(x.steps[x.steps.length - 1].line);
      if (x.type === "reply") x.r.filter((r) => r.ok).forEach((r) => { put(r.line); put(r.back); });
      if (x.type === "table") x.orders.forEach((o) => put(o.line));
    });

    const uid = (c) => c.id + (c.v == null ? "" : "#" + c.v);
    function clozes(w) {
      const e = W.get(w); if (!e || parts(w).length > 2) return [];
      const seen = new Set(), out = [];
      // 文字の一致だけだと、別の語の一部（特别の别）や別の意味（喝多了 と ずっとの多了）を拾うので、その語を受け持つ練習の文と、その語の例文だけ
      const lines = LINES.filter((l) => (BY.get(l[3]).words || []).includes(w));
      lines.concat((e.ex || []).filter(Array.isArray)).forEach((l) => {
        if (seen.has(l[0]) || !hasAudio(l[0]) || skipEx.has(w + "|" + l[0]) || l[0].length < 6) return;
        const at = spans(l[0], w); if (!at) return;
        seen.add(l[0]); out.push({ type: "cloze", id: "cloze:" + w + ":" + l[0], words: [w], target: w, line: l, at });
      });
      return out;
    }
    function foils(card) { // 聞こえる語の、ほかの選択肢2つ
      const e = W.get(card.target), n = parts(e.w).length;
      const ok = (x) => x.w !== e.w && !near(x.w, e.w) && !parts(x.w).some((p) => card.line[0].includes(p));
      const same = shuffle(WORDS.filter((x) => ok(x) && x.kind === e.kind && parts(x.w).length === n && Math.abs(x.w.length - e.w.length) <= 1)).sort((a, b) => (a.w.length === e.w.length ? 0 : 1) - (b.w.length === e.w.length ? 0 : 1));
      const rest = shuffle(WORDS.filter((x) => ok(x) && parts(x.w).length === n && !same.includes(x)));
      return same.concat(rest).slice(0, 2).map((x) => x.w);
    }
    // 聞いた文の意味の、ほかの選択肢2つ。同じ練習・同じ場面の文は、言い換えのことがあるので使わない
    function meanings(card) {
      const me = card.line, n = me[2].length;
      const c = shuffle(LINES.concat(WORDS.flatMap((w) => (w.ex || []).filter(Array.isArray)))).filter((l) => l[2] !== me[2] && l[3] !== me[3] && !card.at.some(([a, b]) => l[0].includes(me[0].slice(a, b))));
      const out = [], far = (l) => Math.round(Math.abs(l[2].length - n) / 5);
      c.sort((a, b) => far(a) - far(b)).some((l) => { if (!out.some((o) => o[3] === l[3])) out.push(l); return out.length === 2; });
      return out.map((l) => l[2]);
    }
    // 語のつながりの表。例文の中で実際に隣り合う語の組（文や句の端は ^）。まちがい探しの替え玉を、前後につながる語から選ぶため
    let pairs = null;
    function linked() {
      if (pairs) return pairs;
      pairs = new Map(); const add = (k) => pairs.set(k, (pairs.get(k) || 0) + 1), seen = new Set();
      LINES.concat(WORDS.flatMap((w) => (w.ex || []).filter(Array.isArray))).forEach((l) => {
        const tk = !seen.has(l[0]) && tokens(l[0], l[1]); if (!tk) return;
        seen.add(l[0]);
        tk.forEach(([a, b], i) => { const t = l[0].slice(a, b), p = tk[i - 1], n = tk[i + 1]; add((p && p[1] === a ? l[0].slice(p[0], p[1]) : "^") + "|" + t); if (!n || n[0] !== b) add(t + "|^"); });
      });
      return pairs;
    }
    // 替え玉の語。品詞が同じで級が近く、前の語とも後の語とも続く例がある語の中から、つながりの多いものを選ぶ。
    // なければ null（文がおかしくなって、聞かなくても当たる問題は出さない）。2つで1組の語も、替えると文がくずれるので使わない
    const PLAIN = new Set(["是", "有", "给", "在", "能", "被", "要", "来", "去", "说", "就", "都", "也", "还"]); // どこにでも続くので、替え玉にすると文がくずれやすい語
    function decoy(card, tk) {
      const e = W.get(card.target), z = card.line[0], ps = parts(card.target);
      if (ps.length > 1) return null;
      const [a, b] = card.at[0], i = tk.findIndex((t) => t[0] === a && t[1] === b); if (i < 0) return null;
      const p = tk[i - 1], n = tk[i + 1], L = linked(), pos = (x) => String(x.pos || x.kind).split("・")[0];
      const before = p && p[1] === a ? z.slice(p[0], p[1]) : "^", after = n && n[0] === b ? z.slice(b, n[1]) : "^";
      if (before === "^" && after === "^") return null;
      const c = WORDS.filter((x) => x.w !== e.w && parts(x.w).length === 1 && pos(x) === pos(e) && !near(x.w, e.w) && !z.includes(x.w) && !e.w.includes(x.w) && !x.w.includes(e.w) && !PLAIN.has(x.w) && Math.abs((x.hsk || 4) - (e.hsk || 4)) <= 1 && L.has(before + "|" + x.w) && L.has(x.w + "|" + after))
        .map((x) => [x.w, Math.min(before === "^" ? 9 : L.get(before + "|" + x.w), after === "^" ? 9 : L.get(x.w + "|" + after))]).sort((a, b) => b[1] - a[1]).slice(0, 3);
      return c.length ? c[Math.floor(rng() * c.length)][0] : null;
    }
    // まちがい探し: 語を1つだけ別の語に替えた文を見せる。{ zh: 見せる文, cells: [{ t, hit }] }（hit が替えた所）
    function swapped(card) {
      const z = card.line[0], tk = tokens(z, card.line[1]); if (!tk) return null;
      const f = decoy(card, tk); if (!f) return null;
      const cells = []; let end = 0, k = 0;
      // 語の切れ目が替える所をまたぐ時は、替える所で切る
      const cuts = new Set([0, z.length]); tk.forEach(([a, b]) => { if (!card.at.some(([x, y]) => a > x && a < y)) cuts.add(a); if (!card.at.some(([x, y]) => b > x && b < y)) cuts.add(b); });
      card.at.forEach(([a, b]) => { cuts.add(a); cuts.add(b); });
      [...cuts].sort((a, b) => a - b).slice(1).forEach((c) => {
        const at = card.at.findIndex(([a]) => a === end), t = z.slice(end, c); end = c;
        if (at >= 0) { cells.push({ t: parts(f)[at], hit: true }); k++; }
        else if (/[\u3400-\u9fff]/.test(t)) cells.push({ t, hit: false });
        else if (cells.length) cells[cells.length - 1].t += t; else cells.push({ t, hit: false });
      });
      return k === card.at.length && cells.length >= 3 ? { zh: cells.map((c) => c.t).join(""), cells, foil: f } : null;
    }
    // 半分以上同じ字でできた文は、意味も似ていることがあるので並べない
    const alike = (a, b) => { const x = new Set(a), y = [...new Set(b)]; return y.filter((c) => /[\u3400-\u9fff]/.test(c) && x.has(c)).length * 2 >= Math.min(x.size, y.length); };
    // どちらの声: もう一方の声にする、意味の違う文（録音があるもの）
    function rival(card) {
      const me = card.line, n = me[0].length;
      const c = shuffle(LINES.concat(WORDS.flatMap((w) => (w.ex || []).filter(Array.isArray)))).filter((l) => l[2] !== me[2] && l[3] !== me[3] && l[0].length > 5 && hasAudio(l[0]) && !alike(l[0], me[0]) && !card.at.some(([a, b]) => l[0].includes(me[0].slice(a, b))));
      return c.sort((a, b) => Math.abs(a[0].length - n) - Math.abs(b[0].length - n))[0] || null;
    }
    // ある語を確かめられる、すべての出し方
    function forms(w) {
      const out = [];
      P.forEach((x) => {
        const k = x.words.indexOf(w); if (k < 0) return;
        if (x.type === "next") out.push({ type: "next", id: x.id, v: k, words: [w], target: w });
        else if (x.type === "stance") [0, 1].forEach((v) => out.push({ type: "stance", id: x.id, v, words: [w], target: w }));
        else if (x.type === "grow" || x.type === "trim") out.push({ type: x.type, id: x.id, words: x.words, target: w });
      });
      return out.concat(clozes(w).flatMap((c) => GENERIC.filter((t) => t !== "spot" || swapped(c)).map((t) => Object.assign({}, c, { type: t, id: t + c.id.slice(5) }))));
    }

    // hist = { i: { 問題: 最後に出た時刻 }, w: { 語: 最後の種類 } }（保存は呼ぶ側）
    function pickForm(w, hist, o) {
      o = o || {};
      const allow = o.easy ? REVIEW_EASY : REVIEW, used = o.used || new Set();
      let c = forms(w).filter((x) => allow.includes(x.type) && !used.has(x.id) && !(x.line && used.has(x.line[0])));
      const other = c.filter((x) => x.type !== hist.w[w]);
      if (other.length) c = other;
      // まだ見ていない問題 → いちばん前に見た問題 の順
      c = shuffle(c).sort((a, b) => (hist.i[uid(a)] || 0) - (hist.i[uid(b)] || 0));
      // 見ていない問題どうしなら、出番の少ない種類を先に
      const t0 = c.length ? (hist.i[uid(c[0])] || 0) : 0, top = c.filter((x) => (hist.i[uid(x)] || 0) === t0);
      // 専用の練習（続きはどっち・本音はどっち など）は、どの語にも作れる3つの形より3倍出やすくする
      const kinds = [...new Set(top.map((x) => x.type))].flatMap((t) => (GENERIC.includes(t) ? [t] : [t, t, t]));
      const kind = kinds[Math.floor(rng() * kinds.length)];
      return top.find((x) => x.type === kind) || null;
    }
    function meetCard(w) { const x = P.find((y) => y.type === "guess" && y.w === w); return x ? { type: "guess", id: x.id, words: [w], target: w } : null; }

    /* 1回分を組み立てる
     *  o.review: [{ w, why, n }]  o.fresh: [語]  o.hist  o.size: ひと話を除いた枚数の目安  o.story: 選んだひと話の id
     *  返り値: [{ type, id, v?, target?, words, why? } | { type:"choice", options:[card, card] } …, ひと話]  */
    function compose(o) {
      const hist = o.hist || { i: {}, w: {} }, size = o.size || 8, used = new Set();
      const take = (c) => { if (c) { used.add(c.id); if (c.line) used.add(c.line[0]); } return c; };
      const rev = (o.review || []).map((r) => { const c = take(pickForm(r.w, hist, { used, easy: (r.n || 0) <= 1 })); return c && Object.assign(c, { why: r.why, review: true }); }).filter(Boolean);
      // 新しい語: 見当をつけて出会い、少しあとに別の形で1回だけ思い出す（ここで初めて記録がつく）
      const fresh = (o.fresh || []).flatMap((w) => {
        const meet = take(meetCard(w)), check = take(pickForm(w, hist, { used, easy: true }));
        return [meet && Object.assign(meet, { fresh: true }), check && Object.assign(check, meet ? { check: true } : { fresh: true })].filter(Boolean);
      });
      const must = rev.concat(fresh);

      // 残りの枠: 本人が2つから選ぶ（1回に3か所まで。多すぎると選ぶのが負担になる）。まだ出ていない種類を優先
      const count = {}; must.forEach((c) => { count[c.type] = (count[c.type] || 0) + 1; });
      const pool = shuffle(P.filter((x) => !["guess", "story"].includes(x.type) && !used.has(x.id)).map((x) => {
        const n = x.type === "next" ? x.ways.length : x.type === "stance" ? 2 : 0;
        const vs = n ? shuffle([...Array(n).keys()]).sort((a, b) => (hist.i[x.id + "#" + a] || 0) - (hist.i[x.id + "#" + b] || 0)) : [undefined];
        const c = { type: x.type, id: x.id, words: x.words };
        if (n) { c.v = vs[0]; if (x.type === "next") { c.words = [x.words[c.v]]; c.target = c.words[0]; } }
        return c;
      })).sort((a, b) => (hist.i[uid(a)] || 0) - (hist.i[uid(b)] || 0));
      const picks = [];
      const next = (not) => {
        const best = pool.filter((c) => c.type !== not).sort((a, b) => (count[a.type] || 0) - (count[b.type] || 0))[0];
        if (best) { pool.splice(pool.indexOf(best), 1); count[best.type] = (count[best.type] || 0) + 1; }
        return best;
      };
      const free = Math.max(2, size - must.length);
      for (let i = 0; i < free; i++) { const a = next(null), b = a && i < 3 ? next(a.type) : null; if (a && b) picks.push({ type: "choice", options: [a, b] }); else if (a) picks.push(a); }

      // 並べ方: 同じ種類を続けない。出会いと思い出しは3枚以上あける。選ぶ場所は散らす。復習は前半に寄せる
      const cost = (l) => l.reduce((n, c, k) => {
        const p = l[k - 1];
        if (p && p.type === c.type) n += c.type === "choice" ? 6 : 10;
        if (c.type === "choice" && k === 0) n += 4;
        if (c.review && k > l.length / 2) n += 1;
        if (c.check) { const d = k - l.findIndex((x) => x.fresh && x.target === c.target); n += d < 0 ? 100 : d < 3 ? 6 : 0; }
        return n;
      }, 0);
      const all = must.concat(picks);
      let seq = shuffle(all), best = cost(seq);
      for (let i = 0; i < 400 && best > 0; i++) {
        const a = Math.floor(rng() * all.length), b = Math.floor(rng() * all.length), t = seq.slice();
        t.splice(b, 0, t.splice(a, 1)[0]);
        const c = cost(t); if (c <= best) { seq = t; best = c; }
      }
      const today = new Set(seq.flatMap((c) => c.words || []));
      const st = o.story ? BY.get(o.story) : stories(hist, today)[0];
      if (st) seq.push({ type: "story", id: st.id, words: st.words });
      return seq;
    }
    // ひと話の候補: 聞いていないもの → 今日の語が多く出るもの → 前に聞いたのが古いもの
    function stories(hist, today) {
      const hit = (s) => s.words.filter((w) => today && today.has(w)).length;
      return shuffle(P.filter((x) => x.type === "story")).sort((a, b) => (hist.i[a.id] || 0) - (hist.i[b.id] || 0) || hit(b) - hit(a));
    }
    // 出したことを記録する。会った語は、次に別の種類で出る
    function seen(hist, card, t) {
      hist.i[uid(card)] = t || Date.now();
      if (card.target) hist.w[card.target] = card.type;
      return hist;
    }
    return { TYPES, item: (id) => BY.get(id), word: (w) => W.get(w), forms, clozes, foils, meanings, swapped, rival, pickForm, meetCard, compose, stories, seen, uid };
  }

  /* 声調の形: 録音のある2文字の語から、聞き分けの問題を作る（取り違えやすい組: 2声と3声、1声と4声、1声と2声） */
  const MARK = { "\u0304": 1, "\u0301": 2, "\u030c": 3, "\u0300": 4 };
  const tonesOf = (py) => [...String(py).normalize("NFD")].filter((c) => MARK[c]).map((c) => MARK[c]);
  const SWAP = { 1: [4, 2], 2: [3, 1], 3: [2], 4: [1] };
  function toneItems(words, hasAudio) {
    return words.filter((w) => /^[\u4e00-\u9fff]{2}$/.test(w.w) && !/[不一]/.test(w.w) && hasAudio(w.w)).map((w) => {
      const t = tonesOf(w.py); if (t.length !== 2 || t.join("") === "33") return null; // 軽声と、3声が続いて変わる語は使わない
      const opts = [];
      [0, 1].forEach((k) => SWAP[t[k]].forEach((x) => { const f = t.slice(); f[k] = x; if (f.join("") !== "33" && !(f[1] === 3 && f[0] === 3)) opts.push(f); }));
      return { type: "tone", id: "o:" + w.w, w: w.w, py: w.py, ja: w.ja, tones: t, foils: opts, words: [w.w] };
    }).filter((x) => x && x.foils.length);
  }

  const api = { TYPES, create, spans, parts, near, tokens, tonesOf, toneItems };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.XMPractice = api;
})(typeof window !== "undefined" ? window : globalThis);
