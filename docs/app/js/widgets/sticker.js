/* Stickers: small decorations for the screen, in seasonal sets (Christmas, winter, spring, summer, autumn).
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
      </g><circle cx="50" cy="50" r="6" fill="#93c5fd"/>` },

    // ---- Winter ----
    mitten: { set: 'winter', name: 'Mitten', svg: `
      <path d="M30 88 L30 40 Q30 18 50 18 Q68 18 68 40 L68 52 Q78 44 84 52 Q88 60 76 70 L70 76 L70 88 Z" fill="#3b82f6"/>
      <rect x="27" y="80" width="46" height="14" rx="4" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
      <path d="M36 40 L60 40 M36 52 L60 52 M36 64 L60 64" stroke="#93c5fd" stroke-width="4" stroke-linecap="round"/>` },
    hat: { set: 'winter', name: 'Woolly hat', svg: `
      <path d="M18 74 Q18 30 50 30 Q82 30 82 74 Z" fill="#dc2626"/>
      <path d="M30 50 L70 50 M24 62 L76 62" stroke="#fca5a5" stroke-width="4" stroke-linecap="round"/>
      <rect x="12" y="70" width="76" height="16" rx="6" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
      <circle cx="50" cy="24" r="11" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>` },
    penguin: { set: 'winter', name: 'Penguin', svg: `
      <ellipse cx="50" cy="58" rx="28" ry="36" fill="#1f2937"/>
      <ellipse cx="50" cy="64" rx="18" ry="27" fill="#f8fafc"/>
      <circle cx="42" cy="38" r="4" fill="#fff"/><circle cx="58" cy="38" r="4" fill="#fff"/>
      <circle cx="42" cy="38" r="2" fill="#111827"/><circle cx="58" cy="38" r="2" fill="#111827"/>
      <polygon points="44,46 56,46 50,55" fill="#f59e0b"/>
      <ellipse cx="38" cy="93" rx="9" ry="4" fill="#f59e0b"/><ellipse cx="62" cy="93" rx="9" ry="4" fill="#f59e0b"/>` },
    // ---- Spring ----
    flower: { set: 'spring', name: 'Flower', svg: `
      <path d="M50 58 L50 96" stroke="#16a34a" stroke-width="5"/>
      <ellipse cx="38" cy="80" rx="12" ry="5" fill="#22c55e" transform="rotate(-30 38 80)"/>
      ${[0, 60, 120, 180, 240, 300].map(a => `<ellipse cx="50" cy="22" rx="11" ry="17" fill="#f472b6" transform="rotate(${a} 50 40)"/>`).join('')}
      <circle cx="50" cy="40" r="10" fill="#facc15"/>` },
    tulip: { set: 'spring', name: 'Tulip', svg: `
      <path d="M50 56 L50 96" stroke="#16a34a" stroke-width="5"/>
      <path d="M50 96 Q30 80 28 62 Q44 70 50 86" fill="#22c55e"/>
      <path d="M30 22 L40 34 L50 18 L60 34 L70 22 L70 44 Q70 60 50 60 Q30 60 30 44 Z" fill="#ef4444"/>` },
    butterfly: { set: 'spring', name: 'Butterfly', svg: `
      <ellipse cx="32" cy="38" rx="20" ry="22" fill="#a78bfa"/><ellipse cx="68" cy="38" rx="20" ry="22" fill="#a78bfa"/>
      <ellipse cx="34" cy="68" rx="14" ry="15" fill="#f9a8d4"/><ellipse cx="66" cy="68" rx="14" ry="15" fill="#f9a8d4"/>
      <circle cx="30" cy="36" r="6" fill="#fff" opacity="0.7"/><circle cx="70" cy="36" r="6" fill="#fff" opacity="0.7"/>
      <rect x="46" y="28" width="8" height="52" rx="4" fill="#374151"/>
      <path d="M48 28 Q42 14 36 12 M52 28 Q58 14 64 12" stroke="#374151" stroke-width="2.5" fill="none"/>` },
    chick: { set: 'spring', name: 'Chick', svg: `
      <ellipse cx="50" cy="66" rx="28" ry="24" fill="#facc15"/>
      <circle cx="50" cy="36" r="18" fill="#fde047"/>
      <circle cx="44" cy="33" r="2.5" fill="#1f2937"/><circle cx="56" cy="33" r="2.5" fill="#1f2937"/>
      <polygon points="45,40 55,40 50,47" fill="#f97316"/>
      <path d="M30 62 Q22 56 26 70" fill="#eab308"/><path d="M70 62 Q78 56 74 70" fill="#eab308"/>
      <path d="M42 90 L40 97 M58 90 L60 97" stroke="#f97316" stroke-width="3"/>` },
    // ---- Summer ----
    sun: { set: 'summer', name: 'Sun', svg: `
      ${Array.from({ length: 12 }, (_, i) => `<rect x="47" y="2" width="6" height="16" rx="3" fill="#f59e0b" transform="rotate(${i * 30} 50 50)"/>`).join('')}
      <circle cx="50" cy="50" r="26" fill="#facc15"/>
      <circle cx="41" cy="46" r="3" fill="#92400e"/><circle cx="59" cy="46" r="3" fill="#92400e"/>
      <path d="M40 57 Q50 66 60 57" stroke="#92400e" stroke-width="3" fill="none" stroke-linecap="round"/>` },
    icecream: { set: 'summer', name: 'Ice cream', svg: `
      <polygon points="32,48 68,48 50,96" fill="#f59e0b"/>
      <path d="M38 56 L62 72 M62 56 L41 80" stroke="#d97706" stroke-width="2.5"/>
      <circle cx="40" cy="42" r="14" fill="#f9a8d4"/><circle cx="60" cy="42" r="14" fill="#fef3c7"/>
      <circle cx="50" cy="26" r="14" fill="#a7f3d0"/>
      <circle cx="50" cy="12" r="5" fill="#ef4444"/>` },
    beachball: { set: 'summer', name: 'Beach ball', svg: `
      <circle cx="50" cy="52" r="38" fill="#fff" stroke="#e5e7eb" stroke-width="2"/>
      <path d="M50 14 Q24 52 50 90 Q36 52 50 14" fill="#ef4444"/>
      <path d="M50 14 Q76 52 50 90 Q64 52 50 14" fill="#3b82f6"/>
      <path d="M12 52 Q50 30 88 52 Q50 42 12 52" fill="#facc15"/>
      <circle cx="50" cy="52" r="6" fill="#fff"/>` },
    sunglasses: { set: 'summer', name: 'Sunglasses', svg: `
      <path d="M10 40 L90 40" stroke="#111827" stroke-width="5"/>
      <path d="M14 40 L44 40 L42 58 Q40 68 28 68 Q16 68 15 58 Z" fill="#111827"/>
      <path d="M56 40 L86 40 L85 58 Q84 68 72 68 Q60 68 58 58 Z" fill="#111827"/>
      <path d="M20 46 L30 46 M62 46 L72 46" stroke="#60a5fa" stroke-width="3" stroke-linecap="round"/>` },
    // ---- Autumn ----
    leaf: { set: 'autumn', name: 'Autumn leaf', svg: `
      <path d="M50 92 L50 60" stroke="#92400e" stroke-width="4"/>
      <path d="M50 8 L58 28 L76 20 L70 40 L90 44 L72 56 L80 70 L60 66 L50 80 L40 66 L20 70 L28 56 L10 44 L30 40 L24 20 L42 28 Z" fill="#ea580c"/>
      <path d="M50 20 L50 76 M50 44 L70 34 M50 44 L30 34 M50 60 L68 56 M50 60 L32 56" stroke="#9a3412" stroke-width="2" fill="none"/>` },
    acorn: { set: 'autumn', name: 'Acorn', svg: `
      <ellipse cx="50" cy="62" rx="22" ry="28" fill="#b45309"/>
      <path d="M24 46 Q50 22 76 46 Q50 54 24 46" fill="#78350f"/>
      <path d="M50 30 Q52 18 60 14" stroke="#78350f" stroke-width="4" fill="none" stroke-linecap="round"/>
      <ellipse cx="42" cy="62" rx="5" ry="12" fill="#d97706" opacity="0.6"/>` },
    pumpkin: { set: 'autumn', name: 'Pumpkin', svg: `
      <ellipse cx="32" cy="60" rx="18" ry="28" fill="#ea580c"/><ellipse cx="68" cy="60" rx="18" ry="28" fill="#ea580c"/>
      <ellipse cx="50" cy="60" rx="20" ry="30" fill="#f97316"/>
      <rect x="46" y="22" width="8" height="12" rx="3" fill="#166534"/>
      <path d="M54 26 Q64 18 70 24" stroke="#16a34a" stroke-width="3" fill="none"/>` },
    mushroom: { set: 'autumn', name: 'Mushroom', svg: `
      <rect x="40" y="50" width="20" height="40" rx="8" fill="#fef3c7"/>
      <path d="M12 54 Q14 18 50 16 Q86 18 88 54 Z" fill="#dc2626"/>
      <circle cx="34" cy="36" r="6" fill="#fff"/><circle cx="58" cy="28" r="5" fill="#fff"/><circle cx="70" cy="44" r="5" fill="#fff"/><circle cx="48" cy="46" r="4" fill="#fff"/>` },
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
        // grouped by season, the current theme's stickers first
        const SETS = [['christmas', '🎄 Christmas'], ['winter', '❄️ Winter'], ['spring', '🌷 Spring'], ['summer', '☀️ Summer'], ['autumn', '🍂 Autumn']];
        const cur = CB.theme && CB.theme.current && CB.theme.current();
        SETS.sort((a, b) => (b[0] === cur) - (a[0] === cur));
        p.innerHTML = `<div class="stk-title">Choose a sticker</div>` + SETS.map(([id, label]) => {
          const ks = Object.keys(STICKERS).filter(k => (STICKERS[k].set || 'christmas') === id);
          return `<div class="stk-set">${label}</div><div class="stk-grid">` +
            ks.map(k => `<button data-k="${k}" title="${STICKERS[k].name}">${svgOf(k)}</button>`).join('') + '</div>';
        }).join('');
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
