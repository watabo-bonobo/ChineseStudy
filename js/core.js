// 熊猫 学習の土台（画面に依存しない部分）
// - ことばの記録（4段階: 出会った → わかる → 言える → 会話で使えた）
// - 次に出す日の計算と「なぜ今出たか」
// - 1回分の練習の組み立て（新しい語句と復習の上限つき）
// - Claudeに渡す会話の準備文と、Claudeから戻す「使えた語句」の読み取り
// 数値（1回の新しい語句数、復習の上限、間隔）は PARAMS にまとめ、調査結果で差し替える。
(function (root) {
  "use strict";
  const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;

  // 数値は調査担当の学習設計（2026-12-28）による。間隔の日数は研究からの直接の値ではなく設計上の判断。
  const PARAMS = {
    minutes: 15,          // 1日の目安
    newPerSession: 5,     // 1回に初めて出す語句の数
    reviewSec: 300,       // 復習にかける時間の目安（5分）
    secPerReview: 20,     // 復習1問の見積もり
    maxReview: 15,        // 1回の復習の上限（5分）。休んだ後もたまった分を一度に出さず、残りは次の日へ
    secPerNew: 120,       // 新しい語句1つの見積もり（音→意味→漢字→例文）
    // 正解したときの次の間隔。b=1 で1日後、2で4日後、3で12日後（ここで「覚えた」）、4で35日後の確認、5で終わり
    gaps: [0, 1 * DAY, 4 * DAY, 12 * DAY, 35 * DAY],
    learnedBox: 3,        // 日を変えて3回正解で「覚えた」
    doneBox: 5,           // 35日後の確認に正解したら終わり（もう出さない）
  };

  const STAGE = ["出会った", "わかる", "言える", "会話で使えた"];
  const STAGE_SHORT = ["出会った", "わかる", "言える", "使えた"];
  // 問題の種類が確かめる力: 0=見た/聞いただけ 1=わかる(意味・聞き取り) 2=言える(並べる・言う・つなぐ)
  const SKILL = { meet: 0, hear: 1, meaning: 1, link: 2, order: 2, say: 2 };

  const now = () => Date.now();
  // 日付の区切りは端末の時刻で午前4時（夜遅くの練習を前の日に数える）
  const dayOf = (t) => { const d = new Date(t - 4 * HOUR); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
  // n 日後の区切り（午前4時）。毎晩同じ時刻に開けば、「明日」の語は翌日に必ず出る
  const dayStart = (t, n) => { const d = new Date(t - 4 * HOUR); d.setDate(d.getDate() + (n || 0)); d.setHours(4, 0, 0, 0); return d.getTime(); };
  const nextDay = (t) => dayStart(t, 1);
  const NEVER = 8.64e15; // 「もう出さない」。Infinity は保存すると null になるので使わない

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
      if (!rec[k]) rec[k] = { st: 0, b: 0, due: t, n: 0, t, first: t, lapse: 0 };
      save(); return rec[k];
    }
    // g: 0 だめ / 1 あやしい / 2 できた。skill: SKILL のどれか
    // ・同じ日にもう正解している語句は、間隔を進めない（その日の2回目以降の正解は数えない）
    // ・間違えたら1段だけ戻し、翌日もう一度
    function grade(k, g, skill, t) {
      t = t || now();
      const r = rec[k] || meet(k, t);
      const lv = SKILL[skill] == null ? 1 : SKILL[skill];
      // その日にもう正解した語、またはその日に間違えた語は、正解しても箱と次の日を変えない
      const sameDay = (r.ok && dayOf(r.ok) === dayOf(t)) || (r.miss && dayOf(r.miss) === dayOf(t));
      r.n = (r.n || 0) + 1; r.g = g; r.t = t;
      if (g === 2) {
        if (lv > (r.st || 0)) r.st = lv;
        if (!sameDay) {
          r.b = Math.min((r.b || 0) + 1, PARAMS.doneBox);
          r.ok = t;
          r.due = r.b >= PARAMS.doneBox ? NEVER : dayStart(t, jitterDays(PARAMS.gaps[r.b] / DAY, k));
        }
      } else {
        const firstMiss = !(r.miss && dayOf(r.miss) === dayOf(t));
        if (g === 0 && firstMiss) {
          if ((r.b || 0) >= PARAMS.learnedBox) r.lapse = (r.lapse || 0) + 1;
          r.b = Math.max(0, (r.b || 0) - 1);   // 1日に何度間違えても1段だけ
        }
        r.miss = t; delete r.known;
        r.due = nextDay(t);
      }
      save(); return r;
    }
    // 会話で使えた → 復習1回分の正解として数える（同じ日に重ねては数えない）
    function used(k, t) {
      t = t || now();
      const r = rec[k] || meet(k, t);
      r.used = (r.used || 0) + 1;
      grade(k, 2, "say", t);
      r.st = 3; save(); return r;
    }
    // はじめの実力確認で「知っている」とした語句は、学習の列に入れず、35日後の確認だけに回す
    function known(k, t) {
      t = t || now();
      const r = rec[k] || meet(k, t);
      r.b = PARAMS.doneBox - 1; r.st = Math.max(r.st || 0, 1); r.due = dayStart(t, PARAMS.gaps[PARAMS.doneBox - 1] / DAY); r.known = 1; r.n = r.n || 1; r.ok = t;
      save(); return r;
    }
    function setOff(k, off) {
      const r = rec[k] || meet(k);
      if (off) r.off = 1; else delete r.off;
      save(); return r;
    }
    return { all: () => rec, get, meet, grade, used, known, setOff, save,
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
      const b = [0, 1, 2, 2, 3, 4][Math.max(0, Math.min(5, v.b || 0))]; // 前の間隔（10分,1,3,7,16,40日）を新しい箱へ
      out[k] = { st, b, due: v.due || now(), n: v.n || 0, g: v.g, t: v.t || now(), first: v.t || now(), lapse: 0 };
    }
    return out;
  }

  // 同じ日に復習がかたまらないよう、4日以上の間隔だけ語句ごとに日をずらす（±10%、毎回同じずれ）
  function jitterDays(days, k) {
    if (days < 4) return Math.round(days);
    let h = 0; for (const c of String(k)) h = (h * 31 + c.charCodeAt(0)) | 0;
    return Math.max(1, Math.round(days * (0.9 + ((h >>> 0) % 21) / 100)));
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
    if ((r.b || 0) >= 4) return "覚えた語句の最後の確認（" + since + "以来）";
    if ((r.b || 0) === 3) return since + "にできた。間をあけても覚えているか確かめ";
    return since + "にできた。忘れかけのころなので";
  }

  /* ---------------- 次の日 ---------------- */
  function nextLabel(due, t) {
    t = t || now();
    if (due == null || due >= NEVER) return "もう出ません";
    const days = Math.round((dayStart(due) - dayStart(t)) / DAY); // 夏時間でもずれないよう丸める
    if (days <= 0) return "今日";
    if (days === 1) return "明日";
    if (days < 7) return days + "日後";
    const dt = new Date(due - 4 * HOUR);
    return (dt.getMonth() + 1) + "月" + dt.getDate() + "日";
  }

  /* ---------------- 1回分の組み立て ---------------- */
  // items: 学ぶ順に並んだ { key, ... }（順番は呼ぶ側が決める）
  // 復習は飛ばさない。復習が5分を超える日は、そのぶん新しい語句を減らす。
  // それでも1回の時間（15分）に入りきらない復習だけ、次の回に回す。
  // 返り値: { review:[{key,why}], fresh:[key], later, minutes }
  function plan(records, items, opt) {
    opt = Object.assign({}, PARAMS, opt || {});
    const t = opt.now || now(), rec = records.all(), today = dayOf(t);
    const seen = new Set(Object.keys(rec));
    const due = items.filter((it) => {
      const r = rec[it.key];
      return r && !r.off && (r.b || 0) < opt.doneBox && r.n > 0 && r.due != null && r.due <= t && !(r.ok && dayOf(r.ok) === today && r.g === 2);
    }).sort((a, b) => ((rec[a.key].g === 0) ? -1 : 0) - ((rec[b.key].g === 0) ? -1 : 0) || rec[a.key].due - rec[b.key].due);
    const budget = opt.minutes * 60;
    const maxReview = Math.min(opt.maxReview, Math.floor(budget / opt.secPerReview));
    const review = due.slice(0, maxReview).map((it) => ({ key: it.key, why: why(rec[it.key], t) }));
    const later = due.length - review.length;
    const reviewTime = review.length * opt.secPerReview;
    const over = Math.max(0, reviewTime - opt.reviewSec);
    let room = Math.max(0, Math.min(opt.newPerSession, Math.floor((budget - opt.reviewSec - over) / opt.secPerNew)));
    // 復習が次の日へ回っている間は、新しい語句を減らす（たまった分が先。たまりが多い日は新しい語句なし）
    if (later > 0) room = Math.max(later > 30 ? 0 : Math.min(1, room), room - Math.ceil(later / 5));
    // 出会っただけで練習していない語句（meet だけ）も「新しい語句」として扱う
    const fresh = items.filter((it) => !seen.has(it.key) || (rec[it.key].n === 0 && !rec[it.key].known && !rec[it.key].off)).slice(0, room).map((it) => it.key);
    return { review, fresh, later,
      minutes: Math.round((reviewTime + fresh.length * opt.secPerNew) / 60) };
  }

  // 実力の数え方（段階ごとの語数）
  function tally(records, items) {
    const rec = records.all(), c = [0, 0, 0, 0];
    let notYet = 0, learned = 0, done = 0;
    items.forEach((it) => {
      const r = rec[it.key];
      if (!r || !r.n && !r.known) { notYet++; return; }
      c[r.st || 0]++;
      if ((r.b || 0) >= PARAMS.learnedBox) learned++;
      if ((r.b || 0) >= PARAMS.doneBox) done++;
    });
    return { stage: c, learned, done, notYet, total: items.length };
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

  root.XMCore = { dayOf, dayStart, nextDay, NEVER, PARAMS, STAGE, STAGE_SHORT, SKILL, DAY, HOUR, MIN, Records, migrateOld, why, nextLabel, plan, tally, prepText, parseUsed, jitterDays };
})(typeof window !== "undefined" ? window : globalThis);
