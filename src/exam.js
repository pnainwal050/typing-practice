/*
 * Government-exam style typing tests: presets and scoring.
 *
 * Scoring works on words, the way exam evaluators do it:
 *   full mistake  - a wrong word, a missing (omitted) word or an extra (added) word
 *   half mistake  - the right word with a wrong capital letter, wrong punctuation,
 *                   or a spacing error (two words run together, or one word split in two)
 * The typed words are lined up with the passage first, so one skipped word costs one
 * mistake instead of making every word after it wrong.
 *
 *   key depressions   = characters in the typed text (spaces and Enter count)
 *   gross speed (WPM) = key depressions / 5 / minutes
 *   net speed (WPM)   = (key depressions / 5 - mistakes) / minutes, mistakes = full + half / 2
 *   error %           = mistakes / words of the passage you reached * 100
 *   KDPH              = key depressions per hour
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Exam = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Typical rules. They change between notices, so every number can be edited before starting.
  const PRESETS = [
    { id: 'ssc-chsl-en', name: 'SSC CHSL', sub: 'English typing test', lang: 'en', minutes: 10, target: { type: 'wpm', value: 35 }, maxErrorPct: 5, backspace: true,
      note: '35 WPM in English (about 10,500 key depressions per hour) in 10 minutes.' },
    { id: 'ssc-chsl-hi', name: 'SSC CHSL', sub: 'Hindi typing test', lang: 'hi', minutes: 10, target: { type: 'wpm', value: 30 }, maxErrorPct: 5, backspace: true,
      note: '30 WPM in Hindi (about 9,000 key depressions per hour) in 10 minutes.' },
    { id: 'ssc-cgl-dest', name: 'SSC CGL', sub: 'DEST (data entry skill test)', lang: 'en', minutes: 15, target: { type: 'kd', value: 2000 }, maxErrorPct: 5, backspace: true,
      note: '2,000 key depressions in 15 minutes (8,000 per hour).' },
    { id: 'cpct-en', name: 'CPCT', sub: 'English typing', lang: 'en', minutes: 15, target: { type: 'wpm', value: 30 }, maxErrorPct: null, backspace: true,
      note: 'Scored by net speed; 30 WPM in English is a common qualifying speed.' },
    { id: 'cpct-hi', name: 'CPCT', sub: 'Hindi typing', lang: 'hi', minutes: 15, target: { type: 'wpm', value: 20 }, maxErrorPct: null, backspace: true,
      note: 'Scored by net speed; 20 WPM in Hindi is a common qualifying speed.' },
    { id: 'rrb-en', name: 'RRB NTPC', sub: 'English typing skill test', lang: 'en', minutes: 10, target: { type: 'wpm', value: 30 }, maxErrorPct: 5, backspace: true,
      note: '30 WPM in English in 10 minutes.' },
    { id: 'rrb-hi', name: 'RRB NTPC', sub: 'Hindi typing skill test', lang: 'hi', minutes: 10, target: { type: 'wpm', value: 25 }, maxErrorPct: 5, backspace: true,
      note: '25 WPM in Hindi in 10 minutes.' },
    { id: 'custom', name: 'Custom exam', sub: 'Your own rules', lang: 'en', minutes: 10, target: { type: 'wpm', value: 30 }, maxErrorPct: 5, backspace: true,
      note: 'Set the time, the speed and the errors allowed yourself.' },
  ];
  const byId = (id) => PRESETS.find((p) => p.id === id) || null;

  /** Characters of passage needed so a fast typist never runs out of text. */
  function passageLength(rules) {
    const keys = rules.target.type === 'kd' ? rules.target.value : rules.target.value * 5 * rules.minutes;
    return Math.min(12000, Math.max(800, Math.round(keys * 1.5)));
  }

  /* ---------------- word comparison ---------------- */

  // Kruti Dev: only these keys are punctuation (। , ? !); other symbols are Hindi letters.
  const KRUTI_PUNCT = /[A\]\\!]/g;
  const LATIN_PUNCT = /[^\p{L}\p{N}]/gu;

  /** 0 = same, 0.5 = half mistake (with reason), 1 = full mistake. */
  function compareWords(want, got, kruti) {
    if (want === got) return { cost: 0 };
    const strip = (w) => w.replace(kruti ? KRUTI_PUNCT : LATIN_PUNCT, '');
    if (!kruti && want.toLowerCase() === got.toLowerCase()) return { cost: 0.5, reason: 'capital letter' };
    const a = strip(want);
    if (a && a === strip(got)) return { cost: 0.5, reason: 'punctuation' };
    if (!kruti && a && a.toLowerCase() === strip(got).toLowerCase()) return { cost: 0.5, reason: 'capital letter and punctuation' };
    return { cost: 1, reason: 'wrong word' };
  }

  const words = (s) => String(s).split(/\s+/).filter(Boolean);

  /**
   * Line up the typed words with the passage and list every mistake.
   * `finished` = false means time ran out, so an unfinished last word is not a mistake.
   */
  function alignWords(expectedText, typedText, { kruti = false, finished = true } = {}) {
    const E = words(expectedText);
    const T = words(typedText);
    const m = T.length;
    const n = Math.min(E.length, m + 80); // the typist can't be far ahead of what they typed
    const W = m + 1;
    const cost = new Float64Array((n + 1) * W);
    const move = new Uint8Array((n + 1) * W); // 1 pair, 2 omit, 3 add, 4 run-together, 5 split
    const at = (i, j) => i * W + j;
    for (let i = 1; i <= n; i += 1) { cost[at(i, 0)] = i; move[at(i, 0)] = 2; }
    for (let j = 1; j <= m; j += 1) { cost[at(0, j)] = j; move[at(0, j)] = 3; }
    for (let i = 1; i <= n; i += 1) {
      for (let j = 1; j <= m; j += 1) {
        let best = cost[at(i - 1, j - 1)] + compareWords(E[i - 1], T[j - 1], kruti).cost;
        let mv = 1;
        const omit = cost[at(i - 1, j)] + 1;
        if (omit < best) { best = omit; mv = 2; }
        const add = cost[at(i, j - 1)] + 1;
        if (add < best) { best = add; mv = 3; }
        if (i >= 2 && T[j - 1] === E[i - 2] + E[i - 1] && cost[at(i - 2, j - 1)] + 0.5 < best) { best = cost[at(i - 2, j - 1)] + 0.5; mv = 4; }
        if (j >= 2 && E[i - 1] === T[j - 2] + T[j - 1] && cost[at(i - 1, j - 2)] + 0.5 < best) { best = cost[at(i - 1, j - 2)] + 0.5; mv = 5; }
        cost[at(i, j)] = best;
        move[at(i, j)] = mv;
      }
    }
    // The typist stops somewhere in the passage: pick the end that fits best.
    let end = 0;
    for (let i = 0; i <= n; i += 1) if (cost[at(i, m)] <= cost[at(end, m)]) end = i;

    const items = [];
    let i = end;
    let j = m;
    while (i > 0 || j > 0) {
      const mv = move[at(i, j)];
      if (mv === 1) {
        const c = compareWords(E[i - 1], T[j - 1], kruti);
        if (c.cost) items.push({ kind: c.cost === 1 ? 'full' : 'half', reason: c.reason, expected: E[i - 1], typed: T[j - 1], index: i - 1, typedIndex: j - 1 });
        i -= 1; j -= 1;
      } else if (mv === 2) {
        items.push({ kind: 'full', reason: 'missing word', expected: E[i - 1], typed: '', index: i - 1 });
        i -= 1;
      } else if (mv === 3) {
        items.push({ kind: 'full', reason: 'extra word', expected: '', typed: T[j - 1], index: i, typedIndex: j - 1 });
        j -= 1;
      } else if (mv === 4) {
        items.push({ kind: 'half', reason: 'spacing (space missing)', expected: `${E[i - 2]} ${E[i - 1]}`, typed: T[j - 1], index: i - 2 });
        i -= 2; j -= 1;
      } else {
        items.push({ kind: 'half', reason: 'spacing (extra space)', expected: E[i - 1], typed: `${T[j - 2]} ${T[j - 1]}`, index: i - 1 });
        i -= 1; j -= 2;
      }
    }
    items.reverse();

    // Time ran out in the middle of a word: that last word is not finished, not wrong.
    const last = items[items.length - 1];
    if (!finished && last && last.typedIndex === m - 1 && last.expected && last.typed && last.expected.startsWith(last.typed) && !/\s$/.test(typedText)) {
      items.pop();
    }
    return { mistakes: items, wordsReached: end, passageWords: E.length, typedWords: m };
  }

  /* ---------------- score ---------------- */

  const r1 = (x) => Math.round(x * 10) / 10;

  /**
   * Score an exam attempt.
   * rules: { minutes, target: { type: 'wpm' | 'kd', value }, maxErrorPct (null = no limit) }
   */
  function scoreExam(expectedText, typedText, elapsedMs, rules, { kruti = false, finished = true } = {}) {
    const minutes = Math.max(elapsedMs, 1000) / 60000;
    const keyDepressions = typedText.length;
    const { mistakes, wordsReached, passageWords, typedWords } = alignWords(expectedText, typedText, { kruti, finished });
    const full = mistakes.filter((x) => x.kind === 'full').length;
    const half = mistakes.filter((x) => x.kind === 'half').length;
    const weighted = full + half / 2;
    const grossWpm = keyDepressions / 5 / minutes;
    const netWpm = Math.max(0, (keyDepressions / 5 - weighted) / minutes);
    const errorPct = wordsReached ? (weighted / wordsReached) * 100 : 0;

    const checks = [];
    if (rules.target.type === 'kd') {
      checks.push({ label: 'Key depressions', need: `${rules.target.value.toLocaleString()} or more`, got: keyDepressions.toLocaleString(), ok: keyDepressions >= rules.target.value });
    } else {
      checks.push({ label: 'Net speed', need: `${rules.target.value} WPM or more`, got: `${r1(netWpm)} WPM`, ok: netWpm >= rules.target.value });
    }
    if (rules.maxErrorPct != null) {
      checks.push({ label: 'Errors', need: `${rules.maxErrorPct}% or less`, got: `${r1(errorPct)}%`, ok: errorPct <= rules.maxErrorPct });
    }
    return {
      minutes: r1(minutes),
      keyDepressions,
      kdph: Math.round((keyDepressions / minutes) * 60),
      grossWpm: r1(grossWpm),
      netWpm: r1(netWpm),
      fullMistakes: full,
      halfMistakes: half,
      errorPct: r1(errorPct),
      wordsReached,
      passageWords,
      typedWords,
      mistakes: mistakes.slice(0, 300),
      checks,
      passed: checks.every((c) => c.ok),
    };
  }

  return { PRESETS, byId, passageLength, compareWords, alignWords, scoreExam };
});
