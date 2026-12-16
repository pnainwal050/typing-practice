/*
 * Replaces native <select> popups (drawn by Windows, can't be themed) with a dropdown
 * that matches the app. The real <select> stays in the page, hidden, so code keeps
 * reading .value and listening for "change" exactly as before.
 */
(function () {
  'use strict';

  let openDropdown = null;

  function enhanceSelect(select) {
    if (select.dataset.enhanced) return;
    select.dataset.enhanced = '1';

    const wrap = document.createElement('div');
    wrap.className = 'dd';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'dd-btn';
    btn.setAttribute('aria-haspopup', 'listbox');
    btn.setAttribute('aria-expanded', 'false');

    // Every option label sits in the same grid cell, so the button is as wide as the longest one.
    const labels = document.createElement('span');
    labels.className = 'dd-labels';
    const chevron = document.createElement('span');
    chevron.className = 'dd-chevron';
    chevron.setAttribute('aria-hidden', 'true');
    btn.append(labels, chevron);

    const list = document.createElement('div');
    list.className = 'dd-list hidden';
    list.setAttribute('role', 'listbox');
    list.tabIndex = -1;

    select.parentNode.insertBefore(wrap, select);
    wrap.append(btn, list, select);
    select.classList.add('dd-native');
    select.tabIndex = -1;
    select.setAttribute('aria-hidden', 'true');

    const labelEl = select.closest('label') || (select.id && document.querySelector(`label[for="${select.id}"]`));
    const name = select.getAttribute('aria-label') || (labelEl && labelEl.firstChild.textContent.trim());
    if (name) btn.setAttribute('aria-label', name);

    let active = -1;

    function renderLabels() {
      labels.textContent = '';
      [...select.options].forEach((o, i) => {
        const s = document.createElement('span');
        s.textContent = o.textContent;
        if (i !== select.selectedIndex) s.className = 'dd-ghost';
        labels.append(s);
      });
    }

    function renderList() {
      list.textContent = '';
      [...select.options].forEach((o, i) => {
        const item = document.createElement('div');
        item.className = 'dd-option';
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', String(i === select.selectedIndex));
        item.textContent = o.textContent;
        if (o.dataset.font) item.style.fontFamily = o.dataset.font; // e.g. font picker shows each font
        item.addEventListener('mousedown', (e) => e.preventDefault());
        item.addEventListener('click', () => choose(i));
        item.addEventListener('mousemove', () => setActive(i));
        list.append(item);
      });
    }

    function setActive(i) {
      const items = list.children;
      if (!items.length) return;
      active = (i + items.length) % items.length;
      [...items].forEach((it, j) => it.classList.toggle('active', j === active));
      items[active].scrollIntoView({ block: 'nearest' });
    }

    function open() {
      if (openDropdown && openDropdown !== api) openDropdown.close();
      renderList();
      list.classList.remove('hidden');
      // Open upwards when there isn't room below.
      const r = btn.getBoundingClientRect();
      const below = window.innerHeight - r.bottom;
      wrap.classList.toggle('up', below < Math.min(list.scrollHeight, 280) + 12 && r.top > below);
      btn.setAttribute('aria-expanded', 'true');
      wrap.classList.add('open');
      setActive(Math.max(0, select.selectedIndex));
      openDropdown = api;
    }

    function close() {
      list.classList.add('hidden');
      btn.setAttribute('aria-expanded', 'false');
      wrap.classList.remove('open');
      if (openDropdown === api) openDropdown = null;
    }

    function choose(i) {
      close();
      btn.focus();
      if (i === select.selectedIndex) return;
      select.selectedIndex = i;
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }

    const isOpen = () => !list.classList.contains('hidden');

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (isOpen()) close();
      else open();
    });
    btn.addEventListener('keydown', (e) => {
      const n = select.options.length;
      if (!isOpen()) {
        if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
          e.preventDefault();
          open();
        }
        return;
      }
      if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
      else if (e.key === 'Home') { e.preventDefault(); setActive(0); }
      else if (e.key === 'End') { e.preventDefault(); setActive(n - 1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'Tab') close();
    });

    // Keep the button in step when code changes the value and fires "change".
    select.addEventListener('change', renderLabels);

    const api = { close, refresh: renderLabels, wrap };
    select._dropdown = api;
    renderLabels();
    return api;
  }

  document.addEventListener('mousedown', (e) => {
    if (openDropdown && !openDropdown.wrap.contains(e.target)) openDropdown.close();
  });
  window.addEventListener('resize', () => openDropdown && openDropdown.close());
  document.addEventListener(
    'scroll',
    (e) => {
      if (openDropdown && !openDropdown.wrap.contains(e.target)) openDropdown.close();
    },
    true
  );

  window.enhanceSelects = (root = document) => root.querySelectorAll('select').forEach(enhanceSelect);
  window.refreshSelect = (select) => select._dropdown && select._dropdown.refresh();
})();
