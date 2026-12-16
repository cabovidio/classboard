/* Stickers: small decorations for the screen (Christmas ones, plus a gold star).
   Drawn in code, so they work offline and have no copyright issues.
   Drag a sticker anywhere, resize it from the corner, double-click it to pick a different one. */
(function () {
  const star = (cx, cy, R, r) => {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r : R;
      pts.push((cx + rad * Math.cos(a)).toFixed(1) + ',' + (cy + rad * Math.sin(a)).toFixed(1));
    }
    return pts.join(' ');
  };
  const flakeArm = 'M50 50 L50 10 M50 22 L41 14 M50 22 L59 14 M50 35 L43 29 M50 35 L57 29';
  // a holly leaf lying along the x axis (base at 0,0), rotated into place below
  const leaf = '0,0 6,-10 12,-9 16,-17 23,-13 28,-18 34,-12 40,-12 46,0 40,12 34,12 28,18 23,13 16,17 12,9 6,10';

  const STICKERS = {
    tree: { name: 'Christmas tree', svg: `
      <polygon points="50,12 24,44 76,44" fill="#16a34a"/>
      <polygon points="50,28 17,64 83,64" fill="#15803d"/>
      <polygon points="50,46 10,86 90,86" fill="#166534"/>
      <rect x="43" y="86" width="14" height="11" rx="2" fill="#92400e"/>
      <circle cx="40" cy="40" r="4" fill="#ef4444"/><circle cx="60" cy="56" r="4" fill="#facc15"/>
      <circle cx="35" cy="74" r="4.5" fill="#3b82f6"/><circle cx="64" cy="78" r="4.5" fill="#ef4444"/>
      <circle cx="50" cy="66" r="4" fill="#f8fafc"/>
      <polygon points="${star(50, 11, 11, 4.6)}" fill="#facc15"/>` },
    snowman: { name: 'Snowman', svg: `
      <circle cx="50" cy="72" r="24" fill="#fff" stroke="#cbd5e1" stroke-width="2.5"/>
      <circle cx="50" cy="38" r="17" fill="#fff" stroke="#cbd5e1" stroke-width="2.5"/>
      <rect x="31" y="22" width="38" height="5" rx="2" fill="#1f2937"/>
      <rect x="37" y="6" width="26" height="18" rx="2" fill="#1f2937"/>
      <rect x="37" y="18" width="26" height="4" fill="#dc2626"/>
      <circle cx="44" cy="35" r="2.3" fill="#1f2937"/><circle cx="56" cy="35" r="2.3" fill="#1f2937"/>
      <polygon points="50,39 64,42 50,45" fill="#f97316"/>
      <rect x="33" y="51" width="34" height="7" rx="3" fill="#dc2626"/>
      <rect x="55" y="54" width="8" height="17" rx="3" fill="#dc2626"/>
      <circle cx="50" cy="67" r="2.5" fill="#1f2937"/><circle cx="50" cy="78" r="2.5" fill="#1f2937"/>` },
    bauble: { name: 'Bauble', svg: `
      <path d="M50 4 a6 6 0 1 1 -0.1 0" fill="none" stroke="#a16207" stroke-width="2.5"/>
      <rect x="41" y="15" width="18" height="11" rx="2" fill="#eab308"/>
      <circle cx="50" cy="58" r="33" fill="#dc2626"/>
      <path d="M18 54 Q50 66 82 54" fill="none" stroke="#fde68a" stroke-width="4"/>
      <path d="M19 66 Q50 78 81 66" fill="none" stroke="#fde68a" stroke-width="2" stroke-dasharray="1 5" stroke-linecap="round"/>
      <ellipse cx="37" cy="43" rx="8" ry="12" transform="rotate(35 37 43)" fill="#fff" opacity="0.35"/>` },
    star: { name: 'Gold star', svg: `
      <polygon points="${star(50, 53, 46, 19)}" fill="#facc15" stroke="#eab308" stroke-width="3" stroke-linejoin="round"/>
      <polygon points="${star(50, 53, 30, 12.5)}" fill="#fde047"/>` },
    gift: { name: 'Present', svg: `
      <rect x="18" y="42" width="64" height="48" rx="4" fill="#dc2626"/>
      <rect x="13" y="32" width="74" height="14" rx="3" fill="#b91c1c"/>
      <rect x="45" y="32" width="10" height="58" fill="#facc15"/>
      <path d="M50 32 C36 14 22 22 32 30 C38 34 46 33 50 32 C54 33 62 34 68 30 C78 22 64 14 50 32 Z" fill="none" stroke="#facc15" stroke-width="5" stroke-linejoin="round"/>` },
    holly: { name: 'Holly', svg: `
      <polygon points="${leaf}" fill="#15803d" transform="translate(50 58) rotate(205)"/>
      <polygon points="${leaf}" fill="#16a34a" transform="translate(50 58) rotate(-25)"/>
      <path d="M50 58 L10 39 M50 58 L90 39" stroke="#14532d" stroke-width="1.5" opacity="0.6"/>
      <circle cx="42" cy="64" r="8" fill="#dc2626"/><circle cx="58" cy="64" r="8" fill="#dc2626"/><circle cx="50" cy="53" r="8" fill="#ef4444"/>
      <circle cx="40" cy="61" r="2.2" fill="#fff" opacity="0.6"/><circle cx="56" cy="61" r="2.2" fill="#fff" opacity="0.6"/><circle cx="48" cy="50" r="2.2" fill="#fff" opacity="0.6"/>` },
    cane: { name: 'Candy cane', svg: `
      <path d="M62 94 L62 34 A16 16 0 0 0 30 34 L30 40" fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round"/>
      <path d="M62 94 L62 34 A16 16 0 0 0 30 34 L30 40" fill="none" stroke="#dc2626" stroke-width="15" stroke-dasharray="7 8"/>
      <path d="M62 94 L62 34 A16 16 0 0 0 30 34 L30 40" fill="none" stroke="#e5e7eb" stroke-width="15" stroke-linecap="round" opacity="0.15"/>` },
    snowflake: { name: 'Snowflake', svg: `
      <g stroke="#3b82f6" stroke-width="5" stroke-linecap="round" fill="none">
        ${[0, 60, 120, 180, 240, 300].map(a => `<path d="${flakeArm}" transform="rotate(${a} 50 50)"/>`).join('')}
      </g><circle cx="50" cy="50" r="6" fill="#93c5fd"/>` }
  };
  const svgOf = kind => `<svg viewBox="0 0 100 100" class="stk-svg" aria-label="${STICKERS[kind].name}">${STICKERS[kind].svg}</svg>`;
  CB.stickers = STICKERS;

  let openPicker = null;
  function closePicker() { if (openPicker) { openPicker.remove(); openPicker = null; } }
  document.addEventListener('pointerdown', e => { if (openPicker && !e.target.closest('.stk-picker')) closePicker(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closePicker(); });

  CB.registerWidget('sticker', {
    label: 'Stickers', icon: '🎄', toolbar: 'never', size: { w: 0.1, h: 0.17 }, minSize: { w: 60, h: 60 },
    preview(state) { return { bg: 'transparent', text: '' }; },
    mount(body, state, ctx) {
      function draw() { body.innerHTML = STICKERS[state.kind] ? svgOf(state.kind) : '<div class="stk-empty">Double-click<br>to choose</div>'; }
      function pick() {
        closePicker();
        const p = document.createElement('div');
        p.className = 'stk-picker';
        p.innerHTML = `<div class="stk-title">Choose a sticker</div><div class="stk-grid">` +
          Object.keys(STICKERS).map(k => `<button data-k="${k}" title="${STICKERS[k].name}">${svgOf(k)}</button>`).join('') + '</div>';
        document.body.appendChild(p);
        const r = ctx.el.getBoundingClientRect();
        const left = Math.min(Math.max(8, r.left), window.innerWidth - p.offsetWidth - 8);
        const top = r.bottom + 8 + p.offsetHeight < window.innerHeight ? r.bottom + 8 : Math.max(8, r.top - p.offsetHeight - 8);
        Object.assign(p.style, { left: left + 'px', top: top + 'px' });
        p.addEventListener('click', e => {
          const b = e.target.closest('[data-k]'); if (!b) return;
          state.kind = b.dataset.k; ctx.save(); draw(); closePicker();
        });
        openPicker = p;
      }
      ctx.el.addEventListener('dblclick', e => { if (!e.target.closest('button')) pick(); });
      ctx.el.querySelector('.widget-head').title = 'Drag to move. Double-click to choose a different sticker.';
      const isNew = !('kind' in state);
      if (isNew) state.kind = null;
      draw();
      if (isNew) setTimeout(pick, 0);   // a new sticker: choose which one
      return { destroy() { if (openPicker) closePicker(); } };
    }
  });
})();
