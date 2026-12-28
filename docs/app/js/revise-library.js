/* Did you know?: How to revise. Drawn cards about memory, and why marks get lost.
   Built in, because it suits every subject. long: true gives the labelled-parts layout; btn is the reveal
   button's label; ask: true makes it say Answer. */
(function () {
  const TOPIC = 'How to revise';
  const svg = inner => `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" font-family="system-ui, sans-serif"><rect width="400" height="300" fill="#fff"/>
    <defs><marker id="rv-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#475569"/></marker>
    <marker id="rv-g" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#15803d"/></marker></defs>${inner}</svg>`;
  const t = (x, y, size, txt, opt) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${(opt && opt.a) || 'middle'}" font-weight="${(opt && opt.w) || 700}" fill="${(opt && opt.c) || '#1f2937'}">${txt}</text>`;

  function memory(r) {
    let s = `<rect x="14" y="80" width="118" height="140" rx="12" fill="#fff7ed" stroke="#ea580c" stroke-width="2.5"/>` + t(73, 104, 17, 'Short-term') + t(73, 208, 14, 'about 4 things', { w: 600 });
    for (let i = 0; i < 4; i++) s += `<rect x="${30 + (i % 2) * 46}" y="${116 + Math.floor(i / 2) * 38}" width="40" height="32" rx="6" fill="#fdba74"/>`;
    s += `<rect x="224" y="24" width="162" height="252" rx="12" fill="#e0e7ff" stroke="#6366f1" stroke-width="2.5"/>` + t(305, 50, 17, 'Long-term') + t(305, 264, 14, 'huge', { w: 600 });
    for (let i = 0; i < 24; i++) s += `<rect x="${238 + (i % 4) * 34}" y="${64 + Math.floor(i / 4) * 30}" width="30" height="24" rx="5" fill="#a5b4fc"/>`;
    s += `<path d="M138 128 H218" stroke="#475569" stroke-width="4" marker-end="url(#rv-a)"/>` + t(178, 116, 15, 'think');
    if (r) s += `<path d="M218 176 H138" stroke="#15803d" stroke-width="6" marker-end="url(#rv-g)"/>` + t(178, 200, 15, 'remember', { c: '#15803d' }) + t(178, 217, 13, 'makes it', { c: '#15803d', w: 600 }) + t(178, 232, 13, 'stronger', { c: '#15803d', w: 600 });
    return svg(s);
  }
  function curve(r) {
    // each review starts again at the top and falls more slowly; a sketch, not data
    const X = 46, Y = 30, H = 210, W = 334;
    const fall = (x0, x1, k) => { let d = ''; for (let x = x0; x <= x1; x += 4) { const y = Y + H * 0.92 * (1 - 1 / (1 + (x - x0) * k)); d += (d ? ' L' : 'M') + x + ' ' + y.toFixed(1); } return d; };
    let s = `<path d="M${X} ${Y - 10} V${Y + H} H${X + W}" fill="none" stroke="#475569" stroke-width="3"/>` + t(X + W / 2, 284, 16, 'time') + `<g transform="rotate(-90 24 ${Y + H / 2})">` + t(24, Y + H / 2, 16, 'what you remember') + '</g>';
    s += `<path d="${fall(X, X + W, 0.045)}" fill="none" stroke="#dc2626" stroke-width="5"${r ? ' stroke-dasharray="7 7" opacity="0.6"' : ''}/>`;
    if (r) {
      [[X, 100, 0.045], [100, 190, 0.016], [190, X + W, 0.004]].forEach(([a, b, k], i) => {
        s += `<path d="${fall(a, b, k)}" fill="none" stroke="#15803d" stroke-width="5"/>`;
        if (i) s += `<path d="M${a} ${Y + H} V${Y}" stroke="#15803d" stroke-width="2" stroke-dasharray="4 4"/><circle cx="${a}" cy="${Y}" r="7" fill="#15803d"/>` + t(a, 257, 14, 'test ' + i, { c: '#15803d' });
      });
    }
    return svg(s);
  }
  function lost(r) {
    const rows = [['It never', 'went in', 'Learn it again,', 'ask for help'], ['It went in', 'and faded', 'Test yourself,', 'with gaps'], ['I knew it, but', "couldn't write it", 'Practise answers,', 'link the points']];
    return svg(rows.map((x, i) => { const y = 16 + i * 94; return `<rect x="12" y="${y}" width="166" height="78" rx="12" fill="#fff7ed" stroke="#ea580c" stroke-width="2.5"/>` + t(28, y + 48, 24, i + 1, { c: '#c2410c' }) + t(107, y + 34, 16.5, x[0]) + t(107, y + 57, 16.5, x[1]) +
      `<path d="M182 ${y + 39} H214" stroke="#475569" stroke-width="4" marker-end="url(#rv-a)"/><rect x="220" y="${y}" width="168" height="78" rx="12" fill="${r ? '#dcfce7' : '#f8fafc'}" stroke="${r ? '#16a34a' : '#94a3b8'}" stroke-width="2.5"${r ? '' : ' stroke-dasharray="7 5"'}/>` +
      (r ? t(304, y + 34, 17, x[2]) + t(304, y + 57, 17, x[3]) : t(304, y + 50, 32, '?')); }).join(''));
  }
  const C = (id, emoji, title, text, btn, parts, draw, more) => Object.assign({ id: 'r-' + id, topic: TOPIC, long: true, emoji, title, text, btn, parts, draw, why: parts.map(p => p.join(': ')).join(' ') }, more || {});

  const Q = (id, emoji, title, text, why) => ({ id, topic: TOPIC, emoji, title, text, why, ask: true });

  CB.reviseLibrary = [
    C('where-memories-go', '🧠', 'Where do memories go?', 'Short-term memory holds what you are thinking about right now. Long-term memory holds everything you know. How do you get something to stay?', '💬 Show me', [
      ['Getting it in', 'Short-term memory only holds about four new things at a time, and they soon go. Thinking about what something means helps it to stay.'],
      ['Getting it out', 'Every time you pull a memory back out, it gets stronger. So close the book and try to remember.']
    ], memory, { first: true }),
    C('forgetting-curve', '📉', 'The forgetting curve', 'You learn something today. The line shows how much of it you still remember as time goes by. What could you do to stop it falling?', '💬 Show me', [
      ['What to do', 'Test yourself, with a gap before each test. Each time, the memory fades more slowly.'],
      ['Is it real?', 'In the 1880s Hermann Ebbinghaus tested himself on made-up words. Scientists repeated it in 2015 and got a similar curve. The shape is real, but the exact numbers you see online won\'t be yours.']
    ], curve),
    C('why-did-i-lose-that-mark', '🔍', 'Why did I lose that mark?', 'Look at one mark you lost. Which of these three was it?', '💬 What do I do?', [
      ['Why it matters', 'Each one needs a different fix. Reading your notes again won\'t help if you knew it but couldn\'t write it down.'],
      ['Now you', 'Go through your test and write 1, 2 or 3 next to each lost mark. Start with the number you wrote most.']
    ], lost),
    Q('f-why-rereading-feels-like-learning', '📖', 'Why rereading feels like learning', 'In an experiment, students read a text again and again, or read it once or twice and then tested themselves. A week later, who remembered more?', 'The ones who tested themselves, by a lot. But the rereaders felt more confident! When you reread, the words look familiar, and your brain mistakes that for knowing them. So close the book and write down what you remember. If it feels harder, that\'s because it is working. (Roediger and Karpicke, 2006)'),
    Q('f-cram-or-space-it-out', '📅', 'Cram or space it out?', 'You have three hours to revise a topic. Is it better to do them all tonight, or one hour on three different days?', 'Three different days. Scientists have known this since the 1880s, and a 2006 review looked at over 300 experiments on it. When you come back to something after a gap, you have to dig it out of your memory, and that makes it stick. Cramming can help tomorrow, but it fades fast.')
  ];
})();
