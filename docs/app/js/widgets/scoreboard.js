/* Scoreboard: a list of teams, each with − / + and a big score.
   For games, quizzes, team plenaries, table points or a form competition.
   - Click a team name to rename it. ＋ Add team / ✕ to remove (point at the board to see them).
   - Reset scores asks first, so a half-term competition isn't wiped by accident.
   Scores are kept per class, like everything else. */
(function () {
  const COLOURS = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#14b8a6', '#ec4899', '#64748b'];
  const uid = () => Math.random().toString(36).slice(2, 9);
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  CB.registerWidget('scoreboard', { group: 'games',
    label: 'Scoreboard', icon: '🏆', size: { w: 0.26, h: 0.34 },
    preview(state) { return { text: (state.teams || []).map(t => `${t.name} ${t.score}`).join(' · ') }; },
    mount(body, state, ctx) {
      if (!Array.isArray(state.teams) || !state.teams.length) {
        state.teams = [{ id: uid(), name: 'Team 1', score: 0 }, { id: uid(), name: 'Team 2', score: 0 }];
      }
      body.innerHTML = `<div class="sb-list"></div>
        <div class="sb-tools">
          <button class="sb-add">＋ Add team</button>
          <button class="sb-reset">↺ Reset scores</button>
        </div>`;
      const list = body.querySelector('.sb-list');

      function draw() {
        const top = Math.max(...state.teams.map(t => t.score));
        const lead = state.teams.filter(t => t.score === top).length === 1 && top > 0;
        list.style.setProperty('--rows', state.teams.length);
        list.innerHTML = state.teams.map((t, i) => `
          <div class="sb-team${lead && t.score === top ? ' sb-lead' : ''}" data-id="${t.id}" style="--c:${COLOURS[i % COLOURS.length]}">
            <button class="sb-name" title="Click to rename">${esc(t.name)}</button>
            <button class="sb-minus" title="Take a point away">−</button>
            <span class="sb-score">${t.score}</span>
            <button class="sb-plus" title="Add a point">+</button>
            <button class="sb-del" title="Remove this team">✕</button>
          </div>`).join('');
      }

      body.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.classList.contains('sb-add')) {
          state.teams.push({ id: uid(), name: 'Team ' + (state.teams.length + 1), score: 0 });
          ctx.save(); draw(); return;
        }
        if (b.classList.contains('sb-reset')) {
          if (state.teams.some(t => t.score) && !confirm('Set every team back to 0?')) return;
          state.teams.forEach(t => { t.score = 0; });
          ctx.save(); draw(); return;
        }
        const row = b.closest('.sb-team'); if (!row) return;
        const t = state.teams.find(x => x.id === row.dataset.id); if (!t) return;
        if (b.classList.contains('sb-plus')) t.score++;
        else if (b.classList.contains('sb-minus')) t.score--;
        else if (b.classList.contains('sb-name')) {
          const v = prompt('Team name:', t.name);
          if (v === null || !v.trim()) return;
          t.name = v.trim().slice(0, 40);
        } else if (b.classList.contains('sb-del')) {
          if (state.teams.length <= 1) { ctx.toast('A scoreboard needs at least one team.'); return; }
          if (t.score && !confirm(`Remove ${t.name} (${t.score} points)?`)) return;
          state.teams = state.teams.filter(x => x !== t);
        }
        ctx.save(); draw();
        if (b.classList.contains('sb-plus') || b.classList.contains('sb-minus')) {
          const s = list.querySelector(`[data-id="${t.id}"] .sb-score`);
          if (s) { s.classList.remove('sb-bump'); void s.offsetWidth; s.classList.add('sb-bump'); }
        }
      });

      draw();
      return {};
    }
  });
})();
