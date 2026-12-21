/* Countdown timer (minutes and seconds, up to 99:59). Compact: only the numbers and a
   thin bar show; point at it to see the controls.
   - Click the numbers to start / pause.
   - + and − appear above and below each digit (or scroll the mouse wheel over a digit).
     They work while it's running too: time is added or taken away without stopping.
   - Quick times, Reset and Start appear along the bottom. */
CB.registerWidget('timer', {
  label: 'Timer', icon: '⏳', size: { w: 0.22, h: 0.26 },
  mount(body, state, ctx) {
    const MAX = 99 * 60 + 59;
    if (state.duration == null || state.duration > MAX) state.duration = 300;
    const STEPS = [600, 60, 10, 1];   // tens of minutes, minutes, tens of seconds, seconds
    const col = (step, i) => `
      <div class="tm-col">
        <button class="tm-adj tm-up" data-d="${step}" title="Add">+</button>
        <span class="tm-digit" data-i="${i}" data-step="${step}">0</span>
        <button class="tm-adj tm-down" data-d="-${step}" title="Take away">−</button>
      </div>`;

    body.innerHTML = `
      <div class="tm-digits" title="Click to start / pause">
        ${col(STEPS[0], 0)}${col(STEPS[1], 1)}<span class="tm-colon">:</span>${col(STEPS[2], 2)}${col(STEPS[3], 3)}
        <div class="tm-done">Time's up!</div>
      </div>
      <div class="tm-foot"><div class="timer-bar"><div></div></div></div>
      <div class="tm-controls">
        <button data-a="toggle" class="tm-play" title="Start / pause">▶</button>
        <button data-a="reset" title="Reset">↺</button>
        <span class="tm-presets">${[1, 2, 3, 5, 10, 15].map(m => `<button data-m="${m}" title="${m} minutes">${m}</button>`).join('')}</span>
      </div>`;

    const digits = [...body.querySelectorAll('.tm-digit')];
    const bar = body.querySelector('.timer-bar div');
    const toggle = body.querySelector('[data-a="toggle"]');
    let remaining = state.duration * 1000, endAt = null, iv = null;
    const left = () => (endAt ? Math.max(0, endAt - performance.now()) : remaining);

    function draw() {
      const r = left();
      const s = Math.ceil(r / 1000);
      const txt = String(Math.floor(s / 60)).padStart(2, '0') + String(s % 60).padStart(2, '0');
      digits.forEach((d, i) => { d.textContent = txt[i]; });
      bar.style.width = (state.duration ? Math.min(100, (r / (state.duration * 1000)) * 100) : 0) + '%';
      body.classList.toggle('low', !!endAt && r <= 10000);
      body.classList.toggle('running', !!endAt);
      body.classList.toggle('paused', !endAt && r > 0 && r < state.duration * 1000);
      toggle.textContent = endAt ? '⏸' : '▶';
    }
    function tick() { if (left() <= 0) finish(); else draw(); }
    function start() {
      if (remaining <= 0) remaining = state.duration * 1000;
      if (remaining <= 0) { ctx.toast('Set a time first.'); return; }
      body.classList.remove('done');
      endAt = performance.now() + remaining;
      clearInterval(iv); iv = setInterval(tick, 200);
      draw();
    }
    function pause() { remaining = left(); endAt = null; clearInterval(iv); draw(); }
    function reset() {
      clearInterval(iv); endAt = null; remaining = state.duration * 1000;
      body.classList.remove('done', 'low'); draw();
    }
    function finish() {
      clearInterval(iv); endAt = null; remaining = 0; draw();
      body.classList.remove('low'); body.classList.add('done');
      CB.chime(3);
    }
    function setDuration(sec) {
      state.duration = Math.max(0, Math.min(Math.round(sec), MAX));
      ctx.save(); reset();
    }
    const showing = () => (body.classList.contains('done') ? state.duration : Math.ceil(left() / 1000));

    // + / − : while running, add or take away time without stopping; otherwise set the time
    function adjust(sec) {
      if (endAt) {
        const now = performance.now();
        endAt = Math.min(now + MAX * 1000, Math.max(now + 1000, endAt + sec * 1000));
        // keep the bar sensible if you add more than the original time
        if (endAt - now > state.duration * 1000) { state.duration = Math.ceil((endAt - now) / 1000); ctx.save(); }
        draw();
      } else if (body.classList.contains('paused')) {
        remaining = Math.min(MAX * 1000, Math.max(1000, remaining + sec * 1000));
        if (remaining > state.duration * 1000) { state.duration = Math.ceil(remaining / 1000); ctx.save(); }
        draw();
      } else setDuration(showing() + sec);
    }

    // presenter remote: forward = start / pause, back = reset
    body.cbRemote = { next: () => (endAt ? pause() : start()), prev: () => reset() };
    body.addEventListener('click', e => {
      const b = e.target.closest('button');
      if (b) {
        if (b.dataset.d) return adjust(Number(b.dataset.d));
        if (b.dataset.m) return setDuration(+b.dataset.m * 60);
        if (b.dataset.a === 'toggle') return endAt ? pause() : start();
        if (b.dataset.a === 'reset') return reset();
        return;
      }
      if (e.target.closest('.tm-digits')) {
        if (body.classList.contains('done')) return reset();
        endAt ? pause() : start();
      }
    });
    // mouse wheel over a digit: up adds, down takes away (only when stopped)
    body.querySelector('.tm-digits').addEventListener('wheel', e => {
      const d = e.target.closest('.tm-digit');
      if (!d) return;
      e.preventDefault();
      adjust((e.deltaY < 0 ? 1 : -1) * Number(d.dataset.step));
    }, { passive: false });

    draw();
    return { destroy() { clearInterval(iv); } };
  }
});
