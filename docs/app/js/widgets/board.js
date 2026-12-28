/* ✏️ Whiteboard: a tab of the Main screen (press its number to switch to it), also usable on its own.
   Pens, highlighter, straight lines, an eraser that removes whole strokes, undo/redo, several pages,
   and paper: plain, chalkboard, squares, graph paper (1 mm / 5 mm / 1 cm lines), graph paper with
   axes (one quadrant or four), lined and dots. 💾 saves the page as a picture.
   Drawing is kept as lines (not pixels), so it stays sharp when the widget is resized: coordinates are in
   board units, 1600 across, and the paper's squares stay square. The pages are kept in the browser's
   file store (board-…), so big drawings don't fill up the class's saved settings. */
(function () {
  const W = 1600;   // board units across
  const PAPERS = {
    plain: { label: 'Plain', bg: '#ffffff' },
    chalk: { label: 'Chalkboard', bg: '#1f3a2e', dark: true },
    squares: { label: 'Squares', bg: '#ffffff' },
    graph: { label: 'Graph paper', bg: '#ffffff' },
    axes: { label: 'Graph: axes', bg: '#ffffff' },
    axes4: { label: 'Graph: 4 quadrants', bg: '#ffffff' },
    lined: { label: 'Lined', bg: '#ffffff' },
    dots: { label: 'Dots', bg: '#ffffff' }
  };
  const COLOURS = ['#111827', '#2563eb', '#dc2626', '#16a34a', '#f59e0b', '#ffffff'];
  const SIZES = { thin: 3, medium: 6, thick: 12 };
  const SMALL = 10;   // one small graph-paper square in board units (160 across the board)

  function drawPaper(g, kind, s, w, h) {
    const P = PAPERS[kind] || PAPERS.plain;
    g.fillStyle = P.bg; g.fillRect(0, 0, w, h);
    const H = h / s;   // board units down
    const lines = (step, colour, width, offX = 0, offY = 0) => {
      g.strokeStyle = colour; g.lineWidth = width; g.beginPath();
      for (let x = offX % step; x <= W; x += step) { const X = Math.round(x * s) + 0.5; g.moveTo(X, 0); g.lineTo(X, h); }
      for (let y = offY % step; y <= H; y += step) { const Y = Math.round(y * s) + 0.5; g.moveTo(0, Y); g.lineTo(w, Y); }
      g.stroke();
    };
    const graph = (ox, oy) => {
      // real graph paper: faint 1 mm, stronger 5 mm, strongest 1 cm (10 small squares)
      if (SMALL * s >= 4) lines(SMALL, '#d6e6f5', 1, ox, oy);
      lines(SMALL * 5, '#a9c8e8', 1, ox, oy);
      lines(SMALL * 10, '#6fa1d6', 1.4, ox, oy);
    };
    if (kind === 'squares') lines(40, '#c7d7ea', 1);
    if (kind === 'graph') graph(0, 0);
    if (kind === 'lined') {
      g.strokeStyle = '#bcd0ea'; g.lineWidth = 1; g.beginPath();
      for (let y = 100; y <= H; y += 50) { const Y = Math.round(y * s) + 0.5; g.moveTo(0, Y); g.lineTo(w, Y); }
      g.stroke();
      g.strokeStyle = '#f2a3a3'; g.beginPath(); g.moveTo(Math.round(120 * s) + 0.5, 0); g.lineTo(Math.round(120 * s) + 0.5, h); g.stroke();
    }
    if (kind === 'dots') {
      g.fillStyle = '#9fb3c8';
      const r = Math.max(1.2, 2.2 * s);
      for (let x = 40; x < W; x += 40) for (let y = 40; y < H; y += 40) { g.beginPath(); g.arc(x * s, y * s, r, 0, 7); g.fill(); }
    }
    if (kind === 'axes' || kind === 'axes4') {
      // origin on a 1 cm line: bottom left, or the middle for four quadrants
      const step = SMALL * 10;
      const ox = kind === 'axes' ? step : Math.round(W / 2 / step) * step;
      const oy = kind === 'axes' ? Math.max(step, Math.floor((H - step * 0.8) / step) * step) : Math.round(H / 2 / step) * step;
      graph(ox, oy);
      g.strokeStyle = '#111827'; g.fillStyle = '#111827'; g.lineWidth = Math.max(2, 3 * s); g.beginPath();
      const x0 = kind === 'axes' ? ox : 20, y1 = kind === 'axes' ? oy : H - 20;
      g.moveTo(x0 * s, oy * s); g.lineTo((W - 20) * s, oy * s);      // x axis
      g.moveTo(ox * s, y1 * s); g.lineTo(ox * s, 20 * s);            // y axis
      g.stroke();
      const arrow = (x, y, dx, dy) => { const a = 16 * s; g.beginPath(); g.moveTo(x * s, y * s); g.lineTo(x * s - dx * a - dy * a * 0.5, y * s - dy * a + dx * a * 0.5); g.lineTo(x * s - dx * a + dy * a * 0.5, y * s - dy * a - dx * a * 0.5); g.closePath(); g.fill(); };
      arrow(W - 14, oy, 1, 0); arrow(ox, 14, 0, -1);
      g.font = `italic ${Math.max(12, 30 * s)}px Georgia, serif`;
      g.fillText('x', (W - 44) * s, (oy + 40) * s); g.fillText('y', (ox - 40) * s, 44 * s);
      if (kind === 'axes') g.fillText('0', (ox - 28) * s, (oy + 32) * s);
    }
  }

  function drawStroke(g, st, s, dark) {
    const p = st.p; if (!p || p.length < 2) return;
    let c = st.c;
    if (dark && c === '#111827') c = '#f9fafb';           // black pen shows as white on the chalkboard
    else if (!dark && c === '#ffffff' && st.t !== 'hl') c = '#111827';
    g.strokeStyle = c; g.fillStyle = c;
    g.globalAlpha = st.t === 'hl' ? 0.35 : 1;
    g.lineWidth = st.w * s; g.lineCap = st.t === 'hl' ? 'butt' : 'round'; g.lineJoin = 'round';
    if (p.length === 2) { g.beginPath(); g.arc(p[0] * s, p[1] * s, st.w * s / 2, 0, 7); g.fill(); g.globalAlpha = 1; return; }
    g.beginPath(); g.moveTo(p[0] * s, p[1] * s);
    if (st.t === 'line' || p.length === 4) g.lineTo(p[p.length - 2] * s, p[p.length - 1] * s);
    else {
      for (let i = 2; i < p.length - 2; i += 2) {   // smooth: curve through the midpoints
        const mx = (p[i] + p[i + 2]) / 2, my = (p[i + 1] + p[i + 3]) / 2;
        g.quadraticCurveTo(p[i] * s, p[i + 1] * s, mx * s, my * s);
      }
      g.lineTo(p[p.length - 2] * s, p[p.length - 1] * s);
    }
    g.stroke(); g.globalAlpha = 1;
  }
  // distance from a point to a stroke (for the eraser)
  function near(st, x, y, r) {
    const p = st.p, rr = r + st.w / 2;
    for (let i = 0; i < p.length; i += 2) {
      const x1 = p[i], y1 = p[i + 1], x2 = p[i + 2] == null ? x1 : p[i + 2], y2 = p[i + 3] == null ? y1 : p[i + 3];
      const dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy;
      const t = L ? Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / L)) : 0;
      const ex = x1 + t * dx - x, ey = y1 + t * dy - y;
      if (ex * ex + ey * ey <= rr * rr) return true;
      if (st.t === 'line') break;   // a straight line is just its two ends
    }
    return false;
  }

  /* 📏 Ruler and 📐 protractor: see-through tools on top of the board, moved by dragging and turned with
     their ⟳ handle. They measure in the graph paper's centimetres (100 board units). A pen line started
     along the ruler's top edge comes out straight along it. Not part of the drawing or the saved picture. */
  const RL = 1200, RW = 120, PR = 450;
  const toLocal = (T, bx, by) => { const dx = bx - T.x, dy = by - T.y, c = Math.cos(T.a), sn = Math.sin(T.a); return [dx * c + dy * sn, -dx * sn + dy * c]; };
  const toBoard = (T, lx, ly) => { const c = Math.cos(T.a), sn = Math.sin(T.a); return [T.x + lx * c - ly * sn, T.y + lx * sn + ly * c]; };
  const RULER_HANDLE = [RL - 50, 82], PROT_HANDLE = [PR - 42, 20];
  function hitRuler(T, bx, by) {
    const [lx, ly] = toLocal(T, bx, by);
    if (Math.hypot(lx - RULER_HANDLE[0], ly - RULER_HANDLE[1]) <= 34) return 'rotate';
    return lx >= 0 && lx <= RL && ly >= 0 && ly <= RW ? 'move' : null;
  }
  function hitProt(T, bx, by) {
    const [lx, ly] = toLocal(T, bx, by);
    if (Math.hypot(lx - PROT_HANDLE[0], ly - PROT_HANDLE[1]) <= 30) return 'rotate';
    if (ly <= 0 && lx * lx + ly * ly <= PR * PR) return 'move';
    return ly > 0 && ly <= 40 && Math.abs(lx) <= PR ? 'move' : null;
  }
  function drawRuler(g, T, s, angleText) {
    g.save(); g.scale(s, s); g.translate(T.x, T.y); g.rotate(T.a);
    g.fillStyle = 'rgba(255, 244, 196, 0.82)'; g.strokeStyle = '#a16207'; g.lineWidth = 2;
    g.beginPath(); g.rect(0, 0, RL, RW); g.fill(); g.stroke();
    g.strokeStyle = '#78350f'; g.fillStyle = '#78350f'; g.lineWidth = 1.6; g.beginPath();
    for (let mm = 0; mm <= RL / 10; mm++) { const x = mm * 10, l = mm % 10 === 0 ? 40 : mm % 5 === 0 ? 26 : 15; g.moveTo(x, 0); g.lineTo(x, l); }
    g.stroke();
    g.font = '600 26px system-ui, sans-serif'; g.textAlign = 'center';
    for (let cm = 0; cm <= RL / 100; cm++) g.fillText(String(cm), Math.min(RL - 12, Math.max(12, cm * 100)), 70);
    g.font = '18px system-ui, sans-serif'; g.textAlign = 'left'; g.fillText('cm', 14, RW - 14);
    g.fillStyle = 'rgba(161, 98, 7, 0.85)'; g.beginPath(); g.arc(RULER_HANDLE[0], RULER_HANDLE[1], 26, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = '700 30px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('⟳', RULER_HANDLE[0], RULER_HANDLE[1] + 1);
    if (angleText) { g.fillStyle = '#111827'; g.font = '700 34px system-ui, sans-serif'; g.fillText(angleText, RL / 2, 92); }
    g.restore();
  }
  function drawProt(g, T, s, angleText) {
    g.save(); g.scale(s, s); g.translate(T.x, T.y); g.rotate(T.a);
    g.fillStyle = 'rgba(219, 234, 254, 0.8)'; g.strokeStyle = '#1d4ed8'; g.lineWidth = 2;
    g.beginPath(); g.arc(0, 0, PR, Math.PI, 2 * Math.PI); g.lineTo(PR, 40); g.lineTo(-PR, 40); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-PR, 0); g.lineTo(PR, 0); g.stroke();
    g.strokeStyle = '#1e3a8a'; g.lineWidth = 1.5; g.beginPath();
    for (let d = 0; d <= 180; d++) {
      const th = Math.PI + d * Math.PI / 180, l = d % 10 === 0 ? 40 : d % 5 === 0 ? 26 : 14;
      g.moveTo(PR * Math.cos(th), PR * Math.sin(th)); g.lineTo((PR - l) * Math.cos(th), (PR - l) * Math.sin(th));
    }
    g.stroke();
    g.fillStyle = '#1e3a8a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let d = 0; d <= 180; d += 10) {
      const th = Math.PI + d * Math.PI / 180;
      g.font = '600 22px system-ui, sans-serif'; g.fillText(String(d), (PR - 60) * Math.cos(th), (PR - 60) * Math.sin(th));
      g.font = '16px system-ui, sans-serif'; g.fillText(String(180 - d), (PR - 92) * Math.cos(th), (PR - 92) * Math.sin(th));
    }
    g.lineWidth = 2; g.beginPath(); g.moveTo(-14, 0); g.lineTo(14, 0); g.moveTo(0, -14); g.lineTo(0, 14); g.stroke();
    g.fillStyle = 'rgba(29, 78, 216, 0.85)'; g.beginPath(); g.arc(PROT_HANDLE[0], PROT_HANDLE[1], 18, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = '700 24px system-ui, sans-serif'; g.fillText('⟳', PROT_HANDLE[0], PROT_HANDLE[1] + 1);
    if (angleText) { g.fillStyle = '#111827'; g.font = '700 34px system-ui, sans-serif'; g.fillText(angleText, 0, -PR / 2.6); }
    g.restore();
  }

  /* 📐 Set square: a 45° set square, right angle at its origin, legs along +x and up (−y), 6 cm each. */
  const SQ = 600, SQ_HANDLE = [92, -92];
  function hitSquare(T, bx, by) {
    const [lx, ly] = toLocal(T, bx, by);
    if (Math.hypot(lx - SQ_HANDLE[0], ly - SQ_HANDLE[1]) <= 32) return 'rotate';
    return lx >= 0 && ly <= 0 && lx - ly <= SQ ? 'move' : null;
  }
  function drawSquare(g, T, s, angleText) {
    g.save(); g.scale(s, s); g.translate(T.x, T.y); g.rotate(T.a);
    g.fillStyle = 'rgba(209, 250, 229, 0.8)'; g.strokeStyle = '#047857'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(SQ, 0); g.lineTo(0, -SQ); g.closePath();
    // the cut-out in the middle, like a real one
    g.moveTo(140, -90); g.lineTo(140, -260); g.lineTo(310, -90); g.closePath();
    g.fill('evenodd'); g.stroke();
    g.strokeStyle = '#065f46'; g.fillStyle = '#065f46'; g.lineWidth = 1.5; g.beginPath();
    for (let mm = 0; mm <= SQ / 10 - 6; mm++) {
      const v = mm * 10, l = mm % 10 === 0 ? 34 : mm % 5 === 0 ? 22 : 12;
      g.moveTo(v, 0); g.lineTo(v, -l);          // along the bottom edge
      g.moveTo(0, -v); g.lineTo(l, -v);          // along the upright edge
    }
    g.stroke();
    g.font = '600 22px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let cm = 1; cm <= SQ / 100 - 1; cm++) { g.fillText(String(cm), cm * 100, -50); g.fillText(String(cm), 52, -cm * 100); }
    g.font = '18px system-ui, sans-serif'; g.fillText('45°', SQ - 120, -34);
    g.fillStyle = 'rgba(4, 120, 87, 0.85)'; g.beginPath(); g.arc(SQ_HANDLE[0], SQ_HANDLE[1], 24, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.font = '700 28px system-ui, sans-serif'; g.fillText('⟳', SQ_HANDLE[0], SQ_HANDLE[1] + 1);
    if (angleText) { g.fillStyle = '#111827'; g.font = '700 34px system-ui, sans-serif'; g.fillText(angleText, SQ / 3, -SQ / 3); }
    g.restore();
  }
  // edges you can draw along: [from, to, outward normal] in the tool's own coordinates
  const EDGES = {
    ruler: [[[0, 0], [RL, 0], [0, -1]]],
    square: [[[0, 0], [SQ, 0], [0, 1]], [[0, 0], [0, -SQ], [-1, 0]], [[SQ, 0], [0, -SQ], [Math.SQRT1_2, -Math.SQRT1_2]]]
  };
  const PROT_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M2 17a10 10 0 0 1 20 0z" fill="#dbeafe" stroke="#1d4ed8" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 17v-2.5M4.6 11.4l1.8 1.1M19.4 11.4l-1.8 1.1M8 7.9l.9 1.6M16 7.9l-.9 1.6M12 7v2" stroke="#1d4ed8" stroke-width="1.4" stroke-linecap="round"/></svg>';

  CB.registerWidget('board', {
    label: 'Whiteboard', icon: '✏️', size: { w: 0.6, h: 0.66 }, minSize: { w: 320, h: 240 },
    mount(body, state, ctx) {
      state.boardId = state.boardId || CB.store.uid();
      state.tool = state.tool || 'pen';
      state.colour = state.colour || COLOURS[0];
      state.size = state.size || 'medium';
      // per class too, so a duplicated class starts with its own empty board
      const key = 'board-' + ((CB.store.current() || {}).id || 'x') + '-' + state.boardId;
      let pages = [{ paper: state.paper || 'plain', strokes: [] }];
      let page = 0, undo = [], redo = [], loaded = false;

      body.innerHTML = `
        <div class="wb-wrap"><canvas class="wb-paper"></canvas><canvas class="wb-ink"></canvas></div>
        <div class="wb-bar">
          <span class="wb-group">${COLOURS.map(c => `<button class="wb-col" data-c="${c}" style="--c:${c}" title="Pen colour"></button>`).join('')}</span>
          <span class="wb-group">${Object.keys(SIZES).map(k => `<button class="wb-size" data-s="${k}" title="${k[0].toUpperCase() + k.slice(1)}"><i style="--d:${SIZES[k] + 3}px"></i></button>`).join('')}</span>
          <span class="wb-group">
            <button class="wb-tool" data-t="pen" title="Pen">✏️</button>
            <button class="wb-tool" data-t="hl" title="Highlighter">🖍️</button>
            <button class="wb-tool" data-t="line" title="Straight line (or hold Shift with the pen)">⟋</button>
            <button class="wb-tool" data-t="erase" title="Eraser: rubs out whole lines">🧽</button>
            <button class="wb-tool" data-t="pan" title="Move around when zoomed in (or drag with two fingers, or scroll)">✋</button>
          </span>
          <span class="wb-group wb-measure">
            <button data-a="measure" title="Measuring tools: ruler, protractor, set square">📏<small>▾</small></button>
            <span class="wb-drawer" hidden>
              <button data-a="ruler" title="Ruler: drag to move, ⟳ to turn; draw along its top edge for a straight line">📏 Ruler</button>
              <button data-a="prot" title="Protractor: drag to move, ⟳ to turn">${PROT_ICON} Protractor</button>
              <button data-a="square" title="Set square (45°): drag to move, ⟳ to turn; draw along any edge for a straight line">📐 Set square</button>
            </span>
          </span>
          <span class="wb-group wb-zoom">
            <button data-a="zout" title="Zoom out (Ctrl + scroll)">−</button><button data-a="z1" class="wb-zl" title="Whole board">100%</button><button data-a="zin" title="Zoom in (Ctrl + scroll, or pinch)">+</button>
          </span>
          <span class="wb-group">
            <button data-a="undo" title="Undo (Ctrl+Z)">↶</button><button data-a="redo" title="Redo (Ctrl+Y)">↷</button>
            <button data-a="clear" title="Clear this page">🗑️</button>
          </span>
          <span class="wb-group">
            <select class="wb-paper-sel" title="Paper">${Object.entries(PAPERS).map(([k, v]) => `<option value="${k}">${v.label}</option>`).join('')}</select>
          </span>
          <span class="wb-group wb-pages">
            <button data-a="prev" title="Previous page">◀</button><span class="wb-pn"></span><button data-a="next" title="Next page, or a new one">▶</button>
            <button data-a="save" title="Save this page as a picture">💾</button>
          </span>
          <button class="wb-hide" data-a="hide" title="Hide or show the tools">▾</button>
        </div>`;
      const $ = s => body.querySelector(s);
      const wrap = $('.wb-wrap'), cvP = $('.wb-paper'), cvI = $('.wb-ink');
      const gP = cvP.getContext('2d'), gI = cvI.getContext('2d');
      let s = 1, s0 = 1, cw = 0, ch = 0, dpr = 1;
      /* Zoom: z = 1 shows the whole board; ox, oy = the board point at the top left (board units).
         Ctrl + scroll or pinch to zoom where you point; scroll, two fingers or ✋ to move around. */
      let z = 1, ox = 0, oy = 0;
      const boardH = () => (s0 ? ch / s0 : 0);
      function clampView() {
        ox = Math.max(0, Math.min(W - W / z, ox)); oy = Math.max(0, Math.min(boardH() - boardH() / z, oy));
      }
      function zoomTo(nz, px, py) {   // px, py: a point on the screen (CSS px inside the board) that stays put
        nz = Math.max(1, Math.min(5, nz));
        if (px == null) { px = cw / 2; py = ch / 2; }
        const bx = ox + px / s, by = oy + py / s;
        z = nz; s = s0 * z; ox = bx - px / s; oy = by - py / s; clampView();
        paintPaper(); paintInk(); ui();
      }
      const cur = () => pages[page];

      function size() {
        const r = wrap.getBoundingClientRect();
        if (!r.width || !r.height) return false;
        dpr = window.devicePixelRatio || 1;
        cw = r.width; ch = r.height; s0 = cw / W; s = s0 * z; clampView();
        [cvP, cvI].forEach(c => { c.width = Math.round(cw * dpr); c.height = Math.round(ch * dpr); c.style.width = cw + 'px'; c.style.height = ch + 'px'; });
        return true;
      }
      function paintPaper() {
        gP.setTransform(dpr, 0, 0, dpr, 0, 0);
        gP.fillStyle = (PAPERS[cur().paper] || PAPERS.plain).bg; gP.fillRect(0, 0, cw, ch);
        gP.translate(-ox * s, -oy * s);
        drawPaper(gP, cur().paper, s, W * s, boardH() * s);
      }
      function paintInk(extra) {
        gI.setTransform(dpr, 0, 0, dpr, 0, 0); gI.clearRect(0, 0, cw, ch);
        gI.translate(-ox * s, -oy * s);
        const dark = !!(PAPERS[cur().paper] || {}).dark;
        cur().strokes.forEach(st => drawStroke(gI, st, s, dark));
        if (extra) drawStroke(gI, extra, s, dark);
        const ang = T => { const d = Math.round(((T.a * 180 / Math.PI) % 360 + 360) % 360); return (d > 180 ? d - 360 : d) + '°'; };
        if (state.ruler && state.ruler.on) drawRuler(gI, state.ruler, s, toolDrag && toolDrag.T === state.ruler && toolDrag.mode === 'rotate' ? ang(state.ruler) : '');
        if (state.square && state.square.on) drawSquare(gI, state.square, s, toolDrag && toolDrag.T === state.square && toolDrag.mode === 'rotate' ? ang(state.square) : '');
        if (state.prot && state.prot.on) drawProt(gI, state.prot, s, toolDrag && toolDrag.T === state.prot && toolDrag.mode === 'rotate' ? ang(state.prot) : '');
      }
      function paintAll() { if (size()) { paintPaper(); paintInk(); } }
      function ui() {
        body.querySelectorAll('.wb-col').forEach(b => b.classList.toggle('on', b.dataset.c === state.colour));
        body.querySelectorAll('.wb-size').forEach(b => b.classList.toggle('on', b.dataset.s === state.size));
        body.querySelectorAll('.wb-tool').forEach(b => b.classList.toggle('on', b.dataset.t === state.tool));
        $('.wb-paper-sel').value = cur().paper;
        $('.wb-pn').textContent = `${page + 1} / ${pages.length}`;
        $('[data-a=undo]').disabled = !undo.length; $('[data-a=redo]').disabled = !redo.length;
        wrap.style.cursor = state.tool === 'erase' ? 'cell' : state.tool === 'pan' ? 'grab' : 'crosshair';
        $('.wb-zl').textContent = Math.round(z * 100) + '%';
        $('[data-a=zout]').disabled = z <= 1;
        body.classList.toggle('wb-dark', !!(PAPERS[cur().paper] || {}).dark);
        $('.wb-bar').classList.toggle('wb-min', !!state.barMin);
        $('.wb-hide').textContent = state.barMin ? '✏️ ▴' : '▾';
        $('[data-a=ruler]').classList.toggle('on', !!(state.ruler && state.ruler.on));
        $('[data-a=prot]').classList.toggle('on', !!(state.prot && state.prot.on));
        $('[data-a=square]').classList.toggle('on', !!(state.square && state.square.on));
        const nOn = ['ruler', 'prot', 'square'].filter(k => state[k] && state[k].on).length;
        $('[data-a=measure]').classList.toggle('on', nOn > 0);
      }

      let saveTimer = null;
      function save() {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
          state.paper = pages[0].paper; state.pages = pages.length; ctx.save();
          CB.files.put(key, new Blob([JSON.stringify({ pages })], { type: 'application/json' })).catch(e => console.error(e));
        }, 500);
      }
      // every change keeps a copy of the page's strokes for undo (strokes themselves never change)
      function change(fn) { undo.push({ page, strokes: cur().strokes.slice() }); if (undo.length > 80) undo.shift(); redo = []; fn(); paintInk(); ui(); save(); }
      function step(from, to) {
        const u = from.pop(); if (!u) return;
        if (u.page !== page) { page = u.page; paintPaper(); }
        to.push({ page, strokes: cur().strokes.slice() });
        cur().strokes = u.strokes; paintInk(); ui(); save();
      }

      /* drawing */
      let drawing = null, erasing = false, lastErase = null, toolDrag = null;
      const pivotOf = T => T === state.ruler ? toBoard(T, RL / 2, RW / 2) : T === state.square ? toBoard(T, SQ / 3, -SQ / 3) : [T.x, T.y];
      function toolAt(x, y) {   // the ⟳ handles first, then the protractor (on top), the set square, the ruler
        const hits = [['prot', hitProt], ['square', hitSquare], ['ruler', hitRuler]]
          .filter(([k]) => state[k] && state[k].on).map(([k, f]) => ({ T: state[k], mode: f(state[k], x, y) })).filter(h => h.mode);
        return hits.find(h => h.mode === 'rotate') || hits[0] || null;
      }
      /* Lining the tools up with straight lines already drawn: the ruler's edge lies along a line when
         moved close to it (and slides along it), the protractor's centre jumps to a line's end and its
         base turns to match a line from there. */
      const segs = () => cur().strokes.filter(st => st.t === 'line' && st.p.length >= 4).map(st => {
        const [x1, y1] = st.p, x2 = st.p[st.p.length - 2], y2 = st.p[st.p.length - 1];
        return { x1, y1, x2, y2, a: Math.atan2(y2 - y1, x2 - x1), w: st.w };
      });
      const angDiff = (a, b) => { let d = ((a - b) % Math.PI + Math.PI) % Math.PI; return Math.min(d, Math.PI - d); };
      const nearestTurn = (a, target) => { const k = Math.round((a - target) / Math.PI); return target + k * Math.PI; };   // the line's direction closest to the tool's
      function snapTool(T) {
        if (T === state.ruler || T === state.square) {
          // the ruler's top edge, or the set square's bottom edge
          const len = T === state.ruler ? RL : SQ, side = T === state.ruler ? -1 : 1;
          let best = null;
          segs().forEach(L => {
            if (angDiff(T.a, L.a) > 6 * Math.PI / 180) return;
            const [ex, ey] = toBoard(T, len / 2, 0);
            const dx = L.x2 - L.x1, dy = L.y2 - L.y1, len2 = dx * dx + dy * dy || 1;
            const u = ((ex - L.x1) * dx + (ey - L.y1) * dy) / len2;
            const fx = L.x1 + u * dx, fy = L.y1 + u * dy;
            const [, ly] = toLocal(T, fx, fy);
            const along = Math.sqrt(len2) * Math.max(0, Math.max(-u, u - 1));   // how far beyond the segment's ends
            if (Math.abs(ly) < 26 && along < len / 2 && (!best || Math.abs(ly) < best.d)) best = { L, d: Math.abs(ly) };
          });
          if (!best) return;
          const L = best.L;
          const [ex0, ey0] = toBoard(T, len / 2, 0);
          T.a = nearestTurn(T.a, L.a);
          const [ex1, ey1] = toBoard(T, len / 2, 0); T.x += ex0 - ex1; T.y += ey0 - ey1;
          const [, ly0] = toLocal(T, L.x1, L.y1);      // put the line just outside the measuring edge
          const shift = ly0 - side * L.w / 2;
          T.x += -Math.sin(T.a) * shift; T.y += Math.cos(T.a) * shift;
        } else {
          let best = null;
          segs().forEach(L => [[L.x1, L.y1], [L.x2, L.y2]].forEach(([px, py]) => {
            const d = Math.hypot(px - T.x, py - T.y);
            if (d < 24 && (!best || d < best.d)) best = { px, py, d };
          }));
          if (!best) return;
          T.x = best.px; T.y = best.py;
          snapProtAngle(T, 8);
        }
      }
      // with its centre on a line's end, the protractor's base lines up with a line from that point
      function snapProtAngle(T, deg = 4) {
        let best = null;
        segs().forEach(L => {
          const at1 = Math.hypot(L.x1 - T.x, L.y1 - T.y) < 1, at2 = Math.hypot(L.x2 - T.x, L.y2 - T.y) < 1;
          if (!at1 && !at2) return;
          const d = angDiff(T.a, L.a);
          if (d < deg * Math.PI / 180 && (!best || d < best.d)) best = { L, d };
        });
        if (best) T.a = nearestTurn(T.a, best.L.a);
      }
      // a point on the ruler's top edge (just outside it, by half the pen's width)
      // the edge of the ruler or set square that a pen line starting at (x, y) should follow, if any
      function edgeAt(x, y) {
        let best = null;
        ['ruler', 'square'].forEach(k => {
          const T = state[k]; if (!T || !T.on) return;
          const [lx, ly] = toLocal(T, x, y);
          EDGES[k].forEach(([a, b, n]) => {
            const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy;
            const u = ((lx - a[0]) * dx + (ly - a[1]) * dy) / L2;
            const d = (lx - a[0]) * n[0] + (ly - a[1]) * n[1];      // how far outside the edge
            if (u >= -0.02 && u <= 1.02 && d >= -6 && d <= 40 && (!best || d < best.d)) best = { T, a, b, n, d };
          });
        });
        return best;
      }
      // a point on that edge, just outside it by half the pen's width
      const onEdge = (E, x, y, w) => {
        const [lx, ly] = toLocal(E.T, x, y), dx = E.b[0] - E.a[0], dy = E.b[1] - E.a[1];
        const u = Math.max(0, Math.min(1, ((lx - E.a[0]) * dx + (ly - E.a[1]) * dy) / (dx * dx + dy * dy)));
        return toBoard(E.T, E.a[0] + u * dx + E.n[0] * w / 2, E.a[1] + u * dy + E.n[1] * w / 2);
      };
      const pos = e => { const r = cvI.getBoundingClientRect(); return [Math.round((ox + (e.clientX - r.left) / s) * 10) / 10, Math.round((oy + (e.clientY - r.top) / s) * 10) / 10]; };
      // two fingers: pinch to zoom and move; the ✋ tool (or the middle mouse button): move around
      const touches = new Map(); let pinch = null, panning = null;
      cvI.addEventListener('pointerdown', e => {
        touches.set(e.pointerId, [e.clientX, e.clientY]);
        if (touches.size === 2) {
          drawing = null; toolDrag = null; erasing = false; paintInk();
          const [a, b] = [...touches.values()], r = cvI.getBoundingClientRect();
          pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z, mx: (a[0] + b[0]) / 2 - r.left, my: (a[1] + b[1]) / 2 - r.top, ox, oy };
          e.stopImmediatePropagation(); return;
        }
        if (e.button === 1 || (state.tool === 'pan' && e.button === 0)) {
          e.preventDefault(); cvI.setPointerCapture(e.pointerId);
          panning = { x: e.clientX, y: e.clientY, ox, oy }; e.stopImmediatePropagation();
        }
      }, true);
      cvI.addEventListener('pointermove', e => {
        if (touches.has(e.pointerId)) touches.set(e.pointerId, [e.clientX, e.clientY]);
        if (pinch && touches.size === 2) {
          const [a, b] = [...touches.values()], r = cvI.getBoundingClientRect();
          const mx = (a[0] + b[0]) / 2 - r.left, my = (a[1] + b[1]) / 2 - r.top;
          const nz = Math.max(1, Math.min(5, pinch.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d));
          const bx = pinch.ox + pinch.mx / (s0 * pinch.z), by = pinch.oy + pinch.my / (s0 * pinch.z);
          z = nz; s = s0 * z; ox = bx - mx / s; oy = by - my / s; clampView(); paintPaper(); paintInk(); ui();
          e.stopImmediatePropagation(); return;
        }
        if (panning) {
          ox = panning.ox - (e.clientX - panning.x) / s; oy = panning.oy - (e.clientY - panning.y) / s; clampView();
          paintPaper(); paintInk(); e.stopImmediatePropagation();
        }
      }, true);
      const lift = e => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; if (panning) { panning = null; e.stopImmediatePropagation(); } };
      cvI.addEventListener('pointerup', lift, true);
      cvI.addEventListener('pointercancel', lift, true);
      cvI.addEventListener('wheel', e => {
        e.preventDefault();
        const r = cvI.getBoundingClientRect();
        if (e.ctrlKey || e.metaKey) zoomTo(z * Math.exp(-e.deltaY * 0.0025), e.clientX - r.left, e.clientY - r.top);
        else if (z > 1) { ox += (e.shiftKey ? e.deltaY : e.deltaX) / s; oy += (e.shiftKey ? 0 : e.deltaY) / s; clampView(); paintPaper(); paintInk(); }
      }, { passive: false });
      cvI.addEventListener('pointerdown', e => {
        if (e.button > 0) return;
        e.preventDefault(); cvI.setPointerCapture(e.pointerId);
        const [x, y] = pos(e);
        const hit = toolAt(x, y);
        if (hit) {
          const T = hit.T;
          toolDrag = { T, mode: hit.mode, x0: x, y0: y, ox: T.x, oy: T.y, a0: T.a };
          if (hit.mode === 'rotate') {   // turn around the middle of the ruler / the protractor's centre
            const [cx, cy] = pivotOf(T);
            Object.assign(toolDrag, { cx, cy, start: Math.atan2(y - cy, x - cx) });
          }
          return;
        }
        if (state.tool === 'erase') { erasing = true; lastErase = cur().strokes.slice(); eraseAt(x, y); return; }
        let t = state.tool === 'pen' && e.shiftKey ? 'line' : state.tool;
        const w = SIZES[state.size] * (t === 'hl' ? 4 : 1);
        const snap = edgeAt(x, y);
        if (snap) t = 'line';
        const p0 = snap ? onEdge(snap, x, y, w) : [x, y];
        drawing = { t, c: state.tool === 'hl' && state.colour === '#111827' ? '#facc15' : state.colour, w, p: p0, snap };
      });
      cvI.addEventListener('pointermove', e => {
        if (toolDrag) {
          const [x, y] = pos(e), D = toolDrag, T = D.T;
          if (D.mode === 'move') { T.x = D.ox + x - D.x0; T.y = D.oy + y - D.y0; snapTool(T); }
          else {
            let a = D.a0 + Math.atan2(y - D.cy, x - D.cx) - D.start;
            const deg = a * 180 / Math.PI, near15 = Math.round(deg / 15) * 15;
            if (Math.abs(deg - near15) < 2) a = near15 * Math.PI / 180;   // clicks into 0°, 15°, 30°, 45°…
            // keep the turning point still
            const [cx0, cy0] = pivotOf(T);
            T.a = a;
            const [cx1, cy1] = pivotOf(T);
            T.x += cx0 - cx1; T.y += cy0 - cy1;
            if (T === state.prot) snapProtAngle(T);
          }
          paintInk(); return;
        }
        if (!drawing) {   // show what dragging would do
          if (e.buttons === 0) { const [x, y] = pos(e), h = toolAt(x, y); cvI.style.cursor = h ? (h.mode === 'rotate' ? 'grab' : 'move') : ''; }
          if (!erasing) return;
        }
        if (erasing) { const [x, y] = pos(e); eraseAt(x, y); return; }
        if (drawing.snap) { const [x, y] = pos(e), q = onEdge(drawing.snap, x, y, drawing.w); drawing.p = [drawing.p[0], drawing.p[1], q[0], q[1]]; paintInk(drawing); return; }
        const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
        let moved = false;
        evs.forEach(ev => {
          const [x, y] = pos(ev), p = drawing.p;
          if (drawing.t === 'line' || drawing.straight) { p.length = 2; p.push(x, y); return; }
          const dx = x - p[p.length - 2], dy = y - p[p.length - 1];
          if (dx * dx + dy * dy >= 2) { p.push(x, y); if (dx * dx + dy * dy >= 9) moved = true; }
        });
        if (moved) holdToStraighten();
        paintInk(drawing);
      });
      /* Like GoodNotes: draw a line, keep the pen still at the end for a moment, and it becomes a
         perfectly straight line (if it was roughly straight). Keep holding and move to adjust its end. */
      let holdTimer = null;
      function holdToStraighten() {
        clearTimeout(holdTimer);
        holdTimer = setTimeout(() => {
          const d = drawing;
          if (!d || d.straight || d.t === 'line' || d.p.length < 6) return;
          const p = d.p, x0 = p[0], y0 = p[1], x1 = p[p.length - 2], y1 = p[p.length - 1];
          const len = Math.hypot(x1 - x0, y1 - y0);
          if (len < 40) return;
          let worst = 0;   // furthest point from the straight line between the ends
          for (let i = 2; i < p.length - 2; i += 2) worst = Math.max(worst, Math.abs((p[i] - x0) * (y1 - y0) - (p[i + 1] - y0) * (x1 - x0)) / len);
          if (worst > Math.max(14, len * 0.1)) return;
          d.straight = true; d.p = [x0, y0, x1, y1];
          paintInk(d);
        }, 550);
      }
      const end = () => {
        clearTimeout(holdTimer);
        if (toolDrag) { toolDrag = null; ctx.save(); paintInk(); return; }
        if (erasing) {
          erasing = false;
          if (lastErase && lastErase.length !== cur().strokes.length) { undo.push({ page, strokes: lastErase }); redo = []; save(); }
          lastErase = null; ui(); return;
        }
        if (!drawing) return;
        const st = drawing; drawing = null;
        change(() => cur().strokes.push(st));
      };
      cvI.addEventListener('pointerup', end);
      cvI.addEventListener('pointercancel', end);
      function eraseAt(x, y) {
        const keep = cur().strokes.filter(st => !near(st, x, y, 14));
        if (keep.length !== cur().strokes.length) { cur().strokes = keep; paintInk(); }
      }

      body.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.c) { state.colour = b.dataset.c; if (state.tool === 'erase' || state.tool === 'pan') state.tool = 'pen'; ctx.save(); ui(); return; }
        if (b.dataset.s) { state.size = b.dataset.s; if (state.tool === 'erase' || state.tool === 'pan') state.tool = 'pen'; ctx.save(); ui(); return; }
        if (b.dataset.t) { state.tool = b.dataset.t; ctx.save(); ui(); return; }
        const a = b.dataset.a;
        if (a === 'undo') step(undo, redo);
        if (a === 'redo') step(redo, undo);
        if (a === 'clear' && cur().strokes.length && confirm('Clear everything on this page?')) change(() => { cur().strokes = []; });
        if (a === 'prev' && page > 0) { page--; paintAll(); ui(); }
        if (a === 'next') {
          if (page === pages.length - 1) {
            if (!cur().strokes.length) { ctx.toast && ctx.toast('This page is still empty.'); return; }
            pages.push({ paper: cur().paper, strokes: [] }); save();
          }
          page++; paintAll(); ui();
        }
        if (a === 'save') savePicture();
        if (a === 'hide') { state.barMin = !state.barMin; ctx.save(); ui(); }
        if (a === 'zin') zoomTo(z * 1.4);
        if (a === 'zout') zoomTo(z / 1.4);
        if (a === 'z1') zoomTo(1);
        if (a === 'measure') { const d = $('.wb-drawer'); d.hidden = !d.hidden; return; }
        if (a === 'ruler' || a === 'prot' || a === 'square') {
          const k = a, H = boardH();
          if (!state[k]) state[k] = k === 'ruler' ? { x: W / 2 - RL / 2, y: H / 2 - RW / 2, a: 0 } : k === 'prot' ? { x: W / 2, y: Math.min(H - 80, H / 2 + PR / 2), a: 0 } : { x: W / 2 - SQ / 2, y: Math.max(SQ + 20, Math.min(H - 110, H / 2 + SQ / 2)), a: 0 };
          state[k].on = !state[k].on;
          if (state[k].on) {   // bring it back into view if it was left off the edge
            const T = state[k]; if (T.x < -200 || T.x > W + 100 || T.y < -200 || T.y > H + 100) { T.x = W / 2 - (k === 'ruler' ? RL / 2 : k === 'square' ? SQ / 2 : 0); T.y = k === 'square' ? H / 2 + SQ / 2 : H / 2; T.a = 0; }
          }
          $('.wb-drawer').hidden = true;
          ctx.save(); paintInk(); ui();
        }
      });
      $('.wb-paper-sel').addEventListener('change', e => { cur().paper = e.target.value; paintAll(); ui(); save(); });

      function savePicture() {
        const out = document.createElement('canvas');
        const k = Math.max(1, 1600 / cw), s = s0;   // the whole board, at least 1600 pixels across
        out.width = Math.round(cw * k); out.height = Math.round(ch * k);
        const g = out.getContext('2d');
        drawPaper(g, cur().paper, s * k, out.width, out.height);
        const dark = !!(PAPERS[cur().paper] || {}).dark;
        cur().strokes.forEach(st => drawStroke(g, st, s * k, dark));
        const a = document.createElement('a');
        a.download = `Whiteboard ${new Date().toISOString().slice(0, 10)} page ${page + 1}.png`;
        a.href = out.toDataURL('image/png'); a.click();
      }

      // Ctrl+Z / Ctrl+Y while the board is showing
      const keys = e => {
        if (!body.offsetParent || !(e.ctrlKey || e.metaKey)) return;
        const t = e.target; if (t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) return;
        if (e.key === 'z' || e.key === 'Z') { e.preventDefault(); step(e.shiftKey ? redo : undo, e.shiftKey ? undo : redo); }
        else if (e.key === 'y' || e.key === 'Y') { e.preventDefault(); step(redo, undo); }
      };
      document.addEventListener('keydown', keys);

      const ro = new ResizeObserver(() => paintAll());
      ro.observe(wrap);
      CB.files.get(key).then(async b => {
        if (b) { try { const d = JSON.parse(await b.text()); if (d && Array.isArray(d.pages) && d.pages.length) pages = d.pages; } catch (e) { console.error(e); } }
        loaded = true; paintAll(); ui();
      }).catch(() => { loaded = true; paintAll(); ui(); });
      ui();
      body.cbRemote = { next() { $('[data-a=next]').click(); }, prev() { $('[data-a=prev]').click(); } };
      return { destroy() { ro.disconnect(); document.removeEventListener('keydown', keys); clearTimeout(saveTimer); if (loaded) CB.files.put(key, new Blob([JSON.stringify({ pages })], { type: 'application/json' })).catch(() => {}); } };
    }
  });
})();
