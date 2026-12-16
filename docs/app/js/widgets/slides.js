/* Slides / web page: show Google Slides, PowerPoint (OneDrive), a YouTube video,
   any web page that allows it, or a PDF from your computer (kept in the browser). */
CB.registerWidget('slides', {
  label: 'Slides', icon: '📽️', toolbar: false, size: { w: 0.56, h: 0.62 },
  preview(state) { return { text: state.title || '' }; },
  mount(body, state, ctx) {
    body.innerHTML = `
      <div class="sl-wrap">
        <iframe allow="autoplay; fullscreen" allowfullscreen referrerpolicy="no-referrer-when-downgrade"></iframe>
        <div class="vis-msg sl-start">
          <span>Show a presentation here</span>
          <div class="sl-choices">
            <button data-a="link" class="primary">🔗 Paste a link</button>
            <button data-a="pdf">📄 Choose a PDF</button>
          </div>
          <small>Google Slides, PowerPoint on OneDrive, YouTube, or a PDF (export your slides as PDF)</small>
        </div>
      </div>
      <button class="sl-more" title="Slides menu: unstick, change or clear">⋯</button>
      <div class="sl-menu" hidden>
        <button data-a="full">⛶ Full screen</button>
        <button data-a="unstick">⟲ Unstick (slides stuck after a video)</button>
        <button data-a="link">🔗 Paste a different link</button>
        <button data-a="pdf">📄 Choose a different PDF</button>
        <button data-a="viewer" hidden>🔁 Other Google viewer (if the slides don't load)</button>
        <button data-a="clear">✕ Clear the slides</button>
      </div>
      <input type="file" accept="application/pdf,.pdf" hidden>`;
    const frame = body.querySelector('iframe');
    const start = body.querySelector('.sl-start');
    const controls = body.querySelector('.sl-more');
    const menu = body.querySelector('.sl-menu');
    const fileInput = body.querySelector('input[type=file]');
    let objectUrl = null, alive = true, focusOnLoad = false;
    frame.addEventListener('load', () => { if (focusOnLoad) { focusOnLoad = false; setTimeout(() => frame.focus(), 300); } });
    const focusTimer = setInterval(() => {
      ctx.el.classList.toggle('sl-focused', document.activeElement === frame && !frame.hidden);
    }, 400);

    // close the ⋯ menu when you click anywhere else
    /* Unstick: after you click a YouTube video inside Google Slides, the keyboard focus is inside
       YouTube's player, so the remote's keys go to YouTube and the slides won't move.
       This takes the focus away from the slides completely (hiding the frame for a moment drops it),
       then gives it back to the slides themselves. */
    let unsticking = false;
    function unstick() {
      if (frame.hidden || !frame.getAttribute('src') || unsticking) return;
      unsticking = true;
      frame.blur();
      frame.style.display = 'none';
      void frame.offsetWidth;                 // make the browser notice the frame is gone
      setTimeout(() => {
        frame.style.display = '';
        setTimeout(() => {
          frame.focus(); unsticking = false;
          ctx.toast('⟲ Slides unstuck. Use the remote again.');
        }, 120);
      }, 80);
    }
    frame.cbUnstick = unstick;

    const closeMenu = e => { if (!menu.hidden && !e.target.closest('.sl-menu, .sl-more')) { menu.hidden = true; controls.classList.remove('open'); } };
    document.addEventListener('pointerdown', closeMenu);

    function embedUrl(input) {
      let u = input.trim();
      const src = u.match(/<iframe[^>]+src=["']([^"']+)["']/i);   // pasted embed code
      if (src) u = src[1].replace(/&amp;/g, '&');
      if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
      let m;
      if ((m = u.match(/docs\.google\.com\/presentation\/d\/e\/([\w-]+)/))) return `https://docs.google.com/presentation/d/e/${m[1]}/embed?start=false&loop=false`;
      // a normal share link (no publishing needed if it's shared "Anyone with the link", e.g. via its folder)
      if ((m = u.match(/docs\.google\.com\/presentation\/d\/([\w-]+)/))) return `https://docs.google.com/presentation/d/${m[1]}/preview`;
      if ((m = u.match(/docs\.google\.com\/(document|spreadsheets|forms)\/d\/(e\/)?([\w-]+)/))) {
        return m[1] === 'forms' ? u.replace(/\/(edit|viewform)(\?.*)?$/, '/viewform?embedded=true') : `https://docs.google.com/${m[1]}/d/${m[2] || ''}${m[3]}/preview`;
      }
      if ((m = u.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{6,})/))) return `https://www.youtube-nocookie.com/embed/${m[1]}`;
      return u;
    }

    async function show() {
      if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
      const has = state.url || state.pdfKey;
      start.hidden = !!has; controls.hidden = !has; frame.hidden = !has;
      menu.hidden = true; controls.classList.remove('open');
      body.querySelector('[data-a="viewer"]').hidden = !gid(state.url);
      if (!has) { frame.removeAttribute('src'); return; }
      if (state.pdfKey) {
        let blob = null;
        try { blob = await CB.files.get(state.pdfKey); } catch (e) { console.error(e); }
        if (!alive) return;
        if (!blob) { ctx.toast('That PDF is no longer stored. Please choose it again.'); state.pdfKey = null; ctx.save(); return show(); }
        objectUrl = URL.createObjectURL(blob);
        frame.src = objectUrl + '#view=Fit';
      } else {
        frame.src = viewUrl(state.url);
      }
    }

    /* Google Slides that are shared but not published: shown in Google's presentation view (/embed),
       with click-to-advance and animations, like a published deck. If that view doesn't load for a
       deck, ⋯ → Other Google viewer switches to Drive's simple viewer (/preview). */
    const gid = u => (u || '').match(/docs\.google\.com\/presentation\/d\/(?!e\/)([\w-]+)\/preview/);
    function viewUrl(u) {
      const m = gid(u);
      if (!m) return u;
      return state.gview === 'preview' ? u : `https://docs.google.com/presentation/d/${m[1]}/embed?start=false&loop=false&delayms=60000`;
    }

    async function clearPdf() {
      if (state.pdfKey) { try { await CB.files.del(state.pdfKey); } catch (e) {} state.pdfKey = null; }
    }

    body.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b === controls) {
        menu.hidden = !menu.hidden; controls.classList.toggle('open', !menu.hidden);
        // label after the click has had its effect (the first click of the day may switch full screen on)
        setTimeout(() => { menu.querySelector('[data-a=full]').textContent = document.fullscreenElement ? '⛶ Leave full screen' : '⛶ Full screen'; }, 150);
        return;
      }
      menu.hidden = true; controls.classList.remove('open');
      if (b.dataset.a === 'unstick') { unstick(); return; }
      // F can't reach ClassBoard while the keyboard is inside the slides, so offer it here
      if (b.dataset.a === 'full') { CB.app.toggleFullscreen(); return; }
      if (b.dataset.a === 'viewer') {
        state.gview = state.gview === 'preview' ? 'embed' : 'preview'; ctx.save(); show();
        ctx.toast(state.gview === 'preview' ? 'Showing the slides in Drive\'s simple viewer.' : 'Showing the slides in presentation view.');
        return;
      }
      if (b.dataset.a === 'link') {
        const v = prompt('Paste a link (or embed code):\n\n• Google Slides: the normal Share link. The deck (or its folder) must be shared "Anyone with the link" (Viewer). No need to publish.\n• PowerPoint: in OneDrive, File → Share → Embed\n• YouTube or a web page', state.url || '');
        if (!v || !v.trim()) return;
        await clearPdf();
        state.url = embedUrl(v);
        focusOnLoad = true;
        state.title = /presentation/.test(state.url) ? 'Google Slides' : /youtube/.test(state.url) ? 'YouTube' : (state.url.match(/^https?:\/\/([^/]+)/) || [])[1] || 'Web page';
        ctx.save(); show();
      } else if (b.dataset.a === 'pdf') {
        fileInput.click();
      } else if (b.dataset.a === 'clear') {
        await clearPdf();
        state.url = null; state.title = '';
        ctx.save(); show();
      }
    });

    fileInput.addEventListener('change', async () => {
      const f = fileInput.files[0]; fileInput.value = '';
      if (!f) return;
      await clearPdf();
      const key = 'pdf-' + CB.store.uid();
      try { await CB.files.put(key, f); }
      catch (e) { ctx.toast('Could not store that PDF (the browser may be out of space).'); return; }
      state.pdfKey = key; state.url = null; state.title = f.name.replace(/\.pdf$/i, '');
      focusOnLoad = true;
      ctx.save(); show();
    });

    show();
    return { destroy() { alive = false; clearInterval(focusTimer); document.removeEventListener('pointerdown', closeMenu); if (objectUrl) URL.revokeObjectURL(objectUrl); } };
  }
});

