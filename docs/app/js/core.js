/* ClassBoard core: storage, widget registry and shared helpers.
   Everything lives on the global `CB` object so it works when opened
   straight from a file (no server or build step needed). */
window.CB = window.CB || {};
CB.VERSION = '1.3.0';   // bumped with every release (see CHANGELOG.md)
CB.FEEDBACK_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSc3jT_COQ3RF8gRiDZdHn88Du5LyYAmtXlc_G4Oa8CCEqP9aw/viewform';   // ⋯ → Feedback or ideas (also linked from site/)
CB.DEV_BUILD = false;   // the private copy (orange tab icon); the public build sets this to false

(function () {
  const KEY = 'classboard:v1';

  function uid() {
    return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }

  function newScreen(name) {
    return {
      id: uid(),
      name: name || 'New class',
      background: { type: 'color', value: 'linear-gradient(135deg,#1e3c72,#2a5298)' },
      widgets: []
    };
  }

  function demoScreen() {
    const s = newScreen('7X Demo class');
    s.background = { type: 'image', value: 'media/backgrounds/Calm sea.jpg' };
    const w = (type, x, y, ww, h, state) => ({ id: uid(), type, x, y, w: ww, h, z: s.widgets.length + 1, state: state || {} });
    s.widgets = [
      w('lessonbar', 0.006, 0.04, 0.024, 0.86),
      w('note', 0.05, 0.05, 0.62, 0.5, {
        text: 'Welcome to ClassBoard!\nPress ? on any widget for help\nDrag widgets by the top bar, resize from the corner\n➕ More adds tools and games, 🎨 changes the background\nPress C to see your classes (rename this one there)',
        title: true, list: 'bullets', color: 'yellow', size: 24, titleScale: 1.4
      }),
      w('clock', 0.74, 0.05, 0.22, 0.26),
      w('timer', 0.74, 0.36, 0.22, 0.26, { duration: 300 })
    ];
    return s;
  }

  function isValid(d) {
    return d && typeof d === 'object' && d.screens && Array.isArray(d.order) &&
      d.order.length > 0 && d.order.every(id => d.screens[id]);
  }

  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (isValid(d)) {
        if (!d.screens[d.currentId]) d.currentId = d.order[0];
        return d;
      }
    } catch (e) { console.warn('Could not read saved data', e); }
    // First time: a ready-made demo class, so there's something to try straight away
    const s = demoScreen();
    return { version: 1, screens: { [s.id]: s }, order: [s.id], currentId: s.id, firstRun: true };
  }

  let data = load();
  let timer = null;

  function saveNow() {
    clearTimeout(timer);
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      console.error(e);
      CB.toast && CB.toast('Could not save – storage is full. Try a smaller background image.');
      return false;
    }
  }

  CB.store = {
    uid,
    get data() { return data; },
    current() { return data.screens[data.currentId]; },
    list() { return data.order.map(id => data.screens[id]); },
    save() { clearTimeout(timer); timer = setTimeout(saveNow, 300); },
    saveNow,
    setCurrent(id) { if (data.screens[id]) { data.currentId = id; saveNow(); } },
    create(name) {
      const s = newScreen(name);
      data.screens[s.id] = s; data.order.push(s.id); data.currentId = s.id;
      saveNow(); return s;
    },
    duplicate(id, name) {
      const src = data.screens[id]; if (!src) return null;
      const copy = JSON.parse(JSON.stringify(src));
      copy.id = uid(); copy.name = name;
      delete copy.factsSeen;   // a new class hasn't seen any Did you know? cards yet
      copy.widgets.forEach(w => { w.id = uid(); });
      data.screens[copy.id] = copy;
      data.order.splice(data.order.indexOf(id) + 1, 0, copy.id);
      data.currentId = copy.id;
      saveNow(); return copy;
    },
    remove(id) {
      if (data.order.length <= 1) return false;
      delete data.screens[id];
      data.order = data.order.filter(x => x !== id);
      if (data.currentId === id) data.currentId = data.order[0];
      saveNow(); return true;
    },
    exportJSON() { return JSON.stringify(data, null, 2); },
    importJSON(text) {
      const d = JSON.parse(text);
      if (!isValid(d)) throw new Error('Not a ClassBoard backup file');
      if (!d.screens[d.currentId]) d.currentId = d.order[0];
      data = d; saveNow();
    }
  };

  /* ---- Widget registry ----
     CB.registerWidget('type', {
       label: 'Name', icon: '⏳',
       size: { w: 0.25, h: 0.3 },          // fraction of the screen
       mount(body, state, ctx) {           // build the widget inside `body`
         // `state` is saved with the class; call ctx.save() after changing it
         return { destroy() {} };          // optional clean-up
       }
     });                                                                       */
  CB.widgets = {};
  CB.registerWidget = function (type, def) { CB.widgets[type] = def; };

  /* ---- Helpers ---- */
  let audioCtx = null;
  CB.chime = function (times) {
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      const n = times || 3;
      for (let i = 0; i < n; i++) {
        const t = audioCtx.currentTime + i * 0.45;
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.4, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
        o.connect(g).connect(audioCtx.destination);
        o.start(t); o.stop(t + 0.4);
      }
    } catch (e) { console.warn('Sound not available', e); }
  };

  CB.download = function (filename, blob) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
})();

/* ---- Larger files (e.g. PDFs) are kept in the browser's IndexedDB,
   which has far more room than normal storage. ---- */
(function () {
  let dbp = null;
  function db() {
    if (!dbp) dbp = new Promise((res, rej) => {
      const r = indexedDB.open('classboard-files', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('files');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(d => new Promise((res, rej) => {
      const t = d.transaction('files', mode);
      const req = fn(t.objectStore('files'));
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(t.error);
    }));
  }
  CB.files = {
    put: (key, blob) => tx('readwrite', s => s.put(blob, key)),
    get: key => tx('readonly', s => s.get(key)),
    del: key => tx('readwrite', s => s.delete(key)),
    keys: () => tx('readonly', s => s.getAllKeys())
  };
})();
