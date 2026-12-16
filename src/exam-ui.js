'use strict';
/*
 * Exam tab: choose a preset (SSC, CPCT, RRB…), adjust its rules, and start a test on the
 * plain exam screen. Also draws the exam block on the result page.
 * Uses globals from app.js: state, $, el, icon, toast, startTest, saveSettingsSoon, selectSeg…
 */

let examOwnText = '';

function examFromPreset(id, keepSource) {
  const p = window.Exam.byId(id) || window.Exam.PRESETS[0];
  return {
    presetId: p.id,
    lang: p.lang,
    minutes: p.minutes,
    targetType: p.target.type,
    target: p.target.value,
    maxErrorPct: p.maxErrorPct,
    backspace: p.backspace,
    source: keepSource || 'builtin',
  };
}

function examSettings() {
  const s = state.settings;
  if (!s.exam || !window.Exam.byId(s.exam.presetId)) s.exam = examFromPreset('ssc-chsl-en');
  return s.exam;
}

const examRules = (ex) => ({
  minutes: ex.minutes,
  target: { type: ex.targetType, value: ex.target },
  maxErrorPct: ex.maxErrorPct,
});

function examName(ex) {
  const p = window.Exam.byId(ex.presetId);
  if (!p || p.id === 'custom') return 'Custom exam';
  if (p.id === 'ssc-cgl-dest') return 'SSC CGL DEST';
  return `${p.name} ${ex.lang === 'hi' ? 'Hindi' : 'English'}`;
}

/** True when the rules no longer match the chosen preset. */
function examEdited(ex) {
  const d = examFromPreset(ex.presetId);
  return ['lang', 'minutes', 'targetType', 'target', 'maxErrorPct', 'backspace'].some((k) => d[k] !== ex[k]);
}

function ruleSummary(r) {
  const goal = r.target.type === 'kd' ? `${Number(r.target.value).toLocaleString()} key depressions` : `${r.target.value} WPM net`;
  const errs = r.maxErrorPct == null ? 'no error limit' : `at most ${r.maxErrorPct}% errors`;
  return `${r.minutes} min · ${goal} · ${errs}`;
}

function renderExam() {
  const ex = examSettings();
  const grid = $('exam-presets');
  grid.textContent = '';
  for (const p of window.Exam.PRESETS) {
    const active = p.id === ex.presetId;
    grid.append(
      el('button', { type: 'button', class: `exam-card${active ? ' active' : ''}`, role: 'radio', 'aria-checked': String(active), 'data-id': p.id },
        el('span', { class: 'exam-card-top' },
          el('strong', { text: p.name }),
          p.id === 'custom' ? null : el('span', { class: `badge${p.lang === 'hi' ? ' hindi' : ''}`, lang: p.lang === 'hi' ? 'hi' : 'en', text: p.lang === 'hi' ? 'हिंदी' : 'English' })),
        el('span', { class: 'small', text: p.sub }),
        el('span', { class: 'mono-note', text: ruleSummary({ minutes: p.minutes, target: p.target, maxErrorPct: p.maxErrorPct }) }))
    );
  }
  selectSeg('exam-lang', ex.lang);
  selectSeg('exam-source', ex.source);
  $('exam-minutes').value = ex.minutes;
  $('exam-errors').value = ex.maxErrorPct == null ? '' : ex.maxErrorPct;
  $('exam-target-type').value = ex.targetType;
  $('exam-target').value = ex.target;
  $('exam-target-label').textContent = ex.targetType === 'kd' ? 'Key depressions' : 'Net speed (WPM)';
  $('exam-backspace').checked = !!ex.backspace;
  $('exam-name-badge').textContent = examEdited(ex) ? `${examName(ex)} · edited` : examName(ex);
  const preset = window.Exam.byId(ex.presetId);
  $('exam-note').textContent = `${preset.note} Rules differ between notices and categories, so check yours and change the numbers if needed.`;
  $('exam-summary').textContent = ruleSummary(examRules(ex));
  $('exam-own').classList.toggle('hidden', ex.source !== 'own');
  if ($('exam-own').value !== examOwnText) $('exam-own').value = examOwnText;
  updateExamSourceHint();
  renderExamAttempts();
}

function examOwnClean(ex) {
  if (!examOwnText.trim()) return '';
  return ex.lang === 'hi'
    ? K().cleanHindi(examOwnText, { keepParagraphs: true }).text
    : C.cleanParagraph(examOwnText, { keepParagraphs: true }).text;
}

