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
      // after a holiday the cycle restarts on the first school day after it; at the start of the year, on that day
      const [y, m, d] = (h.kind === 'yearStart' ? h.from : h.to).split('-').map(Number);
      const back = new Date(y, m - 1, d + (h.kind === 'yearStart' ? 0 : 1));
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
  /* Holidays sheet rows are of three kinds:
     - a day off (holiday, INSET, bank holiday): no lessons
     - a half day: a time in "Open until", so lessons stop at that time
     - "End of school year": the last day of term (lessons as usual, or until "Open until");
       after it the timetable is over: no next lessons, and ClassBoard offers to start a new year */
  // days with no lessons: holidays ('off'), INSET days ('inset') and days the school is closed ('closed')
  const isOff = h => !h.kind || h.kind === 'off' || h.kind === 'inset' || h.kind === 'closed';
  const holidayOn = date => { const t = tt(), k = ymd(date); return t && (t.holidays || []).find(h => isOff(h) && h.from <= k && k <= h.to) || null; };
  // closing time (minutes) on a half day, or null
  function halfDayOn(date) {
    const t = tt(), k = ymd(date);
    const h = t && (t.holidays || []).find(x => !isOff(x) && x.until != null && x.from <= k && k <= x.to);
    return h ? h.until : null;
  }
  const yearEnd = () => { const t = tt(); return (t && t.yearEnd) || null; };
  /* The summer: after the last day of the year, until the first day of the next one (if one is given).
     Without a last day, the weeks just before the first day count as the summer. */
  function afterYearEnd(date) {
    const t = tt(); if (!t) return false;
    const k = ymd(date), ye = t.yearEnd || null, ys = t.yearStart || null;
    if (ys && k >= ys && (!ye || ye < ys)) return false;          // the new year has started
    if (ye && k > ye) return true;
    if (ys && k < ys && !ye) {
      const [y, m, d] = ys.split('-').map(Number);
      return k > ymd(new Date(y, m - 1, d - 70));
    }
    return false;
  }
  // days the teacher is away (training, trips) while school carries on: lessons still happen
  const awayOn = date => { const t = tt(), k = ymd(date); return t && (t.away || []).find(h => h.from <= k && k <= h.to) || null; };
  const YEAR_END = /end\s+of\s+(the\s+)?((school|academic)\s+)?year|last\s+day\s+of\s+(the\s+)?((school|academic)\s+)?year/i;
  const YEAR_START = /(start|beginning)\s+of\s+(the\s+)?((school|academic)\s+)?year|first\s+day\s+of\s+(the\s+)?((school|academic)\s+)?year/i;
  const INSET = /\binset\b|training day|staff day|teacher day/i, CLOSED = /school\s+closed|closure|closed|snow|strike|polling/i;

  /* Holidays sheet: What | From | To | Back on (optional: Week A or Week B) | Open until (optional time) */
  function parseHolidays(rows) {
    const hi = rows.findIndex(r => r.some(c => typeof c === 'string' && /^(from|start date|first day)/i.test(c.trim())));
    if (hi < 0) return [];
    const h = rows[hi].map(c => (typeof c === 'string' ? c.trim() : ''));
    const fromC = h.findIndex(x => /^(from|start date|first day)/i.test(x));
    const toC = h.findIndex(x => /^(to|until|end date|last day)/i.test(x));
    let whatC = h.findIndex(x => /what|name|reason|holiday|description|event/i.test(x));
    if (whatC === fromC) whatC = -1;
    const backC = h.findIndex(x => /back|week after|return/i.test(x));
    const untilC = h.findIndex(x => /open until|clos|half day|finish(es)? at|school ends/i.test(x));
    const out = [];
    rows.slice(hi + 1).forEach(r => {
      const from = toDate(r[fromC]);
      if (!from) return;
      let to = toC >= 0 ? toDate(r[toC]) : null;
      if (!to || to < from) to = from;
      const what = whatC >= 0 && r[whatC] != null ? String(r[whatC]).trim() : '';
      const bm = backC >= 0 && r[backC] != null ? String(r[backC]).match(/\b([AB])\s*$/i) : null;
      const until = untilC >= 0 ? toMinutes(r[untilC]) : null;
      const kind = YEAR_END.test(what) ? 'yearEnd' : YEAR_START.test(what) ? 'yearStart' : until != null ? 'half' : INSET.test(what) ? 'inset' : CLOSED.test(what) ? 'closed' : 'off';
      out.push({ what, from, to, back: bm ? bm[1].toUpperCase() : null, kind, until: until != null && until > 0 ? until : null });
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
      out.bells.push({ s, e, brk: /break|lunch|recess|dinner/i.test(period), name: period });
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
    const sheetAway = sheets.find(s => /away|absen|out of school|training|cover/i.test(s.name) && s !== sheetH);
    const away = sheetAway ? parseHolidays(sheetAway.rows).map(({ what, from, to }) => ({ what, from, to })) : [];
    const ye = holidays.filter(h => h.kind === 'yearEnd').map(h => h.to).sort().pop() || null;
    const ys = holidays.filter(h => h.kind === 'yearStart').map(h => h.from).sort().pop() || null;
    let entries = [], bells = [];
    try {
      if (sheetA) { entries = parseSheet(sheetA.rows, 'A'); bells = entries.bells || []; }
      if (sheetB) { const b = parseSheet(sheetB.rows, 'B'); entries = entries.concat(b); if (!bells.length) bells = b.bells || []; }
    } catch (e) { CB.toast(e.message + '. Use the template layout.'); return; }
    if (!entries.length) { CB.toast('No lessons found. Check the classes are typed in the day columns.'); return; }

    const twoWeek = entries.some(x => x.w === 'B');
    if (!twoWeek) entries.forEach(x => { x.w = null; });

    // Match class names to ClassBoard classes. Classes you have now are used as they are. A name that
    // only matches an archived class is offered as a choice: bring that class back, or start a fresh one
    // (ticked to begin with for classes you archived yourself, e.g. when you were at another school;
    // not ticked for last year's classes, which usually share a name but not the pupils).
    const key = n => n.trim().toLowerCase();
    const byName = {}, archivedByName = {};
    S.list().forEach(s => { if (s.archived) archivedByName[key(s.name)] = s; else byName[key(s.name)] = s.id; });
    const names = [...new Set(entries.map(x => x.name))];
    const unmatched = names.filter(n => !byName[key(n)]);
    const oldOnes = unmatched.filter(n => archivedByName[key(n)]);
    if (unmatched.length) {
      const box = await CB.modal('Classes in this timetable', `
        ${oldOnes.length ? `<p>These names match archived classes. Tick the ones to <b>bring back</b> with their board (background, widgets, notes). The others start as fresh, empty classes; the archived ones stay archived.</p>
        <div class="md-checks">${oldOnes.map(n => { const o = archivedByName[key(n)]; return `<label><input type="checkbox" value="${esc(o.id)}"${o.archivedYear ? '' : ' checked'}> <b>${esc(o.name)}</b> <small>${o.archivedYear ? 'archived with ' + esc(o.archivedYear) : 'archived'}</small></label>`; }).join('')}</div>` : ''}
        ${unmatched.length > oldOnes.length || oldOnes.length ? `<p>${oldOnes.length ? 'Any not ticked, and these, will be' : 'These classes are not in ClassBoard yet and will be'} added as new classes:</p>
        <p class="md-list">${unmatched.filter(n => !archivedByName[key(n)]).map(n => '<b>' + esc(n) + '</b>').join(', ') || '<i>(only the ones not ticked above)</i>'}</p>` : ''}`, 'Import');
      if (!box) return;
      const keep = S.data.currentId;
      const reuse = new Set([...box.querySelectorAll('.md-checks input:checked')].map(i => i.value));
      unmatched.forEach(n => {
        const o = archivedByName[key(n)];
        if (o && reuse.has(o.id)) { delete o.archived; delete o.archivedYear; byName[key(n)] = o.id; }
        else byName[key(n)] = S.create(n).id;
      });
      S.setCurrent(keep);
    }
    entries.forEach(x => { x.id = byName[key(x.name)]; delete x.name; });
    // the empty class made at the end of last year isn't needed any more
    const used = new Set(entries.map(x => x.id));
    S.list().filter(s => s.placeholder && !s.widgets.length && !used.has(s.id)).forEach(s => {
      if (S.data.currentId === s.id) { const n = S.list().find(o => !o.archived && o.id !== s.id); if (n) S.setCurrent(n.id); }
      S.remove(s.id);
    });
    S.list().forEach(s => { delete s.placeholder; });

    const old = tt();
    S.data.timetable = {
      entries, twoWeek, bells: bells.map(({ s, e, brk }) => ({ s, e, brk })), holidays, away, yearEnd: ye, yearStart: ys,
      periods: bells.map((b, i) => ({ name: b.name || 'P' + (i + 1), s: b.s, e: b.e, brk: b.brk })),
      anchor: old && old.twoWeek && twoWeek ? old.anchor : { monday: ymd(mondayOf(new Date())), week: 'A' },
      file: file.name, imported: new Date().toISOString()
    };
    S.saveNow();
    lastKey = null;
    CB.app.renderSelect();
    render();
    const offN = holidays.filter(isOff).length, halfN = holidays.filter(h => h.until != null).length;
    CB.toast(`Timetable imported: ${entries.length} lessons${twoWeek ? ' over 2 weeks' : ''}` +
      (offN ? `, ${offN} holiday${offN > 1 ? 's' : ''} and days off` : '') + (halfN ? `, ${halfN} half day${halfN > 1 ? 's' : ''}` : '') +
      (away.length ? `, ${away.length} day${away.length > 1 ? 's' : ''} you're away` : '') + (ye ? ', end of year ' + niceDate(ye) : '') + '.', 6000);
    if (S.data.settings) delete S.data.settings.yearEndDone;
    tick();
  }
  function parseSafe(rows, w) { try { return parseSheet(rows, w); } catch (e) { return []; } }

  /* ---------- Current / next lesson ---------- */
  function lessonsOn(date) {
    const t = tt(); if (!t) return [];
    if (holidayOn(date) || afterYearEnd(date)) return [];   // holidays, INSET, other days off, the summer
    const w = weekLabel(date);
    let list = t.entries.filter(x => x.d === date.getDay() && (!t.twoWeek || x.w === w) && S.data.screens[x.id] && !S.data.screens[x.id].archived);
    const until = halfDayOn(date);   // half day: lessons stop when school closes
    if (until != null) list = list.filter(x => x.s < until).map(x => (x.e > until ? Object.assign({}, x, { e: until }) : x));
    return list.sort((a, b) => a.s - b.s);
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
    const until = halfDayOn(new Date());
    if (until != null && end >= until) return false;   // school closes: home time
    if (t.bells && t.bells.length) return t.bells.some(b => !b.brk && b.s === end);
    return t.entries.some(x => x.s === end);   // timetables imported before bell times were kept
  }

  /* ---------- Days you're away: cover reminders (for you, not the class) ---------- */
  const parseYmd = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const niceDate = k => parseYmd(k).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const isSchoolDay = d => d.getDay() !== 0 && d.getDay() !== 6 && !holidayOn(d) && !afterYearEnd(d);
  const coverDays = () => (settings().coverDays == null ? 5 : settings().coverDays);   // a school week before
  // the school days you're away that need cover: within coverDays school days (all = every one to come)
  function coverDue(all) {
    const t = tt(); if (!t || !(t.away || []).length) return [];
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const tk = ymd(today), done = settings().coverDone || {}, out = [];
    t.away.forEach(a => {
      if (a.to < tk) return;
      for (let d = parseYmd(a.from > tk ? a.from : tk); ymd(d) <= a.to; d.setDate(d.getDate() + 1)) {
        if (!isSchoolDay(d)) continue;
        let ahead = 0;   // school days from tomorrow up to that day (0 = today)
        for (const x = new Date(today); x < d;) { x.setDate(x.getDate() + 1); if (isSchoolDay(x)) ahead++; }
        if (!all && ahead > coverDays()) continue;
        const lessons = lessonsOn(d);
        if (!lessons.length) continue;
        const k = ymd(d);
        out.push({ key: k, what: a.what, nice: niceDate(k), ahead, done: !!done[k],
          lessons: lessons.map(x => ({ name: S.data.screens[x.id].name, p: x.p || '', s: hhmm(x.s), e: hhmm(x.e) })) });
      }
    });
    return out.sort((a, b) => (a.key < b.key ? -1 : 1));
  }
  function coverDone(k, on) {
    const st = settings(); st.coverDone = st.coverDone || {};
    if (on) st.coverDone[k] = true; else delete st.coverDone[k];
    S.saveNow(); refreshNotices();
  }
  const lessonText = l => l.map(x => x.name + (x.p && !x.name.toLowerCase().includes(x.p.toLowerCase()) ? ' ' + x.p : '')).join(', ');

  /* ---------- End of the school year ---------- */
  function yearLabel(k) { const [y, m] = k.split('-').map(Number); const a = m >= 9 ? y : y - 1; return a + '–' + String(a + 1).slice(2); }
  function yearEndDue() {
    const y = yearEnd();
    if (!y || ymd(new Date()) <= y || settings().yearEndDone === y) return null;
    return S.list().some(s => !s.archived) ? yearLabel(y) : null;
  }
  function startNewYear() {
    const t = tt(), y = yearEnd(); if (!t || !y) return;
    const label = yearLabel(y), act = S.list().filter(s => !s.archived);
    if (!confirm(`Start a new school year?\n\nYour ${act.length} classes move to Archived → ${label}, with everything on their boards, and this year's timetable is put away.\n\nIn September, import your new timetable: you can choose then which classes, if any, to bring back.`)) return;
    act.forEach(s => { s.archivedYear = label; });
    S.data.pastTimetables = S.data.pastTimetables || {};
    S.data.pastTimetables[label] = t;
    delete S.data.timetable;
    settings().yearEndDone = y;
    CB.app.setArchived(act, true);   // archives, makes a fresh class if none is left, saves
    const fresh = S.current();
    if (fresh && !fresh.widgets.length) { fresh.placeholder = true; S.saveNow(); }   // removed again when the new timetable comes in
    render(); refreshNotices();
    CB.toast(`🎓 ${label} archived. Have a good summer! Import your new timetable when you have it.`, 7000);
  }

  /* ---------- Notices for you: in the class picker (C) and the Timetable panel ---------- */
  function noticesHtml() {
    let h = '';
    const ye = yearEndDue();
    if (ye) h += `<div class="cb-notice cb-notice-year"><span>🎓 The <b>${ye}</b> school year is over. Archive this year's classes so you can start fresh with next year's timetable.</span><button data-cb="newyear">📦 Start a new school year</button></div>`;
    coverDue().forEach(c => {
      h += `<div class="cb-notice cb-notice-cover${c.done ? ' done' : ''}"><span>${c.done ? '✅' : '📋'} <b>${c.done ? 'Cover set' : 'Set cover'}: ${esc(c.nice)}</b>${c.ahead === 0 ? ' (today)' : c.ahead === 1 ? ' (next school day)' : ''}${c.what ? ' · ' + esc(c.what) : ''}<br><small>${esc(lessonText(c.lessons))}</small></span>` +
        `<button data-cb="cover" data-k="${c.key}" data-on="${c.done ? '' : '1'}">${c.done ? 'Undo' : '✓ Cover set'}</button></div>`;
    });
    return h;
  }
  function fillNotices(el) {
    if (!el) return;
    el.innerHTML = noticesHtml();
    el.hidden = !el.innerHTML;
  }
  function refreshNotices() { fillNotices(document.getElementById('cpNotices')); if (!$('#ttPanel').hidden) render(); }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-cb]'); if (!b) return;
    if (b.dataset.cb === 'newyear') startNewYear();
    if (b.dataset.cb === 'cover') coverDone(b.dataset.k, !!b.dataset.on);
  });
  // once a day, when ClassBoard opens: a short reminder
  setTimeout(() => {
    const st = settings(); if (st.noticeDay === dayKey()) return;
    const due = coverDue().filter(c => !c.done), ye = yearEndDue();
    if (!due.length && !ye) return;
    st.noticeDay = dayKey(); S.save();
    CB.toast(ye ? `🎓 The ${ye} school year is over: press C to start a new one.`
      : `📋 Set cover for ${due[0].nice}${due[0].what ? ' (' + due[0].what + ')' : ''}: ${lessonText(due[0].lessons)}. Press C to tick it off.`, 9000);
  }, 2500);

  CB.timetable = {
    fillNotices,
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
      if (yearEnd() && ymd(new Date()) >= yearEnd()) return 'yearEnd';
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
    halfDayOn,
    awayOn,
    yearEnd,
    lessonsOn,
    // a weekday that isn't a holiday, INSET or other day off (and not after the end of the year)
    schoolDay(date) { const d = date.getDay(); return d !== 0 && d !== 6 && !holidayOn(date) && !afterYearEnd(date); },
    coverDue,
    coverDone,
    yearEndDue,
    startNewYear,
    mode,
    setMode,
    // is this class in the timetable at all?
    has(classId) { const t = tt(); return !!(t && t.entries.some(x => x.id === classId)); },
    weekOf: weekLabel,
    upcomingHolidays() { const k = ymd(new Date()); return ((tt() || {}).holidays || []).filter(h => isOff(h) && h.to >= k); },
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
        <p><b>Tell ClassBoard your timetable</b> and it opens the right class at the start of each lesson, runs the Lesson bar, counts lessons to your key dates and reminds you about cover.</p>
        <p><button class="cp-pill primary" data-tt-setup>✏️ Set up your timetable here</button> &nbsp;about 2 minutes: bell times, your lessons, holidays.</p>
        <p class="tt-file">Already have it in a spreadsheet? <b>Download template</b>, fill it in Excel, then <b>Import Excel file</b>.</p>
      </div>`;
      return;
    }

    const thisWeek = weekLabel(new Date());
    $('#ttWeek').innerHTML = 'This week is ' + ['A', 'B'].map(w =>
      `<button data-week="${w}" class="${w === thisWeek ? 'on' : ''}">Week ${w}</button>`).join('');

    const n = now();
    const hol = holidayOn(new Date()), half = halfDayOn(new Date()), aw = awayOn(new Date());
    status.innerHTML = (afterYearEnd(new Date()) ? '🎓 The school year is over. ' : '') +
      (aw ? `👤 You're away today${aw.what ? ': <b>' + esc(aw.what) + '</b>' : ''} · ` : '') +
      (half != null && !hol ? `🕛 Half day: school closes at ${hhmm(half)} · ` : '') + (hol ? `🏖️ Today is a day off${hol.what ? ': <b>' + esc(hol.what) + '</b>' : ''}` : (n.current ? `Now: <b>${esc(S.data.screens[n.current.id].name)}</b> until ${hhmm(n.current.e)}` : 'No lesson right now') +
      (n.next ? ` · Next: <b>${esc(S.data.screens[n.next.id].name)}</b> at ${hhmm(n.next.s)}` : ''));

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
    }).join('') + `<div class="tt-notices">${noticesHtml()}</div>` + holidayList(t) + awayList(t) + `<p class="tt-file">Imported from ${esc(t.file)} on ${new Date(t.imported).toLocaleDateString('en-GB')}.</p>`;
  }

  function holidayList(t) {
    const k = ymd(new Date());
    const list = (t.holidays || []).filter(h => h.to >= k);
    const nice = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); };
    if (!(t.holidays || []).length) return `<p class="tt-file">No holidays or days off listed. Add them on the <b>Holidays &amp; other no-class days</b> sheet of the template so "Next lesson" skips them.</p>`;
    return `<h3>Holidays and other no-class days</h3>` + (list.length ? `<ul class="tt-hols">${list.map(h =>
      `<li>${{ yearEnd: '🎓 ', yearStart: '🎒 ', half: '🕛 ', inset: '🏫 ', closed: '⛔ ' }[h.kind] || ''}<b>${esc(h.what || ({ half: 'Half day', inset: 'INSET day', closed: 'School closed', yearStart: 'First day of the school year' }[h.kind] || 'Day off'))}</b> ${nice(h.from)}${h.to !== h.from ? ' – ' + nice(h.to) : ''}` +
      `${h.kind === 'yearStart' ? ' <small>(first day of the school year)</small>' : ''}${h.kind === 'yearEnd' ? ' <small>(last day of the school year' + (h.until != null ? ', school closes at ' + hhmm(h.until) : '') + ')</small>' : h.kind === 'half' ? ` <small>(school closes at ${hhmm(h.until)})</small>` : ''}` +
      `${h.back ? ` <small>(back on Week ${h.back})</small>` : ''}</li>`).join('')}</ul>`
      : '<p class="tt-file">All the listed holidays are over.</p>');
  }

  function awayList(t) {
    const all = coverDue(true);
    if (!(t.away || []).length) return `<p class="tt-file">Away for training or a trip while school carries on? List those days on an <b>I'm away</b> sheet and ClassBoard reminds you to set cover.</p>`;
    return `<h3>Days you're away <small class="tt-sub">(reminder ${coverDays()} school days before: <button class="tt-mini" data-cdays="-1">−</button> <button class="tt-mini" data-cdays="1">+</button>)</small></h3>` +
      (all.length ? `<ul class="tt-hols">${all.map(c => `<li>${c.done ? '✅' : '👤'} <b>${esc(c.nice)}</b>${c.what ? ' ' + esc(c.what) : ''} <small>${esc(lessonText(c.lessons))}</small>` +
        ` <button class="tt-mini" data-cb="cover" data-k="${c.key}" data-on="${c.done ? '' : '1'}">${c.done ? 'Undo' : '✓ Cover set'}</button></li>`).join('')}</ul>` : '<p class="tt-file">No more days away with lessons to cover.</p>');
  }

  function open() { render(); $('#ttPanel').hidden = false; }
  // after the setup screens saved a timetable
  CB.timetable.changed = () => { lastKey = null; render(); refreshNotices(); CB.app.renderSelect(); tick(); };
  function close() { $('#ttPanel').hidden = true; }
  CB.timetable.open = open;

  $('#ttClose').addEventListener('click', close);
  $('#ttPanel').addEventListener('click', e => {
    if (e.target.id === 'ttPanel') return close();
    if (e.target.closest('[data-tt-setup]')) { close(); CB.timetableSetup.open(); return; }
    const chip = e.target.closest('.tt-chip');
    if (chip) { close(); CB.app.switchTo(chip.dataset.id); return; }
    const cd = e.target.closest('[data-cdays]');
    if (cd) { settings().coverDays = Math.max(0, Math.min(15, coverDays() + +cd.dataset.cdays)); S.saveNow(); refreshNotices(); render(); return; }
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
