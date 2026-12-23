/* 🧑‍🏫 Teacher view (teacher.html): the laptop side. It shows what ClassBoard sends and sends back
   commands; it saves nothing itself (ClassBoard keeps the notes). */
(function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const board = window.opener;
  let st = null, editing = false, noteTimer = null, hintTimer = null;
  const send = (cmd, extra) => { try { board && !board.closed && board.postMessage(Object.assign({ source: 'cb-teacher', cmd }, extra || {}), '*'); } catch (e) {} };

  function hint(text) { $('hint').textContent = text; $('hint').hidden = false; clearTimeout(hintTimer); hintTimer = setTimeout(() => { $('hint').hidden = true; }, 6000); }

  let asked = false;
  function render() {
    if (!st) return;
    $('wait').hidden = true; $('split').hidden = false;
    document.title = st.className + ' · Teacher view';
    $('cls').innerHTML = st.classes.map(c => `<option value="${esc(c.id)}"${c.id === st.classId ? ' selected' : ''}>${esc(c.name)}</option>`).join('');
    $('status').textContent = [st.lesson ? 'Lesson ' + st.lesson : '', st.next ? 'Next: ' + st.next : ''].filter(Boolean).join(' · ');
    $('eyes').classList.toggle('on', st.eyes);
    $('eyes').textContent = st.eyes ? '👀 Eyes on me is ON: click to show the board' : '👀 Eyes on me';
    $('tabsBox').hidden = !st.tabs.length;
    $('tabs').innerHTML = st.tabs.map(t => `<button data-tab="${t.i}" class="${t.on ? 'on' : ''}">${t.i + 1} ${esc(t.icon)} ${esc(t.label)}</button>`).join('');
    $('remBox').hidden = !st.remotes.length;
    $('remotes').innerHTML = st.remotes.map(r => `<div class="remote"><span>${esc(r.icon)} ${esc(r.label)}</span><button data-rem="${esc(r.id)}" data-dir="-1">◀</button><button data-rem="${esc(r.id)}" data-dir="1">▶</button></div>`).join('');
    if (!editing && document.activeElement !== $('note')) $('note').value = st.note;
    $('coverBox').hidden = !st.cover.length;
    $('cover').innerHTML = st.cover.map(c => `<div class="cover${c.done ? ' done' : ''}">${c.done ? '✅' : '📋'} <b>${c.done ? 'Cover set' : 'Set cover'}: ${esc(c.nice)}</b>${c.what ? ' · ' + esc(c.what) : ''}<small>${esc(c.lessons)}</small>
      <button data-cover="${esc(c.key)}" data-on="${c.done ? '' : '1'}" style="margin-top:6px">${c.done ? 'Undo' : '✓ Cover set'}</button></div>`).join('');
    $('todayBox').hidden = !st.today || (!st.today.length && !st.boardNext);
    $('half').textContent = st.half ? `🕛 half day, closes ${st.half}` : '';
    $('today').innerHTML = (st.boardNext ? `<li class="off"><span class="t">on the board</span><span><b>${esc(st.className)}</b> <span class="muted">has no lesson today · next ${esc(st.boardNext)}</span></span></li>` : '') +
      (st.today || []).map(l => `<li class="click${l.live ? ' live' : ''}${l.done ? ' done' : ''}${l.id === st.classId ? ' board' : ''}" data-cls="${esc(l.id)}" title="${l.id === st.classId ? 'On the board now' : 'Show this class on the board'}"><span class="t">${l.s}–${l.e}</span><span>${esc(l.name)}${l.p && !l.name.toLowerCase().includes(l.p.toLowerCase()) ? ' <span class="muted">' + esc(l.p) + '</span>' : ''}</span></li>`).join('');
    $('datesBox').hidden = !st.dates.length;
    $('dates').innerHTML = st.dates.map(d => `<li><span>${esc(d.icon)}</span><span style="flex:1">${esc(d.name)} <span class="muted">${esc(d.nice)}</span></span><span class="lvl-${d.level}">${esc(d.text)}</span></li>`).join('');
  }

  window.addEventListener('message', e => {
    if (e.source !== board || !e.data || e.data.source !== 'classboard') return;
    if (e.data.type === 'state') {
      const changedClass = !st || st.classId !== e.data.data.classId;
      if (changedClass) flushNote();
      st = e.data.data; render();
      if (!asked) { asked = true; askPlans(); }
      if (changedClass) { editing = false; $('note').value = st.note; $('saved').textContent = ''; askPlans(); }
    }
    if (e.data.type === 'hint') hint(e.data.text);
    if (e.data.type === 'plans') gotPlans(e.data.data);
  });

  function flushNote() {
    if (noteTimer && st) { clearTimeout(noteTimer); noteTimer = null; send('note', { classId: st.classId, text: $('note').value }); $('saved').textContent = '✓ saved'; }
  }
  $('note').addEventListener('input', () => {
    editing = true; $('saved').textContent = '…';
    clearTimeout(noteTimer);
    const id = st && st.classId;
    noteTimer = setTimeout(() => { noteTimer = null; send('note', { classId: id, text: $('note').value }); $('saved').textContent = '✓ saved'; editing = false; }, 600);
  });
  $('note').addEventListener('blur', flushNote);
  window.addEventListener('beforeunload', flushNote);

  document.addEventListener('click', e => {
    const b = e.target.closest('button, li[data-cls]'); if (!b) return;
    if (b.id === 'eyes') send('eyes');
    if (b.dataset.tab != null) send('tab', { i: +b.dataset.tab });
    if (b.dataset.rem) send('remote', { id: b.dataset.rem, dir: +b.dataset.dir });
    if (b.dataset.cover) send('cover', { key: b.dataset.cover, on: !!b.dataset.on });
    if (b.dataset.cls) { flushNote(); send('switch', { id: b.dataset.cls }); }
  });
  $('cls').addEventListener('change', e => { flushNote(); send('switch', { id: e.target.value }); });

  // the clicker and keys while this window has the keyboard
  document.addEventListener('keydown', e => {
    if (e.target.closest('textarea, input, select') || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'b' || e.key === 'B' || e.key === '.') { e.preventDefault(); send('key', { key: 'eyes' }); }
    else if (e.key === 'PageDown' || e.key === 'ArrowRight') { e.preventDefault(); send('key', { key: 'next' }); }
    else if (e.key === 'PageUp' || e.key === 'ArrowLeft') { e.preventDefault(); send('key', { key: 'prev' }); }
    else if (/^[1-9]$/.test(e.key)) send('tab', { i: +e.key - 1 });
    else if (e.key === 'F5') { e.preventDefault(); hint('Full screen is switched on the projector window: click it once and press F.'); }
  });

  /* ---------- 📖 Lesson plan: one per lesson of the class showing on the board ----------
     A plan is rows of { t: time, x: text }. Time: minutes for that part ("10") or the clock time it
     starts ("09:15"). Timed parts put markers on the class's Lesson bar. ✎ Edit template changes the
     rows every new plan starts with. */
  let plans = null, planKey = null, planTimer = null, editingTemplate = false;
  const norm = v => !v ? { rows: [] } : typeof v === 'string' ? { rows: [{ t: '', x: v }] } : { rows: (v.rows || []).map(r => ({ t: r.t || '', x: r.x || '' })) };
  const isEmpty = v => !norm(v).rows.some(r => r.t.trim() || r.x.trim());
  function askPlans() { flushPlan(); if (st) send('plans', { classId: st.classId }); }
  function gotPlans(p) {
    if (!st || p.classId !== st.classId) return;
    plans = p;
    if (!planKey || !p.lessons.some(l => l.key === planKey) && !(planKey in p.texts)) planKey = p.current;
    showPlan();
  }
  const mins = t => { const m = String(t).trim().match(/^(\d{1,3})\s*(m|min|mins|minutes)?$/i); return m ? +m[1] : null; };
  // what kind of time: 'len' (10 = lasts 10 min), 'from' (+10 = 10 min into the lesson), 'clock' (10:30), 'bad', ''
  const kind = t => { t = String(t).trim(); if (!t) return ''; if (/^\d{1,2}[:.]\d{2}$/.test(t)) return 'clock'; if (/^\+\s*\d{1,3}\s*(m|min|mins|minutes)?$/i.test(t)) return 'from'; return mins(t) != null ? 'len' : 'bad'; };
  const KIND_TIP = { len: 'Lasts this many minutes', from: 'Starts this many minutes into the lesson', clock: 'Starts at this time', bad: 'Not a time: use 10, +10 or 10:30', '': '' };
  function paintKind(inp) { const k = kind(inp.value); inp.className = 'pt' + (k ? ' k-' + k : ''); inp.title = KIND_TIP[k] || 'Minutes for this part (10), minutes into the lesson (+10), or a clock time (10:30)'; }
  const clock = t => { const m = String(t).trim().match(/^(\d{1,2})[:.](\d{2})$/); return m ? +m[1] * 60 + +m[2] : null; };
  function rowHtml(r) {
    return `<div class="pr"><input class="pt" value="${esc(r.t)}" placeholder="time"><textarea class="px" rows="1" placeholder="…">${esc(r.x)}</textarea><button class="pdel" title="Remove this row">✕</button></div>`;
  }
  function grow(t) { t.style.height = 'auto'; t.style.height = (t.scrollHeight + 2) + 'px'; }
  function rowsNow() { return [...document.querySelectorAll('#planRows .pr')].map(r => ({ t: r.querySelector('.pt').value, x: r.querySelector('.px').value })); }
  function drawRows(rows) {
    $('planRows').innerHTML = rows.map(rowHtml).join('');
    document.querySelectorAll('#planRows .px').forEach(grow);
    document.querySelectorAll('#planRows .pt').forEach(paintKind);
    total();
  }
  // how much of the lesson the timed parts take
  function total() {
    const rows = rowsNow(); let sum = 0, any = false;
    rows.forEach(r => { const m = mins(r.t); if (m != null) { sum += m; any = true; } });
    const L = plans && plans.lessons.find(l => l.key === planKey);
    const len = L && L.len ? L.len : null;
    $('planTotal').textContent = any ? `Timed: ${sum} min${len ? ' of ' + len : ''}` : '';
    $('planTotal').className = any && len && sum > len ? 'over' : '';
  }
  function showPlan() {
    if (!plans) return;
    editingTemplate = false; $('planWrap').classList.remove('tmpl');
    document.querySelector('[data-p=template]').textContent = '✎ Edit template';
    const hasT = plans.timetable && plans.lessons.length;
    $('planSel').hidden = !hasT; $('planDate').hidden = hasT;
    if (hasT) $('planSel').innerHTML = plans.lessons.map(l => `<option value="${esc(l.key)}"${l.key === planKey ? ' selected' : ''}>${esc(l.label)}${isEmpty(plans.texts[l.key]) ? '' : ' ✎'}</option>`).join('');
    else $('planDate').value = planKey.slice(0, 10);
    const v = plans.texts[planKey];
    drawRows(isEmpty(v) ? norm(plans.template).rows : norm(v).rows);
    $('planSaved').textContent = isEmpty(v) ? 'new plan (from your template)' : '';
    document.title = plans.className + ' · Lesson plan';
  }
  function flushPlan() {
    if (!planTimer || !plans) return;
    clearTimeout(planTimer); planTimer = null;
    const rows = rowsNow();
    if (editingTemplate) { send('template', { rows }); plans.template = { rows }; $('planSaved').textContent = '✓ template saved'; return; }
    const v = { rows };
    send('plan', { classId: plans.classId, key: planKey, text: isEmpty(v) ? '' : v });
    plans.texts[planKey] = v; $('planSaved').textContent = '✓ saved';
  }
  function changed() { $('planSaved').textContent = '…'; total(); clearTimeout(planTimer); planTimer = setTimeout(() => { planTimer = 1; flushPlan(); }, 700); }
  $('planRows').addEventListener('input', e => { if (e.target.classList.contains('px')) grow(e.target); if (e.target.classList.contains('pt')) paintKind(e.target); changed(); });
  $('planRows').addEventListener('focusout', flushPlan);
  $('planRows').addEventListener('click', e => {
    const d = e.target.closest('.pdel'); if (!d) return;
    d.closest('.pr').remove(); changed();
  });
  // Enter in the time box jumps to the text; Enter at the end of the last row's text adds a row
  $('planRows').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.classList.contains('pt')) { e.preventDefault(); e.target.nextElementSibling.focus(); }
  });
  window.addEventListener('beforeunload', flushPlan);
  function goPlan(key) { flushPlan(); planKey = key; showPlan(); }
  $('planSel').addEventListener('change', e => goPlan(e.target.value));
  $('planDate').addEventListener('change', e => { if (e.target.value) goPlan(e.target.value); });
  let planFont = 17;
  document.getElementById('planWrap').addEventListener('click', e => {
    const b = e.target.closest('[data-p]'); if (!b || !plans) return;
    const a = b.dataset.p, keys = plans.timetable && plans.lessons.length ? plans.lessons.map(l => l.key) : null;
    const shiftDay = n => { const [y, m, d] = planKey.slice(0, 10).split('-').map(Number); const x = new Date(y, m - 1, d + n); while (x.getDay() === 0 || x.getDay() === 6) x.setDate(x.getDate() + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
    if (a === 'prev' || a === 'next') {
      if (editingTemplate) return;
      if (keys) { const i = keys.indexOf(planKey) + (a === 'next' ? 1 : -1); if (i >= 0 && i < keys.length) goPlan(keys[i]); }
      else goPlan(shiftDay(a === 'next' ? 1 : -1));
    }
    if (a === 'now' && !editingTemplate) goPlan(plans.current);
    if (a === 'word' && !editingTemplate) $('wordFile').click();
    if (a === 'add') { $('planRows').insertAdjacentHTML('beforeend', rowHtml({ t: '', x: '' })); const r = $('planRows').lastElementChild; r.querySelector('.pt').focus(); changed(); }
    if (a === 'template') {
      if (editingTemplate) { flushPlan(); showPlan(); return; }
      flushPlan(); editingTemplate = true; $('planWrap').classList.add('tmpl');
      drawRows(norm(plans.template).rows);
      b.textContent = '✓ Done with the template';
      $('planSaved').textContent = 'Editing your template: every new plan starts like this';
    }
    if (a === 'copy' && !editingTemplate) {
      const before = Object.keys(plans.texts).filter(k => k < planKey && !isEmpty(plans.texts[k])).sort().pop();
      if (!before) { hint('There is no earlier plan for this class to copy.'); return; }
      if (!isEmpty({ rows: rowsNow() }) && JSON.stringify(rowsNow()) !== JSON.stringify(norm(plans.template).rows) && !confirm('Replace what is here with the plan from the lesson before?')) return;
      drawRows(norm(plans.texts[before]).rows); changed();
    }
    if (a === 'smaller' || a === 'bigger') { planFont = Math.max(12, Math.min(30, planFont + (a === 'bigger' ? 2 : -2))); $('planRows').style.fontSize = planFont + 'px'; document.querySelectorAll('#planRows .px').forEach(grow); }
    if (a === 'big') { try { window.moveTo(screen.availLeft || 0, screen.availTop || 0); window.resizeTo(screen.availWidth, screen.availHeight); } catch (er) {} }
  });
  /* ---------- Taking a plan from Word ----------
     From a table with Timings | What to do | (Learning outcomes…): only the first two columns. If the
     table has a "Bulk of lesson" row, only that row. Inside a cell, parts are separated by a line of
     dashes (—------); a part's time (10:02) and title (FIFA) come from the first column. */
  const SEP = /^\s*[—–\-_=~]{3,}\s*$/;
  const LABEL = /^(start|bulk|end|main part|middle) of (the )?lesson$/i;
  const parts = text => {
    const out = [[]];
    String(text).replace(/\r/g, '').split('\n').forEach(l => { if (SEP.test(l)) out.push([]); else out[out.length - 1].push(l); });
    return out.map(p => p.join('\n').replace(/\n{3,}/g, '\n\n').trim());
  };
  function rowsFromTable(cells) {
    let rows = cells.filter(r => r.length >= 2 && !/^timings?\b/i.test((r[0] || '').trim()) && !/^considerations/i.test((r[0] || '').trim()));
    const bulk = rows.filter(r => /^\s*bulk\b/i.test(r[0]));
    if (bulk.length) rows = bulk;
    const out = [];
    rows.forEach(r => {
      const left = parts(r[0]), right = parts(r[1]);
      const n = Math.max(left.length, right.length);
      for (let i = 0; i < n; i++) {
        const lines = (left[i] || '').split('\n').map(l => l.trim()).filter(l => l && !LABEL.test(l));
        let t = '';
        const title = [];
        lines.forEach(l => {
          const m = l.match(/^(\d{1,2}[:.]\d{2})\b\s*(.*)$/);
          if (m && !t) { t = m[1].replace('.', ':'); if (m[2]) title.push(m[2]); } else title.push(l);
        });
        const what = (right[i] || '').trim();
        const x = (title.length ? title.join(' · ') + (what ? '\n' : '') : '') + what;
        if (t || x) out.push({ t, x });
      }
    });
    return out;
  }
  // text of a pasted table cell, keeping its lines
  function cellText(td) {
    const c = td.cloneNode(true);
    c.querySelectorAll('br').forEach(b => b.replaceWith('\n'));
    c.querySelectorAll('p, div, li, h1, h2, h3, h4').forEach(b => b.append('\n'));
    return c.textContent.replace(/\u00a0/g, ' ').replace(/\n[ \t]+/g, '\n').replace(/\n+$/, '');
  }
  function useRows(rows, from) {
    if (!rows.length) { hint('No timings or activities found ' + from + '.'); return; }
    const now = rowsNow();
    const blank = isEmpty({ rows: now }) || JSON.stringify(now) === JSON.stringify(norm(plans.template).rows);
    if (!blank && !confirm(`Replace this plan with the ${rows.length} parts ${from}?\n\n(Cancel adds them at the end instead.)`)) drawRows(now.concat(rows));
    else drawRows(rows);
    changed();
    hint(`${rows.length} parts taken ${from}${rows.some(r => r.t) ? '. Timed parts show on the Lesson bar during that lesson.' : '.'}`);
  }
  $('planWrap').addEventListener('paste', e => {
    if (!plans || editingTemplate) return;
    const html = e.clipboardData && e.clipboardData.getData('text/html');
    if (!html || !/<table/i.test(html)) return;   // ordinary text: paste as usual
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const cells = [...doc.querySelectorAll('tr')].map(tr => [...tr.children].filter(c => /^T[DH]$/.test(c.tagName)).map(cellText));
    e.preventDefault();
    flushPlan();
    useRows(rowsFromTable(cells), 'from what you pasted');
  });
  $('wordFile').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const read = await CB.unzip(await f.arrayBuffer());
      const xml = new DOMParser().parseFromString(await read('word/document.xml'), 'application/xml');
      const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
      const kids = (n, tag) => [...n.childNodes].filter(c => c.localName === tag);
      const tables = [...xml.getElementsByTagNameNS(W, 'tbl')].map(tbl => kids(tbl, 'tr').map(tr => kids(tr, 'tc').map(tc =>
        [...tc.getElementsByTagNameNS(W, 'p')].map(p => [...p.getElementsByTagNameNS(W, 't')].map(t => t.textContent).join('')).join('\n'))));
      // the table whose first row starts with "Timings" (or else the first one with a "Bulk of lesson" row)
      const tbl = tables.find(t => t[0] && /^timings?\b/i.test((t[0][0] || '').trim())) || tables.find(t => t.some(r => /^\s*bulk\b/i.test(r[0] || '')));
      if (!tbl) { hint('That Word file has no table with Timings in its first column.'); return; }
      // a plan for another class? (the form's "Class:" box)
      let cls = null;
      tables.forEach(t => t.forEach(r => r.forEach(c => { const m = !cls && String(c).trim().match(/^Class:\s*(\S+)/i); if (m) cls = m[1]; })));
      if (cls && plans.className && !plans.className.toLowerCase().includes(cls.toLowerCase()) &&
          !confirm(`This plan says Class: ${cls}, but you are planning ${plans.className}. Put it here anyway?`)) return;
      flushPlan();
      useRows(rowsFromTable(tbl), 'from ' + f.name);
    } catch (er) { console.error(er); hint('Could not read that file. Is it a Word .docx file?'); }
  });

  const tick = () => { const d = new Date(); $('clock').textContent = d.getHours() + ':' + String(d.getMinutes()).padStart(2, '0'); };
  tick(); setInterval(tick, 5000);
  // say hello until ClassBoard answers (and again if ClassBoard is reloaded)
  setInterval(() => { if (!board || board.closed) { $('wait').innerHTML = 'ClassBoard is closed.<br><span class="muted">Open ClassBoard and choose ➕ More → 🧑‍🏫 Teacher view.</span>'; $('wait').hidden = false; $('split').hidden = true; return; } send('hello'); }, 3000);
  if (!board) $('wait').innerHTML = 'Open this from ClassBoard: ➕ More → 🧑‍🏫 Teacher view.';
  send('hello'); setTimeout(() => { if (!st) send('hello'); }, 400); setTimeout(() => { if (!st) send('hello'); }, 1200);
})();
