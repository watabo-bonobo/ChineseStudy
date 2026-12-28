// 熊猫 学習の土台（画面に依存しない部分）
// - ことばの記録（4段階: 出会った → わかる → 言える → 会話で使えた）
// - 次に出す日の計算と「なぜ今出たか」
// - 1回分の練習の組み立て（新しい語句と復習の上限つき）
// - Claudeに渡す会話の準備文と、Claudeから戻す「使えた語句」の読み取り
// 数値（1回の新しい語句数、復習の上限、間隔）は PARAMS にまとめ、調査結果で差し替える。
(function (root) {
  "use strict";
  const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;

  const PARAMS = {
    newPerSession: 5,     // 1回に初めて出す語句の数
    reviewCap: 8,         // 1回に出す復習の上限（たまっていても増やさない）
    sessionMax: 12,       // 1回の問題数の上限
    // 成功したときの次の間隔（box ごと）。box 0 は同じ回の中でもう一度
    gaps: [10 * MIN, 1 * DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY, 80 * DAY],
    unsureGap: 12 * HOUR, // あやしかったとき
    retireBox: 6,         // ここまで来たら「もう十分」として出す頻度を最小に
  };

  const STAGE = ["出会った", "わかる", "言える", "会話で使えた"];
  const STAGE_SHORT = ["出会った", "わかる", "言える", "使えた"];
  // 問題の種類が確かめる力: 0=見た/聞いただけ 1=わかる(意味・聞き取り) 2=言える(並べる・言う・つなぐ)
  const SKILL = { meet: 0, hear: 1, meaning: 1, link: 2, order: 2, say: 2 };

  const now = () => Date.now();

  /* ---------------- 記録 ---------------- */
  // rec[key] = { st, b, due, n, g, t, first, lapse, off, used }
  //  st 段階(0-3)  b 間隔の箱  due 次に出す時刻  n 回数  g 最後の結果(0/1/2)
  //  t 最後に出た時刻  first 初めて出会った時刻  lapse 忘れた回数
  //  off 「もう出さなくていい」  used 会話で使えた回数
  function Records(storage, name) {
    const KEY = name || "rec";
    let rec = storage.get(KEY, null);
    if (!rec) rec = migrateOld(storage.get("prog", {}));
    const save = () => storage.set(KEY, rec);
    const get = (k) => rec[k];

    function meet(k, t) {
      t = t || now();
      if (!rec[k]) rec[k] = { st: 0, b: 0, due: t + PARAMS.gaps[0], n: 0, t, first: t, lapse: 0 };
      save(); return rec[k];
    }
    // g: 0 だめ / 1 あやしい / 2 できた。skill: SKILL のどれか
    function grade(k, g, skill, t) {
      t = t || now();
      const r = rec[k] || meet(k, t);
      const lv = SKILL[skill] == null ? 1 : SKILL[skill];
      r.n = (r.n || 0) + 1; r.g = g; r.t = t;
      if (g === 2) {
        r.b = Math.min((r.b || 0) + 1, PARAMS.gaps.length - 1);
        r.due = t + jitter(PARAMS.gaps[r.b], k);
        if (lv > (r.st || 0)) r.st = lv;
      } else if (g === 1) {
        r.b = Math.max(1, Math.min(r.b || 0, 2));
        r.due = t + PARAMS.unsureGap;
      } else {
        if ((r.b || 0) >= 2) r.lapse = (r.lapse || 0) + 1;
        r.b = 0; r.due = t + PARAMS.gaps[0];
      }
      save(); return r;
    }
    function used(k, t) {
      t = t || now();
      const r = rec[k] || meet(k, t);
      r.used = (r.used || 0) + 1; r.st = 3; r.t = t;
      // 会話で使えたなら、しばらく出さなくてよい
      r.b = Math.max(r.b || 0, 3); r.due = Math.max(r.due || 0, t + PARAMS.gaps[r.b]);
      save(); return r;
    }
    function setOff(k, off) {
      const r = rec[k] || meet(k);
      if (off) r.off = 1; else delete r.off;
      save(); return r;
    }
    return { all: () => rec, get, meet, grade, used, setOff, save,
      replace(next) { rec = next; save(); } };
  }

  // 前の版の記録（prog: { "w:还是": {b,n,t,g,due} , "s:…", "l:…" }）から語句の分を引き継ぐ
  function migrateOld(prog) {
    const out = {};
    for (const [k, v] of Object.entries(prog || {})) {
      if (!v || typeof v !== "object") continue;
      const st = k.startsWith("w:") ? (v.g === 2 ? (v.b >= 2 ? 2 : 1) : 0)
               : k.startsWith("s:") ? (v.g === 2 ? 2 : 0)
               : (v.g === 2 ? 1 : 0);
      out[k] = { st, b: v.b || 0, due: v.due || now(), n: v.n || 0, g: v.g, t: v.t || now(), first: v.t || now(), lapse: 0 };
    }
    return out;
  }

  // 同じ日に復習がかたまらないよう、間隔を語句ごとに少しずらす（±10%、毎回同じずれ）
  function jitter(ms, k) {
    if (ms < DAY) return ms;
    let h = 0; for (const c of String(k)) h = (h * 31 + c.charCodeAt(0)) | 0;
    return Math.round(ms * (0.9 + ((h >>> 0) % 21) / 100));
  }

  /* ---------------- なぜ今出たか ---------------- */
  function ago(ms) {
    if (ms < HOUR) return "さっき";
    if (ms < DAY) return Math.round(ms / HOUR) + "時間前";
    const d = Math.round(ms / DAY);
    if (d < 14) return d + "日前";
    if (d < 60) return Math.round(d / 7) + "週間前";
    if (d > 365) return "だいぶ前";
    return Math.round(d / 30) + "か月前";
  }
  function why(r, t) {
    t = t || now();
    if (!r || !r.n) return "初めての語句";
    const since = ago(t - (r.t || t));
    if (r.g === 0) return since + "に出てこなかったので、もう一度";
    if (r.g === 1) return since + "はあやしかったので、確かめ";
    if ((r.b || 0) >= 4) return since + "に言えた。間をあけても覚えているか確かめ";
    return since + "にできた。忘れかけのころなので";
  }

  /* ---------------- 次の日 ---------------- */
  function nextLabel(due, t) {
    t = t || now();
    const d0 = new Date(t); d0.setHours(0, 0, 0, 0);
    const days = Math.floor((due - d0.getTime()) / DAY);
    if (days <= 0) return "今日";
    if (days === 1) return "明日";
    if (days < 7) return days + "日後";
    const dt = new Date(due);
    return (dt.getMonth() + 1) + "月" + dt.getDate() + "日";
  }

  /* ---------------- 1回分の組み立て ---------------- */
  // items: 学ぶ順に並んだ { key, ... }（順番は呼ぶ側が決める＝調査結果を反映する場所）
  // 返り値: { review:[{key,why}], fresh:[key], later: たまっているが今回は出さない数 }
  function plan(records, items, opt) {
    opt = Object.assign({}, PARAMS, opt || {});
    const t = opt.now || now(), rec = records.all();
    const known = new Set(Object.keys(rec));
    const due = items.filter((it) => { const r = rec[it.key]; return r && !r.off && r.due <= t; })
      // 忘れた語句 → 期限を大きく過ぎた語句 の順
      .sort((a, b) => (rec[a.key].g === 0 ? -1 : 0) - (rec[b.key].g === 0 ? -1 : 0) || rec[a.key].due - rec[b.key].due);
    const review = due.slice(0, Math.min(opt.reviewCap, opt.sessionMax)).map((it) => ({ key: it.key, why: why(rec[it.key], t) }));
    const room = Math.max(0, Math.min(opt.newPerSession, opt.sessionMax - review.length));
    const fresh = items.filter((it) => !known.has(it.key)).slice(0, room).map((it) => it.key);
    return { review, fresh, later: Math.max(0, due.length - review.length) };
  }

  // 実力の数え方（段階ごとの語数）
  function tally(records, items) {
    const rec = records.all(), c = [0, 0, 0, 0], none = { n: 0 };
    items.forEach((it) => { const r = rec[it.key]; if (r) c[r.st || 0]++; else none.n++; });
    return { stage: c, notYet: none.n, total: items.length };
  }

  /* ---------------- Claudeとの会話 ---------------- */
  // 準備文: Claudeアプリのチャットに貼る。words: [{w,py,ja}]、scene: {title, setting}
  function prepText(o) {
    const ws = (o.words || []).slice(0, 8);
    const lines = [
      "中国語の会話練習の相手をしてください。私は日本人で、中国語を学んで7か月ほど、HSK2〜3級です。HSK4級の範囲ですらすら話せるようになりたいです。",
      "",
      "場面: " + (o.scene ? o.scene.title + (o.scene.setting ? "（" + o.scene.setting + "）" : "") : "上海での夜の世間話"),
      "あなたの役: " + (o.role || "上海に住む中国人の友人。落ち着いた話し方"),
      "",
      "進め方:",
      "・あなたが中国語で話しかけて始めてください。1回の発言は1〜2文、HSK4級までの語で。",
      "・各発言の下に、ピンインと日本語訳を小さく添えてください。",
      "・私の返事が流れに合っていれば、そのまま会話を続けてください。",
      "・もっと自然な言い方があるときだけ、続ける前に「もっと自然に：」として1つだけ短く日本語で教えてください。間違いを全部直す必要はありません。",
      "・10往復くらいで、自然に会話を締めてください。",
    ];
    if (ws.length) {
      lines.push("", "今日練習した語句（私が使えたら嬉しいです。無理に出さなくて大丈夫です）:");
      ws.forEach((w) => lines.push("・" + w.w + "（" + w.py + "）" + (w.ja ? " " + w.ja.replace(/^（[^）]*）/, "").split(/[。「]/)[0] : "")));
      lines.push("", "会話が終わったら、上の語句のうち私が正しく使えたものだけを、次の1行の形で書いてください（アプリに記録します）:",
        "熊猫:语句1、语句2　← この形で、使えた語句を「、」で区切って（なければ「熊猫:なし」）");
    }
    return lines.join("\n");
  }
  // Claudeの返事から「熊猫:语1、语2」の行を探し、知っている語句だけを返す
  function parseUsed(text, knownWords) {
    const set = new Set(knownWords || []);
    const out = [];
    const re = /熊猫\s*[:：]\s*([^\n←]+)/g; let m;
    while ((m = re.exec(String(text || "")))) {
      m[1].split(/[、，,\s／/]+/).map((s) => s.trim()).filter(Boolean).forEach((w) => {
        if ((!set.size || set.has(w)) && !out.includes(w)) out.push(w);
      });
    }
    return out;
  }

  root.XMCore = { PARAMS, STAGE, STAGE_SHORT, SKILL, DAY, HOUR, MIN, Records, migrateOld, why, nextLabel, plan, tally, prepText, parseUsed, jitter };
})(typeof window !== "undefined" ? window : globalThis);