function updateExamSourceHint() {
  const ex = examSettings();
  const need = window.Exam.passageLength(examRules(ex));
  let hint;
  if (ex.source === 'builtin') {
    hint = `A passage of about ${need.toLocaleString()} characters is made from the ${ex.lang === 'hi' ? 'Hindi' : 'English'} Library passages, with paragraphs.`;
  } else {
    const text = examOwnClean(ex);
    if (!text) hint = ex.lang === 'hi' ? 'Paste normal Hindi or Kruti Dev text; it is turned into Kruti Dev keys.' : 'Paste the passage. Line breaks between paragraphs are kept.';
    else if (text.length < 100) hint = 'The passage needs at least 100 characters.';
    else hint = `${text.length.toLocaleString()} characters.${text.length < need ? ` A fast typist could finish it early: about ${need.toLocaleString()} are needed for these rules.` : ''}`;
  }
  $('exam-source-hint').textContent = hint;
}

/** Built-in exam passage: Library passages in random order, one per paragraph. */
function examPassage(ex) {
  const need = window.Exam.passageLength(examRules(ex));
  const pool = ex.lang === 'hi' ? getHindiPassages().map((p) => p.text) : window.LIBRARY.filter((p) => p.difficulty !== 'easy').map((p) => p.text);
  const shuffled = () => [...pool].sort(() => Math.random() - 0.5);
  const paras = [];
  let len = 0;
  let deck = shuffled();
  while (len < need && pool.length) {
    if (!deck.length) deck = shuffled();
    const next = deck.shift();
    if (paras[paras.length - 1] === next) continue;
    paras.push(next);
    len += next.length + 1;
  }
  return paras.join('\n');
}

function renderExamAttempts() {
  const attempts = state.history.tests.filter((t) => t.exam && t.exam.score).sort((a, b) => b.date.localeCompare(a.date));
  $('exam-attempts-count').textContent = attempts.length ? `${attempts.length} attempt${attempts.length === 1 ? '' : 's'}` : '';
  const box = $('exam-attempts');
  box.textContent = '';
  if (!attempts.length) {
    box.append(el('p', { class: 'muted', text: 'No exam attempts yet. Choose an exam above and press Start exam.' }));
    return;
  }
  const rows = attempts.slice(0, 12).map((t) => {
    const sc = t.exam.score;
    return el('tr', {},
      el('td', { class: 'nowrap', text: fmtDate(t.date) }),
      el('td', { text: t.exam.name }),
      el('td', { class: 'num strong', text: String(sc.netWpm) }),
      el('td', { class: 'num', text: sc.keyDepressions.toLocaleString() }),
      el('td', { class: 'num', text: `${sc.fullMistakes} / ${sc.halfMistakes}` }),
      el('td', { class: 'num', text: `${sc.errorPct}%` }),
      el('td', {}, el('span', { class: `badge ${sc.passed ? 'sage' : 'danger'}`, text: sc.passed ? 'Passed' : 'Not passed' })),
      el('td', { class: 'num' }, el('button', { class: 'link-btn', text: 'View', onclick: () => showResult(t, false) })));
  });
  box.append(el('div', { class: 'table-wrap' },
    el('table', { class: 'log-table' },
      el('thead', {}, el('tr', {}, ...['Date', 'Exam', 'Net WPM', 'Key depressions', 'Full / half', 'Errors', 'Result', ''].map((h, i) => el('th', { class: i >= 2 && i !== 6 ? 'num' : '', text: h })))),
      el('tbody', {}, ...rows))));
}

function startExam() {
  const ex = examSettings();
  let text;
  if (ex.source === 'own') {
    text = examOwnClean(ex);
    if (text.length < 100) {
      $('exam-own').focus();
      return toast('Paste a passage of at least 100 characters, or use the built-in passage');
    }
  } else {
    text = examPassage(ex);
  }
  startTest({
    text,
    mode: 'test',
    allowBackspace: !!ex.backspace,
    timeLimitMin: ex.minutes,
    difficulty: 'normal',
    topic: examName(ex),
    kruti: ex.lang === 'hi',
    exam: { presetId: ex.presetId, name: examName(ex), rules: examRules(ex) },
    paragraphId: null,
  });
}

function bindExamScreen() {
  examSettings();
  const ex = () => state.settings.exam;
  const changed = () => { saveSettingsSoon(); renderExam(); };
  $('exam-presets').addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]');
    if (!b) return;
    state.settings.exam = examFromPreset(b.dataset.id, ex().source);
    changed();
  });
  $('exam-lang').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b) { ex().lang = b.dataset.value; changed(); }
  });
  $('exam-source').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    ex().source = b.dataset.value;
    changed();
    if (ex().source === 'own') $('exam-own').focus();
  });
  const num = (id, key, min, max, allowEmpty) =>
    $(id).addEventListener('change', (e) => {
      const raw = e.target.value.trim();
      if (allowEmpty && raw === '') ex()[key] = null;
      else {
        const v = Number(raw);
        if (Number.isFinite(v)) ex()[key] = Math.min(max, Math.max(min, Math.round(v * 10) / 10));
      }
      changed();
    });
  num('exam-minutes', 'minutes', 1, 60);
  num('exam-errors', 'maxErrorPct', 0, 100, true);
  num('exam-target', 'target', 1, 20000);
  $('exam-target-type').addEventListener('change', (e) => {
    ex().targetType = e.target.value;
    ex().target = e.target.value === 'kd' ? Math.round(ex().minutes * 8000 / 60) : 30;
    changed();
  });
  $('exam-backspace').addEventListener('change', (e) => { ex().backspace = e.target.checked; changed(); });
  $('exam-own').addEventListener('input', (e) => { examOwnText = e.target.value; updateExamSourceHint(); });
  $('btn-exam-start').addEventListener('click', startExam);
}

