/* 📅 Key dates: what's coming up for this class, nearest first, counted in LESSONS with this class
   (from the timetable, Week A/B and holidays included) and in SCHOOL DAYS (weekends, holidays and
   INSET days skipped).
   - Class dates (tests, mocks, home learning, deadlines, trips) are kept with the class (scr.dates).
   - Dates for all classes (parents' evening, mock week) are kept in settings.schoolDates.
   - The next holidays come from the timetable's Holidays sheet by themselves.
   Also used by the class tiles (next date on each tile) and the optional reminder when a lesson starts. */
(function () {
  const S = CB.store;
  const ICONS = { test: ['📝', 'Test'], home: ['🏠', 'Home learning due'], practical: ['🧪', 'Practical'],
    deadline: ['📄', 'Deadline'], trip: ['🚌', 'Trip'], other: ['📅', 'Event'] };
  const pad = n => String(n).padStart(2, '0');
  const key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const T = () => CB.timetable;
  const settings = () => (S.data.settings = S.data.settings || {});
  const schoolDay = d => (T() && T().schoolDay ? T().schoolDay(d) : d.getDay() !== 0 && d.getDay() !== 6);

  // school days left before it: from tomorrow to the day before (both counts are "left before")
  function schoolDaysUntil(k) {
    const end = parse(k), d = new Date(); d.setHours(0, 0, 0, 0);
    let n = 0;
    for (let i = 0; i < 500; i++) { d.setDate(d.getDate() + 1); if (d >= end) break; if (schoolDay(d)) n++; }
    return n;
  }
  // lessons with this class from now until the day before (null without a timetable for the class)
  function lessonsUntil(classId, k) {
    const t = T();
    if (!t || !t.has || !t.has(classId) || !t.lessonsOn) return null;
    const end = parse(k), now = new Date(), mins = now.getHours() * 60 + now.getMinutes();
    let n = t.lessonsOn(now).filter(x => x.id === classId && x.s > mins).length;
    const d = new Date(now); d.setHours(0, 0, 0, 0);
    for (let i = 0; i < 500; i++) {
      d.setDate(d.getDate() + 1);
      if (d >= end) break;
      n += t.lessonsOn(d).filter(x => x.id === classId).length;
    }
    return n;
  }
  // the date of this class's next lesson(s) from the timetable: n = 1 for "next lesson"
  function nextLessonDate(classId, n) {
    const t = T();
    if (!t || !t.has || !t.has(classId)) return null;
    const d = new Date(); d.setHours(0, 0, 0, 0);
    let seen = 0;
    for (let i = 0; i < 120; i++) {
      d.setDate(d.getDate() + 1);
      if (t.lessonsOn(d).some(x => x.id === classId) && ++seen >= n) return key(d);
    }
    return null;
  }

  function events(scr) {
    const today = key(new Date());
    const list = [];
    (scr.dates || []).forEach(e => list.push(Object.assign({ scope: 'class' }, e)));
    (settings().schoolDates || []).forEach(e => list.push(Object.assign({ scope: 'all' }, e)));
    // the next two holidays from the timetable (first day off)
    ((T() && T().upcomingHolidays && T().upcomingHolidays()) || []).filter(h => h.from > today).slice(0, 2).forEach(h => {
      const single = h.from === h.to;
      list.push({ id: 'h' + h.from, auto: true, icon: single ? 'other' : 'holiday', name: h.what || (single ? 'Day off' : 'Holiday'), date: h.from });
    });
    return list.filter(e => e.date >= today).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }
  // holidays get an icon that fits their name
  function holidayIcon(name) {
    const n = String(name).toLowerCase();
    if (/christmas|xmas|winter/.test(n)) return '🎄';
    if (/easter/.test(n)) return '🐣';
    if (/summer/.test(n)) return '☀️';
    if (/may|whit/.test(n)) return '🌷';
    if (/october|autumn/.test(n)) return '🍂';
    if (/february|feb/.test(n)) return '❄️';
    return '🏫';
  }
  const iconOf = e => (e.icon === 'holiday' ? holidayIcon(e.name) : (ICONS[e.icon] || ICONS.other)[0]);

  // how a date is counted: home learning in days (weekends included), the rest in lessons + school days
  const defaultCount = icon => (icon === 'home' ? 'days' : 'lessons');
  const countIn = e => (e.auto ? 'lessons' : e.count || defaultCount(e.icon));

  function describe(e, classId) {
    const now = new Date(), today = key(now);
    const tomorrow = key(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1));
    const days = schoolDaysUntil(e.date);
    const nice = parse(e.date).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    if (countIn(e) === 'days') {
      // counted in days, weekends included (home learning set online, things submitted online)
      const cal = Math.round((parse(e.date) - parse(today)) / 864e5);
      const t = cal === 0 ? 'Due today' : cal === 1 ? 'Due tomorrow' : 'Due in ' + cal + ' days';
      return { text: t, short: t, level: cal <= 1 ? 'now' : cal <= 3 ? 'soon' : 'ok', nice };
    }
    const lessons = e.auto ? null : lessonsUntil(classId, e.date);
    let text, short;
    if (e.date === today) { text = short = 'Today'; }
    else if (lessons === 0) { text = short = e.date === tomorrow ? 'Next lesson · tomorrow' : 'Next lesson'; if (e.date !== tomorrow) text += ' · ' + days + (days === 1 ? ' school day left' : ' school days left'); }
    else if (e.date === tomorrow) { text = short = 'Tomorrow'; }
    else {
      const dl = days === 1 ? '1 school day left' : days + ' school days left';
      const ll = lessons == null ? '' : lessons === 1 ? '1 lesson left' : lessons + ' lessons left';
      text = ll ? ll + ' · ' + dl : dl;
      short = ll || dl;
    }
    const level = e.date === today || (lessons != null ? lessons <= 1 : days <= 2) ? 'now'
      : (lessons != null ? lessons <= 4 : days <= 7) ? 'soon' : 'ok';
    return { text, short, level, nice };
  }

  /* ---------- On the class tiles: the next date within three weeks ---------- */
  function tileBadge(scr) {
    const limit = key(new Date(Date.now() + 21 * 864e5));
    const e = events(scr).find(x => !x.auto && x.date <= limit);
    if (!e) return null;
    const d = describe(e, scr.id);
    return { text: `${iconOf(e)} ${e.name}: ${d.short}`, level: d.level };
  }

  /* ---------- Optional reminder when a lesson with this class starts ---------- */
  const shownFor = new Set();
  setInterval(() => {
    const scr = S.current(); if (!scr || !scr.datesRemind || !T() || !T().lessonFor) return;
    const L = T().lessonFor(scr.id); if (!L) return;
    const now = new Date(), mins = now.getHours() * 60 + now.getMinutes();
    const [h, m] = String(L.start).split(':').map(Number);
    if (!(mins - (h * 60 + m) >= 0 && mins - (h * 60 + m) <= 3)) return;
    const k = scr.id + key(now) + L.start;
    if (shownFor.has(k)) return;
    shownFor.add(k);
    const limit = key(new Date(Date.now() + 21 * 864e5));
    const up = events(scr).filter(x => !x.auto && x.date <= limit).slice(0, 2);
    if (up.length) CB.toast(up.map(e => `${iconOf(e)} ${e.name}: ${describe(e, scr.id).short}`).join('   ·   '), 9000);
  }, 20000);

  CB.dates = { events, describe, tileBadge, iconOf, nextLessonDate };

  /* ---------- The widget ---------- */
  CB.registerWidget('dates', {
    label: 'Key dates', icon: '📅', size: { w: 0.3, h: 0.42 },
    mount(body, state, ctx) {
      const scr = () => S.current();
      body.innerHTML = `
        <div class="kd-list"></div>
        <div class="kd-tools">
          <button class="kd-add">＋ Add date</button>
          <label title="When a lesson with this class starts, show what's coming up for a few seconds"><input type="checkbox" class="kd-rem"> 🔔 Remind me at the start of the lesson</label>
        </div>
        <form class="kd-form" hidden>
          <div class="kd-ftitle">Add a date</div>
          <label>What <select class="kd-icon">${Object.entries(ICONS).map(([k, [i, n]]) => `<option value="${k}">${i} ${n}</option>`).join('')}</select></label>
          <label>Name <input class="kd-name" placeholder="e.g. Y11 Biology mock" maxlength="60"></label>
          <label title="Lessons: lessons with this class and school days left. Days: every day, weekends included (for things done at home or submitted online).">Count in <select class="kd-count"><option value="lessons">Lessons and school days</option><option value="days">Days (weekends included)</option></select></label>
          <label>Date <input type="date" class="kd-date"></label>
          <div class="kd-quick"></div>
          <label>For <select class="kd-scope"><option value="class">This class</option><option value="all">All classes</option></select></label>
          <div class="kd-err"></div>
          <div class="kd-row"><button type="button" class="kd-del" hidden>🗑 Remove</button><span></span><button type="button" class="kd-cancel">Cancel</button><button type="submit" class="kd-save">Save</button></div>
        </form>`;
      const $ = s => body.querySelector(s);
      const list = $('.kd-list'), form = $('.kd-form');
      let editing = null;   // { id, scope }

      function render() {
        const s = scr(), evs = events(s);
        $('.kd-rem').checked = !!s.datesRemind;
        if (!evs.length) {
          list.innerHTML = `<div class="kd-empty">No dates coming up.<br>Add tests, mocks, home learning or deadlines with ＋ Add date.${T() && T().has && T().has(s.id) ? '' : '<br><small>Import your timetable to count lessons, not just days.</small>'}</div>`;
          return;
        }
        list.innerHTML = evs.map(e => {
          const d = describe(e, s.id);
          return `<div class="kd-item kd-${d.level}${e.auto ? ' kd-auto' : ''}" data-id="${e.id}" data-scope="${e.scope || ''}">
            <span class="kd-ic">${iconOf(e)}</span>
            <span class="kd-main"><b>${esc(e.name)}</b><small>${d.nice}${e.scope === 'all' ? ' · all classes' : ''}${e.auto ? ' · from the timetable' : ''}</small></span>
            <span class="kd-left">${d.text}</span>
            ${e.auto ? '' : '<button class="kd-edit" title="Change or remove">✎</button>'}
          </div>`;
        }).join('');
      }

      function quickButtons() {
        const id = scr().id, q = $('.kd-quick');
        const inDays = n => key(new Date(Date.now() + n * 864e5));
        if ($('.kd-count').value === 'days') {
          q.innerHTML = `<button type="button" data-d="${inDays(7)}">In a week</button><button type="button" data-d="${inDays(14)}">In 2 weeks</button>`;
          return;
        }
        const n1 = nextLessonDate(id, 1), n2 = nextLessonDate(id, 2);
        q.innerHTML = (n1 ? `<button type="button" data-d="${n1}">Next lesson</button>` : '') +
          (n2 ? `<button type="button" data-d="${n2}">In 2 lessons</button>` : '') +
          `<button type="button" data-d="${inDays(7)}">In a week</button>`;
      }
      function openForm(e) {
        editing = e ? { id: e.id, scope: e.scope } : null;
        $('.kd-ftitle').textContent = e ? 'Change date' : 'Add a date';
        $('.kd-icon').value = e ? e.icon : 'test';
        $('.kd-count').value = e ? countIn(e) : 'lessons';
        $('.kd-name').value = e ? e.name : '';
        $('.kd-date').value = e ? e.date : '';
        $('.kd-scope').value = e ? e.scope : 'class';
        $('.kd-del').hidden = !e;
        $('.kd-err').textContent = '';
        quickButtons();
        form.hidden = false;
        setTimeout(() => $('.kd-name').focus(), 0);
      }
      const store = scope => (scope === 'all' ? (settings().schoolDates = settings().schoolDates || []) : (scr().dates = scr().dates || []));
      function removeEditing() {
        if (!editing) return;
        const arr = store(editing.scope), i = arr.findIndex(x => x.id === editing.id);
        if (i >= 0) arr.splice(i, 1);
      }

      $('.kd-add').addEventListener('click', () => openForm(null));
      $('.kd-quick').addEventListener('click', e => { const b = e.target.closest('[data-d]'); if (b) $('.kd-date').value = b.dataset.d; });
      $('.kd-icon').addEventListener('change', () => { $('.kd-count').value = defaultCount($('.kd-icon').value); quickButtons(); });
      $('.kd-count').addEventListener('change', quickButtons);
      $('.kd-cancel').addEventListener('click', () => { form.hidden = true; });
      $('.kd-del').addEventListener('click', () => { removeEditing(); S.saveNow(); form.hidden = true; render(); });
      form.addEventListener('submit', e => {
        e.preventDefault();
        const date = $('.kd-date').value, icon = $('.kd-icon').value;
        if (!date) { $('.kd-err').textContent = 'Choose a date.'; return; }
        const name = $('.kd-name').value.trim() || ICONS[icon][1];
        const scope = $('.kd-scope').value;
        const id = editing ? editing.id : 'd' + Date.now().toString(36);
        removeEditing();
        store(scope).push({ id, name, date, icon, count: $('.kd-count').value });
        S.saveNow(); form.hidden = true; render();
      });
      list.addEventListener('click', e => {
        const b = e.target.closest('.kd-edit'); if (!b) return;
        const row = b.closest('.kd-item');
        const scope = row.dataset.scope === 'all' ? 'all' : 'class';
        const ev = store(scope).find(x => x.id === row.dataset.id);
        if (ev) openForm(Object.assign({ scope }, ev));
      });
      $('.kd-rem').addEventListener('change', e => { scr().datesRemind = e.target.checked; S.saveNow(); });

      render();
      const timer = setInterval(() => { if (form.hidden) render(); }, 60000);   // counts change as lessons pass
      return { destroy() { clearInterval(timer); } };
    }
  });
})();
