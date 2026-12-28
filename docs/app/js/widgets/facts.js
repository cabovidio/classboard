/* 💡 Did you know?: cards for the class, one at a time.
   🤔 Why? shows the explanation (and the trick of an illusion); ▶ moves on. Cards come in a shuffled
   order and don't repeat until the whole topic has been seen. The How to revise cards are built in
   (revise-library.js); the rest come from subject packs (packs.js);
   your own facts and pictures (＋ Add) are kept in the browser for all classes (S.data.facts, pictures
   in CB.files as fact-…), and go into ⋯ Export backup. Clicker: forward = Why?, then next card.
   🎲 Pick shows every card of the topic as a tile; a light hops around and lands on one this class
   hasn't seen. Seen cards are kept with the class (scr.factsSeen = { cardId: 'YYYY-MM-DD' }), not in the
   widget, so removing the widget or copying a board doesn't lose or mix them up. A card counts as seen
   when 🎲 picks it or its explanation is opened; ✓ Seen switches it by hand. */
(function () {
  const S = CB.store;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mine = () => (S.data.facts = S.data.facts || []);
  const all = () => (CB.reviseLibrary || []).concat(CB.packs.cards(), mine());
  const MINE = '⭐ My own', PACKS = '+packs';
  const urls = {};   // picture key -> object URL
  async function picUrl(key) {
    if (!key) return null;
    if (urls[key]) return urls[key];
    try { const b = await CB.files.get(key); if (b) return (urls[key] = URL.createObjectURL(b)); } catch (e) {}
    return null;
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  CB.registerWidget('facts', CB.packs.widget({
    label: 'Did you know?', icon: '💡', group: 'cards', size: { w: 0.46, h: 0.56 }, minSize: { w: 300, h: 240 },
    preview(state) { const it = all().find(x => x.id === (state.order || [])[state.pos || 0]); return { text: it ? it.title : '' }; },
    mount(body, state, ctx) {
      body.innerHTML = `
        <div class="fx-card">
          <div class="fx-top"><span class="fx-topic"></span><button class="fx-count" title="See all the cards, and which ones this class has seen"></button></div>
          <div class="fx-main">
            <div class="fx-pic"></div>
            <div class="fx-text"><h3 class="fx-title"></h3><p class="fx-fact"></p><div class="fx-why" hidden></div></div>
          </div>
          <div class="fx-bar">
            <button class="fx-prev" title="Previous (clicker: back)">◀</button>
            <button class="fx-whybtn">🤔 Why?</button>
            <button class="fx-next" title="Next (clicker: forward)">▶</button>
            <button class="fx-pick" title="Pick one at random that this class hasn't seen">🎲 Pick</button>
          </div>
          <div class="fx-tools">
            <select class="fx-topics" title="Which topic"></select>
            <button class="fx-seen"></button>
            <button class="fx-add" title="Add your own fact or picture">＋ Add</button>
            <button class="fx-edit" title="Change this fact" hidden>✎</button>
            <button class="fx-del" title="Remove this fact" hidden>🗑</button>
          </div>
        </div>
        <div class="fx-board" hidden>
          <div class="fx-btop"><b class="fx-bmsg"></b><button class="fx-bclose" title="Back to the card">✕</button></div>
          <div class="fx-grid"></div>
          <div class="fx-bbar"><button class="fx-bpick">🎲 Pick one</button><button class="fx-breset">↺ Start again</button></div>
        </div>
        <form class="fx-form" hidden>
          <div class="fx-ftitle">Add a fact</div>
          <label>Topic <input class="fx-ftopic" list="fx-topiclist" placeholder="e.g. Optical illusions, Space" maxlength="40"></label>
          <datalist id="fx-topiclist"></datalist>
          <label>Title <input class="fx-fttl" placeholder="e.g. Which line is longer?" maxlength="80"></label>
          <label class="fx-tall">Fact or question <textarea class="fx-ftext" rows="2" placeholder="What the class sees first"></textarea></label>
          <label class="fx-tall">Why? <textarea class="fx-fwhy" rows="3" placeholder="The explanation, shown with 🤔 Why? (optional)"></textarea></label>
          <div class="fx-frow"><span>Picture</span>
            <button type="button" class="fx-fpick">📁 Choose…</button>
            <button type="button" class="fx-fnopic" hidden>✕ No picture</button>
            <span class="fx-fhint">or paste one (Ctrl+V)</span>
            <input type="file" accept="image/*" hidden>
          </div>
          <div class="fx-fprev"></div>
          <label>Or an emoji <input class="fx-femoji" maxlength="4" placeholder="💡" style="max-width:70px"></label>
          <div class="fx-err"></div>
          <div class="fx-row"><span></span><button type="button" class="fx-cancel">Cancel</button><button type="submit" class="fx-save">Save</button></div>
        </form>`;
      const $ = s => body.querySelector(s);
      const form = $('.fx-form');
      let autoTimer = null, autoLeft = 0;

      const topicOf = it => (it.id && String(it.id).startsWith('my-') ? it.topic || MINE : it.topic);
      function pool() {
        const t = state.topic || 'all', lib = all();
        const g = CB.packs.groups().find(x => x.id === t), of = it => (it.topics || []).concat(topicOf(it));
        const list = t === 'all' ? lib : lib.filter(it => (t === MINE ? String(it.id).startsWith('my-') : g ? of(it).some(x => g.topics.includes(x)) : of(it).includes(t)));
        return list.length || t === MINE ? list : lib;   // the topic's pack has been removed: everything there is
      }
      // which cards this class has seen
      const scr = S.current() || {};
      const seen = () => (scr.factsSeen = scr.factsSeen || {});
      function setSeen(id, on) {
        if (!id || !!seen()[id] === on) return;
        if (on) { const d = new Date(); seen()[id] = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); }
        else delete seen()[id];
        ctx.save();
      }
      const seenOn = id => new Date(seen()[id] + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

      // a shuffled deck of this topic; rebuilt when the topic or the library changes
      function deck() {
        const ids = pool().map(x => x.id);
        const ok = Array.isArray(state.order) && state.order.length === ids.length && ids.every(id => state.order.includes(id));
        if (!ok) {
          // introduction cards (first: true) come first, the rest shuffled
          const lib = pool(), firsts = lib.filter(x => x.first).map(x => x.id);
          state.order = firsts.concat(shuffle(ids.filter(id => !firsts.includes(id))));
          state.pos = 0; state.revealed = false;
        }
        if (!(state.pos >= 0 && state.pos < state.order.length)) state.pos = 0;
        return state.order;
      }
      const current = () => { const d = deck(); return all().find(x => x.id === d[state.pos]); };

      function topics() {
        const sel = $('.fx-topics'), counts = {};
        all().forEach(it => { if (!String(it.id).startsWith('my-')) (it.topics || [it.topic]).forEach(t => { counts[t] = (counts[t] || 0) + 1; }); });
        const own = mine().length;
        sel.innerHTML = `<option value="all">All topics (${all().length})</option>` +
          Object.keys(counts).map(t => `<option value="${esc(t)}">${esc(t)} (${counts[t]})</option>`).join('') +
          CB.packs.groups().map(g => `<option value="${esc(g.id)}">${esc(g.name)} (${all().filter(x => (x.topics || []).concat(x.topic).some(t => g.topics.includes(t))).length})</option>`).join('') +
          (own ? `<option value="${MINE}">${MINE} (${own})</option>` : '') + `<option value="${PACKS}">📚 Subject packs…</option>`;
        sel.value = [...sel.options].some(o => o.value === state.topic) ? state.topic : 'all';
        $('#fx-topiclist') && ($('#fx-topiclist').innerHTML = [...new Set(all().map(x => x.topic).filter(Boolean))].map(t => `<option value="${esc(t)}">`).join(''));
      }

      async function render() {
        clearInterval(autoTimer); autoTimer = null;
        const it = current(), d = deck();
        const own = it && String(it.id).startsWith('my-');
        $('.fx-edit').hidden = $('.fx-del').hidden = !own;
        if (!it) {
          $('.fx-topic').textContent = ''; $('.fx-count').textContent = '';
          body.classList.remove('fx-theory', 'fx-open'); $('.fx-seen').hidden = true; $('.fx-text').style.fontSize = '';
          $('.fx-pic').innerHTML = '<div class="fx-emoji">💡</div>';
          $('.fx-title').textContent = 'Nothing here yet';
          $('.fx-fact').textContent = 'Choose another topic, or add your own with ＋ Add.';
          $('.fx-why').hidden = true; $('.fx-whybtn').hidden = true;
          return;
        }
        const drawn = it.draw || it.pics;
        $('.fx-whybtn').hidden = !it.why && !drawn;
        $('.fx-topic').textContent = topicOf(it);
        $('.fx-count').textContent = `${state.pos + 1} / ${d.length} · ✓ ${pool().filter(x => seen()[x.id]).length} seen`;
        const sb = $('.fx-seen'), was = !!seen()[it.id];
        sb.hidden = false; sb.textContent = was ? '✓ Seen' : '○ Not seen';
        sb.title = was ? `${scr.name || 'This class'} saw this on ${seenOn(it.id)}. Click to mark it as not seen.` : 'Click to mark it as seen by this class';
        $('.fx-title').textContent = it.title || '';
        $('.fx-fact').textContent = it.text || '';
        // long cards (theories, stories): labelled parts, text sized to fit
        body.classList.toggle('fx-theory', !!it.long); body.classList.toggle('fx-drawn', !!it.long && !!drawn);
        if (it.when) $('.fx-title').insertAdjacentHTML('beforeend', `<small>${esc(it.when)}</small>`);
        const why = $('.fx-why');
        why.innerHTML = it.parts ? it.parts.map(p => `<div><b>${esc(p[0])}</b> ${esc(p[1])}</div>`).join('')
          : it.why ? `<b>${it.ask ? 'Answer:' : 'Why?'}</b> ${esc(it.why)}` : '';
        why.hidden = !state.revealed || !it.why;
        body.classList.toggle('fx-open', !why.hidden);   // give the explanation more room
        $('.fx-whybtn').textContent = state.revealed ? '🙈 Hide' : it.btn ? it.btn : it.ask ? '💬 Answer' : '🤔 Why?';
        const pic = $('.fx-pic');
        body.classList.toggle('fx-nopic', false);
        if (it.draw) pic.innerHTML = it.draw(!!state.revealed);
        else if (it.pics) {   // a pack's drawing is shown as a picture, so nothing in it can run
          pic.innerHTML = '<img class="fx-drawing" alt="">';
          pic.firstChild.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(it.pics[state.revealed ? 1 : 0] || it.pics[0]);
        }
        else if (it.img) {
          const u = await picUrl(it.img);
          if (current() !== it) return;   // moved on while loading
          pic.innerHTML = u ? `<img src="${u}" alt="">` : `<div class="fx-emoji">${esc(it.emoji || '🖼️')}</div>`;
        } else pic.innerHTML = `<div class="fx-emoji">${esc(it.emoji || '💡')}</div>`;
        fit();
        // after-images: the picture changes by itself after a countdown
        if (it.auto && !state.revealed) {
          autoLeft = it.auto;
          $('.fx-whybtn').textContent = `⏱ ${autoLeft}`;
          autoTimer = setInterval(() => {
            autoLeft--;
            if (autoLeft <= 0) { clearInterval(autoTimer); autoTimer = null; reveal(true); }
            else $('.fx-whybtn').textContent = `⏱ ${autoLeft}`;
          }, 1000);
        }
      }

      function go(step) { const n = deck().length; if (!n) return; state.pos = (state.pos + step + n) % n; state.revealed = false; ctx.save(); render(); }
      function reveal(on) { state.revealed = on; if (on) setSeen((current() || {}).id, true); ctx.save(); render(); }

      // theory cards have more to read: the biggest text that fits, whatever the widget's size
      function fit() {
        const box = $('.fx-text'), why = $('.fx-why'); box.style.fontSize = ''; why.style.fontSize = '';
        if (!body.classList.contains('fx-theory')) {   // a long explanation in a small widget: smaller text, not cut off
          if (why.hidden) return;
          for (let s = parseFloat(getComputedStyle(why).fontSize) - 0.5; box.scrollHeight > box.clientHeight + 1 && s >= 10.5; s -= 0.5) why.style.fontSize = s + 'px';
          return;
        }
        const room = $('.fx-main').clientHeight; if (!room) return;
        let lo = 10.5, hi = 44;
        while (hi - lo > 0.5) {
          const m = (lo + hi) / 2; box.style.fontSize = m + 'px';
          if (box.scrollHeight <= Math.min(room, box.clientHeight + 1) && box.scrollWidth <= box.clientWidth + 1) lo = m; else hi = m;
        }
        box.style.fontSize = lo + 'px';
      }

      /* ---------- 🎲 every card as a tile, and a light that lands on one ---------- */
      const board = $('.fx-board'), grid = $('.fx-grid');
      let hop = null;
      const stopHop = () => { clearTimeout(hop); hop = null; };
      function layoutBoard() {
        // the number of columns that gives the biggest tiles
        const n = grid.children.length, w = grid.clientWidth, h = grid.clientHeight; if (!n || !w || !h) return;
        let best = 1, size = 0;
        for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), s = Math.min((w - (c - 1) * 5) / c / 1.25, (h - (r - 1) * 5) / r); if (s > size) { size = s; best = c; } }
        grid.style.gridTemplateColumns = `repeat(${best}, 1fr)`;
        grid.style.gridTemplateRows = `repeat(${Math.ceil(n / best)}, 1fr)`;
        grid.style.fontSize = Math.max(10, size * 0.56) + 'px';
      }
      function openBoard() {
        stopHop(); clearInterval(autoTimer); autoTimer = null;
        const list = pool(), left = list.filter(x => !seen()[x.id]).length;
        grid.innerHTML = list.map(x => `<button class="fx-tile${seen()[x.id] ? ' seen' : ''}" data-id="${esc(x.id)}" title="${esc(x.title)}${seen()[x.id] ? ' (seen ' + seenOn(x.id) + ')' : ''}">${esc(x.emoji || (x.img ? '🖼️' : '💡'))}</button>`).join('');
        $('.fx-bmsg').textContent = !list.length ? 'Nothing here yet' : left ? `${scr.name || 'This class'}: ${list.length - left} of ${list.length} seen` : `${scr.name || 'This class'} has seen all ${list.length}!`;
        $('.fx-bpick').hidden = !left; $('.fx-breset').hidden = left === list.length;
        board.classList.remove('hopping'); board.hidden = false; layoutBoard();
      }
      function closeBoard() { stopHop(); board.hidden = true; render(); }
      function show(id) { state.pos = Math.max(0, deck().indexOf(id)); state.revealed = false; ctx.save(); closeBoard(); }
      function pick() {
        if (hop) return;
        openBoard();
        const free = [...grid.querySelectorAll('.fx-tile:not(.seen)')]; if (!free.length) return;
        const win = free[Math.floor(Math.random() * free.length)];
        const calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        const steps = free.length === 1 || calm ? 1 : 24;
        let i = 0, lit = null;
        board.classList.add('hopping');
        $('.fx-bmsg').textContent = '🎲 …'; $('.fx-bpick').hidden = $('.fx-breset').hidden = true;
        (function step() {
          i++;
          if (lit) lit.classList.remove('lit');
          if (i >= steps) {   // landed
            win.classList.add('lit', 'won');
            $('.fx-bmsg').textContent = (all().find(x => x.id === win.dataset.id) || {}).title || '';
            hop = setTimeout(() => { setSeen(win.dataset.id, true); show(win.dataset.id); }, 1500);
            return;
          }
          let next; do next = free[Math.floor(Math.random() * free.length)]; while (next === lit);
          lit = next; lit.classList.add('lit');
          hop = setTimeout(step, 60 + 340 * Math.pow(i / steps, 3));   // slows down
        })();
      }
      $('.fx-pick').addEventListener('click', pick);
      $('.fx-bpick').addEventListener('click', pick);
      $('.fx-count').addEventListener('click', openBoard);
      $('.fx-bclose').addEventListener('click', closeBoard);
      grid.addEventListener('click', e => { const t = e.target.closest('.fx-tile'); if (t && !hop) show(t.dataset.id); });
      $('.fx-breset').addEventListener('click', () => {
        if (!confirm(`Mark these ${pool().length} cards as not seen by ${scr.name || 'this class'}?`)) return;
        pool().forEach(x => setSeen(x.id, false)); openBoard();
      });
      $('.fx-seen').addEventListener('click', () => { const it = current(); if (it) { setSeen(it.id, !seen()[it.id]); render(); } });
      const ro = new ResizeObserver(() => { if (!board.hidden) layoutBoard(); fit(); });
      ro.observe(body);

      $('.fx-next').addEventListener('click', () => go(1));
      $('.fx-prev').addEventListener('click', () => go(-1));
      $('.fx-whybtn').addEventListener('click', () => reveal(!state.revealed));
      $('.fx-topics').addEventListener('change', e => { if (e.target.value === PACKS) { topics(); CB.packs.open(); return; } state.topic = e.target.value; state.order = null; ctx.save(); render(); });
      body.cbRemote = {
        next() { if (hop) return; if (!board.hidden) return pick(); if (!state.revealed && current() && (current().why || current().draw || current().pics)) reveal(true); else go(1); },
        prev() { if (!board.hidden) return closeBoard(); if (state.revealed) reveal(false); else go(-1); }
      };

      /* ---------- your own facts ---------- */
      let editing = null, newPic = undefined;   // undefined: keep; null: remove; Blob: new picture
      function showPreview(src) { $('.fx-fprev').innerHTML = src ? `<img src="${src}" alt="">` : ''; $('.fx-fnopic').hidden = !src; }
      async function openForm(it) {
        editing = it || null; newPic = undefined;
        $('.fx-ftitle').textContent = it ? 'Change this fact' : 'Add a fact';
        $('.fx-ftopic').value = it ? it.topic || '' : (state.topic && state.topic !== 'all' && state.topic !== MINE ? state.topic : '');
        $('.fx-fttl').value = it ? it.title : '';
        $('.fx-ftext').value = it ? it.text || '' : '';
        $('.fx-fwhy').value = it ? it.why || '' : '';
        $('.fx-femoji').value = it ? it.emoji || '' : '';
        $('.fx-err').textContent = '';
        showPreview(it && it.img ? await picUrl(it.img) : null);
        form.hidden = false;
        setTimeout(() => $('.fx-ftopic').focus(), 0);
      }
      function takePic(file) {
        if (!file || !/^image\//.test(file.type)) return;
        if (file.size > 8e6) { $('.fx-err').textContent = 'That picture is very big (over 8 MB). Try a smaller one.'; return; }
        newPic = file; showPreview(URL.createObjectURL(file));
      }
      $('.fx-add').addEventListener('click', () => openForm(null));
      $('.fx-edit').addEventListener('click', () => { const it = current(); if (it && String(it.id).startsWith('my-')) openForm(it); });
      $('.fx-del').addEventListener('click', async () => {
        const it = current(); if (!it || !String(it.id).startsWith('my-')) return;
        if (!confirm(`Remove "${it.title}"?`)) return;
        const arr = mine(); arr.splice(arr.indexOf(it), 1);
        if (it.img) { try { await CB.files.del(it.img); } catch (e) {} }
        S.saveNow(); state.order = null; topics(); render();
      });
      $('.fx-fpick').addEventListener('click', () => $('.fx-form input[type=file]').click());
      $('.fx-form input[type=file]').addEventListener('change', e => { takePic(e.target.files[0]); e.target.value = ''; });
      $('.fx-fnopic').addEventListener('click', () => { newPic = null; showPreview(null); });
      form.addEventListener('paste', e => {
        const f = [...(e.clipboardData || {}).files || []].find(x => /^image\//.test(x.type));
        if (f) { e.preventDefault(); takePic(f); }
      });
      $('.fx-cancel').addEventListener('click', () => { form.hidden = true; });
      form.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); form.hidden = true; } });
      form.addEventListener('submit', async e => {
        e.preventDefault();
        const title = $('.fx-fttl').value.trim(), text = $('.fx-ftext').value.trim();
        if (!title && !text) { $('.fx-err').textContent = 'Give it a title or some text.'; return; }
        const it = editing || { id: 'my-' + Date.now().toString(36) };
        Object.assign(it, { topic: $('.fx-ftopic').value.trim() || MINE, title: title || text.slice(0, 60), text, why: $('.fx-fwhy').value.trim(), emoji: $('.fx-femoji').value.trim() });
        if (newPic === null && it.img) { try { await CB.files.del(it.img); } catch (er) {} delete urls[it.img]; it.img = null; }
        if (newPic) {
          const key = 'fact-' + it.id.slice(3) + '-' + Date.now().toString(36);
          try { await CB.files.put(key, newPic); } catch (er) { $('.fx-err').textContent = 'Could not store the picture (browser storage may be full).'; return; }
          if (it.img) { try { await CB.files.del(it.img); } catch (er) {} delete urls[it.img]; }
          it.img = key;
        }
        if (!editing) mine().push(it);
        S.saveNow(); form.hidden = true;
        // show the new fact straight away
        state.topic = editing ? state.topic : 'all'; state.order = null; deck();
        state.pos = Math.max(0, state.order.indexOf(it.id)); state.revealed = false;
        ctx.save(); topics(); render();
      });

      topics(); render();
      return { destroy() { clearInterval(autoTimer); stopHop(); ro.disconnect(); } };
    }
  }));
})();
