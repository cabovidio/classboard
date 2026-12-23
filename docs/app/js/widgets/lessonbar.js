/* Lesson bar: a quiet alternative to the clock. A slim vertical bar (left edge by default)
   that starts full and drains as the lesson goes, warming from cool blue through amber to
   orange. It is empty at pack-up time, when the whole bar turns red until pupils must be out.
   No numbers on screen; point at it to see the minutes left (for you).
   Same timings as the Clock (timetable, Out by, Packing, Warm up). Double-click for settings. */
(function () {
  // Colours stay in the warm family: soft white while teaching (warming very slightly towards the end),
  // then amber → orange in the warm-up, and red at pack-up. No blue, purple or pink.
  const clamp = p => Math.max(0, Math.min(1, p));
  const lerp = (a, b, p) => a + (b - a) * clamp(p);
  const hsl = (h, s, l, a) => `hsla(${h.toFixed(0)}, ${s.toFixed(0)}%, ${l.toFixed(0)}%, ${a == null ? 1 : a})`;
  const RED = 'rgb(239, 68, 68)';
  const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const hm = ms => new Date(ms).toTimeString().slice(0, 5);

  const dayName = nx => nx.daysAhead === 0 ? 'today' : nx.daysAhead === 1 ? 'tomorrow'
    : nx.date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

  let openPanel = null;
  const closePanel = () => { if (openPanel) { openPanel.remove(); openPanel = null; } };
  document.addEventListener('pointerdown', e => { if (openPanel && !e.target.closest('.lb-panel')) closePanel(); });

  CB.registerWidget('lessonbar', {
    label: 'Lesson bar', icon: '🌡️', size: { w: 0.024, h: 0.86 }, pos: { x: 0.006, y: 0.04 }, minSize: { w: 14, h: 120 },
    preview() { return { text: '' }; },
    mount(body, state, ctx) {
      CB.lesson.defaults(state);
      if (state.showTimes == null) state.showTimes = true;   // times on unless you untick them
      // bring over Starts / Bell typed into this class's clock before the timings moved here
      if (!state.end) {
        const c = CB.store.current().widgets.find(w => w.type === 'clock' && w.state && w.state.end);
        if (c) { state.end = c.state.end; if (c.state.start) state.start = c.state.start; delete c.state.end; delete c.state.start; ctx.save(); }
      }
      if (!Array.isArray(state.marks)) state.marks = [];
      body.innerHTML = `<div class="lb-time lb-time-top"></div><div class="lb-track"><div class="lb-fill"></div></div><div class="lb-marks"></div>
        <div class="lb-time lb-time-bot"></div><div class="lb-next"></div><div class="lb-tip"></div>`;
      const nextEl = body.querySelector('.lb-next');
      const tTop = body.querySelector('.lb-time-top'), tBot = body.querySelector('.lb-time-bot');
      const track = body.querySelector('.lb-track'), fill = body.querySelector('.lb-fill'), tip = body.querySelector('.lb-tip');
      const marksEl = body.querySelector('.lb-marks');

      /* Markers: little lines across the bar, e.g. "DINT finished by here". Stored as a share of the
         teaching time (start → pack-up), so they sit at the same point in every lesson.
         Click the bar to add one (up to 5); click a marker to remove it. */
      let elapsed = -1;   // share of teaching time gone, for greying out markers already passed
      let planM = [], planSig = '';   // markers from the timed parts of this lesson's plan (Teacher view)
      function drawMarks() {
        marksEl.innerHTML = state.marks.map((f, i) =>
          `<div class="lb-mark${elapsed >= f ? ' passed' : ''}" data-i="${i}" style="top:${(f * 100).toFixed(1)}%" title="Marker. Click to remove it"></div>`).join('') +
          planM.map(m => `<div class="lb-mark lb-plan lb-${m.k || 'clock'}${elapsed >= m.f ? ' passed' : ''}" style="top:${(m.f * 100).toFixed(1)}%" title="${m.at} ${m.label.replace(/"/g, '&quot;')} (from your lesson plan)"></div>`).join('');
      }
      let clickTimer = null, downAt = null;
      // the whole bar is also the drag handle, so only a click that didn't move counts
      ctx.el.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; }, true);
      ctx.el.addEventListener('click', e => {
        if (e.target.closest('button, .widget-resize, .lb-plan')) return;   // plan markers are changed in the Teacher view
        if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 4) return;
        const mk = e.target.closest('.lb-mark');
        clearTimeout(clickTimer);
        // wait a moment, so a double-click (settings) doesn't add a marker
        clickTimer = setTimeout(() => {
          if (mk) { state.marks.splice(+mk.dataset.i, 1); }
          else {
            if (state.marks.length >= 5) { ctx.toast('Up to 5 markers. Click one to remove it.'); return; }
            const r = track.getBoundingClientRect();
            const f = Math.round(Math.max(0.02, Math.min(0.98, (e.clientY - r.top) / r.height)) * 100) / 100;
            state.marks.push(f); state.marks.sort((a, b) => a - b);
          }
          ctx.save(); drawMarks();
        }, 260);
      });
      ctx.el.addEventListener('dblclick', () => clearTimeout(clickTimer), true);
      ctx.el.querySelector('.widget-head').title = 'Drag to move. Double-click for settings.';

      let test = null;
      const nowMs = () => test ? CB.lesson.testNow(test) : Date.now();
      const lesson = n => test ? test.lesson : CB.lesson.find(state, n);

      function draw() {
        if (test && CB.lesson.testOver(test)) { test = null; ctx.el.classList.remove('testing'); }
        const n = nowMs(), L = lesson(n);
        let h = 0, colour = 'transparent', red = false, text, trackTint = '';
        const ttMode = CB.timetable && CB.timetable.mode ? CB.timetable.mode() : 'on';
        if (!L) {
          text = ttMode !== 'on' && CB.store.data.timetable
            ? `Timetable ${ttMode === 'today' ? 'off for today' : 'off'}: no lesson times. Double-click to type a start and bell time for a one-off lesson.`
            : 'No lesson now. Double-click to set the bell time, or import your timetable.';
        } else {
          const w = CB.lesson.where(state, L, n);
          if (w.phase === 'before') { h = 1; colour = hsl(48, 28, 90); text = `Lesson starts ${hm(L.start)}`; }
          else if (w.phase === 'teach') {
            h = w.left;
            const done = (n - L.start) / (w.warnFrom - L.start);          // 0 → 1 across the teaching part
            const q = done * done;                                         // stays almost white until late in the lesson
            colour = hsl(48, lerp(28, 60, q), lerp(90, 80, q));
            text = `${Math.ceil((w.packAt - n) / 60000)} min left`;
          } else if (w.phase === 'warm') {
            h = w.left;
            const p = w.warmP;                                              // amber → deep orange
            const hh = lerp(48, 24, p), ss = lerp(60, 95, p), ll = lerp(82, 55, p);
            colour = hsl(hh, ss, ll);
            // the bar's outline warms up and glows, so the change shows even when the bar is nearly empty
            trackTint = `inset 0 0 0 ${(1.5 + 1.5 * p).toFixed(1)}px ${hsl(hh, ss, ll, 0.5 + 0.5 * p)}, 0 0 ${(6 + 16 * p).toFixed(0)}px ${hsl(hh, ss, ll, 0.25 + 0.45 * p)}`;
            text = `${mmss(w.packAt - n)} to pack-up`;
          } else if (w.phase === 'pack' || w.phase === 'gone') {
            red = true; h = 1; colour = RED;
            text = w.phase === 'pack' ? `Pack up · out by ${hm(w.leaveAt)} (${mmss(w.leaveAt - n)})` : `They should be out · bell ${hm(L.end)}`;
          } else { text = 'Lesson over'; }
          if (test) text = '🧪 Test · ' + text;
        }
        track.style.boxShadow = red ? '' : trackTint;
        const el2 = !L ? -1 : (() => { const w2 = CB.lesson.where(state, L, n); return w2.phase === 'before' ? 0 : 1 - w2.left; })();
        planM = L && !test && CB.plans ? CB.plans.marks(CB.store.data.currentId, L, CB.lesson.points(state, L).packAt) : [];
        const sig = JSON.stringify(planM);
        if (Math.abs(el2 - elapsed) > 0.001 || sig !== planSig || marksEl.childElementCount !== state.marks.length + planM.length) { elapsed = el2; planSig = sig; drawMarks(); }

        CB.lessonPhase = { phase: L ? CB.lesson.where(state, L, n).phase : 'none', at: Date.now(), classId: CB.store.data.currentId };
        // Outside the lesson: the class's next lesson, written along the bar (for planning; gone during the lesson)
        const inLesson = L && !['before', 'over', 'none'].includes(CB.lesson.where(state, L, n).phase);
        const nx = !inLesson && !test && ttMode === 'on' && CB.timetable && CB.timetable.nextFor ? CB.timetable.nextFor(CB.store.data.currentId) : null;
        let nextText = nx ? 'Next: ' + dayName(nx) + (nx.period ? ' · ' + nx.period : '') + ' · ' + nx.start : '';
        if (!inLesson && !test && ttMode !== 'on' && CB.store.data.timetable) nextText = ttMode === 'today' ? 'Timetable off today' : 'Timetable off';
        if (!nx && !inLesson && !test && ttMode === 'on' && CB.timetable && CB.timetable.nextWhyNot) {
          // say why there's nothing to show, instead of leaving the bar blank
          const why = CB.timetable.nextWhyNot(CB.store.data.currentId);
          nextText = why === 'none' ? 'No timetable imported' : why === 'absent' ? `${CB.store.current().name} isn't in the timetable` : why === 'holiday' ? 'Holiday: no lessons coming up' : 'No lesson coming up soon';
        }
        if (nextEl.textContent !== nextText) nextEl.textContent = nextText;
        nextEl.hidden = !nextText;
        if (!L && nx) text = nextText + '–' + nx.end;
        else if (!L && nextText && ttMode === 'on') text = nextText + (CB.timetable.nextWhyNot(CB.store.data.currentId) === 'none' ? ' (⋯ → Timetable → Import Excel file)' : '');
        nextEl.classList.toggle('lb-next-dim', !nx);

        // optional times: lesson start at the top, the time the bar empties (pack-up) at the bottom.
        // Outside a lesson they show the NEXT lesson's times, so you can see them while preparing.
        let tStart = '', tPack = '';
        if (L && inLesson || (L && !nx)) { tStart = hm(L.start); tPack = hm(CB.lesson.points(state, L).packAt); }
        else if (nx) {
          const base = nx.date.getTime();
          const NL = { start: CB.lesson.at(nx.start, base), end: CB.lesson.at(nx.end, base), straightOn: nx.straightOn };
          tStart = nx.start; tPack = hm(CB.lesson.points(state, NL).packAt);
        }
        const showT = !!state.showTimes && !!tStart;
        tTop.hidden = tBot.hidden = !showT;
        if (showT) { tTop.textContent = tStart; tBot.textContent = tPack; }
        fill.style.height = (h * 100).toFixed(2) + '%';
        fill.style.background = colour;
        track.classList.toggle('red', red);
        track.classList.toggle('none', !L);
        tip.textContent = text + (state.marks.length ? '' : ' · Click the bar to add a marker');
      }

      function settings() {
        closePanel();
        const p = document.createElement('div');
        p.className = 'lb-panel';
        const L = CB.lesson.find(state, Date.now());
        const tt = L && L.fromTT;
        const opts = (list, unit) => list.map(m => `<option value="${m}">${m} ${unit}</option>`).join('');
        p.innerHTML = `
          <div class="lb-title">🌡️ Lesson bar <button class="lb-x" title="Close">✕</button></div>
          <label>Starts <input type="time" class="lb-start" ${tt ? 'disabled title="Set by your timetable"' : ''}></label>
          <label>Bell <input type="time" class="lb-end" ${tt ? 'disabled title="Set by your timetable"' : ''}></label>
          <label>🚪 Out by <select class="lb-leave"><option value="auto">Auto</option><option value="0">the bell</option>
            ${[1, 2, 3, 4, 5].map(m => `<option value="${m}">${m} min before</option>`).join('')}</select></label>
          <label>🎒 Packing <select class="lb-pack">${opts([1, 2, 3, 4, 5], 'min')}</select></label>
          <label>Warm up <select class="lb-warn">${opts([5, 10, 15], 'min')}</select></label>
          <label class="lb-check"><input type="checkbox" class="lb-showtimes"> Show times (start at the top, pack-up at the bottom)</label>
          <div class="lb-hint"></div>
          <button class="lb-test">▶ Test (1 minute)</button>
          <button class="lb-help">? Help</button>`;
        document.body.appendChild(p);
        const r = ctx.el.getBoundingClientRect();
        Object.assign(p.style, { left: Math.min(r.right + 10, innerWidth - p.offsetWidth - 8) + 'px', top: Math.max(8, Math.min(r.top + 20, innerHeight - p.offsetHeight - 8)) + 'px' });
        const q = s => p.querySelector(s);
        q('.lb-start').value = tt ? hm(L.start) : (state.start || '');
        q('.lb-end').value = tt ? hm(L.end) : (state.end || '');
        q('.lb-showtimes').checked = !!state.showTimes;
        q('.lb-showtimes').addEventListener('change', e => { state.showTimes = e.target.checked; upd(); });
        q('.lb-leave').value = String(state.leave); q('.lb-pack').value = String(state.packMins); q('.lb-warn').value = String(state.warn);
        const hint = () => {
          const L2 = CB.lesson.find(state, Date.now());
          if (!L2) { q('.lb-hint').textContent = 'Set the bell time, or import your timetable.'; return; }
          const P = CB.lesson.points(state, L2);
          q('.lb-hint').textContent = `This lesson: red at ${hm(P.packAt)}, out by ${hm(P.leaveAt)}` +
            (state.leave === 'auto' ? (CB.lesson.leaveMins(state, L2) ? ' (another lesson follows)' : '') : '');
        };
        hint();
        const upd = () => { ctx.save(); hint(); draw(); };
        q('.lb-start').addEventListener('change', e => { state.start = e.target.value; upd(); });
        q('.lb-end').addEventListener('change', e => { state.end = e.target.value; upd(); });
        q('.lb-leave').addEventListener('change', e => { state.leave = e.target.value === 'auto' ? 'auto' : +e.target.value; upd(); });
        q('.lb-pack').addEventListener('change', e => { state.packMins = +e.target.value; upd(); });
        q('.lb-warn').addEventListener('change', e => { state.warn = +e.target.value; upd(); });
        q('.lb-x').addEventListener('click', closePanel);
        q('.lb-help').addEventListener('click', () => CB.openHelp && CB.openHelp('lessonbar'));
        q('.lb-test').addEventListener('click', () => {
          test = CB.lesson.makeTest(state, CB.lesson.find(state, Date.now()));
          ctx.el.classList.add('testing'); closePanel(); draw();
        });
        openPanel = p;
      }
      ctx.el.addEventListener('dblclick', e => { if (!e.target.closest('button')) settings(); });

      draw();
      const iv = setInterval(draw, 250);
      return { destroy() { clearInterval(iv); closePanel(); } };
    }
  });
})();
