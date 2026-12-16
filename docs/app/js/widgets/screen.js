/* Screen share: show another window live, e.g. UxPlay / AirServer showing
   your iPad (GoodNotes), a slide show window, a browser tab...
   - Trim edges: cuts off the empty bars around the picture (e.g. a portrait iPad
     page sent inside a landscape frame), so it can fill the widget.
   - Rotate: turns the picture 90° at a time if it arrives on its side.
   For privacy, the browser makes you choose the window each time. */
CB.registerWidget('screen', {
  label: 'Screen share', icon: '📺', toolbar: false, size: { w: 0.55, h: 0.62 },
  mount(body, state, ctx) {
    state.fit = state.fit || 'contain';
    if (state.trim == null) state.trim = true;
    state.rot = state.rot || 0;

    body.innerHTML = `
      <div class="vis-wrap">
        <video autoplay playsinline muted class="sc-src"></video>
        <canvas class="sc-out" hidden></canvas>
        <div class="vis-msg sc-start">
          <span>Show your iPad (UxPlay / AirServer) or any other window here.</span>
          <button data-a="pick" class="primary">📺 Choose window</button>
        </div>
        <div class="vis-msg sc-lost" hidden>
          <span>The picture has stopped.<br><small>UxPlay probably closed and reopened its window. Pick it again:</small></span>
          <button data-a="pick" class="primary">🔁 Pick the window again</button>
        </div>
      </div>
      <div class="vis-controls">
        <button data-a="pick" title="Show a different window">🔁 Change</button>
        <button data-a="trim" title="Cut off empty bars around the picture">✂ Trim</button>
        <button data-a="rot" title="Turn the picture 90°">↻ Rotate</button>
        <button data-a="fit" title="Fit or fill the panel">▣ Fill</button>
        <button data-a="stop" title="Stop showing">⏹ Stop</button>
      </div>`;
    const video = body.querySelector('video');
    const out = body.querySelector('canvas');
    const g = out.getContext('2d');
    g.imageSmoothingQuality = 'high';
    const start = body.querySelector('.sc-start');
    const controls = body.querySelector('.vis-controls');
    const fitBtn = body.querySelector('[data-a="fit"]');
    const trimBtn = body.querySelector('[data-a="trim"]');
    let stream = null, alive = true, raf = null, lastTrim = 0;
    let crop = null; // { x, y, w, h } in video pixels
    let lastW = 0, lastH = 0; // size of the incoming picture, to notice rotation
    let blankSince = 0, lastBlankCheck = 0;
    const lost = body.querySelector('.sc-lost');

    // Is the captured picture plain black (e.g. because the window closed)?
    function isBlank() {
      const vw = video.videoWidth, vh = video.videoHeight;
      if (!vw || !vh) return true;
      probe.width = 64; probe.height = 36;
      pg.drawImage(video, 0, 0, 64, 36);
      const d = pg.getImageData(0, 0, 64, 36).data;
      let min = 765, max = 0;
      for (let i = 0; i < d.length; i += 4) { const v = d[i] + d[i + 1] + d[i + 2]; if (v < min) min = v; if (v > max) max = v; }
      return max - min < 12 && max < 60;   // flat and black (a blank white page is fine)
    }

    // small canvas used to find the empty bars
    const probe = document.createElement('canvas');
    const pg = probe.getContext('2d', { willReadFrequently: true });

    function applyUi() {
      out.style.objectFit = state.fit;
      fitBtn.textContent = state.fit === 'contain' ? '▣ Fill' : '▢ Fit';
      trimBtn.classList.toggle('on', state.trim);
    }

    function findContent() {
      const vw = video.videoWidth, vh = video.videoHeight;
      if (!vw || !vh) return null;
      const pw = 192, ph = Math.max(1, Math.round(pw * vh / vw));
      probe.width = pw; probe.height = ph;
      pg.drawImage(video, 0, 0, pw, ph);
      const d = pg.getImageData(0, 0, pw, ph).data;
      // the colour of the bars = the corner pixels (they must agree)
      const px = (x, y) => { const i = (y * pw + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };
      const corners = [px(0, 0), px(pw - 1, 0), px(0, ph - 1), px(pw - 1, ph - 1)];
      const near = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) < 36;
      const bg = corners[0];
      if (!corners.every(c => near(c, bg))) return null;
      let x0 = pw, y0 = ph, x1 = -1, y1 = -1;
      for (let y = 0; y < ph; y++) for (let x = 0; x < pw; x++) {
        if (!near(px(x, y), bg)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      }
      if (x1 < 0) return null;
      const sx = vw / pw, sy = vh / ph;
      const r = { x: Math.max(0, (x0 - 1) * sx), y: Math.max(0, (y0 - 1) * sy) };
      r.w = Math.min(vw, (x1 + 2) * sx) - r.x;
      r.h = Math.min(vh, (y1 + 2) * sy) - r.y;
      // ignore tiny trims (less than 3% each side) to avoid wobbling
      if (r.w > vw * 0.94 && r.h > vh * 0.94) return null;
      if (r.w < vw * 0.1 || r.h < vh * 0.1) return null;
      return r;
    }

    function draw(t) {
      raf = requestAnimationFrame(draw);
      if (out.offsetParent === null) return;   // hidden (e.g. another Main screen tab): stay connected, skip drawing
      const vw = video.videoWidth, vh = video.videoHeight;
      if (!vw || !vh) { return; }
      // Show a message if the picture has been a flat colour for 4 seconds
      if (t - lastBlankCheck > 1000) {
        lastBlankCheck = t;
        if (isBlank()) { if (!blankSince) blankSince = t; } else blankSince = 0;
        lost.hidden = !(blankSince && t - blankSince > 4000);
      }
      // The picture changed size (e.g. the iPad was rotated): re-measure straight away
      if (vw !== lastW || vh !== lastH) { lastW = vw; lastH = vh; crop = null; lastTrim = 0; }
      if (state.trim && (!lastTrim || t - lastTrim > 400)) {
        lastTrim = t;
        const c = findContent();
        // only move the crop when it changes noticeably (e.g. rotation or a new page)
        if (!c !== !crop || (c && crop && (Math.abs(c.x - crop.x) + Math.abs(c.y - crop.y) + Math.abs(c.w - crop.w) + Math.abs(c.h - crop.h)) > vw * 0.03)) crop = c;
      }
      const src = state.trim && crop ? crop : { x: 0, y: 0, w: vw, h: vh };
      const side = state.rot % 180 !== 0;
      const cw = Math.round(side ? src.h : src.w), ch = Math.round(side ? src.w : src.h);
      if (out.width !== cw || out.height !== ch) { out.width = cw; out.height = ch; g.imageSmoothingQuality = 'high'; }
      g.save();
      g.translate(cw / 2, ch / 2);
      g.rotate(state.rot * Math.PI / 180);
      g.drawImage(video, src.x, src.y, src.w, src.h, -src.w / 2, -src.h / 2, src.w, src.h);
      g.restore();
    }

    function stop() {
      cancelAnimationFrame(raf); raf = null;
      if (stream) stream.getTracks().forEach(t => t.stop());
      stream = null; video.srcObject = null; crop = null;
      start.hidden = false; controls.hidden = true; out.hidden = true; lost.hidden = true;
    }
    async function pick() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        ctx.toast('This browser cannot share windows. Try Chrome or Edge.'); return;
      }
      try {
        const s = await navigator.mediaDevices.getDisplayMedia({
          video: { frameRate: { ideal: 30 }, width: { ideal: 3840 }, height: { ideal: 2160 }, displaySurface: 'window', resizeMode: 'none' }, audio: false
        });
        if (!alive) { s.getTracks().forEach(t => t.stop()); return; }
        if (stream) stream.getTracks().forEach(t => t.stop());
        stream = s; crop = null; lastTrim = 0; blankSince = 0; lost.hidden = true;
        video.srcObject = s;
        start.hidden = true; controls.hidden = false; out.hidden = false;
        s.getVideoTracks()[0].addEventListener('ended', () => { if (stream === s) stop(); });
        if (!raf) raf = requestAnimationFrame(draw);
      } catch (e) {
        if (e.name === 'NotAllowedError') {
          // Either you pressed Cancel, or the browser is blocking screen sharing for this page
          start.querySelector('span').innerHTML =
            'No window was shared.<br><small>If no window list appeared, the browser is blocking screen sharing: ' +
            'click the icon at the left of the address bar, remove the block for "Share the screen", ' +
            'then reload the page (Ctrl+R) and try again.</small>';
        } else ctx.toast('Could not share that window (' + e.name + ').');
      }
    }

    body.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'pick') return pick();
      if (a === 'stop') return stop();
      if (a === 'fit') state.fit = state.fit === 'contain' ? 'cover' : 'contain';
      if (a === 'trim') { state.trim = !state.trim; crop = null; lastTrim = 0; }
      if (a === 'rot') state.rot = (state.rot + 90) % 360;
      ctx.save(); applyUi();
    });
    // double-clicking the picture fills the screen
    out.addEventListener('dblclick', () => ctx.el.querySelector('.w-max').click());

    applyUi();
    controls.hidden = true;
    return { destroy() { alive = false; stop(); } };
  }
});
