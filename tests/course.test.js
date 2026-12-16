const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const Course = require('../src/course.js');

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

// Load the built-in sentences the app uses for sentence lessons.
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/paragraphs.js'), 'utf8'), ctx);
const sentences = ctx.window.OFFLINE_SENTENCES;

// Small seeded random generator so failures can be reproduced.
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('course has 30 lessons in 6 units, ending with a check', () => {
  assert.strictEqual(Course.LESSONS.length, 30);
  assert.strictEqual(Course.UNITS.length, 6);
  for (const l of Course.LESSONS) {
    const steps = Course.stepsFor(l);
    assert.strictEqual(steps[steps.length - 1].id, 'check', l.id);
  }
});

test('every exercise uses only keys taught so far', () => {
  for (const l of Course.LESSONS) {
    const allowed = Course.allowedChars(l);
    for (const s of Course.stepsFor(l)) {
      for (let seed = 1; seed <= 25; seed += 1) {
        const text = Course.buildStep(l, s.id, { rand: seeded(seed * 97 + l.index), weak: ['e', 'q', ';', 'k'], sentences });
        const bad = [...new Set([...text].filter((c) => !allowed.has(c)))];
        assert.deepStrictEqual(bad, [], `lesson ${l.id} step ${s.id}: ${JSON.stringify(text.slice(0, 60))}`);
        assert.ok(text.length >= 40, `lesson ${l.id} step ${s.id} too short`);
        assert.ok(!/ {2}|^ | $/.test(text), `extra spaces in ${l.id} ${s.id}`);
      }
    }
  }
});

test('new keys appear often in their own lesson', () => {
  const l = Course.byId('ei');
  const text = Course.buildStep(l, 'words', { rand: seeded(5) });
  const share = [...text].filter((c) => 'ei'.includes(c)).length / text.replace(/ /g, '').length;
  assert.ok(share > 0.18, `only ${share}`);
});

test('first lessons have no capitals; the shift lesson does', () => {
  const early = Course.buildStep(Course.byId('abc'), 'check', { rand: seeded(3) });
  assert.ok(!/[A-Z]/.test(early));
  const caps = Course.buildStep(Course.byId('shift'), 'words', { rand: seeded(3) });
  assert.ok(/[A-Z]/.test(caps));
});

test('stars: pass needs both accuracy and speed', () => {
  const l = Course.byId('fj'); // 6 WPM, 93%
  assert.strictEqual(Course.starsFor(l, { wpm: 20, accuracy: 90 }), 0);
  assert.strictEqual(Course.starsFor(l, { wpm: 5, accuracy: 100 }), 0);
  assert.strictEqual(Course.starsFor(l, { wpm: 6, accuracy: 93 }), 1);
  assert.strictEqual(Course.starsFor(l, { wpm: 8, accuracy: 97 }), 2);
  assert.strictEqual(Course.starsFor(l, { wpm: 10, accuracy: 99.5 }), 3);
});

test('placement unlocks more lessons for faster, accurate typists', () => {
  assert.strictEqual(Course.placementUnlock({ wpm: 60, accuracy: 85 }), -1);
  assert.strictEqual(Course.placementUnlock({ wpm: 8, accuracy: 98 }), -1);
  assert.strictEqual(Course.placementUnlock({ wpm: 15, accuracy: 95 }), 5);
  assert.strictEqual(Course.placementUnlock({ wpm: 25, accuracy: 95 }), 17);
  assert.strictEqual(Course.placementUnlock({ wpm: 45, accuracy: 95 }), 29);
});

test('weak-key drill focuses on the weak keys', () => {
  const reach = Course.byId('top');
  const text = Course.weakDrill(reach, ['q', 'p'], { rand: seeded(9) });
  const allowed = Course.allowedChars(reach);
  assert.ok([...text].every((c) => allowed.has(c)));
  const share = [...text].filter((c) => c === 'q' || c === 'p').length / text.replace(/ /g, '').length;
  assert.ok(share > 0.1, `only ${share}`);
});

console.log(`\n${passed} course tests passed${process.exitCode ? ', some FAILED' : ''}`);

