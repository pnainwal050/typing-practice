'use strict';
// Typing Practice website: the "try typing" line, screenshot tabs, and copy buttons.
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
  const target = 'We have a small garden at the back of our house.';
  const input = $('hero-try-input');
  const targetEl = $('hero-target');
  const wpmEl = $('hero-wpm');
  const accEl = $('hero-acc');
  let start = 0;
  let keys = 0;
  let wrong = 0;

  function paint(typed) {
    targetEl.textContent = '';
    for (let i = 0; i < target.length; i += 1) {
      const s = document.createElement('span');
      s.textContent = target[i];
      if (i < typed.length) s.className = typed[i] === target[i] ? 'ok' : 'bad';
      else if (i === typed.length) s.className = 'cur';
      targetEl.appendChild(s);
    }
  }
  function reset() {
    input.value = '';
    start = 0;
    keys = 0;
    wrong = 0;
    wpmEl.textContent = '47';
    accEl.textContent = '99%';
    accEl.className = 'good';
    input.parentElement.classList.remove('done');
    paint('');
  }
  input.addEventListener('input', (e) => {
    let v = input.value.slice(0, target.length);
    if (v !== input.value) input.value = v;
    if (!v) return reset();
    if (!start) start = performance.now();
    // Count every new character typed, like the app does, so fixed mistakes still lower accuracy.
    if (e.inputType && e.inputType.startsWith('insert')) {
      keys += 1;
      if (v[v.length - 1] !== target[v.length - 1]) wrong += 1;
    }
    const min = Math.max((performance.now() - start) / 60000, 1 / 60);
    const correct = [...v].filter((c, i) => c === target[i]).length;
    wpmEl.textContent = String(Math.min(250, Math.round(correct / 5 / min)));
    const acc = keys ? Math.round(((keys - wrong) / keys) * 100) : 100;
    accEl.textContent = `${acc}%`;
    accEl.className = acc >= 90 ? 'good' : 'bad';
    paint(v);
    if (v === target) {
      input.parentElement.classList.add('done');
      toast(`Done: ${wpmEl.textContent} WPM at ${acc}% accuracy. Download the app for full lessons and timed tests.`);
    }
  });
  $('hero-reset').addEventListener('click', () => { reset(); input.focus(); });
  paint('');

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

  /* ---------- hero video ---------- */
  const video = $('hero-video');
  const toggle = $('hero-video-toggle');
  if (video && toggle) {
    // Plays on its own unless the visitor asked for less motion; the poster frame shows otherwise.
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let userPaused = reduce.matches;
    let visible = true;
    const sync = () => {
      toggle.setAttribute('aria-pressed', String(userPaused));
      toggle.textContent = userPaused ? 'Play' : 'Pause';
      if (!userPaused && visible) video.play().catch(() => {});
      else video.pause();
    };
    toggle.addEventListener('click', () => {
      userPaused = !userPaused;
      sync();
    });
    // No need to keep playing while the hero is scrolled out of view.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        sync();
      }).observe(video);
    }
    sync();
  }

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
