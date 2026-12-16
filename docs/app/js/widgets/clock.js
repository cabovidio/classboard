/* Clock: just a clock. The time, the date and the class name.
   - Click the class name to type a title for this lesson only (e.g. "8RE: The Five Pillars");
     it goes back to the class name when the lesson ends.
   - Click the time to switch 12/24 hour.
   Lesson timings (warm-up colours, pack-up, out by) live in the 🌡️ Lesson bar. */
CB.registerWidget('clock', {
  label: 'Clock', icon: '🕒', size: { w: 0.22, h: 0.26 },
  mount(body, state, ctx) {
    if (state.showName == null) state.showName = true;
    // the old lesson-timing settings now belong to the Lesson bar
    ['warn', 'packMins', 'leave', 'pack', 'door', 'v'].forEach(k => delete state[k]);

    body.innerHTML = `
      <div class="clock-name" title="Click to type a title for this lesson"></div>
      <div class="big-display clock-time" title="Click to switch 12/24 hour"></div>
      <div class="clock-date"></div>
      <div class="clock-settings">
        <label><input type="checkbox" class="clock-showname"> Class name</label>
        <label><input type="checkbox" class="clock-showdate"> Date</label>
      </div>`;
    const $ = sel => body.querySelector(sel);
    const t = $('.clock-time'), d = $('.clock-date'), nameEl = $('.clock-name');
    const showName = $('.clock-showname'), showDate = $('.clock-showdate');
    showName.checked = state.showName;
    showDate.checked = state.showDate !== false;

    function currentTitle() {
      const o = state.override;
      if (o && o.text && Date.now() < o.until) return o.text;
      if (o) { delete state.override; ctx.save(); }
      return CB.store.current().name;
    }
    // a lesson title lasts until the end of this lesson (from the timetable), otherwise until midnight
    function overrideUntil() {
      const L = CB.lesson.find({}, Date.now());
      if (L && L.end > Date.now()) return L.end;
      const e = new Date(); e.setHours(23, 59, 59, 0); return e.getTime();
    }
    nameEl.addEventListener('click', () => {
      const v = prompt('Title for this lesson (e.g. "8RE: The Five Pillars").\nIt goes back to the class name when the lesson ends. Leave empty to show the class name now.',
        state.override ? state.override.text : '');
      if (v === null) return;
      if (v.trim()) state.override = { text: v.trim(), until: overrideUntil() };
      else delete state.override;
      ctx.save(); draw();
    });

    function draw() {
      const n = new Date();
      nameEl.hidden = !state.showName;
      if (state.showName) {
        const ti = currentTitle();
        if (nameEl.textContent !== ti) nameEl.textContent = ti;
        nameEl.classList.toggle('custom', !!state.override);
      }
      t.textContent = n.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: !!state.h12 });
      d.hidden = state.showDate === false;
      d.textContent = n.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    }

    t.addEventListener('click', () => { state.h12 = !state.h12; ctx.save(); draw(); });
    showName.addEventListener('change', () => { state.showName = showName.checked; ctx.save(); draw(); });
    showDate.addEventListener('change', () => { state.showDate = showDate.checked; ctx.save(); draw(); });

    draw();
    const iv = setInterval(draw, 1000);
    return { destroy() { clearInterval(iv); } };
  }
});
