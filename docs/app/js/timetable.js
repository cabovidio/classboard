/* Timetable: import from the Excel template, show it, and switch classes
   automatically at the start of each lesson. Also tells the clock when the
   current lesson ends. */
(function () {
  const S = CB.store;
  const $ = sel => document.querySelector(sel);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DAY_MATCH = [/^sun/i, /^mon/i, /^tue/i, /^wed/i, /^thu/i, /^fri/i, /^sat/i];

  const tt = () => S.data.timetable || null;
  const settings = () => (S.data.settings = S.data.settings || {});
  /* Timetable on / off: 'on' | 'today' (off until midnight, e.g. an off-timetable day) | 'off'.
     When it isn't on, ClassBoard doesn't switch class and the Lesson bar doesn't take lesson
     times from it (it uses times typed into its own settings, if any). */
  const dayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function mode() {
    if (settings().autoSwitch === false) return 'off';
    if (settings().ttOffDate === dayKey()) return 'today';
    return 'on';
  }
  const autoOn = () => mode() === 'on';

  /* ---------- Time helpers ---------- */
  const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  function toMinutes(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number') {
      const frac = v % 1;                       // Excel time = fraction of a day
      return frac >= 0 ? Math.round(frac * 1440) % 1440 : null;
    }
    const m = String(v).trim().match(/^(\d{1,2})[:.](\d{2})(?:[:.]\d{2})?\s*(am|pm)?$/i);
    if (!m) return null;
    let h = +m[1];
    const min = +m[2];
    if (m[3]) { const pm = /pm/i.test(m[3]); if (h === 12) h = pm ? 12 : 0; else if (pm) h += 12; }
    return h < 24 && min < 60 ? h * 60 + min : null;
  }
  function mondayOf(d) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
    return x;
  }
  const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

  function weekLabel(date) {
    const t = tt();
    if (!t || !t.twoWeek) return null;
    // the latest restart point on or before this week: the teacher's own "This week is" choice,
    // or a holiday row with "Back on" Week A/B (the first school week after the holiday is that week)
    const mon = ymd(mondayOf(date));
    let anchor = t.anchor;
    (t.holidays || []).forEach(h => {
      if (!h.back) return;
      const [y, m, d] = h.to.split('-').map(Number);
      const back = new Date(y, m - 1, d + 1);
      while (back.getDay() === 0 || back.getDay() === 6) back.setDate(back.getDate() + 1);   // skip the weekend
      const start = ymd(mondayOf(back));
      if (start <= mon && start > anchor.monday) anchor = { monday: start, week: h.back };
    });
    const [y, mo, da] = anchor.monday.split('-').map(Number);
    const weeks = Math.round((mondayOf(date) - new Date(y, mo - 1, da)) / (7 * 864e5));
    const even = ((weeks % 2) + 2) % 2 === 0;
    return even ? anchor.week : (anchor.week === 'A' ? 'B' : 'A');
  }

  // Excel date (serial number) or typed date (21/12/2026, 21-12-26, 2026-12-21) → 'YYYY-MM-DD'
  function toDate(v) {
    if (v == null || v === '') return null;
    if (typeof v === 'number' && v > 20000) { const d = new Date(1899, 11, 30 + Math.floor(v)); return ymd(d); }
    const t = String(v).trim();
    let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
    if (m) return ymd(new Date(+m[1], +m[2] - 1, +m[3]));
    m = t.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/);   // UK order: day/month/year
    if (m) return ymd(new Date(m[3].length === 2 ? 2000 + +m[3] : +m[3], +m[2] - 1, +m[1]));
    return null;
  }
  const holidayOn = date => { const t = tt(), k = ymd(date); return t && (t.holidays || []).find(h => h.from <= k && k <= h.to) || null; };

  /* Holidays sheet: What | From | To | Back on (optional: Week A or Week B) */
  function parseHolidays(rows) {
    const hi = rows.findIndex(r => r.some(c => typeof c === 'string' && /^(from|start date|first day)/i.test(c.trim())));
    if (hi < 0) return [];
    const h = rows[hi].map(c => (typeof c === 'string' ? c.trim() : ''));
    const fromC = h.findIndex(x => /^(from|start date|first day)/i.test(x));
    const toC = h.findIndex(x => /^(to|until|end date|last day)/i.test(x));
    let whatC = h.findIndex(x => /what|name|reason|holiday|description|event/i.test(x));
    if (whatC === fromC) whatC = -1;
    const backC = h.findIndex(x => /back|week after|return/i.test(x));
    const out = [];
    rows.slice(hi + 1).forEach(r => {
      const from = toDate(r[fromC]);
      if (!from) return;
      let to = toC >= 0 ? toDate(r[toC]) : null;
      if (!to || to < from) to = from;
      const what = whatC >= 0 && r[whatC] != null ? String(r[whatC]).trim() : '';
      const bm = backC >= 0 && r[backC] != null ? String(r[backC]).match(/\b([AB])\s*$/i) : null;
      out.push({ what, from, to, back: bm ? bm[1].toUpperCase() : null });
    });
    return out.sort((a, b) => (a.from < b.from ? -1 : 1));
  }

  /* ---------- Reading the Excel file ---------- */
  function parseSheet(rows, week) {
    const headerIdx = rows.findIndex(r => r.some(c => typeof c === 'string' && DAY_MATCH.some(re => re.test(c.trim()))));
    if (headerIdx < 0) return [];
    const header = rows[headerIdx].map(c => (typeof c === 'string' ? c.trim() : ''));
    const col = re => header.findIndex(h => re.test(h));
    const startCol = col(/^start|^from|^begin/i);
    const endCol = col(/^end|^finish|^to$|^until/i);
    const periodCol = col(/period|lesson|^p$/i);
    const days = [];
    header.forEach((h, i) => { const d = DAY_MATCH.findIndex(re => re.test(h)); if (d >= 0) days.push({ d, i }); });
    if (startCol < 0 || endCol < 0) throw new Error('Could not find the Start and End columns');

    const out = [];
    out.bells = [];   // every row with times, including Break and Lunch, so we know what follows each lesson
    rows.slice(headerIdx + 1).forEach(r => {
      const s = toMinutes(r[startCol]), e = toMinutes(r[endCol]);
      if (s == null || e == null || e <= s) return;
      const period = periodCol >= 0 && r[periodCol] != null ? String(r[periodCol]).trim() : '';
      out.bells.push({ s, e, brk: /break|lunch|recess|dinner/i.test(period) });
      days.forEach(({ d, i }) => {
        const name = r[i] == null ? '' : String(r[i]).trim();
        if (name) out.push({ w: week, d, s, e, p: period, name });
      });
    });
    return out;
  }

  async function importFile(file) {
    let sheets;
    try {
      if (/\.csv$/i.test(file.name)) {
        const text = await file.text();
        sheets = [{ name: 'Week A', rows: text.split(/\r?\n/).map(l => l.split(/[,;\t]/).map(x => x.replace(/^"|"$/g, '').trim())) }];
      } else {
        sheets = await CB.readXlsx(await file.arrayBuffer());
      }
    } catch (e) {
      console.error(e);
      CB.toast('Could not read that file. Save it as an Excel .xlsx file and try again.');
      return;
    }
    const sheetA = sheets.find(s => /week\s*a/i.test(s.name)) || sheets.find(s => parseSafe(s.rows, 'A').length) || null;
    const sheetB = sheets.find(s => /week\s*b/i.test(s.name));
    const sheetH = sheets.find(s => /holiday|inset|days? off|closure/i.test(s.name));
    const holidays = sheetH ? parseHolidays(sheetH.rows) : [];
    let entries = [], bells = [];
    try {
      if (sheetA) { entries = parseSheet(sheetA.rows, 'A'); bells = entries.bells || []; }
      if (sheetB) { const b = parseSheet(sheetB.rows, 'B'); entries = entries.concat(b); if (!bells.length) bells = b.bells || []; }
    } catch (e) { CB.toast(e.message + '. Use the template layout.'); return; }
    if (!entries.length) { CB.toast('No lessons found. Check the classes are typed in the day columns.'); return; }

    const twoWeek = entries.some(x => x.w === 'B');
    if (!twoWeek) entries.forEach(x => { x.w = null; });

    // Match class names to ClassBoard classes; offer to create the missing ones.
    const byName = {};
    S.list().forEach(s => { byName[s.name.trim().toLowerCase()] = s.id; });
    const missing = [...new Set(entries.map(x => x.name).filter(n => !byName[n.toLowerCase()]))];
    // classes in the timetable that are archived come back automatically
    const toRestore = [...new Set(entries.map(x => byName[x.name.toLowerCase()]).filter(id => id && S.data.screens[id].archived))];
    if (toRestore.length && !confirm(`These archived classes are in this timetable and will be restored:\n\n• ${toRestore.map(id => S.data.screens[id].name).join('\n• ')}\n\nContinue?`)) return;
    toRestore.forEach(id => { delete S.data.screens[id].archived; });
    if (missing.length) {
      const ok = confirm(`These classes are not in ClassBoard yet and will be added:\n\n• ${missing.join('\n• ')}\n\nContinue?`);
      if (!ok) return;
      const keep = S.data.currentId;
      missing.forEach(n => { byName[n.toLowerCase()] = S.create(n).id; });
      S.setCurrent(keep);
    }
    entries.forEach(x => { x.id = byName[x.name.toLowerCase()]; delete x.name; });

    const old = tt();
    S.data.timetable = {
      entries, twoWeek, bells, holidays,
      anchor: old && old.twoWeek && twoWeek ? old.anchor : { monday: ymd(mondayOf(new Date())), week: 'A' },
      file: file.name, imported: new Date().toISOString()
    };
    S.saveNow();
    lastKey = null;
    CB.app.renderSelect();
    render();
    CB.toast(`Timetable imported: ${entries.length} lessons${twoWeek ? ' over 2 weeks' : ''}${holidays.length ? `, ${holidays.length} holiday${holidays.length > 1 ? 's' : ''} and days off` : ''}.`);
    tick();
  }
  function parseSafe(rows, w) { try { return parseSheet(rows, w); } catch (e) { return []; } }

  /* ---------- Current / next lesson ---------- */
  function lessonsOn(date) {
    const t = tt(); if (!t) return [];
    if (holidayOn(date)) return [];   // holidays, INSET and other days off: no lessons
    const w = weekLabel(date);
    return t.entries.filter(x => x.d === date.getDay() && (!t.twoWeek || x.w === w) && S.data.screens[x.id] && !S.data.screens[x.id].archived)
      .sort((a, b) => a.s - b.s);
  }
  function now() {
    const d = new Date();
    const mins = d.getHours() * 60 + d.getMinutes();
    const today = lessonsOn(d);
    return {
      current: today.find(x => x.s <= mins && mins < x.e) || null,
      next: today.find(x => x.s > mins) || null
    };
  }

  function straightOn(end) {
    const t = tt(); if (!t) return false;
    if (t.bells && t.bells.length) return t.bells.some(b => !b.brk && b.s === end);
    return t.entries.some(x => x.s === end);   // timetables imported before bell times were kept
  }

  CB.timetable = {
    // Lesson end time for a class, if it is being taught right now
    endFor(classId) { if (!autoOn()) return null; const c = now().current; return c && c.id === classId ? hhmm(c.e) : null; },
    // Start and end ("HH:MM") of the lesson this class is in right now, if any
    // straightOn: true if pupils go straight into another lesson when this one ends (no break or lunch)
    lessonFor(classId) {
      if (!autoOn()) return null;
      const c = now().current;
      return c && c.id === classId ? { start: hhmm(c.s), end: hhmm(c.e), straightOn: straightOn(c.e) } : null;
    },
    // The next lesson of a class from now on (looks up to 4 weeks ahead, or 7 weeks when holidays
    // are listed so it can look past a long summer break; knows Week A/B and skips holidays)
    // Why there's no next lesson: 'none' (no timetable), 'absent' (class not in it), 'far' (nothing in 4 weeks)
    nextWhyNot(classId) {
      const t = tt(); if (!t) return 'none';
      if (!t.entries.some(x => x.id === classId)) return 'absent';
      if (holidayOn(new Date())) return 'holiday';
      return 'far';
    },
    nextFor(classId) {
      const t = tt(); if (!t) return null;
      const d0 = new Date(), mins = d0.getHours() * 60 + d0.getMinutes();
      for (let i = 0; i < ((t.holidays || []).length ? 56 : 28); i++) {
        const day = new Date(d0.getFullYear(), d0.getMonth(), d0.getDate() + i);
        const x = lessonsOn(day).find(l => l.id === classId && (i > 0 || l.s > mins));
        if (x) return { date: day, daysAhead: i, period: x.p || '', start: hhmm(x.s), end: hhmm(x.e), straightOn: straightOn(x.e) };
      }
      return null;
    },
    holidayOn,
    lessonsOn,
    // a weekday that isn't a holiday, INSET or other day off
    schoolDay(date) { const d = date.getDay(); return d !== 0 && d !== 6 && !holidayOn(date); },
    mode,
    setMode,
    // is this class in the timetable at all?
    has(classId) { const t = tt(); return !!(t && t.entries.some(x => x.id === classId)); },
    weekOf: weekLabel,
    upcomingHolidays() { const k = ymd(new Date()); return ((tt() || {}).holidays || []).filter(h => h.to >= k); },
    next() {
      const n = now().next;
      return n ? { name: S.data.screens[n.id].name, at: hhmm(n.s) } : null;
    }
  };

  /* ---------- Auto-switch ---------- */
  let lastKey = null;
  function tick() {
    const c = now().current;
    const key = c ? [ymd(new Date()), c.d, c.s, c.id].join('|') : null;
    if (!c) { lastKey = null; return; }
    if (key === lastKey) return;
    lastKey = key;
    if (!autoOn()) return;
    if (c.id !== S.data.currentId) {
      CB.app.switchTo(c.id);
      CB.toast(`Now: ${S.data.screens[c.id].name}${c.p ? ' (' + c.p + ')' : ''} until ${hhmm(c.e)}`);
    }
  }
  setInterval(tick, 15000);

  function setMode(m) {
    const st = settings();
    st.autoSwitch = m !== 'off';
    if (m === 'today') st.ttOffDate = dayKey(); else delete st.ttOffDate;
    S.saveNow();
    render();
    CB.toast(m === 'on' ? '🗓️ Timetable on: ClassBoard follows your lessons again.'
      : m === 'today' ? '🗓️ Timetable off for today. It comes back on by itself tomorrow.'
      : '🗓️ Timetable off: no class switching or lesson times until you switch it back on.');
    if (m === 'on') { lastKey = null; tick(); }
    document.dispatchEvent(new CustomEvent('cb-timetable-mode'));
  }

  /* ---------- Timetable panel ---------- */
  function render() {
    const t = tt();
    const body = $('#ttBody');
    const status = $('#ttStatus');
    $('#ttAuto').classList.toggle('on', autoOn());
    $('#ttAuto').textContent = { on: '🗓️ Timetable: on', today: '⏸ Timetable: off for today', off: '⏸ Timetable: off' }[mode()];
    $('#ttAuto').title = 'Click to change: on → off for today → off';
    $('#ttAuto').hidden = $('#ttClear').hidden = !t;
    $('#ttWeek').hidden = !(t && t.twoWeek);

    if (!t) {
      status.textContent = '';
      body.innerHTML = `<div class="tt-empty">
        <p><b>Set up your timetable in 3 steps:</b></p>
        <ol>
          <li>Click <b>Download template</b>. It's also in the <code>templates</code> folder inside ClassBoard.</li>
          <li>Open it in Excel, fill in your bell times and classes, and save it.</li>
          <li>Click <b>Import Excel file</b> and choose the file.</li>
        </ol>
        <p>ClassBoard will then open the right class at the start of each lesson and set the clock's lesson end time.</p>
      </div>`;
      return;
    }

    const thisWeek = weekLabel(new Date());
    $('#ttWeek').innerHTML = 'This week is ' + ['A', 'B'].map(w =>
      `<button data-week="${w}" class="${w === thisWeek ? 'on' : ''}">Week ${w}</button>`).join('');

    const n = now();
    const hol = holidayOn(new Date());
    status.innerHTML = hol ? `🏖️ Today is a day off${hol.what ? ': <b>' + esc(hol.what) + '</b>' : ''}` : (n.current ? `Now: <b>${esc(S.data.screens[n.current.id].name)}</b> until ${hhmm(n.current.e)}` : 'No lesson right now') +
      (n.next ? ` · Next: <b>${esc(S.data.screens[n.next.id].name)}</b> at ${hhmm(n.next.s)}` : '');

    const weeks = t.twoWeek ? ['A', 'B'] : [null];
    const usedDays = [1, 2, 3, 4, 5].concat([6, 0].filter(d => t.entries.some(x => x.d === d)));
    body.innerHTML = weeks.map(w => {
      const list = t.entries.filter(x => x.w === w);
      const slots = [...new Map(list.map(x => [x.s + '-' + x.e, x])).values()].sort((a, b) => a.s - b.s);
      const todayCol = new Date().getDay();
      return `${w ? `<h3>Week ${w}${w === thisWeek ? ' <span class="tt-this">this week</span>' : ''}</h3>` : ''}
        <table class="tt-grid"><thead><tr><th></th>${usedDays.map(d =>
          `<th class="${w === thisWeek || !w ? (d === todayCol ? 'today' : '') : ''}">${DAY_NAMES[d]}</th>`).join('')}</tr></thead>
        <tbody>${slots.map(sl => `<tr><th>${esc(sl.p || '')}<small>${hhmm(sl.s)}–${hhmm(sl.e)}</small></th>${usedDays.map(d => {
          const x = list.find(y => y.d === d && y.s === sl.s && y.e === sl.e);
          if (!x || !S.data.screens[x.id] || S.data.screens[x.id].archived) return '<td></td>';
          const live = n.current === x || (n.current && n.current.d === x.d && n.current.s === x.s && n.current.id === x.id && n.current.w === x.w);
          return `<td><button class="tt-chip${live ? ' live' : ''}" data-id="${x.id}" title="Open this class">${esc(S.data.screens[x.id].name)}</button></td>`;
        }).join('')}</tr>`).join('')}</tbody></table>`;
    }).join('') + holidayList(t) + `<p class="tt-file">Imported from ${esc(t.file)} on ${new Date(t.imported).toLocaleDateString('en-GB')}.</p>`;
  }

  function holidayList(t) {
    const k = ymd(new Date());
    const list = (t.holidays || []).filter(h => h.to >= k);
    const nice = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); };
    if (!(t.holidays || []).length) return `<p class="tt-file">No holidays or days off listed. Add them on the <b>Holidays</b> sheet of the template so "Next lesson" skips them.</p>`;
    return `<h3>Holidays and days off</h3>` + (list.length ? `<ul class="tt-hols">${list.map(h =>
      `<li><b>${esc(h.what || 'Day off')}</b> ${nice(h.from)}${h.to !== h.from ? ' – ' + nice(h.to) : ''}${h.back ? ` <small>(back on Week ${h.back})</small>` : ''}</li>`).join('')}</ul>`
      : '<p class="tt-file">All the listed holidays are over.</p>');
  }

  function open() { render(); $('#ttPanel').hidden = false; }
  function close() { $('#ttPanel').hidden = true; }
  CB.timetable.open = open;

  $('#ttClose').addEventListener('click', close);
  $('#ttPanel').addEventListener('click', e => {
    if (e.target.id === 'ttPanel') return close();
    const chip = e.target.closest('.tt-chip');
    if (chip) { close(); CB.app.switchTo(chip.dataset.id); return; }
    const wk = e.target.closest('[data-week]');
    if (wk) {
      // Set which week the current week is; future weeks alternate from here.
      S.data.timetable.anchor = { monday: ymd(mondayOf(new Date())), week: wk.dataset.week };
      S.saveNow(); lastKey = null; render(); tick();
    }
  });
  $('#ttImportBtn').addEventListener('click', () => $('#ttFile').click());
  $('#ttFile').addEventListener('change', e => {
    const f = e.target.files[0]; e.target.value = '';
    if (f) importFile(f);
  });
  $('#ttAuto').addEventListener('click', () => setMode({ on: 'today', today: 'off', off: 'on' }[mode()]));
  $('#ttClear').addEventListener('click', () => {
    if (!confirm('Remove the timetable? Your classes stay as they are.')) return;
    delete S.data.timetable; S.saveNow(); render();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

  tick();
})();
