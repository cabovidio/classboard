/* Bingo, three games:
   - Numbers: 1 to Max, never the same twice, with traditional bingo calls.
   - Maths: the screen shows a question (7 × 8), pupils cross off the answer (56).
   - Keywords: the screen shows a definition, pupils cross off the keyword (packs in bingo-packs.js,
     or your own list).
   Click the ball / card to draw. The board shows what has been called (hidden at first in Maths and
   Keywords so it doesn't give answers away; show it to check a "Bingo!"). Click a board cell to mark
   it yourself. 🖨 Cards prints a set of random bingo cards for the current game, plus a teacher sheet.
   ▶ Auto runs the game by itself: a new one every N seconds (set per game type in ⚙ Game; default
   6 s numbers, 12 s maths, 25 s keywords; − / + change it while running). In Maths and Keywords it can
   show the answer for the last few seconds of each turn.
   On hover: ⚙ Game, ↶ Undo, ↺ New game, 🖨 Cards, 👁 Board, ▶ Auto. Saved per class. */
(function () {
  const CALLS = {
    1: "Kelly's eye", 2: 'One little duck', 3: 'Cup of tea', 4: 'Knock at the door', 5: 'Man alive',
    6: 'Half a dozen', 7: 'Lucky seven', 8: 'Garden gate', 9: "Doctor's orders", 10: 'Cock and hen',
    11: 'Legs eleven', 12: 'One dozen', 13: 'Unlucky for some', 16: 'Sweet sixteen', 21: 'Key of the door',
    22: 'Two little ducks', 26: 'Pick and mix', 30: 'Dirty Gertie', 44: 'Droopy drawers', 45: 'Halfway there',
    50: 'Half a century', 52: 'Deck of cards', 55: 'Snakes alive', 57: 'Heinz varieties', 66: 'Clickety click',
    76: 'Trombones', 77: 'Sunset strip', 88: 'Two fat ladies', 89: 'Nearly there', 90: 'Top of the shop'
  };
  const AUTO_DEFAULT = { numbers: 6, maths: 12, words: 25 };
  const MATHS = {
    tables: 'Times tables',
    addsub: 'Add and subtract (answers 1–40)',
    mixed: 'Mixed + − × ÷ (answers 1–50)'
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rnd = n => Math.floor(Math.random() * n);
  const pickOne = arr => arr[rnd(arr.length)];
  const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // Speech uses the voices the computer has. On Linux, Chrome and Firefox use speech-dispatcher
  // (e.g. espeak-ng); with none installed there is no voice. voiceName: remembered choice.
  let voiceName = '';
  const voices = () => { try { return window.speechSynthesis ? speechSynthesis.getVoices() : []; } catch (e) { return []; } };
  function pickVoice() {
    const v = voices();
    return v.find(x => x.name === voiceName) || v.find(x => /en-GB/i.test(x.lang)) || v.find(x => /^en/i.test(x.lang)) || v[0] || null;
  }
  function say(text) {
    try {
      if (!window.speechSynthesis) return false;
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text).replace(/×/g, ' times ').replace(/÷/g, ' divided by ').replace(/−/g, ' minus '));
      const v = pickVoice();
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-GB';
      u.rate = 0.9;
      speechSynthesis.speak(u);
      return !!v;
    } catch (e) { return false; }
  }

  // "2-12", "3, 4, 8", "2-5,10" → [2,3,4,5,10]
  function parseTables(text) {
    const set = new Set();
    String(text || '').split(/[,\s]+/).forEach(part => {
      const m = part.match(/^(\d+)(?:-(\d+))?$/);
      if (!m) return;
      const a = +m[1], b = m[2] ? +m[2] : a;
      for (let i = Math.min(a, b); i <= Math.max(a, b) && i <= 20; i++) if (i >= 1) set.add(i);
    });
    return [...set].sort((x, y) => x - y);
  }

  // Everything a game can call: [{ a: answer shown on the board/cards, q(): question shown when drawn }]
  function itemsFor(state) {
    if (state.mode === 'maths') {
      if (state.maths === 'tables') {
        const T = parseTables(state.tables);
        const pairs = {};
        T.forEach(a => { for (let b = 1; b <= 12; b++) (pairs[a * b] = pairs[a * b] || []).push([a, b]); });
        return Object.keys(pairs).map(Number).sort((x, y) => x - y).map(n => ({
          a: String(n), q: () => { const [a, b] = pickOne(pairs[n]); return Math.random() < 0.5 ? `${a} × ${b}` : `${b} × ${a}`; }
        }));
      }
      const top = state.maths === 'addsub' ? 40 : 50;
      return Array.from({ length: top }, (_, i) => i + 1).map(n => ({
        a: String(n), q: () => {
          const ways = [];
          if (n >= 2) ways.push(() => { const a = 1 + rnd(n - 1); return `${a} + ${n - a}`; });
          ways.push(() => { const b = 1 + rnd(20); return `${n + b} − ${b}`; });
          if (state.maths === 'mixed') {
            const f = []; for (let a = 2; a <= 12; a++) if (n % a === 0 && n / a >= 2 && n / a <= 12) f.push([a, n / a]);
            if (f.length) { ways.push(() => { const [a, b] = pickOne(f); return `${a} × ${b}`; }); ways.push(ways[ways.length - 1]); }
            if (n <= 12) { ways.push(() => { const d = 2 + rnd(11); return `${n * d} ÷ ${d}`; }); ways.push(ways[ways.length - 1]); }
          }
          return pickOne(ways)();
        }
      }));
    }
    if (state.mode === 'words') return wordList(state).map(([w, d]) => ({ a: w, q: () => d }));
    return Array.from({ length: state.max }, (_, i) => ({ a: String(i + 1), q: () => String(i + 1) }));
  }
  function wordList(state) {
    if (state.pack === 'custom') return parseCustom(state.custom);
    const p = CB.packs.keywords().find(x => x.id === state.pack);
    return p ? p.words : [];
  }
  // one per line: "keyword = definition" (also accepts : – - or a tab between them)
  function parseCustom(text) {
    const seen = new Set();
    return String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => {
      const m = l.match(/^(.+?)\s*(?:=|:|\t| [–—-] )\s*(.+)$/);
      return m ? [m[1].trim(), m[2].trim()] : null;
    }).filter(x => x && !seen.has(x[0].toLowerCase()) && seen.add(x[0].toLowerCase()));
  }
  function gameName(state) {
    if (state.mode === 'maths') return 'Maths bingo: ' + (state.maths === 'tables' ? 'times tables ' + (state.tables || '') : MATHS[state.maths]);
    if (state.mode === 'words') {
      if (state.pack === 'custom') return 'Keyword bingo';
      const p = CB.packs.keywords().find(x => x.id === state.pack);
      return p ? p.name : 'Keyword bingo';
    }
    return `Bingo 1–${state.max}`;
  }

  /* ---------- Printable cards ---------- */
  function printCards(state, count) {
    const items = itemsFor(state);
    const answers = items.map(x => x.a);
    const size = answers.length >= 24 ? 4 : 3;
    if (answers.length < 9) { CB.toast('Bingo cards need at least 9 different answers.'); return; }
    const title = gameName(state);
    const isNum = state.mode !== 'words';
    const used = new Set();
    const cards = [];
    for (let c = 0; c < count; c++) {
      let pick, key, tries = 0;
      do { pick = shuffle(answers).slice(0, size * size); key = pick.slice().sort().join('|'); } while (used.has(key) && ++tries < 20);
      used.add(key);
      if (isNum) pick.sort((x, y) => x - y);
      cards.push(pick);
    }
    // size by the longest single word (words are never split) and by the total length
    const fit = w => {
      const long = Math.max(...w.split(/\s+/).map(x => x.length));
      const k = size === 3 ? 1.35 : 1;
      if (long > 11 * k || w.length > 30) return 'xs';
      if (long > 9 * k || w.length > 22) return 's';
      if (long > 7 * k || w.length > 14) return 'm';
      return '';
    };
    const cardHtml = (pick, i) => `<div class="card"><div class="ct"><b>${esc(title)}</b><span>Card ${i + 1}</span></div>
      <div class="g g${size}">${pick.map(w => `<div class="c ${isNum ? 'num' : fit(w)}">${esc(w)}</div>`).join('')}</div>
      <div class="cf">Name: ______________________</div></div>`;
    const pages = [];
    for (let i = 0; i < cards.length; i += 4) pages.push(`<section class="page">${cards.slice(i, i + 4).map((p, j) => cardHtml(p, i + j)).join('')}</section>`);
    let sheet = '';
    if (state.mode === 'words') {
      sheet = `<section class="sheet"><h2>${esc(title)}: teacher sheet</h2><table>${wordList(state).map(([w, d]) =>
        `<tr><td>☐</td><td><b>${esc(w)}</b></td><td>${esc(d)}</td></tr>`).join('')}</table></section>`;
    } else if (state.mode === 'maths') {
      sheet = `<section class="sheet"><h2>${esc(title)}: answers on the cards</h2><p class="ans">${answers.map(esc).join(' · ')}</p>
        <p>Questions are made up fresh each time a number is drawn in ClassBoard.</p></section>`;
    }
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)} – bingo cards</title><style>
      @page { size: A4; margin: 10mm; }
      * { box-sizing: border-box; }
      body { margin: 0; font-family: system-ui, "DejaVu Sans", sans-serif; color: #111; }
      .page { height: 276mm; display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: 1fr 1fr; gap: 0; page-break-after: always; }
      .card { border: 1.2px dashed #999; padding: 5mm; display: flex; flex-direction: column; gap: 3mm; }
      .ct { display: flex; justify-content: space-between; align-items: baseline; font-size: 9.5pt; gap: 4mm; }
      .ct b { font-size: 10.5pt; }
      .ct span { color: #666; white-space: nowrap; }
      .g { flex: 1; display: grid; border: 2px solid #111; }
      .g4 { grid-template-columns: repeat(4, minmax(0, 1fr)); grid-template-rows: repeat(4, minmax(0, 1fr)); }
      .g3 { grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-rows: repeat(3, minmax(0, 1fr)); }
      .c { border: 1px solid #555; display: flex; align-items: center; justify-content: center; text-align: center; padding: 1mm;
           font-weight: 700; font-size: 12pt; line-height: 1.12; word-break: normal; overflow-wrap: normal; hyphens: manual; }
      .c.num { font-size: 22pt; }
      .c.m { font-size: 10pt; } .c.s { font-size: 8.5pt; } .c.xs { font-size: 7pt; }
      .cf { font-size: 9pt; color: #444; }
      .sheet { page-break-before: always; font-size: 10pt; }
      .sheet h2 { font-size: 14pt; }
      .sheet table { border-collapse: collapse; width: 100%; }
      .sheet td { border-bottom: 1px solid #ddd; padding: 3px 6px; vertical-align: top; }
      .ans { font-size: 13pt; line-height: 1.8; }
      @media screen { body { background: #e5e7eb; } .page, .sheet { background: #fff; width: 210mm; margin: 10px auto; padding: 10mm; height: auto; min-height: 297mm; } }
    </style></head><body>${pages.join('')}${sheet}<script>window.onload = () => setTimeout(() => window.print(), 300);<\/script></body></html>`;
    const w = window.open('', '_blank');
    if (!w) { CB.toast('The browser blocked the print window. Allow pop-ups for ClassBoard and try again.'); return; }
    w.document.open(); w.document.write(html); w.document.close();
  }

  CB.registerWidget('bingo', CB.packs.widget({
    label: 'Bingo', icon: '🎱', group: 'games', size: { w: 0.5, h: 0.5 }, minSize: { w: 300, h: 220 },
    preview(state) { const c = state.called || []; return { text: c.length ? 'Last: ' + c[c.length - 1] : '' }; },
    mount(body, state, ctx) {
      if (!state.mode) state.mode = 'numbers';
      if (!state.max) state.max = 90;
      if (!state.maths) state.maths = 'tables';
      if (!state.tables) state.tables = '2-12';
      if (!state.pack) state.pack = (CB.packs.keywords()[0] || {}).id || 'custom';
      if (state.custom == null) state.custom = '';
      if (!Array.isArray(state.called)) state.called = [];
      state.called = state.called.map(String);   // older games kept numbers
      if (state.calls == null) state.calls = true;

      body.innerHTML = `
        <div class="bg-left">
          <button class="bg-ball" title="Draw the next one"><span class="bg-num"></span></button>
          <button class="bg-reveal" hidden>Show answer</button>
          <div class="bg-call"></div>
          <div class="bg-auto" hidden>
            <button class="bg-apause" title="Pause or carry on">⏸</button>
            <div class="bg-abar"><div class="bg-afill"></div></div>
            <button class="bg-aminus" title="Less time for each one">−</button>
            <span class="bg-asecs"></span>
            <button class="bg-aplus" title="More time for each one">+</button>
            <button class="bg-astop" title="Stop auto">✕</button>
          </div>
          <div class="bg-count"></div>
          <div class="bg-recent" title="Called before this one"></div>
          <div class="bg-tools">
            <button class="bg-set" title="Choose the game: numbers, maths or keywords">⚙ Game</button>
            <button class="bg-undo" title="Take back the last one">↶ Undo</button>
            <button class="bg-new" title="Clear the board and start again">↺ New game</button>
            <button class="bg-print" title="Print bingo cards for this game">🖨 Cards</button>
            <button class="bg-autobtn" title="Run on its own: a new one every few seconds">▶ Auto</button>
            <button class="bg-eye" title="Show or hide the board"></button>
          </div>
        </div>
        <div class="bg-right">
          <div class="bg-board" title="Click to mark or unmark it yourself"></div>
          <div class="bg-cover"><div>🙈 Board hidden so it doesn't give the answers away</div><button class="bg-show">👁 Show the board</button></div>
        </div>
        <div class="bg-panel" hidden>
          <div class="bg-ptitle">Choose the game</div>
          <div class="bg-modes">
            <label><input type="radio" name="bgmode" value="numbers"> 🎱 Numbers</label>
            <label><input type="radio" name="bgmode" value="maths"> ➗ Maths</label>
            <label><input type="radio" name="bgmode" value="words"> 🔤 Keywords</label>
          </div>
          <div class="bg-opt" data-for="numbers"><label>Numbers from 1 to <input type="number" class="bg-max" min="5" max="999" step="1"></label></div>
          <div class="bg-opt" data-for="maths">
            <label>Questions <select class="bg-maths">${Object.entries(MATHS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
            <label class="bg-tbl">Tables <input type="text" class="bg-tables" placeholder="2-12 or 3,4,8"> <small>e.g. 2-12, or 3,4,8</small></label>
          </div>
          <div class="bg-opt" data-for="words">
            <label>Keywords <select class="bg-pack"></select></label>
            <div class="bg-packinfo"></div>
            <label class="bg-own">Your own list, one per line: <b>keyword = definition</b>
              <textarea class="bg-custom" rows="6" placeholder="Photosynthesis = Plants use light to make glucose&#10;Osmosis = Water moving across a partially permeable membrane"></textarea></label>
          </div>
          <div class="bg-autoset">
            <label>▶ Auto: <input type="number" class="bg-secs" min="2" max="300" step="1"> seconds for each one</label>
            <label class="bg-arevl"><input type="checkbox" class="bg-areveal"> Show the answer for the last few seconds</label>
          </div>
          <div class="bg-checks">
            <label><input type="checkbox" class="bg-say"> 🔊 Say it aloud</label>
            <label class="bg-voicel">Voice <select class="bg-voice"></select> <button type="button" class="bg-vtest">Test</button></label>
            <div class="bg-vnote"></div>
            <label class="bg-callsl"><input type="checkbox" class="bg-calls"> Bingo calls (“Two little ducks”)</label>
          </div>
          <div class="bg-prow"><span class="bg-perr"></span><button class="bg-cancel">Cancel</button><button class="bg-apply">Start this game</button></div>
        </div>`;
      const $ = s => body.querySelector(s);
      const ball = $('.bg-ball'), num = $('.bg-num'), reveal = $('.bg-reveal'), callEl = $('.bg-call'), count = $('.bg-count'),
        recent = $('.bg-recent'), board = $('.bg-board'), right = $('.bg-right'), panel = $('.bg-panel');
      let rolling = false, items = [], byAnswer = new Map();

      const boardShown = () => (state.board == null ? state.mode === 'numbers' : state.board);

      function rebuild() {
        items = itemsFor(state);
        byAnswer = new Map(items.map(x => [x.a, x]));
        if (items.length) state.called = state.called.filter(a => byAnswer.has(a));   // no items: the keyword pack isn't added; keep the game
        const n = items.length, words = state.mode === 'words';
        const cols = words ? (n <= 16 ? 4 : n <= 30 ? 5 : 6) : n <= 20 ? 5 : n <= 100 ? 10 : Math.ceil(Math.sqrt(n * 1.6));
        board.style.setProperty('--cols', cols);
        board.style.setProperty('--rows', Math.max(1, Math.ceil(n / cols)));
        board.classList.toggle('words', words);
        const list = words ? items.slice().sort((a, b) => a.a.localeCompare(b.a)) : items;
        board.innerHTML = list.map(x => `<button class="bg-cell" data-a="${esc(x.a)}">${esc(x.a)}</button>`).join('');
        body.classList.toggle('bg-mode-words', words);
        body.classList.toggle('bg-mode-maths', state.mode === 'maths');
      }
      function render(pop) {
        const c = state.called, last = c[c.length - 1];
        const quiz = state.mode !== 'numbers';
        if (last == null) num.textContent = !items.length ? '📚 Add a subject pack' : quiz ? 'Click to start' : '?';
        else num.textContent = quiz ? (state.q || '') : last;
        ball.classList.toggle('empty', last == null);
        reveal.hidden = !quiz || last == null;
        reveal.textContent = state.shown ? (state.mode === 'maths' ? '= ' + last : last) : 'Show answer';
        reveal.classList.toggle('shown', !!state.shown);
        callEl.textContent = !quiz && state.calls && last != null && CALLS[last] ? CALLS[last] : '';
        count.textContent = !items.length ? 'These keywords are in a subject pack' : c.length >= items.length ? `All ${items.length} called!` : `${c.length} of ${items.length} called`;
        const before = quiz ? c.slice(-6, -1) : c.slice(-6, -1);
        recent.innerHTML = before.reverse().map(x => `<span>${esc(x)}</span>`).join('');
        const set = new Set(c);
        board.querySelectorAll('.bg-cell').forEach(b => {
          const a = b.dataset.a;
          b.classList.toggle('on', set.has(a));
          b.classList.toggle('last', a === last && !quiz);   // in quiz games the newest isn't highlighted (answer)
        });
        right.classList.toggle('covered', !boardShown());
        $('.bg-eye').textContent = boardShown() ? '🙈 Hide board' : '👁 Board';
        $('.bg-undo').disabled = !c.length;
        if (pop) { ball.classList.remove('pop'); void ball.offsetWidth; ball.classList.add('pop'); }
        fitText();
      }
      // shrink long questions/definitions to fit the card
      function fitText() {
        num.style.fontSize = '';
        if (state.mode === 'numbers') return;
        const max = parseFloat(getComputedStyle(num).fontSize);
        let fs = max;
        for (let i = 0; i < 30 && (num.scrollHeight > num.clientHeight + 1 || num.scrollWidth > num.clientWidth + 1) && fs > 10; i++) {
          fs *= 0.9; num.style.fontSize = fs + 'px';
        }
      }
      new ResizeObserver(() => fitText()).observe(ball);

      /* ---------- Auto mode ---------- */
      if (!state.secs) state.secs = Object.assign({}, AUTO_DEFAULT);
      if (state.autoReveal == null) state.autoReveal = true;
      const autoEl = $('.bg-auto'), afill = $('.bg-afill');
      let auto = null;   // { paused, t: seconds into this turn, timer }
      const secs = () => Math.max(2, Math.min(300, +state.secs[state.mode] || AUTO_DEFAULT[state.mode]));
      function autoRender() {
        autoEl.hidden = !auto;
        $('.bg-autobtn').textContent = auto ? '⏹ Stop auto' : '▶ Auto';
        if (!auto) return;
        $('.bg-apause').textContent = auto.paused ? '▶' : '⏸';
        $('.bg-asecs').textContent = secs() + ' s';
        afill.style.width = Math.min(100, (auto.t / secs()) * 100) + '%';
        autoEl.classList.toggle('paused', auto.paused);
      }
      function allCalled() { return state.called.length >= items.length; }
      function autoStart() {
        if (allCalled()) { CB.toast('Everything has been called. ↺ New game first.'); return; }
        auto = { paused: false, t: 0 };
        if (!state.called.length) draw();   // first one straight away
        auto.timer = setInterval(() => {
          if (!body.isConnected) return autoStop();
          if (!auto || auto.paused || rolling || !panel.hidden) return;
          auto.t += 0.1;
          const quiz = state.mode !== 'numbers', left = secs() - auto.t;
          if (quiz && state.autoReveal && !state.shown && state.called.length && left <= Math.min(4, secs() * 0.3)) {
            state.shown = true; ctx.save(); render();
          }
          if (auto.t >= secs()) {
            if (allCalled()) { autoStop(); CB.toast('Auto finished: everything has been called.'); return; }
            auto.t = 0; draw();
          }
          autoRender();
        }, 100);
        autoRender();
      }
      function autoStop() { if (auto) clearInterval(auto.timer); auto = null; autoRender(); }
      $('.bg-autobtn').addEventListener('click', () => (auto ? autoStop() : autoStart()));
      $('.bg-astop').addEventListener('click', autoStop);
      $('.bg-apause').addEventListener('click', () => { if (auto) { auto.paused = !auto.paused; autoRender(); } });
      const nudge = d => { state.secs[state.mode] = Math.max(2, Math.min(300, secs() + d)); ctx.save(); autoRender(); };
      $('.bg-aminus').addEventListener('click', () => nudge(secs() > 20 ? -5 : -1));
      $('.bg-aplus').addEventListener('click', () => nudge(secs() >= 20 ? 5 : 1));

      function draw() {
        if (rolling || !panel.hidden) return;
        if (!items.length) { CB.packs.open(); return; }
        const set = new Set(state.called);
        const left = items.filter(x => !set.has(x.a));
        if (!left.length) { CB.toast('Everything has been called. ↺ New game to start again.'); return; }
        const pick = pickOne(left);
        rolling = true;
        callEl.textContent = '';
        const finish = () => {
          rolling = false;
          ball.classList.remove('rolling');
          state.called.push(pick.a);
          state.q = pick.q();
          state.shown = false;
          ctx.save();
          render(true);
          if (state.say) say(state.mode === 'numbers' ? pick.a : state.q);
        };
        if (state.mode !== 'numbers') { setTimeout(finish, 150); return; }
        ball.classList.add('rolling');
        const t0 = performance.now(), dur = 900;
        (function spin(now) {
          if (now - t0 < dur) {
            num.textContent = pickOne(left).a;
            return setTimeout(() => requestAnimationFrame(spin), 40 + (now - t0) / 12);   // slows down
          }
          finish();
        })(t0);
      }

      ball.addEventListener('click', () => { if (auto) auto.t = 0; draw(); });
      // presenter remote: forward = draw the next one, back = undo
      body.cbRemote = {
        next: () => { if (auto) auto.t = 0; draw(); },
        prev: () => { const u = $('.bg-undo'); if (!u.disabled) u.click(); }
      };
      reveal.addEventListener('click', () => { state.shown = !state.shown; ctx.save(); render(); });
      board.addEventListener('click', e => {
        const b = e.target.closest('.bg-cell'); if (!b || rolling) return;
        const a = b.dataset.a, i = state.called.indexOf(a);
        if (i >= 0) state.called.splice(i, 1); else { state.called.push(a); state.q = byAnswer.get(a).q(); state.shown = true; }
        ctx.save(); render(i < 0);
      });
      $('.bg-undo').addEventListener('click', () => {
        if (rolling) return;
        state.called.pop();
        const last = state.called[state.called.length - 1];
        state.q = last != null && byAnswer.get(last) ? byAnswer.get(last).q() : '';
        state.shown = true;
        ctx.save(); render();
      });
      function newGame(ask) {
        if (ask && state.called.length && !confirm('Start a new game? The board will be cleared.')) return false;
        autoStop();
        state.called = []; state.q = ''; state.shown = false;
        state.board = null;
        ctx.save(); render();
        return true;
      }
      $('.bg-new').addEventListener('click', () => newGame(true));
      const toggleBoard = () => { state.board = !boardShown(); ctx.save(); render(); };
      $('.bg-eye').addEventListener('click', toggleBoard);
      $('.bg-show').addEventListener('click', toggleBoard);
      $('.bg-print').addEventListener('click', () => {
        const v = prompt(`How many bingo cards? (4 per A4 page)\n\nGame: ${gameName(state)}`, state.cards || 32);
        if (v == null) return;
        const n = Math.max(1, Math.min(200, Math.round(+v) || 0));
        if (!n) return;
        state.cards = n; ctx.save();
        printCards(state, n);
      });

      /* ---------- Settings panel ---------- */
      const packSel = $('.bg-pack');
      packSel.innerHTML = CB.packs.keywords().map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('') +
        '<option value="custom">✎ My own list…</option>' + (CB.packs.keywords().length ? '' : '<option value="+packs">📚 Add a subject pack…</option>');
      packSel.addEventListener('change', () => { if (packSel.value === '+packs') { packSel.value = 'custom'; CB.packs.open(); } });
      voiceName = state.voice || '';
      function fillVoices() {
        const v = voices(), sel = $('.bg-voice'), note = $('.bg-vnote');
        const en = v.filter(x => /^en/i.test(x.lang)), list = en.length ? en : v;
        sel.innerHTML = list.map(x => `<option value="${esc(x.name)}">${esc(x.name)} (${esc(x.lang)})</option>`).join('');
        const p = pickVoice(); if (p) sel.value = p.name;
        $('.bg-voicel').hidden = !list.length;
        note.textContent = list.length ? '' : (window.speechSynthesis
          ? 'No voices found on this computer. On Linux, install one: sudo apt install speech-dispatcher espeak-ng, then restart the browser.'
          : 'This browser cannot speak.');
      }
      try { if (window.speechSynthesis) speechSynthesis.addEventListener('voiceschanged', () => { if (!panel.hidden) fillVoices(); }); } catch (e) {}
      $('.bg-vtest').addEventListener('click', () => {
        const keep = voiceName; voiceName = $('.bg-voice').value; say('Two little ducks, twenty two'); voiceName = keep;
      });

      function syncPanel() {
        const mode = body.querySelector('input[name=bgmode]:checked').value;
        body.querySelectorAll('.bg-opt').forEach(o => { o.hidden = o.dataset.for !== mode; });
        $('.bg-tbl').hidden = $('.bg-maths').value !== 'tables';
        const custom = packSel.value === 'custom';
        $('.bg-own').hidden = !custom;
        const p = CB.packs.keywords().find(x => x.id === packSel.value);
        $('.bg-packinfo').textContent = custom ? '' : p ? `${p.words.length} keywords · ${p.info}` : '';
        $('.bg-callsl').hidden = mode !== 'numbers';
        $('.bg-arevl').hidden = mode === 'numbers';
        if (panel.dataset.mode !== mode) { panel.dataset.mode = mode; $('.bg-secs').value = (state.secs && state.secs[mode]) || AUTO_DEFAULT[mode]; }
        $('.bg-perr').textContent = '';
      }
      $('.bg-set').addEventListener('click', () => {
        body.querySelector(`input[name=bgmode][value=${state.mode}]`).checked = true;
        $('.bg-max').value = state.max;
        $('.bg-maths').value = state.maths;
        $('.bg-tables').value = state.tables;
        packSel.value = state.pack; if (!packSel.value) packSel.value = 'custom';   // its pack isn't added now
        $('.bg-custom').value = state.custom;
        $('.bg-say').checked = !!state.say;
        fillVoices();
        $('.bg-secs').value = secs();
        $('.bg-areveal').checked = !!state.autoReveal;
        $('.bg-calls').checked = !!state.calls;
        syncPanel();
        panel.hidden = false;
      });
      panel.addEventListener('change', syncPanel);
      $('.bg-cancel').addEventListener('click', () => { panel.hidden = true; });
      $('.bg-apply').addEventListener('click', () => {
        const next = Object.assign({}, state, {
          mode: body.querySelector('input[name=bgmode]:checked').value,
          max: Math.round(+$('.bg-max').value),
          maths: $('.bg-maths').value,
          tables: $('.bg-tables').value.trim() || '2-12',
          pack: packSel.value,
          custom: $('.bg-custom').value
        });
        const err = $('.bg-perr');
        if (next.mode === 'numbers' && !(next.max >= 5 && next.max <= 999)) { err.textContent = 'Choose a number from 5 to 999.'; return; }
        if (next.mode === 'maths' && next.maths === 'tables' && !parseTables(next.tables).length) { err.textContent = 'Type the tables, e.g. 2-12 or 3,4,8.'; return; }
        if (next.mode === 'words' && next.pack === 'custom' && parseCustom(next.custom).length < 9) {
          err.textContent = `Your list has ${parseCustom(next.custom).length} keywords. Bingo needs at least 9 (24 or more is best).`; return;
        }
        const changed = ['mode', 'max', 'maths', 'tables', 'pack', 'custom'].some(k => next[k] !== state[k]);
        if (changed && state.called.length && !confirm('Start the new game? The board will be cleared.')) return;
        ['mode', 'max', 'maths', 'tables', 'pack', 'custom'].forEach(k => { state[k] = next[k]; });
        state.say = $('.bg-say').checked;
        state.voice = $('.bg-voice').value || ''; voiceName = state.voice;
        const sv = Math.round(+$('.bg-secs').value);
        state.secs[next.mode] = sv >= 2 && sv <= 300 ? sv : (state.secs[next.mode] || AUTO_DEFAULT[next.mode]);
        state.autoReveal = $('.bg-areveal').checked;
        state.calls = $('.bg-calls').checked;
        panel.hidden = true;
        if (changed) { autoStop(); state.called = []; state.q = ''; state.shown = false; state.board = null; }
        ctx.save(); rebuild(); render();
      });

      rebuild(); render();
    }
  }));
})();
