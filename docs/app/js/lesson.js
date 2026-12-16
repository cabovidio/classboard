/* Lesson timings shared by the Clock and the Lesson bar, so both always agree.
   - The lesson comes from the timetable if this class is on now, otherwise from the
     Starts / Bell times typed into the widget's settings.
   - "Out by": Auto = 3 min before the bell if another lesson follows straight away,
     at the bell if a break, lunch or the end of the day follows (or there's no timetable).
   - Red (pack-up) starts "Packing" minutes before Out by; orange warms up "Warm up" minutes before that.
   - Test mode: a fake clock that plays one lesson in about a minute
     (20 s for the main part, 40 s from the warm-up to just after the bell). */
CB.lesson = (function () {
  const at = (hm, base) => { const [h, m] = hm.split(':').map(Number); const x = new Date(base); x.setHours(h, m, 0, 0); return x.getTime(); };
  const FAST = 20000, SLOW = 40000;

  function defaults(state) {
    if (state.v !== 3) { state.warn = 10; state.packMins = 2; state.leave = 'auto'; delete state.pack; delete state.door; state.v = 3; }
  }
  function find(state, n) {
    const tt = CB.timetable && CB.timetable.lessonFor && CB.timetable.lessonFor(CB.store.data.currentId);
    if (tt) return { start: at(tt.start, n), end: at(tt.end, n), fromTT: true, straightOn: tt.straightOn };
    if (!state.end) return null;
    const end = at(state.end, n);
    let start = state.start ? at(state.start, n) : end - 60 * 60000;
    if (start >= end) start = end - 60 * 60000;
    return { start, end, fromTT: false };
  }
  function leaveMins(state, L) {
    if (state.leave !== 'auto') return +state.leave;
    return L && L.straightOn ? 3 : 0;
  }
  // the key moments of a lesson
  function points(state, L) {
    const leaveAt = L.end - leaveMins(state, L) * 60000;
    const packAt = leaveAt - state.packMins * 60000;
    const warnFrom = packAt - state.warn * 60000;
    return { leaveAt, packAt, warnFrom };
  }
  // where we are: phase is before | teach | warm | pack | gone | over
  function where(state, L, n) {
    const P = points(state, L);
    let phase;
    if (n < L.start) phase = 'before';
    else if (n < P.warnFrom) phase = 'teach';
    else if (n < P.packAt) phase = 'warm';
    else if (n < P.leaveAt) phase = 'pack';
    else if (n < L.end) phase = 'gone';
    else if (n < L.end + 5 * 60000) phase = 'over';
    else phase = 'none';
    const warmP = phase === 'warm' ? (n - P.warnFrom) / (P.packAt - P.warnFrom) : (phase === 'teach' || phase === 'before' ? 0 : 1);
    const left = Math.max(0, Math.min(1, (P.packAt - n) / (P.packAt - L.start)));   // share of teaching time left
    return Object.assign({ phase, warmP, left }, P);
  }
  function makeTest(state, L) {
    const n = Date.now();
    if (!L || L.end - L.start < 10 * 60000) L = { start: at('09:00', n), end: at('10:00', n) };   // nothing set: pretend 9:00–10:00
    const a = Math.max(L.start, L.end - (leaveMins(state, L) + state.packMins + state.warn + 1) * 60000);
    return { lesson: L, real0: n, a, until: L.end + 30000 };
  }
  function testNow(test) {
    const r = Date.now() - test.real0, L = test.lesson;
    if (r < FAST) return L.start + (test.a - L.start) * (r / FAST);
    return test.a + (test.until - test.a) * Math.min(1, (r - FAST) / SLOW);
  }
  const testOver = test => Date.now() - test.real0 >= FAST + SLOW + 1500;

  return { at, defaults, find, leaveMins, points, where, makeTest, testNow, testOver };
})();
