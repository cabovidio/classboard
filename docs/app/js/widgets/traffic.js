/* Traffic light: click a light to switch it on. Double-click a label to change its wording. */
CB.registerWidget('traffic', {
  label: 'Traffic light', icon: '🚦', size: { w: 0.16, h: 0.5 },
  preview(state) { return { text: { red: '🔴', amber: '🟠', green: '🟢' }[state.on] || '' }; },
  mount(body, state, ctx) {
    const LIGHTS = ['red', 'amber', 'green'];
    const DEFAULT = { red: 'Stop & listen', amber: 'Quiet voices', green: 'Talk & work' };
    state.labels = Object.assign({}, DEFAULT, state.labels || {});
    if (!state.on) state.on = 'green';

    body.innerHTML = `
      <div class="tl-housing">
        ${LIGHTS.map(l => `<button class="tl-light tl-${l}" data-l="${l}" title="Switch to ${l}"></button>`).join('')}
      </div>
      <div class="tl-label" title="Double-click to change the words"></div>`;
    const label = body.querySelector('.tl-label');

    function draw() {
      LIGHTS.forEach(l => body.querySelector('.tl-' + l).classList.toggle('lit', state.on === l));
      label.textContent = state.labels[state.on] || '';
      label.className = 'tl-label tl-text-' + state.on;
    }
    body.addEventListener('click', e => {
      const b = e.target.closest('.tl-light'); if (!b) return;
      state.on = b.dataset.l; ctx.save(); draw();
    });
    label.addEventListener('dblclick', () => {
      const t = prompt(`Words for ${state.on}:`, state.labels[state.on]);
      if (t !== null) { state.labels[state.on] = t; ctx.save(); draw(); }
    });
    draw();
  }
});
