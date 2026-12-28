/* 📚 Subject packs: content that can be added or not, kept completely apart from ClassBoard itself.
   A pack is one .json file, content only (never code), so a pack from somebody else is safe to add:
   { format: 'classboard-pack', id, name, emoji, version, info,
     cards: [{ id, topic, topics, title, text, why, emoji, when, parts, ask, btn, first, auto, long, pics: [svg, svgRevealed] }],
     groups: [{ id, name, topics }],                                    // several topics as one choice
     dints: [{ id, category, title, questions: [{ q, a, note }] }],     // 🚀 Premade DINTs
     keywords: [{ id, name, info, words: [[keyword, definition], …] }] }   // 🎱 Bingo
   Added packs are kept in the browser (CB.files, key pack:<id>), so they stay when ClassBoard is updated
   and go into ⋯ Export backup. Widgets that use them: 💡 facts, 🚀 dints, 🎱 bingo. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const SITE = 'https://cabovidio.github.io/classboard/packs/';
  let packs = [], loaded = false;

  const str = (v, max) => String(v == null ? '' : v).slice(0, max || 4000);
  const arr = v => (Array.isArray(v) ? v : []);
  const okId = v => /^[\w-]{1,120}$/.test(String(v));

  // a clean copy with only what we know, or an error that says what's wrong
  function check(p) {
    if (p && p.format === 'classboard-backup') throw new Error('That is a ClassBoard backup, not a pack. Use ⋯ → Import backup.');
    if (!p || p.format !== 'classboard-pack' || !okId(p.id)) throw new Error('That file is not a ClassBoard pack.');
    const out = { format: 'classboard-pack', id: String(p.id), name: str(p.name, 80) || 'Pack', emoji: str(p.emoji, 8) || '📚', version: str(p.version, 20), info: str(p.info, 400) };
    out.cards = arr(p.cards).filter(c => c && okId(c.id) && !String(c.id).startsWith('my-')).map(c => {
      const x = { id: String(c.id), topic: str(c.topic, 60), title: str(c.title, 200), text: str(c.text), why: str(c.why, 8000), emoji: str(c.emoji, 12) };
      if (c.when) x.when = str(c.when, 200);
      if (c.btn) x.btn = str(c.btn, 40);
      if (Array.isArray(c.topics)) x.topics = c.topics.map(t => str(t, 60));
      if (Array.isArray(c.parts)) x.parts = c.parts.map(q => [str(arr(q)[0], 80), str(arr(q)[1])]);
      if (Array.isArray(c.pics)) x.pics = c.pics.slice(0, 2).map(s => str(s, 200000));
      if (+c.auto > 0) x.auto = Math.min(120, +c.auto);
      ['first', 'ask', 'long'].forEach(k => { if (c[k]) x[k] = true; });
      return x;
    });
    out.groups = arr(p.groups).filter(g => g && okId(g.id)).map(g => ({ id: String(g.id), name: str(g.name, 80), topics: arr(g.topics).map(t => str(t, 60)) }));
    out.dints = arr(p.dints).filter(d => d && okId(d.id) && arr(d.questions).length).map(d => ({ id: String(d.id), category: str(d.category, 80), title: str(d.title, 120),
      questions: d.questions.map(q => Object.assign({ q: str(q.q), a: str(q.a) }, q.note ? { note: str(q.note) } : {})) }));
    out.keywords = arr(p.keywords).filter(k => k && okId(k.id) && arr(k.words).length).map(k => ({ id: String(k.id), name: str(k.name, 100), info: str(k.info, 1000),
      words: k.words.map(w => [str(arr(w)[0], 120), str(arr(w)[1], 600)]).filter(w => w[0]) }));
    if (!out.cards.length && !out.dints.length && !out.keywords.length) throw new Error('That pack is empty.');
    return out;
  }
  // everything of one kind from all the packs; if two packs share an id, the first one counts
  function gather(kind) {
    const ids = new Set();
    return packs.flatMap(p => p[kind]).filter(x => !ids.has(x.id) && ids.add(x.id));
  }
  const contents = p => [[p.cards.length, 'card'], [p.dints.length, 'DINT'], [p.keywords.length, 'keyword list']].filter(x => x[0]).map(([n, w]) => `${n} ${w}${n > 1 ? 's' : ''}`).join(' · ');
  const changed = () => document.dispatchEvent(new CustomEvent('cb:packs'));

  const ready = (async () => {
    try {
      for (const k of await CB.files.keys()) if (/^pack:/.test(k)) { try { packs.push(check(await CB.files.get(k))); } catch (e) { console.error('Pack not loaded', k, e); } }
      packs.sort((a, b) => a.name.localeCompare(b.name));
    } catch (e) { console.error(e); }
    loaded = true; changed();
  })();

  async function add(raw) {
    const p = check(raw);
    await CB.files.put('pack:' + p.id, p);
    packs = packs.filter(x => x.id !== p.id).concat(p).sort((a, b) => a.name.localeCompare(b.name));
    changed(); return p;
  }
  async function remove(id) { await CB.files.del('pack:' + id); packs = packs.filter(p => p.id !== id); changed(); }

  // for widgets that use packs: wait until they are loaded, so a class's place in its cards isn't lost
  function widget(def) {
    const mount = def.mount;
    def.usesPacks = true;
    def.mount = function (body, state, ctx) {
      if (loaded) return mount.call(def, body, state, ctx);
      let api = null, gone = false;
      ready.then(() => { if (!gone) api = mount.call(def, body, state, ctx); });
      return { destroy() { gone = true; if (api && api.destroy) api.destroy(); } };
    };
    return def;
  }

  /* ---------- the 📚 Subject packs window ---------- */
  function open() {
    if (document.querySelector('.pk-window')) return;
    const m = document.createElement('div');
    m.className = 'cb-modal pk-window';
    m.innerHTML = `<div class="cb-modal-box" role="dialog" aria-label="Subject packs"><h3>📚 Subject packs</h3>
      <div class="cb-modal-body">
        <p>Ready-made content for a subject: cards for 💡 Did you know?, 🚀 DINTs and 🎱 Bingo keywords. Add the ones you teach. ClassBoard works without any.</p>
        <div class="pk-list"></div>
        <div class="pk-online" hidden></div>
        <div class="pk-msg" role="status"></div>
        <div class="pk-btns"><button class="pk-file">📁 Add a pack from a file…</button><button class="pk-see">🌐 See the packs online</button></div>
        <input type="file" accept=".json,application/json" hidden>
      </div>
      <div class="cb-modal-row"><span></span><button class="md-ok">Done</button></div></div>`;
    const $ = s => m.querySelector(s);
    const say = (t, bad) => { $('.pk-msg').textContent = t; $('.pk-msg').classList.toggle('bad', !!bad); };
    let online = null;
    function render() {
      $('.pk-list').innerHTML = packs.length ? packs.map(p => `<div class="pk-item"><span class="pk-ic">${esc(p.emoji)}</span><div><b>${esc(p.name)}</b><small>${esc(contents(p))}</small></div><button data-rm="${esc(p.id)}">Remove</button></div>`).join('')
        : '<div class="pk-none">No packs added yet.</div>';
      if (online) {
        $('.pk-online').hidden = false;
        $('.pk-online').innerHTML = '<h4>Online</h4>' + online.map((o, i) => {
          const have = packs.find(p => p.id === o.id), same = have && have.version === String(o.version);
          return `<div class="pk-item"><span class="pk-ic">${esc(o.emoji || '📚')}</span><div><b>${esc(o.name)}</b><small>${esc(o.info || '')}</small></div>${same ? '<span class="pk-have">✓ Added</span>' : `<button class="pk-add" data-i="${i}">${have ? 'Update' : 'Add'}</button>`}</div>`;
        }).join('');
      }
    }
    const close = () => { m.remove(); document.removeEventListener('keydown', key, true); };
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); } };
    const put = async raw => { const had = packs.some(p => p.id === (raw || {}).id), p = await add(raw); render(); say(`${p.emoji} ${p.name} ${had ? 'updated' : 'added'}: ${contents(p)}.`); };
    const base = () => (/^https?:$/.test(location.protocol) ? new URL('../packs/', location.href).href : SITE);
    $('.md-ok').addEventListener('click', close);
    m.addEventListener('click', async e => {
      if (e.target === m) return close();
      const rm = e.target.closest('[data-rm]'), ad = e.target.closest('.pk-add');
      if (rm) {
        const p = packs.find(x => x.id === rm.dataset.rm);
        if (p && confirm(`Remove "${p.name}"? Your classes stay as they are, and if you add it again, the cards they have seen are still ticked.`)) { await remove(p.id); render(); say('Removed.'); }
      }
      if (ad) {
        ad.disabled = true; say('Getting the pack…');
        try { const r = await fetch(new URL(online[+ad.dataset.i].file, base()), { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status); await put(await r.json()); }
        catch (err) { console.error(err); ad.disabled = false; say('Could not get that pack. Check the internet, or download it and add it from a file.', true); }
      }
    });
    $('.pk-file').addEventListener('click', () => $('input[type=file]').click());
    $('input[type=file]').addEventListener('change', async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return;
      if (f.size > 20e6) return say('That file is too big to be a pack.', true);
      try { let j; try { j = JSON.parse(await f.text()); } catch (x) { throw new Error('That file is not a ClassBoard pack.'); } await put(j); }
      catch (err) { say(err.message || 'Could not add that pack.', true); }
    });
    $('.pk-see').addEventListener('click', async () => {
      say('Looking…');
      try { const r = await fetch(new URL('index.json', base()), { cache: 'no-cache' }); if (!r.ok) throw new Error(r.status); online = arr((await r.json()).packs).filter(o => o && okId(o.id) && /^[\w.-]+\.json$/.test(o.file)); render(); say(online.length ? '' : 'No packs online yet.'); }
      catch (err) { say('Could not reach the packs. You may be offline, or the school network may block it. You can add a pack from a file instead.', true); }
    });
    document.addEventListener('keydown', key, true);
    render(); document.body.appendChild(m);
    setTimeout(() => $('.md-ok').focus(), 0);
  }

  // Before packs, the science content was part of ClassBoard: if a class was using it, say once where it went
  ready.then(() => {
    const S = CB.store, set = S.data.settings || {};
    if (packs.length || set.packsNoteSeen || !CB.modal) return;
    const used = S.list().some(s => Object.keys(s.factsSeen || {}).some(id => /^(f|il|t|s)-/.test(id)) || s.widgets.some(w => w.type === 'dints' ||
      (w.type === 'facts' && arr((w.state || {}).order).some(id => /^(f|il|t|s)-/.test(id))) ||
      (w.type === 'bingo' && (w.state || {}).mode === 'words' && w.state.pack && w.state.pack !== 'custom')));
    if (!used) return;
    S.data.settings = Object.assign(set, { packsNoteSeen: true }); S.saveNow();
    CB.modal('The science content is now a pack', '<p>The science cards, DINTs and bingo keywords now come in a separate <b>Science pack</b>. Add it once and everything is back, including which cards each class has seen.</p><p>You can do it any time in <b>➕ More → 📚 Subject packs</b>.</p>', 'Open Subject packs').then(r => { if (r) open(); });
  });

  CB.packs = { ready, get loaded() { return loaded; }, list: () => packs.slice(), cards: () => gather('cards'), groups: () => gather('groups'), dints: () => gather('dints'), keywords: () => gather('keywords'), check, add, remove, widget, open };
})();
