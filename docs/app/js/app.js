/* ClassBoard app: screen rendering, widget windows, toolbar and menus. */
(function () {
  const S = CB.store;
  const $ = sel => document.querySelector(sel);
  const stage = $('#stage');
  const mounted = new Map(); // widget id -> { el, api }
  let zTop = 1;

  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg, ms) {
    const t = $('#toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, ms || 2800);
  }
  CB.toast = toast;

  /* ---------- Background ---------- */
  function applyBackground(bg) {
    stage.style.background = '';
    if (bg && bg.type === 'image') {
      stage.style.background = `#111 center / cover no-repeat url("${bg.value}")`;
    } else {
      stage.style.background = (bg && bg.value) || '#2a5298';
    }
  }

  /* ---------- Screens ---------- */
  function unmountAll() {
    mounted.forEach(m => {
      try { m.api && m.api.destroy && m.api.destroy(); } catch (e) { console.error(e); }
      m.el.remove();
    });
    mounted.clear();
  }

  function renderScreen() {
    unmountAll();
    const scr = S.current();
    applyBackground(scr.background);
    zTop = 1;
    scr.widgets.forEach(w => { zTop = Math.max(zTop, w.z || 1); });
    scr.widgets.forEach(mountWidget);
    applySolo();
    updateDots();
    renderSelect();
    clearTimeout(snapSoon); snapSoon = setTimeout(takeSnapshot, 2000);   // a fresh thumbnail once it has settled
  }
  let snapSoon = null;

  function renderSelect() {
    $('#className').textContent = S.current().name;
    if (!$('#classPicker').hidden) renderTiles();
  }

  /* ---------- Class tiles ---------- */
  function bgCss(bg) {
    return bg && bg.type === 'image' ? `#111 center / cover no-repeat url("${bg.value}")` : ((bg && bg.value) || '#2a5298');
  }
  /* Thumbnails: a real miniature copy of each class's screen, taken while that class is showing
     (every 30 seconds, when you leave it, and when you open the tiles). Live pictures (camera,
     iPad, slides) can't be copied, so they show as a dark panel with their icon.
     Kept in the browser's file store, so they survive a reload. A class not opened since this
     feature arrived shows the simple layout diagram until it has been on screen. */
  const snaps = {};
  function takeSnapshot() {
    const stage = $('#stage');
    if (!stage.clientWidth || document.visibilityState !== 'visible') return;
    const id = S.data.currentId;
    const c = stage.cloneNode(true);
    c.querySelectorAll('#seasonLayer, .widget.minimised, .clock-settings, .widget-resize, .sl-menu, .vis-controls').forEach(e => e.remove());
    c.querySelectorAll('video, iframe, canvas, object, embed').forEach(el => {
      const w = el.closest('.main-pane') || el.closest('.widget');
      const type = w && [...w.classList].map(k => k.replace(/^widget-/, '')).find(k => CB.widgets[k] && k !== 'main');
      const ph = document.createElement('div');
      ph.className = 'snap-media';
      ph.textContent = type ? CB.widgets[type].icon : '🖥️';
      el.replaceWith(ph);
    });
    c.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    const html = c.innerHTML;
    if (html.length > 500000) return;          // something unusually big: keep the diagram instead
    snaps[id] = { html, w: stage.clientWidth, h: stage.clientHeight, at: Date.now() };
    CB.files.put('snap:' + id, snaps[id]).catch(() => {});
  }
  Promise.all(S.list().map(scr => CB.files.get('snap:' + scr.id).then(v => { if (v && v.html) snaps[scr.id] = v; }).catch(() => {})))
    .then(() => { if (!$('#classPicker').hidden) renderTiles(); });
  setInterval(takeSnapshot, 30000);
  CB.snapshot = takeSnapshot;

  function tilePreview(scr) {
    const p = document.createElement('div');
    p.className = 'tile-preview';
    p.style.aspectRatio = (window.innerWidth / window.innerHeight).toFixed(3);
    p.style.background = bgCss(scr.background);
    const sn = snaps[scr.id];
    if (sn) {
      const inner = document.createElement('div');
      inner.className = 'snap';
      inner.dataset.w = sn.w;
      Object.assign(inner.style, { width: sn.w + 'px', height: sn.h + 'px' });
      inner.innerHTML = sn.html;
      p.appendChild(inner);
      return p;
    }
    scr.widgets.slice().sort((a, b) => (a.z || 1) - (b.z || 1)).forEach(w => {
      const def = CB.widgets[w.type]; if (!def) return;
      const m = document.createElement('div');
      m.className = 'tile-w';
      Object.assign(m.style, { left: w.x * 100 + '%', top: w.y * 100 + '%', width: w.w * 100 + '%', height: w.h * 100 + '%' });
      const pv = def.preview ? def.preview(w.state || {}) : null;
      if (pv && pv.bg) m.style.background = pv.bg;
      m.innerHTML = `<span class="tw-ic">${def.icon}</span>` +
        (pv && pv.text ? `<span class="tw-text">${esc(pv.text)}</span>` : `<span class="tw-label">${esc(def.label)}</span>`);
      p.appendChild(m);
    });
    return p;
  }
  let showArchived = false;
  /* When each class is next taught (only with a timetable): used to put the soonest first.
     Returns { key, label, now } or null. */
  function whenNext(scr) {
    const T = CB.timetable;
    if (!T || !S.data.timetable) return null;
    const cur = T.lessonFor && T.lessonFor(scr.id);
    if (cur) return { key: '0', label: 'Now · until ' + cur.end, now: true };
    const n = T.nextFor && T.nextFor(scr.id);
    if (!n) return null;
    const d = n.daysAhead === 0 ? 'Today' : n.daysAhead === 1 ? 'Tomorrow'
      : n.date.toLocaleDateString('en-GB', n.daysAhead < 7 ? { weekday: 'short' } : { weekday: 'short', day: 'numeric', month: 'short' });
    const away = T.awayOn && T.awayOn(n.date);   // you're away that day: someone covers
    return { key: '1' + String(n.daysAhead).padStart(3, '0') + n.start, label: d + (n.period ? ' · ' + n.period : '') + ' · ' + n.start + (away ? ' · 👤 cover' : '') };
  }
  function makeTile(scr, archived, when) {
    const t = document.createElement('div');
    t.className = 'tile' + (scr.id === S.data.currentId ? ' current' : '') + (archived ? ' archived' : '');
    t.tabIndex = 0;
    t.appendChild(tilePreview(scr));
    if (when) {
      const b = document.createElement('div');
      b.className = 'tile-when' + (when.now ? ' now' : '');
      b.textContent = when.label;
      t.appendChild(b);
    }
    // 📅 the next key date for this class (tests, home learning…), if one is coming up soon
    const kd = !archived && CB.dates && CB.dates.tileBadge(scr);
    if (kd) {
      const b = document.createElement('div');
      b.className = 'tile-date kd-' + kd.level;
      b.textContent = kd.text;
      t.appendChild(b);
    }
    const foot = document.createElement('div');
    foot.className = 'tile-foot';
    foot.innerHTML = `<span class="tile-name">${esc(scr.name)}</span>
      <span class="tile-actions">` + (archived
        ? `<button data-t="restore" title="Restore this class">↩️</button>
           <button data-t="delete" title="Delete for good">🗑️</button>`
        : `<button data-t="rename" title="Rename">✏️</button>
           <button data-t="duplicate" title="Duplicate">📄</button>
           <button data-t="archive" title="Archive (hide it, keep everything)">📦</button>
           <button data-t="delete" title="Delete">🗑️</button>`) + `</span>`;
    t.appendChild(foot);
    t.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) { if (archived) { setArchived([scr], false); switchTo(scr.id); } else switchTo(scr.id); return; }
      const act = b.dataset.t;
      if (act === 'rename') {
        const name = prompt('Rename class:', scr.name);
        if (name && name.trim()) { scr.name = name.trim(); S.saveNow(); renderSelect(); }
      } else if (act === 'duplicate') {
        const name = prompt('Name for the copy:', scr.name + ' (copy)');
        if (name && name.trim()) { const cur = S.data.currentId; S.duplicate(scr.id, name.trim()); S.setCurrent(cur); renderTiles(); }
      } else if (act === 'archive') {
        setArchived([scr], true);
      } else if (act === 'restore') {
        setArchived([scr], false);
      } else if (act === 'delete') {
        deleteClass(scr, archived);
      }
    });
    t.addEventListener('keydown', e => { if (e.key === 'Enter') t.click(); });
    return t;
  }

  // Archive = hide a class (from the tiles, the timetable and auto-switch) but keep all of it.
  function setArchived(list, on) {
    list.forEach(s => { if (on) s.archived = true; else delete s.archived; });
    const changedCurrent = ensureActiveCurrent();
    S.saveNow();
    if (changedCurrent) renderScreen(); else renderSelect();
    if (!$('#classPicker').hidden) renderTiles();
    toast(on ? (list.length === 1 ? `"${list[0].name}" archived.` : `${list.length} classes archived.`)
             : (list.length === 1 ? `"${list[0].name}" restored.` : `${list.length} classes restored.`));
  }
  // The class on screen must not be an archived one. Returns true if it had to change.
  /* Delete a class. ClassBoard always needs one class, so deleting the very last one
     replaces it with a new, empty class (after asking). */
  function deleteClass(scr, archived) {
    const only = S.list().length <= 1;
    const msg = only
      ? `"${scr.name}" is your only class. Delete it and start again with a new, empty class?\n\nThis can't be undone.`
      : `Delete "${scr.name}" for good? This can't be undone.` + (archived ? '' : '\n\nTip: 📦 Archive hides a class but keeps it.');
    if (!confirm(msg)) return;
    const wasCurrent = scr.id === S.data.currentId;
    if (only) { const fresh = S.create('My class'); S.setCurrent(fresh.id); }
    S.remove(scr.id);
    CB.files.del && CB.files.del('snap:' + scr.id).catch(() => {});   // its thumbnail
    if (wasCurrent || only) { ensureActiveCurrent(); renderScreen(); }
    if (!$('#classPicker').hidden) renderTiles();
    toast(`Deleted "${scr.name}".`);
  }

  function ensureActiveCurrent() {
    if (S.current() && !S.current().archived) return false;
    let next = S.list().find(s => !s.archived);
    if (!next) next = S.create('New class');
    S.setCurrent(next.id);
    return true;
  }

  function renderTiles() {
    const grid = $('#cpGrid');
    grid.innerHTML = '';
    if (CB.timetable && CB.timetable.fillNotices) CB.timetable.fillNotices($('#cpNotices'));   // cover reminders, end of year
    const active = S.list().filter(s => !s.archived);
    const archived = S.list().filter(s => s.archived);
    // With a timetable: the class being taught now first, then the soonest next lesson (top left),
    // classes with nothing coming up keep their usual order at the end.
    const when = new Map(active.map(s => [s.id, whenNext(s)]));
    const order = active.map((s, i) => ({ s, i, k: when.get(s.id) ? when.get(s.id).key : '9' }))
      .sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : a.i - b.i));
    order.forEach(({ s }) => grid.appendChild(makeTile(s, false, when.get(s.id))));
    const add = document.createElement('button');
    add.className = 'tile tile-new';
    add.innerHTML = '<span>＋</span>New class';
    add.addEventListener('click', () => {
      const name = prompt('Name for the new class (e.g. 7B Maths):');
      if (name && name.trim()) { S.create(name.trim()); closePicker(); renderScreen(); }
    });
    grid.appendChild(add);

    $('#cpArchiveAll').hidden = !active.length;
    const sec = $('#cpArchived');
    sec.hidden = !archived.length;
    $('#cpArchivedToggle').textContent = (showArchived ? '▾' : '▸') + ` 📦 Archived classes (${archived.length})`;
    const ag = $('#cpArchivedGrid');
    ag.innerHTML = '';
    ag.hidden = $('#cpRestoreAll').hidden = !showArchived;
    if (showArchived) {
      // grouped: classes you archived yourself, then each past school year (newest first)
      const years = [...new Set(archived.map(s => s.archivedYear || ''))].sort((a, b) => (a === '' ? -1 : b === '' ? 1 : b.localeCompare(a)));
      years.forEach(y => {
        const list = archived.filter(s => (s.archivedYear || '') === y);
        if (years.length > 1 || y) {
          const h = document.createElement('div');
          h.className = 'cp-year';
          h.innerHTML = `<b>${y ? esc(y) + ' school year' : 'Archived by you'}</b> <small>${list.length} class${list.length > 1 ? 'es' : ''}</small>` +
            (y ? ` <button class="cp-pill cp-delyear">🗑 Delete all ${esc(y)}</button>` : '');
          const del = h.querySelector('.cp-delyear');
          if (del) del.addEventListener('click', () => {
            if (!confirm(`Delete all ${list.length} classes from ${y} for good? This can't be undone.\n\n(Export a backup first if you might want them.)`)) return;
            list.forEach(s => { S.remove(s.id); CB.files.del && CB.files.del('snap:' + s.id).catch(() => {}); });
            S.saveNow(); renderTiles(); toast(`Deleted the ${y} classes.`);
          });
          ag.appendChild(h);
        }
        list.forEach(scr => ag.appendChild(makeTile(scr, true)));
      });
    }
    requestAnimationFrame(fitSnaps);
  }
  function fitSnaps() {
    document.querySelectorAll('#classPicker .snap').forEach(sn => {
      const w = sn.parentElement.clientWidth;
      if (w) sn.style.transform = `scale(${w / +sn.dataset.w})`;
    });
  }
  window.addEventListener('resize', () => { if (!$('#classPicker').hidden) fitSnaps(); });
  function openPicker() { closePopovers(); takeSnapshot(); renderTiles(); $('#classPicker').hidden = false; }
  function closePicker() { $('#classPicker').hidden = true; }
  function switchTo(id) {
    closePicker();
    if (id !== S.data.currentId) { takeSnapshot(); S.saveNow(); S.setCurrent(id); renderScreen(); }
  }

  /* ---------- Widgets ---------- */
  function place(el, rec) {
    el.style.left = rec.x * 100 + '%';
    el.style.top = rec.y * 100 + '%';
    el.style.width = rec.w * 100 + '%';
    el.style.height = rec.h * 100 + '%';
    el.style.zIndex = rec.z || 1;
  }

  /* ---------- ? Help for each widget ---------- */
  // A widget type, or a topic from CB.helpTopics (classes, timetable, background, more, basics)
  function openHelp(type) {
    const topic = (CB.helpTopics || {})[type];
    const def = CB.widgets[type] || { icon: '', label: topic ? topic.title : 'Help' };
    const h = topic || (CB.help || {})[type] || {};
    const list = arr => (arr && arr.length ? `<ul>${arr.map(x => `<li>${x}</li>`).join('')}</ul>` : '');
    $('#helpTitle').textContent = topic ? topic.title : `${def.icon} ${def.label}`;
    $('#helpBody').innerHTML =
      (h.what ? `<p class="help-what">${h.what}</p>` : '') +
      (h.how ? `<h3>How to use it</h3>${list(h.how)}` : '') +
      (h.more ? `<h3>More it can do</h3>${list(h.more)}` : '') +
      (h.tips ? `<h3>Tips</h3>${list(h.tips)}` : '') +
      (topic ? '' : `<h3>Every widget</h3>${list(CB.helpCommon)}`);
    $('#helpPanel').hidden = false;
  }
  CB.openHelp = openHelp;
  if ($('#cbVersion')) $('#cbVersion').textContent = 'ClassBoard ' + CB.VERSION;
  // any element with data-help="topic" opens that help (the ? on panels and menus)
  document.addEventListener('click', e => {
    const q = e.target.closest('[data-help]');
    if (!q) return;
    e.preventDefault(); e.stopPropagation();
    closePopovers();
    openHelp(q.dataset.help);
  }, true);
  $('#helpClose').addEventListener('click', () => { $('#helpPanel').hidden = true; });
  $('#helpPanel').addEventListener('click', e => { if (e.target.id === 'helpPanel') $('#helpPanel').hidden = true; });
  // Esc closes only the help, not the panel underneath it (runs first, in the capture phase)
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('#helpPanel').hidden) { $('#helpPanel').hidden = true; e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);

  function mountWidget(rec) {
    const def = CB.widgets[rec.type];
    if (!def) return;
    const el = document.createElement('div');
    el.className = 'widget widget-' + rec.type;
    el.dataset.id = rec.id;
    el.addEventListener('pointerdown', () => { lastActive = rec.id; }, true);   // the clicker follows the widget you last touched
    el.innerHTML =
      `<div class="widget-head">
         <span class="widget-title">${def.icon} ${esc(def.label)}</span>
         <span class="widget-actions">
           <button class="w-help" title="Help: what this does and how to use it">?</button>
           <button class="w-min" title="Hide (keeps running). Click its toolbar icon to bring it back">–</button>
           <button class="w-solo" title="Show only this widget (hides everything else). Click again or press Backspace to go back.">◉</button>
           <button class="w-max" title="Make big: fills the board, other widgets stay on top. Click again or press Backspace to go back (or double-click a video).">⤢</button>
           <button class="w-close" title="Remove">✕</button>
         </span>
       </div>
       <div class="widget-body"></div>
       <div class="widget-resize" title="Drag to resize"></div>`;
    place(el, rec);
    stage.appendChild(el);

    rec.state = rec.state || {};
    const body = el.querySelector('.widget-body');
    let api = {};
    try {
      api = def.mount(body, rec.state, { save: () => S.save(), toast, el }) || {};
    } catch (e) {
      console.error(e);
      body.textContent = 'This widget failed to load.';
    }
    mounted.set(rec.id, { el, api });

    el.addEventListener('pointerdown', () => bringToFront(el, rec));
    setupDrag(el.querySelector('.widget-head'), el, rec);
    setupResize(el.querySelector('.widget-resize'), el, rec);
    el.querySelector('.w-close').addEventListener('click', () => removeWidget(rec.id));
    if (rec.max) el.classList.add('maximised');
    el.querySelector('.w-max').addEventListener('click', () => toggleMax(rec));
    el.querySelector('.w-solo').addEventListener('click', () => toggleSolo(rec));
    el.querySelector('.w-help').addEventListener('click', e => { e.stopPropagation(); openHelp(rec.type); });
    el.querySelector('.w-min').addEventListener('click', () => setMinimised(rec, true));
    if (rec.min) el.classList.add('minimised');
    if (rec.solo) el.classList.add('solo');
    el.addEventListener('dblclick', e => { if (e.target.tagName === 'VIDEO') toggleMax(rec); });
  }

  // Fill the screen. The filled widget sits *behind* the others, so a timer or
  // note can stay on top of a full-screen visualiser or iPad feed. Remembered per class.
  // "Show only this": one widget fills the screen and everything else (other widgets,
  // toolbar) is hidden. Remembered per class, so a DINT can open this way.
  function toggleSolo(rec, force) {
    const on = force != null ? force : !rec.solo;
    S.current().widgets.forEach(w => {
      const want = w === rec ? on : false;
      w.solo = want;
      const m = mounted.get(w.id);
      if (m) m.el.classList.toggle('solo', want);
    });
    applySolo();
    S.save();
    if (on) toast('Showing only this. Press Backspace, or ◉ at the top edge, to bring everything back.');
  }
  function applySolo() {
    document.body.classList.toggle('solo-mode', S.current().widgets.some(w => w.solo));
  }

  function toggleMax(rec, force) {
    const on = force != null ? force : !rec.max;
    S.current().widgets.forEach(w => {
      const want = w === rec ? on : (on ? false : !!w.max);
      if (!!w.max !== want) {
        w.max = want;
        const m = mounted.get(w.id);
        if (m) m.el.classList.toggle('maximised', want);
      }
    });
    S.save();
  }

  function bringToFront(el, rec) {
    if ((rec.z || 1) >= zTop && zTop > 1) return;
    rec.z = ++zTop;
    el.style.zIndex = rec.z;
    S.save();
  }

  function setupDrag(handle, el, rec) {
    handle.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('button,input,select') || (el.classList.contains('maximised') || el.classList.contains('solo'))) return;
      e.preventDefault();
      const r = stage.getBoundingClientRect();
      const sx = e.clientX, sy = e.clientY, ox = rec.x, oy = rec.y;
      handle.setPointerCapture(e.pointerId);
      el.classList.add('dragging');
      const move = ev => {
        rec.x = clamp(ox + (ev.clientX - sx) / r.width, 0, 1 - rec.w);
        rec.y = clamp(oy + (ev.clientY - sy) / r.height, 0, 1 - rec.h);
        place(el, rec);
      };
      const up = () => {
        handle.removeEventListener('pointermove', move);
        handle.removeEventListener('pointerup', up);
        handle.removeEventListener('pointercancel', up);
        el.classList.remove('dragging');
        S.save();
      };
      handle.addEventListener('pointermove', move);
      handle.addEventListener('pointerup', up);
      handle.addEventListener('pointercancel', up);
    });
  }

  function setupResize(handle, el, rec) {
    handle.addEventListener('pointerdown', e => {
      if (e.button !== 0 || (el.classList.contains('maximised') || el.classList.contains('solo'))) return;
      e.preventDefault(); e.stopPropagation();
      const r = stage.getBoundingClientRect();
      const sx = e.clientX, sy = e.clientY, ow = rec.w, oh = rec.h;
      const ms = (CB.widgets[rec.type] && CB.widgets[rec.type].minSize) || { w: 180, h: 130 };
      const minW = ms.w / r.width, minH = ms.h / r.height;
      handle.setPointerCapture(e.pointerId);
      const move = ev => {
        rec.w = clamp(ow + (ev.clientX - sx) / r.width, minW, 1 - rec.x);
        rec.h = clamp(oh + (ev.clientY - sy) / r.height, minH, 1 - rec.y);
        place(el, rec);
      };
      const up = () => {
        handle.removeEventListener('pointermove', move);
        handle.removeEventListener('pointerup', up);
        handle.removeEventListener('pointercancel', up);
        S.save();
      };
      handle.addEventListener('pointermove', move);
      handle.addEventListener('pointerup', up);
      handle.addEventListener('pointercancel', up);
    });
  }

  function addWidget(type) {
    const def = CB.widgets[type];
    const scr = S.current();
    const w = def.size.w, h = def.size.h;
    // Pick the spot that overlaps least with widgets already on screen.
    const overlap = (x, y) => scr.widgets.reduce((sum, o) =>
      sum + Math.max(0, Math.min(x + w, o.x + o.w) - Math.max(x, o.x)) *
            Math.max(0, Math.min(y + h, o.y + o.h) - Math.max(y, o.y)), 0);
    let best = null;
    for (let gy = 0; gy <= 4; gy++) {
      for (let gx = 0; gx <= 4; gx++) {
        const x = 0.02 + (0.96 - w) * gx / 4, y = 0.02 + (0.86 - h) * gy / 4;
        const score = overlap(x, y) + Math.hypot(x + w / 2 - 0.5, y + h / 2 - 0.45) * 0.001;
        if (!best || score < best.score) best = { x, y, score };
      }
    }
    if (def.pos) best = { x: def.pos.x, y: def.pos.y };   // e.g. the Lesson bar always starts at the left edge
    const rec = {
      id: S.uid(), type,
      x: clamp(best.x, 0, 1 - w), y: clamp(best.y, 0, 1 - h),
      w, h, z: ++zTop, state: {}
    };
    scr.widgets.push(rec);
    mountWidget(rec);
    updateDots();
    S.save();
  }

  function removeWidget(id) {
    const scr = S.current();
    const m = mounted.get(id);
    if (m) {
      try { m.api && m.api.destroy && m.api.destroy(); } catch (e) { console.error(e); }
      m.el.remove();
      mounted.delete(id);
    }
    scr.widgets = scr.widgets.filter(w => w.id !== id);
    updateDots();
    S.save();
  }

  /* ---------- Toolbar ---------- */
  // Each teacher chooses what is always in the toolbar (➕ More → 📌 Choose your toolbar), saved in
  // settings.toolbar as a list of widget types and actions, in order. The other tools are in ➕ More, and
  // appear in the toolbar (with their dots) only while the class has one, so you can hide or show it.
  const PIN_DEFAULT = ['main', 'clock', 'timer', 'lessonbar'];
  // things that aren't widgets but can be in the toolbar too
  const ACTIONS = {
    teacher: { icon: '🧑‍🏫', label: 'Teacher view', title: 'Your lesson plan and private notes, on your own screen', run: () => $('#teacherBtn').click() },
    timetable: { icon: '🗓️', label: 'Timetable', title: 'Your timetable', run: () => { closePopovers(); CB.timetable.open(); } },
    eyes: { icon: '👀', label: 'Eyes on me', title: 'Black out the board (B)', run: () => $('#eyesBtn').click() },
    background: { icon: '🎨', label: 'Background', title: 'Background and themes', run: () => openPopover($('#bgPanel'), $('#moreBtn')) }
  };
  const pinnable = t => !!ACTIONS[t] || !!(CB.widgets[t] && CB.widgets[t].toolbar === undefined);
  const pins = () => { const s = S.data.settings || {}; return (Array.isArray(s.toolbar) ? s.toolbar : PIN_DEFAULT).filter(pinnable); };
  const setPins = list => { S.data.settings = S.data.settings || {}; if (list) S.data.settings.toolbar = list; else delete S.data.settings.toolbar; S.save(); renderToolbar(); renderMore(); };
  const wb = $('#widgetButtons');

  function toolButton(type) {
    const def = CB.widgets[type];
    const b = document.createElement('button');
    b.className = 'tb-btn';
    b.dataset.type = type;
    b.innerHTML = `<span class="ic">${def.icon}</span><span>${esc(def.label)}</span><span class="tb-dots"></span>` +
      `<span class="tb-add" title="Add another ${esc(def.label)}">+</span>`;
    b.addEventListener('click', e => {
      const mine = S.current().widgets.filter(w => w.type === type);
      // like a taskbar: the "+" (or Shift+click, or nothing open yet) adds one;
      // otherwise a click hides the open ones, or brings back the hidden ones
      if (e.target.closest('.tb-add') || e.shiftKey || !mine.length) { addWidget(type); return; }
      const anyHidden = mine.some(w => w.min);
      mine.forEach(w => setMinimised(w, !anyHidden));
      if (anyHidden) { const top = mine[mine.length - 1]; const m = mounted.get(top.id); if (m) bringToFront(m.el, top); }
    });
    return b;
  }
  function actionButton(id) {
    const a = ACTIONS[id], b = document.createElement('button');
    b.className = 'tb-btn'; b.dataset.action = id; b.title = a.title;
    b.innerHTML = `<span class="ic">${a.icon}</span><span>${esc(a.label)}</span>`;
    b.addEventListener('click', a.run);
    return b;
  }
  function renderToolbar() {
    const p = pins();
    wb.innerHTML = '';
    p.forEach(t => wb.appendChild(ACTIONS[t] ? actionButton(t) : toolButton(t)));
    Object.keys(CB.widgets).filter(t => !p.includes(t)).forEach(t => wb.appendChild(toolButton(t)));
    updateDots();
  }
  // too many tools for the screen: icons only (hover for the names)
  function fitToolbar() {
    const bar = $('#toolbar'); bar.classList.remove('tight');
    if (bar.scrollWidth > bar.clientWidth + 1) bar.classList.add('tight');
  }
  window.addEventListener('resize', fitToolbar);

  // Dots under each toolbar icon: one per widget of that kind on this screen.
  // Filled = showing, hollow = hidden (still running).
  function updateDots() {
    const pinned = pins();
    wb.querySelectorAll('.tb-btn[data-type]').forEach(b => {
      const type = b.dataset.type, def = CB.widgets[type];
      const mine = S.current().widgets.filter(w => w.type === type);
      b.querySelector('.tb-dots').innerHTML = mine.slice(0, 3).map(w => `<i class="${w.min ? 'hid' : ''}"></i>`).join('');
      b.classList.toggle('has', mine.length > 0);
      // Visualiser, Screen share and Slides now live in the Main screen's tabs. Their own icons only
      // show for a class that still has one of these widgets, so you can bring a hidden one back.
      b.hidden = def.toolbar === 'never' || (!pinned.includes(type) && !mine.length);
      b.title = !mine.length ? 'Add ' + def.label
        : mine.some(w => w.min) ? `Show ${def.label} (hidden but running). Shift+click or + to add another.`
        : `Hide ${def.label} (keeps running). Shift+click or + to add another.`;
    });
    fitToolbar();
  }

  // ➕ More: the tools that aren't in the toolbar, in sections. 📌 Choose your toolbar shows them all,
  // numbered in toolbar order; a click puts one in or takes it out.
  let choosing = false;
  const SECTIONS = [
    { id: 'moreGrid', test: d => !d.group },
    { id: 'moreCards', test: d => d.group === 'cards' },
    { id: 'moreQuiet', test: d => d.group === 'quiet' },
    { id: 'moreGames', test: d => d.group === 'games' }
  ];
  function moreItem(type, p) {
    const def = ACTIONS[type] || CB.widgets[type], at = p.indexOf(type);
    const b = document.createElement('button');
    b.className = 'more-item' + (choosing && at >= 0 ? ' pinned' : '');
    b.dataset.tool = type;
    b.innerHTML = `<span class="ic">${def.icon}</span><span>${esc(def.label)}</span>` + (choosing && at >= 0 ? `<i class="more-pin">${at + 1}</i>` : '');
    if (choosing) {
      b.title = at >= 0 ? 'Take it off the toolbar' : 'Put it on the toolbar';
      b.addEventListener('click', () => setPins(at >= 0 ? p.filter(t => t !== type) : [...p, type]));
    } else b.addEventListener('click', () => { closePopovers(); addWidget(type); });
    return b;
  }
  function renderMore() {
    const p = pins(), menu = $('#moreMenu');
    const types = [...new Set([...PIN_DEFAULT, ...Object.keys(CB.widgets)])].filter(t => CB.widgets[t] && CB.widgets[t].toolbar === undefined && (choosing || !p.includes(t)) &&
      (!CB.widgets[t].available || CB.widgets[t].available()));
    SECTIONS.forEach(sec => {
      const g = $('#' + sec.id), list = types.filter(t => sec.test(CB.widgets[t]));
      g.replaceChildren(...list.map(t => moreItem(t, p)));
      g.hidden = !list.length;
      const h = g.previousElementSibling;
      if (h && h.classList.contains('more-head')) h.hidden = !list.length;
    });
    $('#moreActions').replaceChildren(...(choosing ? Object.keys(ACTIONS).map(t => moreItem(t, p)) : []));
    menu.classList.toggle('choosing', choosing);
    if (choosing) $('#moreFold').open = true;
    $('#moreTitle').textContent = choosing ? 'Choose your toolbar' : 'Add to the screen';
    $('#pinBtn').textContent = choosing ? '✓ Done' : '📌 Choose your toolbar…';
    if (!menu.hidden) menu.style.left = clamp(parseFloat(menu.style.left) || 8, 8, Math.max(8, window.innerWidth - menu.offsetWidth - 8)) + 'px';
  }
  $('#pinBtn').addEventListener('click', () => { choosing = !choosing; if (!choosing) $('#moreFold').open = false; renderMore(); });
  $('#pinReset').addEventListener('click', () => setPins(null));
  $('#packsBtn').addEventListener('click', () => { closePopovers(); CB.packs.open(); });
  // a subject pack was added or removed: the widgets that use packs start again with the new content
  let packsLoaded = false;
  document.addEventListener('cb:packs', () => {
    renderMore();
    if (packsLoaded) S.current().widgets.filter(w => (CB.widgets[w.type] || {}).usesPacks).forEach(rec => {
      const m = mounted.get(rec.id);
      if (m) { try { m.api && m.api.destroy && m.api.destroy(); } catch (e) { console.error(e); } m.el.remove(); mounted.delete(rec.id); }
      mountWidget(rec);
    });
    packsLoaded = true;
  });
  renderToolbar();
  renderMore();

  // Hide a widget without stopping it (e.g. music keeps playing)
  function setMinimised(rec, on) {
    rec.min = !!on;
    if (on && rec.solo) toggleSolo(rec, false);
    const m = mounted.get(rec.id);
    if (m) m.el.classList.toggle('minimised', rec.min);
    updateDots();
    S.save();
  }


  $('#classBtn').addEventListener('click', () => ($('#classPicker').hidden ? openPicker() : closePicker()));
  $('#cpClose').addEventListener('click', closePicker);
  $('#cpTimetable').addEventListener('click', () => { closePicker(); CB.timetable.open(); });
  $('#cpArchivedToggle').addEventListener('click', () => { showArchived = !showArchived; renderTiles(); });
  $('#cpRestoreAll').addEventListener('click', () => {
    const arch = S.list().filter(s => s.archived);
    if (arch.length && confirm(`Restore all ${arch.length} archived classes?`)) setArchived(arch, false);
  });
  $('#cpArchiveAll').addEventListener('click', () => {
    const act = S.list().filter(s => !s.archived);
    if (!confirm(`Archive all ${act.length} classes shown here?\n\nThey'll be hidden (from the tiles, timetable and auto-switch) but kept with everything in them. ` +
      `You can restore them any time from "Archived classes" at the bottom.`)) return;
    const name = prompt('Name for your first new class (you can add more after):', 'New class');
    if (name === null) return;
    const fresh = S.create((name || 'New class').trim() || 'New class');
    act.forEach(s => { s.archived = true; });
    S.setCurrent(fresh.id); S.saveNow();
    renderScreen(); renderTiles();
    toast(`${act.length} classes archived.`);
  });
  $('#classPicker').addEventListener('click', e => { if (e.target.id === 'classPicker') closePicker(); });

  /* Popovers */
  function openPopover(pop, btn) {
    const wasOpen = !pop.hidden;
    closePopovers();
    if (wasOpen) return;
    pop.hidden = false;
    const r = btn.getBoundingClientRect();
    const left = clamp(r.left, 8, window.innerWidth - pop.offsetWidth - 8);
    pop.style.left = left + 'px';
    pop.style.bottom = (window.innerHeight - r.top + 10) + 'px';
  }
  function closePopovers() { document.querySelectorAll('.popover').forEach(p => { p.hidden = true; }); }
  document.addEventListener('pointerdown', e => {
    if (!e.target.closest('.popover, #manageBtn, #moreBtn')) closePopovers();
  });

  $('#manageBtn').addEventListener('click', e => openPopover($('#manageMenu'), e.currentTarget));
  $('#moreBtn').addEventListener('click', e => { choosing = false; $('#moreFold').open = false; renderMore(); openPopover($('#moreMenu'), e.currentTarget); });
  $('#bgBtn').addEventListener('click', () => openPopover($('#bgPanel'), $('#moreBtn')));

  // the ⋯ menu's timetable switch shows the current state (only with a timetable imported)
  function ttModeLabel() {
    const b = $('#ttModeBtn'); if (!b || !CB.timetable) return;
    b.hidden = !S.data.timetable;
    b.textContent = { on: '🗓️ Timetable: on (click: off today)', today: '⏸ Timetable: off today (click: off)', off: '⏸ Timetable: off (click: on)' }[CB.timetable.mode()];
  }
  $('#manageBtn').addEventListener('click', ttModeLabel, true);
  $('#manageMenu').addEventListener('click', e => {
    const act = e.target.closest('button') && e.target.closest('button').dataset.act;
    if (!act) return;
    closePopovers();
    const cur = S.current();
    if (act === 'new') {
      const name = prompt('Name for the new class (e.g. 7B Maths):');
      if (name && name.trim()) { S.create(name.trim()); renderScreen(); }
    } else if (act === 'rename') {
      const name = prompt('Rename class:', cur.name);
      if (name && name.trim()) { cur.name = name.trim(); S.saveNow(); renderSelect(); }
    } else if (act === 'duplicate') {
      const name = prompt('Name for the copy:', cur.name + ' (copy)');
      if (name && name.trim()) { S.duplicate(cur.id, name.trim()); renderScreen(); }
    } else if (act === 'copyboard') {
      copyBoardInto(cur);
    } else if (act === 'timetable') {
      CB.timetable.open();
    } else if (act === 'ttmode') {
      const m = CB.timetable.mode();
      CB.timetable.setMode({ on: 'today', today: 'off', off: 'on' }[m]);
    } else if (act === 'clear') {
      if (confirm(`Remove all widgets from "${cur.name}"?`)) {
        unmountAll(); cur.widgets = []; S.saveNow(); updateDots(); applySolo();
      }
    } else if (act === 'delete') {
      deleteClass(cur, false);
    } else if (act === 'feedback') {
      window.open(CB.FEEDBACK_URL, '_blank', 'noopener');
    } else if (act === 'export') {
      exportBackup();
    } else if (act === 'import') {
      $('#importFile').click();
    }
  });

  /* Copy another class's board (background and widgets) into this one, e.g. last year's set-up
     for a class whose name changed (10CM → 11CM). */
  async function copyBoardInto(cur) {
    const others = S.list().filter(s => s.id !== cur.id);
    if (!others.length) { toast('There are no other classes to copy from.'); return; }
    const opt = s => `<option value="${esc(s.id)}">${esc(s.name)}${s.archived ? ' (archived' + (s.archivedYear ? ', ' + esc(s.archivedYear) : '') + ')' : ''}</option>`;
    const box = await CB.modal(`Copy a board into "${cur.name}"`, `
      <p>Copy the background and widgets (notes, timers, lesson bar…) from another class. Key dates are not copied.</p>
      <label class="md-row">From <select class="md-from">${others.filter(s => !s.archived).map(opt).join('')}${others.some(s => s.archived) ? '<optgroup label="Archived">' + others.filter(s => s.archived).map(opt).join('') + '</optgroup>' : ''}</select></label>
      ${cur.widgets.length ? `<p class="md-warn">"${esc(cur.name)}" already has ${cur.widgets.length} widget${cur.widgets.length > 1 ? 's' : ''}: they will be replaced.</p>` : ''}`, 'Copy');
    if (!box) return;
    const src = S.data.screens[box.querySelector('.md-from').value]; if (!src) return;
    const copy = JSON.parse(JSON.stringify(src));
    unmountAll();
    cur.background = copy.background;
    cur.widgets = copy.widgets.map(w => Object.assign(w, { id: Math.random().toString(36).slice(2, 10) }));
    S.saveNow(); renderScreen();
    toast(`Copied the board from "${src.name}".`);
  }

  /* A small dialog: resolves with the dialog element (to read its inputs) on OK, or null */
  CB.modal = function (title, html, okLabel) {
    return new Promise(resolve => {
      const m = document.createElement('div');
      m.className = 'cb-modal';
      m.innerHTML = `<div class="cb-modal-box" role="dialog" aria-label="${esc(title)}"><h3>${esc(title)}</h3><div class="cb-modal-body">${html}</div>
        <div class="cb-modal-row"><span></span><button class="md-cancel">Cancel</button><button class="md-ok">${esc(okLabel || 'OK')}</button></div></div>`;
      const done = v => { m.remove(); document.removeEventListener('keydown', key, true); resolve(v); };
      const key = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); done(null); } };
      m.querySelector('.md-cancel').addEventListener('click', () => done(null));
      m.querySelector('.md-ok').addEventListener('click', () => done(m));
      m.addEventListener('click', e => { if (e.target === m) done(null); });
      document.addEventListener('keydown', key, true);
      document.body.appendChild(m);
      setTimeout(() => m.querySelector('.md-ok').focus(), 0);
    });
  };

  $('#importFile').addEventListener('change', e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (!confirm('Importing replaces all your current classes with the ones in the backup. Continue?')) return;
    toast('Importing…');
    f.text().then(async t => {
      try {
        const d = JSON.parse(t);
        if (d && d.format === 'classboard-backup') {
          // full backup: classes, timetable, settings AND the stored files (PDFs, sounds, thumbnails)
          let n = 0;
          for (const x of d.files || []) {
            try {
              const v = x.json !== undefined ? x.json : dataUrlToBlob(x.data, x.name);
              await CB.files.put(x.key, v); n++;
            } catch (err) { console.error('Could not restore', x.key, err); }
          }
          S.importJSON(JSON.stringify(d.data));
          location.reload();   // start fresh, so every widget and thumbnail loads from the restored data
          return;
        }
        S.importJSON(t); renderScreen(); toast('Backup imported (an older backup: PDFs and sounds were not in it).');
      } catch (err) { console.error(err); toast('That file is not a valid ClassBoard backup.'); }
    });
  });

  function dataUrlToBlob(url, name) {
    const [head, b64] = url.split(',');
    const type = (head.match(/data:([^;]*)/) || [])[1] || 'application/octet-stream';
    const bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return name ? new File([bytes], name, { type }) : new Blob([bytes], { type });
  }

  /* Export backup: ONE file with everything, so you can move to another laptop or browser:
     classes and their layouts, backgrounds, notes, timetable, settings, and the files kept in
     the browser (slide PDFs, sound files, tile thumbnails). */
  async function exportBackup() {
    S.saveNow();
    toast('Making the backup…');
    const toDataUrl = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(blob); });
    const files = [];
    try {
      for (const key of await CB.files.keys()) {
        const v = await CB.files.get(key);
        if (v instanceof Blob) files.push({ key, name: v.name || '', data: await toDataUrl(v) });
        else if (v !== undefined) files.push({ key, json: v });
      }
    } catch (err) { console.error(err); toast('Could not read the stored files; the backup has your classes only.'); }
    const backup = { format: 'classboard-backup', version: 2, made: new Date().toISOString(), data: JSON.parse(S.exportJSON()), files };
    const d = new Date().toISOString().slice(0, 10);
    const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
    CB.download(`classboard-backup-${d}.json`, blob);
    const mb = blob.size / 1048576;
    toast(`Backup saved: ${S.list().length} classes, ${files.filter(f => !String(f.key).startsWith('snap:')).length} files (${mb < 1 ? '<1' : mb.toFixed(0)} MB).`);
  }

  /* Background panel */
  const PRESETS = [
    'linear-gradient(135deg,#1e3c72,#2a5298)',
    'linear-gradient(135deg,#0f766e,#34d399)',
    'linear-gradient(135deg,#f7971e,#ffd200)',
    'linear-gradient(135deg,#654ea3,#eaafc8)',
    'linear-gradient(135deg,#ee9ca7,#ffdde1)',
    'linear-gradient(135deg,#c2e9fb,#a1c4fd)',
    'linear-gradient(135deg,#232526,#414345)',
    'linear-gradient(160deg,#0b132b,#3a506b)',
    '#f5f1e8', '#ffffff', '#1f2937', '#14532d'
  ];
  const sw = $('#bgSwatches');
  PRESETS.forEach(v => {
    const b = document.createElement('button');
    b.className = 'swatch';
    b.style.background = v;
    b.addEventListener('click', () => setBackground({ type: 'color', value: v }));
    sw.appendChild(b);
  });
  // Built-in pictures (drawn in code, in media/backgrounds). Saved as a path, so they don't fill up storage.
  const PICTURES = ['Calm sea', 'Misty hills', 'Soft clouds', 'Snowy night', 'Winter dawn', 'Fairy lights', 'Pine and snowflakes',
    'Spring meadow', 'Cherry blossom', 'Summer beach', 'Sunny sky', 'Autumn woods', 'Golden hour'];
  const pics = $('#bgPics');
  PICTURES.forEach(name => {
    const path = `media/backgrounds/${name}.jpg`;
    const b = document.createElement('button');
    b.className = 'swatch swatch-pic';
    b.title = name;
    b.style.backgroundImage = `url("${path}")`;
    b.addEventListener('click', () => setBackground({ type: 'image', value: path }));
    pics.appendChild(b);
  });
  $('#bgColor').addEventListener('input', e => setBackground({ type: 'color', value: e.target.value }));
  $('#bgImage').addEventListener('change', e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (f) setImageBackground(f);
  });

  function setImageBackground(file) {
    shrinkImage(file, 1920, 0.82).then(url => {
      const prev = S.current().background;
      S.current().background = { type: 'image', value: url };
      if (!S.saveNow()) { S.current().background = prev; S.saveNow(); return; }
      applyBackground(S.current().background);
      closePopovers();
      toast('Background changed for ' + S.current().name + '.');
    }).catch(() => toast('Could not read that image.'));
  }

  // Paste a copied picture (Ctrl+V) to use it as this class's background
  document.addEventListener('paste', e => {
    const t = e.target;
    if (t.closest && t.closest('input, textarea, [contenteditable="true"]')) return;
    const item = [...(e.clipboardData ? e.clipboardData.items : [])].find(i => i.type.startsWith('image/'));
    if (!item) return;
    e.preventDefault();
    setImageBackground(item.getAsFile());
  });

  function setBackground(bg) {
    S.current().background = bg;
    applyBackground(bg);
    S.save();
  }

  // Resize uploaded images so they fit in browser storage.
  function shrinkImage(file, maxSide, quality) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(); };
      img.src = url;
    });
  }

  /* Full screen and toolbar visibility */
  // F still switches the browser's full screen on and off (there's no toolbar button for it any more:
  // ◉ and ⤢ on a widget already go full screen).
  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => toast('Full screen is not available here.'));
  }
  // ClassBoard covers the whole monitor (no tabs or address bar) by itself on your first click
  // after opening it. Browsers only allow full screen after a click or key press, hence "first click".
  // Turn this off in ➕ More. F still switches full screen off and on.
  const autoFull = () => (S.data.settings || {}).autoFull !== false;
  function firstClickFullscreen(e) {
    document.removeEventListener('pointerdown', firstClickFullscreen, true);
    if (!autoFull() || document.fullscreenElement || !document.documentElement.requestFullscreen) return;
    if (e.target.closest && e.target.closest('input[type=file], .file-btn')) return;   // don't get in the way of a file picker
    if (e.target.closest && e.target.closest('[data-a=full]')) return;   // the slides' own Full screen button does it
    document.documentElement.requestFullscreen().catch(() => {});
  }
  document.addEventListener('pointerdown', firstClickFullscreen, true);
  const fullBtn = $('#autoFullBtn');
  const showAutoFull = () => { fullBtn.querySelector('span:last-child').textContent = 'Full screen on first click: ' + (autoFull() ? 'on' : 'off'); fullBtn.classList.toggle('on', autoFull()); };
  fullBtn.addEventListener('click', () => {
    S.data.settings = S.data.settings || {};
    S.data.settings.autoFull = !autoFull(); S.saveNow(); showAutoFull();
    toast(autoFull() ? 'ClassBoard will go full screen on your first click each time you open it.' : 'ClassBoard will stay in the browser window. Press F for full screen.');
  });
  showAutoFull();

  const toggleToolbar = () => { document.body.classList.toggle('toolbar-hidden'); closePopovers(); };
  $('#hideBtn').addEventListener('click', toggleToolbar);
  $('#showBtn').addEventListener('click', toggleToolbar);

  document.addEventListener('keydown', e => {
    const t = e.target;
    const typing = t.closest && t.closest('input, textarea, select, [contenteditable="true"]');
    // Backspace brings back the normal layout after ◉ or ⤢.
    const undoBig = () => {
      const so = S.current().widgets.find(w => w.solo);
      if (so) { toggleSolo(so, false); return true; }
      const mx = S.current().widgets.find(w => w.max);
      if (mx) { toggleMax(mx, false); return true; }
      return false;
    };
    // Esc no longer undoes ◉/⤢ (Backspace does): presenter remotes send Esc from their "start show" button
    if (e.key === 'Escape') { closePopovers(); closePicker(); }
    if (e.key === 'Backspace' && !typing && undoBig()) { e.preventDefault(); return; }
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'h' || e.key === 'H') toggleToolbar();
    if (e.key === 'f' || e.key === 'F') toggleFullscreen();
    if (e.key === 'c' || e.key === 'C') ($('#classPicker').hidden ? openPicker() : closePicker());
  });

  /* ---------- Presenter remote (clicker) ----------
     Typical clicker: forward = Page Down, back = Page Up, "black screen" = B (or .),
     "start show" = Shift+F5 / F5, then Esc on the next press.
     - Page Down / Page Up go to the widget that is ◉ alone or ⤢ big, otherwise the one you last touched,
       if it understands them (Bingo, Spinner, Timer, Notes in one-at-a-time mode: body.cbRemote = { next, prev }).
       Otherwise they're left for the slides (slides.js).
     - B or . : 👀 Eyes on me, the whole board goes black. Again (or a click) brings it back.
     - F5 / Shift+F5: full screen on or off (Esc leaves full screen by itself). */
  let lastActive = null;
  // clicking into the slides moves the keyboard into their frame: remember that widget too
  window.addEventListener('blur', () => setTimeout(() => {
    const f = document.activeElement;
    if (f && f.tagName === 'IFRAME') { const w = f.closest('.widget'); if (w) lastActive = w.dataset.id; }
  }, 0));
  // F5 pressed while the keyboard is inside the slides would reload ClassBoard: ask first in that case
  window.addEventListener('beforeunload', e => {
    const f = document.activeElement;
    if (f && f.tagName === 'IFRAME' && f.closest('.widget-slides, .widget-main')) { e.preventDefault(); e.returnValue = ''; }
  });
  function remoteTarget() {
    const ws = S.current().widgets;
    const pick = ws.find(w => w.solo) || ws.find(w => w.max) || ws.find(w => w.id === lastActive && !w.hidden);
    if (!pick) return null;
    const body = document.querySelector(`.widget[data-id="${pick.id}"] > .widget-body`);
    return body && body.cbRemote ? body.cbRemote : null;
  }
  const eyes = $('#eyesOn');
  function toggleEyes(on) {
    on = on == null ? eyes.hidden : on;
    eyes.hidden = !on;
    if ($('#eyesBtn')) $('#eyesBtn').classList.toggle('on', on);
  }
  CB.toggleEyes = toggleEyes;
  // used by the Teacher view: the clicker's next/back for the widget that would get it here
  CB.remoteKey = dir => { const r = remoteTarget(); if (!r) return false; (dir > 0 ? r.next : r.prev || (() => {}))(); return true; };
  eyes.addEventListener('click', () => toggleEyes(false));
  window.addEventListener('keydown', e => {
    const t = e.target;
    if (t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'F5') { e.preventDefault(); e.stopImmediatePropagation(); toggleFullscreen(); return; }
    if (e.key === 'b' || e.key === 'B' || e.key === '.') { e.preventDefault(); e.stopImmediatePropagation(); toggleEyes(); return; }
    if (!eyes.hidden) return;   // nothing else happens behind the black screen
    if (e.key === 'PageDown' || e.key === 'PageUp') {
      const r = remoteTarget();
      if (!r) return;           // let the slides have it
      e.preventDefault(); e.stopImmediatePropagation();
      (e.key === 'PageDown' ? r.next : r.prev || (() => {}))();
    }
  }, true);
  if ($('#eyesBtn')) $('#eyesBtn').addEventListener('click', () => { closePopovers(); toggleEyes(true); });

  /* The ClassBoard helper (Chrome extension, in the helper folder) runs inside Google Slides,
     PowerPoint and videos, where ClassBoard can't see the keyboard, and passes on B / . and F5.
     It asks first ("ping") and only acts after ClassBoard answers. */
  const HELPER_ORIGIN = /^https:\/\/([\w-]+\.)*(google\.com|youtube\.com|youtube-nocookie\.com|live\.com|sharepoint\.com)$/;
  window.addEventListener('message', e => {
    const d = e.data;
    if (!d || d.source !== 'classboard-helper' || !HELPER_ORIGIN.test(e.origin) || !e.source) return;
    if (d.type === 'ping') { CB.helperOn = true; e.source.postMessage({ source: 'classboard', type: 'pong' }, e.origin); return; }
    if (d.type === 'key' && d.key === 'eyes') toggleEyes();
    if (d.type === 'key' && d.key === 'F5') toggleFullscreen();
  });

  /* Stay awake: stops the screen dimming/locking while this page is showing */
  let wakeLock = null;
  const awakeBtn = $('#awakeBtn');
  const settings = () => (S.data.settings = S.data.settings || {});
  async function lockScreen() {
    if (!settings().awake || document.visibilityState !== 'visible' || wakeLock) return;
    try {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
    } catch (e) { console.warn('Wake lock failed', e); }
  }
  function renderAwake() {
    awakeBtn.classList.toggle('on', !!settings().awake);
    awakeBtn.querySelector('span:last-child').textContent = settings().awake ? 'Stay awake: on' : 'Stay awake: off';
    $('#moreBtn').classList.toggle('awake', !!settings().awake);
  }
  awakeBtn.addEventListener('click', async () => {
    if (!('wakeLock' in navigator)) { toast('This browser cannot keep the screen awake. Try Chrome, Edge or a recent Firefox.'); return; }
    settings().awake = !settings().awake;
    S.saveNow(); renderAwake();
    if (settings().awake) { await lockScreen(); toast(wakeLock ? 'The screen will stay on while ClassBoard is open.' : 'Could not keep the screen awake here.'); }
    else if (wakeLock) { wakeLock.release(); wakeLock = null; toast('The screen can dim again as normal.'); }
  });
  // The browser drops the lock when you switch away; take it back when you return.
  document.addEventListener('visibilitychange', lockScreen);
  document.addEventListener('pointerdown', lockScreen);
  renderAwake();
  if ('wakeLock' in navigator) lockScreen();

  window.addEventListener('beforeunload', () => S.saveNow());

  /* The online copy gets its own (green, with a globe) tab icon and title, so it's easy to tell
     apart from the downloaded copy when both are open */
  // and the private working copy gets an orange one
  const online = /^https?:$/.test(location.protocol);
  if (online || CB.DEV_BUILD) {
    document.querySelectorAll('link[rel~="icon"]').forEach(l => l.remove());
    const ic = document.createElement('link');
    ic.rel = 'icon'; ic.type = 'image/svg+xml'; ic.href = online ? 'favicon-online.svg' : 'favicon-dev.svg';
    document.head.appendChild(ic);
    document.title = online ? 'ClassBoard (online)' : 'ClassBoard (dev)';
  }

  /* Running from a website (the online "Try it" copy): say once, clearly, where things are kept */
  if (/^https?:$/.test(location.protocol) && !(S.data.settings && S.data.settings.onlineNoticeSeen)) {
    const n = document.createElement('div');
    n.id = 'onlineNote';
    n.innerHTML = `<span>🌐 <b>You're using ClassBoard online.</b> Everything you do is kept in this browser on this computer only: nothing is sent anywhere, and nobody else can see it.
      It's lost if you clear your browsing data. For the classroom, <a href="../" target="_blank" rel="noopener">download ClassBoard</a> (⋯ → Export backup moves your classes across).</span>
      <button>OK</button>`;
    document.body.appendChild(n);
    n.querySelector('button').addEventListener('click', () => { S.data.settings = S.data.settings || {}; S.data.settings.onlineNoticeSeen = true; S.saveNow(); n.remove(); });
  }

  /* Not Chrome or Edge: say once that ClassBoard works best there (the clicker helper is a Chrome
     extension, and full screen, Stay awake and the visualiser behave best in Chrome) */
  const ua = navigator.userAgent;
  const chromium = (navigator.userAgentData && (navigator.userAgentData.brands || []).some(b => /Chrom|Edge/.test(b.brand))) ||
    (/Chrome\/|Edg\//.test(ua) && !/Firefox|FxiOS|OPR\//.test(ua));
  if (!chromium && !(S.data.settings || {}).browserNoteSeen && !document.getElementById('onlineNote')) {
    const n = document.createElement('div');
    n.id = 'onlineNote'; n.className = 'browser-note';
    n.innerHTML = `<span>🧭 <b>ClassBoard works best in Google Chrome</b> (or Microsoft Edge). In this browser some things may not work or look right, and the clicker helper is only for Chrome.</span><button>OK</button>`;
    document.body.appendChild(n);
    n.querySelector('button').addEventListener('click', () => { S.data.settings = S.data.settings || {}; S.data.settings.browserNoteSeen = true; S.saveNow(); n.remove(); });
  }

  CB.app = { switchTo, renderScreen, renderSelect, setArchived, addWidget, toggleFullscreen, setBackground };
  if (ensureActiveCurrent()) S.saveNow();
  renderScreen();
})();
