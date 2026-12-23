/* 🗓️ Timetable setup: type your timetable into ClassBoard instead of using the Excel template, and
   change it any time. Four steps: bell times, one week or two, your lessons, and days that are
   different (holidays, INSET, school closed, half days, first and last day of the year, days you're away).
   It saves the same timetable an Excel import makes (S.data.timetable), plus the period names. */
(function () {
  const S = CB.store;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const mins = v => { const m = String(v || '').match(/^(\d{1,2}):(\d{2})/); return m ? +m[1] * 60 + +m[2] : null; };
  const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const mondayOf = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const DAYS = [[1, 'Monday'], [2, 'Tuesday'], [3, 'Wednesday'], [4, 'Thursday'], [5, 'Friday']];
  const TYPES = {
    off: { label: '🏖️ Holiday', range: true, back: true },
    inset: { label: '🏫 INSET day', range: true },
    closed: { label: '⛔ School closed', range: true },
    half: { label: '🕛 Half day', until: true },
    yearStart: { label: '🎒 First day of the school year', back: true },
    yearEnd: { label: '🎓 Last day of the school year', until: true },
    away: { label: '👤 I\'m away (school is open)', range: true }
  };
  const DEFAULT_PERIODS = [
    ['Registration', '08:40', '09:00'], ['P1', '09:00', '10:00'], ['P2', '10:00', '11:00'], ['Break', '11:00', '11:20', true],
    ['P3', '11:20', '12:20'], ['Lunch', '12:20', '13:05', true], ['P4', '13:05', '14:05'], ['P5', '14:05', '15:05']
  ].map(([name, s, e, brk]) => ({ name, s, e, brk: !!brk }));

  let W = null, step = 0, week = 'A', box = null;

  /* the timetable as it is now, ready to edit */
  function load() {
    const t = S.data.timetable;
    if (!t) return { periods: DEFAULT_PERIODS.map(p => Object.assign({}, p)), twoWeek: false, thisWeek: 'A', grid: { A: {}, B: {} }, days: [] };
    let periods;
    if (Array.isArray(t.periods) && t.periods.length) periods = t.periods.map(p => ({ name: p.name, s: hhmm(p.s), e: hhmm(p.e), brk: !!p.brk }));
    else {
      const bells = (t.bells && t.bells.length ? t.bells : [...new Map(t.entries.map(x => [x.s + '-' + x.e, { s: x.s, e: x.e, brk: false }])).values()]).slice().sort((a, b) => a.s - b.s);
      let n = 0;
      periods = bells.map(b => { const x = t.entries.find(y => y.s === b.s && y.e === b.e && y.p); if (!b.brk) n++; return { name: x ? x.p : (b.brk ? 'Break' : 'P' + n), s: hhmm(b.s), e: hhmm(b.e), brk: !!b.brk }; });
    }
    const grid = { A: {}, B: {} };
    t.entries.forEach(x => {
      const pi = periods.findIndex(p => mins(p.s) === x.s && mins(p.e) === x.e);
      const scr = S.data.screens[x.id];
      if (pi < 0 || !scr) return;
      const g = grid[x.w === 'B' ? 'B' : 'A'];
      (g[pi] = g[pi] || {})[x.d] = scr.name;
    });
    const days = (t.holidays || []).map(h => ({ type: h.kind && TYPES[h.kind] ? h.kind : 'off', what: h.what || '', from: h.from, to: h.to !== h.from ? h.to : '', until: h.until != null ? hhmm(h.until) : '', back: h.back || '' }))
      .concat((t.away || []).map(a => ({ type: 'away', what: a.what || '', from: a.from, to: a.to !== a.from ? a.to : '', until: '', back: '' })));
    return { periods, twoWeek: !!t.twoWeek, thisWeek: (CB.timetable.weekOf && CB.timetable.weekOf(new Date())) || 'A', grid, days };
  }

  /* ---------- the four steps ---------- */
  const STEPS = ['Bell times', 'One week or two', 'Your lessons', 'Days that are different'];
  function stepBells() {
    return `<p class="tts-help">Your school day: each period and break with its start and end time. Tick <b>Break</b> for breaks and lunch (the Lesson bar uses them to know when pupils go straight to another lesson). Change the names to what your school uses.</p>
      <table class="tts-table"><thead><tr><th>Name</th><th>Starts</th><th>Ends</th><th>Break</th><th></th></tr></thead><tbody>
      ${W.periods.map((p, i) => `<tr data-i="${i}"><td><input class="tts-pname" value="${esc(p.name)}"></td><td><input type="time" class="tts-ps" value="${p.s}"></td><td><input type="time" class="tts-pe" value="${p.e}"></td>
        <td><input type="checkbox" class="tts-pb"${p.brk ? ' checked' : ''}></td><td><button class="tts-del" data-delp="${i}" title="Remove">✕</button></td></tr>`).join('')}
      </tbody></table><button class="cp-pill" data-tts="addp">＋ Add a period</button>`;
  }
  function stepWeeks() {
    return `<p class="tts-help">Does your timetable repeat every week, or every two weeks (Week A and Week B)?</p>
      <div class="tts-choice">
        <label><input type="radio" name="ttsw" value="1"${W.twoWeek ? '' : ' checked'}> <b>One week</b>: the same every week</label>
        <label><input type="radio" name="ttsw" value="2"${W.twoWeek ? ' checked' : ''}> <b>Two weeks</b>: Week A and Week B</label>
      </div>
      <div class="tts-this"${W.twoWeek ? '' : ' hidden'}><p>Which week is <b>this week</b>?</p>
        <div class="tts-choice row"><label><input type="radio" name="ttst" value="A"${W.thisWeek === 'A' ? ' checked' : ''}> Week A</label><label><input type="radio" name="ttst" value="B"${W.thisWeek === 'B' ? ' checked' : ''}> Week B</label></div>
        <p class="tts-help">If your school restarts on Week A after a holiday, set "Back on" for that holiday in step 4.</p></div>`;
  }
  function stepLessons() {
    const names = S.list().filter(s => !s.archived).map(s => s.name);
    const g = W.grid[week];
    return `<p class="tts-help">Type or pick the class you teach in each box; leave it empty when you're free. New names become new classes when you save.</p>
      ${W.twoWeek ? `<div class="tts-weeks"><button class="cp-pill${week === 'A' ? ' on' : ''}" data-week="A">Week A</button><button class="cp-pill${week === 'B' ? ' on' : ''}" data-week="B">Week B</button>
        <button class="cp-pill" data-tts="copyAB" title="Make Week B the same as Week A">Copy Week ${week === 'A' ? 'A to B' : 'B to A'}</button></div>` : ''}
      <datalist id="ttsClasses">${names.map(n => `<option value="${esc(n)}">`).join('')}</datalist>
      <div class="tts-gridwrap"><table class="tts-grid"><thead><tr><th></th>${DAYS.map(([, n]) => `<th>${n}</th>`).join('')}</tr></thead><tbody>
      ${W.periods.map((p, i) => `<tr class="${p.brk ? 'brk' : ''}"><th>${esc(p.name)}<small>${p.s}–${p.e}</small></th>${DAYS.map(([d]) =>
        `<td><input list="ttsClasses" data-pi="${i}" data-d="${d}" value="${esc((g[i] || {})[d] || '')}" placeholder="${p.brk ? '' : '–'}"></td>`).join('')}</tr>`).join('')}
      </tbody></table></div>`;
  }
  function dayRow(r, i) {
    const T = TYPES[r.type] || TYPES.off;
    return `<tr data-i="${i}"><td><select class="tts-dt">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}"${k === r.type ? ' selected' : ''}>${v.label}</option>`).join('')}</select></td>
      <td><input class="tts-dw" value="${esc(r.what)}" placeholder="${{ off: 'e.g. Easter holidays', inset: 'INSET day', closed: 'e.g. Snow day', half: 'e.g. Last day of term', yearStart: 'First day', yearEnd: 'Last day', away: 'e.g. Subject day' }[r.type] || ''}"></td>
      <td><input type="date" class="tts-df" value="${r.from}"></td>
      <td>${T.range ? `<input type="date" class="tts-dto" value="${r.to}" title="Last day (leave empty for one day)">` : ''}</td>
      <td>${T.until ? `<input type="time" class="tts-du" value="${r.until}" title="School closes at">` : ''}</td>
      <td>${T.back && W.twoWeek ? `<select class="tts-db" title="Back on (two-week timetables)"><option value="">Weeks carry on</option><option value="A"${r.back === 'A' ? ' selected' : ''}>Then Week A</option><option value="B"${r.back === 'B' ? ' selected' : ''}>Then Week B</option></select>` : ''}</td>
      <td><button class="tts-del" data-deld="${i}" title="Remove">✕</button></td></tr>`;
  }
  function stepDays() {
    return `<p class="tts-help">Holidays, INSET days, days the school is closed, half days (with the time school closes), the first and last day of the school year, and days <b>you</b> are away while school carries on (ClassBoard reminds you to set cover). You can skip this and add them later.</p>
      <table class="tts-table tts-days"><thead><tr><th>Type</th><th>Name</th><th>From</th><th>To (if longer)</th><th>Closes at</th><th>${W.twoWeek ? 'Week after' : ''}</th><th></th></tr></thead><tbody>
      ${W.days.map(dayRow).join('')}</tbody></table>
      <button class="cp-pill" data-tts="addd">＋ Add a day</button>`;
  }

  /* read what's on screen back into W */
  function collect() {
    if (!box) return;
    if (step === 0) W.periods = [...box.querySelectorAll('.tts-table tbody tr')].map(tr => ({ name: tr.querySelector('.tts-pname').value.trim(), s: tr.querySelector('.tts-ps').value, e: tr.querySelector('.tts-pe').value, brk: tr.querySelector('.tts-pb').checked }));
    if (step === 1) {
      W.twoWeek = (box.querySelector('[name=ttsw]:checked') || {}).value === '2';
      W.thisWeek = (box.querySelector('[name=ttst]:checked') || {}).value || 'A';
    }
    if (step === 2) box.querySelectorAll('.tts-grid input').forEach(inp => {
      const g = W.grid[week], pi = inp.dataset.pi, d = inp.dataset.d, v = inp.value.trim();
      g[pi] = g[pi] || {};
      if (v) g[pi][d] = v; else delete g[pi][d];
    });
    if (step === 3) W.days = [...box.querySelectorAll('.tts-days tbody tr')].map(tr => {
      const q = c => tr.querySelector(c);
      return { type: q('.tts-dt').value, what: q('.tts-dw').value.trim(), from: q('.tts-df').value, to: q('.tts-dto') ? q('.tts-dto').value : '', until: q('.tts-du') ? q('.tts-du').value : '', back: q('.tts-db') ? q('.tts-db').value : '' };
    });
  }
  // the periods in time order, keeping each lesson in its period
  function sortPeriods() {
    const order = W.periods.map((p, i) => i).sort((a, b) => (mins(W.periods[a].s) || 0) - (mins(W.periods[b].s) || 0));
    if (order.every((v, i) => v === i)) return;
    const remap = g => { const n = {}; order.forEach((old, i) => { if (g[old]) n[i] = g[old]; }); return n; };
    W.periods = order.map(i => W.periods[i]); W.grid = { A: remap(W.grid.A), B: remap(W.grid.B) };
  }
  function check() {
    if (step === 0) {
      if (!W.periods.length) return 'Add at least one period.';
      const bad = W.periods.find(p => !p.name || mins(p.s) == null || mins(p.e) == null || mins(p.e) <= mins(p.s));
      if (bad) return `Check "${bad.name || 'a period without a name'}": it needs a name, and an end time after its start.`;
      sortPeriods();
    }
    if (step === 3) {
      const bad = W.days.find(d => !d.from || (d.to && d.to < d.from) || (d.type === 'half' && !d.until));
      if (bad) return bad.type === 'half' && !bad.until ? 'A half day needs the time school closes.' : 'Each day needs a date (and a last day after its first day).';
    }
    return '';
  }

  function render() {
    box.querySelector('.tts-steps').innerHTML = STEPS.map((n, i) => `<button class="${i === step ? 'on' : i < step ? 'done' : ''}" data-step="${i}"><b>${i + 1}</b> ${n}</button>`).join('');
    box.querySelector('.tts-body').innerHTML = [stepBells, stepWeeks, stepLessons, stepDays][step]();
    box.querySelector('[data-tts=back]').hidden = step === 0;
    box.querySelector('[data-tts=next]').hidden = step === 3;
    box.querySelector('.tts-err').textContent = '';
  }
  function go(n) {
    collect();
    if (n > step) { const err = check(); if (err) { box.querySelector('.tts-err').textContent = err; return; } }
    if (n === 2 && !W.twoWeek) week = 'A';
    step = Math.max(0, Math.min(3, n)); render();
  }

  async function save() {
    collect();
    const err = check(); if (err) { box.querySelector('.tts-err').textContent = err; return; }
    for (let i = 0; i < 4; i++) { const prev = step; step = i; const e2 = check(); step = prev; if (e2) { go(i); box.querySelector('.tts-err').textContent = e2; return; } }
    const weeks = W.twoWeek ? ['A', 'B'] : ['A'];
    // classes: the ones you have, then ones you archived yourself, then new ones
    const key = n => n.trim().toLowerCase();
    const active = {}, archivedMine = {};
    S.list().forEach(s => { if (!s.archived) active[key(s.name)] = s; else if (!s.archivedYear) archivedMine[key(s.name)] = s; });
    const names = new Set();
    weeks.forEach(w => Object.values(W.grid[w]).forEach(row => Object.values(row).forEach(n => names.add(n))));
    if (!names.size && !confirm('There are no lessons in your timetable yet. Save it anyway?')) return;
    const fresh = [...names].filter(n => !active[key(n)] && !archivedMine[key(n)]);
    const back = [...names].filter(n => !active[key(n)] && archivedMine[key(n)]);
    if ((fresh.length || back.length) && !confirm((fresh.length ? `New classes will be added:\n• ${fresh.join('\n• ')}\n\n` : '') + (back.length ? `These archived classes come back:\n• ${back.join('\n• ')}\n\n` : '') + 'Save the timetable?')) return;
    const keep = S.data.currentId, ids = {};
    names.forEach(n => {
      const k = key(n);
      if (active[k]) ids[k] = active[k].id;
      else if (archivedMine[k]) { delete archivedMine[k].archived; ids[k] = archivedMine[k].id; }
      else { ids[k] = S.create(n).id; active[k] = S.data.screens[ids[k]]; }
    });
    S.setCurrent(keep);
    const entries = [];
    weeks.forEach(w => W.periods.forEach((p, pi) => DAYS.forEach(([d]) => {
      const n = (W.grid[w][pi] || {})[d];
      if (n) entries.push({ w: W.twoWeek ? w : null, d, s: mins(p.s), e: mins(p.e), p: p.name, id: ids[key(n)] });
    })));
    const holidays = W.days.filter(d => d.type !== 'away').map(d => ({
      what: d.what || TYPES[d.type].label.replace(/^\S+\s/, ''), from: d.from, to: TYPES[d.type].range && d.to ? d.to : d.from,
      back: TYPES[d.type].back && W.twoWeek && d.back ? d.back : null, kind: d.type, until: TYPES[d.type].until && d.until ? mins(d.until) : null
    })).sort((a, b) => (a.from < b.from ? -1 : 1));
    const away = W.days.filter(d => d.type === 'away').map(d => ({ what: d.what || 'Away', from: d.from, to: d.to || d.from })).sort((a, b) => (a.from < b.from ? -1 : 1));
    const old = S.data.timetable;
    const thisMonday = ymd(mondayOf(new Date()));
    S.data.timetable = {
      entries, twoWeek: W.twoWeek,
      bells: W.periods.map(p => ({ s: mins(p.s), e: mins(p.e), brk: !!p.brk })),
      periods: W.periods.map(p => ({ name: p.name, s: mins(p.s), e: mins(p.e), brk: !!p.brk })),
      holidays, away,
      yearEnd: holidays.filter(h => h.kind === 'yearEnd').map(h => h.to).sort().pop() || null,
      yearStart: holidays.filter(h => h.kind === 'yearStart').map(h => h.from).sort().pop() || null,
      anchor: W.twoWeek ? (old && old.twoWeek && CB.timetable.weekOf(new Date()) === W.thisWeek ? old.anchor : { monday: thisMonday, week: W.thisWeek }) : { monday: thisMonday, week: 'A' },
      file: 'Set up in ClassBoard', imported: new Date().toISOString()
    };
    if (S.data.settings) delete S.data.settings.yearEndDone;
    S.saveNow();
    close();
    CB.timetable.changed();
    CB.toast(`Timetable saved: ${entries.length} lessons${W.twoWeek ? ' over 2 weeks' : ''}.`);
  }

  function close() { if (box) { box.remove(); box = null; } document.removeEventListener('keydown', onKey, true); }
  function onKey(e) { if (e.key === 'Escape' && box) { e.stopPropagation(); e.preventDefault(); if (confirm('Close without saving?')) close(); } }

  function open() {
    W = load(); step = S.data.timetable ? 2 : 0; week = (W.twoWeek && W.thisWeek) || 'A';
    box = document.createElement('div');
    box.id = 'ttSetup';
    box.innerHTML = `<div class="tts-box">
      <div class="cp-head"><h2>🗓️ ${S.data.timetable ? 'Change your timetable' : 'Set up your timetable'}</h2><button class="tts-x" data-tts="cancel" title="Close without saving">✕</button></div>
      <div class="tts-steps"></div>
      <div class="tts-body"></div>
      <div class="tts-foot"><span class="tts-err"></span><button class="cp-pill" data-tts="cancel">Cancel</button><button class="cp-pill" data-tts="back">◀ Back</button><button class="cp-pill" data-tts="next">Next ▶</button><button class="cp-pill primary" data-tts="save">✓ Save timetable</button></div>
    </div>`;
    document.body.appendChild(box);
    box.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.step != null) return go(+b.dataset.step);
      if (b.dataset.week) { collect(); week = b.dataset.week; render(); return; }
      if (b.dataset.delp != null) { collect(); W.periods.splice(+b.dataset.delp, 1); const fix = g => { const n = {}; Object.keys(g).forEach(k => { const i = +k; if (i < +b.dataset.delp) n[i] = g[k]; else if (i > +b.dataset.delp) n[i - 1] = g[k]; }); return n; }; W.grid = { A: fix(W.grid.A), B: fix(W.grid.B) }; render(); return; }
      if (b.dataset.deld != null) { collect(); W.days.splice(+b.dataset.deld, 1); render(); return; }
      const a = b.dataset.tts;
      if (a === 'cancel') { if (confirm('Close without saving?')) close(); }
      if (a === 'back') go(step - 1);
      if (a === 'next') go(step + 1);
      if (a === 'save') save();
      if (a === 'addp') { collect(); const last = W.periods[W.periods.length - 1]; const s = last ? mins(last.e) : 540; W.periods.push({ name: 'P' + (W.periods.filter(p => !p.brk).length + 1), s: hhmm(s), e: hhmm(Math.min(s + 60, 1439)), brk: false }); render(); }
      if (a === 'addd') { collect(); W.days.push({ type: 'off', what: '', from: '', to: '', until: '', back: '' }); render(); box.querySelector('.tts-days tbody tr:last-child .tts-df').focus(); }
      if (a === 'copyAB') { collect(); const from = week, to = week === 'A' ? 'B' : 'A'; const has = Object.values(W.grid[to]).some(r => Object.keys(r).length); if (has && !confirm(`Replace Week ${to} with a copy of Week ${from}?`)) return; W.grid[to] = JSON.parse(JSON.stringify(W.grid[from])); CB.toast(`Week ${to} is now the same as Week ${from}. Change what's different.`); }
    });
    box.addEventListener('change', e => {
      if (e.target.name === 'ttsw') { collect(); box.querySelector('.tts-this').hidden = !W.twoWeek; }
      if (e.target.classList.contains('tts-dt')) { collect(); render(); }
    });
    document.addEventListener('keydown', onKey, true);
    render();
  }

  CB.timetableSetup = { open };
})();
