/*
 * Beginner typing course (US keyboard): lessons, exercise text and scoring rules.
 * Pure logic with no UI, so the tests can check every lesson only uses keys already taught.
 * Works as a browser global (window.Course) and as a Node module.
 */
(function (root) {
  'use strict';

  const isNode = typeof module === 'object' && module.exports;
  const WORDS = isNode ? require('./words.js') : root.WORDS;

  const UNITS = [
    { id: 1, title: 'Home row', text: 'Where your fingers rest. Every other key is a short reach from here.' },
    { id: 2, title: 'Top row', text: 'Reach up from the home row, then come straight back.' },
    { id: 3, title: 'Bottom row', text: 'Reach down to finish the alphabet, plus comma, period and slash.' },
    { id: 4, title: 'Capitals & punctuation', text: 'Shift for capital letters, then the punctuation found in real sentences.' },
    { id: 5, title: 'Numbers & symbols', text: 'The top row of numbers and the symbols above them.' },
    { id: 6, title: 'Real typing', text: 'Put it all together: common words, sentences and a full paragraph.' },
  ];

  const L = (unit, id, title, kind, keys, tip) => ({ unit, id, title, kind, keys, tip });
  const RAW = [
    L(1, 'fj', 'F and J', 'letters', 'fj', 'Rest your left index finger on F and your right index finger on J. Feel the small bumps on these keys: they let you find home without looking. Press Space with your thumb.'),
    L(1, 'dk', 'D and K', 'letters', 'dk', 'Your middle fingers rest on D and K, right next to the index fingers.'),
    L(1, 'sl', 'S and L', 'letters', 'sl', 'Your ring fingers rest on S and L.'),
    L(1, 'a;', 'A and ;', 'letters', 'a;', 'Your little fingers rest on A and ; (semicolon). All eight fingers are now on the home row.'),
    L(1, 'gh', 'G and H', 'letters', 'gh', 'Slide the index fingers sideways: left index to G, right index to H, then back to F and J.'),
    L(1, 'home', 'Home row review', 'review', '', 'Every home-row key together. Keep your eyes on the screen, not on your hands.'),
    L(2, 'ei', 'E and I', 'letters', 'ei', 'Middle fingers reach up: from D to E, and from K to I.'),
    L(2, 'ru', 'R and U', 'letters', 'ru', 'Index fingers reach up: from F to R, and from J to U.'),
    L(2, 'ty', 'T and Y', 'letters', 'ty', 'Index fingers reach up and to the middle: from F to T, and from J to Y.'),
    L(2, 'wo', 'W and O', 'letters', 'wo', 'Ring fingers reach up: from S to W, and from L to O.'),
    L(2, 'qp', 'Q and P', 'letters', 'qp', 'Little fingers reach up: from A to Q, and from ; to P.'),
    L(2, 'top', 'Top row review', 'review', '', 'Home row and top row together.'),
    L(3, 'vm', 'V and M', 'letters', 'vm', 'Index fingers reach down: from F to V, and from J to M.'),
    L(3, 'c,', 'C and comma', 'letters', 'c,', 'Middle fingers reach down: from D to C, and from K to the comma.'),
    L(3, 'x.', 'X and period', 'letters', 'x.', 'Ring fingers reach down: from S to X, and from L to the period.'),
    L(3, 'z/', 'Z and slash', 'letters', 'z/', 'Little fingers reach down: from A to Z, and from ; to the slash.'),
    L(3, 'bn', 'B and N', 'letters', 'bn', 'Index fingers again: a long reach from F to B, and a short one from J to N.'),
    L(3, 'abc', 'All letters review', 'review', '', 'Every letter of the alphabet. Accuracy first; speed comes with practice.'),
    L(4, 'shift', 'Capital letters', 'shift', '', 'Hold Shift with the little finger of the other hand: right Shift for letters typed with the left hand, left Shift for letters typed with the right hand.'),
    L(4, 'quotes', "Apostrophe and quotes", 'punct', '\'"', 'The apostrophe is just right of ; and is typed with the right little finger. Hold left Shift on the same key for a double quote.'),
    L(4, 'qmark', '? ! and -', 'punct', '?!-', '? is Shift + slash. ! is Shift + 1, typed with the left little finger. The hyphen is right of 0, typed with the right little finger.'),
    L(4, 'sent', 'Sentences', 'review', '', 'Real sentences with capitals and punctuation.'),
    L(5, 'num1', 'Numbers 1 to 5', 'numbers', '12345', 'Reach two rows up: A to 1, S to 2, D to 3, and F to both 4 and 5.'),
    L(5, 'num2', 'Numbers 6 to 0', 'numbers', '67890', 'J to both 6 and 7, K to 8, L to 9, and ; to 0.'),
    L(5, 'sym1', '@ # $ % &', 'symbols', '@#$%&', 'Shift + a number: 2 is @, 3 is #, 4 is $, 5 is % and 7 is &.'),
    L(5, 'sym2', '( ) = + *', 'symbols', '()=+*', 'Shift + 9 and 0 give brackets. = is right of the hyphen and Shift + = is +. Shift + 8 is *.'),
    L(5, 'numrev', 'Numbers review', 'review', '', 'Words, numbers and symbols mixed together.'),
    L(6, 'common', 'Common words', 'words', '', 'The words people type most often. Try to type whole words, not single letters.'),
    L(6, 'sentences', 'Everyday sentences', 'sentences', '', 'Everyday sentences, the kind you type in messages and email.'),
    L(6, 'final', 'Final paragraph', 'paragraph', '', 'A full paragraph to finish the course. Steady and accurate wins.'),
  ];

  const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
  const PUNCT = ';,./\'"?!-';
  const DIGITS = '0123456789';
  const SYMBOLS = '@#$%&()=+*';

  // Each lesson knows every key taught up to and including itself.
  const LESSONS = [];
  {
    let known = '';
    let caps = false;
    RAW.forEach((l, index) => {
      for (const ch of l.keys) if (!known.includes(ch)) known += ch;
      if (l.kind === 'shift') caps = true;
      if (l.unit === 6) {
        known = LETTERS + PUNCT + DIGITS + SYMBOLS;
        caps = true;
      }
      LESSONS.push({
        ...l,
        index,
        number: index + 1,
        known,
        caps,
        wpm: Math.round(6 + index * 0.85),
        acc: l.unit <= 3 ? 93 : l.unit <= 5 ? 92 : 94,
      });
    });
  }
  const byId = (id) => LESSONS.find((l) => l.id === id);

  /** Every character a lesson may produce (for checks and tests). */
  function allowedChars(lesson) {
    let s = ' ' + lesson.known;
    if (lesson.caps) s += LETTERS.toUpperCase();
    // Sentence lessons use built-in sentences, which only contain keyboard characters.
    return new Set(s);
  }

  const STEP_INFO = {
    new: { title: 'New keys', text: 'Each new key on its own, then together.' },
    mix: { title: 'Key groups', text: 'The new keys mixed with the keys you already know.' },
    words: { title: 'Words', text: 'Real words using only keys you have learned.' },
    caps: { title: 'Capital letters', text: 'Shift plus each letter, then capitalised words.' },
    sentences: { title: 'Sentences', text: 'Short sentences with capitals and punctuation.' },
    check: { title: 'Lesson check', text: 'Reach the target to pass the lesson and earn stars.' },
  };

  const lettersOf = (lesson) => [...lesson.known].filter((c) => LETTERS.includes(c)).join('');
  function wordsFor(lesson) {
    const re = new RegExp(`^[${lettersOf(lesson)}]+$`);
    return WORDS.filter((w) => re.test(w));
  }
  const hasWords = (lesson) => wordsFor(lesson).length >= 8;

  /** The exercises of a lesson, in order. The last one is always the lesson check. */
  function stepsFor(lesson) {
    const k = lesson.kind;
    let ids;
    if (k === 'letters') ids = hasWords(lesson) ? ['new', 'mix', 'words', 'check'] : ['new', 'mix', 'check'];
    else if (k === 'review') ids = lesson.unit === 4 ? ['words', 'sentences', 'check'] : hasWords(lesson) ? ['words', 'mix', 'check'] : ['mix', 'check'];
    else if (k === 'shift') ids = ['caps', 'words', 'check'];
    else if (k === 'punct') ids = ['new', 'words', 'check'];
    else if (k === 'numbers') ids = ['new', 'mix', 'words', 'check'];
    else if (k === 'symbols') ids = ['new', 'mix', 'check'];
    else if (k === 'words') ids = ['words', 'check'];
    else if (k === 'sentences') ids = ['sentences', 'check'];
    else ids = ['check'];
    return ids.map((id) => ({ id, ...STEP_INFO[id] }));
  }

  /* ---------------- text generation ---------------- */

  const pick = (arr, rand) => arr[Math.floor(rand() * arr.length)];
  function weighted(items, weightOf, rand) {
    let total = 0;
    const ws = items.map((it) => {
      const w = weightOf(it);
      total += w;
      return w;
    });
    let r = rand() * total;
    for (let i = 0; i < items.length; i += 1) {
      r -= ws[i];
      if (r < 0) return items[i];
    }
    return items[items.length - 1];
  }
  /** Join tokens until the text is about `len` characters. */
  function fill(make, len) {
    const out = [];
    let n = 0;
    let guard = 0;
    while (n < len && guard++ < 2000) {
      const t = make();
      if (!t) continue;
      out.push(t);
      n += t.length + 1;
    }
    return out.join(' ');
  }

  // Keys the lesson focuses on: its new keys, plus the learner's weak keys.
  function focusKeys(lesson, weak) {
    const own = lesson.keys ? [...lesson.keys] : [];
    const w = (weak || []).filter((k) => lesson.known.includes(k) && !own.includes(k));
    return { own, weak: w };
  }

  function groupsText(lesson, len, rand, weak) {
    const pool = [...lesson.known].filter((c) => LETTERS.includes(c) || ';,./'.includes(c) || DIGITS.includes(c));
    const { own, weak: wk } = focusKeys(lesson, weak);
    const focus = own.filter((c) => pool.includes(c)).concat(wk.filter((c) => pool.includes(c)));
    return fill(() => {
      const n = 2 + Math.floor(rand() * 4);
      let g = '';
      for (let i = 0; i < n; i += 1) g += focus.length && rand() < 0.5 ? pick(focus, rand) : pick(pool, rand);
      return g;
    }, len);
  }

  function newKeysText(lesson, rand) {
    const keys = [...lesson.keys];
    const parts = [];
    for (const k of keys) parts.push(`${k}${k}${k}`, `${k}${k}${k}`, `${k} ${k}`);
    for (let i = 0; i < 8; i += 1) {
      const n = 2 + Math.floor(rand() * 3);
      let g = '';
      for (let j = 0; j < n; j += 1) g += pick(keys, rand);
      parts.push(g);
    }
    return parts.join(' ');
  }

  function capsDrill(lesson, rand) {
    const letters = [...LETTERS];
    const parts = [];
    for (let i = 0; i < 18; i += 1) {
      const c = pick(letters, rand);
      parts.push(c.toUpperCase() + c, c.toUpperCase());
    }
    return parts.join(' ');
  }

  const CONTRACTIONS = ["it's", "don't", "can't", "I'm", "we're", "they're", "you're", "isn't", "didn't", "won't", "let's", "that's", "she's", "he's", "we'll", "I've"];

  function numberToken(lesson, rand) {
    const digits = [...lesson.known].filter((c) => DIGITS.includes(c));
    const n = 1 + Math.floor(rand() * 4);
    let s = '';
    for (let i = 0; i < n; i += 1) s += pick(digits, rand);
    return s;
  }

  function symbolToken(sym, lesson, rand, words) {
    const w = () => pick(words, rand);
    const num = () => numberToken(lesson, rand);
    switch (sym) {
      case '@': return `${w()}@${w()}`;
      case '#': return `#${num()}`;
      case '$': return `$${num()}`;
      case '%': return `${num()}%`;
      case '&': return `${w()} & ${w()}`;
      case '(':
      case ')': return `(${w()})`;
      case '=': return `${w()} = ${num()}`;
      case '+': return `${num()} + ${num()}`;
      case '*': return `${num()} * ${num()}`;
      default: return sym;
    }
  }

  /**
   * Turn a list of words into practice text using the punctuation and capitals the
   * lesson knows. Keys the lesson is about appear much more often.
   */
  function decorate(words, lesson, rand, { capsRate = 0.06 } = {}) {
    const has = (c) => lesson.known.includes(c);
    const focus = (c) => lesson.keys.includes(c);
    const rate = (c, normal, focused) => (has(c) ? (focus(c) ? focused : normal) : 0);
    const out = [];
    let sentenceLen = 0;
    let target = 5 + Math.floor(rand() * 5);
    let startOfSentence = true;
    for (let i = 0; i < words.length; i += 1) {
      let w = words[i];
      const last = i === words.length - 1;
      if (has("'") && rand() < rate("'", 0.04, 0.3)) w = pick(CONTRACTIONS, rand);
      if (lesson.caps && (startOfSentence || rand() < capsRate || w === 'i' || w.startsWith("i'"))) w = w[0].toUpperCase() + w.slice(1);
      if (has('"') && rand() < rate('"', 0.03, 0.2)) w = `"${w}"`;
      else if (has('(') && has(')') && rand() < rate('(', 0.03, 0.15)) w = `(${w})`;
      startOfSentence = false;
      sentenceLen += 1;
      const endSentence = has('.') && (sentenceLen >= target || last);
      if (endSentence) {
        const r = rand();
        const end = has('?') && r < rate('?', 0.1, 0.3) ? '?' : has('!') && r > 1 - rate('!', 0.08, 0.3) ? '!' : '.';
        w += end;
        sentenceLen = 0;
        target = 5 + Math.floor(rand() * 5);
        startOfSentence = true;
      } else if (!last) {
        if (has(',') && rand() < rate(',', 0.08, 0.25)) w += ',';
        else if (has(';') && rand() < rate(';', 0.02, 0.15)) w += ';';
        else if (has('-') && rand() < rate('-', 0.03, 0.2)) w += '-' + words[++i];
        else if (has('/') && rand() < rate('/', 0.02, 0.15)) w += '/' + words[++i];
      }
      out.push(w);
    }
    return out.join(' ');
  }

  function pickWords(lesson, len, rand, weak, { top } = {}) {
    let list = wordsFor(lesson);
    if (top) list = list.slice(0, top);
    const { own, weak: wk } = focusKeys(lesson, weak);
    const ownLetters = own.filter((c) => LETTERS.includes(c));
    const out = [];
    let n = 0;
    let prev = '';
    while (n < len) {
      const w = weighted(list, (x) => (ownLetters.some((c) => x.includes(c)) ? 4 : 1) + (wk.some((c) => x.includes(c)) ? 2 : 0), rand);
      if (w === prev && list.length > 1) continue;
      out.push(w);
      prev = w;
      n += w.length + 1;
    }
    return out;
  }

  function sentencesText(sentences, len, rand) {
    if (!sentences || !sentences.length) return '';
    const out = [];
    let n = 0;
    let start = Math.floor(rand() * sentences.length);
    while (n < len) {
      const s = sentences[start++ % sentences.length];
      out.push(s);
      n += s.length + 1;
    }
    return out.join(' ');
  }

  const CHECK_LENGTH = { 1: 150, 2: 180, 3: 200, 4: 220, 5: 220, 6: 300 };

  /**
   * Text for one exercise. opts: { rand, weak: ['e', ...], sentences: { easy: [], normal: [] } }
   */
  function buildStep(lesson, stepId, opts = {}) {
    const rand = opts.rand || Math.random;
    const weak = opts.weak || [];
    const S = opts.sentences || {};
    const k = lesson.kind;
    const words = (len, o) => decorate(pickWords(lesson, len, rand, weak, o), lesson, rand, o);
    const withNumbers = (len) => {
      const ws = pickWords(lesson, len, rand, weak);
      return decorate(ws.map((w) => (rand() < 0.3 ? numberToken(lesson, rand) : w)), lesson, rand);
    };
    const withSymbols = (len, syms) => {
      const ws = wordsFor(lesson);
      return fill(() => (rand() < 0.45 ? symbolToken(pick(syms, rand), lesson, rand, ws) : rand() < 0.3 ? numberToken(lesson, rand) : pick(ws, rand)), len);
    };
    const checkLen = lesson.id === 'final' ? 420 : CHECK_LENGTH[lesson.unit];

    switch (stepId) {
      case 'new':
        if (k === 'punct') {
          const ws = wordsFor(lesson);
          return fill(() => {
            const c = pick([...lesson.keys], rand);
            const w = pick(ws, rand);
            if (c === "'") return pick(CONTRACTIONS, rand);
            if (c === '"') return `"${w}"`;
            if (c === '-') return `${w}-${pick(ws, rand)}`;
            return w + c;
          }, 100);
        }
        if (k === 'symbols') {
          const syms = [...lesson.keys];
          return syms.map((s) => `${s}${s} ${s}${s}`).join(' ') + ' ' + withSymbols(60, syms);
        }
        return newKeysText(lesson, rand);
      case 'caps':
        return capsDrill(lesson, rand);
      case 'mix':
        if (k === 'symbols') return withSymbols(120, [...lesson.keys]);
        if (k === 'numbers') return fill(() => numberToken(lesson, rand), 100);
        if (k === 'review' && lesson.unit === 5) return withSymbols(140, [...SYMBOLS]);
        return groupsText(lesson, 110, rand, weak);
      case 'words':
        if (k === 'numbers') return withNumbers(130);
        if (k === 'shift') return words(130, { capsRate: 0.45 });
        if (k === 'words') return decorate(pickWords(lesson, 160, rand, weak, { top: 220 }), { ...lesson, known: LETTERS, caps: false, keys: '' }, rand);
        return words(130);
      case 'sentences':
        if (k === 'review') return sentencesText(S.easy, 180, rand) || words(180);
        return sentencesText(S.easy, 200, rand) || words(200);
      case 'check':
      default:
        if (k === 'symbols') return withSymbols(checkLen, [...lesson.keys]);
        if (k === 'numbers') return withNumbers(checkLen);
        if (k === 'review' && lesson.unit === 4) return sentencesText(S.easy, checkLen, rand) || words(checkLen);
        if (k === 'review' && lesson.unit === 5) return withSymbols(checkLen, [...SYMBOLS]);
        if (k === 'words') return decorate(pickWords(lesson, checkLen, rand, weak, { top: 220 }), { ...lesson, known: LETTERS, caps: false, keys: '' }, rand);
        if (k === 'sentences') return sentencesText(S.normal || S.easy, checkLen, rand) || words(checkLen);
        if (k === 'paragraph') return sentencesText(S.normal || S.easy, checkLen, rand) || words(checkLen);
        if (k === 'shift') return words(checkLen, { capsRate: 0.3 });
        if (!hasWords(lesson)) return groupsText(lesson, checkLen, rand, weak);
        return words(checkLen);
    }
  }

  /** Practice text for the learner's weak keys, using only keys they have reached. */
  function weakDrill(lesson, weak, opts = {}) {
    const rand = opts.rand || Math.random;
    const focusLesson = { ...lesson, keys: weak.join('') };
    const a = groupsText(focusLesson, 90, rand, []);
    const b = hasWords(lesson) ? decorate(pickWords(focusLesson, 150, rand, []), { ...focusLesson, keys: '' }, rand) : groupsText(focusLesson, 120, rand, []);
    return `${a} ${b}`;
  }

  /** 0 = not passed, 1-3 stars when passed. */
  function starsFor(lesson, results) {
    const { wpm, accuracy } = results;
    if (accuracy < lesson.acc || wpm < lesson.wpm) return 0;
    if (accuracy >= 99 && wpm >= lesson.wpm * 1.6) return 3;
    if (accuracy >= 97 && wpm >= lesson.wpm * 1.3) return 2;
    return 1;
  }

  /** Placement test: index of the last lesson to unlock (-1 = start at the beginning). */
  function placementUnlock({ wpm, accuracy }) {
    const lastOfUnit = (u) => LESSONS.filter((l) => l.unit === u).pop().index;
    if (accuracy < 90) return -1;
    if (wpm >= 40) return LESSONS.length - 1;
    if (wpm >= 30) return lastOfUnit(4);
    if (wpm >= 20) return lastOfUnit(3);
    if (wpm >= 12) return lastOfUnit(1);
    return -1;
  }

  const Course = { UNITS, LESSONS, byId, allowedChars, stepsFor, buildStep, weakDrill, starsFor, placementUnlock, wordsFor };
  if (isNode) module.exports = Course;
  else root.Course = Course;
})(typeof window !== 'undefined' ? window : globalThis);
