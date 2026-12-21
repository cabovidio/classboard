/* Spinner: a wheel of options that spins and lands on one. Click the wheel to spin.
   - Point at it for ✎ Edit (one option per line) and "Don't repeat" (a picked option sits out
     until all the others have had a turn).
   - Gentle ticks as it slows down (can be switched off). Options are saved per class. */
(function () {
  const COLOURS = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#14b8a6', '#ec4899', '#f97316', '#0ea5e9', '#84cc16', '#6366f1', '#e11d48'];
  const DEFAULTS = ['🎄 Christmas', '🔬 Science', '➗ Maths', '📖 English', '🎲 Wildcard'];
  let audio = null, noise = null;
  function ac() {
    try {
      audio = audio || new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume();
      if (!noise) {   // a short burst of noise, reused for every tick
        noise = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.03), audio.sampleRate);
        const d = noise.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4);
      }
      return audio;
    } catch (e) { return null; }
  }
  // a wooden "tock" like a pointer flicking past a peg
  function tick(vol) {
    const a = ac(); if (!a) return;
    const t = a.currentTime;
    const src = a.createBufferSource(); src.buffer = noise;
    const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 1.2;
    const g = a.createGain(); g.gain.value = vol * 1.6;
    src.connect(bp).connect(g).connect(a.destination); src.start(t);
    const o = a.createOscillator(), og = a.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(1100, t); o.frequency.exponentialRampToValueAtTime(600, t + 0.04);
    og.gain.setValueAtTime(vol, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
    o.connect(og).connect(a.destination); o.start(t); o.stop(t + 0.06);
  }
  // a soft two-note chime when it lands
  function ding() {
    const a = ac(); if (!a) return;
    const t = a.currentTime;
    [[784, 0], [1175, 0.11]].forEach(([f, d]) => {
      const o = a.createOscillator(), g = a.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.3, t + d + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.9);
      o.connect(g).connect(a.destination); o.start(t + d); o.stop(t + d + 1);
    });
  }

  CB.registerWidget('spinner', { group: 'games',
    label: 'Spinner', icon: '🎡', size: { w: 0.26, h: 0.46 },
    preview(state) { return { text: state.last ? '🎡 ' + state.last : '' }; },
    mount(body, state, ctx) {
      if (!Array.isArray(state.options) || !state.options.length) state.options = DEFAULTS.slice();
      if (!Array.isArray(state.used)) state.used = [];
      if (state.sound == null) state.sound = true;

      body.innerHTML = `
        <div class="sp-stage">
          <div class="sp-pointer"></div>
          <canvas class="sp-wheel"></canvas>
          <button class="sp-hub" title="Spin">SPIN</button>
          <div class="sp-result" hidden></div>
        </div>
        <div class="sp-tools">
          <button class="sp-edit">✎ Edit</button>
          <label><input type="checkbox" class="sp-norepeat"> Don't repeat</label>
          <label><input type="checkbox" class="sp-sound"> Ticks</label>
        </div>
        <div class="sp-editor" hidden>
          <div class="sp-ed-title">One option per line</div>
          <textarea spellcheck="false"></textarea>
          <div class="sp-ed-row"><button class="sp-cancel">Cancel</button><button class="sp-save">Save</button></div>
        </div>`;
      const $ = s => body.querySelector(s);
      const stage = $('.sp-stage'), cv = $('.sp-wheel'), result = $('.sp-result'), editor = $('.sp-editor');
      const noRep = $('.sp-norepeat'), snd = $('.sp-sound');
      noRep.checked = !!state.noRepeat; snd.checked = !!state.sound;
      let angle = state.angle || 0, spinning = false;

      function draw() {
        const size = Math.max(60, Math.min(stage.clientWidth, stage.clientHeight) - 16);
        const dpr = window.devicePixelRatio || 1;
        cv.style.width = cv.style.height = size + 'px';
        cv.width = cv.height = Math.round(size * dpr);
        const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
        const r = size / 2, n = state.options.length, seg = Math.PI * 2 / n;
        g.clearRect(0, 0, size, size);
        state.options.forEach((opt, i) => {
          const a0 = -Math.PI / 2 + i * seg, a1 = a0 + seg;
          const used = state.noRepeat && state.used.includes(opt);
          g.beginPath(); g.moveTo(r, r); g.arc(r, r, r - 2, a0, a1); g.closePath();
          g.fillStyle = COLOURS[i % COLOURS.length]; g.globalAlpha = used ? 0.35 : 1; g.fill(); g.globalAlpha = 1;
          g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2; g.stroke();
          // label along the middle of the segment
          g.save(); g.translate(r, r); g.rotate(a0 + seg / 2);
          // biggest text that fits between the rim and the SPIN button; shrink before cutting short
          const room = r * 0.66, maxFs = Math.min(r * 0.14, (r * seg) * 0.4);
          let fs = maxFs;
          g.font = `700 ${fs}px system-ui, sans-serif`;
          while (g.measureText(opt).width > room && fs > 10) { fs -= 1; g.font = `700 ${fs}px system-ui, sans-serif`; }
          g.textAlign = 'right'; g.textBaseline = 'middle';
          g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 3;
          let text = opt; while (g.measureText(text).width > room && text.length > 3) text = text.slice(0, -2) + '…';
          g.fillText(text, r - 12, 0); g.restore();
        });
        cv.style.transform = `rotate(${angle}deg)`;
      }

      body.cbRemote = { next: () => spin() };   // presenter remote: forward = spin
      function spin() {
        if (spinning || !state.options.length) return;
        result.hidden = true;
        let pool = state.options.map((o, i) => i);
        if (state.noRepeat) {
          pool = pool.filter(i => !state.used.includes(state.options[i]));
          if (!pool.length) { state.used = []; pool = state.options.map((o, i) => i); }
        }
        const win = pool[Math.floor(Math.random() * pool.length)];
        const n = state.options.length, seg = 360 / n;
        // the pointer is at the top: turn so the middle of the winner (give or take) ends up there
        const jitter = (Math.random() - 0.5) * seg * 0.7;
        const target = 360 - (win + 0.5) * seg + jitter;
        const from = angle, base = from - (from % 360) + 360 * (5 + Math.floor(Math.random() * 2));
        const to = base + ((target % 360) + 360) % 360;
        const dur = 4200 + Math.random() * 900, t0 = performance.now();
        let lastSeg = Math.floor(((from % 360) + 360) % 360 / seg);
        spinning = true;
        if (state.sound) ac();   // wake the sound up while we still have the click
        (function frame(now) {
          const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3.4);   // fast, then easing out
          angle = from + (to - from) * e;
          cv.style.transform = `rotate(${angle}deg)`;
          const s = Math.floor(((angle % 360) + 360) % 360 / seg);
          if (s !== lastSeg) { lastSeg = s; if (state.sound) tick(0.35); }
          if (p < 1) return requestAnimationFrame(frame);
          spinning = false;
          angle = to % 360; state.angle = angle;
          const opt = state.options[win];
          state.last = opt;
          if (state.noRepeat && !state.used.includes(opt)) state.used.push(opt);
          ctx.save(); draw();
          result.textContent = opt;
          result.style.background = COLOURS[win % COLOURS.length];
          result.hidden = false;
          if (state.sound) ding();
        })(t0);
      }

      $('.sp-hub').addEventListener('click', spin);
      cv.addEventListener('click', spin);
      result.addEventListener('click', spin);   // click the result to spin again
      noRep.addEventListener('change', () => { state.noRepeat = noRep.checked; state.used = []; ctx.save(); draw(); });
      snd.addEventListener('change', () => { state.sound = snd.checked; ctx.save(); });
      $('.sp-edit').addEventListener('click', () => {
        editor.querySelector('textarea').value = state.options.join('\n');
        editor.hidden = false; editor.querySelector('textarea').focus();
      });
      $('.sp-cancel').addEventListener('click', () => { editor.hidden = true; });
      $('.sp-save').addEventListener('click', () => {
        const opts = editor.querySelector('textarea').value.split('\n').map(s => s.trim()).filter(Boolean).slice(0, 24);
        if (opts.length < 2) { ctx.toast('A spinner needs at least two options.'); return; }
        state.options = opts; state.used = []; state.last = null;
        editor.hidden = true; result.hidden = true; ctx.save(); draw();
      });

      const ro = new ResizeObserver(() => draw()); ro.observe(stage);
      draw();
      return { destroy() { ro.disconnect(); } };
    }
  });
})();
