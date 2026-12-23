/* 🧑‍🏫 Teacher view, board side. With the laptop set to "Extend", ClassBoard goes full screen on the
   projector and teacher.html opens in a small window on the laptop: private notes for each class, today's
   lessons, key dates, cover reminders and remote controls. The class never sees it.
   The two windows talk with postMessage (works from a downloaded folder: nothing leaves the computer).
   This window is the only one that saves anything (the notes go into S.data.privNotes). */
(function () {
  const S = CB.store;
  let tv = null, last = '';
  const settings = () => (S.data.settings = S.data.settings || {});
  const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');

  async function screens() {
    if (!window.getScreenDetails) return null;
    try { return await window.getScreenDetails(); } catch (e) { return null; }   // permission refused
  }
  const projectorOf = sd => sd && sd.screens.length > 1 ? (sd.screens.find(s => s !== sd.currentScreen && !s.isInternal) || sd.screens.find(s => s !== sd.currentScreen)) : null;

  async function toProjector() {
    const sd = await screens(), proj = projectorOf(sd);
    if (!proj) return false;
    try { await document.documentElement.requestFullscreen({ screen: proj }); return true; } catch (e) { return false; }
  }

  // the big button shown on this window when the browser wants one more click before moving it
  function askClick() {
    if (document.getElementById('tvMove')) return;
    const b = document.createElement('button');
    b.id = 'tvMove';
    b.innerHTML = '📽️ <b>Put ClassBoard on the projector</b><small>Click here (the browser needs one more click)</small>';
    b.addEventListener('click', async () => { b.remove(); if (!(await toProjector())) CB.toast('Could not move it. Drag this window to the projector and press F for full screen.', 7000); });
    document.body.appendChild(b);
    setTimeout(() => b.remove(), 20000);
  }

  async function openTeacherView() {
    const sd = await screens();
    const proj = projectorOf(sd);
    const home = sd ? (proj === sd.currentScreen ? sd.screens.find(s => s !== proj) : sd.currentScreen) : null;
    const w = home ? Math.min(1200, Math.round(home.availWidth * 0.62)) : 1100, h = home ? Math.min(home.availHeight, 940) : 760;   // notes on the left, the lesson plan on the right
    const left = home ? home.availLeft + home.availWidth - w : (screen.availWidth - w);
    const top = home ? home.availTop : 0;
    tv = window.open('teacher.html', 'cbTeacher', `popup,width=${w},height=${h},left=${left},top=${top}`);
    if (!tv) { CB.toast('The browser blocked the Teacher view window. Allow pop-ups for ClassBoard and try again.', 7000); return; }
    last = '';
    if (!sd) CB.toast('Teacher view is open. Drag ClassBoard to the projector and press F (Chrome can do this for you if you allow "Manage windows").', 8000);
    else if (!proj) CB.toast('Only one screen found. Set your laptop to Extend (not Mirror) to use two screens.', 7000);
    else if (!(await toProjector())) askClick();
  }

  /* what the Teacher view shows */
  function snapshot() {
    const cur = S.current(); if (!cur) return null;
    const T = CB.timetable, d = new Date(), mins = d.getHours() * 60 + d.getMinutes();
    const today = T && S.data.timetable ? T.lessonsOn(d).map(x => ({ id: x.id, name: (S.data.screens[x.id] || {}).name || '', p: x.p || '', s: hhmm(x.s), e: hhmm(x.e), live: x.s <= mins && mins < x.e, done: x.e <= mins })) : null;
    const dates = CB.dates ? CB.dates.events(cur).slice(0, 6).map(e => { const k = CB.dates.describe(e, cur.id); return { icon: CB.dates.iconOf(e), name: e.name, text: k.text, nice: k.nice, level: k.level }; }) : [];
    const cover = T && T.coverDue ? T.coverDue().map(c => ({ key: c.key, nice: c.nice, what: c.what, done: c.done, lessons: c.lessons.map(l => l.name + (l.p && !l.name.toLowerCase().includes(l.p.toLowerCase()) ? ' ' + l.p : '')).join(', ') })) : [];
    // what can be worked from the laptop: the Main screen's tabs and widgets that answer the clicker
    const mainEl = document.querySelector('.widget-main:not(.minimised)');
    const tabs = mainEl ? [...mainEl.querySelectorAll('.main-tab:not(.main-plus)')].map((b, i) => ({ i, label: (b.querySelector('.mt-label') || b).textContent.trim(), icon: (b.textContent.match(/\p{Extended_Pictographic}/u) || [''])[0], on: b.classList.contains('on') })) : [];
    const remotes = cur.widgets.filter(w => !w.hidden).map(w => {
      const body = document.querySelector(`.widget[data-id="${w.id}"] > .widget-body`), def = CB.widgets[w.type];
      return body && body.cbRemote && def ? { id: w.id, icon: def.icon, label: def.label } : null;
    }).filter(Boolean);
    const L = T && T.lessonFor ? T.lessonFor(cur.id) : null;
    // when the class on the board isn't taught today: when it is next
    let boardNext = '';
    if (today && !today.some(l => l.id === cur.id) && T.nextFor) {
      const n = T.nextFor(cur.id);
      boardNext = n ? (n.daysAhead === 1 ? 'tomorrow' : n.date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })) + (n.period ? ' ' + n.period : '') + ' at ' + n.start : 'not in the timetable';
    }
    const nx = T && T.next ? T.next() : null;
    return {
      classId: cur.id, className: cur.name,
      classes: S.list().filter(s => !s.archived).map(s => ({ id: s.id, name: s.name })),
      lesson: L ? `until ${L.end}` : '', next: nx ? `${nx.name} at ${nx.at}` : '',
      eyes: !document.getElementById('eyesOn').hidden,
      today, dates, cover, tabs, remotes,
      note: (S.data.privNotes || {})[cur.id] || '',
      boardNext,
      half: T && T.halfDayOn && T.halfDayOn(d) != null ? hhmm(T.halfDayOn(d)) : ''
    };
  }
  function push(force) {
    if (!tv || tv.closed) return;
    const snap = snapshot(); if (!snap) return;
    const j = JSON.stringify(snap);
    if (!force && j === last) return;
    last = j;
    try { tv.postMessage({ source: 'classboard', type: 'state', data: snap }, '*'); } catch (e) {}
  }
  setInterval(push, 1000);

  /* Lesson plans: one per lesson of a class (S.data.plans[classId]['YYYY-MM-DD HH:MM']); without a
     timetable, one per day ('YYYY-MM-DD'). The Teacher view asks for a class's lessons and plans. */
  const ymd = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  function plansFor(classId) {
    const T = CB.timetable, out = [], now = new Date(), nowKey = ymd(now) + ' ' + hhmm(now.getHours() * 60 + now.getMinutes());
    if (T && S.data.timetable && T.has(classId)) {
      for (let i = -42; i <= 84; i++) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
        T.lessonsOn(d).filter(x => x.id === classId).forEach(x => out.push({
          key: ymd(d) + ' ' + hhmm(x.s), end: ymd(d) + ' ' + hhmm(x.e), len: x.e - x.s,
          label: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) + (x.p ? ' · ' + x.p : '') + ' · ' + hhmm(x.s) + (T.awayOn && T.awayOn(d) ? ' · 👤 cover' : '')
        }));
      }
    }
    const texts = (S.data.plans || {})[classId] || {};
    // plans for days that aren't (or are no longer) lessons in the timetable still show up
    Object.keys(texts).forEach(k => { if (!out.some(l => l.key === k)) { const [y, m, dd] = k.slice(0, 10).split('-').map(Number); out.push({ key: k, end: k, label: new Date(y, m - 1, dd).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) + (k.length > 10 ? ' · ' + k.slice(11) : '') }); } });
    out.sort((a, b) => (a.key < b.key ? -1 : 1));
    const cur = out.find(l => l.end > nowKey) || out[out.length - 1] || null;   // the lesson now, or the next one
    return { classId, className: (S.data.screens[classId] || {}).name || '', lessons: out, current: cur ? cur.key : ymd(now), texts, template: template(), timetable: !!(T && S.data.timetable && T.has(classId)) };
  }
  const DEFAULT_TEMPLATE = { rows: [
    { t: '', x: '🎯 Objectives:' }, { t: '', x: '⏱️ Starter / DINT' }, { t: '', x: '📚 Main activities' },
    { t: '', x: '🚀 Stretch challenge (for those who finish early: explain, evaluate, create)' },
    { t: '', x: '✅ Plenary / check for understanding' }, { t: '', x: '🏠 Home learning' }, { t: '', x: '📝 Resources and notes' }] };
  const template = () => settings().planTemplate || DEFAULT_TEMPLATE;

  /* Timed parts of the plan for the lesson on now become markers on the Lesson bar: a row's time is
     its length in minutes ("10") or the clock time it starts ("09:15"). A marker shows where each
     timed part after the first begins. L: { start, end } in ms; packAt: when teaching time ends. */
  function planMarks(classId, L, packAt) {
    const d = new Date(L.start), key = ymd(d) + ' ' + hhmm(d.getHours() * 60 + d.getMinutes());
    const v = ((S.data.plans || {})[classId] || {})[key];
    if (!v || typeof v === 'string' || !Array.isArray(v.rows)) return [];
    const span = packAt - L.start; if (span <= 0) return [];
    let cursor = L.start; const out = [];
    v.rows.forEach(r => {
      const t = String(r.t || '').trim(); if (!t) return;
      const label = String(r.x || '').split('\n')[0].trim() || 'Next part';
      const clk = t.match(/^(\d{1,2})[:.](\d{2})$/), mn = t.match(/^(\d{1,3})\s*(m|min|mins|minutes)?$/i), from = t.match(/^\+\s*(\d{1,3})\s*(m|min|mins|minutes)?$/i);
      let start = null, k = '';
      if (clk) { const x = new Date(L.start); x.setHours(+clk[1], +clk[2], 0, 0); start = x.getTime(); cursor = start; k = 'clock'; }
      else if (from) { start = L.start + +from[1] * 60000; cursor = start; k = 'from'; }   // +10: 10 min into the lesson
      else if (mn) { start = cursor; cursor += +mn[1] * 60000; k = 'len'; }               // 10: lasts 10 min, then the next part
      if (start != null && start > L.start + 30000 && start < packAt) out.push({ f: (start - L.start) / span, label, k, at: hhmm(new Date(start).getHours() * 60 + new Date(start).getMinutes()) });
    });
    return out;
  }
  CB.plans = { marks: planMarks };

  window.addEventListener('message', e => {
    const d = e.data;
    if (!d || d.source !== 'cb-teacher') return;
    // only our own Teacher view window (the one this window opened, or found again after a reload)
    if (!tv || tv.closed) { if (e.source && e.source.opener === window) tv = e.source; else return; }
    if (e.source !== tv) return;
    const c = d.cmd;
    if (c === 'hello') { push(false); return; }   // sends only if something changed (or after a reload)
    if (c === 'eyes') CB.toggleEyes();
    if (c === 'tab') { const m = document.querySelector('.widget-main:not(.minimised) > .widget-body'); if (m && m.mainSwitch) m.mainSwitch(d.i); }
    if (c === 'remote') {
      const body = document.querySelector(`.widget[data-id="${d.id}"] > .widget-body`);
      if (body && body.cbRemote) (d.dir > 0 ? body.cbRemote.next : body.cbRemote.prev || (() => {}))();
    }
    if (c === 'key') {
      if (d.key === 'eyes') CB.toggleEyes();
      else if (d.key === 'next' || d.key === 'prev') { if (!CB.remoteKey(d.key === 'next' ? 1 : -1)) tv.postMessage({ source: 'classboard', type: 'hint', text: 'Next / back go to the slides only when the projector window has the keyboard: click once on the projector screen.' }, '*'); }
    }
    if (c === 'switch' && S.data.screens[d.id]) CB.app.switchTo(d.id);
    if (c === 'note' && S.data.screens[d.classId]) {
      S.data.privNotes = S.data.privNotes || {};
      if (d.text) S.data.privNotes[d.classId] = d.text; else delete S.data.privNotes[d.classId];
      S.save();
    }
    if (c === 'cover' && CB.timetable.coverDone) CB.timetable.coverDone(d.key, !!d.on);
    if (c === 'plans' && S.data.screens[d.classId]) { tv.postMessage({ source: 'classboard', type: 'plans', data: plansFor(d.classId) }, '*'); return; }
    if (c === 'plan' && S.data.screens[d.classId] && d.key) {
      S.data.plans = S.data.plans || {};
      const P = S.data.plans[d.classId] = S.data.plans[d.classId] || {};
      const empty = !d.text || (typeof d.text === 'string' ? !d.text.trim() : !(d.text.rows || []).some(r => (r.t || '').trim() || (r.x || '').trim()));
      if (empty) delete P[d.key]; else P[d.key] = d.text;
      S.save(); return;
    }
    if (c === 'template' && Array.isArray(d.rows)) { settings().planTemplate = { rows: d.rows.map(r => ({ t: String(r.t || ''), x: String(r.x || '') })) }; S.save(); return; }
    setTimeout(() => push(true), 150);
  });

  const btn = document.getElementById('teacherBtn');
  if (btn) btn.addEventListener('click', () => { document.querySelectorAll('.popover').forEach(p => { p.hidden = true; }); openTeacherView(); });
  CB.teacherView = { open: openTeacherView, toProjector };
})();
