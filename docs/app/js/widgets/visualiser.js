/* Visualiser / document camera. Uses any camera the computer can see
   (a USB visualiser shows up as a webcam). Remembers the chosen camera per class. */
CB.registerWidget('visualiser', {
  label: 'Visualiser', icon: '📷', toolbar: false, size: { w: 0.52, h: 0.6 },
  mount(body, state, ctx) {
    state.rotate = state.rotate || 0;
    state.mirror = !!state.mirror;
    state.fit = state.fit || 'contain';

    body.innerHTML = `
      <div class="vis-wrap">
        <video autoplay playsinline muted></video>
        <canvas hidden></canvas>
        <div class="vis-msg"><span>Starting camera…</span></div>
      </div>
      <div class="vis-controls">
        <select title="Choose camera"></select>
        <button data-a="flip" title="Turn upside down">↻ Flip</button>
        <button data-a="mirror" title="Mirror left/right">⇋ Mirror</button>
        <button data-a="fit" title="Fit or fill the panel">▣ Fill</button>
        <button data-a="freeze" title="Freeze the picture">❄ Freeze</button>
        <button data-a="snap" title="Save a picture">📸 Save</button>
      </div>`;

    const video = body.querySelector('video');
    const canvas = body.querySelector('canvas');
    const msgBox = body.querySelector('.vis-msg');
    const select = body.querySelector('select');
    const freezeBtn = body.querySelector('[data-a="freeze"]');
    const fitBtn = body.querySelector('[data-a="fit"]');
    let stream = null, frozen = false, alive = true;

    function msg(text, retry, other) {
      msgBox.hidden = !text;
      msgBox.innerHTML = `<span>${text}</span>` + (retry ? '<button data-a="retry">Retry</button>' : '') +
        (other ? '<button data-a="other">Use another camera</button>' : '');
    }
    function applyView() {
      const t = `rotate(${state.rotate}deg) scaleX(${state.mirror ? -1 : 1})`;
      video.style.transform = canvas.style.transform = t;
      video.style.objectFit = canvas.style.objectFit = state.fit;
      fitBtn.textContent = state.fit === 'contain' ? '▣ Fill' : '▢ Fit';
    }
    function stop() {
      if (stream) stream.getTracks().forEach(t => t.stop());
      stream = null;
      video.srcObject = null;
    }
    async function fillDevices(currentId) {
      const devices = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
      select.innerHTML = devices.map((d, i) =>
        `<option value="${d.deviceId}">${(d.label || 'Camera ' + (i + 1)).replace(/</g, '&lt;')}</option>`).join('');
      if (currentId) select.value = currentId;
      select.hidden = devices.length < 2;
    }
    let waiting = false;   // the chosen camera (your visualiser) is unplugged: wait for it

    // Show a message and wait for the visualiser to be plugged back in.
    // (It does NOT switch to another camera by itself, so the laptop webcam never appears by surprise.)
    function waitForIt() {
      stop();
      waiting = true;
      msg('📷 Your visualiser isn\'t connected.<br><small>Plug it in and it will appear here by itself.</small>', false, true);
    }
    async function cameras() {
      return (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
    }
    // The saved camera, found by its id or (if the browser changed the id) by its name
    async function findSaved() {
      const ds = await cameras();
      return ds.find(d => d.deviceId && d.deviceId === state.deviceId) ||
        (state.deviceLabel ? ds.find(d => d.label === state.deviceLabel) : null);
    }

    async function start(deviceId) {
      stop();
      waiting = false;
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        msg('This browser cannot use the camera here. Try Chrome or Edge.', false); return;
      }
      msg('Starting camera…');
      const quality = { width: { ideal: 1920 }, height: { ideal: 1080 } };
      try {
        const s = await navigator.mediaDevices.getUserMedia({
          video: deviceId ? Object.assign({ deviceId: { exact: deviceId } }, quality) : quality,
          audio: false
        });
        if (!alive) { s.getTracks().forEach(t => t.stop()); return; }
        stream = s;
        video.srcObject = s;
        msg('');
        const track = s.getVideoTracks()[0];
        // remember this camera (by id and by name) so it can be found again after unplugging
        state.deviceId = track.getSettings().deviceId || state.deviceId;
        state.deviceLabel = track.label || state.deviceLabel;
        ctx.save();
        // unplugged while in use
        track.addEventListener('ended', () => { if (stream === s && alive) waitForIt(); });
        await fillDevices(state.deviceId);
      } catch (e) {
        if (!alive) return;
        if (deviceId && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError')) {
          // The saved camera wasn't found by its id. Browsers sometimes change ids, so look for it by name
          // (camera names only become visible after access is allowed, so ask briefly first).
          try {
            const tmp = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
            const found = await findSaved();
            tmp.getTracks().forEach(t => t.stop());
            if (found && found.deviceId !== deviceId) return start(found.deviceId);
          } catch (e2) { /* no camera at all */ }
          return waitForIt();
        }
        if (e.name === 'NotFoundError') return waitForIt();
        msg(e.name === 'NotAllowedError'
          ? 'Camera access is blocked. Allow the camera in your browser (address bar), then click Retry.'
          : e.name === 'NotReadableError'
            ? 'The camera is being used by another app. Close it, then click Retry.'
            : 'Could not start the camera (' + e.name + ').', true);
      }
    }
    function grab(target) {
      target.width = video.videoWidth; target.height = video.videoHeight;
      target.getContext('2d').drawImage(video, 0, 0);
    }
    function setFrozen(on) {
      frozen = on;
      if (on) grab(canvas);
      canvas.hidden = !on; video.hidden = on;
      freezeBtn.textContent = on ? '▶ Live' : '❄ Freeze';
      body.classList.toggle('frozen', on);
    }

    body.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'retry') return start(state.deviceId);
      if (a === 'other') { state.deviceId = null; state.deviceLabel = null; ctx.save(); return start(); }
      if (a === 'flip') state.rotate = (state.rotate + 180) % 360;
      if (a === 'mirror') state.mirror = !state.mirror;
      if (a === 'fit') state.fit = state.fit === 'contain' ? 'cover' : 'contain';
      if (a === 'freeze') { if (stream && video.videoWidth) setFrozen(!frozen); return; }
      if (a === 'snap') {
        if (!video.videoWidth) return;
        const c = document.createElement('canvas');
        if (frozen) { c.width = canvas.width; c.height = canvas.height; c.getContext('2d').drawImage(canvas, 0, 0); }
        else grab(c);
        const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
        c.toBlob(blob => CB.download(`visualiser-${stamp}.png`, blob), 'image/png');
        ctx.toast('Picture saved to your downloads.');
        return;
      }
      ctx.save(); applyView();
    });
    select.addEventListener('change', () => {
      state.deviceId = select.value; state.deviceLabel = null; ctx.save();
      setFrozen(false);
      start(state.deviceId);
    });
    // Something was plugged in or out
    const onDeviceChange = async () => {
      if (!alive) return;
      if (waiting) {
        const found = state.deviceId || state.deviceLabel ? await findSaved() : (await cameras())[0];
        if (found) { ctx.toast('📷 Visualiser connected.'); start(found.deviceId); }
        return;
      }
      if (stream) fillDevices(select.value);
    };
    navigator.mediaDevices && navigator.mediaDevices.addEventListener &&
      navigator.mediaDevices.addEventListener('devicechange', onDeviceChange);

    applyView();
    start(state.deviceId);

    return {
      destroy() {
        alive = false; stop();
        navigator.mediaDevices && navigator.mediaDevices.removeEventListener &&
          navigator.mediaDevices.removeEventListener('devicechange', onDeviceChange);
      }
    };
  }
});
