/*
 * Kruti Dev 010 (Remington Gail) keyboard chart, built from the Kruti Dev tables in kruti-course.js.
 * Used by the app's "Hindi chart" tab and by scripts/make-hindi-chart.js (npm run chart).
 * html()     -> the chart as an HTML document (prints to 4 A4 landscape pages)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./kruti-course.js'));
  else root.HindiChart = factory(root.KrutiCourse);
})(typeof self !== 'undefined' ? self : this, function (K) {
  'use strict';

  /* ---------- keyboard data ---------- */

  const ROWS = [
    [['`', '~'], ['1', '!'], ['2', '@'], ['3', '#'], ['4', '$'], ['5', '%'], ['6', '^'], ['7', '&'], ['8', '*'], ['9', '('], ['0', ')'], ['-', '_'], ['=', '+'], { label: 'Backspace', w: 2 }],
    [{ label: 'Tab', w: 1.5 }, ['q', 'Q'], ['w', 'W'], ['e', 'E'], ['r', 'R'], ['t', 'T'], ['y', 'Y'], ['u', 'U'], ['i', 'I'], ['o', 'O'], ['p', 'P'], ['[', '{'], [']', '}'], ['\\', '|', 1.5]],
    [{ label: 'Caps', w: 1.8 }, ['a', 'A'], ['s', 'S'], ['d', 'D'], ['f', 'F'], ['g', 'G'], ['h', 'H'], ['j', 'J'], ['k', 'K'], ['l', 'L'], [';', ':'], ["'", '"'], { label: 'Enter', w: 2.2 }],
    [{ label: 'Shift', w: 2.35 }, ['z', 'Z'], ['x', 'X'], ['c', 'C'], ['v', 'V'], ['b', 'B'], ['n', 'N'], ['m', 'M'], [',', '<'], ['.', '>'], ['/', '?'], { label: 'Shift', w: 2.65 }],
    [{ label: '', w: 4 }, { label: 'Space', w: 7, finger: 'th' }, { label: '', w: 4 }],
  ];
  const FINGERS = { lp: '`1qaz', lr: '2wsx', lm: '3edc', li: '45rtfgvb', ri: '67yuhjnm', rm: '8ik,', rr: '9ol.', rp: "0-=p[]\\;'/" };
  const fingerOf = (c) => Object.keys(FINGERS).find((f) => FINGERS[f].includes(c)) || 'none';
  const HOME = new Set(['a', 's', 'd', 'f', 'j', 'k', 'l', ';']);

  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  /** mode 'hi': Hindi letters with the English key in the corner; 'en': a normal English keyboard. */
  function keyboardHtml(mode = 'hi') {
    return ROWS.map((row) => `<div class="kb-row">${row.map((k) => {
      if (!Array.isArray(k)) {
        return `<div class="key named f-${k.finger || 'none'}${k.label ? '' : ' blank'}" style="flex:${k.w}">${esc(k.label)}</div>`;
      }
      const [base, shiftEn, w = 1] = k;
      const en = /[a-z]/.test(base) ? base.toUpperCase() : base;
      if (mode === 'en') {
        return `<div class="key en f-${fingerOf(base)}${HOME.has(base) ? ' home' : ''}" style="flex:${w}">
          <span class="k-shift">${/[a-z]/.test(base) ? '' : esc(shiftEn)}</span>
          <span class="k-main">${esc(en)}</span>
        </div>`;
      }
      const [normal, shift] = K.LABELS[base] || [base, ''];
      return `<div class="key f-${fingerOf(base)}${HOME.has(base) ? ' home' : ''}" style="flex:${w}">
        <span class="k-shift" lang="hi">${esc(shift)}</span>
        <span class="k-main" lang="hi">${esc(normal)}</span>
        <span class="k-en">${esc(en)}</span>
      </div>`;
    }).join('')}</div>`).join('');
  }

  /* ---------- keystrokes shown as key caps ---------- */

  const SHIFTED = { '~': '`', '!': '1', '@': '2', '#': '3', '$': '4', '%': '5', '^': '6', '&': '7', '*': '8', '(': '9', ')': '0', _: '-', '+': '=', '{': '[', '}': ']', '|': '\\', ':': ';', '"': "'", '<': ',', '>': '.', '?': '/' };
  const ALT = { '³': '0179', '¥': '0165', 'Å': '0197', '¡': '0161' };

  /** Keystrokes as key caps: [{ text: 'D', kind: 'plain' | 'sh' | 'alt' }]. */
  function keyParts(kruti) {
    return [...kruti].map((ch) => {
      if (ALT[ch]) return { text: `Alt ${ALT[ch]}`, kind: 'alt' };
      if (ch === ' ') return { text: 'Space', kind: 'plain' };
      if (/[a-z]/.test(ch)) return { text: ch.toUpperCase(), kind: 'plain' };
      if (/[A-Z]/.test(ch)) return { text: `⇧${ch}`, kind: 'sh' };
      if (SHIFTED[ch]) return { text: `⇧${SHIFTED[ch]}`, kind: 'sh' };
      return { text: ch, kind: 'plain' };
    });
  }
  const caps = (kruti) => keyParts(kruti).map(({ text, kind }) => `<kbd${kind === 'plain' ? '' : ` class="${kind}"`}>${esc(text)}</kbd>`).join('');
  const keysFor = (u) => K.fromUnicode(u).text;
  const tile = (hindi, kruti, note = '') =>
    `<div class="tile"><span class="t-hi" lang="hi">${esc(hindi)}</span><span class="t-keys">${caps(kruti)}</span>${note ? `<span class="t-note">${esc(note)}</span>` : ''}</div>`;

  /* ---------- reference sections ---------- */

  const VOWELS = ['अ', 'आ', 'इ', 'ई', 'उ', 'ऊ', 'ऋ', 'ए', 'ऐ', 'ओ', 'औ', 'ऑ'];
  const MATRAS = [['ा', 'का'], ['ि', 'कि'], ['ी', 'की'], ['ु', 'कु'], ['ू', 'कू'], ['ृ', 'कृ'], ['े', 'के'], ['ै', 'कै'], ['ो', 'को'], ['ौ', 'कौ'], ['ॉ', 'कॉ'], ['ं', 'कं'], ['ँ', 'कँ'], ['ः', 'कः'], ['्', 'क्'], ['़', 'ड़']];
  const CONSONANTS = 'क ख ग घ ङ च छ ज झ ञ ट ठ ड ढ ण त थ द ध न प फ ब भ म य र ल व श ष स ह'.split(' ');
  const HALVES = 'क ख ग घ च ज ण त थ ध न प ब भ म ल व श ष स'.split(' ');
  const SPECIAL = [['क्ष', ''], ['त्र', ''], ['ज्ञ', ''], ['श्र', ''], ['द्ध', ''], ['द्व', ''], ['द्य', ''], ['रु', ''], ['रू', ''], ['प्र', '्र: letter + Z'], ['कर्म', 'र् typed after'], ['ड़', 'nukta: ⇧=']];
  const PUNCT = [['।', 'full stop'], ['॥', ''], [',', 'comma'], ['.', 'dot'], ['?', ''], ['-', 'hyphen'], [';', ''], ['/', ''], ['!', '']];
  const WORDS = ['हिंदी', 'किताब', 'विद्यालय', 'प्रेम', 'धर्म', 'कृषि', 'क्षमा', 'रुपया', 'रूप', 'पढ़ाई', 'उन्होंने', 'ज्ञान', 'श्रम', 'ट्रेन', 'स्थिति', 'शुद्ध', 'डॉक्टर', 'भारत'];

  function section(title, sub, tiles, cls = '', cols = 0) {
    const style = cols ? ` style="grid-template-columns: repeat(${cols}, 1fr)"` : '';
    return `<section class="ref ${cls}"><h2><span lang="hi">${title}</span>${sub ? ` <small>${esc(sub)}</small>` : ''}</h2><div class="tiles"${style}>${tiles.join('')}</div></section>`;
  }

  function referenceHtml() {
    // The half form as used inside a word (e.g. क in क्या): convert क्य and drop the य key.
    const halfNote = (c) => tile(`${c}्`, keysFor(`${c}्य`).replace(/;$/, ''));
    return [
      section('स्वर', 'Vowels', VOWELS.map((v) => tile(v, keysFor(v)))),
      section('मात्राएं', 'Vowel signs (shown on क)', MATRAS.map(([m, ex]) => tile(ex, keysFor(ex).replace(/^d|d$/, '') || keysFor(ex), m === 'ि' ? 'typed BEFORE the letter' : ''))),
      section('व्यंजन', 'Consonants', CONSONANTS.map((c) => tile(c, keysFor(c))), '', 17),
      section('आधे अक्षर', 'Half letters (for joined letters)', HALVES.map(halfNote)),
      `<div class="pair">${section('संयुक्त अक्षर', 'Special joined letters', SPECIAL.map(([u, note]) => tile(u, keysFor(u), note)), '', 12)}${section('विराम चिह्न', 'Punctuation · digits 0–9 are the number keys', PUNCT.map(([u, note]) => tile(u, keysFor(u), note)), '', 9)}</div>`,
    ].join('');
  }

  function wordsHtml() {
    return `<section class="ref"><h2><span lang="hi">उदाहरण</span> <small>Example words: the keys you press, in order</small></h2>
      <div class="words">${WORDS.map((w) => `<div class="word"><span class="t-hi" lang="hi">${w}</span><span class="t-keys">${caps(keysFor(w))}</span><code>${esc(keysFor(w))}</code></div>`).join('')}</div></section>`;
  }

  /* ---------- Alt codes (checked against the glyphs in K010.TTF) ---------- */

  const ALT_GROUPS = [
    ['अंक', 'Hindi digits', [['१', '0131'], ['२', '0132'], ['३', '0133'], ['४', '0134'], ['५', '0135'], ['६', '0136'], ['७', '0137'], ['८', '0138'], ['९', '0139'], ['०', '0140']]],
    ['अक्षर और मात्राएं', 'Letters and signs', [['ङ', '0179'], ['ञ', '0165'], ['ऊ', '0197'], ['ई', '0195', 'also B ⇧Z'], ['ऽ', '0183', 'avagraha'], ['कँ', '0161', 'ँ chandrabindu'], ['कॉ', '0130', 'also K ⇧W'], ['किं', '0199', 'िं together'], ['कीं', '0200', 'ीं together']]],
    ['संयुक्त अक्षर', 'Joined letters in one go', [['क्र', '0216'], ['प्र', '0193'], ['फ्र', '0221'], ['द्र', '0230'], ['ख्र', '0163'], ['कृ', '0209'], ['दृ', '0150'], ['हृ', '0226'],
      ['क्क', '0244'], ['न्न', '0233'], ['त्त', '0228'], ['द्द', '0204'], ['द्म', '0249'], ['ट्ट', '0205'], ['ट्ठ', '0206'], ['ड्ड', '0207'], ['ड्ढ', '0212'], ['स्त्र', '0243'], ['ह्न', '0224'], ['ह्य', '0225'], ['ह्म', '0227']]],
    ['चिह्न', 'Brackets and symbols', [['(', '0188'], [')', '0189'], ['=', '0190'], ['{', '0191'], ['}', '0192'], ['“', '0223', 'quote'], ['”', '0222', 'quote']]],
  ];

  function altHtml() {
    return ALT_GROUPS.map(([hi, en, items]) => section(hi, en, items.map(([u, code, note]) =>
      `<div class="tile"><span class="t-hi" lang="hi">${esc(u)}</span><span class="t-keys"><kbd class="alt">Alt ${code}</kbd></span>${note ? `<span class="t-note">${esc(note)}</span>` : ''}</div>`), 'alt-sec')).join('');
  }

  /* ---------- page ---------- */

  // Sanity check: every example converts back to the same Hindi.
  function check() {
    for (const w of [...WORDS, ...CONSONANTS, ...VOWELS]) {
      if (K.toUnicode(keysFor(w)) !== w.normalize('NFC')) throw new Error(`Chart check failed for ${w}`);
    }
  }

  /** The chart's styles. Everything is scoped under .kc so it can sit inside the app. */
  const css = () => `
    @page { size: A4 landscape; margin: 9mm 10mm; }
    .kc, .kc * { box-sizing: border-box; }
    body { margin: 0; }
    .kc { font-family: 'Segoe UI', Arial, sans-serif; color: #1c1917; text-align: left; line-height: normal; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    [lang="hi"] { font-family: 'Nirmala UI', 'Mangal', 'Aparajita', sans-serif; }
    .page { page-break-after: always; }
    @media screen {
      /* On screen each A4 page is a white card. */
      .page { width: 297mm; min-height: 210mm; margin: 0 auto 18px; padding: 9mm 10mm; background: #fff; border: 1px solid #e7e5e4; border-radius: 14px; }
      .kc.standalone { padding: 18px 0; }
      .kc:not(.standalone) .page { min-height: 0; }
      html.standalone { background: #f5f2ea; }
    }
    .page:last-child { page-break-after: auto; }
    header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #1c1917; padding-bottom: 4px; margin-bottom: 7px; }
    h1 { font-family: Georgia, serif; font-size: 23px; margin: 0; letter-spacing: -0.3px; }
    h1 [lang="hi"] { font-size: 21px; font-weight: 600; color: #c2410c; margin-left: 8px; }
    header p { margin: 0; font-size: 10.5px; color: #57534e; text-align: right; }

    .kb { border: 1px solid #d6d3d1; border-radius: 10px; padding: 7px; background: #faf8f4; }
    .kb-row { display: flex; gap: 3px; margin-bottom: 3px; }
    .kb-title { display: flex; align-items: baseline; gap: 10px; margin: 0 0 4px; font-size: 13px; }
    .kb-title b { font-size: 14px; } .kb-title span { color: #78716c; font-size: 10.5px; }
    .kb + .kb-title { margin-top: 8px; }
    .key.en .k-main { font-family: 'Segoe UI', Arial, sans-serif; font-size: 18px; font-weight: 600; }
    .key.en .k-shift { min-height: 12px; }
    .key.en .k-shift { font-family: 'Segoe UI', Arial, sans-serif; font-size: 12px; color: #78716c; }
    .kb-row:last-child { margin-bottom: 0; }
    .key { position: relative; height: 45px; border-radius: 7px; border: 1px solid rgba(0,0,0,.14); display: flex; flex-direction: column; align-items: center; justify-content: center; }
    .key.named { font-size: 11px; color: #57534e; }
    .key.blank { background: transparent !important; border-color: transparent; }
    .key.home { box-shadow: inset 0 -3px 0 #1c1917; }
    .key:not(.en):not(.named) .k-shift { position: absolute; top: 2px; right: 6px; }
    .key:not(.en):not(.named) .k-main { margin-top: 9px; }
    .k-shift { font-size: 13px; color: #9a3412; line-height: 1.05; min-height: 14px; }
    .k-main { font-size: 22px; font-weight: 600; line-height: 1.15; }
    .k-en { position: absolute; left: 4px; top: 3px; font-size: 10px; font-weight: 700; color: #fff; background: #44403c; border-radius: 3px; padding: 0 3px; line-height: 1.35; font-family: Consolas, monospace; }
    .f-lp, .f-rp { background: #f9e1e3; }
    .f-lr, .f-rr { background: #fbeccf; }
    .f-lm, .f-rm { background: #e2f0dc; }
    .f-li, .f-ri { background: #dfeaf6; }
    .f-th { background: #efeae0; }
    .f-none { background: #f5f5f4; }

    .legend { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin: 6px 2px 4px; font-size: 10.5px; color: #44403c; }
    .legend i { display: inline-block; width: 14px; height: 14px; border-radius: 3px; border: 1px solid rgba(0,0,0,.15); vertical-align: -3px; margin-right: 5px; }
    .how { display: inline-flex; gap: 6px; align-items: center; }
    .sample { display: inline-flex; flex-direction: column; align-items: center; width: 38px; height: 40px; border-radius: 5px; border: 1px solid #d6d3d1; background: #fff; position: relative; font-size: 9px; justify-content: center; }
    .sample b { font-size: 15px; } .sample em { font-style: normal; color: #9a3412; font-size: 9px; } .sample em { position: absolute; right: 3px; top: 1px; } .sample b { margin-top: 8px; } .sample u { position: absolute; left: 3px; top: 1px; color: #fff; background: #44403c; border-radius: 2px; padding: 0 2px; text-decoration: none; font-size: 7px; font-weight: 700; }

    .rules { display: grid; grid-template-columns: repeat(4, 1fr); gap: 9px; margin-bottom: 12px; }
    .rule { border: 1px solid #e7e5e4; border-radius: 8px; padding: 9px 11px; background: #fff; font-size: 11.5px; line-height: 1.5; }
    .rule h3 { margin: 0 0 4px; font-size: 13px; color: #c2410c; }
    .rule .ex { margin-top: 6px; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .rule .ex [lang="hi"] { font-size: 17px; font-weight: 600; }

    kbd { display: inline-block; font-family: Consolas, monospace; font-size: 9px; font-weight: 700; padding: 0 3px; margin: 1px 1px; border-radius: 3px; border: 1px solid #a8a29e; border-bottom-width: 2px; background: #fff; line-height: 1.3; }
    kbd.sh { background: #fff1e6; border-color: #fdba74; }
    kbd.alt { background: #f3e8ff; border-color: #c4b5fd; }

    .ref { margin-bottom: 5px; break-inside: avoid; }
    .ref h2 { font-size: 14px; margin: 0 0 4px; border-bottom: 1px solid #e7e5e4; padding-bottom: 2px; }
    .ref h2 small { font-family: 'Segoe UI', Arial, sans-serif; font-size: 10.5px; color: #78716c; font-weight: 400; }
    .tiles { display: grid; grid-template-columns: repeat(16, 1fr); gap: 3px; }
    .tile { border: 1px solid #e7e5e4; border-radius: 6px; padding: 3px 3px 4px; text-align: center; background: #fff; display: flex; flex-direction: column; align-items: center; gap: 1px; }
    .t-hi { font-size: 17px; font-weight: 600; line-height: 1.2; }
    .t-keys { line-height: 1.2; }
    .t-note { font-size: 8px; color: #9a3412; line-height: 1.15; }
    .words { display: grid; grid-template-columns: repeat(6, 1fr); gap: 4px; }
    .word { border: 1px solid #e7e5e4; border-radius: 6px; padding: 4px; text-align: center; background: #fff; display: flex; flex-direction: column; align-items: center; gap: 2px; }
    .word code { font-size: 9px; color: #78716c; }
    .pair { display: grid; grid-template-columns: 12fr 9fr; gap: 10px; }
    .alt-how { display: grid; grid-template-columns: 1.1fr 1fr 1fr; gap: 10px; margin-bottom: 10px; font-size: 11px; line-height: 1.55; }
    .alt-how > div { border: 1px solid #e9d5ff; background: #faf5ff; border-radius: 8px; padding: 8px 11px; }
    .alt-how ol { margin: 4px 0 0; padding-left: 18px; }
    .alt-how .big { font-size: 18px; font-weight: 600; }
    .alt-sec .tiles { grid-template-columns: repeat(11, 1fr); gap: 5px; }
    .alt-sec .t-hi { font-size: 22px; }
    .alt-sec .tile { padding: 5px 3px; }
    .alt-sec kbd { font-size: 10px; }
    .ref.alt-sec { margin-bottom: 9px; }
    footer { margin-top: 6px; font-size: 9.5px; color: #78716c; display: flex; justify-content: space-between; }
`;

  /** The chart's pages, wrapped in <div class="kc">. */
  function bodyHtml() {
    check();
    return `<div class="kc">

  <div class="page">
    <header>
      <h1>Kruti Dev 010 Keyboard Chart <span lang="hi">कृतिदेव कीबोर्ड</span></h1>
      <p>Remington (Gail) layout · type on an English keyboard with the Kruti Dev 010 font<br>Page 1 of 4: the Hindi keyboard and the normal keyboard</p>
    </header>
    <p class="kb-title"><b lang="hi">हिंदी (कृतिदेव)</b><span>What each key types in Kruti Dev 010. The dark corner label is the English key.</span></p>
    <div class="kb">${keyboardHtml('hi')}</div>
    <p class="kb-title"><b>Normal English keyboard</b><span>The same keys as printed on your keyboard. Same position = same key; colours show the finger.</span></p>
    <div class="kb">${keyboardHtml('en')}</div>
    <div class="legend">
      <span class="how">How to read a key:
        <span class="sample"><u>F</u><em>थ्</em><b>ि</b></span>
        corner tag = English key · top right = with Shift · big = without Shift</span>
      <span><i class="f-lp"></i>Little fingers</span>
      <span><i class="f-lr"></i>Ring fingers</span>
      <span><i class="f-lm"></i>Middle fingers</span>
      <span><i class="f-li"></i>Index fingers</span>
      <span><i class="f-th"></i>Thumbs</span>
      <span>Dark line under a key = home row</span>
    </div>
    <footer><span>Key: <kbd>K</kbd> plain key · <kbd class="sh">⇧K</kbd> hold Shift · <kbd class="alt">Alt 0197</kbd> Alt code</span><span>Typing Practice · Hindi (Kruti Dev) course</span></footer>
  </div>

  <div class="page">
    <header>
      <h1>How Kruti Dev typing works <span lang="hi">टाइपिंग के नियम</span></h1>
      <p>Kruti Dev 010 · Remington (Gail)<br>Page 2 of 4: the main rules and example words</p>
    </header>
    <div class="rules">
      <div class="rule"><h3>1 · ि is typed first</h3>The short i sign goes <b>before</b> the letter, the way it is written.
        <div class="ex"><span lang="hi">कि</span> ${caps(keysFor('कि'))} <span lang="hi">स्थिति</span> ${caps(keysFor('स्थिति'))}</div></div>
      <div class="rule"><h3>2 · र् on top (reph) is typed last</h3>Type the letter and its signs, then <kbd class="sh">⇧Z</kbd>.
        <div class="ex"><span lang="hi">धर्म</span> ${caps(keysFor('धर्म'))} <span lang="hi">कर्ता</span> ${caps(keysFor('कर्ता'))}</div></div>
      <div class="rule"><h3>3 · ्र below a letter</h3>Type the letter, then <kbd>Z</kbd>. Some joined letters have their own key.
        <div class="ex"><span lang="hi">प्रेम</span> ${caps(keysFor('प्रेम'))} <span lang="hi">त्र</span> ${caps(keysFor('त्र'))}</div></div>
      <div class="rule"><h3>4 · Half letters use Shift</h3>Shift + the letter's key gives its half form. Letters without one: full letter + <kbd class="sh">⇧\`</kbd> (्).
        <div class="ex"><span lang="hi">क्या</span> ${caps(keysFor('क्या'))} <span lang="hi">शुद्ध</span> ${caps(keysFor('शुद्ध'))}</div></div>
      <div class="rule"><h3>5 · Many letters = 2 keys</h3>Letters like ख घ थ ध भ श ण are the half form + <kbd>K</kbd> (the ा stroke).
        <div class="ex"><span lang="hi">भारत</span> ${caps(keysFor('भारत'))}</div></div>
      <div class="rule"><h3>6 · Vowels are built too</h3><span lang="hi">आ</span> is <span lang="hi">अ</span> + ा, <span lang="hi">ओ</span> is <span lang="hi">अ</span> + ो, <span lang="hi">ई</span> is <span lang="hi">इ</span> + <kbd class="sh">⇧Z</kbd>.
        <div class="ex"><span lang="hi">आम</span> ${caps(keysFor('आम'))} <span lang="hi">और</span> ${caps(keysFor('और'))}</div></div>
      <div class="rule"><h3>7 · Full stop and comma</h3><span lang="hi">।</span> is <kbd class="sh">⇧A</kbd>. The comma is <kbd>]</kbd>, the dot is <kbd>-</kbd>, the hyphen is <kbd class="sh">⇧7</kbd>.
        <div class="ex"><span lang="hi">है।</span> ${caps(keysFor('है।'))}</div></div>
      <div class="rule"><h3>8 · Alt codes</h3>A few letters have no key: hold <b>Alt</b> and type the code on the number pad. <b>All Alt codes are on page 4.</b>
        <div class="ex"><span lang="hi">ऊ</span> <kbd class="alt">Alt 0197</kbd> <span lang="hi">ँ</span> <kbd class="alt">Alt 0161</kbd></div></div>
    </div>
    ${wordsHtml()}
    <footer><span>Key: <kbd>K</kbd> plain key · <kbd class="sh">⇧K</kbd> hold Shift · <kbd class="alt">Alt 0197</kbd> Alt code</span><span>Typing Practice · Hindi (Kruti Dev) course</span></footer>
  </div>

  <div class="page">
    <header>
      <h1>Every letter and the keys to press <span lang="hi">अक्षर तालिका</span></h1>
      <p>Kruti Dev 010 · Remington (Gail)<br>Page 3 of 4: full reference</p>
    </header>
    ${referenceHtml()}
  </div>

  <div class="page">
    <header>
      <h1>Alt code characters <span lang="hi">ऑल्ट कोड</span></h1>
      <p>Kruti Dev 010 · letters that have no key of their own<br>Page 4 of 4: Alt codes</p>
    </header>
    <div class="alt-how">
      <div><b>How to type an Alt code</b>
        <ol><li>Turn <b>Num Lock</b> on.</li><li>Hold the left <b>Alt</b> key.</li><li>Type the 4 digits (with the leading 0) on the <b>number pad</b> on the right of the keyboard, not the number row.</li><li>Let go of Alt: the letter appears.</li></ol></div>
      <div><b>Example</b>: <span lang="hi" class="big">ङ</span> = hold Alt, type 0 1 7 9, let go.<br>
        <b>Laptop without a number pad?</b> Use Fn + the keys marked with small numbers (often M J K L U I O), or the Windows on-screen keyboard (osk) with its number pad turned on.</div>
      <div><b>Which ones you must learn</b>: ङ ञ ऊ ँ have no key at all, so they always need Alt codes.<br>The rest are <b>shortcuts</b>: क्र is also <kbd>D</kbd><kbd>Z</kbd>, ट्ट is also <kbd>V</kbd><kbd class="sh">⇧\`</kbd><kbd>V</kbd>. Some typing exams and this app expect the key-by-key way.</div>
    </div>
    ${altHtml()}
    <footer><span>All codes checked against the Kruti Dev 010 font (K010.TTF). Other Kruti Dev versions can differ.</span><span>Typing Practice · Hindi (Kruti Dev) course</span></footer>
  </div>
</div>`;
  }

  /** The whole chart as one HTML document (prints as 4 A4 landscape pages). */
  function html() {
    return `<!DOCTYPE html><html lang="en" class="standalone"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>Kruti Dev 010 Keyboard Chart</title>
<style>${css()}</style></head><body>${bodyHtml().replace('<div class="kc">', '<div class="kc standalone">')}</body></html>`;
  }

  return { html, css, bodyHtml };
});