/* Tidy up stored PDFs and sound files that no widget uses any more (e.g. after a widget was removed). */
setTimeout(async () => {
  try {
    // any stored-file key mentioned anywhere in the saved data is still in use (incl. inside Main screen tabs)
    const used = new Set(JSON.stringify(CB.store.data).match(/(pdf|audio)-[a-z0-9]+/g) || []);
    const keys = await CB.files.keys();
    keys.forEach(k => { if (!used.has(k)) CB.files.del(k); });
  } catch (e) { /* storage not available */ }
}, 5000);

/* Presenter remotes (USB clickers) press Page Down / Page Up or the arrow keys.
   Those only reach the slides when the slide has focus. If ClassBoard itself
   has focus, the first press hands focus to the slides; the next press moves the slide.
   Remotes' "start show" button presses F5, which would reload the page, so that is blocked
   while a Slides widget is on screen (use Ctrl+R to reload instead). */
document.addEventListener('keydown', e => {
  const t = e.target;
  if (t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) return;
  const frames = [...document.querySelectorAll('.widget-slides iframe')].filter(f => !f.hidden && f.getAttribute('src') && f.offsetParent !== null);
  if (!frames.length) return;
  if ((e.key === 'u' || e.key === 'U') && !e.ctrlKey && !e.altKey && !e.metaKey) {
    const f = frames.find(x => x.closest('.widget').classList.contains('solo')) ||
      frames.find(x => x.closest('.widget').classList.contains('maximised')) || frames[0];
    if (f.cbUnstick) { e.preventDefault(); f.cbUnstick(); }
    return;
  }
  if (e.key === 'F5') {
    e.preventDefault();
    CB.toast('F5 is used by presenter remotes. To reload ClassBoard, press Ctrl+R.');
    return;
  }
  if (['PageDown', 'PageUp', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', ' '].includes(e.key) && !e.ctrlKey && !e.altKey && !e.metaKey) {
    // prefer a slides widget that fills the screen, otherwise the top-most one
    const f = frames.find(x => x.closest('.widget').classList.contains('solo')) ||
      frames.find(x => x.closest('.widget').classList.contains('maximised')) ||
      frames.sort((a, b) => (+b.closest('.widget').style.zIndex || 0) - (+a.closest('.widget').style.zIndex || 0))[0];
    e.preventDefault();
    f.focus();
    CB.toast('Remote connected to the slides. Press again to change slide.');
  }
});
