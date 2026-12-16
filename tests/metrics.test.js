const assert = require('assert');
const C = require('../src/core.js');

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

// Simulate typing: feed the text one keystroke at a time ('\b' = Backspace).
function type(tracker, keys) {
  let v = tracker.typed;
  for (const k of keys) {
    v = k === '\b' ? v.slice(0, -1) : v + k;
    tracker.update(v);
  }
}

test('perfect typing gives 100% accuracy and no mistakes', () => {
  const tr = new C.TypingTracker('the cat sat');
  type(tr, 'the cat sat');
  const r = C.computeResults(tr, 60000);
  assert.strictEqual(r.accuracy, 100);
  assert.strictEqual(r.errors, 0);
  assert.strictEqual(r.errorPercent, 0);
  assert.strictEqual(r.completion, 100);
  assert.strictEqual(r.wpm, 2.2); // 11 chars / 5 / 1 min
  assert.deepStrictEqual(r.mistakes, []);
});

test('uncorrected mistake shows in errors, word list and weak keys', () => {
  const tr = new C.TypingTracker('the cat sat');
  type(tr, 'the cxt sat');
  const r = C.computeResults(tr, 60000);
  assert.strictEqual(r.errors, 1);
  assert.strictEqual(r.correctedErrors, 0);
  assert.deepStrictEqual(r.mistakes.map((m) => [m.expected, m.typed]), [['cat', 'cxt']]);
  assert.deepStrictEqual(r.weakKeys, [{ key: 'a', count: 1 }]);
  assert.strictEqual(r.accuracy, Math.round((10 / 11) * 1000) / 10);
});

test('mistake fixed with backspace still lowers accuracy but not errors', () => {
  const tr = new C.TypingTracker('dog');
  type(tr, 'dx\bog');
  const r = C.computeResults(tr, 60000);
  assert.strictEqual(r.errors, 0);
  assert.strictEqual(r.correctedErrors, 1);
  assert.strictEqual(r.totalKeys, 4);
  assert.strictEqual(r.accuracy, 75);
  assert.strictEqual(r.errorPercent, 25);
  assert.deepStrictEqual(r.mistakes, []);
});

test('unfinished last word is only a mistake if already wrong', () => {
  assert.deepStrictEqual(C.wordMistakes('hello world', 'hello wo'), []);
  const m = C.wordMistakes('hello world', 'hello wx');
  assert.strictEqual(m.length, 1);
  assert.strictEqual(m[0].partial, true);
});

test('repeated mistakes are grouped with a count', () => {
  const m = C.wordMistakes('the dog and the cat', 'teh dog and teh cat');
  assert.strictEqual(m.length, 1);
  assert.strictEqual(m[0].count, 2);
});

test('clean-up removes AI chatter, smart quotes, dashes and emojis', () => {
  const raw = 'Sure! Here is your paragraph:\n\n“It’s a sunny day — let’s go… 😀 café”\n\nLet me know if you want another one!';
  const { text, notes } = C.cleanParagraph(raw);
  assert.strictEqual(text, "It's a sunny day - let's go... cafe");
  assert.ok(notes.length >= 3, notes.join(' | '));
});

test('clean-up handles a single-line intro', () => {
  const { text } = C.cleanParagraph("Here's a paragraph: The quick fox runs.");
  assert.strictEqual(text, 'The quick fox runs.');
});

test('clean-up leaves normal text alone', () => {
  const src = 'Plain text, with "quotes" and 42 numbers (yes)!';
  const { text, notes } = C.cleanParagraph(src);
  assert.strictEqual(text, src);
  assert.deepStrictEqual(notes, []);
});

test('prompt includes length, topic and difficulty', () => {
  const p = C.buildPrompt({ length: 800, difficulty: 'hard', topic: 'Space' });
  assert.ok(p.includes('between 760 and 800 characters'));
  assert.ok(p.includes('"Space"'));
  assert.ok(p.includes('Difficulty: Hard'));
});

test('offline paragraph stays within the requested length', () => {
  const sentences = ['One two three.', 'Four five six.', 'Seven eight nine.'];
  const p = C.buildOfflineParagraph(sentences, 40, () => 0);
  assert.ok(p.length <= 40 && p.length > 20, p);
});