/* ---------------- result page ---------------- */

function renderExamResult(rec) {
  const box = $('r-exam');
  box.textContent = '';
  const sc = rec.exam && rec.exam.score;
  box.classList.toggle('hidden', !sc);
  if (!sc) return;
  const hi = isHindi(rec);
  const show = (w) => (hi ? hindiOf(w) : w);
  const rules = rec.exam.rules;
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const mist = `${plural(sc.fullMistakes, 'full mistake')} and ${plural(sc.halfMistakes, 'half mistake')}`;
  const speed = rules.target.type === 'kd' ? `${sc.keyDepressions.toLocaleString()} key depressions` : `${sc.netWpm} WPM net`;
  box.append(
    el('div', { class: `exam-verdict ${sc.passed ? 'pass' : 'fail'}` },
      icon(sc.passed ? 'verified' : 'close'),
      el('div', {},
        el('h2', { text: sc.passed ? `Passed: ${rec.exam.name}` : `Not passed yet: ${rec.exam.name}` }),
        el('p', { text: `${sc.passed ? 'Passed' : 'Finished'} at ${speed}, ${mist} (${sc.errorPct}% errors).` }))),
    el('div', { class: 'kpi-grid six' },
      ...[
        ['Net speed', `${sc.netWpm}`, 'WPM after mistakes'],
        ['Gross speed', `${sc.grossWpm}`, 'WPM, all key depressions'],
        ['Key depressions', sc.keyDepressions.toLocaleString(), `${sc.kdph.toLocaleString()} per hour`],
        ['Full mistakes', String(sc.fullMistakes), 'wrong, missing or extra words'],
        ['Half mistakes', String(sc.halfMistakes), 'capitals, punctuation, spacing'],
        ['Error %', `${sc.errorPct}%`, rules.maxErrorPct == null ? 'no limit' : `allowed ${rules.maxErrorPct}%`],
      ].map(([label, value, sub]) => el('article', { class: 'kpi' }, el('span', { class: 'eyebrow', text: label }), el('span', { class: 'kpi-value', text: value }), el('span', { class: 'kpi-sub', text: sub })))),
    el('table', { class: 'mini-table exam-checks' },
      el('thead', {}, el('tr', {}, el('th', { text: 'Rule' }), el('th', { text: 'Needed' }), el('th', { text: 'You' }), el('th', { text: 'Result' }))),
      el('tbody', {}, ...sc.checks.map((c) => el('tr', {},
        el('td', { text: c.label }), el('td', { text: c.need }), el('td', { class: 'strong', text: c.got }),
        el('td', {}, el('span', { class: `badge ${c.ok ? 'sage' : 'danger'}`, text: c.ok ? 'Met' : 'Not met' })))))),
  );
  if (sc.mistakes.length) {
    const details = el('details', { class: 'exam-mistakes' },
      el('summary', { text: `Mistakes, word by word (${sc.mistakes.length})` }),
      el('div', { class: 'mistake-scroll' },
        el('table', { class: 'mini-table' },
          el('thead', {}, el('tr', {}, el('th', { text: 'Type' }), el('th', { text: 'What' }), el('th', { text: 'Passage' }), el('th', { text: 'You typed' }))),
          el('tbody', {}, ...sc.mistakes.map((m) => el('tr', hi ? { class: 'hindi', lang: 'hi' } : {},
            el('td', {}, el('span', { class: `badge ${m.kind === 'full' ? 'danger' : 'tag-normal'}`, text: m.kind === 'full' ? 'Full' : 'Half' })),
            el('td', { class: 'small', text: m.reason }),
            el('td', { text: m.expected ? show(m.expected) : '—' }),
            el('td', { class: 'typed', text: m.typed ? show(m.typed) : '—' })))))));
    if (sc.mistakes.length <= 15) details.open = true;
    box.append(details);
  }
  box.append(el('p', { class: 'small muted', text: `Scored over ${sc.minutes} minute${sc.minutes === 1 ? '' : 's'}. You reached word ${sc.wordsReached} of ${sc.passageWords}; the rest of the passage is not counted. Full mistakes count 1, half mistakes count ½.` }));
}
