/* Sticky note: type instructions, learning objectives, homework...
   - Title line: the first line is shown bold. Title and text sizes are separate (state.titleSize, state.size, in pixels).
   - Lists: plain, bullets, numbers, or a checklist you can tick in front of the class.
   - Fit: makes everything as big as the note allows, keeping the title and text in proportion.
   You type in a plain box; when you click away, the note is shown nicely formatted.
   Click the text again to edit. */
const NOTE_COLOURS = { yellow: '#fff7b1', pink: '#ffd6e0', blue: '#d6ecff', green: '#d9f7d6', white: '#ffffff' };
CB.registerWidget('note', {
  label: 'Note', icon: '📝', size: { w: 0.3, h: 0.32 },
  // used by the class tiles to draw a mini version
  preview(state) { return { bg: NOTE_COLOURS[state.color] || NOTE_COLOURS.yellow, text: state.text || '' }; },
  mount(body, state, ctx) {
    const COLOURS = NOTE_COLOURS;
    const isNew = state.text == null;
    if (state.text == null) state.text = '';
    if (!state.size) state.size = 28;
    if (!COLOURS[state.color]) state.color = 'yellow';
    if (state.title == null) state.title = !state.text;      // new notes get a title line; old notes stay as they were
    // the title used to be a multiple of the text size: turn it into its own size, looking the same
    if (!state.titleSize) state.titleSize = Math.round(state.size * (state.titleScale || 1.4));
    delete state.titleScale;
    if (!state.list) state.list = 'none';
    if (!Array.isArray(state.checked)) state.checked = [];

    const LIST_NEXT = { none: 'bullets', bullets: 'numbers', numbers: 'check', check: 'none' };
    const LIST_ICON = { none: '☰', bullets: '•', numbers: '1.', check: '☑' };
    const LIST_NAME = { none: 'Plain text', bullets: 'Bullet points', numbers: 'Numbered', check: 'Checklist (tick in class)' };

    body.innerHTML = `
      <div class="note-area">
        <div class="note-view" title="Click to edit"></div>
        <textarea class="note-text" placeholder="Type here…\nThe first line can be a title." spellcheck="true" hidden></textarea>
      </div>
      <div class="note-tools">
        <span class="note-pair">
          <button data-a="title" title="First line as a bold title: on or off">Title</button>
          <button data-a="tsmaller" class="note-tsize" title="Smaller title (the text stays the same)">−</button>
          <button data-a="tbigger" class="note-tsize" title="Bigger title (the text stays the same)">+</button>
        </span>
        <span class="note-pair">
          <span class="note-lbl">Text</span>
          <button data-a="smaller" title="Smaller text (the title stays the same)">−</button>
          <button data-a="bigger" title="Bigger text (the title stays the same)">+</button>
        </span>
        <button data-a="fit" title="Make everything as big as the note allows">⤡ Fit</button>
        <button data-a="list" title="List style"></button>
        <button data-a="center" title="Centre text">≡</button>
        <button data-a="reveal" title="One line at a time: Page Down or the clicker shows the next line, Page Up hides it again">👁</button>
        <span class="note-colours">
          ${Object.entries(COLOURS).map(([k, v]) => `<button class="dot" data-c="${k}" style="background:${v}" title="${k}"></button>`).join('')}
        </span>
      </div>`;
    const area = body.querySelector('.note-area');
    const view = body.querySelector('.note-view');
    const ta = body.querySelector('textarea');
    const listBtn = body.querySelector('[data-a="list"]');
    const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

    function render() {
      const lines = state.text.split('\n');
      let html = '';
      let start = 0;
      if (state.title && lines.length && lines[0].trim()) {
        html += `<div class="nv-title" style="font-size:${state.titleSize / state.size}em">${esc(lines[0])}</div>`;
        start = 1;
      }
      let n = 0, k = 0;
      const total = lines.slice(start).filter(l => l.trim()).length;
      if (state.reveal) state.shown = Math.max(0, Math.min(total, state.shown || 0));
      const items = lines.slice(start).map(line => {
        if (!line.trim()) return '<div class="nv-gap"></div>';
        const hide = state.reveal && k++ >= state.shown;
        return one(line).replace('class="', hide ? 'class="nv-hide ' : 'class="');
      });
      function one(line) {
        const t = esc(state.list === 'none' ? line : line.replace(/^\s*([-*•]|\d+[.)])\s+/, ''));   // in list modes, drop bullets/numbers the teacher typed
        if (state.list === 'bullets') return `<div class="nv-li"><span class="nv-mark">•</span><span>${t}</span></div>`;
        if (state.list === 'numbers') return `<div class="nv-li"><span class="nv-mark">${++n}.</span><span>${t}</span></div>`;
        if (state.list === 'check') {
          const done = state.checked.includes(line.trim());
          return `<div class="nv-li nv-check${done ? ' done' : ''}" data-line="${esc(line.trim())}"><span class="nv-box">${done ? '✓' : ''}</span><span>${t}</span></div>`;
        }
        return `<div class="nv-line">${t}</div>`;
      }
      html += items.join('');
      const rb = body.querySelector('[data-a="reveal"]');
      rb.classList.toggle('on', !!state.reveal);
      rb.textContent = state.reveal ? `👁 ${state.shown}/${total}` : '👁';
      // the clicker / Page Down reveals lines only in one-at-a-time mode (otherwise it's left for the slides)
      body.cbRemote = state.reveal ? {
        next: () => { if (state.shown < total) { state.shown++; ctx.save(); render(); } },
        prev: () => { if (state.shown > 0) { state.shown--; ctx.save(); render(); } }
      } : null;
      view.innerHTML = html || '<div class="nv-empty">Click to type…</div>';
      view.style.fontSize = state.size + 'px';
      view.style.textAlign = state.center ? 'center' : 'left';
      view.classList.toggle('centred', !!state.center);
      if (state.fit) fit();
    }

    // Find the biggest text size that still fits inside the note
    function fit() {
      if (view.hidden) return;
      let lo = 10, hi = 220;
      for (let i = 0; i < 12; i++) {
        const mid = (lo + hi) / 2;
        view.style.fontSize = mid + 'px';
        if (view.scrollHeight <= area.clientHeight && view.scrollWidth <= area.clientWidth + 1) lo = mid; else hi = mid;
      }
      view.style.fontSize = Math.floor(lo) + 'px';
    }

    // − and + carry on from the size you can see: after Fit, keep the fitted sizes and turn Fit off
    function resize(key, step) {
      if (state.fit) {
        const seen = parseFloat(view.style.fontSize) || state.size;
        state.titleSize = Math.round(state.titleSize * seen / state.size);
        state.size = Math.round(seen);
        state.fit = false;
      }
      const max = key === 'titleSize' ? 300 : 220;
      // never jump the wrong way when Fit went past the limits
      state[key] = step > 0 ? Math.max(state[key], Math.min(max, state[key] + step)) : Math.min(state[key], Math.max(12, state[key] + step));
    }

    function apply() {
      body.style.background = COLOURS[state.color];
      ctx.el.style.setProperty('--note-bg', COLOURS[state.color]);
      ta.style.fontSize = state.size + 'px';
      ta.style.textAlign = state.center ? 'center' : 'left';
      listBtn.textContent = LIST_ICON[state.list];
      listBtn.title = 'List style: ' + LIST_NAME[state.list] + ' (click to change)';
      body.querySelector('[data-a="title"]').classList.toggle('on', state.title);
      body.querySelector('[data-a="fit"]').classList.toggle('on', !!state.fit);
      body.querySelectorAll('.note-tsize').forEach(b => { b.hidden = !state.title; });
      render();
    }

    function edit() {
      ta.value = state.text;
      view.hidden = true; ta.hidden = false;
      ta.focus();
    }
    function stopEdit() {
      ta.hidden = true; view.hidden = false;
      render();
    }

    view.addEventListener('click', e => {
      const box = e.target.closest('.nv-check');
      if (box) {
        // tick / untick in front of the class (doesn't open editing)
        const key = box.dataset.line.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
        const i = state.checked.indexOf(key);
        if (i >= 0) state.checked.splice(i, 1); else state.checked.push(key);
        ctx.save(); render();
        return;
      }
      edit();
    });
    ta.addEventListener('input', () => {
      state.text = ta.value;
      // forget ticks for lines that no longer exist
      const lines = new Set(state.text.split('\n').map(l => l.trim()));
      state.checked = state.checked.filter(c => lines.has(c));
      ctx.save();
    });
    ta.addEventListener('blur', stopEdit);
    ta.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); ta.blur(); } });

    // Pressing a button finishes typing, so you see the change straight away
    body.querySelector('.note-tools').addEventListener('mousedown', () => { if (!ta.hidden) ta.blur(); });
    body.querySelector('.note-tools').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (b.dataset.c) state.color = b.dataset.c;
      if (a === 'smaller') resize('size', -4);
      if (a === 'bigger') resize('size', 4);
      if (a === 'fit') state.fit = !state.fit;
      if (a === 'title') state.title = !state.title;
      if (a === 'tsmaller') resize('titleSize', -4);
      if (a === 'tbigger') resize('titleSize', 4);
      if (a === 'list') state.list = LIST_NEXT[state.list];
      if (a === 'reveal') { state.reveal = !state.reveal; state.shown = 0; }
      if (a === 'center') state.center = !state.center;
      ctx.save(); apply();
      if (!ta.hidden) stopEdit();
    });

    // re-fit when the note is resized
    const ro = new ResizeObserver(() => { if (state.fit) fit(); });
    ro.observe(area);

    apply();
    // fonts can finish loading after the note is drawn: fit again then
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (state.fit) fit(); });
    if (isNew) setTimeout(() => { if (document.body.contains(ta)) edit(); }, 50);   // a new note starts in typing mode
    return { destroy() { ro.disconnect(); } };
  }
});
