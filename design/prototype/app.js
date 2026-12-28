/* 熊猫 デザイン案 v1 の動き。画面はハッシュ（#today #practice-1 …）で切り替わる。
   記録の数字と会話のやりとりは見本。学習の判定や保存はアプリ本体の担当。 */
{
const $ = (s, r = document) => r.querySelector(s);
const view = $('#view'), phone = $('#phone');
const ico = (d, extra = '') => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true" ${extra}>${d}</svg>`;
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
  swap: ico('<path d="M8 20V5M4.5 8.5L8 5l3.5 3.5M16 4v15M12.5 15.5L16 19l3.5-3.5"/>'),
  // つなぎ言葉の役割
  but: ico('<path d="M4 6h8a4.5 4.5 0 010 9H6M9.5 11.5L6 15l3.5 3.5"/>'),
  so: ico('<path d="M4 12h15M13 6l6 6-6 6"/>'),
  add: ico('<path d="M12 5v14M5 12h14"/>'),
  seq: ico('<path d="M4 19h5v-5h5V9h6"/>'),
  cond: ico('<path d="M12 21v-7M12 14L5.5 6M12 14l6.5-8M5.5 10V6h4M14.5 6h4v4"/>')
};

/* ---------- パンダ（顔は本人が選んだ「にっこり」のまま） ---------- */
const FACE = `<circle cx="13.5" cy="17" r="8.5" fill="#1b1f2e"/><circle cx="50.5" cy="17" r="8.5" fill="#1b1f2e"/><circle cx="13.5" cy="17" r="4" fill="#3a4054"/><circle cx="50.5" cy="17" r="4" fill="#3a4054"/><ellipse cx="32" cy="36.5" rx="26" ry="22.5" fill="#fff" stroke="#1b1f2e" stroke-width="2.2"/><ellipse cx="21.5" cy="37" rx="6.3" ry="8" transform="rotate(32 21.5 37)" fill="#1b1f2e"/><ellipse cx="42.5" cy="37" rx="6.3" ry="8" transform="rotate(-32 42.5 37)" fill="#1b1f2e"/><path d="M19.6 38q3-3.6 6 0M38.4 38q3-3.6 6 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><ellipse cx="14.5" cy="45" rx="4" ry="2.4" fill="#f6a5b3"/><ellipse cx="49.5" cy="45" rx="4" ry="2.4" fill="#f6a5b3"/><ellipse cx="32" cy="43.2" rx="3.2" ry="2.2" fill="#1b1f2e"/><path d="M28.8 46.2q3.2 4.6 6.4 0z" fill="#c4505f" stroke="#1b1f2e" stroke-width="1.4" stroke-linejoin="round"/>`;
const face = (cls) => `<svg class="${cls}" viewBox="3 5 58 58" aria-hidden="true">${FACE}</svg>`;
const cane = (x, w, top, bottom, step, a, b) => { // 竹1本: 節ごとに区切る
  let s = '';
  for (let y = bottom; y > top; y -= step) s += `<rect x="${x}" y="${y - step + 4}" width="${w}" height="${step - 4}" rx="4" fill="${a}"/><path d="M${x + w * .62} ${y - step + 4}h${w * .38 - 4}q4 0 4 4v${step - 12}q0 4-4 4h-${w * .38 - 4}z" fill="${b}"/>`;
  return s;
};
const leaf = (x, y, r, s, f) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${s})" d="M0 0C10-11 30-13 46-2 30 7 12 9 0 0z" fill="${f}"/>`;
const panda = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">
  <ellipse cx="32" cy="104" rx="46" ry="5" fill="#14201a" opacity=".16"/>
  <ellipse cx="32" cy="79" rx="25" ry="25" fill="#fff" stroke="#1b1f2e" stroke-width="2.2"/>
  <path d="M8 66q24 12 48 0-4-11-10-13H18q-7 3-10 13z" fill="#1b1f2e"/>
  <ellipse cx="10" cy="95" rx="13" ry="10.5" fill="#1b1f2e"/><ellipse cx="54" cy="95" rx="13" ry="10.5" fill="#1b1f2e"/>
  <ellipse cx="8" cy="96" rx="6" ry="5" fill="#4a5166"/><ellipse cx="56" cy="96" rx="6" ry="5" fill="#4a5166"/>
  <path d="M13 63q-9 8-3 17 5 5 12 1" fill="none" stroke="#1b1f2e" stroke-width="11" stroke-linecap="round"/>
  <g transform="rotate(24 60 70)"><rect x="56" y="38" width="7" height="21" rx="2.5" fill="#4c9440"/><rect x="56" y="61" width="7" height="24" rx="2.5" fill="#4c9440"/>${leaf(60, 42, -40, .5, '#1f6a38')}</g>
  <path d="M50 62q12 4 9 14-3 5-9 5" fill="none" stroke="#1b1f2e" stroke-width="11" stroke-linecap="round"/>${FACE}</g>`;
const art = (canes, px, pk) => `<svg class="art" viewBox="0 0 390 226" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
  <g fill="var(--field-2)"><path d="M0 226v-34q70-26 160-12t230-20v66z"/></g>
  ${cane(352, 15, -40, 226, 58, 'var(--field-2)', 'var(--field-2)')}${cane(24, 13, 96, 226, 46, 'var(--field-2)', 'var(--field-2)')}
  ${canes}${panda(px, 226 - 107 * pk, pk)}</svg>`;

/* ---------- 声 ---------- */
let buf = null, ctxUrl = {}, rate = 1; const player = new Audio();
fetch('voice.mp3').then((r) => r.arrayBuffer()).then((b) => { buf = b; }).catch(() => {});
function say(zh, btn, slow) {
  const v = window.VOICE[zh];
  if (!v) return toast('この文の声は、アプリに入れるときに録音します。');
  if (!buf) return toast('声を読み込んでいます。もう一度押してください。');
  ctxUrl[zh] ||= URL.createObjectURL(new Blob([buf.slice(v[0], v[0] + v[1])], { type: 'audio/mpeg' }));
  document.querySelectorAll('.say.on').forEach((e) => e.classList.remove('on'));
  player.src = ctxUrl[zh]; player.playbackRate = slow ? .75 : rate; player.onended = () => btn && btn.classList.remove('on');
  if (btn) btn.classList.add('on');
  player.play().catch(() => btn && btn.classList.remove('on'));
}
const sayBtn = (zh, label = '聞く') => `<button class="round say" data-say="${zh}" aria-label="${label}">${I.play}</button>`;
function toast(t) { $('#toast')?.remove(); phone.insertAdjacentHTML('beforeend', `<div id="toast" role="status">${t}</div>`); clearTimeout(toast.t); toast.t = setTimeout(() => $('#toast')?.remove(), 3600); }

const TONE = ['M26 15h.01', 'M7 6h38', 'M8 24L44 5', 'M6 13Q22 34 28 25 36 12 46 10', 'M8 5L44 25', 'M7 17Q18 26 42 26']; // 5 は後ろに別の声調が続く3声（低いまま）
/* ---------- 見本データ ---------- */
// 1回の流れは学習設計どおり: 思い出す → 新しいことば（音が先）→ つなぐ → 聞く・言う
const PARTS = [['思い出す', 1], ['新しいことば', 3], ['つなぐ', 2], ['聞く・言う', 2]];
const N = PARTS.reduce((a, p) => a + p[1], 0);
const S = { step: 0, fresh: 0, turns: 4 };
// 声調は実際に読む音（3声の連続は 2声+3声）
const WORD = {
  '不过': { syl: [['bú', 2], ['guò', 4]], fn: 'but', role: '前と逆のことを言う', jk: '不過', lv: 1 },
  '习惯': { syl: [['xí', 2], ['guàn', 4]], fn: 'seq', role: '「慣れる」を言う', jk: '習慣', lv: 1, tip: '日本語の「習慣」の意味に加えて、「慣れる」という動詞にもなります。' },
  '所以': { syl: [['suǒ', 2], ['yǐ', 3]], fn: 'so', role: '理由のあとに結果を言う', jk: '所以', lv: 1, tip: '3声が続くので、suǒ は2声のように上げて読みます。' },
  '而且': { syl: [['ér', 2], ['qiě', 3]], fn: 'add', role: '同じ向きのことを足す', jk: '而且', lv: 0, tip: '良いことの次は良いこと、悪いことの次は悪いことを足します。' },
  '但是': { syl: [['dàn', 4], ['shì', 4]], fn: 'but', role: '前と逆のことを言う', jk: '但是', lv: 4 }, '可是': { syl: [['kě', 5], ['shì', 4]], fn: 'but', role: '前と逆のことを言う', jk: '可是', lv: 3 },
  '因为': { syl: [['yīn', 1], ['wèi', 4]], fn: 'so', role: '理由を言う', jk: '因為', lv: 4 }, '所以才': { syl: [['suǒ', 2], ['yǐ', 3], ['cái', 2]], fn: 'so', role: 'だからこそ、と理由を強める', jk: '所以才', lv: 0 },
  '除了…还…': { syl: [['chú', 2], ['le', 0], ['hái', 2]], fn: 'add', role: '「〜のほかに…も」と足す', jk: '除了…還…', lv: 2 },
  '然后': { syl: [['rán', 2], ['hòu', 4]], fn: 'seq', role: '次に起きたことを言う', jk: '然後', lv: 3 }, '先…再…': { syl: [['xiān', 1], ['zài', 4]], fn: 'seq', role: 'やる順番を言う', jk: '先…再…', lv: 2 },
  '如果': { syl: [['rú', 2], ['guǒ', 3]], fn: 'cond', role: '「もし」を言う', jk: '如果', lv: 3 }, '的话': { syl: [['de', 0], ['huà', 4]], fn: 'cond', role: '「〜なら」と軽く条件を言う', jk: '的話', lv: 2 }, '不然': { syl: [['bù', 4], ['rán', 2]], fn: 'cond', role: '「でないと」を言う', jk: '不然', lv: 0 }
};
const LV = ['まだ', '出会った', 'わかる', '言える', '会話で使えた'];
const dict = (w) => window.DICT.find((d) => d.w === w);
const mark = (zh, w) => zh.replace(w, `<span class="c">${w}</span>`);

/* ---------- 画面 ---------- */
const bar = (inner = `<span class="logo" lang="zh-CN">熊猫</span>`) => `<div class="bar">${inner}<button class="round" data-act="prefs" aria-label="設定" style="margin-right:-10px">${I.gear}</button></div>`;
const P = {};
P.today = () => {
  const mid = S.step > 0 && S.step < N;
  return `<section class="field hero">${bar()}<h1>「でも」と<br>「だから」の日</h1>
    ${art(cane(318, 19, -60, 226, 52, '#4c9440', '#1f6a38') + leaf(322, 22, 200, 1.1, '#1f6a38') + leaf(336, 74, -20, .9, '#4c9440') + leaf(322, 74, 160, .8, '#4c9440'), 226, 1.22)}</section>
  <section class="sheet1">
    <h2 class="h2">新しい4語<span class="sub" style="font-weight:400">　まず音から</span></h2>
    <div class="new4">${[['不过', 'でも'], ['所以', 'だから'], ['习惯', '慣れる'], ['熟悉', '詳しい']].map(([w, j]) => `<button data-say="${w}" class="say">${I.play}${j}</button>`).join('')}</div>
    <ol class="plan" aria-label="今日の${N}問">${PARTS.map(([t, c], p) => { const b = PARTS.slice(0, p).reduce((a, x) => a + x[1], 0); return `<li style="flex:${c}"><div>${Array.from({ length: c }, (_, k) => `<i class="${b + k < S.step ? 'done' : ''}"></i>`).join('')}</div>${t}</li>`; }).join('')}</ol>
    <a class="key" href="#practice-${mid ? S.step + 1 : 1}">${mid ? `続きから（あと${N - S.step}問）` : `今日の${N}問をはじめる`}</a>
    <div class="alt">
      <a href="#chat"><span><b>先に話したい</b><small>今日のことばを使って、Claudeと短く話す</small></span>${I.next}</a>
      <a href="#story"><span><b>今日は読むだけ、聞くだけ</b><small>今日のことばが出てくる6行の小話</small></span>${I.next}</a>
    </div>
    <p class="note">これは画面案です。記録の数字と会話は見本で、保存はされません。</p>
  </section>`;
};

/* 練習の外わく */
const stalk = (n) => `<div class="stalk" role="progressbar" aria-label="進み具合" aria-valuemin="0" aria-valuemax="${N}" aria-valuenow="${n}">${Array.from({ length: N }, (_, i) => `<i class="${i < n ? 'done' + (i === n - 1 && S.fresh ? ' fresh' : '') : i === n ? 'now' : ''}"></i>`).join('')}</div>`;
const prac = (n, body, tray = '') => `<div class="prac"><header class="phead"><a class="quit" href="#today">${I.x}やめる</a>${stalk(n - 1)}<span class="left">${n === N ? '最後の1問' : `あと${N - n + 1}問`}</span></header><div class="body">${body}</div><div id="tray">${tray}</div></div>`;
const goNext = (n) => `<button class="key" data-next="${n}">${n === N ? 'おわる' : 'つぎへ'}</button>`;
const tray = (kind, h, p, foot) => { const t = $('#tray'); t.innerHTML = `<div class="tray ${kind}" role="status">${h ? `<h3>${h}</h3>` : ''}${p ? `<p>${p}</p>` : ''}${foot || ''}</div>`; requestAnimationFrame(() => { view.scrollTo({ top: view.scrollHeight }); }); };

const Q = {};
Q[4] = { html: () => prac(4, `<h1 class="ask">上海での暮らしの話です。<br>朱色のことばは、どんな意味？</h1>
  <div class="joint joined"><div class="half"><div class="z" lang="zh-CN">我现在住在上海，</div><div class="py">Wǒ xiànzài zhù zài Shànghǎi,</div><div class="j">今、上海に住んでいます</div></div>
  <div class="sock"><span class="pin" lang="zh-CN">不过</span></div>
  <div class="half"><div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><div><div class="z" lang="zh-CN">还不太熟悉。</div><div class="py">hái bú tài shúxī.</div><div class="j">まだあまり詳しくないです</div></div>${sayBtn('我现在住在上海，不过还不太熟悉。')}</div></div></div>
  <div class="opts" style="margin-top:22px">${[['so', 'だから'], ['but', 'でも'], ['add', 'しかも']].map(([f, t]) => `<button class="opt" data-pick="${f}">${I[f]}${t}</button>`).join('')}</div>`),
  pick(v, el) { settle(el, '[data-pick=but]', v === 'but');
    tray(v === 'but' ? 'good' : 'soft', v === 'but' ? '不过は「でも」' : `「${el.textContent}」ではなく「でも」`, '住んでいる。でも、詳しくない。前と逆のことが続くときの留め具です。', goNext(4)); } };

const SHOP = `<svg class="shop" viewBox="0 0 390 132" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="390" height="132" fill="var(--field)"/><path d="M0 132v-22q90-26 200-8t190-12v42z" fill="var(--field-2)"/>
  <rect x="96" y="30" width="198" height="102" fill="#1f6a38"/><rect x="108" y="54" width="174" height="50" fill="#14201a"/><g transform="translate(166 47) scale(.92)">${FACE}</g>
  <rect x="100" y="100" width="190" height="32" fill="#4c9440"/><rect x="92" y="96" width="206" height="8" rx="3" fill="#fff"/>
  ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M${88 + i * 26.75} 26h26.75v20a13.4 13.4 0 01-26.75 0z" fill="${i % 2 ? '#fff' : '#4c9440'}"/>`).join('')}<rect x="84" y="18" width="222" height="10" rx="3" fill="#14201a"/>
  ${[[62, 30], [328, 22]].map(([x, y]) => `<path d="M${x} 0v${y}" stroke="#14201a" stroke-width="2"/><rect x="${x - 15}" y="${y}" width="30" height="30" rx="13" fill="#f3b52f"/><path d="M${x} ${y}h2a13 13 0 0113 13v4a13 13 0 01-13 13h-2z" fill="#dc9612"/><path d="M${x - 7} ${y}h14M${x - 7} ${y + 30}h14" stroke="#14201a" stroke-width="3"/>`).join('')}
  <g fill="#fff"><path d="M124 88h22q-2 9-11 9t-11-9zM244 88h22q-2 9-11 9t-11-9z"/></g></svg>`;
const HON = [['很好吃', 'hěn hǎochī', 'おいしい'], ['太贵了', 'tài guì le', '高すぎる']];
Q[5] = { o: 0, html() { this.o = 0; return prac(5, `${SHOP}<h1 class="ask">友達のひとこと。<br>この店に、また行きたそう？</h1><div id="hon">${this.pair()}</div>
  <div class="opts" style="margin-top:22px;grid-template-columns:1fr 1fr"><button class="opt" style="justify-content:center" data-pick="go">行きたい</button><button class="opt" style="justify-content:center" data-pick="no">やめておきたい</button></div>`); },
  pair() { const a = HON[this.o], b = HON[1 - this.o]; return `<div class="joint joined"><div class="half"><div class="z" lang="zh-CN">这家店${a[0]}，</div><div class="py">Zhè jiā diàn ${a[1]},</div></div><div class="sock"><span class="pin" lang="zh-CN">不过</span></div><div class="half"><div class="z" lang="zh-CN">${b[0]}。</div><div class="py">${b[1]}.</div></div></div>`; },
  pick(v, el) { settle(el, '[data-pick=no]', v === 'no'); this.told = v === 'no'; this.show(); },
  show() { const no = this.o === 0;
    tray(this.told || !no ? 'good' : 'soft', no ? '本音は「やめておきたい」' : '今度は「行きたい」', no ? 'おいしい、でも高すぎる。「不过」の後ろに来たほうが本音です。' : '高すぎる、でもおいしい。同じ2つのことでも、順番で気持ちが逆になります。',
      `<div style="display:grid;gap:10px"><button class="key line" data-act="swap">${I.swap}${no ? '前と後ろを入れかえる' : 'もとに戻す'}</button>${goNext(5)}</div>`); } };

const LINK = { '不过': ['おいしいものが好き。でも、よくあちこちお店を探しています。', '「でも」の後ろには、逆のことが来るはずです。ほかの留め具も試せます。'], '还是': ['おいしいものが好き？　それとも、よくあちこちお店を探している？', '「还是」は2つから選んでもらう質問になります。ほかの留め具も試せます。'], '所以': ['おいしいものが好きなので、よくあちこちお店を探しています。', '好きだから、探す。理由と結果がつながりました。'] };
Q[6] = { html: () => prac(6, `<h1 class="ask">2つの文を留めると、意味はどうなる？</h1>
  <div class="joint" id="j"><div class="half"><div class="z" lang="zh-CN">我喜欢吃好吃的，</div><div class="py">Wǒ xǐhuan chī hǎochī de,</div><div class="j">おいしいものが好き</div></div>
  <div class="sock" id="sock"><span class="hole"></span></div>
  <div class="half"><div class="z" lang="zh-CN">经常到处找饭店。</div><div class="py">jīngcháng dàochù zhǎo fàndiàn.</div><div class="j">よくあちこちお店を探しています</div></div></div>
  <p class="mean" id="mean" aria-live="polite"></p>
  <div class="pieces">${[['不过', 'búguò'], ['还是', 'háishi'], ['所以', 'suǒyǐ']].map(([w, p]) => `<button class="piece" data-pick="${w}"><b lang="zh-CN">${w}</b><span>${p}</span></button>`).join('')}</div>`),
  pick(v, el) { document.querySelectorAll('.piece').forEach((b) => b.classList.toggle('used', b === el));
    const j = $('#j'); j.classList.remove('joined'); $('#sock').innerHTML = `<span class="pin" lang="zh-CN">${v}</span>`; void j.offsetWidth; j.classList.add('joined');
    $('#mean').textContent = LINK[v][0]; const ok = v === '所以';
    if (ok) { say('我喜欢吃好吃的，所以经常到处找饭店。'); document.querySelectorAll('.piece').forEach((b) => { b.disabled = true; }); }
    if (ok) this.done(false); else tray('soft', '', LINK[v][1]); },
  done(off) { const j = $('#j'); $('#sock').hidden = off; j.classList.toggle('bare', off); $('.pieces').hidden = true;
    $('#mean').textContent = off ? 'おいしいものが好きで、よくあちこちお店を探しています。' : LINK['所以'][0];
    tray('good', off ? '外しても通じます' : 'ぴったり留まりました', off ? '流れでわかるとき、話し言葉では省くこともよくあります。' : LINK['所以'][1], `<div style="display:grid;gap:10px"><button class="key line" data-act="${off ? 'pinon' : 'pinoff'}">${off ? 'もう一度留める' : '「所以」を外してみる'}</button>${goNext(6)}</div>`); } };

const L2 = '习惯了吗？觉得上海怎么样？';
const line = (p, t, w = 52) => `<svg class="tl" viewBox="0 0 ${w} 30" aria-hidden="true"><path d="${TONE[t]}"/></svg>`;
Q[2] = { html: () => prac(2, `<div class="ear"><button class="big say" data-say="习惯" aria-label="ことばを聞く">${I.play}</button><div class="chips"><button class="text" data-say="习惯" data-slow>ゆっくり</button><button class="text" data-say="${L2}">文の中で聞く</button></div></div>
  <div id="rev" class="reveal" hidden></div><h1 class="ask" id="aq">上海に来た人に聞いています。<br>どんな意味だと思う？</h1>
  <div class="opts">${[['a', '慣れる'], ['b', '引っ越す'], ['c', '楽しむ']].map(([v, t]) => `<button class="opt" data-pick="${v}">${t}</button>`).join('')}</div>`),
  pick(v, el) { settle(el, '[data-pick=a]', v === 'a'); $('#aq').hidden = true; const r = $('#rev'); r.hidden = false;
    r.innerHTML = `<div class="tone">${WORD['习惯'].syl.map(([p, t], i) => `<div>${line(p, t)}<b lang="zh-CN">${'习惯'[i]}</b><span class="py">${p}</span></div>`).join('')}<span class="kan" style="margin:0 0 30px">日本の漢字では「習慣」</span></div><div class="z" lang="zh-CN" style="font-size:19px">${mark(L2, '习惯')}</div><div class="j sub">慣れましたか？　上海はどうですか？</div>`;
    tray(v === 'a' ? 'good' : 'soft', '习惯は「慣れる」', '「習慣」の意味もありますが、会話では動詞の「慣れる」でよく出ます。', goNext(2)); } };
Q[3] = { html: () => prac(3, `<div class="ear"><button class="big say" data-say="可是" aria-label="聞く">${I.play}</button><div class="chips"><button class="text" data-say="可是" data-slow>ゆっくり</button></div></div>
  <h1 class="ask">聞こえた音の形は？</h1><div class="opts" style="grid-template-columns:1fr 1fr">${[['a', 2, '上がって、下がる'], ['b', 5, '低く出て、下がる']].map(([v, t, l]) => `<button class="opt shape" data-pick="${v}"><span>${line('', t)}${line('', 4)}</span>${l}</button>`).join('')}</div><div id="cmp"></div>`),
  pick(v, el) { settle(el, '[data-pick=b]', v === 'b');
    $('#cmp').innerHTML = `<div class="cmp">${[['不过', 'búguò', '2声'], ['可是', 'kěshì', '3声']].map(([w, p, t]) => `<div>${sayBtn(w)}<span><b lang="zh-CN">${w}</b><span class="py">${p}</span><small>1文字目が${t}</small></span></div>`).join('')}</div>`;
    tray(v === 'b' ? 'good' : 'soft', v === 'b' ? '聞き分けられました' : '出だしが低いほう、3声でした', 'どちらも「でも」。続けて押すと、出だしの高さの違いがわかります。', goNext(3)); } };

const L4 = '最近常听周杰伦，不过他的歌太难唱了。';
Q[7] = { html: () => prac(7, `<div class="ear"><button class="big say" data-say="${L4}" aria-label="聞く">${I.play}</button><div class="chips"><button class="text" data-say="${L4}" data-slow>ゆっくり聞く</button></div></div>
  <h1 class="ask">周杰伦（ジェイ・チョウ）の歌を、<br>友達はどうしている？</h1><div id="rev" class="reveal" hidden></div>
  <div class="opts">${[['a', 'よく聴くが、歌うのは難しい'], ['b', 'よく聴くし、よく歌う'], ['c', '難しいので、あまり聴かない']].map(([v, t]) => `<button class="opt" data-pick="${v}">${t}</button>`).join('')}</div>`),
  pick(v, el) { settle(el, '[data-pick=a]', v === 'a'); const r = $('#rev'); r.hidden = false;
    r.innerHTML = `<div class="z" lang="zh-CN">${mark(L4, '不过')}</div><div class="py">Zuìjìn cháng tīng Zhōu Jiélún, búguò tā de gē tài nán chàng le.</div>`;
    tray(v === 'a' ? 'good' : 'soft', v === 'a' ? '聞き取れました' : 'よく聴くが、歌うのは難しい', '「不过」が聞こえたら、話の向きが変わる合図です。', goNext(7)); } };

const GROW = [{ add: '跟同事', ja: '同僚と', full: '同僚と食事に行きます。', ok: [1] }, { add: '下班以后', ja: '仕事のあとで', full: '仕事のあとで、同僚と食事に行きます。', ok: [0, 1] }];
Q[1] = { html() { this.g = 0; this.t = ['我', '去', '吃饭']; this.lastIn = -1; return prac(1, `<div class="why"><span><b lang="zh-CN">以后</b>は4日前に迷いました</span><button data-act="mute">もう出さない</button></div><div id="gw">${this.inner()}</div>`); },
  inner() { const g = GROW[this.g]; return `<h1 class="ask">${g ? `<span lang="zh-CN" class="c">${g.add}</span>「${g.ja}」<br>どこに入る？` : '3語の文が、<br>ここまで伸びました'}</h1>
    <div class="grow"><svg class="gc" viewBox="0 0 60 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${cane(20, 18, 200 - 44 * (2 + this.g), 200, 44, '#4c9440', '#1f6a38')}${leaf(34, 200 - 44 * (2 + this.g) + 14, -30, .55, '#1f6a38')}${this.g ? leaf(22, 132, 200, .45, '#4c9440') : ''}</svg><div class="gs">${this.t.map((w, i) => `${g ? `<button class="gap" data-pick="${i}" aria-label="${w} の前に入れる"></button>` : ''}<span class="gw ${i === this.lastIn ? 'new' : ''}" lang="zh-CN">${w}</span>`).join('')}${g ? `<button class="gap" data-pick="${this.t.length}" aria-label="最後に入れる"></button>` : ''}</div></div>
    <p class="mean">${this.g ? GROW[this.g - 1].full : '食事に行きます。'}</p>`; },
  pick(v) { v = +v; const g = GROW[this.g];
    if (!g.ok.includes(v)) return tray('soft', '', `中国語では「${g.ja}」を、動作（<span lang="zh-CN">去吃饭</span>）より前に言います。もう1か所試してみてください。`);
    this.t.splice(v, 0, g.add); this.lastIn = v; this.g++; $('#gw').innerHTML = this.inner(); $('#tray').innerHTML = '';
    if (this.g === 2) tray('good', '文が育ちました', '「いつ」「だれと」は、どちらも動作の前。日本語と同じ感覚で並べられます。', goNext(1)); } };

const L6 = '我现在住在上海，不过还不太熟悉。';
Q[8] = { html: () => prac(8, `<h1 class="sub" style="font-weight:500;font-size:15px">中国語で言ってみましょう</h1><p class="saybig">今、上海に住んでいますが、まだあまり詳しくないです。</p>
  <div class="hint" id="hint"><button class="text" data-act="hint">ヒントを見る</button></div>
  <div class="saywrap" id="sw"><button class="mic" data-act="mic" aria-label="話す">${I.mic}</button><p class="sub" id="mt">押して話す</p><button class="text" data-act="model">マイクなしで、声に出してから答えを見る</button></div>`),
  model() { $('#sw').innerHTML = `<div style="width:100%"><div class="half" style="display:grid;grid-template-columns:1fr 44px;gap:12px;align-items:center"><div><div class="z" lang="zh-CN">${mark(L6, '不过')}</div><div class="py">Wǒ xiànzài zhù zài Shànghǎi, búguò hái bú tài shúxī.</div></div>${sayBtn(L6)}</div></div>`; $('#hint').hidden = true; say(L6);
    tray('', '', '少し違っていても、意味が通じる言い方なら「言えた」で大丈夫です。', `<div class="two"><button class="key line" data-next="8">あと少し</button><button class="key" data-next="8">言えた</button></div>`); } };
function settle(el, okSel, ok) { document.querySelectorAll('.opt').forEach((b) => { b.disabled = true; }); $(okSel).classList.add('ok'); if (!ok) el.classList.add('no'); }

P.done = () => `<div class="end"><section class="field">${bar(`<span class="logo" lang="zh-CN">熊猫</span>`)}<h1 style="margin-top:12px;position:relative;z-index:1">今日はここまで。</h1>${art(cane(300, 21, 40, 226, 46, '#4c9440', '#1f6a38') + leaf(316, 62, -34, 1, '#1f6a38') + leaf(304, 104, 200, .95, '#4c9440') + leaf(316, 150, -18, .9, '#4c9440'), 70, 1.3)}</section>
  <section class="sheet1"><ul class="got">${[['不过', 'でも', '言える', '明日'], ['所以', 'だから', 'わかる', '明日'], ['习惯', '慣れる', 'わかる', '明日'], ['熟悉', '詳しい', '言える', '明日'], ['以后', '〜のあとで', '言える', '12日後']].map(([w, j, l, n]) => `<li><span style="color:var(--ink)"><b lang="zh-CN">${w}</b>　${j}</span><em>${l}</em><span>次は${n}</span></li>`).join('')}</ul>
  <div style="display:grid;gap:10px;margin-top:20px"><a class="key" href="#story">今夜のひと話</a><a class="key line" href="#chat">今日のことばで話す</a><a class="text" href="#today" data-act="finish" style="display:grid;place-items:center">おしまいにする</a></div></section></div>`;

const STORY = [['昨天小王请我吃火锅。', 'Zuótiān Xiǎo Wáng qǐng wǒ chī huǒguō.', '昨日、王くんが「おごるよ」と火鍋に誘ってくれた。'],
  ['他说：“这家店有点儿贵，不过特别好吃。”', 'Tā shuō: “Zhè jiā diàn yǒudiǎnr guì, búguò tèbié hǎochī.”', '「この店はちょっと高いけど、すごくおいしいよ」', '不过'],
  ['火锅真的很好吃，而且啤酒也不错。', 'Huǒguō zhēn de hěn hǎochī, érqiě píjiǔ yě búcuò.', '火鍋は本当においしくて、しかもビールもよかった。'],
  ['吃完以后，小王拿出手机，说：', 'Chīwán yǐhòu, Xiǎo Wáng náchū shǒujī, shuō:', '食べ終わると、王くんは携帯を取り出して言った。', '以后'],
  ['“不好意思，我的手机没电了。”', '“Bù hǎoyìsi, wǒ de shǒujī méi diàn le.”', '「ごめん、携帯の電池が切れちゃった」'],
  ['所以，最后是我付的钱。', 'Suǒyǐ, zuìhòu shì wǒ fù de qián.', 'だから、結局払ったのは僕だった。', '所以']];
P.story = () => `<header class="phead"><a class="quit" href="#today">${I.back}今日へ</a></header><section class="sheet1" style="padding-top:4px"><h1 style="font-size:28px;font-weight:900;margin-bottom:4px">王くんのおごり</h1><p class="sub" style="margin-bottom:14px">今日のことばが出てくる小話です。<br>行をタップすると訳が出ます。声は、アプリに入れるときに録音します。</p><ol class="story">${STORY.map((l) => `<li><button data-act="line" aria-expanded="false"><span class="z" lang="zh-CN">${l[3] ? mark(l[0], l[3]) : l[0]}</span><span class="py">${l[1]}</span><span class="j" hidden>${l[2]}</span></button></li>`).join('')}</ol></section>`;

const UNITS = [['話を受けて、つなぐ', '那就　不过　因为　所以　先…再…　然后', 1], ['もしもの話、どちらか、同時に', '如果…就…　还是　又…又…　一边…一边…', 0], ['「〜だけど」「しかも」を足す', '虽然…但是…　而且　越…越…', 0], ['条件の強さ、目的を言う', '只要…就…　只有…才…　为了　其实', 0], ['意外さや言いかえを出す', '不管…都…　既然…就…　不然　原来', 0], ['まず、聞いてわかればいい', '因此　由于　否则　甚至', 0]];
P.path = () => `<section class="field pagehead">${bar()}<h1>道のり</h1><p>1つ終わるごとに、言えることが1つ増えます。</p></section>
  <ol class="path">${UNITS.map(([t, w, s]) => `<li class="unit ${s === 1 ? 'here' : s ? '' : 'later'}"><div class="cane ${s === 2 ? 'done' : s ? 'now' : ''}">${s === 2 ? `<svg class="leaf" viewBox="0 0 48 24" aria-hidden="true">${leaf(2, 16, -8, .95, 'var(--grow-2)')}</svg>` : ''}${s === 1 ? face('head') : ''}</div><div class="u"><h2>${t}</h2><p class="ws" lang="zh-CN">${w.split('　').map((x) => `<span>${x}</span>`).join('')}</p>${s === 1 ? `<p class="sub">相手の話に「じゃあ」「でも」「だから」で続けられるようになります。</p><a class="key" href="#practice-${S.step > 0 && S.step < N ? S.step + 1 : 1}">今日の${N}問へ</a>` : ''}</div></li>`).join('')}</ol>
  <p class="note" style="padding:0 var(--gr) 28px var(--gl);margin:0">順番は「中国語が身につく順番と学習設計」の6段をもとにしています。</p>`;

/* 会話 */
P.talk = () => `<section class="field pagehead">${bar()}<h1>Claudeと話す</h1><p>台本はありません。通じれば、そのまま続きます。</p></section>
  <section class="sheet1"><h2 class="h2">長さ</h2><div class="seg" style="margin-bottom:20px">${[['4', '4往復'], ['8', '8往復'], ['0', '決めない']].map(([v, t]) => `<button data-turns="${v}" aria-pressed="${String(S.turns) === v}">${t}</button>`).join('')}</div>
  <h2 class="h2">話題</h2><div class="topics">${[['新', '今日のことばを使う', '使えたらよい語は、不过・所以・习惯'], ['饭', '会食の席で', '初対面のあいさつ、料理、仕事の話'], ['酒', '飲みに行く', '乾杯、断り方、2軒目'], ['周', '週末の話', '何をした、どこへ行った'], ['随', 'なんでも', '話したいことから始める']].map(([m, t, d], i) => `<button data-act="chat" class="${i ? '' : 'first'}"><i lang="zh-CN">${m}</i><span><b>${t}</b><small>${d}</small></span></button>`).join('')}</div>
  <p class="note"><a href="#talk-out">ログインなしで開いたときの、この画面の見え方</a></p></section>`;
P['talk-out'] = () => `<section class="field pagehead">${bar()}<h1>Claudeと話す</h1><p>会話はClaudeの中で開きます。覚えたことばは、こちらから持っていけます。</p></section>
  <section class="sheet1"><div style="display:grid;gap:10px"><button class="key" data-act="open">Claudeで開く</button><button class="key line" data-act="copy">会話の準備文をコピー</button></div>
  <p class="sub" style="margin:14px 0 22px">準備文は、Claudeのチャットに貼るとすぐ会話が始まります。</p><h2 class="h2">準備文の中身</h2><div class="half" style="font-size:15px" id="prep">上海に住む友達として、中国語で4往復、世間話をしてください。HSK4級までのことばを使い、返事は1〜2文で。私は 不过・所以・习惯 を練習中です。会話の途中では直さず、終わってから直す点を2つまで、日本語で教えてください。そのあと、私が使えた練習中のことばを「熊猫:不过、所以」の形で1行書いてください。</div>
  <h2 class="h2" style="margin-top:26px">話し終わったら</h2><label class="sub" for="back">Claudeが最後に書いた1行を貼ると、「会話で使えた」に入ります。</label><div class="paste"><input id="back" placeholder="熊猫:不过、所以" autocomplete="off"><button class="key" data-act="back">入れる</button></div>
  <p class="note"><a href="#talk">Claudeの中で開いたときの画面に戻る</a></p></section>`;
const TALK = [
  { c: ['听说你住在上海。习惯了吗？', 'Tīngshuō nǐ zhù zài Shànghǎi. Xíguàn le ma?', '上海に住んでいるんだってね。もう慣れた？'], me: '习惯了，不过还听不懂多。', use: ['不过', '习惯'] },
  { c: ['没关系，慢慢来。周末你一般做什么？', 'Méi guānxi, mànmàn lái. Zhōumò nǐ yìbān zuò shénme?', '大丈夫、ゆっくりで。週末はふだん何をしてるの？'], me: '我喜欢吃好吃的，所以经常到处找饭店。', use: ['所以'] },
  { c: ['那下次一起去吃吧！你能吃辣的吗？', 'Nà xià cì yìqǐ qù chī ba! Nǐ néng chī là de ma?', 'じゃあ今度一緒に食べに行こう。辛いものは食べられる？'], me: '能吃，不过不能太辣。', use: ['不过'] },
  { c: ['太好了！那我们下个星期去吃火锅。', 'Tài hǎo le! Nà wǒmen xià ge xīngqī qù chī huǒguō.', 'いいね。じゃあ来週、火鍋を食べに行こう。'], me: '好，我们下个星期见！' }];
let T = 0;
P.chat = () => { T = 0; return `<div class="prac"><header class="phead"><a class="quit" href="#talk">${I.x}おわる</a><span style="flex:1;text-align:center;font-weight:700">今日のことば</span><span class="left" id="cl"></span></header><div class="goal"><span>使えたらよい語</span>${['不过', '所以', '习惯'].map((w) => `<b lang="zh-CN" data-g="${w}">${w}</b>`).join('')}</div><div class="chat" id="log" aria-live="polite"></div><div class="tray" id="rp"></div></div>`; };
function chatTurn() {
  const t = TALK[T], end = T >= TALK.length;
  $('#cl').textContent = end ? 'おわり' : S.turns ? `${T + 1} / 4往復` : `${T + 1}往復目`;
  if (end) { $('#rp').innerHTML = `<h3>4往復、話しきりました</h3><p>3語とも使えました。直すのは1つだけです。</p><div class="fixit"><span class="sub">あなたの言い方</span><div class="z" lang="zh-CN">习惯了，不过还听不懂<u>多</u>。</div><p style="margin:6px 0 0">「たくさんのこと」は <span lang="zh-CN">很多</span> の形で、動詞より前へ。</p><div id="model"></div></div><div style="display:grid;gap:10px" id="fx"><button class="key" data-act="refix">${I.mic}言い直してみる</button><a class="text" href="#today" style="display:grid;place-items:center">おしまいにする</a></div>`; }
  else {
    $('#log').insertAdjacentHTML('beforeend', `<div class="them">${face('face')}<div class="b"><div class="z" lang="zh-CN">${t.c[0]}</div><div class="py">${t.c[1]}</div><div class="j" hidden>${t.c[2]}</div><div class="acts"><button class="text" data-act="ja">訳</button></div></div></div>`);
    $('#rp').innerHTML = `<div class="reply"><div class="helps"><button data-act="help">日本語から言い方を聞く</button><button data-act="easy">もっとやさしく</button></div><div class="row"><div class="in" id="inp">話すか、文字で入力</div><button class="round" data-act="speak" aria-label="話す">${I.mic}</button></div></div>`;
  }
  requestAnimationFrame(() => view.scrollTo({ top: view.scrollHeight }));
}
function chatSend() { const t = TALK[T]; $('#log').insertAdjacentHTML('beforeend', `<div class="me"><div class="b"><div class="z" lang="zh-CN">${t.me}</div></div></div>`); (t.use || []).forEach((w) => $(`[data-g=${w}]`).classList.add('on')); T++; chatTurn(); }

/* ことば */
const GROUPS = [['but', '逆のことを言う', ['不过', '但是', '可是']], ['so', '理由と結果を言う', ['因为', '所以', '所以才']], ['add', '足して言う', ['而且', '除了…还…']], ['seq', '順番に言う', ['先…再…', '然后']], ['cond', '条件をつける', ['如果', '的话', '不然']]];
const lv = (n) => `<span class="lv"><u aria-hidden="true">${[1, 2, 3, 4].map((i) => `<s class="${i <= n ? 'f' : ''}"></s>`).join('')}</u>${LV[n]}</span>`;
P.words = () => `<section class="field">${bar()}<h1 style="font-size:32px;font-weight:900;margin-top:10px">使えることば</h1><div class="grove" role="img" aria-label="出会った21、わかる64、言える38、会話で使えた12">${[[21, '出会った'], [64, 'わかる'], [38, '言える'], [12, '会話で使えた']].map(([n, t]) => `<div><b>${n}</b>${'<i></i>'.repeat(Math.ceil(n / 10))}<span>${t}</span></div>`).join('')}</div></section>
  <section class="sheet1"><p class="sub" style="margin-bottom:14px">竹の1節が10語。使えるようになると、右の竹へ移ります。</p>
  <div class="seg">${['つなぎ言葉', '単語', 'フレーズ'].map((t, i) => `<button data-act="seg" aria-pressed="${!i}">${t}</button>`).join('')}</div>
  ${GROUPS.map(([f, t, ws]) => `<h2 class="fn">${I[f]}${t}</h2><ul class="wl">${ws.map((w) => { const d = dict(w), j = d.ja.replace(/（[^）]*）/g, '').split('。')[0]; return `<li><button data-word="${w}"><span><span class="z" lang="zh-CN">${w}</span><span class="py">${d.py}</span></span><span class="j">${j}</span>${lv(WORD[w].lv)}</button></li>`; }).join('')}</ul>`).join('')}</section>`;

/* ---------- 1枚もの ---------- */
let opener = null;
const over = (html, label) => { opener = document.activeElement; $('#over')?.remove(); phone.insertAdjacentHTML('beforeend', `<div id="over"><div class="card" role="dialog" aria-modal="true" aria-label="${label}">${html}</div></div>`); $('#over .round:last-child')?.focus({ preventScroll: true }); };
const shut = () => { $('#over')?.remove(); opener?.focus?.({ preventScroll: true }); };
function wordCard(w) {
  const d = dict(w), x = WORD[w], parts = w.replace(/…/g, '').split('');
  over(`<div class="bar"><span class="fn" style="margin:0;font-weight:700;font-size:15px">${I[x.fn]}${x.role}</span><button class="round" data-act="shut" aria-label="閉じる" style="margin-right:-10px">${I.x}</button></div>
    <div style="display:flex;align-items:center;justify-content:space-between"><div class="tone">${x.syl.map(([p, t], i) => `<div><svg viewBox="0 0 52 30" role="img" aria-label="${t ? (t === 5 ? 3 : t) + '声' : '軽声'}"><path d="${TONE[t]}" ${t ? '' : 'stroke-width="8"'}/></svg><b lang="zh-CN">${parts[i]}</b><span class="py">${p}</span></div>`).join('')}</div>${window.VOICE[w] ? sayBtn(w) : ''}</div>
    ${x.jk !== w ? `<span class="kan">日本の漢字では「${x.jk}」</span>` : ''}<p class="facts">${d.ja}</p>${x.tip ? `<p class="sub">${x.tip}</p>` : ''}
    <ul class="exs" style="margin-top:14px">${d.ex.map((e) => `<li>${sayBtn(e[0])}<div><div class="z" lang="zh-CN">${w.includes('…') ? e[0] : mark(e[0], w)}</div><div class="py">${e[1]}</div><div class="j">${e[2]}</div></div></li>`).join('')}</ul>
    <button class="text" data-act="mute">もう覚えたので、練習に出さない</button>`, w);
}
const prefs = () => over(`<div class="bar"><h2>設定</h2><button class="round" data-act="shut" aria-label="閉じる" style="margin-right:-10px">${I.x}</button></div>
  <div class="set"><span>ピンインを出す</span><button class="sw" role="switch" aria-checked="${!phone.classList.contains('nopy')}" aria-label="ピンインを出す" data-act="py"></button></div>
  <div class="set"><span>声の速さ</span><div class="seg" style="margin:0;padding:2px">${[['0.8', 'ゆっくり'], ['1', 'ふつう']].map(([v, t]) => `<button data-rate="${v}" aria-pressed="${+v === rate}">${t}</button>`).join('')}</div></div>`, '設定');

/* ---------- 切り替え ---------- */
const TABS = [['today', '今日'], ['path', '道のり'], ['talk', '会話'], ['words', 'ことば']];
function route() {
  const h = location.hash.slice(1) || 'today', m = h.match(/^practice-([1-8])$/), id = m || P[h] ? h : 'today';
  $('#over')?.remove(); $('#toast')?.remove(); player.pause();
  if (m && S.step < m[1] - 1) S.step = m[1] - 1;
  view.innerHTML = m ? Q[m[1]].html() : P[id]();
  view.scrollTop = 0; S.fresh = 0;
  phone.classList.toggle('focus', !!m || ['chat', 'done', 'story'].includes(id));
  const tab = id.startsWith('talk') ? 'talk' : id;
  $('#tabs').innerHTML = TABS.map(([k, t]) => `<a href="#${k}" ${k === tab ? 'aria-current="page"' : ''}>${I[k]}${t}</a>`).join('');
  document.querySelectorAll('#guide a').forEach((a) => a.toggleAttribute('aria-current', a.hash === '#' + id));
  if (id === 'chat') chatTurn();
}
const cur = () => Q[(location.hash.match(/practice-(\d)/) || [])[1]];
const ACT = {
  prefs, shut, hint: () => { $('#hint').innerHTML = '<span lang="zh-CN">不过</span><span lang="zh-CN">不太</span><span lang="zh-CN">熟悉</span>'; },
  swap() { const q = cur(); q.o = 1 - q.o; $('#hon').innerHTML = q.pair(); q.show(); },
  pinoff: () => cur().done(true), pinon: () => cur().done(false),
  mute: () => { shut(); toast('練習に出さないようにしました。「ことば」からいつでも戻せます。'); },
  mic(el) { if (el.classList.toggle('live')) { el.innerHTML = I.stop; $('#mt').textContent = '聞いています（画面案では録音しません）'; } else cur().model(); },
  model: () => cur().model(), finish: () => { S.step = 0; },
  line(el) { const j = $('.j', el); j.hidden = !j.hidden; el.setAttribute('aria-expanded', !j.hidden); },
  chat: () => { if (location.hash === '#chat') route(); else location.hash = 'chat'; },
  ja(el) { const j = $('.j', el.closest('.b')); j.hidden = !j.hidden; },
  speak(el) { const i = $('#inp'); if (!i.classList.contains('z')) { i.className = 'in z'; i.lang = 'zh-CN'; i.textContent = TALK[T].me; el.innerHTML = I.so; el.setAttribute('aria-label', '送る'); view.scrollTo({ top: view.scrollHeight }); } else chatSend(); },
  refix() { $('#model').innerHTML = `<div class="z" lang="zh-CN" style="margin-top:12px">习惯了，不过<span class="ok">很多</span>还听不懂。</div><div class="py">Xíguàn le, búguò hěn duō hái tīng bu dǒng.</div>`; $('#fx').innerHTML = `<div class="two"><button class="key line" data-act="chat">もう一度話す</button><a class="key" href="#today">おしまい</a></div>`; view.scrollTo({ top: view.scrollHeight }); },
  help: () => toast('言いたいことを日本語で書くと、中国語の言い方が2つ返ってきます。'), easy: () => toast('相手の文を、もっとやさしいことばで言い直してもらえます。'),
  open: () => toast('アプリでは、ここからClaudeの会話画面が開きます。'),
  copy: () => navigator.clipboard.writeText($('#prep').textContent).then(() => toast('コピーしました。Claudeのチャットに貼ってください。'), () => toast('コピーできませんでした。下の文を長押しして選んでください。')),
  back() { const m = $('#back').value.match(/熊猫[:：]\s*(.+)/); toast(m ? '記録に入れました（画面案なので保存はされません）。' : '「熊猫:」で始まる1行を貼ってください。'); },
  seg(el) { if (el.textContent !== 'つなぎ言葉') toast(`「${el.textContent}」も同じ並びで、場面ごとに分けて見せます。`); },
  py(el) { const off = phone.classList.toggle('nopy'); el.setAttribute('aria-checked', !off); }
};
phone.addEventListener('click', (e) => {
  if (e.target.id === 'over') return shut();
  const el = e.target.closest('button,a'); if (!el || el.disabled) return; const d = el.dataset;
  if (d.say) return say(d.say, el.classList.contains('say') ? el : null, 'slow' in d);
  if (d.word) return wordCard(d.word);
  if (d.pick) return cur().pick(d.pick, el);
  if (d.next) { const n = +d.next; S.step = n; S.fresh = 1; location.hash = n === N ? 'done' : 'practice-' + (n + 1); return; }
  if (d.turns) { S.turns = +d.turns; return route(); }
  if (d.rate) { rate = +d.rate; return prefs(); }
  if (d.act) ACT[d.act](el);
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); });
addEventListener('hashchange', route);
route();
}
