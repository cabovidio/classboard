/* Main screen: the visualiser, the iPad / screen share, slides and a whiteboard in ONE widget,
   with tabs to switch between them. Every tab stays live in the background
   (camera on, window still shared, slides on the same page), so switching is instant.
   - Click a tab, or press 1, 2, 3… (works in full screen too).
   - "+" adds a tab (e.g. a second slide deck); ✕ on a tab removes it.
   Each class remembers its tabs and which one opens first. */
(function () {
  const KINDS = {
    visualiser: { icon: '📷', label: 'Visualiser' },
    screen: { icon: '📺', label: 'iPad / screen' },
    slides: { icon: '📽️', label: 'Slides' },
    board: { icon: '✏️', label: 'Whiteboard' }
  };

  CB.registerWidget('main', {
    label: 'Main screen', icon: '🖥️', size: { w: 0.62, h: 0.7 },
    preview(state) {
      const t = (state.tabs || [])[state.active || 0];
      return { text: t ? KINDS[t.kind].icon + ' ' + KINDS[t.kind].label : '' };
    },
    mount(body, state, ctx) {
      if (!Array.isArray(state.tabs) || !state.tabs.length) {
        state.tabs = ['visualiser', 'screen', 'slides', 'board'].map(kind => ({ id: CB.store.uid(), kind, st: {} }));
        state.active = 0;
        state.boardAdded = true;
      }
      // the Whiteboard tab arrived later: add it once to Main screens made before (it can be removed with ✕)
      if (!state.boardAdded) {
        if (!state.tabs.some(t => t.kind === 'board')) state.tabs.push({ id: CB.store.uid(), kind: 'board', st: {} });
        state.boardAdded = true; ctx.save();
      }
      if (!(state.active >= 0 && state.active < state.tabs.length)) state.active = 0;
      // A lesson starts with the DINT on the slides, so the Main screen always opens on its Slides tab
      // (the first one, if there are several). You can still switch tabs during the lesson.
      const slidesTab = state.tabs.findIndex(t => t.kind === 'slides');
      if (slidesTab >= 0) state.active = slidesTab;

      body.innerHTML = `
        <div class="main-tabs"></div>
        <div class="main-panes"></div>
        <div class="main-add-menu" hidden>
          ${Object.entries(KINDS).map(([k, v]) => `<button data-add="${k}">${v.icon} ${v.label}</button>`).join('')}
        </div>`;
      const tabsEl = body.querySelector('.main-tabs');
      const panesEl = body.querySelector('.main-panes');
      const addMenu = body.querySelector('.main-add-menu');
      const live = new Map();   // tab id -> { pane, api }

      /* The camera never starts by itself when the Main screen opens (the light and the
         permission box were distracting). It starts the first time you pick the Visualiser
         tab (click or number key), or press the Start button, and then stays on so switching is instant. */
      function mountTab(tab, waitForCamera) {
        const def = CB.widgets[tab.kind];
        const pane = document.createElement('div');
        pane.className = 'main-pane widget-' + tab.kind;   // reuse that widget's look
        pane.innerHTML = '<div class="widget-body"></div>';
        panesEl.appendChild(pane);
        if (waitForCamera && tab.kind === 'visualiser') {
          pane.firstChild.innerHTML = `<div class="main-cam-wait"><button>📷 Start the visualiser</button>
            <div>or press ${state.tabs.indexOf(tab) + 1}</div></div>`;
          pane.firstChild.querySelector('button').addEventListener('click', () => startCamera(tab));
          live.set(tab.id, { pane, api: {}, waiting: true });
          return;
        }
        let api = {};
        try { api = def.mount(pane.firstChild, tab.st, ctx) || {}; }
        catch (e) { console.error(e); pane.firstChild.textContent = 'This tab failed to load.'; }
        live.set(tab.id, { pane, api });
      }
      function startCamera(tab) {
        const m = live.get(tab.id);
        if (!m || !m.waiting) return;
        const hidden = m.pane.hidden;
        m.pane.remove(); live.delete(tab.id);
        mountTab(tab, false);
        const n = live.get(tab.id);
        panesEl.insertBefore(n.pane, panesEl.children[state.tabs.indexOf(tab)] || null);
        n.pane.hidden = hidden;
      }
      function unmountTab(tab) {
        const m = live.get(tab.id); if (!m) return;
        try { m.api.destroy && m.api.destroy(); } catch (e) { console.error(e); }
        m.pane.remove(); live.delete(tab.id);
      }

      function tabName(tab) {
        const k = KINDS[tab.kind];
        const extra = tab.kind === 'slides' && tab.st.title ? ': ' + tab.st.title : '';
        return k.label + extra;
      }
      function render() {
        tabsEl.innerHTML = state.tabs.map((t, i) => `
          <button class="main-tab${i === state.active ? ' on' : ''}" data-i="${i}" title="${tabName(t).replace(/"/g, '&quot;')} (press ${i + 1})">
            <span class="mt-key">${i + 1}</span>${KINDS[t.kind].icon} <span class="mt-label">${tabName(t).replace(/</g, '&lt;')}</span>
            ${state.tabs.length > 1 ? `<span class="mt-close" data-close="${i}" title="Remove this tab">✕</span>` : ''}
          </button>`).join('') +
          `<button class="main-tab main-plus" title="Add a tab">＋</button>`;
        state.tabs.forEach((t, i) => { const m = live.get(t.id); if (m) m.pane.hidden = i !== state.active; });
      }
      function show(i, announce) {
        if (i < 0 || i >= state.tabs.length) return;
        state.active = i; ctx.save();
        startCamera(state.tabs[i]);          // choosing the Visualiser tab starts the camera
        render();
        if (announce) ctx.toast(KINDS[state.tabs[i].kind].icon + ' ' + tabName(state.tabs[i]));
      }

      tabsEl.addEventListener('click', e => {
        const close = e.target.closest('[data-close]');
        if (close) {
          const i = +close.dataset.close, tab = state.tabs[i];
          if (!confirm(`Remove the "${tabName(tab)}" tab?`)) return;
          unmountTab(tab);
          state.tabs.splice(i, 1);
          if (state.active >= state.tabs.length) state.active = state.tabs.length - 1;
          else if (state.active > i) state.active--;
          ctx.save(); render(); return;
        }
        if (e.target.closest('.main-plus')) { addMenu.hidden = !addMenu.hidden; return; }
        const b = e.target.closest('.main-tab');
        if (b) show(+b.dataset.i);
      });
      addMenu.addEventListener('click', e => {
        const b = e.target.closest('[data-add]'); if (!b) return;
        addMenu.hidden = true;
        const tab = { id: CB.store.uid(), kind: b.dataset.add, st: {} };
        state.tabs.push(tab); mountTab(tab);
        show(state.tabs.length - 1);
      });

      // keep tab names up to date (e.g. a slide deck's title after choosing a PDF)
      const nameTimer = setInterval(() => {
        const names = [...tabsEl.querySelectorAll('.mt-label')].map(x => x.textContent).join('|');
        if (names !== state.tabs.map(tabName).join('|')) render();
      }, 1000);

      state.tabs.forEach(t => mountTab(t, true));
      render();

      body.mainSwitch = i => show(i, true);   // used by the number keys
      return {
        destroy() {
          clearInterval(nameTimer);
          state.tabs.forEach(unmountTab);
        }
      };
    }
  });

  /* Number keys 1–9 switch the tab of the Main screen that's showing
     (the one filling the screen, otherwise the top-most). */
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.altKey || e.metaKey || !/^[1-9]$/.test(e.key)) return;
    const t = e.target;
    if (t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) return;
    const widgets = [...document.querySelectorAll('.widget-main:not(.minimised)')];
    if (!widgets.length) return;
    const pick = widgets.find(w => w.classList.contains('solo')) || widgets.find(w => w.classList.contains('maximised')) ||
      widgets.sort((a, b) => (+b.style.zIndex || 0) - (+a.style.zIndex || 0))[0];
    const body = pick.querySelector(':scope > .widget-body');
    if (body && body.mainSwitch) { e.preventDefault(); body.mainSwitch(+e.key - 1); }
  });
})();
