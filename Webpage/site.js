'use strict';
// Typing Practice website: the "try typing" paragraph, screenshot tabs, and copy buttons.
(function () {
  const $ = (id) => document.getElementById(id);

  /* ---------- toast ---------- */
  const toastEl = $('toast');
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2400);
  }

  /* ---------- try typing in the hero ---------- */
  const target = 'We have a small garden at the back of our house. In spring we plant beans, peas and a row of red flowers. Each day I fill a can with water and walk along the beds.';
  const input = $('hero-try-input');
  const targetEl = $('hero-target');
  const wpmEl = $('hero-wpm');
  const accEl = $('hero-acc');
  const timeEl = $('hero-time');
  const barEl = $('hero-bar');
  const statusEl = $('hero-status');
  const box = input.closest('.try');
  const READY = 'The timer starts on your first key.';
  let start = 0;
  let timer = 0;
  let keys = 0;
  let wrong = 0;

  const spans = [...target].map((ch) => {
    const s = document.createElement('span');
    s.textContent = ch;
    targetEl.appendChild(s);
    return s;
  });
  function paint(typed) {
    for (let i = 0; i < spans.length; i += 1) {
      spans[i].className = i < typed.length ? (typed[i] === target[i] ? 'ok' : 'bad') : i === typed.length ? 'cur' : '';
    }
    barEl.style.width = `${(typed.length / target.length) * 100}%`;
  }
  const fmt = (ms) => {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  function stats() {
    const v = input.value;
    const ms = performance.now() - start;
    const correct = [...v].filter((c, i) => c === target[i]).length;
    const wpm = Math.min(250, Math.round(correct / 5 / (Math.max(ms, 1000) / 60000)));
    const acc = keys ? Math.round(((keys - wrong) / keys) * 100) : 100;
    timeEl.textContent = fmt(ms);
    // Speed only means something after a couple of seconds.
    wpmEl.textContent = ms < 2000 ? '–' : String(wpm);
    accEl.textContent = `${acc}%`;
    accEl.className = acc >= 90 ? 'good' : 'bad';
    return { wpm, acc, ms };
  }
  // The box grows with the text, so the whole paragraph stays in view without scrolling.
  const fit = () => {
    input.style.height = 'auto';
    input.style.height = `${input.scrollHeight + 2}px`;
  };
  function reset() {
    clearInterval(timer);
    input.value = '';
    input.readOnly = false;
    start = 0;
    keys = 0;
    wrong = 0;
    timeEl.textContent = '0:00';
    wpmEl.textContent = '–';
    accEl.textContent = '–';
    accEl.className = '';
    statusEl.textContent = READY;
    box.classList.remove('done');
    paint('');
    fit();
  }
  input.addEventListener('input', (e) => {
    const v = input.value.replace(/\s*\n/g, ' ').slice(0, target.length);
    if (v !== input.value) input.value = v;
    if (!v) return reset();
    if (!start) {
      start = performance.now();
      timer = setInterval(stats, 250);
    }
    // Count every new character typed, like the app does, so fixed mistakes still lower accuracy.
    if (e.inputType && e.inputType.startsWith('insert')) {
      keys += 1;
      if (v[v.length - 1] !== target[v.length - 1]) wrong += 1;
    }
    paint(v);
    fit();
    const r = stats();
    if (v.length === target.length) {
      clearInterval(timer);
      input.readOnly = true;
      box.classList.add('done');
      statusEl.textContent = `Finished: ${r.wpm} WPM at ${r.acc}% accuracy in ${fmt(r.ms)}. The app has full lessons, timed tests and exam practice.`;
    } else {
      statusEl.textContent = `${v.length} of ${target.length} characters`;
    }
  });
  // Like the app: no pasting, and Enter does nothing in a single paragraph.
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') e.preventDefault(); });
  for (const ev of ['paste', 'drop']) input.addEventListener(ev, (e) => e.preventDefault());
  $('hero-reset').addEventListener('click', () => { reset(); input.focus(); });
  reset();
  window.addEventListener('resize', fit);

  /* ---------- screenshot tabs ---------- */
  const tabs = [...document.querySelectorAll('[data-screen]')];
  const caption = $('screen-caption');
  function showScreen(key, focus) {
    for (const t of tabs) {
      const on = t.dataset.screen === key;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = $(t.getAttribute('aria-controls'));
      panel.hidden = !on;
      if (on) {
        caption.textContent = panel.dataset.caption;
        if (focus) t.focus();
      }
    }
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => showScreen(t.dataset.screen));
    // Arrow keys move between tabs.
    t.addEventListener('keydown', (e) => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      showScreen(tabs[(i + d + tabs.length) % tabs.length].dataset.screen, true);
    });
  });
  document.querySelectorAll('[data-thumb]').forEach((b) => {
    b.addEventListener('click', () => {
      showScreen(b.dataset.thumb);
      $('screens').scrollIntoView({ block: 'start' });
    });
  });

  /* ---------- copy buttons ---------- */
  document.querySelectorAll('[data-copy]').forEach((b) => {
    b.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(b.dataset.copy);
        toast(b.dataset.copied || 'Copied');
      } catch {
        toast('Could not copy. Select the text and press Ctrl+C.');
      }
    });
  });
})();
