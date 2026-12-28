/* 熊猫 本体（作り直し版）
   見た目と部品: デザイン担当の画面案 v1（css/style.css）
   何をいつ復習するか: js/core.js（調査担当の学習設計）
   どの形で出すか・練習の中身: js/practice-core.js と js/practice-data.js（しかけ担当）
   ことば: js/lexicon.js（教材担当の語彙表から tools/build_lexicon.py が作る）、録音: js/audio-index.js */
(function () {
  "use strict";
  const C = window.XMCore, X = window.XMPractice;
  const AUDIO = window.AUDIO || {}, AUDIO_VER = window.AUDIO_VER || {};
  const IN_CLAUDE = !!(window.claude && typeof window.claude.use === "function");
  const CLAUDE_URL = "https://claude.ai/artifact/6dhckqEsKmmiKbDQCM89AC";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const view = $("#view"), phone = $("#phone");
  const now = () => Date.now();

  // 文字は後から読み込む（Googleのフォントが遅い・つながらない時も、端末の文字ですぐ表示）
  (() => { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;900&family=Noto+Sans+SC:wght@400;500;700&family=Noto+Sans:wght@400;500&family=Noto+Serif+SC:wght@900&display=swap"; document.head.appendChild(l); })();

  /* ================= 保存（このブラウザの中だけ） ================= */
  const NS = "xm:";
  const store = {
    get(k, d) { try { const v = localStorage.getItem(NS + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); } catch (e) { /* 保存できない環境 */ } },
    del(k) { try { localStorage.removeItem(NS + k); } catch (e) { /* */ } }
  };
  const settings = Object.assign({ py: true, rate: 1 }, store.get("settings2", {}));
  const saveSettings = () => store.set("settings2", settings);
  const R = C.Records(store);
  let hist = store.get("hist", { i: {}, w: {} });
  const saveHist = () => store.set("hist", hist);

  /* ================= 小道具 ================= */
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const b64 = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const zh = (s, cls) => `<span lang="zh-CN"${cls ? ` class="${cls}"` : ""}>${esc(s)}</span>`;
  const jaHtml = (s) => esc(s).replace(/「([^「」ぁ-ゖァ-ヺー]*[\u3400-\u9fff][^「」ぁ-ゖァ-ヺー]*)」/g, '「<span lang="zh-CN">$1</span>」');
  // 意味の短い表示: 最初の文の、かっこの外にある「の手前まで
  const gloss = (it) => {
    const t = String(it.ja || "").replace(/^（[^）]*）/, "");
    let d = 0, cut = t.length, open = -1;
    for (let i = 0; i < t.length; i++) {
      const ch = t[i];
      if (ch === "（" || ch === "(") { if (!d) open = i; d++; } else if (ch === "）" || ch === ")") d = Math.max(0, d - 1);
      else if (!d && (ch === "。" || (ch === "「" && i))) { cut = i; break; }
    }
    let g = t.slice(0, cut); if (d && open > 0 && cut === t.length) g = g.slice(0, open); // 閉じないかっこは外す
    return g.trim() || it.ja || "";
  };
  // 文の中の語に朱の印（見つからなければそのまま）
  function mark(z, w, cls) {
    const at = X.spans(z, w); if (!at) return esc(z);
    let o = "", i = 0; at.forEach(([a, b]) => { o += esc(z.slice(i, a)) + `<span class="${cls || "c"}">${esc(z.slice(a, b))}</span>`; i = b; });
    return o + esc(z.slice(i));
  }
  function blank(z, at) { let o = "", i = 0; at.forEach(([a, b]) => { o += esc(z.slice(i, a)) + `<span class="blank">${"＿".repeat(b - a)}</span>`; i = b; }); return o + esc(z.slice(i)); }

  /* ================= 絵（デザイン案のまま） ================= */
  const ico = (d) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const I = {
    today: ico('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>'),
    path: ico('<path d="M8 21.5V15M8 13V7M8 5V2.5M8 14h.01M5.5 14h5M5.5 6h5M9 11c4 .5 7-1 9-5-4-.5-7.5 1-9 5z"/>'),
    talk: ico('<path d="M4 5h16v11h-9l-5 4v-4H4z"/>'),
    words: ico('<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8 9h8M12 9v7.5M9 13.5h6"/>'),
    gear: ico('<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'),
    back: ico('<path d="M14.5 5l-7 7 7 7"/>'), x: ico('<path d="M6 6l12 12M18 6L6 18"/>'), next: ico('<path d="M9.5 5l7 7-7 7"/>'),
    play: ico('<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>'),
    mic: ico('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0013 0M12 18v3"/>'),
    stop: ico('<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>'),
    send: ico('<path d="M4 12h15M13 6l6 6-6 6"/>'),
    man: ico('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0116 0"/>')
  };
  const FACE = `<circle cx="13.5" cy="17" r="8.5" fill="#1b1f2e"/><circle cx="50.5" cy="17" r="8.5" fill="#1b1f2e"/><circle cx="13.5" cy="17" r="4" fill="#3a4054"/><circle cx="50.5" cy="17" r="4" fill="#3a4054"/><ellipse cx="32" cy="36.5" rx="26" ry="22.5" fill="#fff" stroke="#1b1f2e" stroke-width="2.2"/><ellipse cx="21.5" cy="37" rx="6.3" ry="8" transform="rotate(32 21.5 37)" fill="#1b1f2e"/><ellipse cx="42.5" cy="37" rx="6.3" ry="8" transform="rotate(-32 42.5 37)" fill="#1b1f2e"/><path d="M19.6 38q3-3.6 6 0M38.4 38q3-3.6 6 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><ellipse cx="14.5" cy="45" rx="4" ry="2.4" fill="#f6a5b3"/><ellipse cx="49.5" cy="45" rx="4" ry="2.4" fill="#f6a5b3"/><ellipse cx="32" cy="43.2" rx="3.2" ry="2.2" fill="#1b1f2e"/><path d="M28.8 46.2q3.2 4.6 6.4 0z" fill="#c4505f" stroke="#1b1f2e" stroke-width="1.4" stroke-linejoin="round"/>`;
  const face = (cls) => `<svg class="${cls}" viewBox="3 5 58 58" aria-hidden="true">${FACE}</svg>`;
  const cane = (x, w, top, bottom, step, a, b) => { let s = ""; for (let y = bottom; y > top; y -= step) s += `<rect x="${x}" y="${y - step + 4}" width="${w}" height="${step - 4}" rx="4" fill="${a}"/><path d="M${x + w * .62} ${y - step + 4}h${w * .38 - 4}q4 0 4 4v${step - 12}q0 4-4 4h-${w * .38 - 4}z" fill="${b}"/>`; return s; };
  const leaf = (x, y, r, s, f) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M0 0C10-11 30-13 46-2 30 7 12 9 0 0z" fill="${f}"/>`;
  const panda = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="32" cy="104" rx="46" ry="5" fill="#14201a" opacity=".16"/><ellipse cx="32" cy="79" rx="25" ry="25" fill="#fff" stroke="#1b1f2e" stroke-width="2.2"/><path d="M8 66q24 12 48 0-4-11-10-13H18q-7 3-10 13z" fill="#1b1f2e"/><ellipse cx="10" cy="95" rx="13" ry="10.5" fill="#1b1f2e"/><ellipse cx="54" cy="95" rx="13" ry="10.5" fill="#1b1f2e"/><ellipse cx="8" cy="96" rx="6" ry="5" fill="#4a5166"/><ellipse cx="56" cy="96" rx="6" ry="5" fill="#4a5166"/><path d="M13 63q-9 8-3 17 5 5 12 1" fill="none" stroke="#1b1f2e" stroke-width="11" stroke-linecap="round"/><g transform="rotate(24 60 70)"><rect x="56" y="38" width="7" height="21" rx="2.5" fill="#4c9440"/><rect x="56" y="61" width="7" height="24" rx="2.5" fill="#4c9440"/>${leaf(60, 42, -40, .5, "#1f6a38")}</g><path d="M50 62q12 4 9 14-3 5-9 5" fill="none" stroke="#1b1f2e" stroke-width="11" stroke-linecap="round"/>${FACE}</g>`;
  const art = (canes, px, pk) => `<svg class="art" viewBox="0 0 390 226" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><g fill="var(--field-2)"><path d="M0 226v-34q70-26 160-12t230-20v66z"/></g>${cane(352, 15, -40, 226, 58, "var(--field-2)", "var(--field-2)")}${cane(24, 13, 96, 226, 46, "var(--field-2)", "var(--field-2)")}${canes}${panda(px, 226 - 107 * pk, pk)}</svg>`;
  const HERO = () => art(cane(318, 19, -60, 226, 52, "#4c9440", "#1f6a38") + leaf(322, 22, 200, 1.1, "#1f6a38") + leaf(336, 74, -20, .9, "#4c9440") + leaf(322, 74, 160, .8, "#4c9440"), 226, 1.22);
  const END_ART = () => art(cane(300, 21, 40, 226, 46, "#4c9440", "#1f6a38") + leaf(316, 62, -34, 1, "#1f6a38") + leaf(304, 104, 200, .95, "#4c9440") + leaf(316, 150, -18, .9, "#4c9440"), 70, 1.3);

  /* 注文を聞く の人と品（デザイン案の絵） */
  const skin = '#f2c9a1';
  const who = (k, cls = 'who') => `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="var(--field)"/><clipPath id="c${k}${cls}"><circle cx="32" cy="32" r="32"/></clipPath><g clip-path="url(#c${k}${cls})">${{
    wang: `<path d="M12 66V30a20 20 0 0140 0v36z" fill="#2a1d1a"/><path d="M10 66q2-16 22-16t22 16z" fill="#c32f12"/><rect x="27" y="42" width="10" height="12" fill="#e0b088"/><ellipse cx="32" cy="33" rx="13" ry="15" fill="${skin}"/><path d="M18 32q2-16 15-16 13 0 13 16-8-3-12-9-6 8-16 9z" fill="#2a1d1a"/>`,
    lao: `<path d="M8 66q2-17 24-17t24 17z" fill="#14201a"/><path d="M25 50l7 8 7-8z" fill="#fff"/><rect x="27" y="42" width="10" height="11" fill="#e0b088"/><ellipse cx="32" cy="33" rx="14" ry="15" fill="${skin}"/><path d="M17 30q0-15 15-15t15 15q-3-6-7-7-8 2-16 0-4 1-7 7z" fill="#8a8f8b"/><path d="M25 39q7-4 14 0-7 3-14 0z" fill="#8a8f8b"/>`,
    li: `<path d="M8 66q2-17 24-17t24 17z" fill="#1f6a38"/><rect x="27" y="42" width="10" height="11" fill="#e0b088"/><ellipse cx="32" cy="33" rx="13.5" ry="15" fill="${skin}"/><path d="M17 31q-1-18 16-17 15 0 14 17-3-3-4-8-12 3-20-1-3 4-6 9z" fill="#14201a"/><g fill="none" stroke="#14201a" stroke-width="1.8"><circle cx="26" cy="33.5" r="4.5"/><circle cx="38" cy="33.5" r="4.5"/><path d="M30.5 33.5h3"/></g>` }[k]}
    <g fill="#14201a"><circle cx="26.5" cy="33.5" r="1.6"/><circle cx="37.5" cy="33.5" r="1.6"/></g><path d="M28 ${k === 'lao' ? 43 : 41}q4 3 8 0" fill="none" stroke="#a4452f" stroke-width="1.8" stroke-linecap="round"/></g></svg>`;
  const DRINK = {
    tea: ['热茶', '熱いお茶', '<path d="M10 20h24v9a9 9 0 01-9 9h-6a9 9 0 01-9-9z" fill="#fff" stroke="currentColor" stroke-width="2"/><path d="M34 22h3a4 4 0 010 9h-4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 23h20v3H12z" fill="#b8792f"/><path d="M18 15q-3-3 0-6M26 15q-3-3 0-6" fill="none" stroke="#8a8f8b" stroke-width="2" stroke-linecap="round"/>'],
    beer: ['冰啤酒', '冷えたビール', '<path d="M11 14h20v24H11z" fill="#f3b52f" stroke="currentColor" stroke-width="2"/><path d="M31 19h5v13h-5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 15a5 5 0 016-6 6 6 0 0111 0 5 5 0 017 6z" fill="#fff" stroke="currentColor" stroke-width="2"/>'],
    cola: ['可乐', 'コーラ', '<path d="M12 12h22l-3 26H15z" fill="#5a2a1a" stroke="currentColor" stroke-width="2"/><path d="M24 12l5-9" stroke="#c32f12" stroke-width="3" stroke-linecap="round"/><path d="M17 17h5v5h-5zM25 20h5v5h-5z" fill="#fff" opacity=".55"/>'],
    baijiu: ['白酒', '白酒', '<path d="M19 6h8v8q5 3 5 8v16H14V22q0-5 5-8z" fill="#fff" stroke="currentColor" stroke-width="2"/><path d="M15 24h16v8H15z" fill="#c32f12"/><path d="M19 6h8v4h-8z" fill="#c32f12"/>'],
    water: ['冰水', '氷水', '<path d="M12 10h22l-3 28H15z" fill="#d5eef5" stroke="currentColor" stroke-width="2"/><path d="M16 17h6v6h-6zM24 21h6v6h-6z" fill="#fff" stroke="#7fb4c4" stroke-width="1.5"/>'] };
  const cup = (k) => `<svg class="cup" viewBox="0 0 46 44" aria-hidden="true">${DRINK[k][2]}</svg>`;
  const DRINK_BY = Object.fromEntries(Object.entries(DRINK).map(([k, d]) => [d[0], k]));
  const WHO = { "王姐": "wang", "老王": "lao", "小李": "li" };

  /* ================= 声調（実際に読む音で描く） ================= */
  const TONE = ["M26 15h.01", "M7 6h38", "M8 24L44 5", "M6 13Q22 34 28 25 36 12 46 10", "M8 5L44 25", "M7 17Q18 26 42 26"]; // 5 = 後ろに別の声調が続く3声（低いまま）
  const TONE_JA = ["軽く", "高く平ら", "上がる", "下がって上がる", "下がる", "低いまま"];
  const MARKS = { "ā": 1, "á": 2, "ǎ": 3, "à": 4, "ē": 1, "é": 2, "ě": 3, "è": 4, "ī": 1, "í": 2, "ǐ": 3, "ì": 4, "ō": 1, "ó": 2, "ǒ": 3, "ò": 4, "ū": 1, "ú": 2, "ǔ": 3, "ù": 4, "ǖ": 1, "ǘ": 2, "ǚ": 3, "ǜ": 4 };
  const V = "aeiouüvāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ";
  const SYL = new RegExp(`(?:[zcs]h|[bpmfdtnlgkhjqxrzcsyw])?[${V}]+(?:ng(?![${V}])|n(?![${V}])|r(?![${V}]))?`, "gi");
  function syllables(py) {
    const out = (String(py).toLowerCase().match(SYL) || []).map((s) => { let t = 0; for (const ch of s) if (MARKS[ch]) t = MARKS[ch]; return [s, t]; });
    for (let i = 0; i < out.length; i++) { const n = out[i + 1]; if (out[i][1] === 3 && n) out[i][1] = n[1] === 3 ? 2 : 5; }
    return out;
  }
  const line = (t) => `<svg class="tl" viewBox="0 0 52 30" aria-hidden="true"><path d="${TONE[t]}"${t ? "" : ' stroke-width="8"'}/></svg>`;
  function toneHtml(it) {
    const s = syllables(String(it.py).replace(/…/g, " ")), chars = Array.from(String(it.w).replace(/…/g, ""));
    const ch = chars.length === s.length ? chars : chars.filter((c) => c !== "儿");
    if (ch.length !== s.length) return `<div class="tone"><div><b lang="zh-CN">${esc(it.w)}</b><span class="py">${esc(it.py)}</span></div></div>`;
    return `<div class="tone">${s.map(([p, t], i) => `<div><svg class="tl" viewBox="0 0 52 30" role="img" aria-label="${t ? (t === 5 ? 3 : t) + "声" : "軽声"}"><path d="${TONE[t]}"${t ? "" : ' stroke-width="8"'}/></svg><b lang="zh-CN">${esc(ch[i])}</b><span class="py">${esc(p)}</span></div>`).join("")}</div>`;
  }

  /* ================= 声 ================= */
  let claudeTts = null, zhVoice = null;
  function findZhVoice() {
    if (!("speechSynthesis" in window)) return null;
    const v = (speechSynthesis.getVoices() || []).filter((x) => /^(zh|cmn)/i.test(x.lang.replace("_", "-")));
    zhVoice = v.find((x) => /CN|Hans/i.test(x.lang)) || v.find((x) => !/HK|TW|yue/i.test(x.lang)) || v[0] || null;
    return zhVoice;
  }
  if ("speechSynthesis" in window) { findZhVoice(); speechSynthesis.onvoiceschanged = findZhVoice; }
  const player = new Audio(); player.preload = "auto";
  let playToken = 0;
  const hasAudio = (z) => !!AUDIO[z];
  const bundles = new Map(), loading = new Map(), urls = new Map();
  const audioUrl = (name) => "audio/" + name + ".mp3" + (AUDIO_VER[name] ? "?v=" + AUDIO_VER[name] : "");
  function loadBundle(name) {
    if (bundles.has(name)) return Promise.resolve(bundles.get(name));
    if (!loading.has(name)) loading.set(name, fetch(audioUrl(name)).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then((b) => { bundles.set(name, b); loading.delete(name); return b; }).catch((e) => { loading.delete(name); throw e; }));
    return loading.get(name);
  }
  function prefetch(zs) { new Set(zs.filter(hasAudio).map((z) => AUDIO[z][0])).forEach((n) => loadBundle(n).catch(() => {})); }
  function urlNow(z) {
    if (urls.has(z)) return urls.get(z);
    const [name, off, len] = AUDIO[z], b = bundles.get(name);
    if (!b) return null;
    const u = URL.createObjectURL(new Blob([b.slice(off, off + len)], { type: "audio/mpeg" })); urls.set(z, u); return u;
  }
  function stopAudio() {
    playToken++; $$(".say.on").forEach((e) => e.classList.remove("on"));
    try { player.pause(); } catch (e) { /* */ }
    if (claudeTts) try { claudeTts.stop(); } catch (e) { /* */ }
    if ("speechSynthesis" in window) try { speechSynthesis.cancel(); } catch (e) { /* */ }
  }
  // 再生が最後まで終わったら true
  function play(z, btn, slow) {
    stopAudio(); const token = playToken;
    if (!z) return Promise.resolve(false);
    const r = slow ? 0.75 : settings.rate;
    if (btn) btn.classList.add("on");
    const done = (ok) => { if (btn) btn.classList.remove("on"); return ok && token === playToken; };
    if (!AUDIO[z]) return speakLive(z, r).then(done);
    const start = (src) => new Promise((res) => {
      if (token !== playToken) return res(false);
      player.src = src; player.playbackRate = r; if ("preservesPitch" in player) player.preservesPitch = true;
      player.onended = () => res(true); player.onerror = () => res(false);
      player.onpause = () => { if (token !== playToken) res(false); };
      player.play().catch(() => res(false));
    }).then(done);
    const u = urlNow(z);
    if (u) return start(u);
    return loadBundle(AUDIO[z][0]).then(() => start(urlNow(z)), () => { done(false); toast("音声を読み込めませんでした。通信状態を確かめて、もう一度押してください。"); return false; });
  }
  function speakLive(z, r) {
    const text = String(z).replace(/[《》“”]/g, "");
    if (claudeTts) return claudeTts.speak(text, { language: "zh", rate: Math.min(1.5, Math.max(0.7, r)) }).then(() => true, () => false);
    const v = zhVoice || findZhVoice();
    if (!("speechSynthesis" in window) || (!v && (speechSynthesis.getVoices() || []).length)) { toast("この文は録音がなく、端末に中国語の声もないため再生できません。"); return Promise.resolve(false); }
    return new Promise((res) => { try { const u = new SpeechSynthesisUtterance(text); u.lang = "zh-CN"; if (v) u.voice = v; u.rate = r * 0.85; u.onend = () => res(true); u.onerror = () => res(false); speechSynthesis.speak(u); } catch (e) { res(false); } });
  }
  const sayBtn = (z, label) => `<button class="round say" data-say="${esc(z)}" aria-label="${label || "聞く"}">${I.play}</button>`;
  const bigPlay = (z, label) => `<div class="ear"><button class="big say" data-say="${esc(z)}" aria-label="${label || "聞く"}">${I.play}</button><div class="chips"><button class="text" data-say="${esc(z)}" data-slow>ゆっくり</button></div></div>`;
  function toast(t) { $("#toast")?.remove(); phone.insertAdjacentHTML("beforeend", `<div id="toast" role="status">${esc(t)}</div>`); clearTimeout(toast.t); toast.t = setTimeout(() => $("#toast")?.remove(), 3800); }

  /* ================= マイク ================= */
  const Mic = {
    dict: null, SR: window.SpeechRecognition || window.webkitSpeechRecognition || null, rec: null, live: false, fin: "", part: "", cb: null, failed: "",
    available() { return !this.failed && !!(this.dict || this.SR); },
    attachDictation(d) {
      this.dict = d;
      d.onPartial(({ text }) => { this.part = text || ""; this.emit(false); });
      d.onFinal(({ text }) => { this.fin = (this.fin + (text || "")).trim(); this.part = ""; this.emit(false); });
      d.onState(({ state, reason }) => { if (state === "idle") { this.live = false; this.emit(true, reason); } });
    },
    emit(ended, reason) { const cb = this.cb; if (ended) this.cb = null; if (cb) cb({ text: (this.fin + this.part).trim(), ended, reason }); },
    start(cb) {
      stopAudio(); this.cb = cb; this.fin = ""; this.part = ""; this.live = true;
      if (this.dict) { this.dict.start({ language: "zh-CN" }).catch((e) => { this.live = false; const c = (e && e.code) || "error"; if (c === "unavailable" || c === "not_granted") this.failed = c; this.emit(true, c); }); return; }
      if (!this.SR) { this.live = false; this.emit(true, "unavailable"); return; }
      const r = new this.SR(); this.rec = r; let err = null;
      r.lang = "zh-CN"; r.interimResults = true; r.continuous = false;
      r.onresult = (e) => { let f = "", t = ""; for (let i = 0; i < e.results.length; i++) (e.results[i].isFinal ? (f += e.results[i][0].transcript) : (t += e.results[i][0].transcript)); this.fin = f; this.part = t; this.emit(false); };
      r.onerror = (e) => { err = e.error; if (err === "not-allowed" || err === "service-not-allowed" || err === "network") this.failed = err; };
      r.onend = () => { this.live = false; this.rec = null; this.emit(true, err); };
      try { r.start(); } catch (e) { this.live = false; this.emit(true, "error"); }
    },
    stop() { if (this.dict) this.dict.stop().catch(() => {}); else if (this.rec) try { this.rec.stop(); } catch (e) { /* */ } }
  };
  const micError = (r) => ({ "not-allowed": "マイクが許可されていません。", "service-not-allowed": "この画面では音声入力が使えません。", not_granted: "マイクが許可されていません。", "no-speech": "声が聞き取れませんでした。", unavailable: "この端末では音声入力が使えません。", network: "音声認識の通信ができませんでした。" }[r] || "声が聞き取れませんでした。");

  /* ================= ことばと学ぶ順番 ================= */
  // 練習で使う語のうち語彙表にないもの（しかけ担当の8語）を足す
  const LEX = (window.LEX || []).slice();
  (window.PRACTICE_WORDS || []).forEach((w) => { if (!LEX.some((x) => x.w === w.w)) LEX.push(Object.assign({ id: w.w, ord: 1e6 }, w)); });
  const BY = new Map(LEX.map((it) => [it.id, it]));
  const byW = (w) => BY.get(w) || LEX.find((x) => x.w === w);
  const key = (it) => "w:" + it.id;
  const recOf = (it) => it && R.get(key(it));
  const isConj = (it) => it.kind === "接続詞";
  const exs = (it) => (it.ex || []).filter((e) => hasAudio(e[0]));
  // 見出し語の録音。同じ字で読みが違う語（还 hái / 还#返す huán など）は、取り違えないよう使わない
  const PYS = {}; (window.LEX || []).forEach((x) => { (PYS[x.w] = PYS[x.w] || new Set()).add(String(x.py).toLowerCase().replace(/[\s'’]/g, "")); });
  const wordAudio = (it) => { const z = String(it.w).replace(/…+/g, "，"); return hasAudio(z) && (!PYS[it.w] || PYS[it.w].size === 1) ? z : null; };
  const playable = (it) => !!(wordAudio(it) || exs(it).length);
  // 出す順は教材担当の ord（級の中は、旧1〜4級にもある語 → 会食・遊び・仕事の語 → 残り）。録音のある語だけ
  const ORDER = LEX.slice().sort((a, b) => (a.ord || 1e9) - (b.ord || 1e9)).filter(playable);
  // 「们」「子」のような語の一部は、単独では練習に出さない（ことばの一覧には出る）
  const AFFIX = (it) => /接尾辞|接頭辞/.test(it.pos || "");
  // 新しい語は音で会うので、見出し語の録音がある語だけを予定に入れる（録音が増えると、順に入ってくる）
  const ITEMS = ORDER.filter((it) => !AFFIX(it) && wordAudio(it)).map((it) => ({ key: key(it), it }));
  // まだ会っていない語の順番。接続詞は5語に1語の割合で混ぜる（級の順だけだと、不过・因为に届くまで1か月かかる）
  function freshOrder() {
    const unmet = (x) => { const r = R.get(x.key); return !r || (r.n === 0 && !r.known && !r.off); };
    const todo = ITEMS.filter(unmet), cj = todo.filter((x) => isConj(x.it)), rest = todo.filter((x) => !isConj(x.it)), out = [];
    while (cj.length || rest.length) out.push(...(cj.length ? [cj.shift()] : []), ...rest.splice(0, 4));
    return out.concat(ITEMS.filter((x) => !unmet(x)));
  }
  const SAME_W = {}; LEX.forEach((x) => { SAME_W[x.w] = (SAME_W[x.w] || 0) + 1; });
  // 同じ字の語（叫 と 叫#誘う）は、練習の出し方が表記で受け渡すので、自分の例文から作る
  const sense = (it) => SAME_W[it.w] > 1 && (String(it.id).includes("#") || !E.word(it.w) || E.word(it.w) !== it);
  const STAGES = ["話を受けて、次へつなぐ", "条件・選ぶ・同時に", "逆のこと・付け足し・程度", "条件の強さ・目的・話の展開", "HSK4級の複文と意外さ", "聞いてわかればよい接続詞"];
  // 練習の出し方（しかけ担当）。語は表記 w で受け渡す
  const E = X.create({ kinds: ["spot", "pair"], practice: window.PRACTICE || [], words: LEX.filter((x) => !String(x.id).includes("#") && !AFFIX(x)), hasAudio });
  // 同じ字の語の、自分の例文で作る「どの語が聞こえた」「何と言った」
  function ownForms(it) {
    const out = [];
    exs(it).forEach((e) => {
      const at = e[0].length >= 6 && X.spans(e[0], it.w); if (!at) return;
      if (E.word(it.w)) out.push({ type: "cloze", id: "cloze:" + it.id + ":" + e[0], words: [it.w], target: it.w, line: e, at });
      out.push({ type: "catch", id: "catch:" + it.id + ":" + e[0], words: [it.w], target: it.w, line: e, at });
    });
    return out.filter((c) => c.type !== hist.w[it.w]).concat(out.filter((c) => c.type === hist.w[it.w])).sort((a, b) => (hist.i[a.id] || 0) - (hist.i[b.id] || 0));
  }
  const TONES = X.toneItems(LEX.filter((x) => x.kind === "単語" && !String(x.id).includes("#")), (w) => hasAudio(w));

  /* ================= 1回分 ================= */
  // S = { day, list: [カード], i, ids: {語: id}, again: [語], met: [id], fresh: [id] }
  let S = store.get("sess2", null);
  const saveS = () => store.set("sess2", S);
  const today = () => C.dayOf(now());
  const sessDone = () => S && S.day === today() && S.i >= S.list.length;
  const sessMid = () => S && S.i > 0 && S.i < S.list.length;
  function buildSession(extraNew) {
    const order = freshOrder(), p = C.plan(R, order, extraNew ? { newPerSession: extraNew } : null);
    const ids = {}, rv = [], fr = [];
    // 練習は表記で受け渡すので、同じ字の語は1回に1つだけ
    p.review.forEach((x) => { const it = BY.get(x.key.slice(2)); if (it && !(it.w in ids)) { ids[it.w] = it.id; rv.push({ it, why: x.why, n: R.get(x.key).n }); } });
    p.fresh.forEach((k) => { const it = BY.get(k.slice(2)); if (it && !(it.w in ids)) { ids[it.w] = it.id; fr.push(it); } });
    // 同じ字の語で1つ落としたら、まだ会っていない次の語で埋める
    if (fr.length < p.fresh.length) for (const x of order) {
      if (fr.length >= p.fresh.length) break;
      const r = R.get(x.key); if (r && !(r.n === 0 && !r.known && !r.off)) continue;
      if (!(x.it.w in ids) && !p.fresh.includes(x.key)) { ids[x.it.w] = x.it.id; fr.push(x.it); }
    }
    const list = E.compose({ review: rv.filter((r) => !sense(r.it)).map((r) => ({ w: r.it.w, why: r.why, n: r.n })), fresh: fr.filter((it) => !sense(it)).map((it) => it.w), hist, size: 7 });
    const story = list.length && list[list.length - 1].type === "story" ? list.pop() : null;
    const ear = (it, o) => Object.assign({ type: "ear", id: "ear:" + it.id, target: it.w, words: [it.w] }, o);
    const solo = (c) => c.type !== "choice";
    const cardsOf = (w) => list.filter((c) => solo(c) && c.target === w);
    // 復習: 練習の形が作れない語と、同じ字の語は、自分の例文か音で会う形で
    rv.forEach((r) => {
      if (!sense(r.it) && cardsOf(r.it.w).length) return;
      const c = (sense(r.it) && ownForms(r.it)[0]) || (wordAudio(r.it) && ear(r.it));
      if (c) list.push(Object.assign(c, { why: r.why, review: true }));
    });
    // 新しい語: 音で会う → 少しあとに別の形で1回思い出す（ここで記録がつく）。見当をつける練習がある語はそちらで会う
    fr.forEach((it) => {
      const own = cardsOf(it.w);
      let meet = own.find((c) => c.fresh && c.type === "guess"), check = own.find((c) => c !== meet && (c.fresh || c.check));
      if (sense(it)) check = ownForms(it).find((c) => c.type === "catch") || ownForms(it)[0];
      else if (check) check.fresh = false;
      if (!meet) { meet = ear(it, { fresh: true }); list.push(meet); }
      if (!check) check = ear(it, { id: "ear2:" + it.id });
      if (!list.includes(check)) list.push(check);
      check.check = true; check.fresh = false;
    });
    // 声調の聞き分け。はじめの4週は2つ、そのあとは1つ
    const since = Math.min(now(), ...Object.values(R.all()).map((r) => r.first || r.t || now()));
    const tw = shuffle(TONES.filter((t) => ids[t.w] === t.w)).concat(shuffle(TONES.filter((t) => !(t.w in ids) && recOf(byW(t.w))))).slice(0, now() - since < 28 * C.DAY ? 2 : 1);
    tw.forEach((t) => list.push({ type: "tone", id: t.id, target: t.w, words: [t.w] }));
    const out = arrange(list); if (story) out.push(story);
    return { day: today(), list: out, i: 0, ids, again: [], met: [], fresh: fr.map((it) => it.id), later: p.later };
  }
  // 並べ方（しかけ担当の決まりと同じ）: 同じ種類を続けない。出会いと思い出しは3枚以上あける。復習と音で会うは前半に
  function arrange(all) {
    const cost = (l) => l.reduce((n, c, k) => {
      const p = l[k - 1];
      if (p && p.type === c.type) n += c.type === "choice" ? 6 : c.type === "ear" ? 3 : 10;
      if (c.type === "choice" && k === 0) n += 4;
      if ((c.review || c.type === "ear") && k > l.length / 2) n += 1;
      if (c.check) { const d = k - l.findIndex((x) => x.fresh && x.target === c.target); n += d < 0 || l.findIndex((x) => x.fresh && x.target === c.target) < 0 ? 100 : d < 3 ? 6 : 0; }
      return n;
    }, 0);
    let seq = shuffle(all), best = cost(seq);
    for (let i = 0; i < 800 && best > 0; i++) {
      const a = Math.floor(Math.random() * all.length), b = Math.floor(Math.random() * all.length), t = seq.slice();
      t.splice(b, 0, t.splice(a, 1)[0]);
      const c = cost(t); if (c <= best) { seq = t; best = c; }
    }
    return seq;
  }
  // かかる時間の見積もり（1枚あたりの秒。聞いて選ぶ形は短く、ひと話や組み立てる形は長い）
  const SEC = { tone: 15, cloze: 25, catch: 25, ear: 30, say: 40, spot: 30, pair: 30, guess: 50, next: 50, stance: 70, grow: 70, trim: 50, reply: 50, table: 70, choice: 60, story: 120 };
  const estMin = (l) => Math.max(1, Math.round(l.reduce((n, c) => n + (SEC[c.type] || 40), 0) / 60));
  const idOf = (w) => (S && S.ids[w]) || (byW(w) || {}).id;
  // カードの語は、その回に予定した id の語（同じ字の別の意味と取り違えない）
  const itemOf = (w) => BY.get(idOf(w)) || byW(w);

  /* ================= 画面の外わく ================= */
  const bar = () => `<div class="bar"><span class="logo" lang="zh-CN">熊猫</span><button class="round" data-act="prefs" aria-label="設定" style="margin-right:-10px">${I.gear}</button></div>`;
  const stalk = () => `<div class="stalk" role="progressbar" aria-label="進み具合" aria-valuemin="0" aria-valuemax="${S.list.length}" aria-valuenow="${S.i}">${S.list.map((_, k) => `<i class="${k < S.i ? "done" + (k === S.i - 1 && S.fresh1 ? " fresh" : "") : k === S.i ? "now" : ""}"></i>`).join("")}</div>`;
  const prac = (body) => { const left = S.list.length - S.i; return `<div class="prac"><header class="phead"><a class="quit" href="#today">${I.x}やめる</a>${stalk()}<span class="left">${left === 1 ? "最後の1問" : `あと${left}問`}</span></header><div class="body"><div id="q" style="display:flex;flex-direction:column">${body}</div><div id="after" class="after" aria-live="polite"></div></div><div id="tray"></div></div>`; };
  const nextBtn = () => `<button class="key" data-act="next">${S.i + 1 >= S.list.length ? "おわる" : "つぎへ"}</button>`;
  function tray(kind, h, p, foot) { $("#tray").innerHTML = `<div class="tray ${kind || ""}" role="status">${h ? `<h3>${h}</h3>` : ""}${p ? `<p>${p}</p>` : ""}${foot == null ? nextBtn() : foot}</div>`; requestAnimationFrame(() => view.scrollTo({ top: view.scrollHeight, behavior: "smooth" })); }
  // 3択。最初の答えで記録し、違ったらその場で正解を見せる
  function options(list, right, cb, isZh) {
    const el = document.createElement("div"); el.className = "opts";
    el.innerHTML = shuffle(list.map((x, i) => [x, i])).map(([x, i]) => `<button class="opt" data-i="${i}">${isZh ? zh(x[0]) + (x[1] ? `<span class="py">${esc(x[1])}</span>` : "") : jaHtml(x)}</button>`).join("");
    $("#q").append(el);
    $$(".opt", el).forEach((b) => { b.onclick = () => { $$(".opt", el).forEach((o) => { o.disabled = true; if (+o.dataset.i === right) o.classList.add("ok"); }); if (+b.dataset.i !== right) b.classList.add("no"); cb(+b.dataset.i === right, +b.dataset.i); }; });
    return el;
  }
  const after = (html) => { $("#after").innerHTML = html; };
  // 復習の理由。聞き取る・思い出す練習では答えの語を出さない
  function whyBar(c) {
    const hide = ["cloze", "catch", "say", "ear", "spot", "pair"].includes(c.type), w = c.target;
    const text = c.why ? (hide ? "この問題の語は、" : "") + c.why : c.retry ? `さっき迷った${hide ? "語" : "「" + w + "」"}を、別の形でもう一度だけ` : c.check ? "さっき出会った語が、1つ入っています" : "";
    if (!text) return "";
    const it = itemOf(w);
    return `<div class="why"><span>${!hide && w ? `<b lang="zh-CN">${esc(w)}</b>　` : ""}${jaHtml(text)}</span>${c.why && it ? `<button data-act="mute" data-id="${esc(it.id)}">もう出さない</button>` : ""}</div>`;
  }

  /* ================= 練習の種類 ================= */
  const KIND = { ear: "音で会う", tone: "音の形", guess: "見当をつける", next: "続きはどっち", stance: "本音はどっち", grow: "文を育てる", trim: "すっきり言う", reply: "あいづちを打つ", table: "注文を聞く", cloze: "どの語が聞こえた", catch: "何と言った", say: "言ってみる", spot: "まちがい探し", pair: "どちらの声", story: "今夜のひと話" };
  const KIND_SUB = { next: "つなぎ言葉まで聞いて、続きを予想する", stance: "言う順番で、本音が逆になる", grow: "短い文に語を差し込んで伸ばす", trim: "長い文から、省ける語を消す", reply: "返し方で、相手の反応が変わる", table: "3人の注文を聞いて出す", cloze: "文の中から、その語を聞き取る", catch: "文字なしで聞いて、意味を選ぶ", say: "日本語から、その語を思い出して言う", spot: "聞こえた文と違う語を、1つ見つける", pair: "日本語に合う声を、2つから選ぶ" };
  const D = {
    // 音で会う: 見出し語を音だけで聞いて意味を選ぶ。漢字とピンインは答えたあと
    ear(x, c, end) {
      const it = itemOf(c.target), ex = exs(it)[0];
      const others = shuffle(LEX.filter((y) => y !== it && y.kind === it.kind && gloss(y) !== gloss(it) && playable(y))).slice(0, 2);
      $("#q").innerHTML = `${whyBar(c)}${bigPlay(wordAudio(it), "ことばを聞く")}<div id="rev" class="reveal" hidden></div><h1 class="ask" id="aq">${c.fresh ? "新しいことばです。<br>" : ""}どんな意味だと思う？</h1>${c.fresh && ex ? `<p class="sub" style="margin:-6px 0 12px">わからなければ「文の中で聞く」で、使われ方から見当をつけてください。</p>` : ""}`;
      if (ex) $(".ear .chips").insertAdjacentHTML("beforeend", `<button class="text" data-say="${esc(ex[0])}">文の中で聞く</button>`);
      setTimeout(() => play(wordAudio(it), $(".ear .big")), 250);
      options([gloss(it)].concat(others.map(gloss)), 0, (ok) => {
        $("#aq").hidden = true; const r = $("#rev"); r.hidden = false;
        r.innerHTML = `${toneHtml(it)}${ex ? `<div class="z" lang="zh-CN" style="font-size:19px">${mark(ex[0], it.w)}</div><div class="py">${esc(ex[1])}</div><div class="j sub">${esc(ex[2])}</div>` : ""}`;
        tray(ok ? "good" : "soft", `${zh(it.w)} は「${esc(gloss(it))}」`, jaHtml(it.ja));
        if (ex) setTimeout(() => play(ex[0]), 500);
        end(c.fresh ? undefined : ok ? 2 : 0, "meaning");
      });
    },
    // 見当をつける: まず音だけ、次に漢字と文から意味を推測
    guess(x, c, end) {
      $("#q").innerHTML = `<h1 class="ask">まず、音だけ聞いてください</h1>${bigPlay(x.w)}<p class="sub" style="text-align:center">どんな場面で使いそうか、想像しながら。</p>`;
      setTimeout(() => play(x.w, $(".ear .big")), 250);
      tray("", "", "", `<button class="key" data-act="open">漢字と文を見る</button>`);
      ACT.open = () => {
        $("#tray").innerHTML = "";
        $("#q").innerHTML = `<div class="reveal">${toneHtml({ w: x.w, py: x.py })}<div class="z" lang="zh-CN">${mark(x.line[0], x.w)}</div>${sayBtn(x.line[0], "文を聞く")}</div><h1 class="ask">どういう意味だと思う？</h1>`;
        play(x.line[0]);
        options(x.opts, 0, (ok) => { tray(ok ? "good" : "soft", ok ? "そのとおり" : `「${esc(x.opts[0])}」でした`, `${esc(x.line[2])}<br>${jaHtml(x.note)}`); end(); });
      };
    },
    // 続きはどっち: つなぎ言葉までの前半を聞いて、後半を選ぶ
    next(x, c, end) {
      const v = c.v || 0, way = x.ways[v], all = x.ways.map((w) => w.end).concat(x.extra || []), full = way.head[0] + way.end[0];
      const head = mark(way.head[0], x.words[v]).includes("span") ? mark(way.head[0], x.words[v]) : mark(way.head[0], way.c);
      $("#q").innerHTML = `${whyBar(c)}<div class="half" style="display:grid;grid-template-columns:1fr 44px;gap:12px;align-items:center"><div><div class="z" lang="zh-CN">${head}……</div><div class="py">${esc(way.head[1])}…</div></div>${sayBtn(way.head[0], "前半を聞く")}</div><h1 class="ask" style="margin-top:18px">この続きは、どれだと思う？</h1>`;
      play(way.head[0]);
      options(all, v, (ok) => {
        play(full);
        tray(ok ? "good" : "soft", ok ? "そう続きます" : "続きはこうでした", `${esc(way.ja)}<br>${jaHtml(way.why)}`);
        after(`<p class="sub" style="margin:14px 0 8px">つなぎ言葉を替えると、続きも変わります。押すと聞けます。</p><div class="pieces">${x.ways.map((w, i) => `<button class="piece${i === v ? " used" : ""}" data-act="way" data-i="${i}"><b lang="zh-CN">${esc(w.c)}</b></button>`).join("")}</div><div id="alt"></div>`);
        ACT.way = (el) => { $$("[data-act=way]").forEach((o) => o.classList.toggle("used", o === el)); const w = x.ways[+el.dataset.i], f = w.head[0] + w.end[0]; $("#alt").innerHTML = `<div class="half" style="margin-top:12px"><div class="z" lang="zh-CN">${esc(f)}</div><div class="py">${esc(w.head[1] + " " + w.end[1])}</div><div class="j">${esc(w.ja)}</div></div>`; play(f); };
        end(ok ? 2 : 0);
      }, true);
    },
    // 本音はどっち: 同じ2つの事実を逆の順で言うと、本音が逆になる
    stance(x, c, end) {
      const me = c.v ? x.b : x.a, other = c.v ? x.a : x.b;
      $("#q").innerHTML = `${whyBar(c)}<div class="half" style="display:grid;grid-template-columns:1fr 44px;gap:12px;align-items:center"><div><div class="z" lang="zh-CN">${esc(me.line[0]).replace("虽然", '<span class="c">虽然</span>').replace("但是", '<span class="c">但是</span>')}</div><div class="py">${esc(me.line[1])}</div></div>${sayBtn(me.line[0])}</div><h1 class="ask" style="margin-top:18px">${esc(x.ask)}</h1>`;
      play(me.line[0]);
      options([me.means, other.means], 0, (ok) => {
        $$("#q .opts").forEach((e) => e.remove());
        const cut = other.line[0].replace(/^虽然|。$/g, "").split("，但是");
        after(`<div class="tray ${ok ? "good" : "soft"}"><h3>${ok ? "そう聞こえます" : `「${esc(me.means)}」のほうです`}</h3><p>${esc(me.line[2])}本音は「<span lang="zh-CN">但是</span>」のあとに出ます。</p></div><h1 class="ask" style="margin-top:18px">では「${esc(other.means)}」と伝えたい時は？<br>先に言うほうを選んでください。</h1><div class="opts" id="flip">${shuffle([0, 1]).map((i) => `<button class="opt" data-i="${i}">${zh(cut[i])}</button>`).join("")}</div>`);
        $$("#flip .opt").forEach((b) => { b.onclick = () => {
          const good = b.dataset.i === "0"; $$("#flip .opt").forEach((o) => { o.disabled = true; o.classList.toggle("ok", o.dataset.i === "0"); }); if (!good) b.classList.add("no");
          $("#after").insertAdjacentHTML("beforeend", `<div class="half" style="margin-top:14px;display:grid;grid-template-columns:1fr 44px;gap:12px;align-items:center"><div><div class="z" lang="zh-CN">${esc(other.line[0])}</div><div class="py">${esc(other.line[1])}</div><div class="j">${esc(other.line[2])}</div></div>${sayBtn(other.line[0])}</div>`);
          play(other.line[0]); tray(ok && good ? "good" : "soft", "", ""); end(ok && good ? 2 : 0);
        }; });
      });
    },
    // 文を育てる: 語を差し込む場所を選ぶ。1語ごとに竹が1節伸びる
    grow(x, c, end) {
      let toks = x.start.map((t) => t[0]), i = 0, miss = 0, wrongs = 0, fresh = -1;
      $("#q").innerHTML = `${whyBar(c)}<p class="sub">はじめ：${esc(x.ja)}</p><div id="gw"></div>`;
      const show = () => {
        const s = x.steps[i];
        $("#gw").innerHTML = `<h1 class="ask">${s ? `<span lang="zh-CN" class="c">${esc(s.add)}</span>${s.py ? `<span class="py" style="font-size:15px"> ${esc(s.py)}</span>` : ""}<br>どこに入る？` : "ここまで伸びました。<br>声に出してみてください"}</h1>
          <div class="grow"><svg class="gc" viewBox="0 0 60 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${cane(20, 18, 200 - 44 * (2 + i), 200, 44, "#4c9440", "#1f6a38")}${leaf(34, 200 - 44 * (2 + i) + 14, -30, .55, "#1f6a38")}</svg><div class="gs">${toks.map((t, k) => (s ? `<button class="gap" data-p="${k}" aria-label="${k + 1}番目に入れる"></button>` : "") + `<span class="gw ${k === fresh ? "new" : ""}" lang="zh-CN">${esc(t)}</span>`).join("")}${s ? `<button class="gap" data-p="${toks.length}" aria-label="最後に入れる"></button>` : ""}</div></div>
          ${i ? `<div class="half" style="margin-top:12px;display:grid;grid-template-columns:1fr 44px;gap:12px;align-items:center"><div><div class="py">${esc(x.steps[i - 1].line[1])}</div><div class="j">${esc(x.steps[i - 1].line[2])}</div></div>${sayBtn(x.steps[i - 1].line[0])}</div>` : ""}`;
        $$(".gap").forEach((b) => { b.onclick = () => {
          const p = +b.dataset.p;
          if (!s.at.includes(p)) { miss++; wrongs++; b.disabled = true; b.style.opacity = .3; if (wrongs < 2) { tray("soft", "", "そこには入りません。別の場所をためしてください。", ""); return; } }
          toks.splice(s.at[0], 0, s.add); const moved = s.at.includes(p) && p !== s.at[0], shown = wrongs > 1;
          wrongs = 0; fresh = s.at[0]; i++; show(); play(s.line[0]);
          const msg = `${shown ? "ここに入ります。" : ""}${moved ? "その位置でも通じます。ここではお手本の位置に置きます。" : ""}${jaHtml(s.note)}`;
          if (i === x.steps.length) { tray(miss > 1 ? "soft" : "good", "文が育ちました", msg); end(miss > 1 ? 0 : 2); } else tray("good", "", msg, "");
        }; });
      };
      show();
    },
    // すっきり言う: 長い文から、会話なら省ける語を消す
    trim(x, c, end) {
      const off = new Set(); let tries = 0, hinted = false;
      $("#q").innerHTML = `${whyBar(c)}<h1 class="ask">会話なら省ける語を、${x.drop.length}つ消してください</h1><div class="half"><div class="cut" lang="zh-CN">${x.parts.map((t, i) => `<button data-i="${i}" aria-pressed="false">${esc(t)}</button>`).join("")}</div><div class="j" style="margin-top:6px">${esc(x.long[2])}</div></div><div style="margin-top:10px">${sayBtn(x.long[0])}</div>`;
      play(x.long[0]);
      tray("", "", "", `<button class="key" data-act="trimok" disabled>これで言う</button>`);
      $$(".cut button").forEach((b) => { b.onclick = () => { const i = +b.dataset.i; off.has(i) ? off.delete(i) : off.add(i); b.classList.toggle("gone", off.has(i)); b.setAttribute("aria-pressed", off.has(i)); $("[data-act=trimok]").disabled = !off.size; }; });
      ACT.trimok = () => {
        const rest = [...off].filter((i) => !x.drop.includes(i)), left = x.drop.filter((i) => !off.has(i)), over = rest.filter((i) => !(x.may || []).includes(i));
        // 意味が変わる消し方は1回だけ知らせる。足りない・別の語を消したは、1回だけ声をかけて、そのまま進めてもよい
        if (over.length && !tries) { tries = 1; return tray("soft", "", "それを消すと、言いたいことが変わります。文と文をつなぐ語に注目してください。", `<button class="key" data-act="trimok">これで言う</button>`); }
        if (!over.length && (left.length || rest.length) && !hinted) { hinted = true; return tray("", "", rest.length ? "それでも通じます。ただ、ふつうは残すほうの語です。もう一方を消してみてください。" : "それでも自然です。もう1つ消せます。このままでよければ、もう一度押してください。", `<button class="key" data-act="trimok">これで言う</button>`); }
        $$(".cut button").forEach((b) => { b.disabled = true; b.classList.toggle("gone", x.drop.includes(+b.dataset.i)); });
        after(`<div class="half" style="margin-top:14px;display:grid;grid-template-columns:1fr 44px;gap:12px;align-items:center"><div><div class="z" lang="zh-CN">${esc(x.short[0])}</div><div class="py">${esc(x.short[1])}</div><div class="j">${esc(x.short[2])}</div></div>${sayBtn(x.short[0])}</div>`);
        play(x.short[0]); tray(tries ? "soft" : "good", tries ? "消せるのはここでした" : "すっきりしました", `${jaHtml(x.note)}<br>長いほうも正しい文です。きちんと説明したい時に使えます。`); end(tries ? 0 : 2);
      };
    },
    // あいづちを打つ: 返し方で、相手の反応が変わる（記録はつけない）
    reply(x, c, end) {
      $("#q").innerHTML = `<div class="them">${face("face")}<div class="b"><div class="z" lang="zh-CN">${esc(x.p[0])}</div><div class="py">${esc(x.p[1])}</div><div class="acts">${sayBtn(x.p[0])}</div></div></div><h1 class="ask" style="margin-top:14px">何と返す？</h1>`;
      play(x.p[0]);
      const el = options(x.r.map((r) => r.line), -1, (_, i) => {
        const r = x.r[i]; el.remove(); $("#q .ask").remove();
        $("#q").insertAdjacentHTML("beforeend", `<div class="me"><div class="b"><div class="z" lang="zh-CN">${esc(r.line[0])}</div><div class="j">${esc(r.line[2])}</div></div></div><div class="them" id="bk" hidden>${face("face")}<div class="b"><div class="z" lang="zh-CN">${esc(r.back[0])}</div><div class="py">${esc(r.back[1])}</div><div class="j">${esc(r.back[2])}</div><div class="acts">${sayBtn(r.back[0])}</div></div></div>`);
        play(r.line[0]).then(() => { const b = $("#bk"); if (!b) return; b.hidden = false; play(r.back[0]); tray(r.ok ? "good" : "soft", "", r.ok ? "話が続きました。ほかの返し方もためせます。" : "相手が戸惑っています。別の返し方もためしてみてください。", `<div style="display:grid;gap:10px"><button class="key line" data-act="rere">別の返し方をためす</button>${nextBtn()}</div>`); ACT.rere = () => D.reply(x, c, () => {}); });
        end();
      }, true);
    },
    // 注文を聞く: 3人の注文を聞いて、誰に何を出すか（記録はつけない）
    table(x, c, end) {
      const got = [null, null, null]; let cur = 0;
      const items = shuffle(x.items.map((t, i) => [t.split("|"), i]));
      $("#q").innerHTML = `<h1 class="ask">${esc(x.title)}：誰に何を出す？</h1><p class="sub">人を押すと、注文が聞けます。</p><div class="seats">${x.orders.map((o, i) => `<button data-i="${i}" aria-pressed="false">${WHO[o.who] ? who(WHO[o.who]) : face("who")}<b lang="zh-CN">${esc(o.who)}</b><span class="tray1 got" lang="zh-CN"></span></button>`).join("")}</div><h2 class="sub" style="margin:18px 0 8px">出すもの</h2><div class="cups" id="its" style="grid-template-columns:repeat(${items.every(([t]) => DRINK_BY[t[0]]) ? 5 : 3},1fr)">${items.map(([t, i]) => `<button data-i="${i}" aria-label="${esc(t[0])}（${esc(t[1])}）">${DRINK_BY[t[0]] ? cup(DRINK_BY[t[0]]) : ""}<b lang="zh-CN">${esc(t[0])}</b>${DRINK_BY[t[0]] ? "" : `<small>${esc(t[1])}</small>`}</button>`).join("")}</div>`;
      const seats = $$(".seats button"), sel = (i, p) => { cur = i; seats.forEach((s, k) => s.setAttribute("aria-pressed", k === i)); if (p) play(x.orders[i].line[0]); };
      seats.forEach((s, i) => { s.onclick = () => sel(i, true); }); sel(0, true);
      $$("#its button").forEach((b) => { b.onclick = () => {
        got[cur] = +b.dataset.i; const nm = x.items[got[cur]].split("|")[0]; $(".got", seats[cur]).innerHTML = DRINK_BY[nm] ? cup(DRINK_BY[nm]) : esc(nm);
        const n = got.findIndex((g) => g === null);
        if (n >= 0) return sel(n, true);
        tray("", "", "", `<button class="key" data-act="serve">これで出す</button>`);
        ACT.serve = () => {
          const bad = x.orders.filter((o, i) => got[i] !== o.item).length;
          seats.forEach((s) => { s.onclick = null; }); $("#its").remove();
          after(x.orders.map((o, i) => `<div class="half" style="margin-top:10px;display:grid;grid-template-columns:1fr 44px;gap:12px;align-items:center"><div><p class="sub"><b lang="zh-CN">${esc(o.who)}</b>　${got[i] === o.item ? "合っています" : `正しくは${esc(x.items[o.item].split("|")[1])}`}</p><div class="z" lang="zh-CN">${esc(o.line[0])}</div><div class="py">${esc(o.line[1])}</div><div class="j">${esc(o.line[2])}</div></div>${sayBtn(o.line[0])}</div>`).join(""));
          tray(bad ? "soft" : "good", bad ? `${bad}人が「頼んだのと違う」と言っています` : "全員そろいました", ""); end();
        };
      }; });
    },
    // どの語が聞こえた: 文を聞いて、空いている所の語を選ぶ
    cloze(x, c, end) {
      const z = c.line[0];
      $("#q").innerHTML = `${whyBar(c)}<div class="half" style="display:grid;grid-template-columns:1fr 44px;gap:12px;align-items:center"><div><div class="z" lang="zh-CN" id="cz">${blank(z, c.at)}</div><div class="j">${esc(c.line[2])}</div></div>${sayBtn(z)}</div><h1 class="ask" style="margin-top:18px">どの語が聞こえた？</h1>`;
      play(z, $("#q .say"));
      const ws = [c.target].concat(E.foils(c));
      options(ws.map((w) => [w, (E.word(w) || {}).py]), 0, (ok) => {
        const it = itemOf(c.target); $("#cz").innerHTML = mark(z, c.target);
        $("#cz").insertAdjacentHTML("afterend", `<div class="py">${esc(c.line[1])}</div>`);
        tray(ok ? "good" : "soft", ok ? "聞き取れました" : `「${zh(c.target)}」でした`, it ? jaHtml(it.ja) : ""); play(z); end(ok ? 2 : 0);
      }, true);
    },
    // まちがい探し: 1語だけ替えた文を見ながら聞き、違う語を押す
    spot(x, c, end) {
      const z = c.line[0], sw = E.swapped(c), it = itemOf(c.target);
      if (!sw) return D.catch(x, c, end);
      $("#q").innerHTML = `${whyBar(c)}<h1 class="ask">1つだけ、声と違う語があります。<br>どれ？</h1><div class="cut" lang="zh-CN">${sw.cells.map((t, i) => `<button data-i="${i}">${esc(t.t)}</button>`).join("")}</div><div style="margin-top:12px">${sayBtn(z, "もう一度聞く")}</div>`;
      play(z, $("#q .say"));
      $$(".cut button").forEach((b) => { b.onclick = () => {
        const ok = sw.cells[+b.dataset.i].hit;
        $$(".cut button").forEach((o) => { o.disabled = true; if (sw.cells[+o.dataset.i].hit) o.classList.add("gone"); });
        after(`<div class="half" style="margin-top:14px;display:grid;grid-template-columns:1fr 44px;gap:12px;align-items:center"><div><div class="z" lang="zh-CN">${mark(z, c.target)}</div><div class="py">${esc(c.line[1])}</div><div class="j">${esc(c.line[2])}</div></div>${sayBtn(z)}</div>`);
        tray(ok ? "good" : "soft", ok ? "見つけました" : `違ったのは「${zh(sw.foil)}」です`, `声は「${zh(c.target)}」と言っています。${it ? jaHtml(it.ja) : ""}`); play(z); end(ok ? 2 : 0);
      }; });
    },
    // どちらの声: 日本語を見て、合う声を2つから選ぶ（文字は答えたあと）
    pair(x, c, end) {
      const o = E.rival(c), it = itemOf(c.target); if (!o) return D.catch(x, c, end);
      const two = shuffle([[c.line, 1], [o, 0]]);
      $("#q").innerHTML = `${whyBar(c)}<p class="saybig">${esc(c.line[2])}</p><h1 class="ask">こう言っているのは、どちらの声？</h1><div class="opts" id="pr">${two.map((t, i) => `<div style="display:grid;grid-template-columns:44px 1fr;gap:12px;align-items:center">${sayBtn(t[0][0], `${i + 1}つ目を聞く`)}<button class="opt" data-i="${i}">${i + 1}つ目</button></div>`).join("")}</div>`;
      const says = $$("#pr .say"), idle = () => says[1].isConnected && !$("#after").innerHTML;
      play(two[0][0][0], says[0]).then((ok) => { if (ok && idle()) setTimeout(() => { if (idle()) play(two[1][0][0], says[1]); }, 500); });
      $$("#pr .opt").forEach((b) => { b.onclick = () => {
        const ok = !!two[+b.dataset.i][1];
        $$("#pr .opt").forEach((q) => { q.disabled = true; if (two[+q.dataset.i][1]) q.classList.add("ok"); }); if (!ok) b.classList.add("no");
        after(two.map(([l, k], i) => `<div class="half" style="margin-top:10px;display:grid;grid-template-columns:1fr 44px;gap:12px;align-items:center"><div><p class="sub">${i + 1}つ目</p><div class="z" lang="zh-CN">${k ? mark(l[0], c.target) : esc(l[0])}</div><div class="py">${esc(l[1])}</div><div class="j">${esc(l[2])}</div></div>${sayBtn(l[0])}</div>`).join(""));
        tray(ok ? "good" : "soft", ok ? "聞き分けました" : `${two.findIndex((t) => t[1]) + 1}つ目でした`, it ? `${zh(it.w, "c")}　${jaHtml(it.ja)}` : ""); play(c.line[0]); end(ok ? 2 : 0);
      }; });
    },
    // 何と言った: 文字なしで聞いて、意味を選ぶ
    catch(x, c, end) {
      $("#q").innerHTML = `${whyBar(c)}<h1 class="ask">文字なしで聞いてください。<br>何と言った？</h1>${bigPlay(c.line[0])}<div id="rev" class="reveal" hidden></div>`;
      setTimeout(() => play(c.line[0], $(".ear .big")), 250);
      options([c.line[2]].concat(E.meanings(c)), 0, (ok) => {
        const it = itemOf(c.target), r = $("#rev"); r.hidden = false;
        r.innerHTML = `<div class="z" lang="zh-CN">${mark(c.line[0], c.target)}</div><div class="py">${esc(c.line[1])}</div>`;
        tray(ok ? "good" : "soft", ok ? "聞き取れました" : "こう言っていました", it ? `${zh(it.w, "c")}　${jaHtml(it.ja)}` : ""); play(c.line[0]); end(ok ? 2 : 0);
      });
    },
    // 言ってみる: 日本語と空いた文を見て、文ごと声に出す。マイクなしでも自分で判定して進む
    say(x, c, end) {
      const z = c.line[0];
      $("#q").innerHTML = `${whyBar(c)}<h1 class="sub" style="font-weight:500;font-size:15px">空いている所を思い出して、文ごと声に出しましょう</h1><p class="saybig">${esc(c.line[2])}</p><div class="half"><div class="z" lang="zh-CN" id="sz">${blank(z, c.at)}</div></div>
        <div class="saywrap" id="sw">${Mic.available() ? `<button class="mic" data-act="mic" aria-label="話す">${I.mic}</button><p class="sub" id="mt">押して話す</p>` : ""}<button class="text" data-act="model">${Mic.available() ? "マイクなしで、" : ""}声に出してから答えを聞く</button></div>`;
      ACT.model = (heard) => {
        $("#sz").innerHTML = mark(z, c.target); $("#sz").insertAdjacentHTML("afterend", `<div class="py">${esc(c.line[1])}</div><div style="margin-top:8px">${sayBtn(z)}</div>`);
        $("#sw").innerHTML = typeof heard === "string" && heard ? `<p class="sub">聞き取れた文：<span lang="zh-CN">${esc(heard)}</span></p>` : "";
        play(z);
        tray("", "出てきましたか？", "少し違っていても、意味が通じる言い方なら「言えた」で大丈夫です。声調は、見本を聞いて自分の声と比べてください。", `<div class="three"><button class="key line" data-act="selfg" data-g="0">出てこなかった</button><button class="key line" data-act="selfg" data-g="1">あやしかった</button><button class="key" data-act="selfg" data-g="2">言えた</button></div>`);
        ACT.selfg = (el) => { const g = +el.dataset.g; end(g); ACT.next(); };
      };
      ACT.mic = (el) => {
        if (Mic.live) { Mic.stop(); return; }
        el.classList.add("live"); el.innerHTML = I.stop; $("#mt").textContent = "聞いています。話し終えたらもう一度押してください";
        Mic.start(({ text, ended, reason }) => {
          if (!ended) { if (text) $("#mt").textContent = text; return; }
          el.classList.remove("live");
          if (text) ACT.model(text); else { el.innerHTML = I.mic; $("#mt").textContent = micError(reason) + "　マイクなしでも進めます。"; }
        });
      };
    },
    // 音の形: 声調を線の形で聞き分ける（2声と3声、1声と4声を取り違えやすい）
    tone(x, c, end) {
      const it = byW(x.w), f = pick(x.foils), right = x.tones.join("");
      const desc = (ts) => ts.map((t) => TONE_JA[t]).join("、");
      $("#q").innerHTML = `<h1 class="ask">聞こえた音の形は？</h1>${bigPlay(x.w)}<div class="opts" style="grid-template-columns:1fr 1fr">${shuffle([x.tones, f]).map((t) => `<button class="opt shape" data-t="${t.join("")}"><span>${t.map(line).join("")}</span>${desc(t)}</button>`).join("")}</div>`;
      setTimeout(() => play(x.w, $(".ear .big")), 250);
      $$(".shape").forEach((b) => { b.onclick = () => {
        const ok = b.dataset.t === right; $$(".shape").forEach((o) => { o.disabled = true; o.classList.toggle("ok", o.dataset.t === right); }); if (!ok) b.classList.add("no");
        after(`<div class="reveal" style="margin-top:14px">${toneHtml(it || x)}</div>`);
        tray(ok ? "good" : "soft", ok ? "聞き分けられました" : `${x.tones.map((n) => n + "声").join("と")}でした`, `${zh(x.w)}（${esc(gloss(it || x))}）。もう一度押して、音の高さの動きを確かめてください。`); play(x.w); end();
      }; });
    },
    // 今夜のひと話: まず音だけ。途中で一度止めて、オチを予想する
    story(x, c, end) {
      $("#q").innerHTML = `<h1 style="font-size:28px;font-weight:900;margin-bottom:4px">${esc(x.title)}</h1><p class="sub" style="margin-bottom:14px">まず音だけで。文字は、聞いたあとに出ます。</p><ol class="story">${x.lines.map((l, i) => `<li class="veil" data-i="${i}" ${i < x.stop ? "" : "hidden"}><button data-act="sline" data-i="${i}"><span class="z" lang="zh-CN">${esc(l[0])}</span><span class="py">${esc(l[1])}</span><span class="j">${esc(l[2])}</span></button></li>`).join("")}</ol><div id="stq"></div>`;
      const lis = $$(".story li"), here = $(".story");
      ACT.sline = (el) => play(x.lines[+el.dataset.i][0]);
      const run = async (a, b) => { for (let i = a; i < b; i++) { const li = lis[i]; if (!li.isConnected) return false; li.hidden = false; li.classList.add("now"); li.scrollIntoView({ block: "nearest", behavior: "smooth" }); await play(x.lines[i][0]); li.classList.remove("now"); if (!here.isConnected) return false; li.classList.remove("veil"); } return true; };
      let asked = false;
      const ask = () => { if (asked) return; asked = true; $("#tray").innerHTML = ""; $("#stq").innerHTML = `<h1 class="ask" style="margin-top:16px">${esc(x.ask)}</h1>`;
        const q = document.createElement("div"); $("#stq").append(q);
        const el = document.createElement("div"); el.className = "opts"; el.innerHTML = shuffle(x.opts.map((t, i) => [t, i])).map(([t, i]) => `<button class="opt" data-i="${i}">${jaHtml(t)}</button>`).join(""); q.append(el);
        $$(".opt", el).forEach((b) => { b.onclick = () => { const ok = b.dataset.i === "0"; $("#stq").innerHTML = ""; run(x.stop, x.lines.length).then((k) => { if (!k) return; tray(ok ? "good" : "soft", ok ? "読みどおりでした" : "こういうオチでした", "行を押すと、その文をもう一度聞けます。", `<div style="display:grid;gap:10px"><button class="key line" data-act="replay">通してもう一度聞く</button>${nextBtn()}</div>`); ACT.replay = () => run(0, x.lines.length); }); end(); }; });
      };
      tray("", "", "", `<button class="key line" data-act="skip">文字を出して先へ</button>`);
      ACT.skip = () => { stopAudio(); lis.slice(0, x.stop).forEach((l) => l.classList.remove("veil")); ask(); };
      (async () => { for (let i = 0; i < x.stop; i++) { if (asked || !here.isConnected) return; if (!(await run(i, i + 1))) return; } if (here.isConnected) ask(); })();
    }
  };
  // 次の練習を2つから選ぶ（1回に3か所まで）
  function chooseCard(c) {
    $("#q").innerHTML = `<h1 class="ask">次はどちらにする？</h1><div class="topics">${c.options.map((o, i) => `<button data-act="choose" data-i="${i}"><i lang="zh-CN">${["选", "择"][i]}</i><span><b>${KIND[o.type]}</b><small>${KIND_SUB[o.type] || ""}</small></span></button>`).join("")}</div>`;
    ACT.choose = (el) => { S.list[S.i] = c.options[+el.dataset.i]; saveS(); route(); };
  }

  // 1枚の終わり。g: 2 できた / 1 あやしい / 0 迷った / undefined 記録しない
  function finish(c, g, skillOverride) {
    if (c.done) return; c.done = 1;
    const sk = skillOverride || (X.TYPES[c.type] || {}).skill, w = c.target, id = w && idOf(w);
    if (c.type !== "ear") E.seen(hist, c, now()); else if (w) hist.w[w] = "ear";
    saveHist();
    if (id) {
      if (c.fresh) R.meet("w:" + id);
      if (sk && g != null && (c.review || c.check || c.retry || c.fresh || recOf(BY.get(id)))) {
        R.grade("w:" + id, g, sk);
        S.fresh1 = g === 2 && !!(c.check || c.fresh);
        // 迷った語は、同じ回の少し後に別の形でもう1回だけ。1回に2語まで（多いとしつこくなる）
        if (g === 0 && !S.again.includes(w) && S.again.length < 2 && S.i < S.list.length - 2) {
          const used = new Set(S.list.flatMap((y) => [y.id].concat((y.options || []).map((o) => o.id))));
          const own = BY.get(id), r = own && sense(own) ? ownForms(own).find((y) => !used.has(y.id) && !used.has(y.line[0])) || null : E.pickForm(w, hist, { easy: true, used });
          S.again.push(w);
          if (r) S.list.splice(Math.min(S.i + 3, S.list.length - 1), 0, Object.assign(r, { retry: true }));
        }
      }
      if (!S.met.includes(id)) S.met.push(id);
    }
    (c.words || []).forEach((x) => { const i2 = idOf(x); if (i2 && !S.met.includes(i2) && recOf(BY.get(i2))) S.met.push(i2); });
    saveS();
  }

  /* ================= 画面 ================= */
  const P = {};
  P.today = () => {
    if (!S || (S.day !== today() && !sessMid())) { S = buildSession(); saveS(); }
    const done = sessDone(), mid = sessMid(), first = !Object.keys(R.all()).length && !store.get("checked", 0);
    const fresh = S.fresh.map((id) => BY.get(id)).filter(Boolean);
    // 見出しは短い意味を2つまで（長いとパンダや竹にかかる）
    const g = fresh.filter(isConj).concat(fresh).map(gloss).filter((x, i, a) => x && a.indexOf(x) === i && x.length <= 9).sort((a, b) => a.length - b.length);
    const two = g.length >= 2 && g[0].length + g[1].length <= 12;
    const title = first ? "はじめまして。<br>まず、知っている<br>語から。" : done ? "今日はここまで。" : two ? `「${esc(g[0])}」と<br>「${esc(g[1])}」の日` : g.length ? `「${esc(g[0])}」の日` : fresh.length ? "新しいことばの日" : "思い出す日";
    return `<section class="field hero">${bar()}<h1>${title}</h1>${HERO()}</section>
    <section class="sheet1">
      ${first ? `<h2 class="h2">はじめに、知っている語を外します</h2><p class="sub" style="margin-bottom:14px">1・2級の語を音で聞いて、意味を選ぶだけです。わかった語は毎日の練習に出さず、35日後に一度だけ確かめます。5分ほど。</p><a class="key" href="#check">知っている語を外す</a><div class="alt"><a href="#practice"><span><b>外さずに、今日の練習をはじめる</b><small>新しい語に、すでに知っている語が混ざります</small></span>${I.next}</a></div>` : ""}
      ${first ? "" : done ? `<p class="sub" style="margin-bottom:18px">今日の分は終わりました。次の復習は、間をあけて出てきます。</p>` : `<ol class="plan" aria-label="今日の${S.list.length}問"><li style="flex:1"><div>${S.list.map((_, k) => `<i class="${k < S.i ? "done" : ""}"></i>`).join("")}</div>${S.list.length}問・${estMin(S.list.slice(S.i))}分ほど</li></ol>`}
      ${first ? "" : done ? `<button class="key" data-act="more">新しいことばを、もう3つ</button>` : S.list.length ? `<a class="key" href="#practice">${mid ? `続きから（あと${S.list.length - S.i}問）` : `今日の${S.list.length}問をはじめる`}</a>` : `<p class="sub">いま出せる練習がありません。</p>`}
      ${fresh.length && !done && !first ? `<h2 class="h2" style="margin-top:24px">新しい${fresh.length}語<span class="sub" style="font-weight:400">　まず音から</span></h2>
      <div class="new4">${fresh.map((it) => `<button data-say="${esc(wordAudio(it) || exs(it)[0][0])}" class="say">${I.play}<span>${esc(gloss(it).replace(/（[^）]*）/g, ""))}</span></button>`).join("")}</div>` : ""}
      <div class="alt">
        <a href="#talk"><span><b>${done ? "今日のことばで話す" : "先に話したい"}</b><small>今日のことばを使って、Claudeと短く話す</small></span>${I.next}</a>
      </div>
    </section>`;
  };
  P.practice = () => {
    if (!S || S.i >= S.list.length) { location.replace(S && S.list.length ? "#done" : "#today"); return null; }
    return prac("");
  };
  function drawCard() {
    const c = S.list[S.i];
    if (c.type === "choice") return chooseCard(c);
    const x = c.type === "tone" ? TONES.find((t) => t.id === c.id) || TONES.find((t) => t.w === c.target) : E.item(c.id) || c;
    if (!x || !D[c.type]) { S.i++; saveS(); return route(); }
    const it = c.target && itemOf(c.target);
    if (it) prefetch([wordAudio(it), ...exs(it).map((e) => e[0])].filter(Boolean));
    if (c.line) prefetch([c.line[0]]);
    try { D[c.type](x, c, (g, sk) => finish(c, g, sk)); } catch (e) { console.error(e); S.i++; saveS(); route(); }
  }
  P.done = () => {
    const seen = (S ? S.met : []).map((id) => BY.get(id)).filter((it) => it && recOf(it));
    return `<div class="end"><section class="field">${bar()}<h1 style="margin-top:12px;position:relative;z-index:1">今日はここまで。</h1>${END_ART()}</section>
      <section class="sheet1"><h2 class="h2">今日のことばと、次に会う日</h2><ul class="got">${seen.map((it) => { const r = recOf(it); return `<li><span style="color:var(--ink)"><b lang="zh-CN">${esc(it.w)}</b>　${esc(gloss(it))}</span><em>${C.STAGE_SHORT[r.st || 0]}</em><span>${r.off ? "出さない" : "次は" + C.nextLabel(r.due)}</span></li>`; }).join("")}</ul>
      <div style="display:grid;gap:10px;margin-top:20px"><a class="key" href="#talk">今日のことばで話す</a><a class="text" href="#today" style="display:grid;place-items:center">おしまいにする</a></div></section></div>`;
  };

  /* はじめの実力確認: HSK1〜2級の語を音だけで聞いて意味を選ぶ。わかった語は35日後の確認だけに回す */
  let CK = null;
  P.check = () => {
    if (!CK) {
      const pool = ORDER.filter((it) => (it.hsk || 9) <= 2 && it.kind === "単語" && SAME_W[it.w] === 1 && !AFFIX(it) && wordAudio(it) && !recOf(it)).slice(0, 60);
      CK = { list: pool, i: 0, known: 0 };
    }
    if (CK.i >= CK.list.length) {
      store.set("checked", 1);
      const n = CK.known; CK = null; S = null; store.del("sess2");
      return `<section class="field pagehead">${bar()}<h1>確認しました</h1><p>${n}語を、知っている語として外しました。35日後に一度だけ確かめます。</p></section><section class="sheet1"><a class="key" href="#today">今日の練習へ</a></section>`;
    }
    const it = CK.list[CK.i];
    const bare = (t) => t.replace(/[〜～・、（）()…\s]/g, ""), mine = bare(gloss(it));
    const close = (t) => { const b = bare(t); return !b || b.includes(mine) || mine.includes(b) || b.slice(0, 2) === mine.slice(0, 2); };
    const others = [];
    shuffle(LEX.filter((y) => y !== it && y.kind === it.kind && (y.hsk || 9) <= 3 && !close(gloss(y)))).forEach((y) => { if (others.length < 2 && !others.some((o) => bare(gloss(o)) === bare(gloss(y)))) others.push(y); });
    const opts = shuffle([[gloss(it), 1], ...others.map((y) => [gloss(y), 0]), ["わからない", -1]].slice(0, 3)).concat([["わからない", -1]]);
    setTimeout(() => play(wordAudio(it), $(".ear .big")), 200);
    return `<div class="prac"><header class="phead"><a class="quit" href="#today" data-act="ckstop">${I.x}やめる</a><div class="stalk" aria-hidden="true" style="display:block;height:10px;border-radius:5px;background:var(--grow-soft);overflow:hidden"><i style="display:block;height:100%;width:${Math.round(100 * CK.i / CK.list.length)}%;background:var(--grow-2);border-radius:5px"></i></div><span class="left">${CK.i + 1} / ${CK.list.length}</span></header><div class="body"><p class="sub">知っている語を外します。わからない語は、そのまま練習に出てきます。</p>${bigPlay(wordAudio(it))}<h1 class="ask">意味は？</h1><div class="opts">${opts.map(([t, ok]) => `<button class="opt" data-act="ck" data-ok="${ok}">${esc(t)}</button>`).join("")}</div></div><div id="tray"></div></div>`;
  };

  /* 道のり */
  P.path = () => {
    const conj = ORDER.filter((it) => isConj(it) && it.stage);
    const st = STAGES.map((s, i) => { const ws = conj.filter((it) => it.stage === i + 1); const met = ws.filter((it) => { const r = recOf(it); return r && (r.n || r.known); }).length; const learned = ws.filter((it) => (recOf(it) || {}).b >= C.PARAMS.learnedBox).length; return { s, ws, met, learned }; });
    let here = st.findIndex((x) => x.met < x.ws.length); if (here < 0) here = st.length - 1;
    const t = C.tally(R, ITEMS);
    const lv = [1, 2, 3, 4].map((h) => { const ws = ORDER.filter((it) => it.hsk === h); return [h, ws.length, ws.filter((it) => { const r = recOf(it); return r && (r.n || r.known); }).length]; });
    return `<section class="field pagehead">${bar()}<h1>道のり</h1><p>接続詞は6つの段で進みます。1つの段で、言えることが1つ増えます。</p></section>
      <ol class="path">${st.map((x, i) => { const cls = x.ws.length && x.learned === x.ws.length ? "done" : i === here ? "now" : ""; return `<li class="unit ${i === here ? "here" : i > here ? "later" : ""}"><div class="cane ${cls}">${cls === "done" ? `<svg class="leaf" viewBox="0 0 48 24" aria-hidden="true">${leaf(2, 16, -8, .95, "var(--grow-2)")}</svg>` : ""}${i === here ? face("head") : ""}</div><div class="u"><h2>${esc(x.s)}</h2><p class="ws" lang="zh-CN">${x.ws.slice(0, 8).map((it) => esc(it.w)).join("　")}${x.ws.length > 8 ? "　…" : ""}</p>${i === here ? `<p class="sub">${x.ws.length}語のうち ${x.met}語に出会い、${x.learned}語を覚えました。</p><a class="key" href="#today">今日の練習へ</a>` : x.met ? `<p class="sub">${x.met} / ${x.ws.length}語に出会いました</p>` : ""}</div></li>`; }).join("")}</ol>
      <section class="sheet1" style="padding-top:0"><h2 class="h2">HSK 2026年版の級ごと（録音のある語）</h2><ul class="got">${lv.map(([h, n, m]) => `<li><span style="color:var(--ink)">${h}級</span><em>${m} / ${n}</em><span>出会った語</span></li>`).join("")}</ul>
      <p class="note">いま ${t.total - t.notYet} / ${t.total} 語に出会いました。例文と録音が増えると、出せる語も増えます。</p></section>`;
  };

  /* ことば */
  const KINDS = ["接続詞", "つなぎ言葉", "フレーズ", "単語"];
  let wordSeg = store.get("wseg", "接続詞"), wordLv = store.get("wlv", 1);
  const lvHtml = (it) => { const r = recOf(it); const n = !r || (!r.n && !r.known) ? 0 : (r.st || 0) + 1; return `<span class="lv"><u aria-hidden="true">${[1, 2, 3, 4].map((i) => `<s class="${i <= n ? "f" : ""}"></s>`).join("")}</u>${r && r.off ? "出さない" : n ? C.STAGE[n - 1] : "まだ"}</span>`; };
  P.words = () => {
    const t = C.tally(R, ITEMS), n = t.stage;
    let list = ORDER.filter((it) => it.kind === wordSeg);
    let groups;
    if (wordSeg === "接続詞") groups = STAGES.map((s, i) => [s, list.filter((it) => it.stage === i + 1)]).concat([["そのほか", list.filter((it) => !it.stage)]]);
    else if (wordSeg === "単語") groups = [[`HSK ${wordLv}級`, list.filter((it) => (it.hsk || 5) === wordLv)]];
    else groups = [[wordSeg, list]];
    return `<section class="field">${bar()}<h1 style="font-size:32px;font-weight:900;margin-top:10px">使えることば</h1><div class="grove" role="img" aria-label="出会った${n[0]}、わかる${n[1]}、言える${n[2]}、会話で使えた${n[3]}">${n.map((c, i) => `<div><b>${c}</b>${"<i></i>".repeat(Math.min(12, Math.ceil(c / 10)))}<span>${C.STAGE[i]}</span></div>`).join("")}</div></section>
      <section class="sheet1"><p class="sub" style="margin-bottom:14px">竹の1節が10語。使えるようになると、右の竹へ移ります。</p>
      <div class="seg">${KINDS.map((k) => `<button data-act="seg" data-k="${k}" aria-pressed="${k === wordSeg}">${k === "つなぎ言葉" ? "つなぎ" : k}</button>`).join("")}</div>
      ${wordSeg === "単語" ? `<div class="seg" style="margin-top:-8px">${[1, 2, 3, 4, 5].map((h) => `<button data-act="wlv" data-v="${h}" aria-pressed="${h === wordLv}">${h < 5 ? h + "級" : "ほか"}</button>`).join("")}</div>` : ""}
      ${groups.filter((g) => g[1].length).map(([h, ws]) => `<h2 class="fn">${esc(h)}</h2><ul class="wl">${ws.map((it) => `<li><button data-word="${esc(it.id)}"><span><span class="z" lang="zh-CN">${esc(it.w)}</span><span class="py">${esc(it.py)}</span></span><span class="j">${esc(gloss(it))}</span>${lvHtml(it)}</button></li>`).join("")}</ul>`).join("")}
      <p class="note">録音のある語だけを並べています。</p></section>`;
  };

  /* 会話（Claude） */
  const talkWords = () => {
    const ids = S ? S.met.concat(S.fresh) : [];
    const recent = Object.entries(R.all()).filter(([k, r]) => k.startsWith("w:") && r.n && now() - r.t < 7 * C.DAY).sort((a, b) => b[1].t - a[1].t).map(([k]) => k.slice(2));
    return [...new Set(ids.concat(recent))].map((id) => BY.get(id)).filter(Boolean).slice(0, 6);
  };
  const TOPICS = [["新", "今日のことばを使う", "", "上海での世間話。今日のことばが自然に出る話題で"], ["饭", "会食の席で", "初対面のあいさつ、料理、仕事の話", "取引先との会食。初対面のあいさつ、料理、仕事の話"], ["酒", "飲みに行く", "乾杯、断り方、2軒目", "仕事のあとに友達と飲みに行く。乾杯、お酒の断り方、2軒目"], ["周", "週末の話", "何をした、どこへ行った", "週明けに、週末に何をしたか話す"], ["随", "なんでも", "話したいことから始める", "自由な雑談"]];
  let turns = store.get("turns", 8);
  P.talk = () => {
    const ws = talkWords();
    if (!IN_CLAUDE) return `<section class="field pagehead">${bar()}<h1>Claudeと話す</h1><p>会話はClaudeの中で開きます。今日のことばは、ここから持っていけます。</p></section>
      <section class="sheet1"><div style="display:grid;gap:10px"><a class="key" href="${CLAUDE_URL}#talk" target="_blank" rel="noopener">Claudeで開く</a><button class="key line" data-act="copy">会話の準備文をコピー</button></div>
      <p class="sub" style="margin:14px 0 22px">Claude版が開いたら、下の「会話」を押してください。準備文は、Claudeのチャットに貼るとすぐ会話が始まります。Claude版の熊猫で話した記録は、こちらとは別になります。</p><h2 class="h2">準備文の中身</h2><div class="half" style="font-size:15px;white-space:pre-wrap" id="prep">${esc(C.prepText({ words: ws, scene: { title: "上海での世間話" } }))}</div>
      <h2 class="h2" style="margin-top:26px">話し終わったら</h2><label class="sub" for="back">Claudeが最後に書いた1行を貼ると、「会話で使えた」に入ります。</label><div class="paste"><input id="back" placeholder="熊猫:不过、所以" autocomplete="off" lang="zh-CN"><button class="key" data-act="back">入れる</button></div><p class="sub" id="backmsg" role="status" style="margin-top:8px"></p></section>`;
    return `<section class="field pagehead">${bar()}<h1>Claudeと話す</h1><p>台本はありません。通じれば、そのまま続きます。直すのは終わってから1つだけ。</p></section>
      <section class="sheet1"><h2 class="h2">長さ</h2><div class="seg" style="margin-bottom:20px">${[[4, "4往復"], [8, "8往復"], [0, "決めない"]].map(([v, t]) => `<button data-act="turns" data-v="${v}" aria-pressed="${turns === v}">${t}</button>`).join("")}</div>
      <h2 class="h2">話題</h2><div class="topics">${TOPICS.map(([m, t, d], i) => `<button data-act="chat" data-n="${i}" class="${i ? "" : "first"}"><i lang="zh-CN">${m}</i><span><b>${t}</b><small>${i ? d : ws.length ? "使えたらよい語は、" + ws.slice(0, 3).map((x) => x.w).join("・") : "今日の練習のあとがおすすめ"}</small></span></button>`).join("")}</div></section>`;
  };
  const Chat = {
    sample: undefined, msgs: [], log: [], goal: [], used: new Set(), topic: 0, busy: false, err: "", ended: false, fix: null, mine: [],
    sys() {
      const t = TOPICS[this.topic];
      return ["あなたは中国語会話の練習相手です。上海に住む中国人の友人として話してください。落ち着いた話し方で。",
        "学習者: 日本人、学習歴7か月（HSK2〜3級）、上海在住、ガス安全関連のソフトウェアの仕事。目標はHSK4級の範囲で、夜の場面の世間話をすらすら話せること。",
        "場面: " + t[3] + "。",
        this.goal.length ? "使えたらよい語（学習者が今日練習した語）: " + this.goal.map((x) => x.w).join("、") + "。あなたも自然に使える時だけ使ってください。" : "",
        "決まり: 毎回、自然な話し言葉の中国語（簡体字）で1〜2文。HSK4級まで。質問や話題を投げて会話を続ける。学習者の間違いは会話の途中では直さない。学習者が日本語で書いたら、意図をくみ取って続ける。",
        '出力はJSONだけ: {"zh":"中国語","py":"声調記号つきピンイン","ja":"日本語訳","used":["学習者の直前の発言で正しく使えた、使えたらよい語"]}'].filter(Boolean).join("\n");
    },
    start(n) { this.topic = n; this.goal = talkWords().slice(0, 3); this.used = new Set(); this.log = []; this.mine = []; this.ended = false; this.fix = null; this.err = ""; this.msgs = [{ role: "user", content: this.sys() + "\n\nあなたから最初のひとことで話しかけてください。" }]; location.hash = "chat"; this.ask(); },
    async ask() {
      if (!this.sample || this.busy) return;
      this.busy = true; this.err = ""; this.paint();
      try {
        const res = await this.sample.json(this.msgs, { cache: false });
        if (!res || !res.zh) throw { code: "invalid_json" };
        this.msgs.push({ role: "assistant", content: JSON.stringify({ zh: res.zh }) });
        if (this.mine.length) (res.used || []).forEach((w) => { const it = this.goal.find((x) => x.w === w); if (it) this.used.add(it.id); });
        this.log.push({ who: "c", d: res }); play(res.zh);
      } catch (e) { this.err = e && e.code === "not_granted" ? "Claudeへの問い合わせが許可されていません。" : "返事を受け取れませんでした。もう一度送ってください。"; }
      this.busy = false; this.paint();
    },
    send(text) {
      text = String(text || "").trim(); if (!text || this.busy) return;
      this.log.push({ who: "me", text }); this.mine.push(text); this.msgs.push({ role: "user", content: text });
      if (turns && this.mine.length >= turns) { this.paint(); return this.finish(); }
      this.ask();
    },
    async finish() {
      this.ended = true; this.busy = true; this.paint();
      try {
        const res = await this.sample.json([{ role: "user", content: ["中国語の会話練習が終わりました。学習者の発言は次のとおりです。", ...this.mine.map((m, i) => `${i + 1}. ${m}`), "",
          "使えたらよい語: " + this.goal.map((x) => x.w).join("、"),
          "直すと一番役に立つ点を1つだけ選んでください（自然なら null）。日本語の説明はHSK4級の学習者向けに短く。",
          '出力はJSONだけ: {"fix":null または {"said":"学習者の元の文","better":"自然な言い方","py":"ピンイン","why":"日本語で1〜2文"},"used":["正しく使えた、使えたらよい語"]}'].join("\n") }], { cache: false });
        this.fix = res && res.fix && res.fix.better ? res.fix : null;
        ((res && res.used) || []).forEach((w) => { const it = this.goal.find((x) => x.w === w); if (it) this.used.add(it.id); });
      } catch (e) { this.fix = null; }
      this.used.forEach((id) => R.used("w:" + id));
      this.busy = false; this.paint();
    },
    html() { return `<div class="prac"><header class="phead"><a class="quit" href="#talk">${I.x}おわる</a><span style="flex:1;text-align:center;font-weight:700">${esc(TOPICS[this.topic][1])}</span><span class="left" id="cl"></span></header>${this.goal.length ? `<div class="goal"><span>使えたらよい語</span>${this.goal.map((x) => `<b lang="zh-CN">${esc(x.w)}</b>`).join("")}</div>` : ""}<div class="chat" id="log" aria-live="polite"></div><div class="tray" id="rp"></div></div>`; },
    paint() {
      if (location.hash !== "#chat" || !$("#log")) return;
      $("#cl").textContent = this.ended ? "おわり" : turns ? `${Math.min(turns, this.mine.length + 1)} / ${turns}往復` : `${this.mine.length + 1}往復目`;
      $$(".goal b").forEach((b, i) => b.classList.toggle("on", this.used.has(this.goal[i].id)));
      $("#log").innerHTML = this.log.map((x) => x.who === "c" ? `<div class="them">${face("face")}<div class="b"><div class="z" lang="zh-CN">${esc(x.d.zh)}</div><div class="py">${esc(x.d.py || "")}</div><div class="j" hidden>${esc(x.d.ja || "")}</div><div class="acts">${sayBtn(x.d.zh)}<button class="text" data-act="ja">訳</button></div></div></div>` : `<div class="me"><div class="b"><div class="z" lang="zh-CN">${esc(x.text)}</div></div></div>`).join("") + (this.busy && !this.ended ? `<div class="them">${face("face")}<div class="b"><div class="sub">…</div></div></div>` : "") + (this.err ? `<p class="sub" role="alert">${esc(this.err)}</p>` : "");
      const rp = $("#rp");
      if (this.ended) {
        const u = this.goal.filter((x) => this.used.has(x.id)).map((x) => `「${esc(x.w)}」`).join("");
        rp.innerHTML = this.busy ? `<p>ふり返りをまとめています…</p>` : `<h3>${this.mine.length}往復、話しきりました</h3><p>${u ? `使えたことばは${u}。記録に入れました。` : "使えたらよい語は出ませんでしたが、会話は通じていました。"}${this.fix ? "直すのは1つだけです。" : ""}</p>
          ${this.fix ? `<div class="fixit"><span class="sub">あなたの言い方</span><div class="z" lang="zh-CN">${esc(this.fix.said || "")}</div><p style="margin:6px 0 0">${jaHtml(this.fix.why || "")}</p><div id="model" hidden><div class="z" lang="zh-CN" style="margin-top:10px">${esc(this.fix.better)}</div><div class="py">${esc(this.fix.py || "")}</div>${sayBtn(this.fix.better)}</div></div>` : ""}
          <div style="display:grid;gap:10px">${this.fix ? `<button class="key line" data-act="showfix">言い直してから、見本を見る</button>` : ""}<a class="key" href="#today">おしまいにする</a></div>`;
      } else {
        rp.innerHTML = `<div class="reply"><div class="row"><input class="in" id="inp" lang="zh-CN" placeholder="中国語で返事（日本語でもOK）" autocomplete="off" ${this.busy ? "disabled" : ""}>${Mic.available() ? `<button class="round" data-act="cmic" aria-label="話す">${I.mic}</button>` : ""}<button class="round" data-act="csend" aria-label="送る">${I.send}</button></div>${this.mine.length >= 2 ? `<button class="text" data-act="cend" style="margin-top:6px">ここで終える</button>` : ""}</div>`;
        const inp = $("#inp"); if (inp) inp.onkeydown = (e) => { if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); this.send(inp.value); } };
      }
      requestAnimationFrame(() => view.scrollTo({ top: view.scrollHeight }));
    }
  };
  P.chat = () => { if (!IN_CLAUDE || !Chat.msgs.length) { location.replace("#talk"); return null; } return Chat.html(); };

  /* ================= 1枚もの（ことばの詳細・設定） ================= */
  let opener = null;
  const over = (html, label) => { opener = document.activeElement; $("#over")?.remove(); phone.insertAdjacentHTML("beforeend", `<div id="over"><div class="card" role="dialog" aria-modal="true" aria-label="${esc(label)}">${html}</div></div>`); $("#over .round")?.focus({ preventScroll: true }); };
  const shut = () => { $("#over")?.remove(); opener?.focus?.({ preventScroll: true }); };
  function wordCard(id) {
    const it = BY.get(id); if (!it) return;
    const r = recOf(it) || {}, wa = wordAudio(it);
    const exHtml = (e) => `<li>${hasAudio(e[0]) ? sayBtn(e[0]) : "<span></span>"}<div><div class="z" lang="zh-CN">${mark(e[0], it.w)}</div><div class="py">${esc(e[1])}</div><div class="j">${esc(e[2])}</div></div></li>`;
    over(`<div class="bar"><span class="sub" style="font-weight:700">${esc(it.pos || it.kind)}${it.hsk ? `・HSK ${it.hsk}級` : ""}${it.listen ? "・聞いてわかればよい語" : ""}</span><button class="round" data-act="shut" aria-label="閉じる" style="margin-right:-10px">${I.x}</button></div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px">${toneHtml(it)}${wa ? sayBtn(wa) : ""}</div>
      <p class="facts">${jaHtml(it.ja)}</p>
      <p class="sub">いまの段階：${r.n || r.known ? C.STAGE[r.st || 0] : "まだ"}${r.n && !r.off ? `　次は${C.nextLabel(r.due)}` : ""}</p>
      ${(it.ex || []).length ? `<ul class="exs" style="margin-top:14px">${it.ex.map(exHtml).join("")}</ul>` : ""}
      ${it.pair && it.pair[1] ? `<h3 class="h2" style="margin-top:14px">省いた言い方</h3><ul class="exs">${it.pair.slice(1).map((e) => `<li>${hasAudio(e[0]) ? sayBtn(e[0]) : "<span></span>"}<div><div class="z" lang="zh-CN">${esc(e[0])}</div><div class="py">${esc(e[1])}</div><div class="j">${esc(e[2])}</div></div></li>`).join("")}</ul>` : ""}
      <div style="display:grid;gap:4px;margin-top:10px">${r.st === 3 ? "" : `<button class="text" data-act="usedmark" data-id="${esc(it.id)}">会話で使えたので、印をつける</button>`}
      <button class="text" data-act="${r.off ? "unmute" : "mute"}" data-id="${esc(it.id)}">${r.off ? "また練習に出す" : "もう覚えたので、練習に出さない"}</button></div>`, it.w);
  }
  function prefs() {
    over(`<div class="bar"><h2>設定</h2><button class="round" data-act="shut" aria-label="閉じる" style="margin-right:-10px">${I.x}</button></div>
      <div class="set"><span>ピンインを出す</span><button class="sw" role="switch" aria-checked="${settings.py}" aria-label="ピンインを出す" data-act="py"></button></div>
      <div class="set"><span>声の速さ</span><div class="seg" style="margin:0;padding:2px">${[[0.8, "ゆっくり"], [1, "ふつう"]].map(([v, t]) => `<button data-act="rate" data-v="${v}" aria-pressed="${v === settings.rate}">${t}</button>`).join("")}</div></div>
      ${IN_CLAUDE ? "" : `<h3 class="h2" style="margin-top:18px">電波がなくても使う</h3><p class="sub">全部の音声を、この端末に保存します。</p><button class="key line" data-act="offline" style="margin-top:8px">全部の音声を保存する</button><p class="sub" id="offline-box" role="status"></p>`}
      <h3 class="h2" style="margin-top:18px">知っている語を外す</h3><p class="sub">1・2級の語を音で聞いて、わかった語を毎日の練習から外します。</p><a class="key line" href="#check" style="margin-top:8px">確かめる</a>
      <h3 class="h2" style="margin-top:18px">記録を移す</h3><p class="sub">記録はこのブラウザの中だけにあります。別の端末やClaude版へは、文字にして移せます。</p>
      <div class="two" style="margin-top:8px"><button class="key line" data-act="export">書き出す</button><button class="key line" data-act="importopen">読み込む</button></div><div id="xfer-box"></div>
      <h3 class="h2" style="margin-top:18px">はじめからやり直す</h3><div id="reset-box"><button class="text" data-act="reset">記録を全部消す</button></div>
      ${IN_CLAUDE ? "" : `<p class="sub" style="margin-top:18px">Claudeとの会話は、<a href="${CLAUDE_URL}" target="_blank" rel="noopener">Claude版</a>の中で使えます。</p>`}`, "設定");
  }
  async function exportRec() {
    const data = JSON.stringify({ v: 2, rec: R.all(), hist, settings });
    let code = "XM2:" + b64(new TextEncoder().encode(data));
    if (window.CompressionStream) try { code = "XM2z:" + b64(new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer())); } catch (e) { /* そのまま */ }
    $("#xfer-box").innerHTML = `<p class="sub" style="margin-top:10px">${Object.keys(R.all()).length}語の記録です。全部コピーして、移す先の「読み込む」に貼ってください。</p><div class="paste"><input id="xfer-code" readonly value="${esc(code)}"><button class="key" data-act="copycode">コピー</button></div>`;
  }
  async function importRec(code) {
    const msg = (t) => { $("#xfer-msg").textContent = t; };
    code = String(code || "").replace(/\s+/g, "");
    try {
      const m = code.match(/^XM([12])(z?):(.+)$/); if (!m) throw 0;
      let bytes = unb64(m[3]);
      if (m[2]) bytes = new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
      const d = JSON.parse(new TextDecoder().decode(bytes));
      const inc = m[1] === "1" ? C.migrateOld(d.prog || {}) : d.rec;
      if (!inc || typeof inc !== "object") throw 0;
      const all = Object.assign({}, R.all()); let n = 0;
      for (const [k, v] of Object.entries(inc)) if (v && (!all[k] || (v.t || 0) > (all[k].t || 0))) { all[k] = v; n++; }
      R.replace(all);
      if (d.hist) { Object.entries(d.hist.i || {}).forEach(([k, v]) => { if ((hist.i[k] || 0) < v) hist.i[k] = v; }); Object.assign(hist.w, d.hist.w || {}); saveHist(); }
      S = null; store.del("sess2");
      msg(`読み込みました（${n}語を更新）。`);
    } catch (e) { msg("読み込めませんでした。書き出した文字を、最初から最後まで全部貼ってください。"); }
  }
  async function saveAllAudio(el) {
    const box = $("#offline-box"), names = Object.keys(AUDIO_VER);
    el.disabled = true; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    let done = 0, bad = 0;
    for (const n of names) { try { const r = await fetch(audioUrl(n)); if (!r.ok) throw 0; await r.arrayBuffer(); } catch (e) { bad++; } done++; box.textContent = `保存中… ${done} / ${names.length}`; }
    box.textContent = bad ? `${names.length - bad}件を保存しました。${bad}件は保存できなかったので、電波のよい所でもう一度押してください。` : "全部の音声を保存しました。電波がなくても練習できます。";
    el.disabled = false;
  }
  const copyText = (t) => (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => true, () => { try { const ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select(); const ok = document.execCommand("copy"); ta.remove(); return ok; } catch (e) { return false; } });

  /* ================= 切り替え ================= */
  const TABS = [["today", "今日"], ["path", "道のり"], ["talk", "会話"], ["words", "ことば"]];
  const FOCUS = ["practice", "chat", "done", "check"];
  function route() {
    const id = (location.hash.slice(1) || "today"), page = P[id] ? id : "today";
    $("#over")?.remove(); $("#toast")?.remove(); stopAudio(); if (Mic.live) Mic.stop();
    phone.classList.toggle("nopy", !settings.py);
    const html = P[page]();
    if (html == null) return; // 別の画面へ送った
    view.innerHTML = html; view.scrollTop = 0;
    phone.classList.toggle("focus", FOCUS.includes(page));
    const tab = page === "chat" ? "talk" : page;
    $("#tabs").innerHTML = TABS.map(([k, t]) => `<a href="#${k}" ${k === tab ? 'aria-current="page"' : ""}>${I[k]}${t}</a>`).join("");
    if (page === "practice") drawCard();
    if (page === "chat") Chat.paint();
    view.focus({ preventScroll: true });
  }
  const ACT = {
    prefs, shut,
    next() { S.i++; saveS(); if (S.i >= S.list.length) location.hash = "done"; else route(); },
    more() { S = buildSession(3); saveS(); if (!S.list.length) { toast("いま出せる新しいことばはありません。"); return route(); } location.hash = "practice"; },
    ck(el) {
      const it = CK.list[CK.i], ok = el.dataset.ok === "1";
      $$(".opt").forEach((b) => { b.disabled = true; if (b.dataset.ok === "1") b.classList.add("ok"); }); if (!ok) el.classList.add("no");
      if (ok) { R.known(key(it)); CK.known++; }
      $("#tray").innerHTML = `<div class="tray ${ok ? "good" : "soft"}"><h3>${zh(it.w)}　${esc(gloss(it))}</h3><p>${ok ? "知っている語として外します。" : "練習に出てきます。"}</p><button class="key" data-act="cknext">つぎへ</button></div>`;
    },
    cknext() { CK.i++; route(); },
    ckstop() { if (CK) { store.set("checked", 1); if (CK.known) { S = null; store.del("sess2"); } CK = null; } },
    mute(el) { R.setOff("w:" + el.dataset.id, true); shut(); toast("練習に出さないようにしました。「ことば」からいつでも戻せます。"); if (location.hash === "#words") route(); },
    unmute(el) { R.setOff("w:" + el.dataset.id, false); shut(); toast("また練習に出します。"); if (location.hash === "#words") route(); },
    usedmark(el) { R.used("w:" + el.dataset.id); shut(); toast("「会話で使えた」に入れました。"); if (location.hash === "#words") route(); },
    seg(el) { wordSeg = el.dataset.k; store.set("wseg", wordSeg); route(); },
    wlv(el) { wordLv = +el.dataset.v; store.set("wlv", wordLv); route(); },
    turns(el) { turns = +el.dataset.v; store.set("turns", turns); route(); },
    chat(el) { if (!Chat.sample) return toast(Chat.sample === undefined ? "Claudeとの会話を準備しています。少し待ってからもう一度押してください。" : "Claudeとの会話は、いまこの画面では使えません。"); Chat.start(+el.dataset.n); },
    csend() { const i = $("#inp"); if (i) Chat.send(i.value); },
    cend() { if (Chat.mine.length) Chat.finish(); },
    cmic(el) {
      if (Mic.live) { Mic.stop(); return; }
      const i = $("#inp"), base = i.value; el.classList.add("live");
      Mic.start(({ text, ended, reason }) => { i.value = (base + text).trim(); if (ended) { el.classList.remove("live"); if (!text) toast(micError(reason)); } });
    },
    showfix() { const m = $("#model"); if (m) { m.hidden = false; play(Chat.fix.better); } },
    ja(el) { const j = $(".j", el.closest(".b")); j.hidden = !j.hidden; },
    copy() { copyText($("#prep").textContent).then((ok) => toast(ok ? "コピーしました。Claudeのチャットに貼ってください。" : "コピーできませんでした。下の文を長押しして選んでください。")); },
    back() {
      const v = $("#back").value;
      if (!/熊猫\s*[:：]/.test(v)) { $("#backmsg").textContent = "「熊猫:」で始まる1行を貼ってください。"; return; }
      const its = C.parseUsed(v, LEX.map((x) => x.w)).map((w) => LEX.find((x) => x.w === w && recOf(x)) || byW(w)).filter(Boolean);
      its.forEach((it) => R.used(key(it)));
      $("#backmsg").textContent = its.length ? `「会話で使えた」に入れました：${its.map((x) => x.w).join("、")}` : "使えた語はありませんでした。次の会話でまた試しましょう。";
      $("#back").value = "";
    },
    py(el) { settings.py = !settings.py; saveSettings(); el.setAttribute("aria-checked", settings.py); phone.classList.toggle("nopy", !settings.py); },
    rate(el) { settings.rate = +el.dataset.v; saveSettings(); $$("[data-act=rate]").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.v === settings.rate)); },
    offline: saveAllAudio, export: exportRec,
    copycode() { copyText($("#xfer-code").value).then((ok) => toast(ok ? "コピーしました。" : "文字を長押ししてコピーしてください。")); },
    importopen() { $("#xfer-box").innerHTML = `<div class="paste" style="margin-top:10px"><input id="xfer-in" placeholder="XM2z:…" autocomplete="off" spellcheck="false"><button class="key" data-act="import">読み込む</button></div><p class="sub" id="xfer-msg" role="status"></p>`; },
    import() { importRec($("#xfer-in").value); },
    reset() { $("#reset-box").innerHTML = `<p class="sub">練習の記録をすべて消します。</p><div class="two" style="margin-top:8px"><button class="key line" data-act="resetno">やめる</button><button class="key" data-act="resetyes">消す</button></div>`; },
    resetno() { $("#reset-box").innerHTML = `<button class="text" data-act="reset">記録を全部消す</button>`; },
    resetyes() { R.replace({}); hist = { i: {}, w: {} }; saveHist(); store.del("sess2"); store.del("checked"); S = null; $("#reset-box").innerHTML = `<p class="sub">記録を消しました。</p>`; }
  };
  phone.addEventListener("click", (e) => {
    if (e.target.id === "over") return shut();
    const el = e.target.closest("button,a"); if (!el || el.disabled) return; const d = el.dataset;
    if (d.say) { e.preventDefault(); return play(d.say, el.classList.contains("say") ? el : null, "slow" in d); }
    if (d.word) return wordCard(d.word);
    if (d.act && ACT[d.act]) ACT[d.act](el, e);
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape") shut(); });
  addEventListener("hashchange", route);

  /* ================= Claudeの中だけの機能、オフライン ================= */
  if (!IN_CLAUDE && "serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) navigator.serviceWorker.register("sw.js").catch(() => {});
  if (IN_CLAUDE) {
    Mic.SR = null;
    window.claude.use("sample").then((s) => { Chat.sample = s || null; }).catch(() => { Chat.sample = null; });
    window.claude.use("dictation").then((d) => { if (d) Mic.attachDictation(d); }).catch(() => {});
    window.claude.use("tts").then(async (t) => { if (!t) return; const l = t.languages ? await t.languages().catch(() => undefined) : undefined; if (Array.isArray(l) && l.some((x) => /^zh/i.test(x))) claudeTts = t; }).catch(() => {});
  } else Chat.sample = null;

  window.XM = { R, S: () => S, ORDER, buildSession, syllables, E, gloss, LEX }; // 確認用
  route();
})();
