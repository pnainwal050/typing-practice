/*
 * Pure logic shared by the app and the tests: prompt building, text clean-up and scoring.
 * Works as a browser global (window.Core) and as a Node module.
 */
(function (root) {
  'use strict';

  const DIFFICULTY_RULES = {
    easy:
      'Use only common, short everyday words (mostly 3 to 6 letters) and short, simple sentences. ' +
      'Use only periods and commas. No numbers, no symbols, no quotation marks, no brackets.',
    normal:
      'Use everyday vocabulary with some longer words and normal sentence lengths. ' +
      'Use normal punctuation (periods, commas, question marks, apostrophes) and a few capital letters. ' +
      'At most one or two numbers.',
    hard:
      'Use long and less common words, varied sentence lengths, mixed capitalisation (names, acronyms), ' +
      'several numbers, and symbols such as ; : ( ) " \' - ? ! and %.',
  };

  const DIFFICULTY_LABEL = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };

  // Texts longer than this are split into several paragraphs (typed with Enter between them).
  const MULTI_PARAGRAPH_FROM = 1000;
  const PARAGRAPH_SIZE = 600;
  const MAX_LENGTH = 10000;
  const isMultiParagraph = (length) => Number(length) > MULTI_PARAGRAPH_FROM;
  const paragraphCount = (length) => Math.max(2, Math.round(Number(length) / PARAGRAPH_SIZE));

  function buildPrompt({ length, difficulty, topic, numbers = false, noPunct = false }) {
    const n = Math.round(Number(length) || 500);
    const lo = Math.round(n * 0.95);
    const words = Math.round(n / 6);
    const multi = isMultiParagraph(n);
    const paras = paragraphCount(n);
    const rules = DIFFICULTY_RULES[difficulty] || DIFFICULTY_RULES.normal;
    const topicText =
      !topic || topic.toLowerCase() === 'random'
        ? 'any interesting everyday topic of your choice'
        : `"${topic}"`;
    return [
      multi ? `Write ${paras} paragraphs of typing-practice text.` : 'Write one paragraph of typing-practice text.',
      `- ${multi ? 'Total length' : 'Length'}: between ${lo} and ${n} characters, counting spaces (about ${words} words). Count carefully.`,
      multi ? `- Split it into ${paras} paragraphs of roughly equal length (about ${Math.round(n / paras)} characters each), separated by one blank line.` : null,
      `- Topic: ${topicText}.`,
      `- Difficulty: ${DIFFICULTY_LABEL[difficulty] || 'Normal'}. ${rules}`,
      numbers ? '- Include plenty of numbers (years, prices, amounts, times, phone-style numbers): at least one number in every sentence.' : null,
      noPunct
        ? `- Use only lowercase letters${numbers ? ', digits' : ''} and spaces: no punctuation at all, no capital letters, no symbols. This rule overrides the difficulty rules above.`
        : null,
      '- Use only characters on a standard US English keyboard: straight quotes (\' "), a normal hyphen (-), no long dashes, no emojis, no accented letters.',
      multi
        ? '- Output ONLY the paragraphs as plain text: no title, no introduction, no headings, no quotes around them, no bullet points, no markdown. Separate paragraphs with one blank line.'
        : '- Output ONLY the paragraph as plain text on a single line: no title, no introduction, no quotes around it, no bullet points, no markdown, no line breaks.',
    ]
      .filter(Boolean)
      .join('\n');
  }

  const HINDI_RULES = {
    easy: 'Use simple, common Hindi words and short sentences. Use as few joined letters (conjuncts such as क्ष, त्र, द्ध) as possible.',
    normal: 'Use everyday Hindi vocabulary with normal sentence lengths and some joined letters (conjuncts).',
    hard: 'Use richer, more formal Hindi with longer words, many joined letters (conjuncts such as क्ष, त्र, ज्ञ, द्ध, श्र) and longer sentences.',
  };

  /** Prompt asking an AI for Hindi (Devanagari) practice text; the app converts it to Kruti Dev keys. */
  function buildHindiPrompt({ length, difficulty, topic, numbers = false, noPunct = false }) {
    const n = Math.round(Number(length) || 500);
    const lo = Math.round(n * 0.95);
    const multi = isMultiParagraph(n);
    const paras = paragraphCount(n);
    const topicText = !topic || topic.toLowerCase() === 'random' ? 'any interesting everyday topic of your choice' : `"${topic}"`;
    return [
      multi ? `Write ${paras} paragraphs of Hindi typing-practice text in Devanagari script.` : 'Write one paragraph of Hindi typing-practice text in Devanagari script.',
      `- ${multi ? 'Total length' : 'Length'}: between ${lo} and ${n} characters, counting spaces. Count carefully.`,
      multi ? `- Split it into ${paras} paragraphs of roughly equal length (about ${Math.round(n / paras)} characters each), separated by one blank line.` : null,
      `- Topic: ${topicText}. Write about it in Hindi.`,
      `- Difficulty: ${DIFFICULTY_LABEL[difficulty] || 'Normal'}. ${HINDI_RULES[difficulty] || HINDI_RULES.normal}`,
      numbers ? '- Include plenty of numbers written as digits 0-9 (years, amounts, times): at least one number in every sentence.' : '- Do not use numbers.',
      noPunct
        ? '- End each sentence with the Hindi full stop । and use no other punctuation at all: no commas, no question marks, no hyphens.'
        : '- End sentences with the Hindi full stop । and use only commas and question marks besides it.',
      '- Write only in Hindi: no English words, no Roman letters, no quotation marks, no brackets, no emojis, no Devanagari digits.',
      multi
        ? '- Output ONLY the paragraphs as plain text: no title, no introduction, no headings, no translation, no markdown. Separate paragraphs with one blank line.'
        : '- Output ONLY the paragraph as plain text on a single line: no title, no introduction, no translation, no markdown, no line breaks.',
    ]
      .filter(Boolean)
      .join('\n');
  }

  const REPLACEMENTS = [
    [/[“”„‟″«»]/g, '"'],
    [/[‘’‚‛′´]/g, "'"],
    [/[‐‑‒–—―−]/g, '-'],
    [/…/g, '...'],
    [/[  -   　\t]/g, ' '],
    [/ß/g, 'ss'],
    [/æ/g, 'ae'],
    [/Æ/g, 'AE'],
    [/œ/g, 'oe'],
    [/Œ/g, 'OE'],
    [/[ø]/g, 'o'],
    [/[Ø]/g, 'O'],
  ];

  const PREAMBLE = /^(sure|certainly|of course|okay|ok|absolutely|here('|’)?s|here is|below is)\b/i;
  const TRAILER = /^(let me know|i hope|hope this|feel free|would you like|want me to|if you('|’)?d like)/i;

  /**
   * Turn whatever the AI returned into plain, typeable text: one line, or with
   * keepParagraphs one line per paragraph, separated by "\n".
   */
  function cleanParagraph(raw, { keepParagraphs = false } = {}) {
    const notes = [];
    let s = String(raw || '').replace(/\r\n?/g, '\n');

    let lines = s.split('\n').map((l) => l.trim()).filter(Boolean);
    let droppedIntro = false;
    while (lines.length > 1 && (PREAMBLE.test(lines[0]) || /:\s*$/.test(lines[0]) || /^#{1,6}\s/.test(lines[0]))) {
      lines.shift();
      droppedIntro = true;
    }
    while (lines.length > 1 && TRAILER.test(lines[lines.length - 1])) {
      lines.pop();
      droppedIntro = true;
    }
    // "Here is your paragraph: text..." on the first line.
    if (lines.length && PREAMBLE.test(lines[0])) {
      const idx = lines[0].indexOf(':');
      if (idx > -1 && idx < 100) {
        lines[0] = lines[0].slice(idx + 1).trim();
        droppedIntro = true;
      }
    }
    if (droppedIntro) notes.push('Removed extra text added by the AI');

    let mdChanged = false;
    lines = lines
      .map((l) => {
        const out = l.replace(/\*\*|__|`/g, '').replace(/^#{1,6}\s+/, '').replace(/^[-*•]\s+/, '').trim();
        if (out !== l) mdChanged = true;
        return out;
      })
      .filter(Boolean);
    if (mdChanged) notes.push('Removed markdown formatting');

    if (keepParagraphs) {
      if (lines.length > 1) notes.push(`Kept ${lines.length} paragraphs (press Enter between them)`);
      s = lines.join('\n');
    } else {
      if (lines.length > 1) notes.push('Joined several lines into one paragraph');
      s = lines.join(' ');
    }

    let replaced = 0;
    for (const [re, rep] of REPLACEMENTS) {
      s = s.replace(re, (m) => {
        replaced += 1;
        return rep;
      });
    }
    // Accented letters -> plain letters (e becomes e, n with tilde becomes n, ...).
    const decomposed = s.normalize('NFD');
    const stripped = decomposed.replace(/\p{M}/gu, '');
    if (stripped !== decomposed) replaced += 1;
    s = stripped;
    if (replaced) notes.push('Replaced smart quotes, long dashes or accented letters with keyboard characters');

    let removed = 0;
    s = s.replace(/[^\x20-\x7E\n]/gu, () => {
      removed += 1;
      return '';
    });
    if (removed) notes.push(`Removed ${removed} character${removed === 1 ? '' : 's'} that can't be typed (emojis, symbols)`);

    s = s.replace(/ {2,}/g, ' ').trim();
    if (s.length > 1 && s[0] === '"' && s[s.length - 1] === '"' && s.indexOf('"', 1) === s.length - 1) {
      s = s.slice(1, -1).trim();
      notes.push('Removed quotes around the paragraph');
    }
    s = s.replace(/ {2,}/g, ' ').replace(/ *\n */g, '\n').replace(/\n{2,}/g, '\n').trim();
    return { text: s, notes };
  }

  /**
   * Tracks every edit to the typed text so the result can tell keystroke accuracy
   * apart from the final text (mistakes fixed with backspace still count as keystroke errors).
   */
  class TypingTracker {
    /** `auto`: positions filled in by the app (code indentation); they never count as keystrokes. */
    constructor(target, { auto } = {}) {
      this.target = target;
      this.auto = auto || null;
      this.typed = '';
      this.totalKeys = 0;
      this.correctKeys = 0;
      this.correctedErrors = 0;
      this.keyMisses = {};
    }

    /** Returns { from, wrongAdded } so the UI knows what to repaint and whether to beep. */
    update(newTyped) {
      const prev = this.typed;
      const t = this.target;
      let p = 0;
      const max = Math.min(prev.length, newTyped.length);
      while (p < max && prev[p] === newTyped[p]) p += 1;

      for (let i = p; i < prev.length; i += 1) {
        if (prev[i] !== t[i]) this.correctedErrors += 1;
      }
      let wrongAdded = false;
      for (let i = p; i < newTyped.length; i += 1) {
        if (this.auto && this.auto.has(i) && newTyped[i] === t[i]) continue;
        this.totalKeys += 1;
        if (newTyped[i] === t[i]) {
          this.correctKeys += 1;
        } else {
          wrongAdded = true;
          const k = t[i];
          if (k !== undefined) this.keyMisses[k] = (this.keyMisses[k] || 0) + 1;
        }
      }
      this.typed = newTyped;
      return { from: p, wrongAdded };
    }

    correctChars() {
      let c = 0;
      const { typed, target } = this;
      for (let i = 0; i < typed.length; i += 1) if (typed[i] === target[i]) c += 1;
      return c;
    }

    /** Characters the app filled in (correct indentation), left out of speed and error counts. */
    autoChars() {
      if (!this.auto) return 0;
      let c = 0;
      for (const i of this.auto) if (i < this.typed.length && this.typed[i] === this.target[i]) c += 1;
      return c;
    }
  }

  /** Words that were typed wrong, grouped as "expected -> typed" with a count. */
  function wordMistakes(target, typed) {
    const re = /\S+/g;
    const map = new Map();
    let m;
    while ((m = re.exec(target))) {
      const start = m.index;
      const end = start + m[0].length;
      if (start >= typed.length) break;
      const got = typed.slice(start, Math.min(end, typed.length));
      const expected = m[0];
      if (end > typed.length) {
        if (expected.startsWith(got)) continue; // unfinished last word, no error so far
      } else if (got === expected) {
        continue;
      }
      const key = expected + '\u0000' + got;
      const entry = map.get(key) || { expected, typed: got, count: 0, partial: end > typed.length };
      entry.count += 1;
      map.set(key, entry);
    }
    return [...map.values()].sort((a, b) => b.count - a.count);
  }

  function weakKeys(keyMisses, limit = 8) {
    return Object.entries(keyMisses)
      .map(([key, count]) => ({ key, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }

  const round1 = (x) => Math.round(x * 10) / 10;

  function computeResults(tracker, elapsedMs) {
    const minutes = Math.max(elapsedMs, 1000) / 60000;
    const auto = tracker.autoChars ? tracker.autoChars() : 0;
    const typedLen = tracker.typed.length - auto;
    const correct = tracker.correctChars() - auto;
    const accuracy = tracker.totalKeys ? (tracker.correctKeys / tracker.totalKeys) * 100 : 0;
    return {
      wpm: round1(correct / 5 / minutes),
      grossWpm: round1(typedLen / 5 / minutes),
      cpm: Math.round(correct / minutes),
      errors: typedLen - correct,
      correctedErrors: tracker.correctedErrors,
      accuracy: round1(accuracy),
      errorPercent: round1(tracker.totalKeys ? 100 - accuracy : 0),
      completion: round1((tracker.typed.length / tracker.target.length) * 100),
      totalKeys: tracker.totalKeys,
      correctKeys: tracker.correctKeys,
      correctChars: correct,
      typedChars: typedLen,
      timeTakenMs: Math.round(elapsedMs),
      mistakes: wordMistakes(tracker.target, tracker.typed),
      weakKeys: weakKeys(tracker.keyMisses),
    };
  }

  /** Build practice text of about `length` characters from built-in sentences. */
  function buildOfflineParagraph(sentences, length, rand = Math.random) {
    if (!sentences.length) return '';
    const start = Math.floor(rand() * sentences.length);
    const out = [];
    let len = 0;
    for (let i = 0; i < 10000; i += 1) {
      const s = sentences[(start + i) % sentences.length];
      const add = (out.length ? 1 : 0) + s.length;
      if (out.length && len + add > length) break;
      out.push(s);
      len += add;
    }
    if (!isMultiParagraph(length)) return out.join(' ');
    // Group sentences into paragraphs of about PARAGRAPH_SIZE characters.
    const size = length / paragraphCount(length);
    const paras = [];
    let cur = [];
    let curLen = 0;
    for (const s of out) {
      if (cur.length && curLen + s.length > size) {
        paras.push(cur.join(' '));
        cur = [];
        curLen = 0;
      }
      cur.push(s);
      curLen += s.length + 1;
    }
    if (cur.length) paras.push(cur.join(' '));
    return paras.join('\n');
  }

  /** Clean code for typing: keep line breaks and indentation, tabs become 4 spaces. */
  function cleanCode(raw) {
    const notes = [];
    let s = String(raw || '').replace(/\r\n?/g, '\n');
    if (s.includes('\t')) notes.push('Tabs changed to 4 spaces');
    s = s.replace(/\t/g, '    ');
    for (const [re, rep] of REPLACEMENTS) s = s.replace(re, rep);
    let removed = 0;
    s = s.replace(/[^\x20-\x7E\n]/g, () => {
      removed += 1;
      return '';
    });
    if (removed) notes.push(`Removed ${removed} character${removed === 1 ? '' : 's'} that can't be typed`);
    s = s
      .split('\n')
      .map((l) => l.replace(/ +$/, ''))
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .replace(/^\n+|\n+$/g, '');
    // Remove indentation shared by every line.
    const indents = s.split('\n').filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length);
    const common = indents.length ? Math.min(...indents) : 0;
    if (common) s = s.split('\n').map((l) => l.slice(common)).join('\n');
    return { text: s, notes };
  }

  /** Positions of the spaces that indent each line after the first (filled in automatically). */
  function indentPositions(text) {
    const set = new Set();
    for (let i = 1; i < text.length; i += 1) {
      if (text[i - 1] !== '\n') continue;
      let j = i;
      while (text[j] === ' ') set.add(j++);
    }
    return set;
  }

  const NUMBER_MAKERS = [
    (r) => String(1 + Math.floor(r() * 9)),
    (r) => String(10 + Math.floor(r() * 90)),
    (r) => String(100 + Math.floor(r() * 900)),
    (r) => String(1950 + Math.floor(r() * 75)),
    (r) => String(1000 + Math.floor(r() * 9000)),
  ];

  /**
   * Random-text extras: `numbers` puts a number after some words,
   * `noPunct` keeps only lowercase letters (and digits), spaces and paragraph breaks.
   */
  function applyExtras(text, { numbers = false, noPunct = false } = {}, rand = Math.random) {
    let s = text;
    if (noPunct) {
      s = s
        .toLowerCase()
        .replace(/'/g, '')
        .replace(/[^a-z0-9 \n]/g, ' ')
        .replace(/ {2,}/g, ' ')
        .replace(/ *\n */g, '\n')
        .trim();
    }
    if (numbers) {
      s = s
        .split('\n')
        .map((para) =>
          para
            .split(' ')
            .map((w, i, all) => (i < all.length - 1 && !/\d/.test(w) && rand() < 0.1 ? `${w} ${NUMBER_MAKERS[Math.floor(rand() * NUMBER_MAKERS.length)](rand)}` : w))
            .join(' ')
        )
        .join('\n');
    }
    return s;
  }

  function formatDuration(ms) {
    const total = Math.max(0, Math.round(ms / 1000));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  const Core = {
    DIFFICULTY_LABEL,
    MULTI_PARAGRAPH_FROM,
    MAX_LENGTH,
    isMultiParagraph,
    paragraphCount,
    buildPrompt,
    buildHindiPrompt,
    cleanParagraph,
    TypingTracker,
    wordMistakes,
    weakKeys,
    computeResults,
    buildOfflineParagraph,
    cleanCode,
    indentPositions,
    applyExtras,
    formatDuration,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Core;
  else root.Core = Core;
})(typeof window !== 'undefined' ? window : globalThis);