/* ---------------- Kruti Dev course ---------------- */
const K = require('../src/kruti-course.js');

test('Kruti Dev: every word and sentence converts to the intended Hindi', () => {
  for (const w of [...K.WORDS, ...K.SENTENCES]) assert.strictEqual(K.toUnicode(w.k), w.u.normalize('NFC'), w.k);
});

test('Kruti Dev: converter handles ि before a letter and reph after it', () => {
  assert.strictEqual(K.toUnicode('fdl'), 'किस');
  assert.strictEqual(K.toUnicode("f'k{kk"), 'शिक्षा');
  assert.strictEqual(K.toUnicode('/keZ'), 'धर्म');
  assert.strictEqual(K.toUnicode('iwfrZ'), 'पूर्ति');
  assert.strictEqual(K.toUnicode('fiz;'), 'प्रिय');
});

test('Kruti Dev: every exercise uses only keys taught so far', () => {
  for (const l of K.LESSONS) {
    const allowed = K.allowedChars(l);
    for (const s of K.stepsFor(l)) {
      for (let seed = 1; seed <= 20; seed += 1) {
        const text = K.buildStep(l, s.id, { rand: seeded(seed * 31 + l.index), weak: ['f', 'q', 'D'] });
        const bad = [...new Set([...text].filter((c) => !allowed.has(c)))];
        assert.deepStrictEqual(bad, [], `lesson ${l.id} step ${s.id}`);
        assert.ok(text.length >= 40, `lesson ${l.id} step ${s.id} too short`);
      }
    }
  }
});

test('Kruti Dev: key labels', () => {
  assert.strictEqual(K.labelOf('f'), 'ि');
  assert.strictEqual(K.labelOf('D'), 'क्');
  assert.strictEqual(K.labelOf('A'), '।');
  assert.strictEqual(K.labelOf('>'), 'झ');
});

test('Hindi AI prompt asks for Devanagari with the chosen rules', () => {
  const C = require('../src/core.js');
  const p = C.buildHindiPrompt({ length: 1500, difficulty: 'hard', topic: 'Space', numbers: true, noPunct: true });
  assert.ok(/Hindi/.test(p) && /Devanagari/.test(p));
  assert.ok(/2 paragraphs/.test(p) || /paragraphs/.test(p));
  assert.ok(/digits 0-9/.test(p));
  assert.ok(/no other punctuation/.test(p));
  assert.ok(/"Space"/.test(p));
  const easy = C.buildHindiPrompt({ length: 300, difficulty: 'easy', topic: 'Random' });
  assert.ok(/one paragraph/.test(easy) && /Do not use numbers/.test(easy));
});

console.log(`${passed} course tests passed in total${process.exitCode ? ', some FAILED' : ''}`);

test('Kruti Dev: Unicode Hindi converts to the same keys as the hand-written words', () => {
  for (const w of [...K.WORDS, ...K.SENTENCES]) assert.strictEqual(K.fromUnicode(w.u).text, w.k, w.u);
});

test('Kruti Dev: Hindi library passages and tricky words convert there and back', () => {
  const c = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/hindi-library.js'), 'utf8'), c);
  const samples = c.window.HINDI_LIBRARY.map((p) => p.text).concat(['स्थिति कीर्ति विद्यालय अंग्रेज़ी डॉक्टर ऑफिस कृषि ट्रेन शुद्ध उन्होंने']);
  for (const u of samples) {
    const r = K.fromUnicode(u);
    assert.strictEqual(r.dropped, 0);
    assert.strictEqual(K.toUnicode(r.text), u.normalize('NFC'));
  }
});

test('Kruti Dev: pasted AI answer is cleaned and converted', () => {
  const r = K.cleanHindi('Sure! Here is your paragraph:\n\n**मेरा "प्यारा" गांव (उत्तर प्रदेश) सुंदर है।**\n\nLet me know if you need more.');
  assert.strictEqual(K.toUnicode(r.text), 'मेरा प्यारा गांव उत्तर प्रदेश सुंदर है।');
  assert.ok(r.notes.some((n) => /Converted/.test(n)));
});

console.log(`${passed} course tests passed in total${process.exitCode ? ', some FAILED' : ''}`);
