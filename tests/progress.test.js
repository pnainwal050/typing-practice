const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const P = require('../src/progress.js');
const S = require('../src/stories.js');
const K = require('../src/kruti-course.js');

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
const at = (k, h = 12) => new Date(`${k}T${String(h).padStart(2, '0')}:00:00`);
const MIN = 60000;

test('daily time adds up per local day', () => {
  const p = P.empty();
  P.addTime(p, 5 * MIN, at('2026-12-10', 9));
  P.addTime(p, 7 * MIN, at('2026-12-10', 21));
  assert.strictEqual(P.msOn(p, '2026-12-10'), 12 * MIN);
  assert.strictEqual(p.days['2026-12-10'].runs, 2);
});

test('streak counts goal days in a row; today is still open', () => {
  const p = P.empty();
  for (const k of ['2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15']) P.addTime(p, 16 * MIN, at(k));
  P.addTime(p, 3 * MIN, at('2026-12-11')); // below the goal
  assert.strictEqual(P.streak(p, 15, at('2026-12-16')), 4); // today not done yet: streak lives on
  P.addTime(p, 15 * MIN, at('2026-12-16'));
  assert.strictEqual(P.streak(p, 15, at('2026-12-16')), 5);
  assert.strictEqual(P.streak(p, 15, at('2026-12-18')), 0); // missed a whole day
  assert.strictEqual(P.bestStreak(p, 15), 5);
  assert.strictEqual(P.streak(p, 30, at('2026-12-16')), 0); // higher goal, no streak
});

test('old History tests are counted once when there is no progress file yet', () => {
  const tests = [{ date: at('2026-12-01').toISOString(), results: { timeTakenMs: 4 * MIN } }];
  const p = P.load(null, tests);
  assert.strictEqual(P.msOn(p, '2026-12-01'), 4 * MIN);
  const again = P.load(JSON.parse(JSON.stringify(p)), tests);
  assert.strictEqual(P.msOn(again, '2026-12-01'), 4 * MIN);
});

test('badges are awarded once and levels grow with practice', () => {
  const p = P.empty();
  const ctx = { tests: 1, best: 31, sharp: false, totalMs: 0, streakBest: 0, goalDays: 0, course: { en: [0, 30], kruti: [0, 35] }, examsPassed: 0, storiesDone: 0, hindiTests: 0 };
  const first = P.awardBadges(p, ctx).map((b) => b.id);
  assert.deepStrictEqual(first, ['first-test', 'wpm-20', 'wpm-30']);
  assert.deepStrictEqual(P.awardBadges(p, ctx), []);
  const l1 = P.level(P.empty(), 0);
  assert.strictEqual(l1.level, 1);
  const busy = P.empty();
  P.addTime(busy, 400 * MIN, at('2026-12-01'));
  const l = P.level(busy, 10);
  assert.strictEqual(l.xp, 420);
  assert.strictEqual(l.level, 3); // 300..600
  assert.ok(l.pct >= 0 && l.pct <= 100);
});

test('weekly report compares weeks and finds improved keys', () => {
  const p = P.empty();
  const text = 'asdf jkl; '.repeat(20);
  const wrongA = text.replace(/a/g, 'q');
  const tests = [
    { date: at('2026-12-02').toISOString(), typed: wrongA, results: { wpm: 20, accuracy: 90 } },
    { date: at('2026-12-15').toISOString(), typed: text, results: { wpm: 30, accuracy: 100 } },
    { date: at('2026-12-16').toISOString(), typed: text, results: { wpm: 32, accuracy: 98 } },
  ];
  P.addTime(p, 10 * MIN, at('2026-12-16'));
  P.addTime(p, 6 * MIN, at('2026-12-08'));
  const w = P.weekly(p, tests, () => text, at('2026-12-16'));
  assert.strictEqual(w.days.length, 7);
  assert.strictEqual(w.days[6].key, '2026-12-16');
  assert.strictEqual(w.thisWeek.tests, 2);
  assert.strictEqual(w.thisWeek.wpm, 31);
  assert.strictEqual(w.thisWeek.ms, 10 * MIN);
  assert.strictEqual(w.lastWeek.ms, 6 * MIN);
  assert.strictEqual(w.improved[0].key, 'a');
  assert.strictEqual(w.improved[0].before, 100);
  assert.strictEqual(w.improved[0].after, 0);
});

test('stories split into parts at sentence or paragraph ends, nothing lost', () => {
  for (const s of S.STORIES) {
    const parts = S.splitParts(s.text, s.lang === 'hi' ? 500 : 700);
    assert.ok(parts.length >= 3, s.id);
    const norm = (x) => x.replace(/\s+/g, ' ').trim();
    assert.strictEqual(norm(parts.join(' ')), norm(s.text), s.id);
    for (const part of parts) assert.ok(/[.!?।]$/.test(part), `${s.id}: part ends mid-sentence`);
  }
  const long = 'One two three. '.repeat(200);
  assert.ok(S.splitParts(long, 300).every((x) => x.length <= 400));
});

test('Hindi quotes and stories convert to Kruti Dev and back', () => {
  const hindi = [...S.QUOTES.filter((q) => q.lang === 'hi').map((q) => q.text), ...S.STORIES.filter((s) => s.lang === 'hi').map((s) => s.text)];
  for (const u of hindi) {
    const r = K.fromUnicode(u);
    assert.strictEqual(r.dropped, 0, u.slice(0, 30));
    assert.strictEqual(K.toUnicode(r.text), u.normalize('NFC'), u.slice(0, 30));
  }
});

test('English quotes and stories use only keyboard characters', () => {
  const english = [...S.QUOTES.filter((q) => q.lang === 'en').map((q) => q.text), ...S.STORIES.filter((s) => s.lang === 'en').map((s) => s.text)];
  for (const t of english) assert.ok(/^[\x20-\x7E\n]+$/.test(t), t.slice(0, 40));
});

console.log(`${passed} progress tests passed in total${process.exitCode ? ', some FAILED' : ''}`);
