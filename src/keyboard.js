/*
 * On-screen US keyboard. Keys are coloured by the finger that presses them; the next key
 * to type lights up (with the right Shift when needed) and a wrong key flashes.
 */
(function () {
  'use strict';

  // [normal, with Shift] or a named key with a width in key units.
  const ROWS = [
    [['`', '~'], ['1', '!'], ['2', '@'], ['3', '#'], ['4', '$'], ['5', '%'], ['6', '^'], ['7', '&'], ['8', '*'], ['9', '('], ['0', ')'], ['-', '_'], ['=', '+'], { name: 'Backspace', label: 'Back', w: 2 }],
    [{ name: 'Tab', w: 1.5 }, ['q', 'Q'], ['w', 'W'], ['e', 'E'], ['r', 'R'], ['t', 'T'], ['y', 'Y'], ['u', 'U'], ['i', 'I'], ['o', 'O'], ['p', 'P'], ['[', '{'], [']', '}'], ['\\', '|', 1.5]],
    [{ name: 'Caps', w: 1.8 }, ['a', 'A'], ['s', 'S'], ['d', 'D'], ['f', 'F'], ['g', 'G'], ['h', 'H'], ['j', 'J'], ['k', 'K'], ['l', 'L'], [';', ':'], ["'", '"'], { name: 'Enter', w: 2.2 }],
    [{ name: 'ShiftL', label: 'Shift', w: 2.35 }, ['z', 'Z'], ['x', 'X'], ['c', 'C'], ['v', 'V'], ['b', 'B'], ['n', 'N'], ['m', 'M'], [',', '<'], ['.', '>'], ['/', '?'], { name: 'ShiftR', label: 'Shift', w: 2.65 }],
    [{ name: 'Space', label: '', w: 7 }],
  ];

  const FINGERS = {
    lp: '`1qaz', lr: '2wsx', lm: '3edc', li: '45rtfgvb',
    ri: '67yuhjnm', rm: '8ik,', rr: '9ol.', rp: "0-=p[]\\;'/",
  };
  const NAMED_FINGER = { Backspace: 'rp', Tab: 'lp', Caps: 'lp', Enter: 'rp', ShiftL: 'lp', ShiftR: 'rp', Space: 'th' };
  const FINGER_NAME = {
    lp: 'left little finger', lr: 'left ring finger', lm: 'left middle finger', li: 'left index finger',
    ri: 'right index finger', rm: 'right middle finger', rr: 'right ring finger', rp: 'right little finger', th: 'thumb',
  };
  const fingerOfBase = (c) => Object.keys(FINGERS).find((f) => FINGERS[f].includes(c));

  // character -> { id, shift }
  const CHAR = new Map();
  for (const row of ROWS) {
    for (const k of row) {
      if (Array.isArray(k)) {
        CHAR.set(k[0], { id: k[0], shift: false });
        CHAR.set(k[1], { id: k[0], shift: true });
      }
    }
  }
  CHAR.set(' ', { id: 'Space', shift: false });
  CHAR.set('\n', { id: 'Enter', shift: false });

  /** Where a character is: key id, finger code, whether Shift is needed and which one. */
  function locate(ch) {
    const c = CHAR.get(ch);
    if (!c) return null;
    const finger = NAMED_FINGER[c.id] || fingerOfBase(c.id);
    return { ...c, finger, shiftKey: c.shift ? (finger[0] === 'l' ? 'ShiftR' : 'ShiftL') : null };
  }

  const keyName = (id) => (/^[a-z]$/.test(id) ? id.toUpperCase() : id === 'Space' ? 'Space' : id);
  const shiftName = (id) => (id === 'ShiftL' ? 'left Shift' : 'right Shift');

  /** Short instruction, e.g. "F: left index finger" or "Capital F: right Shift + F (left index finger)". */
  function describe(ch) {
    const k = locate(ch);
    if (!k) return '';
    const finger = FINGER_NAME[k.finger];
    if (ch === ' ') return 'Space: thumb';
    if (ch === '\n') return `Enter: ${finger}`;
    if (!k.shiftKey) return `${keyName(k.id)}: ${finger}`;
    const what = /[A-Z]/.test(ch) ? `Capital ${ch}` : ch;
    return `${what}: ${shiftName(k.shiftKey)} + ${keyName(k.id)} (${finger})`;
  }

  /** Kruti Dev hint: "ि: key F (left index finger)" or "क्: Shift + D (right Shift, left middle finger)". */
  function describeKruti(ch) {
    const k = locate(ch);
    if (!k) return '';
    const finger = FINGER_NAME[k.finger];
    if (ch === ' ') return 'Space: thumb';
    const hindi = window.KrutiCourse.labelOf(ch);
    if (!k.shiftKey) return `${hindi}: key ${keyName(k.id)} (${finger})`;
    return `${hindi}: Shift + ${keyName(k.id)} (${shiftName(k.shiftKey)}, ${finger})`;
  }

  function create(container, { compact = false, layout = 'us' } = {}) {
    container.textContent = '';
    const kruti = layout === 'kruti' && window.KrutiCourse;
    const kb = document.createElement('div');
    kb.className = `kb${compact ? ' compact' : ''}${kruti ? ' kruti' : ''}`;
    kb.setAttribute('aria-hidden', 'true');
    const keys = new Map();
    for (const row of ROWS) {
      const r = document.createElement('div');
      r.className = 'kb-row';
      for (const k of row) {
        const el = document.createElement('div');
        let id;
        let finger;
        if (Array.isArray(k)) {
          id = k[0];
          finger = fingerOfBase(id);
          el.style.setProperty('--w', k[2] || 1);
          const letter = /[a-z]/.test(id);
          const hi = kruti && window.KrutiCourse.LABELS[id];
          if (hi) {
            // Hindi for the key (with Shift on top) and the English key letter in the corner.
            const top = document.createElement('span');
            top.className = 'kb-shift';
            top.textContent = hi[1];
            const main = document.createElement('span');
            main.className = 'kb-main';
            main.textContent = hi[0];
            const en = document.createElement('span');
            en.className = 'kb-en';
            en.textContent = letter ? id.toUpperCase() : id;
            el.append(top, main, en);
            el.classList.add('two', 'hi');
          } else if (letter) el.textContent = id.toUpperCase();
          else {
            const top = document.createElement('span');
            top.className = 'kb-shift';
            top.textContent = k[1];
            const bottom = document.createElement('span');
            bottom.textContent = k[0];
            el.append(top, bottom);
            el.classList.add('two');
          }
          if (id === 'f' || id === 'j') el.classList.add('bump');
        } else {
          id = k.name;
          finger = NAMED_FINGER[id];
          el.style.setProperty('--w', k.w);
          el.textContent = k.label != null ? k.label : k.name;
          el.classList.add('named');
        }
        el.classList.add('kb-key', `f-${finger}`);
        el.dataset.key = id;
        keys.set(id, el);
        r.append(el);
      }
      kb.append(r);
    }
    container.append(kb);

    let flashTimer;
    return {
      layout,
      /** Light up the key (and Shift) for the next character; null clears it. */
      highlight(ch) {
        kb.querySelectorAll('.next').forEach((e) => e.classList.remove('next'));
        const k = ch == null ? null : locate(ch);
        if (!k) return;
        keys.get(k.id)?.classList.add('next');
        if (k.shiftKey) keys.get(k.shiftKey)?.classList.add('next');
      },
      /** Briefly mark the key that was pressed by mistake. */
      flash(ch) {
        const k = locate(ch);
        if (!k) return;
        const el = keys.get(k.id);
        kb.querySelectorAll('.miss').forEach((e) => e.classList.remove('miss'));
        el?.classList.add('miss');
        clearTimeout(flashTimer);
        flashTimer = setTimeout(() => el?.classList.remove('miss'), 350);
      },
      /** Lesson preview: new keys stand out, keys not taught yet are faded. */
      showLesson({ newKeys = '', known = '', caps = false, extraNew = [] }) {
        const knownIds = new Set([...known].map((c) => locate(c)?.id).filter(Boolean));
        knownIds.add('Space');
        if (caps) {
          knownIds.add('ShiftL');
          knownIds.add('ShiftR');
        }
        const newIds = new Set([...newKeys].map((c) => locate(c)?.id).filter(Boolean).concat(extraNew));
        for (const [id, el] of keys) {
          el.classList.toggle('new', newIds.has(id));
          el.classList.toggle('dim', !knownIds.has(id) && !newIds.has(id));
        }
      },
    };
  }

  window.Keyboard = { create, locate, describe, describeKruti, FINGER_NAME };
})();
