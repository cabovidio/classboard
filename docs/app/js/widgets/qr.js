/* QR code: paste a link, students scan it with their phone or tablet. */
CB.registerWidget('qr', {
  label: 'QR code', icon: '🔳', size: { w: 0.24, h: 0.44 },
  preview(state) { return { text: state.title || state.url || '' }; },
  mount(body, state, ctx) {
    body.innerHTML = `
      <div class="qr-wrap"><canvas></canvas><div class="qr-empty">Paste a link below to make a QR code</div></div>
      <div class="qr-title"></div>
      <form class="qr-form">
        <input type="text" class="qr-url" placeholder="Paste a link, e.g. https://…" spellcheck="false">
        <button type="submit">Show</button>
      </form>`;
    const canvas = body.querySelector('canvas');
    const empty = body.querySelector('.qr-empty');
    const title = body.querySelector('.qr-title');
    const input = body.querySelector('.qr-url');
    input.value = state.url || '';

    function draw() {
      const text = (state.url || '').trim();
      canvas.hidden = !text; empty.hidden = !!text;
      title.textContent = state.title || text.replace(/^https?:\/\/(www\.)?/, '');
      if (!text) return;
      let q;
      try { q = CB.qr(text); } catch (e) { ctx.toast('That text is too long for a QR code.'); return; }
      const quiet = 4, n = q.size + quiet * 2;
      const px = Math.max(4, Math.floor(1024 / n));
      canvas.width = canvas.height = n * px;
      const g = canvas.getContext('2d');
      g.fillStyle = '#fff'; g.fillRect(0, 0, canvas.width, canvas.height);
      g.fillStyle = '#000';
      for (let y = 0; y < q.size; y++) for (let x = 0; x < q.size; x++)
        if (q.get(x, y)) g.fillRect((x + quiet) * px, (y + quiet) * px, px, px);
    }

    body.querySelector('form').addEventListener('submit', e => {
      e.preventDefault();
      let url = input.value.trim();
      if (url && !/^[a-z]+:/i.test(url) && /^[\w-]+(\.[\w-]+)+/.test(url)) url = 'https://' + url;
      state.url = url;
      state.title = url ? (prompt('Optional: a title to show under the code (e.g. "Exit ticket")', state.title || '') || '') : '';
      input.value = url;
      ctx.save(); draw();
    });
    title.addEventListener('dblclick', () => {
      const t = prompt('Title under the code:', state.title || '');
      if (t !== null) { state.title = t; ctx.save(); draw(); }
    });
    draw();
  }
});