test('long texts ask the AI for several paragraphs', () => {
  const p = C.buildPrompt({ length: 5000, difficulty: 'normal', topic: 'Random' });
  assert.ok(p.includes('Write 8 paragraphs'), p);
  assert.ok(p.includes('between 4750 and 5000 characters'));
  assert.ok(p.includes('separated by one blank line'));
  const short = C.buildPrompt({ length: 1000, difficulty: 'normal', topic: 'Random' });
  assert.ok(short.includes('Write one paragraph'));
});

test('clean-up keeps paragraphs for long texts and joins them for short ones', () => {
  const raw = 'Here are your paragraphs:\n\nFirst “para” here.\n\n\nSecond para here.  \n\nThird para.\n\nLet me know if you need more!';
  assert.strictEqual(C.cleanParagraph(raw, { keepParagraphs: true }).text, 'First "para" here.\nSecond para here.\nThird para.');
  assert.strictEqual(C.cleanParagraph(raw).text, 'First "para" here. Second para here. Third para.');
});

test('Enter between paragraphs is scored like any other key', () => {
  const tr = new C.TypingTracker('ab\ncd');
  type(tr, 'ab cd');
  const r = C.computeResults(tr, 60000);
  assert.strictEqual(r.errors, 1);
  assert.deepStrictEqual(r.weakKeys, [{ key: '\n', count: 1 }]);
  const ok = new C.TypingTracker('ab\ncd');
  type(ok, 'ab\ncd');
  assert.strictEqual(C.computeResults(ok, 60000).accuracy, 100);
});

test('built-in text over 1000 characters is split into paragraphs', () => {
  const sentences = Array.from({ length: 20 }, (_, i) => `This is built-in sentence number ${i} for practice.`);
  const p = C.buildOfflineParagraph(sentences, 2400, () => 0);
  const paras = p.split('\n');
  assert.ok(paras.length >= 3 && paras.length <= 5, String(paras.length));
  assert.ok(p.length <= 2400);
});

test('prompt adds rules for numbers and no punctuation', () => {
  const p = C.buildPrompt({ length: 500, difficulty: 'easy', topic: 'Random', numbers: true, noPunct: true });
  assert.ok(/at least one number in every sentence/.test(p));
  assert.ok(/lowercase letters, digits and spaces/.test(p));
  assert.ok(!/number in every/.test(C.buildPrompt({ length: 500, difficulty: 'easy', topic: 'Random' })));
});

test('extras remove punctuation and add numbers', () => {
  const plain = C.applyExtras("Don't stop. The Cat, the dog!\nNext line here.", { noPunct: true });
  assert.strictEqual(plain, 'dont stop the cat the dog\nnext line here');
  let i = 0;
  const seq = [0.0, 0.5, 0.99, 0.0, 0.2, 0.9, 0.9, 0.9];
  const withNums = C.applyExtras('one two three four', { numbers: true }, () => seq[i++ % seq.length]);
  assert.ok(/\d/.test(withNums), withNums);
  assert.ok(withNums.startsWith('one '));
});

test('code clean-up keeps indentation and removes shared indent and tabs', () => {
  const { text, notes } = C.cleanCode('    if (a) {\r\n    \tb();   \n    }\n\n\n');
  assert.strictEqual(text, 'if (a) {\n    b();\n}');
  assert.ok(notes.some((n) => /Tabs/.test(n)));
});

test('code indentation is filled in and not counted as keystrokes', () => {
  const text = 'a {\n  b\n}';
  const auto = C.indentPositions(text);
  assert.deepStrictEqual([...auto], [4, 5]);
  const tr = new C.TypingTracker(text, { auto });
  tr.update('a {\n');
  tr.update('a {\n  '); // the app adds the indentation
  tr.update('a {\n  b\n}');
  const r = C.computeResults(tr, 60000);
  assert.strictEqual(tr.totalKeys, 7);
  assert.strictEqual(r.accuracy, 100);
  assert.strictEqual(r.errors, 0);
  assert.strictEqual(r.correctChars, 7);
  assert.strictEqual(r.completion, 100);
});

console.log(`\n${passed} tests passed${process.exitCode ? ', some FAILED' : ''}`);
