// Progressive enhancement of the manual: copy buttons, search, the room plan, the disclosures and the
// current heading. Every page reads without it.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---------- copy buttons
  const live = Object.assign(document.createElement('p'), { className: 'sr' });
  live.setAttribute('aria-live', 'polite');
  document.body.append(live);
  for (const btn of $$('.copy')) {
    btn.hidden = false;
    btn.addEventListener('click', async () => {
      const text = $('pre', btn.parentElement).textContent.replace(/\n$/, '');
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        const ta = Object.assign(document.createElement('textarea'), { value: text });
        document.body.append(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      btn.textContent = 'Copied';
      btn.classList.add('done');
      live.textContent = 'Copied to the clipboard';
      clearTimeout(btn._t);
      btn._t = setTimeout(() => {
        btn.textContent = 'Copy';
        btn.classList.remove('done');
        live.textContent = '';
      }, 1800);
    });
  }

  // ---------- disclosures: open on a wide screen, closed on a narrow one
  const narrow = matchMedia('(max-width: 900px)');
  const tocDetails = $('.toc details');
  const index = $('.index');
  const room3 = matchMedia('(min-width: 1201px)');
  const sheet = $('.sheet');
  const sync = () => {
    // with three mats the reading mat scrolls by itself and needs to be reachable by keyboard
    if (sheet) { if (room3.matches) sheet.tabIndex = 0; else sheet.removeAttribute('tabindex'); }
    if (index) index.open = !narrow.matches;
    if (tocDetails) {
      tocDetails.open = !narrow.matches;
      $('summary', tocDetails).tabIndex = narrow.matches ? 0 : -1;
    }
  };
  sync();
  narrow.addEventListener('change', sync);
  room3.addEventListener('change', sync);
  tocDetails?.addEventListener('toggle', () => { if (!narrow.matches && !tocDetails.open) tocDetails.open = true; });

  // ---------- current heading in "On this page"
  const links = $$('.toc li a[href^="#"]');
  if (links.length) {
    const heads = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1)))).filter(Boolean);
    let queued = false;
    const mark = () => {
      queued = false;
      let cur = null;
      for (const h of heads) if (h.getBoundingClientRect().top <= 120) cur = h.id;
      for (const a of links) {
        const on = cur !== null && decodeURIComponent(a.hash.slice(1)) === cur;
        a.classList.toggle('cur', on);
        if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      }
    };
    // the reading mat scrolls by itself on a wide screen: listen to every scroller
    addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true, capture: true });
    mark();
  }

  // ---------- the room plan: arrow keys or buttons move the red binding to the neighbouring mat
  const room = $('#room');
  if (room) {
    const tiles = $$('i', room).map((el) => {
      const [r0, c0, r1, c1] = el.dataset.area.split('/').map(Number);
      return { el, r0, c0, r1, c1 };
    });
    const status = $('#room-status');
    let cur = Number(room.dataset.start) || 0;
    const overlap = (a0, a1, b0, b1) => a0 < b1 && a1 > b0;
    const neighbour = (t, dir) => {
      const mid = (a, b) => (a + b) / 2;
      let best = null;
      let bestKey = null;
      for (const o of tiles) {
        if (o === t) continue;
        let gap;
        let off;
        if (dir === 'right' && o.c0 >= t.c1 && overlap(o.r0, o.r1, t.r0, t.r1)) { gap = o.c0 - t.c1; off = Math.abs(mid(o.r0, o.r1) - mid(t.r0, t.r1)); }
        else if (dir === 'left' && o.c1 <= t.c0 && overlap(o.r0, o.r1, t.r0, t.r1)) { gap = t.c0 - o.c1; off = Math.abs(mid(o.r0, o.r1) - mid(t.r0, t.r1)); }
        else if (dir === 'down' && o.r0 >= t.r1 && overlap(o.c0, o.c1, t.c0, t.c1)) { gap = o.r0 - t.r1; off = Math.abs(mid(o.c0, o.c1) - mid(t.c0, t.c1)); }
        else if (dir === 'up' && o.r1 <= t.r0 && overlap(o.c0, o.c1, t.c0, t.c1)) { gap = t.r0 - o.r1; off = Math.abs(mid(o.c0, o.c1) - mid(t.c0, t.c1)); }
        else continue;
        const key = gap * 100 + off;
        if (bestKey === null || key < bestKey) { best = o; bestKey = key; }
      }
      return best;
    };
    const names = { left: 'on the left', right: 'on the right', up: 'above', down: 'below' };
    const show = (msg) => {
      tiles.forEach((t, i) => t.el.classList.toggle('f', i === cur));
      const base = `Mat ${cur + 1} of ${tiles.length} focused`;
      room.setAttribute('aria-label', `Room plan of six mats, mat ${cur + 1} focused. The arrow keys move the focus.`);
      if (status) status.textContent = msg ?? base;
    };
    const go = (dir) => {
      const n = neighbour(tiles[cur], dir);
      if (!n) { show(`No mat ${names[dir]} of mat ${cur + 1}. Mat ${cur + 1} stays focused.`); return; }
      cur = tiles.indexOf(n);
      show();
    };
    room.addEventListener('keydown', (e) => {
      const dir = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }[e.key];
      if (!dir || e.altKey || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      go(dir);
    });
    for (const b of $$('.pad button')) b.addEventListener('click', () => go(b.dataset.dir));
  }

  // ---------- search
  const input = $('#q');
  const box = $('#results');
  if (!input || !box) return;
  document.body.append(box); // above every mat, whatever their stacking
  let data = null;
  let loading = null;
  let active = -1;
  let shown = [];
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const load = () => {
    loading ??= fetch(new URL('search-index.json', document.baseURI))
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then((d) => {
        for (const e of d.e) { e.hl = e.h.toLowerCase(); e.xl = e.x.toLowerCase(); }
        data = d;
      })
      .catch(() => { loading = null; data = false; });
    return loading;
  };

  const place = () => {
    const r = input.getBoundingClientRect();
    box.style.left = `${Math.max(8, r.left)}px`;
    box.style.top = `${r.bottom + 6}px`;
  };
  const open = (html) => {
    box.innerHTML = html;
    place();
    box.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  };
  const close = () => {
    box.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
    active = -1;
  };
  const setActive = (i) => {
    const items = $$('[role="option"]', box);
    if (!items.length) return;
    active = (i + items.length) % items.length;
    items.forEach((li, k) => li.setAttribute('aria-selected', String(k === active)));
    input.setAttribute('aria-activedescendant', items[active].id);
    items[active].scrollIntoView({ block: 'nearest' });
  };

  const snippet = (e, terms) => {
    let at = -1;
    for (const t of terms) { const i = e.xl.indexOf(t); if (i >= 0 && (at < 0 || i < at)) at = i; }
    let text = at < 0 ? e.x.slice(0, 140) : e.x.slice(Math.max(0, at - 50), at + 100);
    if (at > 50) text = `…${text}`;
    if (e.x.length > at + 100) text += '…';
    const re = new RegExp(`(${terms.map((t) => reEsc(esc(t))).join('|')})`, 'gi');
    return esc(text).replace(re, '<mark>$1</mark>');
  };

  const render = () => {
    const q = input.value.trim().toLowerCase();
    if (data === false) {
      open('<p class="msg">The search index did not load. It needs the site served over http, not opened as a file.</p>');
      return;
    }
    if (!q) {
      shown = [];
      open('<p class="msg">Type a word: a key such as <code>borders.width</code>, a command, a shortcut such as <code>cmd-alt-1</code>. Arrows choose, Enter opens, Esc closes.</p>');
      return;
    }
    if (!data) { open('<p class="msg">Loading the index…</p>'); return; }
    const terms = q.split(/\s+/).filter(Boolean);
    const scored = [];
    for (const e of data.e) {
      const page = data.pages[e.p];
      const pl = page.t.toLowerCase();
      let score = 0;
      let ok = true;
      for (const t of terms) {
        const inH = e.hl.includes(t);
        const inX = e.xl.includes(t);
        const inP = pl.includes(t);
        if (!inH && !inX && !inP) { ok = false; break; }
        if (inH) score += e.hl === t ? 40 : e.hl.startsWith(t) ? 20 : 12;
        if (inP) score += 3;
        if (inX) score += Math.min(5, e.xl.split(t).length - 1);
      }
      if (ok) scored.push({ e, score });
    }
    scored.sort((a, b) => b.score - a.score);
    shown = scored.slice(0, 10);
    if (!shown.length) {
      open(`<p class="msg">Nothing for “${esc(input.value.trim())}”. Try a shorter word, or a key name such as <code>gaps</code>.</p>`);
      return;
    }
    open(`<ul>${shown.map(({ e }, i) => {
      const page = data.pages[e.p];
      const href = `${e.p}.html#${e.id}`;
      return `<li role="option" id="res-${i}" aria-selected="false"><a href="${href}" tabindex="-1"><span class="rt">${esc(e.h)}</span><span class="rp">${esc(page.t)}, ${esc(page.g)}</span><span class="rs">${snippet(e, terms)}</span></a></li>`;
    }).join('')}</ul>`);
    setActive(0);
  };

  const run = () => { load().then(render); render(); };
  input.addEventListener('focus', run);
  input.addEventListener('input', run);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (box.hidden) run(); else setActive(active + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active - 1); }
    else if (e.key === 'Enter') {
      const a = $('[aria-selected="true"] a', box) ?? $('a', box);
      if (a) { e.preventDefault(); location.href = a.href; }
    } else if (e.key === 'Escape') {
      if (!box.hidden) close(); else if (input.value) input.value = ''; else input.blur();
    } else if (e.key === 'Tab') close();
  });
  box.addEventListener('mousedown', (e) => e.preventDefault());
  box.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
  document.addEventListener('mousedown', (e) => { if (!e.target.closest('.search') && !e.target.closest('.results')) close(); });
  addEventListener('resize', () => { if (!box.hidden) place(); });
  addEventListener('scroll', () => { if (!box.hidden) place(); }, { passive: true, capture: true });
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target;
    if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    e.preventDefault();
    input.focus();
    input.select();
  });
})();
