/* Themes (🎨 Background & themes → Themes): one seasonal theme for all classes.
   🎄 Christmas: snow and fairy lights (switches itself off after 6 January)
   ❄️ Winter: snow and a touch of frost in the corners
   🌷 Spring: drifting blossom petals
   ☀️ Summer: warm specks of sunlight floating up
   🍂 Autumn: falling leaves
   Each theme has its own backgrounds and stickers. The moving effect sits on the background, behind
   every widget. "Only at pack-up time" (on by default) keeps it hidden during the lesson and lets it
   appear when the 🌡️ Lesson bar turns red. */
(function () {
  const S = CB.store;
  const $ = id => document.getElementById(id);
  const stage = $('stage');
  const settings = () => (S.data.settings = S.data.settings || {});

  const THEMES = {
    christmas: { icon: '🎄', name: 'Christmas', effect: 'snow', effectLabel: '❄️ Gentle snow', lights: true,
      pics: ['Fairy lights', 'Snowy night'], hint: 'Switches itself off after 6 January.' },
    winter: { icon: '❄️', name: 'Winter', effect: 'snow', frost: true, effectLabel: '❄️ Snow and frost',
      pics: ['Winter dawn', 'Pine and snowflakes', 'Snowy night'] },
    spring: { icon: '🌷', name: 'Spring', effect: 'petals', effectLabel: '🌸 Drifting blossom',
      pics: ['Spring meadow', 'Cherry blossom'] },
    summer: { icon: '☀️', name: 'Summer', effect: 'motes', effectLabel: '✨ Floating sunlight',
      pics: ['Summer beach', 'Sunny sky', 'Calm sea'] },
    autumn: { icon: '🍂', name: 'Autumn', effect: 'leaves', effectLabel: '🍁 Falling leaves',
      pics: ['Autumn woods', 'Golden hour', 'Misty hills'] }
  };

  // settings().theme = { id, effect, lights, onlyPack, until }; older Christmas settings are carried over
  function theme() {
    const st = settings();
    if (!st.theme && st.season && (st.season.snow || st.season.lights)) {
      st.theme = { id: 'christmas', effect: !!st.season.snow, lights: !!st.season.lights, onlyPack: st.season.onlyPack !== false, until: st.season.until };
    }
    if (st.season) { delete st.season; S.save(); }
    return st.theme || { id: null, onlyPack: true };
  }
  const def = () => THEMES[theme().id] || null;

  function christmasEnd() {
    const now = new Date();
    const y = now.getMonth() >= 6 ? now.getFullYear() + 1 : now.getFullYear();
    return new Date(y, 0, 7).getTime();
  }

  /* ---------- The moving layer ---------- */
  const canvas = document.createElement('canvas');
  canvas.id = 'seasonLayer';
  stage.insertBefore(canvas, stage.firstChild);
  const g = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, parts = [], kind = null, raf = null, last = 0;

  // small pictures drawn once and reused: autumn leaves and soft sunlight specks
  const sprite = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return c; };
  const LEAF_COLOURS = ['#ea580c', '#d97706', '#b91c1c', '#ca8a04', '#c2410c'];
  const leafSprites = LEAF_COLOURS.map(col => sprite(40, 40, x => {
    x.translate(20, 20); x.fillStyle = col;
    x.beginPath(); x.moveTo(0, -17); x.bezierCurveTo(14, -12, 15, 8, 0, 17); x.bezierCurveTo(-15, 8, -14, -12, 0, -17); x.fill();
    x.strokeStyle = 'rgba(80,30,0,0.45)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(0, -15); x.lineTo(0, 18); x.stroke();
  }));
  const moteSprite = sprite(64, 64, x => {
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255, 244, 200, 0.95)'); gr.addColorStop(0.4, 'rgba(255, 220, 140, 0.45)'); gr.addColorStop(1, 'rgba(255, 210, 120, 0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  });
  const PETALS = ['#f9a8d4', '#f472b6', '#fbcfe8', '#f0abfc'];

  function count() {
    const area = (W * H) / 38000;
    return Math.round(Math.min(kind === 'snow' ? 90 : kind === 'leaves' ? 28 : kind === 'motes' ? 36 : 50, area * (kind === 'snow' ? 1 : kind === 'leaves' ? 0.8 : 1.2)));
  }
  function newPart(anywhere) {
    const y = anywhere ? Math.random() * H : (kind === 'motes' ? H + 20 : -20);
    const p = { x: Math.random() * W, y, drift: Math.random() * Math.PI * 2, a: 0.45 + Math.random() * 0.45 };
    if (kind === 'snow') Object.assign(p, { r: 1.2 + Math.random() * 2.8, speed: 12 + Math.random() * 22, sway: 8 + Math.random() * 18 });
    if (kind === 'petals') Object.assign(p, { r: 4 + Math.random() * 4, speed: 14 + Math.random() * 18, sway: 20 + Math.random() * 30, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 1.6, col: PETALS[Math.floor(Math.random() * PETALS.length)] });
    if (kind === 'leaves') Object.assign(p, { s: 0.55 + Math.random() * 0.6, speed: 22 + Math.random() * 26, sway: 30 + Math.random() * 40, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 1.8, img: leafSprites[Math.floor(Math.random() * leafSprites.length)] });
    if (kind === 'motes') Object.assign(p, { s: 10 + Math.random() * 26, speed: -(6 + Math.random() * 12), sway: 10 + Math.random() * 20, tw: Math.random() * 6 });
    return p;
  }
  function resize() {
    dpr = window.devicePixelRatio || 1;
    W = stage.clientWidth; H = stage.clientHeight;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const n = count();
    while (parts.length < n) parts.push(newPart(true));
    parts.length = n;
  }
  function setKind(k) { if (k !== kind) { kind = k; parts = []; if (W) resize(); } }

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
  function drawFrost() {
    const r = Math.min(W, H) * 0.32;
    [[0, 0], [W, 0], [0, H], [W, H]].forEach(([cx, cy]) => {
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(0.5, 'rgba(235,245,255,0.18)'); gr.addColorStop(1, 'rgba(235,245,255,0)');
      g.fillStyle = gr; g.fillRect(cx ? cx - r : 0, cy ? cy - r : 0, r, r);
    });
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (t - last < 33) return;                     // about 30 frames a second is plenty
    const dt = Math.min(0.1, (t - last) / 1000); last = t;
    const T = theme(), D = def();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    if (!D) return;
    if (D.frost && T.effect) drawFrost();
    if (T.effect) {
      parts.forEach((p, i) => {
        p.y += p.speed * dt; p.drift += dt * 0.6;
        if ((p.speed > 0 && p.y > H + 30) || (p.speed < 0 && p.y < -30)) parts[i] = p = newPart(false);
        const x = p.x + Math.sin(p.drift) * p.sway;
        if (kind === 'snow') {
          g.globalAlpha = p.a; g.fillStyle = '#fff';
          g.beginPath(); g.arc(x, p.y, p.r, 0, Math.PI * 2); g.fill();
        } else if (kind === 'petals') {
          p.rot += p.vr * dt;
          g.save(); g.globalAlpha = p.a; g.translate(x, p.y); g.rotate(p.rot); g.scale(1, 0.55 + 0.45 * Math.abs(Math.sin(p.drift * 2)));
          g.fillStyle = p.col; g.beginPath(); g.ellipse(0, 0, p.r, p.r * 0.62, 0, 0, Math.PI * 2); g.fill(); g.restore();
        } else if (kind === 'leaves') {
          p.rot += p.vr * dt;
          g.save(); g.globalAlpha = Math.min(1, p.a + 0.2); g.translate(x, p.y); g.rotate(p.rot + Math.sin(p.drift) * 0.6);
          g.scale(p.s * (0.4 + 0.6 * Math.abs(Math.cos(p.drift * 1.3))), p.s); g.drawImage(p.img, -20, -20); g.restore();
        } else if (kind === 'motes') {
          p.tw += dt; g.globalAlpha = p.a * (0.55 + 0.45 * Math.sin(p.tw * 1.3));
          g.drawImage(moteSprite, x - p.s / 2, p.y - p.s / 2, p.s, p.s);
        }
      });
      g.globalAlpha = 1;
    }
    if (D.lights && T.lights) drawLights(t);
  }

  /* "Only at pack-up time": shows the effect when the 🌡️ Lesson bar turns red (follows its ▶ Test too) */
  const onlyAtPackUp = () => theme().onlyPack !== false;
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

  /* ---------- The menu ---------- */
  function renderMenu() {
    const T = theme(), D = def();
    $('themeRow').querySelectorAll('[data-theme]').forEach(b => b.classList.toggle('on', (b.dataset.theme || null) === (T.id || null) || (!b.dataset.theme && !T.id)));
    $('themeOpts').hidden = !D;
    if (!D) return;
    $('thEffectLbl').textContent = D.effectLabel;
    $('thEffect').checked = !!T.effect;
    $('thLightsRow').hidden = !D.lights;
    $('thLights').checked = !!T.lights;
    $('seOnlyPack').checked = onlyAtPackUp();
    const pics = $('thPics');
    const key = D.pics.join('|');
    if (pics.dataset.key !== key) {
      pics.dataset.key = key;
      pics.innerHTML = '';
      D.pics.forEach(name => {
        const path = `media/backgrounds/${name}.jpg`;
        const b = document.createElement('button');
        b.className = 'swatch swatch-pic'; b.title = name; b.style.backgroundImage = `url("${path}")`;
        b.addEventListener('click', () => CB.app.setBackground({ type: 'image', value: path }));
        pics.appendChild(b);
      });
    }
    $('thHint').textContent = (D.hint ? D.hint + ' ' : '') + (onlyAtPackUp() ? 'The effect appears when the 🌡️ Lesson bar turns red.' : 'The effect shows all the time.');
  }

  function choose(id) {
    if (!id) { settings().theme = { id: null, onlyPack: onlyAtPackUp() }; S.saveNow(); apply(); renderMenu(); CB.toast('Theme off.'); return; }
    const D = THEMES[id];
    settings().theme = { id, effect: true, lights: !!D.lights, onlyPack: onlyAtPackUp(), until: id === 'christmas' ? christmasEnd() : null };
    S.saveNow(); apply(); renderMenu();
    CB.toast(`${D.icon} ${D.name} theme on for all classes` + (onlyAtPackUp() ? ': the effect appears at pack-up time.' : '.') + ' Pick one of its backgrounds or add a sticker below.');
  }

  function apply() {
    const T = theme();
    if (T.id === 'christmas' && T.until && Date.now() >= T.until) { settings().theme = { id: null, onlyPack: onlyAtPackUp() }; S.save(); renderMenu(); }
    const D = def(), t2 = theme();
    const enabled = !!(D && (t2.effect || (D.lights && t2.lights)));
    if (D) setKind(D.effect);
    const on = enabled && (!onlyAtPackUp() || packUpNow());
    canvas.classList.toggle('shown', on);
    canvas.hidden = !enabled;
    if (on && !raf) { resize(); last = 0; raf = requestAnimationFrame(frame); }
    if (!on && raf) { setTimeout(() => { if (!canvas.classList.contains('shown') && raf) { cancelAnimationFrame(raf); raf = null; } }, 1600); }
  }

  $('themeRow').innerHTML = `<button data-theme="">Off</button>` +
    Object.entries(THEMES).map(([id, d]) => `<button data-theme="${id}"><span>${d.icon}</span>${d.name}</button>`).join('');
  $('themeRow').addEventListener('click', e => { const b = e.target.closest('[data-theme]'); if (b) choose(b.dataset.theme || null); });
  $('thEffect').addEventListener('change', e => { settings().theme = Object.assign({}, theme(), { effect: e.target.checked }); S.saveNow(); apply(); });
  $('thLights').addEventListener('change', e => { settings().theme = Object.assign({}, theme(), { lights: e.target.checked }); S.saveNow(); apply(); });
  $('seOnlyPack').addEventListener('change', e => { settings().theme = Object.assign({}, theme(), { onlyPack: e.target.checked }); S.saveNow(); apply(); renderMenu(); });
  $('addSticker').addEventListener('click', () => {
    document.querySelectorAll('.popover').forEach(p => { p.hidden = true; });
    CB.app.addWidget('sticker');
  });
  $('bgBtn').addEventListener('click', renderMenu);
  window.addEventListener('resize', () => { if (raf) resize(); });
  setInterval(apply, 1000);                       // check pack-up time (and the Christmas end date) every second
  CB.season = { apply };
  CB.theme = { current: () => theme().id, choose, THEMES };
  apply(); renderMenu();
})();
