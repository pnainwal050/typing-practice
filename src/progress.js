/*
 * Motivation: daily practice time, goal streaks, badges, levels and the weekly report.
 *
 * The profile's progress file looks like:
 *   { days: { '2026-12-16': { ms, runs } }, badges: { id: isoDate }, stories: { id: { part, total, done } },
 *     examsPassed: number, remindedOn: 'YYYY-MM-DD' }
 * Everything here is pure (no DOM) so it can be tested in Node.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Progress = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const DAY = 86400000;
  const pad = (n) => String(n).padStart(2, '0');
  /** Local calendar day, e.g. '2026-12-16'. */
  const dayKey = (d = new Date()) => {
    const x = d instanceof Date ? d : new Date(d);
    return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
  };
  const addDays = (d, n) => {
    const x = new Date(d);
    x.setDate(x.getDate() + n);
    return x;
  };

  function empty() {
    return { days: {}, badges: {}, stories: {}, examsPassed: 0, remindedOn: '' };
  }

  /** Read a saved file, filling gaps. Old tests in History count as practice on their days. */
  function load(raw, historyTests = []) {
    const p = { ...empty(), ...(raw && typeof raw === 'object' ? raw : {}) };
    for (const k of ['days', 'badges', 'stories']) if (!p[k] || typeof p[k] !== 'object') p[k] = {};
    if (!raw || !raw.days) {
      for (const t of historyTests) {
        if (!t || !t.date || !t.results) continue;
        addTime(p, t.results.timeTakenMs || 0, new Date(t.date));
      }
    }
    return p;
  }

  function addTime(p, ms, when = new Date()) {
    const k = dayKey(when);
    const d = (p.days[k] = p.days[k] || { ms: 0, runs: 0 });
    d.ms += Math.max(0, Math.round(ms));
    d.runs += 1;
    return d;
  }

  const msOn = (p, k) => (p.days[k] ? p.days[k].ms : 0);
  const goalMs = (goalMin) => Math.max(1, goalMin) * 60000;

  /** Days in a row that reached the goal. Today still counts as "in progress" until it ends. */
  function streak(p, goalMin, now = new Date()) {
    const need = goalMs(goalMin);
    let d = new Date(now);
    if (msOn(p, dayKey(d)) < need) d = addDays(d, -1);
    let n = 0;
    while (msOn(p, dayKey(d)) >= need) {
      n += 1;
      d = addDays(d, -1);
    }
    return n;
  }

  function bestStreak(p, goalMin) {
    const need = goalMs(goalMin);
    const days = Object.keys(p.days).filter((k) => p.days[k].ms >= need).sort();
    let best = 0;
    let run = 0;
    let prev = null;
    for (const k of days) {
      const t = new Date(`${k}T12:00:00`);
      run = prev && Math.round((t - prev) / DAY) === 1 ? run + 1 : 1;
      best = Math.max(best, run);
      prev = t;
    }
    return best;
  }

  const totalMs = (p) => Object.values(p.days).reduce((s, d) => s + d.ms, 0);

  /* ---------------- badges ---------------- */

  // ctx: { tests, best, totalMs, streakBest, goalDays, course: { en: [passed, total], kruti: [passed, total] }, examsPassed, storiesDone }
  const BADGES = [
    { id: 'first-test', name: 'First steps', desc: 'Finish your first test', icon: 'flag', test: (c) => c.tests >= 1 },
    { id: 'wpm-20', name: '20 WPM', desc: 'Reach 20 words per minute', icon: 'speed', test: (c) => c.best >= 20 },
    { id: 'wpm-30', name: '30 WPM', desc: 'Reach 30 words per minute', icon: 'speed', test: (c) => c.best >= 30 },
    { id: 'wpm-40', name: '40 WPM', desc: 'Reach 40 words per minute', icon: 'speed', test: (c) => c.best >= 40 },
    { id: 'wpm-50', name: '50 WPM', desc: 'Reach 50 words per minute', icon: 'bolt', test: (c) => c.best >= 50 },
    { id: 'wpm-60', name: '60 WPM', desc: 'Reach 60 words per minute', icon: 'bolt', test: (c) => c.best >= 60 },
    { id: 'sharp', name: 'Sharp shooter', desc: '98% accuracy on 300 or more characters', icon: 'target', test: (c) => c.sharp },
    { id: 'goal-1', name: 'Goal reached', desc: 'Reach your daily goal once', icon: 'check_circle', test: (c) => c.goalDays >= 1 },
    { id: 'streak-3', name: '3-day streak', desc: 'Reach your goal 3 days in a row', icon: 'local_fire_department', test: (c) => c.streakBest >= 3 },
    { id: 'streak-7', name: '7-day streak', desc: 'Reach your goal 7 days in a row', icon: 'local_fire_department', test: (c) => c.streakBest >= 7 },
    { id: 'streak-30', name: '30-day streak', desc: 'Reach your goal 30 days in a row', icon: 'local_fire_department', test: (c) => c.streakBest >= 30 },
    { id: 'time-1h', name: 'One hour', desc: 'Practise for 1 hour in total', icon: 'schedule', test: (c) => c.totalMs >= 3600000 },
    { id: 'time-10h', name: 'Ten hours', desc: 'Practise for 10 hours in total', icon: 'schedule', test: (c) => c.totalMs >= 36000000 },
    { id: 'tests-50', name: 'Fifty tests', desc: 'Finish 50 tests', icon: 'history', test: (c) => c.tests >= 50 },
    { id: 'lesson-1', name: 'First lesson', desc: 'Pass a course lesson', icon: 'school', test: (c) => c.course.en[0] + c.course.kruti[0] >= 1 },
    { id: 'course-en', name: 'Touch typist', desc: 'Pass every lesson of the English course', icon: 'workspace_premium', test: (c) => c.course.en[1] > 0 && c.course.en[0] >= c.course.en[1] },
    { id: 'course-kruti', name: 'हिंदी टाइपिस्ट', desc: 'Pass every lesson of the Kruti Dev course', icon: 'workspace_premium', test: (c) => c.course.kruti[1] > 0 && c.course.kruti[0] >= c.course.kruti[1] },
    { id: 'hindi-test', name: 'Hindi typist', desc: 'Finish a Hindi (Kruti Dev) test', icon: 'translate', test: (c) => c.hindiTests >= 1 },
    { id: 'exam-pass', name: 'Exam ready', desc: 'Pass an exam test', icon: 'verified', test: (c) => c.examsPassed >= 1 },
    { id: 'story', name: 'Storyteller', desc: 'Type a whole story', icon: 'auto_stories', test: (c) => c.storiesDone >= 1 },
  ];

  /** Badges earned now that were not earned before; records them in p.badges. */
  function awardBadges(p, ctx, when = new Date()) {
    const fresh = [];
    for (const b of BADGES) {
      if (p.badges[b.id]) continue;
      if (b.test(ctx)) {
        p.badges[b.id] = when.toISOString();
        fresh.push(b);
      }
    }
    return fresh;
  }

  /* ---------------- level ---------------- */

  const LEVEL_NAMES = ['Beginner', 'Beginner', 'Learner', 'Learner', 'Steady', 'Steady', 'Skilled', 'Skilled', 'Skilled', 'Expert', 'Expert', 'Expert', 'Expert', 'Expert', 'Master'];
  // Level n starts at 50·n·(n-1) points: 0, 100, 300, 600, 1000, ...
  const levelStart = (n) => 50 * n * (n - 1);

  /** XP: 1 per minute practised, 2 per test, 30 per badge. */
  function level(p, testsCount) {
    const xp = Math.round(totalMs(p) / 60000) + 2 * testsCount + 30 * Object.keys(p.badges).length;
    let n = 1;
    while (xp >= levelStart(n + 1)) n += 1;
    const from = levelStart(n);
    const to = levelStart(n + 1);
    return { level: n, name: LEVEL_NAMES[Math.min(n, LEVEL_NAMES.length) - 1], xp, from, to, pct: Math.round(((xp - from) / (to - from)) * 100) };
  }

  /* ---------------- weekly report ---------------- */

  function summarise(tests) {
    const n = tests.length;
    const avg = (f) => (n ? Math.round((tests.reduce((s, t) => s + f(t), 0) / n) * 10) / 10 : null);
    return { tests: n, wpm: avg((t) => t.results.wpm), accuracy: avg((t) => t.results.accuracy) };
  }

  /** Error rate of each character in the given tests: { char: { seen, wrong } }. */
  function keyRates(tests, textOf) {
    const rates = {};
    for (const t of tests) {
      const text = textOf(t);
      if (!text || typeof t.typed !== 'string') continue;
      const lang = t.lang === 'hi' ? 'hi' : 'en';
      const n = Math.min(text.length, t.typed.length);
      for (let i = 0; i < n; i += 1) {
        const ch = text[i];
        if (ch === ' ' || ch === '\n') continue;
        const k = `${lang}|${ch}`;
        const r = (rates[k] = rates[k] || { seen: 0, wrong: 0 });
        r.seen += 1;
        if (t.typed[i] !== ch) r.wrong += 1;
      }
    }
    return rates;
  }

  /**
   * This week (last 7 days, today included) against the 7 days before.
   * textOf(test) returns the passage of a test. Keys improved = lower error rate this week
   * than in the 4 weeks before it.
   */
  function weekly(p, tests, textOf, now = new Date()) {
    const startThis = addDays(new Date(dayKey(now) + 'T00:00:00'), -6);
    const startLast = addDays(startThis, -7);
    const startBase = addDays(startThis, -28);
    const inRange = (t, a, b) => {
      const d = new Date(t.date);
      return d >= a && d < b;
    };
    const end = addDays(startThis, 7);
    const thisTests = tests.filter((t) => inRange(t, startThis, end));
    const lastTests = tests.filter((t) => inRange(t, startLast, startThis));
    const days = [];
    let msThis = 0;
    let msLast = 0;
    for (let i = 0; i < 7; i += 1) {
      const d = addDays(startThis, i);
      const ms = msOn(p, dayKey(d));
      msThis += ms;
      msLast += msOn(p, dayKey(addDays(d, -7)));
      days.push({ key: dayKey(d), date: d, ms });
    }
    const now7 = keyRates(thisTests, textOf);
    const base = keyRates(tests.filter((t) => inRange(t, startBase, startThis)), textOf);
    const improved = [];
    for (const [k, r] of Object.entries(now7)) {
      const b = base[k];
      if (!b || b.seen < 15 || r.seen < 15 || !b.wrong) continue;
      const before = b.wrong / b.seen;
      const after = r.wrong / r.seen;
      if (after < before) {
        const [lang, ch] = [k.slice(0, 2), k.slice(3)];
        improved.push({ lang, key: ch, before: Math.round(before * 1000) / 10, after: Math.round(after * 1000) / 10, gain: before - after });
      }
    }
    improved.sort((a, b) => b.gain - a.gain);
    return {
      days,
      thisWeek: { ms: msThis, ...summarise(thisTests) },
      lastWeek: { ms: msLast, ...summarise(lastTests) },
      improved: improved.slice(0, 5),
    };
  }

  return { dayKey, addDays, empty, load, addTime, msOn, streak, bestStreak, totalMs, BADGES, awardBadges, level, weekly };
});
