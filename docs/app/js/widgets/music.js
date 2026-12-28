/* Music / background sound.
   - Built-in calm sounds (ocean waves, rain, soft noise) are made by the browser itself:
     no files, no internet, no copyright to worry about.
   - "Add files" keeps your own audio files inside the browser for this class, so they're
     still there next time (they are not included in Export backup).
   - "Link" plays an internet radio / audio stream. */
CB.registerWidget('music', {
  label: 'Music', icon: '🎵', group: 'quiet', size: { w: 0.3, h: 0.32 },
  mount(body, state, ctx) {
    if (!Array.isArray(state.streams)) state.streams = [];
    if (!Array.isArray(state.files)) state.files = [];
    if (state.volume == null) state.volume = 0.5;
    if (!state.sel) state.sel = 'g:ocean';

    const BUILT_IN = { canon: '🎼 Gentle canon in D', marimba: '🎶 Little marimba dance', sunny: '🌞 Sunny day (marimba and strings)', silent: '🎄 Silent Night (music box)', jingle: '🔔 Jingle Bells', ocean: '🌊 Ocean waves', rain: '🌧️ Gentle rain', brown: '🌫️ Soft background hum' };

    body.innerHTML = `
      <div class="mu-now">Nothing playing</div>
      <div class="mu-row">
        <button class="mu-play" data-a="play" title="Play / pause">▶</button>
        <span class="mu-vol">🔈 <input type="range" min="0" max="1" step="0.05"></span>
      </div>
      <div class="mu-row small">
        <select class="mu-list" title="Choose a sound"></select>
        <label class="mu-files" title="Add audio files from this computer (kept for this class)">📁 Add files
          <input type="file" accept="audio/*" multiple hidden></label>
        <button data-a="add" title="Add an internet radio or stream link">＋ Link</button>
        <button data-a="remove" title="Remove the selected file or link">🗑</button>
      </div>`;

    const now = body.querySelector('.mu-now');
    const playBtn = body.querySelector('.mu-play');
    const vol = body.querySelector('input[type=range]');
    const list = body.querySelector('.mu-list');
    const fileInput = body.querySelector('input[type=file]');
    const audio = new Audio();
    audio.preload = 'none';
    let objectUrl = null, alive = true, playing = false;
    let gen = null; // built-in sound generator

    vol.value = state.volume;
    audio.volume = state.volume;
    const setNow = t => { now.textContent = t; };
    const esc = s => String(s).replace(/</g, '&lt;');

    function renderList() {
      list.innerHTML =
        `<optgroup label="Built-in calm sounds">${Object.entries(BUILT_IN).map(([k, v]) => `<option value="g:${k}">${v}</option>`).join('')}</optgroup>` +
        (state.files.length ? `<optgroup label="Your files">${state.files.map((f, i) => `<option value="f:${i}">🎧 ${esc(f.name)}</option>`).join('')}</optgroup>` : '') +
        (state.streams.length ? `<optgroup label="Links">${state.streams.map((s, i) => `<option value="s:${i}">📻 ${esc(s.name)}</option>`).join('')}</optgroup>` : '');
      if (![...list.options].some(o => o.value === state.sel)) state.sel = 'g:ocean';
      list.value = state.sel;
    }
    const label = sel => {
      const [k, v] = sel.split(':');
      return k === 'g' ? BUILT_IN[v] : k === 'f' ? '🎧 ' + (state.files[v] || {}).name : '📻 ' + (state.streams[v] || {}).name;
    };

    /* ---------- Built-in sounds (Web Audio) ---------- */
    function makeGen(type) {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const len = ac.sampleRate * 6;
      const buf = ac.createBuffer(2, len, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        let last = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          if (type === 'rain') d[i] = white * 0.5;
          else { last = (last + 0.02 * white) / 1.02; d[i] = last * 3.5; }   // brown noise
        }
      }
      const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
      const filter = ac.createBiquadFilter();
      const shape = ac.createGain();
      const master = ac.createGain(); master.gain.value = state.volume;
      src.connect(filter).connect(shape).connect(master).connect(ac.destination);
      const lfos = [];
      if (type === 'ocean') {
        // slow swells: the volume and brightness rise and fall like waves (about every 9 s)
        filter.type = 'lowpass'; filter.frequency.value = 700; filter.Q.value = 0.3;
        shape.gain.value = 0.55;
        const lfo = ac.createOscillator(); lfo.frequency.value = 0.11;
        const lfoGain = ac.createGain(); lfoGain.gain.value = 0.45;
        lfo.connect(lfoGain).connect(shape.gain);
        const lfo2 = ac.createOscillator(); lfo2.frequency.value = 0.11;
        const lfo2Gain = ac.createGain(); lfo2Gain.gain.value = 450;
        lfo2.connect(lfo2Gain).connect(filter.frequency);
        lfos.push(lfo, lfo2);
      } else if (type === 'rain') {
        filter.type = 'bandpass'; filter.frequency.value = 2500; filter.Q.value = 0.4;
        shape.gain.value = 0.35;
      } else {
        filter.type = 'lowpass'; filter.frequency.value = 400; filter.Q.value = 0.2;
        shape.gain.value = 0.7;
      }
      // fade in over 2 seconds
      master.gain.setValueAtTime(0.0001, ac.currentTime);
      master.gain.exponentialRampToValueAtTime(Math.max(0.0001, state.volume), ac.currentTime + 2);
      src.start(); lfos.forEach(l => l.start());
      return {
        setVolume(v) { master.gain.setTargetAtTime(Math.max(0.0001, v), ac.currentTime, 0.1); },
        stop() {
          master.gain.setTargetAtTime(0.0001, ac.currentTime, 0.3);
          setTimeout(() => ac.close(), 1200);
        }
      };
    }

    /* ---------- Gentle canon in D ----------
       An original canon over the well-known D–A–Bm–F#m–G–D–G–A chord pattern.
       A bass line repeats the 8 chords; a melody plays a set of phrases, and a second
       voice plays the same melody one round later (that's what makes it a canon). */
    function makeCanon() {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const BEAT = 60 / 62;                            // calm tempo
      const m = n => 440 * Math.pow(2, (n - 69) / 12); // MIDI note -> frequency
      // note numbers: D4=62 E4=64 F#4=66 G4=67 A4=69 B4=71 C#5=73 D5=74 E5=76 F#5=78 G5=79 A5=81
      const BASS = [50, 45, 47, 42, 43, 38, 43, 45];   // D A B F# G D G A (2 beats each)
      // Each phrase = 16 beats (one round of the chords): [note, beats]
      const P = [
        [[78, 2], [76, 2], [74, 2], [73, 2], [71, 2], [69, 2], [71, 2], [73, 2]],
        [[78, 1], [74, 1], [76, 1], [73, 1], [74, 1], [71, 1], [73, 1], [69, 1], [71, 1], [67, 1], [69, 1], [66, 1], [67, 1], [71, 1], [69, 1], [73, 1]],
        [[74, .5], [78, .5], [81, .5], [78, .5], [73, .5], [76, .5], [81, .5], [76, .5], [71, .5], [74, .5], [78, .5], [74, .5], [69, .5], [73, .5], [78, .5], [73, .5],
         [67, .5], [71, .5], [74, .5], [71, .5], [66, .5], [69, .5], [74, .5], [69, .5], [67, .5], [71, .5], [74, .5], [79, .5], [69, .5], [73, .5], [76, .5], [73, .5]],
        [[74, 1.5], [76, .5], [76, 1], [73, 1], [74, 1.5], [73, .5], [73, 1], [69, 1], [71, 1.5], [69, .5], [66, 1], [69, 1], [67, 1], [71, 1], [69, 2]],
        [[81, 1], [78, 1], [76, 1], [73, 1], [74, 1], [78, 1], [73, 1], [69, 1], [71, 1], [74, 1], [78, 1], [74, 1], [79, 1], [74, 1], [73, 2]]
      ];
      const ORDER = [0, 1, 2, 3, 4, 2, 1, 3];         // which phrase plays in each round

      // soft hall reverb made from fading noise
      const rev = ac.createConvolver();
      const ir = ac.createBuffer(2, ac.sampleRate * 2.8, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
      }
      rev.buffer = ir;
      const dry = ac.createGain(); dry.gain.value = 0.75;
      const wet = ac.createGain(); wet.gain.value = 0.45;
      const comp = ac.createDynamicsCompressor();
      const master = ac.createGain(); master.gain.value = 0.0001;
      dry.connect(comp); rev.connect(wet).connect(comp); comp.connect(master).connect(ac.destination);
      master.gain.exponentialRampToValueAtTime(Math.max(0.0001, state.volume * 2.5), ac.currentTime + 2);

      // a soft, slightly bell-like note (like a gentle electric piano / harp)
      function note(freq, t, dur, vol, pan) {
        const env = ac.createGain();
        const p = ac.createStereoPanner ? ac.createStereoPanner() : null;
        const o1 = ac.createOscillator(); o1.type = 'triangle'; o1.frequency.value = freq;
        const o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 2;
        const g2 = ac.createGain(); g2.gain.value = 0.18;
        const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
        o1.connect(lp); o2.connect(g2).connect(lp); lp.connect(env);
        const out = p ? (p.pan.value = pan, env.connect(p), p) : env;
        out.connect(dry); out.connect(rev);
        const len = Math.max(dur, 0.4) + 1.2;
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(vol, t + 0.02);
        env.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.4);
        env.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o1.start(t); o2.start(t); o1.stop(t + len + 0.05); o2.stop(t + len + 0.05);
      }

      // build a list of what each voice plays, round by round
      function voiceEvents(round) {
        const ev = [];
        BASS.forEach((n, i) => ev.push({ n, b: i * 2, d: 2, v: 0.16, pan: 0 }));
        const addPhrase = (phraseIndex, vol, pan) => {
          let b = 0;
          P[phraseIndex].forEach(([n, d]) => { ev.push({ n, b, d, v: vol, pan }); b += d; });
        };
        addPhrase(ORDER[round % ORDER.length], 0.11, -0.3);                    // first violin
        if (round >= 1) addPhrase(ORDER[(round - 1) % ORDER.length], 0.08, 0.3); // the canon: same tune, one round later
        return ev;
      }

      // schedule a little ahead of time, round after round
      const ROUND = 16 * BEAT;
      let round = 0, roundStart = ac.currentTime + 0.3, queue = voiceEvents(0), qi = 0;
      queue.sort((a, b) => a.b - b.b);
      const timer = setInterval(() => {
        const horizon = ac.currentTime + 0.6;
        for (;;) {
          if (qi >= queue.length) {
            round++; roundStart += ROUND;
            queue = voiceEvents(round).sort((a, b) => a.b - b.b); qi = 0;
          }
          const e = queue[qi];
          const t = roundStart + e.b * BEAT;
          if (t > horizon) break;
          if (t >= ac.currentTime - 0.05) note(m(e.n), t, e.d * BEAT, e.v, e.pan);
          qi++;
        }
      }, 100);

      return {
        setVolume(v) { master.gain.setTargetAtTime(Math.max(0.0001, v * 2.5), ac.currentTime, 0.1); },
        stop() {
          clearInterval(timer);
          master.gain.setTargetAtTime(0.0001, ac.currentTime, 0.4);
          setTimeout(() => ac.close(), 1500);
        }
      };
    }

    /* ---------- Little marimba dance ----------
       An original piece in the spirit of Orff-style classroom music: a soft marimba pattern
       bouncing in quavers, a low marimba bass, and a bright glockenspiel tune on top.
       Chords loop C–F–G–C–Am–F–G–C (one bar each). The tune changes each time round, and
       some rounds are just the marimba, so it never gets too busy. Melodies are original. */
    /* ---------- Silent Night (music box) ----------
       Franz Gruber's 1818 melody (public domain), arranged here for a music box with a soft
       harp-like accompaniment. 6/8, C major, 12 bars per verse, looped; the third verse
       plays the tune an octave higher. */
    function makeSilentNight() {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const EIGHTH = 60 / 64 / 3;                       // dotted crotchet = 64: gentle but moving
      const m = n => 440 * Math.pow(2, (n - 69) / 12);
      // tune: [MIDI note, length in quavers]; each bar = 6 quavers
      const TUNE = [
        [67, 1.5], [69, .5], [67, 1], [64, 3],            // Si-lent night,
        [67, 1.5], [69, .5], [67, 1], [64, 3],            // ho-ly night,
        [74, 2], [74, 1], [71, 3],                        // All is calm,
        [72, 2], [72, 1], [67, 3],                        // all is bright,
        [69, 2], [69, 1], [72, 1.5], [71, .5], [69, 1],   // Round yon vir-gin
        [67, 1.5], [69, .5], [67, 1], [64, 3],            // mo-ther and child,
        [69, 2], [69, 1], [72, 1.5], [71, .5], [69, 1],   // Ho-ly in-fant so
        [67, 1.5], [69, .5], [67, 1], [64, 3],            // ten-der and mild,
        [74, 2], [74, 1], [77, 1.5], [74, .5], [71, 1],   // Sleep in hea-ven-ly
        [72, 3], [76, 3],                                 // peace,
        [72, 1.5], [67, .5], [64, 1], [67, 1.5], [65, .5], [62, 1],   // Sleep in hea-ven-ly
        [60, 6]                                           // peace.
      ];
      // one chord per bar (bass root + chord tones for the harp)
      const BARS = [[48, [60, 64, 67]], [48, [60, 64, 67]], [43, [59, 62, 67]], [48, [60, 64, 67]],
                    [41, [60, 65, 69]], [48, [60, 64, 67]], [41, [60, 65, 69]], [48, [60, 64, 67]],
                    [43, [59, 62, 65]], [48, [60, 64, 67]], [43, [59, 62, 65]], [48, [60, 64, 67]]];

      const rev = ac.createConvolver();
      const ir = ac.createBuffer(2, ac.sampleRate * 3, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
      }
      rev.buffer = ir;
      const dry = ac.createGain(); dry.gain.value = 0.7;
      const wet = ac.createGain(); wet.gain.value = 0.32;
      const comp = ac.createDynamicsCompressor();
      const master = ac.createGain(); master.gain.value = 0.0001;
      dry.connect(comp); rev.connect(wet).connect(comp); comp.connect(master).connect(ac.destination);
      master.gain.exponentialRampToValueAtTime(Math.max(0.0001, state.volume * 2.5), ac.currentTime + 2);
      const route = (node, pan) => {
        const p = ac.createStereoPanner ? ac.createStereoPanner() : null;
        const o = p ? (p.pan.value = pan, node.connect(p), p) : node;
        o.connect(dry); o.connect(rev);
      };
      // music box: a bright, plucked metal tine (a little shimmer, quick fade)
      function box(freq, t, vol, pan) {
        const env = ac.createGain();
        [[1, 1], [3, 0.12], [4.2, 0.05]].forEach(([r, a]) => {
          const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = freq * r;
          const g = ac.createGain(); g.gain.value = a; o.connect(g).connect(env); o.start(t); o.stop(t + 2.3);
        });
        route(env, pan);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(vol, t + 0.003);
        env.gain.exponentialRampToValueAtTime(vol * 0.3, t + 0.25);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 2.2);
      }
      // harp: a soft plucked string
      function harp(freq, t, vol, pan, len) {
        const env = ac.createGain();
        const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = freq;
        const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
        o.connect(lp).connect(env); route(env, pan);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(vol, t + 0.01);
        env.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.start(t); o.stop(t + len + 0.05);
      }

      function verse(v) {
        const ev = [];
        let q = 0;
        const up = v % 3 === 2 ? 12 : 0;                  // third verse: the tune an octave higher
        TUNE.forEach(([n, d]) => { ev.push({ k: 'box', n: n + 12 + up, q, vol: up ? 0.06 : 0.08 }); q += d; });
        BARS.forEach(([root, ch], bar) => {
          const q0 = bar * 6;
          ev.push({ k: 'bass', n: root, q: q0, vol: 0.12, len: 6 * EIGHTH + 1 });
          {                                               // the rocking harp, in every verse
            [ch[0], ch[1], ch[2], ch[1] + 12, ch[2], ch[1]].forEach((n, i) =>
              ev.push({ k: 'harp', n, q: q0 + i, vol: i ? 0.035 : 0.045, len: 1.6 }));
          }
        });
        return ev.sort((a, b) => a.q - b.q);
      }

      const VERSE = 12 * 6 * EIGHTH + 2 * EIGHTH;        // a short breath between verses
      let v = 0, vStart = ac.currentTime + 0.3, queue = verse(0), qi = 0;
      const timer = setInterval(() => {
        const horizon = ac.currentTime + 0.6;
        for (;;) {
          if (qi >= queue.length) { v++; vStart += VERSE; queue = verse(v); qi = 0; }
          const e = queue[qi], t = vStart + e.q * EIGHTH;
          if (t > horizon) break;
          if (t >= ac.currentTime - 0.05) {
            if (e.k === 'box') box(m(e.n), t, e.vol, 0.2);
            else if (e.k === 'harp') harp(m(e.n), t, e.vol, -0.25, e.len);
            else harp(m(e.n), t, e.vol, 0, e.len);
          }
          qi++;
        }
      }, 100);

      return {
        setVolume(x) { master.gain.setTargetAtTime(Math.max(0.0001, x * 2.5), ac.currentTime, 0.1); },
        stop() {
          clearInterval(timer);
          master.gain.setTargetAtTime(0.0001, ac.currentTime, 0.4);
          setTimeout(() => ac.close(), 1500);
        }
      };
    }

    /* ---------- Jingle Bells ----------
       James Lord Pierpont's 1857 tune (public domain), cheerful but not frantic:
       music box on the tune, marimba "oom-pah", soft bass and light sleigh bells.
       Order: chorus, verse, chorus, chorus an octave higher; then round again. */
    function makeJingle() {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const BEAT = 60 / 116;
      const m = n => 440 * Math.pow(2, (n - 69) / 12);
      // [MIDI note, beats]; C major; 16 bars of 4/4 each
      const CHORUS = [
        [76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2],
        [76, 1], [79, 1], [72, 1.5], [74, .5], [76, 4],
        [77, 1], [77, 1], [77, 1.5], [77, .5], [77, 1], [76, 1], [76, 1], [76, .5], [76, .5],
        [76, 1], [74, 1], [74, 1], [76, 1], [74, 2], [79, 2],
        [76, 1], [76, 1], [76, 2], [76, 1], [76, 1], [76, 2],
        [76, 1], [79, 1], [72, 1.5], [74, .5], [76, 4],
        [77, 1], [77, 1], [77, 1], [77, 1], [77, 1], [76, 1], [76, 1], [76, .5], [76, .5],
        [79, 1], [79, 1], [77, 1], [74, 1], [72, 4]
      ];
      const VERSE = [
        [67, 1], [76, 1], [74, 1], [72, 1], [67, 3], [67, .5], [67, .5],
        [67, 1], [76, 1], [74, 1], [72, 1], [69, 4],
        [69, 1], [77, 1], [76, 1], [74, 1], [71, 4],
        [79, 1], [79, 1], [77, 1], [74, 1], [76, 4],
        [67, 1], [76, 1], [74, 1], [72, 1], [67, 4],
        [67, 1], [76, 1], [74, 1], [72, 1], [69, 3], [69, 1],
        [69, 1], [77, 1], [76, 1], [74, 1], [79, 1], [79, 1], [79, 1], [79, 1],
        [81, 1], [79, 1], [77, 1], [74, 1], [72, 4]
      ];
      // one chord per bar: [bass root, chord]
      const C = [36, [60, 64, 67]], F = [41, [60, 65, 69]], G = [43, [59, 62, 67]], D = [38, [62, 66, 69]], Am = [45, [60, 64, 69]];
      const CH_CHORDS = [C, C, C, C, F, C, D, G, C, C, C, C, F, C, G, C];
      const VE_CHORDS = [C, C, C, F, F, G, G, C, C, C, C, F, F, C, G, C];
      const PLAN = [['c', 0], ['v', 0], ['c', 0], ['c', 12]];   // part, octave shift

      const rev = ac.createConvolver();
      const ir = ac.createBuffer(2, ac.sampleRate * 1.5, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 4);
      }
      rev.buffer = ir;
      const dry = ac.createGain(); dry.gain.value = 0.85;
      const wet = ac.createGain(); wet.gain.value = 0.22;
      const comp = ac.createDynamicsCompressor();
      const master = ac.createGain(); master.gain.value = 0.0001;
      dry.connect(comp); rev.connect(wet).connect(comp); comp.connect(master).connect(ac.destination);
      master.gain.exponentialRampToValueAtTime(Math.max(0.0001, state.volume * 2.5), ac.currentTime + 1.5);
      const route = (node, pan) => {
        const p = ac.createStereoPanner ? ac.createStereoPanner() : null;
        const o = p ? (p.pan.value = pan, node.connect(p), p) : node;
        o.connect(dry); o.connect(rev);
      };
      function box(freq, t, vol) {
        const env = ac.createGain();
        [[1, 1], [3, 0.12], [4.2, 0.05]].forEach(([r, a]) => {
          const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = freq * r;
          const g = ac.createGain(); g.gain.value = a; o.connect(g).connect(env); o.start(t); o.stop(t + 1.3);
        });
        route(env, 0.15);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(vol, t + 0.003);
        env.gain.exponentialRampToValueAtTime(vol * 0.3, t + 0.18);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      }
      function marimba(freq, t, vol, pan, len) {
        const env = ac.createGain(), env2 = ac.createGain();
        const o1 = ac.createOscillator(); o1.type = 'sine'; o1.frequency.value = freq;
        const o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 4;
        o1.connect(env); o2.connect(env2); env2.connect(env); route(env, pan);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(vol, t + 0.006);
        env.gain.exponentialRampToValueAtTime(0.0001, t + len);
        env2.gain.setValueAtTime(0.3, t); env2.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
        o1.start(t); o2.start(t); o1.stop(t + len + 0.05); o2.stop(t + len + 0.05);
      }
      // sleigh bells: a tiny shake of bright noise
      const noise = ac.createBuffer(1, ac.sampleRate * 0.3, ac.sampleRate);
      { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      function bells(t, vol) {
        const src = ac.createBufferSource(); src.buffer = noise;
        const hp = ac.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 7500; hp.Q.value = 1.2;
        const env = ac.createGain(); src.connect(hp).connect(env); route(env, -0.3);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(vol, t + 0.004);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
        src.start(t); src.stop(t + 0.25);
      }

      function section(i) {
        const [part, up] = PLAN[i % PLAN.length];
        const tune = part === 'c' ? CHORUS : VERSE, chords = part === 'c' ? CH_CHORDS : VE_CHORDS;
        const ev = [];
        let b = 0;
        tune.forEach(([n, d]) => { ev.push({ k: 'box', n: n + up, b, v: up ? 0.07 : 0.1 }); b += d; });
        chords.forEach(([root, ch], bar) => {
          const b0 = bar * 4;
          ev.push({ k: 'bass', n: root + 12, b: b0, v: 0.16 }, { k: 'bass', n: root + 19, b: b0 + 2, v: 0.12 });
          ch.forEach(n => { ev.push({ k: 'chord', n, b: b0 + 1, v: 0.045 }, { k: 'chord', n, b: b0 + 3, v: 0.045 }); });
          [0, 1, 2, 3].forEach(q => ev.push({ k: 'bells', b: b0 + q + 0.5, v: q % 2 ? 0.05 : 0.035 }));
        });
        return ev.sort((a, b) => a.b - b.b);
      }

      const LEN = 16 * 4 * BEAT;
      let sec = 0, start = ac.currentTime + 0.3, queue = section(0), qi = 0;
      const timer = setInterval(() => {
        const horizon = ac.currentTime + 0.6;
        for (;;) {
          if (qi >= queue.length) { sec++; start += LEN; queue = section(sec); qi = 0; }
          const e = queue[qi], t = start + e.b * BEAT;
          if (t > horizon) break;
          if (t >= ac.currentTime - 0.05) {
            if (e.k === 'box') box(m(e.n), t, e.v);
            else if (e.k === 'bass') marimba(m(e.n), t, e.v, -0.05, 0.7);
            else if (e.k === 'chord') marimba(m(e.n), t, e.v, -0.2, 0.35);
            else bells(t, e.v);
          }
          qi++;
        }
      }, 100);

      return {
        setVolume(x) { master.gain.setTargetAtTime(Math.max(0.0001, x * 2.5), ac.currentTime, 0.1); },
        stop() {
          clearInterval(timer);
          master.gain.setTargetAtTime(0.0001, ac.currentTime, 0.3);
          setTimeout(() => ac.close(), 1200);
        }
      };
    }

    /* Hans Neusidler's "Gassenhawer" from his 1536 lute book (public domain): every note of the
       lute part as written, from the lute music archive's encoding (lutemusic.org), 3/4, F major,
       24 bars, looped. Played on marimba; on some rounds a soft glockenspiel doubles the top line.
       This is the old tune that Orff and later Zimmer arranged; their arrangements aren't used. */
    const GASSEN = [];   // [beat, length in beats, MIDI note]

    function makeMarimba(gassen) {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const BEAT = 60 / 96;
      let BEAT_G = BEAT;
      const m = n => 440 * Math.pow(2, (n - 69) / 12);
      // each bar: [bass root, chord notes for the marimba pattern]
      const CHORDS = [[48, [60, 64, 67]], [53, [60, 65, 69]], [55, [59, 62, 67]], [48, [60, 64, 67]],
                      [45, [60, 64, 69]], [53, [60, 65, 69]], [55, [59, 62, 67]], [48, [60, 64, 67]]];
      // glockenspiel tunes, 8 bars each: [note, beats] (0 = rest)
      const TUNES = [
        [[76, 1], [79, 1], [84, 1.5], [79, .5], [81, 1], [77, 1], [76, 1], [74, 1], [74, 1], [79, 1], [83, 1], [79, 1], [76, 2], [72, 2],
         [76, 1], [81, 1], [84, 1], [81, 1], [77, 1], [81, 1], [79, 1], [77, 1], [76, .5], [77, .5], [79, 1], [74, 1], [71, 1], [72, 3], [0, 1]],
        [[72, .5], [76, .5], [79, .5], [76, .5], [84, 1], [79, 1], [77, .5], [81, .5], [84, .5], [81, .5], [77, 1], [76, 1],
         [74, .5], [79, .5], [83, .5], [79, .5], [86, 1], [83, 1], [84, 1.5], [83, .5], [84, 2],
         [81, .5], [84, .5], [88, .5], [84, .5], [81, 1], [76, 1], [77, .5], [81, .5], [84, .5], [81, .5], [79, 1], [77, 1],
         [79, 1], [77, .5], [76, .5], [74, 1], [71, 1], [72, 2], [0, 2]],
        [[84, 2], [83, 2], [81, 2], [77, 2], [79, 3], [74, 1], [76, 4], [81, 2], [84, 2], [81, 2], [77, 2], [79, 2], [74, 2], [72, 4]]
      ];
      const ORDER = [-1, 0, 1, 0, 2, 1, 0, -1];      // -1 = marimba only

      const rev = ac.createConvolver();
      const ir = ac.createBuffer(2, ac.sampleRate * 1.8, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.5);
      }
      rev.buffer = ir;
      const dry = ac.createGain(); dry.gain.value = 0.8;
      const wet = ac.createGain(); wet.gain.value = 0.28;
      const comp = ac.createDynamicsCompressor();
      const master = ac.createGain(); master.gain.value = 0.0001;
      dry.connect(comp); rev.connect(wet).connect(comp); comp.connect(master).connect(ac.destination);
      master.gain.exponentialRampToValueAtTime(Math.max(0.0001, state.volume * 2.5), ac.currentTime + 2);

      function out(node, pan) {
        const p = ac.createStereoPanner ? ac.createStereoPanner() : null;
        const o = p ? (p.pan.value = pan, node.connect(p), p) : node;
        o.connect(dry); o.connect(rev);
      }
      // marimba: a soft wooden "tok" (fundamental plus the 4th harmonic, which fades fast)
      function marimba(freq, t, vol, pan, len) {
        const env = ac.createGain(), env2 = ac.createGain();
        const o1 = ac.createOscillator(); o1.type = 'sine'; o1.frequency.value = freq;
        const o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * 4;
        o1.connect(env); o2.connect(env2); env2.connect(env); out(env, pan);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(vol, t + 0.006);
        env.gain.exponentialRampToValueAtTime(0.0001, t + len);
        env2.gain.setValueAtTime(0.35, t); env2.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        o1.start(t); o2.start(t); o1.stop(t + len + 0.05); o2.stop(t + len + 0.05);
      }
      // glockenspiel: a small bell (bell-like, slightly out-of-tune upper partials)
      function glock(freq, t, vol, pan) {
        const env = ac.createGain();
        [[1, 1], [2.76, 0.25], [5.4, 0.08]].forEach(([r, a]) => {
          const o = ac.createOscillator(); o.type = 'sine'; o.frequency.value = freq * r;
          const g = ac.createGain(); g.gain.value = a; o.connect(g).connect(env);
          o.start(t); o.stop(t + 1.7);
        });
        out(env, pan);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(vol, t + 0.004);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      }

      function roundEvents(round) {
        const ev = [];
        CHORDS.forEach(([root, ch], bar) => {
          const b0 = bar * 4;
          ev.push({ k: 'bass', n: root, b: b0, v: 0.22 }, { k: 'bass', n: root + 7, b: b0 + 2, v: 0.16 });
          // quaver pattern: low, high, middle, high, low, high, middle, high
          const pat = [ch[0], ch[2], ch[1], ch[2] + 12 > 81 ? ch[2] : ch[1] + 12, ch[0], ch[2], ch[1], ch[2]];
          pat.forEach((n, i) => ev.push({ k: 'mar', n, b: b0 + i * 0.5, v: i % 2 ? 0.07 : 0.1 }));
        });
        const tune = ORDER[round % ORDER.length];
        if (tune >= 0) {
          let b = 0;
          TUNES[tune].forEach(([n, d]) => { if (n) ev.push({ k: 'glock', n, b, v: 0.075 }); b += d; });
        }
        return ev.sort((a, b) => a.b - b.b);
      }

      function gassenEvents(round) {
        const ev = [];
        const byBeat = {};
        GASSEN.forEach(([b, d, n]) => { (byBeat[b] = byBeat[b] || []).push(n); });
        Object.keys(byBeat).forEach(k => {
          const b = +k, chord = byBeat[k], v = 0.15 / Math.sqrt(chord.length);
          chord.forEach(n => ev.push({ k: n < 52 ? 'bass' : 'mar', n, b, v: n < 52 ? v * 1.4 : v }));
          if (round % 4 === 1 || round % 4 === 3) ev.push({ k: 'glock', n: Math.max(...chord) + 12, b, v: 0.05 });
        });
        return ev.sort((a, b) => a.b - b.b);
      }
      if (gassen) { BEAT_G = 60 / 126; }
      const RB = gassen ? BEAT_G : BEAT;
      const ROUND = gassen ? 72 * RB : 32 * BEAT;
      const nextRound = r => gassen ? gassenEvents(r) : roundEvents(r);
      let round = 0, roundStart = ac.currentTime + 0.3, queue = nextRound(0), qi = 0;
      const timer = setInterval(() => {
        const horizon = ac.currentTime + 0.6;
        for (;;) {
          if (qi >= queue.length) { round++; roundStart += ROUND; queue = nextRound(round); qi = 0; }
          const e = queue[qi], t = roundStart + e.b * RB;
          if (t > horizon) break;
          if (t >= ac.currentTime - 0.05) {
            if (e.k === 'glock') glock(m(e.n), t, e.v, 0.25);
            else if (e.k === 'bass') marimba(m(e.n), t, e.v, -0.1, 0.9);
            else marimba(m(e.n), t, e.v, -0.25, 0.45);
          }
          qi++;
        }
      }, 100);

      return {
        setVolume(v) { master.gain.setTargetAtTime(Math.max(0.0001, v * 2.5), ac.currentTime, 0.1); },
        stop() {
          clearInterval(timer);
          master.gain.setTargetAtTime(0.0001, ac.currentTime, 0.4);
          setTimeout(() => ac.close(), 1500);
        }
      };
    }

    /* 🌞 Sunny day: an original lilting piece in 3/4, in the style of layered Orff-like mallet music
       (marimba broken chords, xylophone tune, warm strings, soft shaker). Melody and chords are original. */
    function makeSunny() {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const BEAT = 60 / 126;
      const m = n => 440 * Math.pow(2, (n - 69) / 12);
      // 16 bars of 3 beats: [bass root, chord] (F major)
      const F = [53, [65, 69, 72]], CE = [52, [64, 67, 72]], DM = [50, [62, 65, 69]], BB = [46, [62, 65, 70]],
        FA = [45, [65, 69, 72]], C = [48, [64, 67, 72]], AM = [45, [64, 69, 72]], GM = [43, [62, 67, 70]];
      const BARS = [F, CE, DM, BB, FA, BB, C, C, DM, AM, BB, F, GM, C, F, F];
      // the tune: [note, beats]
      const TUNE = [
        [72, 1], [77, 1], [81, 1], [79, 2], [76, 1], [77, 1], [74, 1], [77, 1], [82, 1.5], [81, .5], [77, 1],
        [72, 1], [77, 1], [81, 1], [82, 2], [81, 1], [79, 1], [76, 1], [72, 1], [74, 1.5], [76, .5], [79, 1],
        [81, 1], [77, 1], [74, 1], [76, 1], [72, 1], [76, 1], [77, 1], [79, 1], [82, 1], [81, 2], [77, 1],
        [79, 1], [82, 1], [79, 1], [76, 1], [79, 1], [84, 1], [81, 1.5], [79, .5], [77, 1], [77, 3]
      ];
      // how each 16-bar round is dressed: tune instrument, strings, shaker, second marimba
      const ROUNDS = [
        { tune: null, strings: false, shaker: false, second: false },
        { tune: 'xylo', strings: false, shaker: false, second: false },
        { tune: 'xylo', strings: true, shaker: true, second: false },
        { tune: 'xylo8', strings: true, shaker: true, second: true },
        { tune: 'mar', strings: true, shaker: false, second: false }
      ];

      const rev = ac.createConvolver();
      const ir = ac.createBuffer(2, ac.sampleRate * 2.2, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = ir.getChannelData(ch);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3.2);
      }
      rev.buffer = ir;
      const dry = ac.createGain(); dry.gain.value = 0.8;
      const wet = ac.createGain(); wet.gain.value = 0.3;
      const comp = ac.createDynamicsCompressor();
      const master = ac.createGain(); master.gain.value = 0.0001;
      dry.connect(comp); rev.connect(wet).connect(comp); comp.connect(master).connect(ac.destination);
      master.gain.exponentialRampToValueAtTime(Math.max(0.0001, state.volume * 2.0), ac.currentTime + 2);
      const noise = ac.createBuffer(1, ac.sampleRate * 0.2, ac.sampleRate);
      { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

      function out(node, pan, wetOnly) {
        const p = ac.createStereoPanner ? ac.createStereoPanner() : null;
        const o = p ? (p.pan.value = pan, node.connect(p), p) : node;
        if (!wetOnly) o.connect(dry);
        o.connect(rev);
      }
      function mallet(freq, t, vol, pan, len, bright) {
        const env = ac.createGain(), env2 = ac.createGain();
        const o1 = ac.createOscillator(); o1.type = 'sine'; o1.frequency.value = freq;
        const o2 = ac.createOscillator(); o2.type = 'sine'; o2.frequency.value = freq * (bright ? 3 : 4);
        o1.connect(env); o2.connect(env2); env2.connect(env); out(env, pan);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(vol, t + 0.005);
        env.gain.exponentialRampToValueAtTime(0.0001, t + len);
        env2.gain.setValueAtTime(bright ? 0.5 : 0.35, t); env2.gain.exponentialRampToValueAtTime(0.001, t + (bright ? 0.12 : 0.08));
        o1.start(t); o2.start(t); o1.stop(t + len + 0.05); o2.stop(t + len + 0.05);
      }
      function strings(notes, t, dur, vol) {
        const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100; lp.Q.value = 0.4;
        const env = ac.createGain(); lp.connect(env); out(env, 0, false);
        notes.forEach((n, i) => [-6, 6].forEach(c => {
          const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = m(n); o.detune.value = c + i;
          o.connect(lp); o.start(t); o.stop(t + dur + 1.6);
        }));
        env.gain.setValueAtTime(0.0001, t);
        env.gain.linearRampToValueAtTime(vol, t + Math.min(1.2, dur * 0.4));
        env.gain.setValueAtTime(vol, t + dur * 0.8);
        env.gain.linearRampToValueAtTime(0.0001, t + dur + 1.4);
      }
      function shaker(t, vol) {
        const src = ac.createBufferSource(); src.buffer = noise;
        const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 6500;
        const env = ac.createGain(); src.connect(hp).connect(env); out(env, 0.3);
        env.gain.setValueAtTime(0.0001, t);
        env.gain.exponentialRampToValueAtTime(vol, t + 0.01);
        env.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        src.start(t); src.stop(t + 0.12);
      }

      function roundEvents(r) {
        const R = ROUNDS[r % ROUNDS.length], ev = [];
        BARS.forEach(([root, ch], bar) => {
          const b0 = bar * 3;
          ev.push({ k: 'bass', n: root, b: b0, v: 0.2 });
          if (r % ROUNDS.length !== 0 || bar >= 4) ev.push({ k: 'bass', n: root + 12, b: b0 + 2, v: 0.09 });
          // broken chords in quavers: low, top, middle, top, low+octave, top
          const pat = [ch[0], ch[2], ch[1], ch[2], ch[0] + 12, ch[2]];
          pat.forEach((n, i) => ev.push({ k: 'mar', n, b: b0 + i * 0.5, v: i === 0 ? 0.1 : i % 2 ? 0.06 : 0.08 }));
          if (R.second) ev.push({ k: 'mar2', n: ch[1] + 12, b: b0 + 1, v: 0.06 }, { k: 'mar2', n: ch[2] + 12, b: b0 + 2, v: 0.05 });
          if (R.strings && bar % 2 === 0) ev.push({ k: 'str', ch: [root + 12, ...ch], b: b0, d: 6, v: 0.022 });
          if (R.shaker) for (let i = 0; i < 6; i++) ev.push({ k: 'shk', b: b0 + i * 0.5, v: i % 2 ? 0.02 : 0.035 });
        });
        if (R.tune) {
          let b = 0;
          TUNE.forEach(([n, d]) => {
            if (n) {
              if (R.tune === 'mar') ev.push({ k: 'lead', n: n - 12, b, v: 0.11 });
              else ev.push({ k: 'xylo', n, b, v: 0.075 });
              if (R.tune === 'xylo8') ev.push({ k: 'xylo', n: n + 12, b, v: 0.03 });
            }
            b += d;
          });
        }
        return ev.sort((a, b) => a.b - b.b);
      }

      const ROUND = 48 * BEAT;
      let round = 0, roundStart = ac.currentTime + 0.3, queue = roundEvents(0), qi = 0;
      const timer = setInterval(() => {
        const horizon = ac.currentTime + 0.6;
        for (;;) {
          if (qi >= queue.length) { round++; roundStart += ROUND; queue = roundEvents(round); qi = 0; }
          const e = queue[qi], t = roundStart + e.b * BEAT;
          if (t > horizon) break;
          if (t >= ac.currentTime - 0.05) {
            if (e.k === 'xylo') mallet(m(e.n), t, e.v, 0.3, 0.5, true);
            else if (e.k === 'lead') mallet(m(e.n), t, e.v, 0.15, 0.9, false);
            else if (e.k === 'bass') mallet(m(e.n), t, e.v, -0.1, 1.1, false);
            else if (e.k === 'mar2') mallet(m(e.n), t, e.v, 0.35, 0.5, false);
            else if (e.k === 'str') strings(e.ch, t, e.d * BEAT, e.v);
            else if (e.k === 'shk') shaker(t, e.v);
            else mallet(m(e.n), t, e.v, -0.3, 0.45, false);
          }
          qi++;
        }
      }, 100);

      return {
        setVolume(v) { master.gain.setTargetAtTime(Math.max(0.0001, v * 2.0), ac.currentTime, 0.1); },
        stop() {
          clearInterval(timer);
          master.gain.setTargetAtTime(0.0001, ac.currentTime, 0.4);
          setTimeout(() => ac.close(), 1500);
        }
      };
    }

    /* ---------- Playing ---------- */
    function stopAll() {
      if (gen) { gen.stop(); gen = null; }
      audio.pause();
      playing = false; playBtn.textContent = '▶';
    }
    async function play(sel) {
      stopAll();
      state.sel = sel; ctx.save(); list.value = sel;
      const [k, v] = sel.split(':');
      if (k === 'g') {
        gen = v === 'canon' ? makeCanon() : v === 'marimba' ? makeMarimba() : v === 'sunny' ? makeSunny() : v === 'gassen' ? makeMarimba(true) : v === 'silent' ? makeSilentNight() : v === 'jingle' ? makeJingle() : makeGen(v);
        playing = true; playBtn.textContent = '⏸'; setNow('♪ ' + BUILT_IN[v]);
        return;
      }
      if (objectUrl) { URL.revokeObjectURL(objectUrl); objectUrl = null; }
      if (k === 'f') {
        const f = state.files[v];
        let blob = null;
        try { blob = await CB.files.get(f.key); } catch (e) { console.error(e); }
        if (!alive) return;
        if (!blob) { ctx.toast('That file is no longer stored. Please add it again.'); return; }
        objectUrl = URL.createObjectURL(blob);
        audio.src = objectUrl; audio.loop = state.files.length === 1;
      } else {
        audio.src = state.streams[v].url; audio.loop = false;
      }
      setNow('Loading…');
      audio.play().catch(() => {});
    }

    audio.addEventListener('playing', () => { playing = true; playBtn.textContent = '⏸'; setNow('♪ ' + label(state.sel)); });
    audio.addEventListener('pause', () => { if (!gen) { playing = false; playBtn.textContent = '▶'; } });
    audio.addEventListener('ended', () => {
      // several of your files: play them one after another, round and round
      const [k, v] = state.sel.split(':');
      if (k === 'f' && state.files.length > 1) play('f:' + ((+v + 1) % state.files.length));
    });
    audio.addEventListener('error', () => {
      if (!audio.getAttribute('src') || gen) return;
      playing = false; playBtn.textContent = '▶';
      setNow('Could not play this. For links, use a direct audio stream.');
    });

    vol.addEventListener('input', () => {
      state.volume = +vol.value; audio.volume = state.volume;
      if (gen) gen.setVolume(state.volume);
      ctx.save();
    });
    list.addEventListener('change', () => play(list.value));

    fileInput.addEventListener('change', async () => {
      const chosen = [...fileInput.files]; fileInput.value = '';
      if (!chosen.length) return;
      let added = 0;
      for (const f of chosen) {
        const key = 'audio-' + CB.store.uid();
        try { await CB.files.put(key, f); } catch (e) { ctx.toast('Could not store ' + f.name + ' (browser storage may be full).'); continue; }
        state.files.push({ name: f.name.replace(/\.[^.]+$/, ''), key });
        added++;
      }
      if (!added) return;
      ctx.save(); renderList();
      play('f:' + (state.files.length - added));
      ctx.toast(added === 1 ? 'Sound added to this class.' : added + ' sounds added to this class.');
    });

    body.addEventListener('click', async e => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'play') {
        if (playing) { stopAll(); setNow('Paused: ' + label(state.sel)); }
        else play(state.sel);
      } else if (a === 'add') {
        const url = prompt('Paste the stream or audio link (it usually ends in .mp3, .aac, .m3u8 or /stream):');
        if (!url || !url.trim()) return;
        const name = prompt('Give it a name:', 'Calm music') || 'Stream';
        state.streams.push({ name: name.trim(), url: url.trim() });
        ctx.save(); renderList(); play('s:' + (state.streams.length - 1));
      } else if (a === 'remove') {
        const [k, v] = state.sel.split(':');
        if (k === 'g') { ctx.toast('Built-in sounds can\'t be removed.'); return; }
        const item = k === 'f' ? state.files[v] : state.streams[v];
        if (!item || !confirm(`Remove "${item.name}" from this class?`)) return;
        stopAll(); setNow('Nothing playing');
        if (k === 'f') { try { await CB.files.del(item.key); } catch (err) {} state.files.splice(+v, 1); }
        else state.streams.splice(+v, 1);
        state.sel = 'g:ocean'; ctx.save(); renderList();
      }
    });

    renderList();
    setNow('Ready: ' + label(state.sel));

    return {
      destroy() {
        alive = false; stopAll();
        audio.removeAttribute('src'); audio.load();
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      }
    };
  }
});
