/* Noise meter: listens through the laptop microphone and shows how loud the room is.
   Nothing is recorded or saved. The level is relative (not calibrated decibels):
   press "Calibrate" while the class is at an OK working noise and the limit is set
   just above it. Short spikes (a cough, a dropped book) are smoothed out. */
CB.registerWidget('noise', {
  label: 'Noise meter', icon: '🔊', size: { w: 0.3, h: 0.46 },
  mount(body, state, ctx) {
    if (state.sensitivity == null || state.v !== 2) { state.sensitivity = 40; state.v = 2; }
    if (state.limit == null) state.limit = 75;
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
        <button data-a="calibrate" class="nm-cal" title="Press while the class is at an OK noise level">🎯 Calibrate</button>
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
    let level = 0, loudSince = 0, lastChime = 0;
    let calibrating = null; // { until, samples[] }

    function drawLimit() { limitEl.style.bottom = state.limit + '%'; }
    sens.addEventListener('input', () => { state.sensitivity = +sens.value; ctx.save(); });
    lim.addEventListener('input', () => { state.limit = +lim.value; ctx.save(); drawLimit(); });
    alarm.addEventListener('change', () => { state.alarm = alarm.checked; ctx.save(); });
    retry.addEventListener('click', start);
    calBtn.addEventListener('click', () => {
      if (!stream) { ctx.toast('The microphone is not on yet.'); return; }
      calibrating = { until: performance.now() + 4000, samples: [] };
      calBtn.disabled = true; calBtn.textContent = '🎯 Listening… (4 s)';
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
          // Sensitivity 0..100 moves the scale by 30 dB. At 40, roughly -55 dB reads 0 and -5 dB reads 100.
          const target = Math.max(0, Math.min(100, (db + 55 + (state.sensitivity - 40) * 0.3) * 2));
          // Smooth over about a second, so short bangs and coughs don't count
          const k = 1 - Math.exp(-dt / (target > level ? 0.6 : 1.2));
          level += (target - level) * k;
          if (calibrating) finishCalibration(now);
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

    function finishCalibration(now) {
      calibrating.samples.push(level);
      if (now < calibrating.until) return;
      const sorted = calibrating.samples.slice().sort((a, b) => a - b);
      const typical = sorted[Math.floor(sorted.length * 0.8)] || level;   // a busy-but-OK moment
      state.limit = Math.round(Math.min(95, Math.max(25, typical + 15)));
      lim.value = state.limit; ctx.save(); drawLimit();
      calibrating = null;
      calBtn.disabled = false; calBtn.textContent = '🎯 Calibrate';
      ctx.toast('Limit set just above the current noise level.');
    }

    function update(t) {
      fill.style.height = level + '%';
      const ratio = level / state.limit;
      const zone = ratio >= 1 ? 'loud' : ratio >= 0.8 ? 'warn' : 'ok';
      body.dataset.zone = zone;
      face.textContent = zone === 'loud' ? '😣' : zone === 'warn' ? '😐' : '🙂';
      if (zone === 'loud') {
        if (!loudSince) loudSince = t;
        // Over the limit for 2 seconds: chime, then again every 6 seconds while it stays loud
        if (state.alarm && t - loudSince > 2000 && t - lastChime > 6000) { CB.chime(3); lastChime = t; }
      } else loudSince = 0;
      body.classList.toggle('nm-shout', zone === 'loud' && t - loudSince > 2000);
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
