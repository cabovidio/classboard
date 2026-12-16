/* Stopwatch. */
CB.registerWidget('stopwatch', {
  label: 'Stopwatch', icon: '⏱️', size: { w: 0.26, h: 0.3 },
  mount(body) {
    body.innerHTML = `
      <div class="big-display"></div>
      <div class="w-controls">
        <button data-a="toggle" class="primary">Start</button>
        <button data-a="reset">Reset</button>
      </div>`;
    const disp = body.querySelector('.big-display');
    const toggle = body.querySelector('[data-a="toggle"]');
    let elapsed = 0, startedAt = null, iv = null;

    const now = () => elapsed + (startedAt ? performance.now() - startedAt : 0);
    function draw() {
      const ms = now();
      const s = Math.floor(ms / 1000);
      const m = Math.floor(s / 60);
      const tenths = Math.floor((ms % 1000) / 100);
      disp.textContent = `${m}:${String(s % 60).padStart(2, '0')}.${tenths}`;
    }
    body.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a === 'toggle') {
        if (startedAt) { elapsed = now(); startedAt = null; clearInterval(iv); toggle.textContent = 'Start'; }
        else { startedAt = performance.now(); iv = setInterval(draw, 100); toggle.textContent = 'Pause'; }
      } else {
        clearInterval(iv); elapsed = 0; startedAt = null; toggle.textContent = 'Start';
      }
      draw();
    });
    draw();
    return { destroy() { clearInterval(iv); } };
  }
});
