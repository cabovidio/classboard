/* 💡 Did you know?: optical illusions and science facts beyond the curriculum, one card at a time.
   🤔 Why? shows the explanation (and the trick of an illusion); ▶ moves on. Cards come in a shuffled
   order and don't repeat until the whole topic has been seen. The built-in library is in facts-library.js;
   your own facts and pictures (＋ Add) are kept in the browser for all classes (S.data.facts, pictures
   in CB.files as fact-…), and go into ⋯ Export backup. Clicker: forward = Why?, then next card. */
(function () {
  const S = CB.store;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mine = () => (S.data.facts = S.data.facts || []);
  const all = () => (CB.factsLibrary || []).concat(mine());
  const MINE = '⭐ My own';
  const urls = {};   // picture key -> object URL
  async function picUrl(key) {
    if (!key) return null;
    if (urls[key]) return urls[key];
    try { const b = await CB.files.get(key); if (b) return (urls[key] = URL.createObjectURL(b)); } catch (e) {}
    return null;
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

  CB.registerWidget('facts', {
    label: 'Did you know?', icon: '💡', size: { w: 0.46, h: 0.56 }, minSize: { w: 300, h: 240 },
    preview(state) { const it = all().find(x => x.id === (state.order || [])[state.pos || 0]); return { text: it ? it.title : '' }; },
    mount(body, state, ctx) {
      body.innerHTML = `
        <div class="fx-card">
          <div class="fx-top"><span class="fx-topic"></span><span class="fx-count"></span></div>
          <div class="fx-main">
            <div class="fx-pic"></div>
            <div class="fx-text"><h3 class="fx-title"></h3><p class="fx-fact"></p><div class="fx-why" hidden></div></div>
          </div>
          <div class="fx-bar">
            <button class="fx-prev" title="Previous (clicker: back)">◀</button>
            <button class="fx-whybtn">🤔 Why?</button>
            <button class="fx-next" title="Next (clicker: forward)">▶</button>
          </div>
          <div class="fx-tools">
            <select class="fx-topics" title="Which topic"></select>
            <button class="fx-add" title="Add your own fact or picture">＋ Add</button>
            <button class="fx-edit" title="Change this fact" hidden>✎</button>
            <button class="fx-del" title="Remove this fact" hidden>🗑</button>
          </div>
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
        const t = state.topic || 'all';
        return all().filter(it => t === 'all' || (t === MINE ? String(it.id).startsWith('my-') : topicOf(it) === t));
      }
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
        all().forEach(it => { if (!String(it.id).startsWith('my-')) counts[it.topic] = (counts[it.topic] || 0) + 1; });
        const own = mine().length;
        sel.innerHTML = `<option value="all">All topics (${all().length})</option>` +
          Object.keys(counts).map(t => `<option value="${esc(t)}">${esc(t)} (${counts[t]})</option>`).join('') +
          (own ? `<option value="${MINE}">${MINE} (${own})</option>` : '');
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
          $('.fx-pic').innerHTML = '<div class="fx-emoji">💡</div>';
          $('.fx-title').textContent = 'Nothing here yet';
          $('.fx-fact').textContent = 'Choose another topic, or add your own with ＋ Add.';
          $('.fx-why').hidden = true; $('.fx-whybtn').hidden = true;
          return;
        }
        $('.fx-whybtn').hidden = !it.why && !it.draw;
        $('.fx-topic').textContent = topicOf(it);
        $('.fx-count').textContent = `${state.pos + 1} / ${d.length}`;
        $('.fx-title').textContent = it.title || '';
        $('.fx-fact').textContent = it.text || '';
        const why = $('.fx-why');
        why.innerHTML = it.why ? `<b>Why?</b> ${esc(it.why)}` : '';
        why.hidden = !state.revealed || !it.why;
        body.classList.toggle('fx-open', !why.hidden);   // give the explanation more room
        $('.fx-whybtn').textContent = state.revealed ? '🙈 Hide' : '🤔 Why?';
        const pic = $('.fx-pic');
        body.classList.toggle('fx-nopic', false);
        if (it.draw) pic.innerHTML = it.draw(!!state.revealed);
        else if (it.img) {
          const u = await picUrl(it.img);
          if (current() !== it) return;   // moved on while loading
          pic.innerHTML = u ? `<img src="${u}" alt="">` : `<div class="fx-emoji">${esc(it.emoji || '🖼️')}</div>`;
        } else pic.innerHTML = `<div class="fx-emoji">${esc(it.emoji || '💡')}</div>`;
        // after-images: the picture changes by itself after a countdown
        if (it.auto && !state.revealed) {
          autoLeft = it.auto;
          $('.fx-whybtn').textContent = `⏱ ${autoLeft}`;
          autoTimer = setInterval(() => {
            autoLeft--;
            if (autoLeft <= 0) { clearInterval(autoTimer); autoTimer = null; state.revealed = true; ctx.save(); render(); }
            else $('.fx-whybtn').textContent = `⏱ ${autoLeft}`;
          }, 1000);
        }
      }

      function go(step) { const n = deck().length; if (!n) return; state.pos = (state.pos + step + n) % n; state.revealed = false; ctx.save(); render(); }
      function reveal(on) { state.revealed = on; ctx.save(); render(); }

      $('.fx-next').addEventListener('click', () => go(1));
      $('.fx-prev').addEventListener('click', () => go(-1));
      $('.fx-whybtn').addEventListener('click', () => reveal(!state.revealed));
      $('.fx-topics').addEventListener('change', e => { state.topic = e.target.value; state.order = null; ctx.save(); render(); });
      body.cbRemote = {
        next() { if (!state.revealed && current() && (current().why || current().draw)) reveal(true); else go(1); },
        prev() { if (state.revealed) reveal(false); else go(-1); }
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
      return { destroy() { clearInterval(autoTimer); } };
    }
  });
})();
