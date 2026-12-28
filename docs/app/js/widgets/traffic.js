/* Traffic light: click a light to switch it on. ⚙ Words (on hover) chooses a set of wordings
   (voice levels, attention, practical, exam) or your own; double-click the words to change one. */
CB.registerWidget('traffic', {
  label: 'Traffic light', icon: '🚦', group: 'quiet', size: { w: 0.16, h: 0.5 },
  preview(state) { return { text: { red: '🔴', amber: '🟠', green: '🟢' }[state.on] || '' }; },
  mount(body, state, ctx) {
    const LIGHTS = ['red', 'amber', 'green'];
    const PRESETS = {
      voices: { name: '🗣️ Voice levels', red: 'Silent', amber: 'Partner voices', green: 'Group voices' },
      attention: { name: '👀 Attention', red: 'Stop, look and listen', amber: 'Quiet working', green: 'Talk and work' },
      practical: { name: '🧪 Practical', red: 'Stop: hands off, eyes on me', amber: 'Work carefully at your station', green: 'Carry on with the practical' },
      exam: { name: '📝 Exam', red: 'Exam conditions: silence', amber: 'Reading time: pens down', green: 'You may start writing' }
    };
    const DEFAULT = { red: 'Stop & listen', amber: 'Quiet voices', green: 'Talk & work' };
    state.labels = Object.assign({}, DEFAULT, state.labels || {});
    if (!state.on) state.on = 'green';

    body.innerHTML = `
      <div class="tl-housing">
        ${LIGHTS.map(l => `<button class="tl-light tl-${l}" data-l="${l}" title="Switch to ${l}"></button>`).join('')}
      </div>
      <div class="tl-label" title="Double-click to change the words"></div>
      <button class="tl-set" title="Choose the words for the lights">⚙ Words</button>
      <div class="tl-panel" hidden>
        <div class="tl-ptitle">Words for the lights</div>
        ${Object.entries(PRESETS).map(([k, p]) => `<button class="tl-preset" data-p="${k}"><b>${p.name}</b><span>🔴 ${p.red} · 🟠 ${p.amber} · 🟢 ${p.green}</span></button>`).join('')}
        <div class="tl-own">✎ Your own:
          ${LIGHTS.map(l => `<label>${{ red: '🔴', amber: '🟠', green: '🟢' }[l]} <input data-l="${l}"></label>`).join('')}
        </div>
        <button class="tl-close">Done</button>
      </div>`;
    const label = body.querySelector('.tl-label');
    const panel = body.querySelector('.tl-panel');
    function fillOwn() { panel.querySelectorAll('.tl-own input').forEach(i => { i.value = state.labels[i.dataset.l] || ''; }); }
    // the panel floats next to the light (the widget itself is narrow)
    document.body.appendChild(panel);
    function place() {
      const r = ctx.el.getBoundingClientRect(), w = 330;
      const left = r.right + 8 + w < innerWidth ? r.right + 8 : Math.max(8, r.left - w - 8);
      Object.assign(panel.style, { left: left + 'px', top: Math.max(8, Math.min(r.top, innerHeight - panel.offsetHeight - 8)) + 'px', width: w + 'px' });
    }
    body.querySelector('.tl-set').addEventListener('click', e => { e.stopPropagation(); fillOwn(); panel.hidden = !panel.hidden; if (!panel.hidden) place(); });
    document.addEventListener('pointerdown', e => { if (!panel.hidden && !panel.contains(e.target) && !e.target.closest('.tl-set')) panel.hidden = true; });
    panel.querySelector('.tl-close').addEventListener('click', () => { panel.hidden = true; });
    panel.addEventListener('click', e => {
      const b = e.target.closest('.tl-preset'); if (!b) return;
      const p = PRESETS[b.dataset.p];
      state.labels = { red: p.red, amber: p.amber, green: p.green }; ctx.save(); fillOwn(); draw();
    });
    panel.addEventListener('input', e => {
      const i = e.target.closest('.tl-own input'); if (!i) return;
      state.labels[i.dataset.l] = i.value; ctx.save(); draw();
    });

    function draw() {
      LIGHTS.forEach(l => body.querySelector('.tl-' + l).classList.toggle('lit', state.on === l));
      label.textContent = state.labels[state.on] || '';
      label.className = 'tl-label tl-text-' + state.on;
    }
    body.addEventListener('click', e => {
      const b = e.target.closest('.tl-light'); if (!b || !panel.hidden) return;
      state.on = b.dataset.l; ctx.save(); draw();
    });
    label.addEventListener('dblclick', () => {
      const t = prompt(`Words for ${state.on}:`, state.labels[state.on]);
      if (t !== null) { state.labels[state.on] = t; ctx.save(); draw(); }
    });
    draw();
    return { destroy() { panel.remove(); } };
  }
});
