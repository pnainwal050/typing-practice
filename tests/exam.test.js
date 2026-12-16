const assert = require('assert');
const Exam = require('../src/exam.js');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ok  ${name}`);
  } catch (e) {
    console.error(`  FAIL ${name}\n       ${e.message}`);
    process.exitCode = 1;
  }
}
const kinds = (r) => r.mistakes.map((m) => `${m.kind}:${m.reason}`);

const P = 'The quick brown fox jumps over the lazy dog. It was a sunny day in the park.';

test('perfect typing has no mistakes', () => {
  const r = Exam.alignWords(P, P);
  assert.strictEqual(r.mistakes.length, 0);
  assert.strictEqual(r.wordsReached, 17);
});

test('a skipped word is one full mistake, not a chain of errors', () => {
  const r = Exam.alignWords(P, 'The quick fox jumps over the lazy dog. It was a sunny day in the park.');
  assert.deepStrictEqual(kinds(r), ['full:missing word']);
  assert.strictEqual(r.mistakes[0].expected, 'brown');
});

test('extra and wrong words are full mistakes', () => {
  const r = Exam.alignWords(P, 'The quick quick brown fox jumps over the lazy cat. It was a sunny day in the park.');
  assert.deepStrictEqual(kinds(r), ['full:extra word', 'full:wrong word']);
});

test('capital letter, punctuation and spacing are half mistakes', () => {
  const r = Exam.alignWords(P, 'the quick brown fox jumps overthe lazy dog It was a sun ny day in the park.');
  assert.deepStrictEqual(kinds(r), ['half:capital letter', 'half:spacing (space missing)', 'half:punctuation', 'half:spacing (extra space)']);
});

test('stopping early: the rest of the passage is not counted, an unfinished last word is forgiven', () => {
  const done = Exam.alignWords(P, 'The quick brown fox jum', { finished: false });
  assert.strictEqual(done.mistakes.length, 0);
  assert.strictEqual(done.wordsReached, 5);
  const submitted = Exam.alignWords(P, 'The quick brown fox jum', { finished: true });
  assert.deepStrictEqual(kinds(submitted), ['full:wrong word']);
});

test('Kruti Dev: case is a different letter, only । , ? ! are punctuation', () => {
  assert.strictEqual(Exam.compareWords('dey', 'Dey', true).cost, 1); // क vs क्
  assert.strictEqual(Exam.compareWords('gSA', 'gS', true).cost, 0.5); // है। vs है
  assert.strictEqual(Exam.compareWords('rqe', 'rqe', true).cost, 0);
});

test('score: speeds, KDPH, error % and pass/fail', () => {
  const typed = 'The quick fox jumps over the lazy dog. It was a sunny day in the park.'; // 1 full mistake
  const rules = { minutes: 1, target: { type: 'wpm', value: 10 }, maxErrorPct: 5 };
  const s = Exam.scoreExam(P, typed, 60000, rules);
  assert.strictEqual(s.keyDepressions, typed.length);
  assert.strictEqual(s.grossWpm, Math.round((typed.length / 5) * 10) / 10);
  assert.strictEqual(s.netWpm, Math.round((typed.length / 5 - 1) * 10) / 10);
  assert.strictEqual(s.kdph, typed.length * 60);
  assert.strictEqual(s.fullMistakes, 1);
  assert.strictEqual(s.errorPct, Math.round((1 / 17) * 1000) / 10);
  assert.strictEqual(s.passed, false); // 5.9% errors > 5%
  const lenient = Exam.scoreExam(P, typed, 60000, { ...rules, maxErrorPct: null });
  assert.strictEqual(lenient.passed, true);
  const dest = Exam.scoreExam(P, typed, 60000, { minutes: 1, target: { type: 'kd', value: 100 }, maxErrorPct: 5 });
  assert.strictEqual(dest.checks[0].label, 'Key depressions');
});

test('presets are complete and passages are long enough', () => {
  for (const p of Exam.PRESETS) {
    assert.ok(p.id && p.name && p.minutes > 0 && p.target && ['en', 'hi'].includes(p.lang), p.id);
    const need = p.target.type === 'kd' ? p.target.value : p.target.value * 5 * p.minutes;
    assert.ok(Exam.passageLength(p) >= need, p.id);
  }
});

test('long passages are fast enough to score', () => {
  const big = Array.from({ length: 400 }, (_, i) => `word${i % 37}`).join(' ');
  const t0 = Date.now();
  Exam.alignWords(big, big.replace('word5 ', ''));
  assert.ok(Date.now() - t0 < 1500);
});

console.log(`${passed} exam tests passed in total${process.exitCode ? ', some FAILED' : ''}`);
