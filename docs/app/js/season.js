/* Christmas theme: gentle snow and/or a string of fairy lights along the top of the screen.
   It sits on the background, behind every widget, and switches itself off after 6 January.
   It applies to all classes. Turn it on in 🎨 Background. */
(function () {
  const S = CB.store;
  const stage = document.getElementById('stage');
  const settings = () => (S.data.settings = S.data.settings || {});
  const season = () => settings().season || {};

  const canvas = document.createElement('canvas');
  canvas.id = 'seasonLayer';
  stage.insertBefore(canvas, stage.firstChild);
  const g = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, flakes = [], raf = null, last = 0;

  // The theme ends at the end of the next 6 January
  function nextEnd() {
    const now = new Date();
    const y = now.getMonth() >= 6 ? now.getFullYear() + 1 : now.getFullYear();
    return new Date(y, 0, 7).getTime();
  }
  function expired() { return season().until && Date.now() >= season().until; }

  function resize() {
    dpr = window.devicePixelRatio || 1;
    W = stage.clientWidth; H = stage.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const n = Math.round(Math.min(90, (W * H) / 38000));
    while (flakes.length < n) flakes.push(newFlake(true));
    flakes.length = n;
  }
  function newFlake(anywhere) {
    return {
      x: Math.random() * W, y: anywhere ? Math.random() * H : -10,
      r: 1.2 + Math.random() * 2.8, speed: 12 + Math.random() * 22,      // px per second: slow
      drift: Math.random() * Math.PI * 2, sway: 8 + Math.random() * 18, a: 0.45 + Math.random() * 0.45
    };
  }

  const COLOURS = ['#ef4444', '#facc15', '#22c55e', '#3b82f6', '#f472b6'];
  function drawLights(t) {
    const step = 64, sag = Math.min(26, H * 0.03), span = Math.max(260, W / 5);
    const yAt = x => { const u = (x % span) / span; return 6 + sag * 4 * u * (1 - u); };   // drooping wire
    g.lineWidth = 2; g.strokeStyle = 'rgba(30, 41, 59, 0.75)';
    g.beginPath();
    for (let x = 0; x <= W; x += 6) (x ? g.lineTo(x, yAt(x)) : g.moveTo(0, yAt(0)));
    g.stroke();
    for (let i = 0, x = step / 2; x < W; i++, x += step) {
      const y = yAt(x) + 3;
      const glow = 0.55 + 0.45 * Math.sin(t * 0.0009 + i * 1.7);       // a slow twinkle
      const c = COLOURS[i % COLOURS.length];
      g.save();
      g.globalAlpha = 0.5 + 0.5 * glow;
      g.shadowColor = c; g.shadowBlur = 6 + 12 * glow;
      g.fillStyle = c;
      g.beginPath(); g.ellipse(x, y + 8, 5, 8, 0, 0, Math.PI * 2); g.fill();
      g.restore();
      g.fillStyle = '#475569'; g.fillRect(x - 3, y - 1, 6, 4);
    }
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (t - last < 33) return;                     // about 30 frames a second is plenty
    const dt = Math.min(0.1, (t - last) / 1000); last = t;
    const s = season();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    if (s.snow) {
      g.fillStyle = '#fff';
      flakes.forEach((f, i) => {
        f.y += f.speed * dt; f.drift += dt * 0.6;
        if (f.y > H + 10) flakes[i] = f = newFlake(false);
        g.globalAlpha = f.a;
        g.beginPath(); g.arc(f.x + Math.sin(f.drift) * f.sway, f.y, f.r, 0, Math.PI * 2); g.fill();
      });
      g.globalAlpha = 1;
    }
    if (s.lights) drawLights(t);
  }

  /* "Only at pack-up time" (on by default): the snow and lights stay hidden during the lesson
     and come on by themselves when the 🌡️ Lesson bar turns red, as a cheerful end-of-lesson signal.
     Uses the Lesson bar's timings for this class (or the defaults, with the timetable) and follows
     its ▶ Test too. */
  const onlyAtPackUp = () => season().onlyPack !== false;
  function packUpNow() {
    const p = CB.lessonPhase;                      // set by the Lesson bar every quarter second (incl. test runs)
    if (p && Date.now() - p.at < 2000 && p.classId === S.data.currentId) return p.phase === 'pack' || p.phase === 'gone';
    if (!CB.lesson) return false;
    const bar = (S.current().widgets || []).find(w => w.type === 'lessonbar');
    const st = Object.assign({ warn: 10, packMins: 2, leave: 'auto', v: 3 }, bar ? bar.state : {});
    const L = CB.lesson.find(st, Date.now());
    if (!L) return false;
    const ph = CB.lesson.where(st, L, Date.now()).phase;
    return ph === 'pack' || ph === 'gone';
  }

  function apply() {
    if (expired()) { settings().season = {}; S.save(); }
    const enabled = !!(season().snow || season().lights);
    const on = enabled && (!onlyAtPackUp() || packUpNow());
    canvas.classList.toggle('shown', on);
    canvas.hidden = !enabled;
    if (on && !raf) { resize(); last = 0; raf = requestAnimationFrame(frame); }
    if (!on && raf) { setTimeout(() => { if (!canvas.classList.contains('shown') && raf) { cancelAnimationFrame(raf); raf = null; } }, 1600); }
    const sn = document.getElementById('seSnow'), li = document.getElementById('seLights'), op = document.getElementById('seOnlyPack');
    if (sn) sn.checked = !!season().snow;
    if (li) li.checked = !!season().lights;
    if (op) op.checked = onlyAtPackUp();
  }

  function setPart(part, on) {
    const s = Object.assign({}, season());
    s[part] = on;
    s.until = (s.snow || s.lights) ? nextEnd() : null;
    settings().season = s; S.saveNow();
    apply();
    if (on) CB.toast(onlyAtPackUp() ? '🎄 Christmas theme on: it will appear at pack-up time in every lesson, until 6 January.'
                                    : '🎄 Christmas theme on for all classes. It switches itself off after 6 January.');
  }

  document.getElementById('seSnow').addEventListener('change', e => setPart('snow', e.target.checked));
  document.getElementById('seLights').addEventListener('change', e => setPart('lights', e.target.checked));
  document.getElementById('seOnlyPack').addEventListener('change', e => {
    settings().season = Object.assign({}, season(), { onlyPack: e.target.checked }); S.saveNow(); apply();
  });
  document.getElementById('addSticker').addEventListener('click', () => {
    document.querySelectorAll('.popover').forEach(p => { p.hidden = true; });
    CB.app.addWidget('sticker');
  });
  window.addEventListener('resize', () => { if (raf) resize(); });
  setInterval(apply, 1000);                       // check pack-up time (and the end date) every second
  CB.season = { apply };
  apply();
})();
