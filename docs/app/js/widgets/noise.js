/* Noise meter: listens through the laptop microphone and shows how loud the room is.
   Nothing is recorded or saved. The level is relative (not real decibels).
   🎯 Calibrate: press while the class works at a good noise level. ClassBoard listens for 5 seconds
   and moves the scale so that level sits just under halfway, with the limit well above it (about
   15 dB louder, roughly "the room got noticeably noisier"). Sensitivity fine-tunes that (±12 dB).
   Short spikes (a cough, a dropped book) are smoothed out, and it has to stay too loud for 3 seconds. */
CB.registerWidget('noise', {
  label: 'Noise meter', icon: '🔊', group: 'quiet', size: { w: 0.3, h: 0.46 },
  mount(body, state, ctx) {
    // v3: gentler scale (1.6 per dB), calibration moves the scale itself
    if (state.v !== 3) { state.sensitivity = 50; state.limit = 70; state.offset = 70; state.v = 3; }
    if (state.offset == null) state.offset = 70;
    if (state.alarm == null) state.alarm = true;

    body.innerHTML = `
      <div class="nm-face">🙂</div>
      <div class="nm-meter">
        <div class="nm-fill"></div>
        <div class="nm-limit" title="Too loud above this line"></div>
        <div class="nm-loud">Too loud!</div>
      </div>
      <div class="nm-msg">Starting microphone…</div>
      <div class="nm-settings">
        <button data-a="calibrate" class="nm-cal" title="Press while the class works at a good noise level: the bar will then sit just under halfway for that noise">🎯 Calibrate</button>
        <label>Sensitivity <input type="range" class="nm-sens" min="0" max="100"></label>
        <label>Limit <input type="range" class="nm-lim" min="20" max="98"></label>
        <label class="nm-check"><input type="checkbox" class="nm-alarm"> Chime when too loud</label>
        <button data-a="retry" hidden>Retry microphone</button>
      </div>`;
    const face = body.querySelector('.nm-face');
    const fill = body.querySelector('.nm-fill');
    const limitEl = body.querySelector('.nm-limit');
    const msg = body.querySelector('.nm-msg');
    const sens = body.querySelector('.nm-sens');
    const lim = body.querySelector('.nm-lim');
    const alarm = body.querySelector('.nm-alarm');
    const retry = body.querySelector('[data-a="retry"]');
    const calBtn = body.querySelector('[data-a="calibrate"]');
    sens.value = state.sensitivity; lim.value = state.limit; alarm.checked = state.alarm;

    let stream = null, actx = null, raf = null, alive = true;
    let level = 0, sdb = -60, loudSince = 0, lastChime = 0;
    let calibrating = null; // { until, samples[] }

    function drawLimit() { limitEl.style.bottom = state.limit + '%'; }
    sens.addEventListener('input', () => { state.sensitivity = +sens.value; ctx.save(); });
    lim.addEventListener('input', () => { state.limit = +lim.value; ctx.save(); drawLimit(); });
    alarm.addEventListener('change', () => { state.alarm = alarm.checked; ctx.save(); });
    retry.addEventListener('click', start);
    calBtn.addEventListener('click', () => {
      if (!stream) { ctx.toast('The microphone is not on yet.'); return; }
      calibrating = { until: performance.now() + 5000, samples: [] };
      calBtn.disabled = true; calBtn.textContent = '🎯 Listening… (5 s)';
    });

    async function start() {
      retry.hidden = true;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { msg.textContent = 'This browser cannot use the microphone here.'; return; }
      msg.textContent = 'Starting microphone…';
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
        if (!alive) { s.getTracks().forEach(t => t.stop()); return; }
        stream = s;
        actx = new (window.AudioContext || window.webkitAudioContext)();
        const src = actx.createMediaStreamSource(s);
        const an = actx.createAnalyser();
        an.fftSize = 2048;
        src.connect(an);
        const buf = new Float32Array(an.fftSize);
        msg.textContent = '';
        let last = performance.now();
        const loop = now => {
          raf = requestAnimationFrame(loop);
          const dt = Math.min(0.25, (now - last) / 1000); last = now;
          an.getFloatTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
          const db = 20 * Math.log10(Math.sqrt(sum / buf.length) + 1e-9);   // about -90 (silent) to 0 (very loud)
          // 1.6 bar-% per dB (a 62 dB range); offset comes from calibrating; sensitivity ±12 dB
          const target = Math.max(0, Math.min(100, (db + state.offset + (state.sensitivity - 50) * 0.25) * 1.6));
          // Smooth over a second or two, so short bangs and coughs don't count
          const k = 1 - Math.exp(-dt / (target > level ? 1.0 : 1.5));
          level += (target - level) * k;
          sdb += (db - sdb) * (1 - Math.exp(-dt / 1.2));                    // the same smoothing, in dB, for calibrating
          if (calibrating) finishCalibration(now, sdb);
          update(now);
        };
        raf = requestAnimationFrame(loop);
      } catch (e) {
        if (!alive) return;
        msg.textContent = e.name === 'NotAllowedError'
          ? 'Microphone blocked. Allow it in the browser address bar, then click Retry.'
          : 'No microphone found (' + e.name + ').';
        retry.hidden = false;
      }
    }

    function finishCalibration(now, db) {
      if (isFinite(db)) calibrating.samples.push(db);
      if (now < calibrating.until) return;
      const sorted = calibrating.samples.slice().sort((a, b) => a - b);
      const typical = sorted[Math.floor(sorted.length * 0.7)];             // a busy-but-OK moment
      calibrating = null;
      calBtn.disabled = false; calBtn.textContent = '🎯 Calibrate';
      if (typical == null) { ctx.toast('Could not hear anything. Is the microphone on?'); return; }
      // put that noise at 45% of the bar, with sensitivity in the middle and the limit at 70%
      state.offset = 45 / 1.6 - typical;
      state.sensitivity = 50; sens.value = 50;
      state.limit = 70; lim.value = 70;
      ctx.save(); drawLimit();
      ctx.toast('Calibrated: this noise level now sits just under halfway. Too loud is about 15 dB above it.');
    }

    function update(t) {
      fill.style.height = level + '%';
      const ratio = level / state.limit;
      const zone = ratio >= 1 ? 'loud' : ratio >= 0.85 ? 'warn' : 'ok';
      body.dataset.zone = zone;
      face.textContent = zone === 'loud' ? '😣' : zone === 'warn' ? '😐' : '🙂';
      if (zone === 'loud') {
        if (!loudSince) loudSince = t;
        // Over the limit for 3 seconds: chime, then again every 8 seconds while it stays loud
        if (state.alarm && t - loudSince > 3000 && t - lastChime > 8000) { CB.chime(3); lastChime = t; }
      } else loudSince = 0;
      body.classList.toggle('nm-shout', zone === 'loud' && t - loudSince > 3000);
    }

    drawLimit();
    start();
    return {
      destroy() {
        alive = false;
        cancelAnimationFrame(raf);
        if (stream) stream.getTracks().forEach(t => t.stop());
        if (actx) actx.close();
      }
    };
  }
});
