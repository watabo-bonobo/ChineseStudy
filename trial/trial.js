/* 熊猫 新しい練習の試作。画面は仮。出題の決まりは js/practice-core.js、記録は js/core.js を使う */
{
  const A = window.TRIAL_AUDIO, C = window.XMCore, X = window.XMPractice, P = window.PRACTICE;
  const view = document.getElementById("view");
  const words = window.WORDS.concat(window.PRACTICE_WORDS);
  const E = X.create({ practice: P, words, hasAudio: (z) => !!A[z] });
  const TONES = X.toneItems(window.WORDS, (z) => !!A[z]);
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // 日本語の説明の中の「中国語」は簡体字の字形で
  const ja = (s) => esc(s).replace(/「([^「」ぁ-ゖァ-ヺー]*[\u3400-\u9fff][^「」ぁ-ゖァ-ヺー]*)」/g, '「<span lang="zh">$1</span>」');
  const zh = (s, cls) => `<span lang="zh" class="${cls || ""}">${esc(s)}</span>`;
  const KIND = {
    guess: "漢字を見る前に音を聞き、文脈から意味を当てる", next: "つなぎ言葉まで聞いて、続きを予想する", stance: "言う順番で、本音が逆になる",
    grow: "短い文に語を差し込んで伸ばす", trim: "長い文から、省ける語を消す", reply: "返し方で、相手の反応が変わる", table: "3人の注文を聞いて出す",
    cloze: "文の中から、その語を聞き取る", catch: "文字なしで聞いて、意味を選ぶ", say: "日本語から、その語を思い出して言う", tone: "声調を、線の形で聞き分ける", story: "オチのある短い話を聞く"
  };
  const ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>', go: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    man: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>'
  };
  const PANDA = '<svg class="panda" viewBox="0 0 64 64" aria-hidden="true" stroke="none"><circle cx="13.5" cy="15" r="8.5" fill="#1b1f2e"/><circle cx="50.5" cy="15" r="8.5" fill="#1b1f2e"/><ellipse cx="32" cy="35" rx="26" ry="23" fill="#fff" stroke="#1b1f2e" stroke-width="2.2"/><ellipse cx="21.5" cy="35" rx="6.3" ry="8" transform="rotate(32 21.5 35)" fill="#1b1f2e"/><ellipse cx="42.5" cy="35" rx="6.3" ry="8" transform="rotate(-32 42.5 35)" fill="#1b1f2e"/><path d="M19.6 36q3-3.6 6 0M38.4 36q3-3.6 6 0" fill="none" stroke="#fff" stroke-width="2"/><ellipse cx="32" cy="42" rx="3.2" ry="2.2" fill="#1b1f2e"/><path d="M28.8 45q3.2 4.6 6.4 0z" fill="#c4505f"/></svg>';

  /* ---------- 音 ---------- */
  const player = new Audio(); let buf = null, token = 0; const urls = {};
  const load = fetch("audio/practice.mp3").then((r) => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then((b) => { buf = b; }).catch(() => toast("音声を読み込めませんでした。開き直してみてください。"));
  function stop() { token++; player.pause(); document.querySelectorAll(".play.on").forEach((b) => b.classList.remove("on")); }
  async function play(z, btn) {
    stop(); const my = token;
    if (!A[z]) return false;
    if (!buf) await load;
    if (!buf || my !== token) return false;
    urls[z] = urls[z] || URL.createObjectURL(new Blob([buf.slice(A[z][0], A[z][0] + A[z][1])], { type: "audio/mpeg" }));
    if (btn) btn.classList.add("on");
    return new Promise((res) => {
      const end = (ok) => { if (btn) btn.classList.remove("on"); res(ok && my === token); };
      player.onended = () => end(true); player.onerror = () => end(false); player.onpause = () => { if (my !== token) end(false); };
      player.src = urls[z]; player.play().catch(() => end(false));
    });
  }
  let tt; function toast(m) { let e = document.getElementById("toast"); if (!e) { e = document.createElement("div"); e.id = "toast"; e.setAttribute("role", "status"); document.body.append(e); } e.textContent = m; e.hidden = false; clearTimeout(tt); tt = setTimeout(() => { e.hidden = true; }, 3500); }

  const $ = (s, r) => (r || view).querySelector(s), $$ = (s, r) => [...(r || view).querySelectorAll(s)];
  const playBtn = (z, label) => `<button class="play" data-z="${esc(z)}">${ICON.play}${label || "聞く"}</button>`;
  const roundBtn = (z) => `<button class="play round" data-z="${esc(z)}" aria-label="もう一度聞く">${ICON.play}</button>`;
  view.addEventListener("click", (e) => { const b = e.target.closest(".play[data-z]"); if (b) play(b.dataset.z, b); });
  const lineHtml = (l, html) => `<div class="big" lang="zh">${html || esc(l[0])}</div><div class="py">${esc(l[1])}</div><div class="muted">${ja(l[2])}</div>`;
  const mark = (z, w, cls) => { const at = X.spans(z, w); if (!at) return esc(z); let o = "", i = 0; at.forEach(([a, b]) => { o += esc(z.slice(i, a)) + `<span class="${cls || "c"}">${esc(z.slice(a, b))}</span>`; i = b; }); return o + esc(z.slice(i)); };

  /* ---------- 状態 ---------- */
  let S = null; // 進行中の1回
  const mem = { get: (k, d) => mem[k + "_"] || d, set: (k, v) => { mem[k + "_"] = v; } };
  let rec, hist, clock, day;
  function reset() { delete mem.rec_; rec = C.Records(mem); hist = { i: {}, w: {} }; clock = Date.now(); day = 0; }
  reset();

  /* ---------- はじめの画面 ---------- */
  function home() {
    stop(); S = null; window.scrollTo(0, 0);
    view.innerHTML = `<div class="home">${PANDA}<h1>新しい練習の試作</h1>
      <p>単語とつなぎ言葉を、毎回ちがう形で練習します。1回は7分ほどで、最後に短い話を1つ聞いて終わりです。</p>
      <button class="btn" id="go">1回分をためす</button>
      <p class="muted small">終わったあと「数日後の回」もためせます。戻ってくる語が、前と違う形になるのを見てください。見た目は仮です。</p>
      <div><h2>1つずつためす</h2><p class="muted small">気になるものだけでもどうぞ。</p></div>
      <div class="kinds">${Object.keys(KIND).map((k) => `<button data-k="${k}"><b>${E.TYPES[k].name}</b><span>${KIND[k]}</span>${ICON.go}</button>`).join("")}</div></div>`;
    $("#go").onclick = () => { reset(); topic(); };
    $$("[data-k]").forEach((b) => { b.onclick = () => single(b.dataset.k); });
  }
  function single(k) {
    let list;
    if (k === "tone") list = shuffle(TONES).slice(0, 6);
    else if (["cloze", "catch", "say"].includes(k)) list = shuffle(["难怪", "因为", "所以", "不过", "如果", "马上", "堵车", "厉害", "越…越…"].map((w) => shuffle(E.forms(w).filter((f) => f.type === k))[0]).filter(Boolean)).slice(0, 5);
    else list = shuffle(P.filter((x) => x.type === k)).slice(0, 7).map((x) => ({ type: k, id: x.id, words: x.words, v: x.type === "next" ? Math.floor(Math.random() * x.ways.length) : x.type === "stance" ? Math.floor(Math.random() * 2) : undefined }));
    start(list.map((c) => (c.type === "next" ? Object.assign(c, { target: c.words[c.v] }) : c)), { single: k });
  }
  // 1回の始めに、最後に聞く話を選ぶ
  function topic() {
    const two = E.stories(hist, new Set()).slice(0, 2).map((x) => E.item(x.id));
    shell(0, 0); body(`<h2>最後に聞く話を、先に選んでください</h2><p class="muted">今日の練習には、その話に出る語が入ります。</p><div class="opts">${two.map((s, i) => `<button class="opt" data-i="${i}"><b>${esc(s.title)}</b></button>`).join("")}</div>`);
    $$(".opt").forEach((b) => { b.onclick = () => session(two[+b.dataset.i]); });
  }
  const FRESH = ["难怪", "堵车", "随便", "马上", "着急", "打折", "放心", "热闹", "麻烦", "顺便", "生气", "小心", "汤", "厉害", "新闻", "打包"];
  function session(story) {
    const all = rec.all();
    const plan = C.plan(rec, Object.keys(all).map((key) => ({ key })), { now: clock });
    const fresh = [...new Set(story.words.filter((w) => FRESH.includes(w)).concat(shuffle(FRESH)))].filter((w) => !all[w]).slice(0, plan.review.length > 3 ? 1 : day ? 2 : 3);
    const review = plan.review.map((r) => ({ w: r.key, why: r.why, n: all[r.key].n }));
    start(E.compose({ review, fresh, hist, size: 8, story: story.id }), {});
  }

  /* ---------- 進行 ---------- */
  function start(list, o) { S = Object.assign({ list, i: -1, met: new Map(), again: new Set() }, o); step(); }
  function shell(i, n) {
    window.scrollTo(0, 0);
    view.innerHTML = `<div class="top"><button class="x" id="quit" aria-label="やめて戻る">${ICON.x}</button><div class="bar" role="img" aria-label="${n ? `${n}枚中${i + 1}枚目` : ""}">${[...Array(n).keys()].map((k) => `<i class="${k <= i ? "on" : ""}"></i>`).join("")}</div></div><div class="card" id="card"></div>`;
    $("#quit").onclick = home;
  }
  function body(html) { $("#card").innerHTML = html; }
  function step() {
    stop(); S.i++;
    if (S.i >= S.list.length) return S.single ? doneSingle() : done();
    const c = S.list[S.i]; shell(S.i, S.list.length);
    if (c.type === "choice") return choose(c);
    draw(c);
  }
  function choose(c) {
    body(`<h2>次はどちらにしますか？</h2><div class="opts">${c.options.map((o, i) => `<button class="opt" data-i="${i}"><b>${E.TYPES[o.type].name}</b><br><span class="muted small">${KIND[o.type]}</span></button>`).join("")}</div>`);
    $$(".opt").forEach((b) => { b.onclick = () => { S.list[S.i] = c.options[+b.dataset.i]; draw(S.list[S.i]); }; });
  }
  function draw(c) {
    const item = E.item(c.id) || c;
    // 語を聞き取る・思い出す練習では、理由の行に答えの語を出さない
    const hide = ["cloze", "catch", "say"].includes(c.type);
    const why = c.why ? `<p class="why">${hide ? "この問題の語は、" : zh(c.target) + "　"}${esc(c.why)}${/ので$/.test(c.why) ? "、前と違う形で" : ""}。</p>` : c.retry ? `<p class="why">さっき迷った${hide ? "語" : zh(c.target)}を、別の文でもう一度だけ。</p>` : c.check ? `<p class="why">さっき出会った語が、1つ入っています。</p>` : "";
    body(`<div class="kind"><b>${E.TYPES[c.type].name}</b></div>${why}<div id="q" class="talk"></div><div id="after" class="note" aria-live="polite"></div><div class="tray" id="tray"></div>`);
    DRAW[c.type](item, c, (g) => finish(c, g));
  }
  // 1枚の終わり。g: 2 できた / 0 迷った / undefined 記録しない
  function finish(c, g) {
    const sk = E.TYPES[c.type].skill, key = c.target;
    if (!S.single) {
      E.seen(hist, c, clock);
      if (c.fresh) rec.meet(key, clock);
      if (key && sk && g != null) { rec.grade(key, g, sk, clock); if (g === 0) again(c); }
      (c.words || []).forEach((w) => S.met.set(w, true));
    }
    const last = S.i === S.list.length - 1;
    $("#tray").innerHTML = `<button class="btn" id="nx">${last ? (S.single ? "おわる" : "今日はここまで") : "次へ"}</button>`;
    $("#nx").onclick = step;
  }
  // 迷った語を、少しあとに別の文で1回だけ戻す。1回につき2語まで（残りは翌日。迷う日ほど長くなるのを防ぐ）
  function again(c) {
    const at = Math.min(S.i + 3, S.list.length - 1);
    if (S.again.has(c.target) || S.again.size >= 2 || at <= S.i + 1) return;
    const used = new Set(S.list.flatMap((x) => (x.options || [x]).flatMap((o) => [o.id, o.line && o.line[0]])));
    const near = [S.list[at - 1], S.list[at]].map((x) => x && x.type);
    let r = null; for (let k = 0; k < 8 && (!r || near.includes(r.type)); k++) r = E.pickForm(c.target, hist, { easy: true, used }) || r;
    S.again.add(c.target); if (r) S.list.splice(at, 0, Object.assign(r, { retry: true }));
  }
  const say = (html) => { $("#after").innerHTML = html; setTimeout(() => { const a = $("#after"); if (a && a.firstElementChild) a.firstElementChild.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, 60); };
  // 3択。最初の答えで記録し、間違えたらその場で正解を見せる
  function options(list, right, cb, isZh) {
    const el = document.createElement("div"); el.className = "opts";
    el.innerHTML = shuffle(list.map((x, i) => [x, i])).map(([x, i]) => `<button class="opt" data-i="${i}">${isZh ? zh(x[0]) + `<span class="py">${esc(x[1])}</span>` : ja(x)}</button>`).join("");
    $("#q").append(el);
    $$(".opt", el).forEach((b) => { b.onclick = () => { $$(".opt", el).forEach((o) => { o.disabled = true; if (+o.dataset.i === right) o.classList.add("yes"); }); if (+b.dataset.i !== right) b.classList.add("no"); cb(+b.dataset.i === right, +b.dataset.i); }; });
    return el;
  }

  /* ---------- 練習ごとの画面 ---------- */
  const DRAW = {
    guess(x, c, end) {
      $("#q").innerHTML = `<h2>まず、音だけ聞いてください</h2><div class="stage mid">${roundBtn(x.w)}<p class="muted small">どんな場面で使いそうか、想像しながら。</p></div>`;
      $("#tray").innerHTML = `<button class="btn" id="open">漢字と文を見る</button>`; play(x.w, $(".play"));
      $("#open").onclick = () => {
        $("#tray").innerHTML = "";
        $("#q").innerHTML = `<div class="stage"><div class="word hl" lang="zh">${esc(x.w)}</div><div class="py">${esc(x.py)}</div><div class="big" lang="zh">${mark(x.line[0], x.w, "hl")}</div>${playBtn(x.line[0], "文を聞く")}</div><h2>どういう意味だと思いますか？</h2>`;
        play(x.line[0], $(".play"));
        options(x.opts, 0, (ok) => { say(`<p><b class="r">${ok ? "そのとおり。" : `「${esc(x.opts[0])}」でした。`}</b></p><p>${esc(x.line[2])}</p><p>${ja(x.note)}</p>`); end(); });
      };
    },
    next(x, c, end) {
      const v = c.v || 0, way = x.ways[v], all = x.ways.map((w) => w.end).concat(x.extra || []), full = way.head[0] + way.end[0];
      $("#q").innerHTML = `<div class="stage">${playBtn(way.head[0], "前半を聞く")}<div class="big" lang="zh">${mark(way.head[0], x.words[v]).includes("span") ? mark(way.head[0], x.words[v]) : mark(way.head[0], way.c)}……</div><div class="py">${esc(way.head[1])}…</div></div><h2>この続きは、どれだと思いますか？</h2>`;
      play(way.head[0], $(".play"));
      options(all, v, (ok) => {
        play(full);
        say(`<p><b class="r">${ok ? "そう続きます。" : "続きはこうでした。"}</b></p><p>${esc(way.ja)}</p><p>${ja(way.why)}</p><p class="muted small">つなぎ言葉を替えると、続きも変わります。タップして聞けます。</p><div class="chips">${x.ways.map((w, i) => `<button class="chip ${i === v ? "on" : ""}" data-i="${i}" lang="zh">${esc(w.c)}</button>`).join("")}</div><div id="alt"></div>`);
        $$(".chip").forEach((b) => { b.onclick = () => { $$(".chip").forEach((o) => o.classList.toggle("on", o === b)); const w = x.ways[+b.dataset.i], f = w.head[0] + w.end[0]; $("#alt").innerHTML = `<div class="stage"><div class="big" lang="zh">${esc(f)}</div><div class="py">${esc(w.head[1] + " " + w.end[1])}</div><div class="muted">${esc(w.ja)}</div></div>`; play(f); }; });
        end(ok ? 2 : 0);
      }, true);
    },
    stance(x, c, end) {
      const me = c.v ? x.b : x.a, other = c.v ? x.a : x.b;
      $("#q").innerHTML = `<div class="stage">${playBtn(me.line[0])}<div class="big" lang="zh">${esc(me.line[0]).replace("虽然", '<span class="c">虽然</span>').replace("但是", '<span class="c">但是</span>')}</div><div class="py">${esc(me.line[1])}</div></div><h2>${esc(x.ask)}</h2>`;
      play(me.line[0], $(".play"));
      options([me.means, other.means], 0, (ok) => {
        say(`<p><b class="r">${ok ? "そう聞こえます。" : `「${esc(me.means)}」のほうです。`}</b></p><p>${esc(me.line[2])}本音は「<span lang="zh">但是</span>」のあとに出ます。</p><h2>では、「${esc(other.means)}」と伝えたい時は？ 先に言うほうを選んでください。</h2><div class="opts" id="flip"></div>`);
        const cut = other.line[0].replace(/^虽然|。$/g, "").split("，但是"); // [先, 後]
        $("#flip").innerHTML = shuffle([0, 1]).map((i) => `<button class="opt" data-i="${i}">${zh(cut[i])}</button>`).join("");
        $$("#flip .opt").forEach((b) => { b.onclick = () => { const good = b.dataset.i === "0"; $$("#flip .opt").forEach((o) => { o.disabled = true; o.classList.toggle("yes", o.dataset.i === "0"); }); if (!good) b.classList.add("no"); const d = document.createElement("div"); d.className = "stage"; d.innerHTML = lineHtml(other.line) + playBtn(other.line[0]); $("#after").append(d); play(other.line[0], $(".play", d)); d.scrollIntoView({ block: "nearest", behavior: "smooth" }); end(ok && good ? 2 : 0); }; });
      });
    },
    grow(x, c, end) {
      let toks = x.start.map((t) => t[0]), i = 0, miss = 0, wrongs = 0;
      $("#q").innerHTML = `<p class="muted">はじめ: ${esc(x.ja)}</p><div id="ask" class="talk"></div><div class="stage" id="st"></div>`;
      const show = (fresh) => {
        const s = x.steps[i];
        $("#st").innerHTML = `<div class="sent">${toks.map((t, k) => (s ? `<button class="slot" data-p="${k}" aria-label="${k + 1}番目に入れる"></button>` : "") + `<span class="t ${k === fresh ? "new" : ""}">${esc(t)}</span>`).join("")}${s ? `<button class="slot" data-p="${toks.length}" aria-label="最後に入れる"></button>` : ""}</div>${i ? `<div class="py">${esc(x.steps[i - 1].line[1])}</div><div class="muted">${esc(x.steps[i - 1].line[2])}</div>${playBtn(x.steps[i - 1].line[0])}` : ""}`;
        $("#ask").innerHTML = s ? `<h2>どこに入れますか？ 青い線をタップ</h2><div class="seed">${esc(s.add)}<span class="py">${esc(s.py)}</span></div>` : "";
        $$(".slot").forEach((b) => { b.onclick = () => {
          const p = +b.dataset.p;
          if (!s.at.includes(p)) { miss++; wrongs++; b.classList.add("no"); b.disabled = true; if (wrongs < 2) { say("<p>そこには入りません。別の線をためしてください。</p>"); return; } }
          toks.splice(s.at[0], 0, s.add); const moved = s.at.includes(p) && p !== s.at[0], shown = wrongs > 1;
          wrongs = 0; i++; show(s.at[0]); play(s.line[0], $("#st .play"));
          say(`<p>${shown ? "ここに入ります。" : ""}${moved ? "その位置でも通じます。ここではお手本の位置に置きます。" : ""}${ja(s.note)}</p>`);
          if (i === x.steps.length) { $("#ask").innerHTML = "<h2>ここまで伸びました。声に出してみてください。</h2>"; end(miss > 1 ? 0 : 2); }
        }; });
      };
      show(-1);
    },
    trim(x, c, end) {
      const off = new Set(); let tries = 0;
      $("#q").innerHTML = `<h2>会話なら省ける語を、${x.drop.length}つ消してください</h2><div class="stage">${playBtn(x.long[0])}<div class="sent cut">${x.parts.map((t, i) => `<button data-i="${i}" aria-pressed="false">${esc(t)}</button>`).join("")}</div><div class="muted">${esc(x.long[2])}</div></div>`;
      $("#tray").innerHTML = `<button class="btn" id="ok" disabled style="opacity:.5">これで言う</button>`; play(x.long[0], $(".play"));
      $$(".cut button").forEach((b) => { b.onclick = () => { const i = +b.dataset.i; off.has(i) ? off.delete(i) : off.add(i); b.classList.toggle("off", off.has(i)); b.setAttribute("aria-pressed", off.has(i)); $("#ok").disabled = !off.size; $("#ok").style.opacity = off.size ? 1 : .5; }; });
      $("#ok").onclick = () => {
        const rest = [...off].filter((i) => !x.drop.includes(i)), left = x.drop.filter((i) => !off.has(i));
        const over = rest.filter((i) => !(x.may || []).includes(i));
        if ((over.length || left.length || rest.length) && tries < 1) {
          if (over.length) tries++;
          say(`<p>${over.length ? "それを消すと、言いたいことが変わります。文と文をつなぐ語に注目してください。" : rest.length ? "それでも通じます。ただ、ふつうは残すほうの語です。もう一方を消してみてください。" : "それでも自然です。もう1つ消せます。"}</p>`); return;
        }
        $$(".cut button").forEach((b) => { b.disabled = true; b.classList.toggle("off", x.drop.includes(+b.dataset.i)); });
        say(`<p><b class="r">${tries ? "消せるのはここでした。" : "すっきりしました。"}</b></p><div class="stage">${lineHtml(x.short)}${playBtn(x.short[0])}</div><p>${ja(x.note)}</p><p class="muted small">長いほうも正しい文です。きちんと説明したい時に使えます。</p>`);
        play(x.short[0], $("#after .play")); end(tries ? 0 : 2);
      };
    },
    reply(x, c, end) {
      $("#q").innerHTML = `<div class="say them">${zh(x.p[0])}<span class="py">${esc(x.p[1])}</span>${playBtn(x.p[0])}</div><h2>何と返しますか？</h2>`; play(x.p[0], $(".play"));
      const el = options(x.r.map((r) => r.line), -1, (_, i) => {
        const r = x.r[i]; el.remove(); $("#q h2").remove();
        $("#q").insertAdjacentHTML("beforeend", `<div class="say me">${zh(r.line[0])}<span class="py">${esc(r.line[1])}</span><span class="small">${esc(r.line[2])}</span></div><div class="say them" id="bk" hidden>${zh(r.back[0])}<span class="py">${esc(r.back[1])}</span><span class="small">${esc(r.back[2])}</span>${playBtn(r.back[0])}</div>`);
        play(r.line[0]).then(() => { const b = $("#bk"); if (!b) return; b.hidden = false; play(r.back[0]); say(`<p>${r.ok ? "話が続きました。ほかの返し方もためせます。" : "相手が戸惑っています。別の返し方もためしてみてください。"}</p>`); $("#tray").insertAdjacentHTML("afterbegin", `<button class="btn sub" id="re">別の返し方をためす</button>`); $("#re").onclick = () => { say(""); $("#tray").innerHTML = ""; DRAW.reply(x, c, end); }; });
        end();
      }, true);
      $$(".opt", el).forEach((b) => b.classList.remove("yes"));
    },
    table(x, c, end) {
      const got = [null, null, null]; let cur = 0;
      const items = shuffle(x.items.map((t, i) => [t.split("|"), i]));
      $("#q").innerHTML = `<h2>${esc(x.title)}: 誰に何を出しますか？</h2><p class="muted small">人をタップすると、注文が聞けます。</p><div class="seats">${x.orders.map((o, i) => `<button class="seat" data-i="${i}"><span class="face">${ICON.man}</span><small lang="zh">${esc(o.who)}</small><span class="got"></span></button>`).join("")}</div><div class="chips" id="its">${items.map(([t, i]) => `<button class="chip" data-i="${i}">${zh(t[0])} <span class="small muted">${esc(t[1])}</span></button>`).join("")}</div>`;
      const seats = $$(".seat"), sel = (i, p) => { cur = i; seats.forEach((s, k) => s.classList.toggle("on", k === i)); if (p) play(x.orders[i].line[0]); };
      seats.forEach((s, i) => { s.onclick = () => sel(i, true); }); sel(0, true);
      $$("#its .chip").forEach((b) => { b.onclick = () => {
        got[cur] = +b.dataset.i; $(".got", seats[cur]).textContent = x.items[got[cur]].split("|")[0];
        const n = got.findIndex((g) => g === null);
        if (n >= 0) return sel(n, true);
        $("#tray").innerHTML = `<button class="btn" id="srv">これで出す</button>`; $("#srv").onclick = () => {
          const bad = x.orders.filter((o, i) => got[i] !== o.item).length;
          seats.forEach((s) => { s.onclick = null; }); $("#its").remove();
          say(`<p><b class="r">${bad ? `${bad}人が「頼んだのと違う」と言っています。` : "全員そろいました。"}</b></p>${x.orders.map((o, i) => `<div class="stage"><p><b lang="zh">${esc(o.who)}</b>　${got[i] === o.item ? "合っています" : `正しくは${esc(x.items[o.item].split("|")[1])}`}</p>${lineHtml(o.line)}${playBtn(o.line[0])}</div>`).join("")}`); end();
        };
      }; });
    },
    cloze(x, c, end) {
      const at = c.at, z = c.line[0]; let o = "", i = 0; at.forEach(([a, b]) => { o += esc(z.slice(i, a)) + `<span class="gap">${"＿".repeat(b - a)}</span>`; i = b; }); o += esc(z.slice(i));
      $("#q").innerHTML = `<div class="stage">${playBtn(z)}<div class="big" lang="zh">${o}</div><div class="muted">${esc(c.line[2])}</div></div><h2>どの語が聞こえましたか？</h2>`; play(z, $(".play"));
      const ws = [c.target].concat(E.foils(c));
      options(ws.map((w) => [w, E.word(w).py]), 0, (ok) => { const w = E.word(c.target); $(".stage .big").innerHTML = mark(z, c.target); say(`<p><b class="r">${ok ? "聞き取れました。" : `「${zh(c.target)}」でした。`}</b></p><p class="py">${esc(c.line[1])}</p><p>${ja(w.ja)}</p>`); play(z, $(".play")); end(ok ? 2 : 0); }, true);
    },
    catch(x, c, end) {
      $("#q").innerHTML = `<h2>文字なしで聞いてください。何と言いましたか？</h2><div class="stage mid">${roundBtn(c.line[0])}</div>`; play(c.line[0], $(".play"));
      options([c.line[2]].concat(E.meanings(c)), 0, (ok) => { const w = E.word(c.target); say(`<p><b class="r">${ok ? "聞き取れました。" : "こう言っていました。"}</b></p><div class="stage"><div class="big" lang="zh">${mark(c.line[0], c.target)}</div><div class="py">${esc(c.line[1])}</div><p>${zh(c.target, "c")}　${ja(w.ja)}</p></div>`); play(c.line[0], $(".play")); end(ok ? 2 : 0); });
    },
    say(x, c, end) {
      const z = c.line[0]; let o = "", i = 0; c.at.forEach(([a, b]) => { o += esc(z.slice(i, a)) + `<span class="gap">${"＿".repeat(b - a)}</span>`; i = b; }); o += esc(z.slice(i));
      $("#q").innerHTML = `<h2>空いている所を思い出して、文ごと声に出してください</h2><div class="stage"><div>${esc(c.line[2])}</div><div class="big" lang="zh">${o}</div></div>`;
      $("#tray").innerHTML = `<button class="btn" id="open">答えを聞く</button>`;
      $("#open").onclick = () => {
        $(".stage").innerHTML = `<div>${esc(c.line[2])}</div><div class="big" lang="zh">${mark(z, c.target)}</div><div class="py">${esc(c.line[1])}</div>${playBtn(z)}`; play(z, $(".play"));
        $("#q").insertAdjacentHTML("beforeend", `<h2>出てきましたか？</h2>`); $("#tray").innerHTML = "";
        const el = document.createElement("div"); el.className = "opts"; el.innerHTML = [["2", "言えた"], ["1", "あやしかった"], ["0", "出てこなかった"]].map(([g, t]) => `<button class="opt" data-g="${g}">${t}</button>`).join(""); $("#q").append(el);
        $$(".opt", el).forEach((b) => { b.onclick = () => { $$(".opt", el).forEach((q) => { q.disabled = true; }); b.classList.add("yes"); end(+b.dataset.g); }; });
      };
    },
    tone(x, c, end) {
      const f = x.foils[Math.floor(Math.random() * x.foils.length)], Y = { 1: [18, 18], 2: [58, 18], 3: [48, 78, 44], 4: [16, 80] };
      const pic = (t) => `<svg class="shape" viewBox="0 0 160 96" aria-hidden="true"><line x1="80" y1="6" x2="80" y2="90"/>${t.map((n, k) => { const y = n === 3 && k === 0 ? [62, 82] : Y[n], a = 14 + k * 78, b = a + 54; return `<path d="${y.length === 3 ? `M${a} ${y[0]}Q${a + 26} ${y[1] + 26} ${b} ${y[2]}` : `M${a} ${y[0]}L${b} ${y[1]}`}"/>`; }).join("")}</svg>`;
      $("#q").innerHTML = `<h2>音の動きは、どちらの形ですか？</h2><div class="stage mid">${roundBtn(x.w)}</div><div class="two">${shuffle([x.tones, f]).map((t) => `<button class="opt" data-t="${t.join("")}" aria-label="${t.map((n) => n + "声").join("と")}">${pic(t)}</button>`).join("")}</div>`; play(x.w, $(".play"));
      $$(".two .opt").forEach((b) => { b.onclick = () => { const ok = b.dataset.t === x.tones.join(""); $$(".two .opt").forEach((o) => { o.disabled = true; o.classList.toggle("yes", o.dataset.t === x.tones.join("")); }); if (!ok) b.classList.add("no"); say(`<p><b class="r">${ok ? "聞き分けられました。" : `${x.tones.map((n) => n + "声").join("と")}でした。もう一度聞いてみてください。`}</b></p><div class="stage"><div class="word" lang="zh">${esc(x.w)}</div><div class="py">${esc(x.py)}</div><div class="muted">${ja(x.ja)}</div></div>`); play(x.w, $(".play")); end(ok ? 2 : 0); }; });
    },
    story(x, c, end) {
      $("#q").innerHTML = `<h2>${esc(x.title)}</h2><p class="muted small">まず音だけで。文字は、聞いたあとに出ます。</p><ol class="story">${x.lines.map((l, i) => `<li class="veil" data-i="${i}" ${i < x.stop ? "" : "hidden"}><span lang="zh">${esc(l[0])}</span><span class="py">${esc(l[1])}</span><span class="j muted small">${esc(l[2])}</span></li>`).join("")}</ol><div id="stq"></div>`;
      const lis = $$(".story li"), here = $(".story");
      const run = async (a, b) => { for (let i = a; i < b; i++) { const li = lis[i]; if (!li.isConnected) return false; li.hidden = false; li.classList.add("now"); li.scrollIntoView({ block: "nearest" }); const ok = await play(x.lines[i][0]); li.classList.remove("now"); if (!here.isConnected) return false; if (!ok && S && token) { /* 止められた時も文字は出す */ } li.classList.remove("veil"); } return true; };
      const ask = () => { $("#tray").innerHTML = ""; $("#stq").innerHTML = `<h2>${esc(x.ask)}</h2>`; setTimeout(() => { const l = $$("#q .opt").pop(); if (l) l.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, 80); const q = options(x.opts, 0, (ok) => { $("#stq").innerHTML = ""; q.remove(); $("#q").append(here); run(x.stop, x.lines.length).then((k) => { if (!k) return; say(`<p>${ok ? "読みどおりでした。" : "こういうオチでした。"}</p>`); $("#tray").insertAdjacentHTML("afterbegin", `<button class="btn sub" id="re">通してもう一度聞く</button>`); $("#re").onclick = () => run(0, x.lines.length); }); end(); }); };
      $("#tray").innerHTML = `<button class="btn sub" id="sk">文字を出して先へ</button>`;
      let asked = false; const go = () => { if (!asked) { asked = true; ask(); } };
      $("#sk").onclick = () => { stop(); lis.slice(0, x.stop).forEach((l) => l.classList.remove("veil")); go(); };
      (async () => { for (let i = 0; i < x.stop; i++) { if (asked || !here.isConnected) return; if (!(await run(i, i + 1))) return; } if (here.isConnected) go(); })();
    }
  };

  /* ---------- 終わり ---------- */
  function doneSingle() { const k = S.single; stop(); view.innerHTML = `<div class="home"><h1>${E.TYPES[k].name}</h1><p>用意した分はここまでです。</p><button class="btn" id="b">一覧に戻る</button></div>`; $("#b").onclick = home; }
  function done() {
    stop(); const all = rec.all(), list = Object.keys(all).filter((w) => S.met.has(w));
    window.scrollTo(0, 0);
    view.innerHTML = `<div class="home">${PANDA}<h1>今日はここまで</h1><p>${day ? "戻ってきた語は、前と違う形で出ました。" : "同じ語が次に出る時は、別の文、別の練習になります。"}</p>
      <div><h2>今日の語と、次に会う日</h2><div class="wl">${list.map((w) => `<div data-w="${esc(w)}"><span>${zh(w)} <span class="py">${esc((E.word(w) || {}).py)}</span></span><button class="link">もう出さなくていい</button><span class="muted small">${all[w].off ? "" : esc(C.nextLabel(all[w].due, clock)) + (/日$/.test(C.nextLabel(all[w].due, clock)) ? "ごろ" : "")}</span></div>`).join("")}</div></div>
      <button class="btn" id="nx">数日後の回をためす</button><button class="link" id="b">一覧に戻る</button></div>`;
    $$(".wl .link").forEach((b) => { b.onclick = () => { const r = b.closest("[data-w]"), w = r.dataset.w, off = !all[w].off; rec.setOff(w, off); r.classList.toggle("off", off); b.textContent = off ? "やっぱり出す" : "もう出さなくていい"; }; });
    $("#b").onclick = home; $("#nx").onclick = () => { clock += 4 * C.DAY; day++; topic(); };
  }
  home();
}
