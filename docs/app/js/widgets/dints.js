/* 🚀 Premade DINTs: ready-made starters, by category. The DINTs come from subject packs (packs.js).
   Click a question to show or hide its answer; the text always grows or shrinks to fit the widget.
   Clicker: forward shows the next answer, back hides the last one. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const lib = () => CB.packs.dints();
  const find = state => lib().find(d => d.id === state.dint) || lib()[0];

  CB.registerWidget('dints', CB.packs.widget({
    label: 'Premade DINTs', icon: '🚀', available: () => lib().length > 0, group: 'cards', size: { w: 0.7, h: 0.8 }, minSize: { w: 320, h: 260 },
    preview(state) { const d = find(state); return { text: d ? d.title : '' }; },
    mount(body, state, ctx) {
      if (!lib().length) {
        body.innerHTML = '<div class="pk-empty"><p>The DINTs come in subject packs, and none is added yet.</p><button>📚 Subject packs…</button></div>';
        body.querySelector('button').addEventListener('click', () => CB.packs.open());
        return {};
      }
      body.innerHTML = `
        <div class="dn-card">
          <div class="dn-top"><h3 class="dn-title"></h3><span class="dn-cat"></span></div>
          <div class="dn-main"><ol class="dn-list"></ol></div>
          <div class="dn-bar">
            <select class="dn-cats" title="Category"></select>
            <select class="dn-pick" title="Which DINT"></select>
            <button class="dn-all"></button>
          </div>
        </div>`;
      const $ = s => body.querySelector(s);
      const main = $('.dn-main'), list = $('.dn-list');
      const shown = () => (state.shown = Array.isArray(state.shown) ? state.shown : []);

      // the biggest text that fits, so it can be read from the back of the room
      function fit() {
        if (!main.clientHeight) return;
        let lo = 10, hi = 44;
        while (hi - lo > 0.5) {
          const mid = (lo + hi) / 2;
          list.style.fontSize = mid + 'px';
          if (list.scrollHeight <= main.clientHeight && list.scrollWidth <= main.clientWidth) lo = mid; else hi = mid;
        }
        list.style.fontSize = lo + 'px';
      }

      function render() {
        const d = find(state);
        if (!d) return;
        const cats = [...new Set(lib().map(x => x.category))];
        $('.dn-cats').innerHTML = cats.map(c => `<option${c === d.category ? ' selected' : ''}>${esc(c)}</option>`).join('');
        $('.dn-pick').innerHTML = lib().filter(x => x.category === d.category)
          .map(x => `<option value="${esc(x.id)}"${x === d ? ' selected' : ''}>${esc(x.title)}</option>`).join('');
        $('.dn-title').textContent = d.title;
        $('.dn-cat').textContent = d.category;
        list.innerHTML = d.questions.map((x, i) => {
          const on = shown().includes(i);
          return `<li><button class="dn-q" data-i="${i}" aria-expanded="${on}" title="${on ? 'Hide' : 'Show'} the answer"><b>${i + 1}</b><span>${esc(x.q)}</span></button>${on ? `<div class="dn-a">${esc(x.a)}${x.note ? `<small>${esc(x.note)}</small>` : ''}</div>` : ''}</li>`;
        }).join('');
        $('.dn-all').textContent = shown().length >= d.questions.length ? '🙈 Hide answers' : '✅ Show answers';
        fit();
      }
      function set(arr) { state.shown = arr; ctx.save(); render(); }
      function choose(id) { state.dint = id; set([]); }

      list.addEventListener('click', e => {
        const b = e.target.closest('.dn-q'); if (!b) return;
        const i = +b.dataset.i, s = shown();
        set(s.includes(i) ? s.filter(x => x !== i) : s.concat(i));
      });
      $('.dn-all').addEventListener('click', () => {
        const n = find(state).questions.length;
        set(shown().length >= n ? [] : [...Array(n).keys()]);
      });
      $('.dn-cats').addEventListener('change', e => choose(lib().find(x => x.category === e.target.value).id));
      $('.dn-pick').addEventListener('change', e => choose(e.target.value));
      body.cbRemote = {
        next() { const i = find(state).questions.findIndex((x, k) => !shown().includes(k)); if (i >= 0) set(shown().concat(i)); },
        prev() { if (shown().length) set(shown().slice(0, -1)); }
      };

      const ro = new ResizeObserver(fit);
      ro.observe(main);
      render();
      return { destroy() { ro.disconnect(); } };
    }
  }));
})();
