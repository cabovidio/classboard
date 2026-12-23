/* Did you know? library: optical illusions (drawn here, so no image files and no copyright worries)
   and science facts that go beyond the curriculum. Your own facts and pictures are added in the widget
   and kept in the browser (they go into ⋯ Export backup).
   Each item: { id, topic, title, text, why, emoji } and for illusions draw(revealed) returning SVG
   (viewBox 0 0 400 300). auto: seconds before the reveal happens by itself (after-images). */
(function () {
  const svg = (inner, bg) => `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">${bg ? `<rect width="400" height="300" fill="${bg}"/>` : ''}${inner}</svg>`;
  const pt = (cx, cy, r, deg) => [cx + r * Math.cos(deg * Math.PI / 180), cy + r * Math.sin(deg * Math.PI / 180)];
  const f = n => n.toFixed(1);

  function annulus(cx, cy, r1, r2, a1, a2) {           // a curved "Jastrow" shape
    const [x1, y1] = pt(cx, cy, r2, a1), [x2, y2] = pt(cx, cy, r2, a2);
    const [x3, y3] = pt(cx, cy, r1, a2), [x4, y4] = pt(cx, cy, r1, a1);
    return `M${f(x1)} ${f(y1)} A${r2} ${r2} 0 0 1 ${f(x2)} ${f(y2)} L${f(x3)} ${f(y3)} A${r1} ${r1} 0 0 0 ${f(x4)} ${f(y4)} Z`;
  }
  function pacman(cx, cy, r, toward) {                  // a disc with a 60° slice cut out, facing `toward`
    const a = Math.atan2(toward[1] - cy, toward[0] - cx) * 180 / Math.PI;
    const [x1, y1] = pt(cx, cy, r, a + 30), [x2, y2] = pt(cx, cy, r, a - 30);
    return `<path d="M${cx} ${cy} L${f(x1)} ${f(y1)} A${r} ${r} 0 1 1 ${f(x2)} ${f(y2)} Z" fill="#111"/>`;
  }

  const ILLUSIONS = [
    { id: 'il-why', first: true, title: 'Why do optical illusions work?', emoji: '🧠',
      text: 'Your brain doesn\'t record the world like a camera. It takes shortcuts: it makes a quick best guess about what is out there, using rules that are usually right.',
      why: 'Seeing has to be fast: our ancestors had to spot a predator in a fraction of a second, so the brain can\'t check every detail. It fills in gaps, judges size from distance, judges brightness from the surroundings, and expects edges and shapes it has seen before. Optical illusions are pictures made to trick those rules, so they show us the shortcuts. That\'s why scientists use them to study how the brain works.' },
    { id: 'il-muller', title: 'Which line is longer?', emoji: '↔️',
      text: 'Look at the two horizontal lines. Which one is longer?',
      why: 'They are exactly the same length. The fins make the brain read the lines as edges in 3D, like the near corner of a building or the far corner of a room, and it "corrects" their size. Studies in the 1960s suggested people who grew up among few straight-edged buildings are fooled less.',
      draw: r => svg(`
        <g stroke="#1f2937" stroke-width="6" stroke-linecap="round" fill="none">
          <line x1="110" y1="90" x2="290" y2="90"/><path d="M135 66 L110 90 L135 114 M265 66 L290 90 L265 114"/>
          <line x1="110" y1="215" x2="290" y2="215"/><path d="M85 191 L110 215 L85 239 M315 191 L290 215 L315 239"/>
        </g>
        ${r ? '<g stroke="#e11d48" stroke-width="3" stroke-dasharray="8 6"><line x1="110" y1="40" x2="110" y2="265"/><line x1="290" y1="40" x2="290" y2="265"/></g>' : ''}`) },
    { id: 'il-ebbinghaus', title: 'Which orange circle is bigger?', emoji: '🟠',
      text: 'Compare the two orange circles in the middle.',
      why: 'They are the same size. The brain judges size by comparing with what is around it: next to big circles it looks small, next to small ones it looks big.',
      draw: r => {
        let s = '';
        for (let i = 0; i < 6; i++) { const [x, y] = pt(125, 150, 74, i * 60 + 30); s += `<circle cx="${f(x)}" cy="${f(y)}" r="33" fill="#94a3b8"/>`; }
        for (let i = 0; i < 8; i++) { const [x, y] = pt(312, 150, 40, i * 45); s += `<circle cx="${f(x)}" cy="${f(y)}" r="10" fill="#94a3b8"/>`; }
        return svg(`<g opacity="${r ? 0.12 : 1}">${s}</g><circle cx="125" cy="150" r="22" fill="#f97316"/><circle cx="312" cy="150" r="22" fill="#f97316"/>`, '#fff');
      } },
    { id: 'il-cafe', title: 'Are the lines sloping?', emoji: '🧱',
      text: 'Do the grey lines between the rows of tiles slope?',
      why: 'Every grey line is perfectly straight and level. Where the grey "mortar" meets offset light and dark tiles, the eye picks up tiny tilted edges, and the brain joins them into long wedges. It was noticed on the tiled wall of a café in Bristol.',
      draw: r => {
        // black and white tiles 30 wide, each row shifted by a third of a tile, grey mortar between rows
        let s = ''; const off = [0, 10, 20, 10, 0, 10, 20, 10];
        for (let row = 0; row < 8; row++) {
          const y = 22 + row * 32;
          for (let i = -1; i < 7; i++) s += `<rect x="${20 + i * 60 + off[row]}" y="${y}" width="30" height="30" fill="#111"/>`;
          s += `<rect x="20" y="${y + 30}" width="360" height="2" fill="#888"/>`;
        }
        const lines = r ? [0, 1, 2, 3, 4, 5, 6].map(i => `<line x1="20" x2="380" y1="${53 + i * 32}" y2="${53 + i * 32}" stroke="#e11d48" stroke-width="2"/>`).join('') : '';
        return svg(`<svg x="20" y="22" width="360" height="256" viewBox="20 22 360 256" overflow="hidden">${s}</svg><rect x="20" y="22" width="360" height="256" fill="none" stroke="#888" stroke-width="2"/>${lines}`, '#fff');
      } },
    { id: 'il-hermann', title: 'Grey dots that aren\'t there', emoji: '⬛',
      text: 'Look at the white crossings. Can you see grey dots? Now look straight at one.',
      why: 'There are no grey dots. The classic explanation: cells in the retina compare the light they get with their neighbours. At a crossing there is more white around, which "turns down" the signal, so it looks greyer. The dot you look straight at disappears because the centre of your eye sees in finer detail.',
      draw: () => {
        let s = '';
        for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) s += `<rect x="${22 + i * 62}" y="${22 + j * 66}" width="50" height="54" fill="#111"/>`;
        return svg(s, '#fff');
      } },
    { id: 'il-scintillating', title: 'Flickering dots', emoji: '✨',
      text: 'Move your eyes around the grid. What happens to the white dots?',
      why: 'Dark dots seem to flash inside the white dots, but they are all plain white. This "scintillating grid" was discovered in 1994 and scientists still don\'t fully agree why it happens.',
      draw: () => {
        let s = '';
        for (let i = 0; i < 7; i++) s += `<rect x="${12 + i * 62}" y="0" width="10" height="300" fill="#808080"/>`;
        for (let j = 0; j < 5; j++) s += `<rect x="0" y="${16 + j * 66}" width="400" height="10" fill="#808080"/>`;
        for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) s += `<circle cx="${17 + i * 62}" cy="${21 + j * 66}" r="7" fill="#fff"/>`;
        return svg(s, '#000');
      } },
    { id: 'il-kanizsa', title: 'Can you see a triangle?', emoji: '🔺',
      text: 'Can you see a bright white triangle? Can you see its edges?',
      why: 'There is no triangle: only three discs with a slice cut out. The brain expects things in front to hide things behind, so it invents the edges of a shape covering the discs. These are called illusory contours.',
      draw: r => {
        const c = [200, 163], V = [[200, 60], [110, 215], [290, 215]];
        return svg(V.map(v => pacman(v[0], v[1], 34, c)).join('') +
          (r ? `<polygon points="${V.map(v => v.join(',')).join(' ')}" fill="none" stroke="#e11d48" stroke-width="2" stroke-dasharray="7 6"/>` : ''), '#fff');
      } },
    { id: 'il-ponzo', title: 'Which yellow bar is longer?', emoji: '🛤️',
      text: 'Compare the two yellow bars on the railway.',
      why: 'They are the same length. The lines meeting in the distance tell the brain the top bar is further away, so it scales it up, the same way it keeps a far-away car looking car-sized.',
      draw: r => {
        let ties = '';
        for (let i = 0; i < 9; i++) { const t = i / 8, y = 285 - t * 260, half = 90 - t * 62; ties += `<line x1="${f(200 - half)}" x2="${f(200 + half)}" y1="${f(y)}" y2="${f(y)}" stroke="#a8a29e" stroke-width="${f(6 - t * 4)}"/>`; }
        const rails = `<line x1="110" y1="290" x2="182" y2="20" stroke="#57534e" stroke-width="5"/><line x1="290" y1="290" x2="218" y2="20" stroke="#57534e" stroke-width="5"/>`;
        return svg(`<g opacity="${r ? 0.1 : 1}">${ties}${rails}</g><rect x="160" y="74" width="80" height="12" rx="3" fill="#eab308"/><rect x="160" y="232" width="80" height="12" rx="3" fill="#eab308"/>`, '#fff');
      } },
    { id: 'il-contrast', title: 'Which square is darker?', emoji: '🔲',
      text: 'Which of the two grey squares is darker?',
      why: 'They are exactly the same grey. The brain judges brightness against the surroundings, which helps us see an object\'s real colour whether it is in sunshine or in shade.',
      draw: r => svg(`<defs><linearGradient id="cg" x1="0" x2="1"><stop offset="0" stop-color="#0b0b0b"/><stop offset="1" stop-color="#f5f5f5"/></linearGradient></defs>
        <rect width="400" height="300" fill="url(#cg)"/>
        ${r ? '<rect x="80" y="135" width="240" height="30" fill="#808080"/>' : ''}
        <rect x="50" y="110" width="80" height="80" fill="#808080"/><rect x="270" y="110" width="80" height="80" fill="#808080"/>`) },
    { id: 'il-zollner', title: 'Are the long lines parallel?', emoji: '📏',
      text: 'Are the long black lines parallel, or do they tilt towards each other?',
      why: 'They are perfectly parallel. The short slanted lines change how the brain judges the angle of the long ones, pushing them apart and together.',
      draw: r => {
        // long lines at 45°, short lines on them alternately horizontal and vertical
        let s = '';
        for (let i = -4; i <= 4; i++) {
          const y = 150 + i * 46; s += `<line x1="-60" x2="460" y1="${y}" y2="${y}" stroke="#111" stroke-width="4"/>`;
          if (!r) for (let x = -50; x < 460; x += 20) { const d = i % 2 ? 9 : -9; s += `<line x1="${x - 9}" x2="${x + 9}" y1="${y - d}" y2="${y + d}" stroke="#111" stroke-width="2.5"/>`; }
        }
        return svg(`<clipPath id="zc"><rect width="400" height="300"/></clipPath><g clip-path="url(#zc)"><g transform="rotate(45 200 150)">${s}</g></g>`, '#fff');
      } },
    { id: 'il-after', title: 'Colours that aren\'t there', emoji: '👁️', auto: 20,
      text: 'Stare at the black dot without moving your eyes. The picture changes by itself in 20 seconds: keep looking at the dot.',
      why: 'You saw red, green and blue stripes on a plain white background. The cells in your eye that detect cyan, magenta and yellow light got tired; on white, the rested ones respond more, so you see the opposite colours. This is an after-image.',
      draw: r => r ? svg('<circle cx="200" cy="150" r="5" fill="#000"/>', '#fff') :
        svg('<rect x="0" width="134" height="300" fill="#00e5ff"/><rect x="134" width="133" height="300" fill="#ff2bd6"/><rect x="267" width="133" height="300" fill="#ffe600"/><circle cx="200" cy="150" r="5" fill="#000"/>') },
    { id: 'il-necker', title: 'Which way does the cube face?', emoji: '🧊',
      text: 'Is the blue face at the front or at the back? Keep looking: does it flip?',
      why: 'Both are right. A line drawing has no clues about depth, so the brain switches between two equally good 3D shapes. You can learn to flip it on purpose.',
      draw: r => svg(`${r ? '<polygon points="120,110 240,110 240,230 120,230" fill="#93c5fd" opacity="0.6"/>' : ''}
        <g stroke="#1f2937" stroke-width="4" fill="none" stroke-linejoin="round">
          <rect x="120" y="110" width="120" height="120"/><rect x="170" y="60" width="120" height="120"/>
          <line x1="120" y1="110" x2="170" y2="60"/><line x1="240" y1="110" x2="290" y2="60"/><line x1="120" y1="230" x2="170" y2="180"/><line x1="240" y1="230" x2="290" y2="180"/>
        </g>${r ? '' : '<polygon points="120,110 240,110 240,230 120,230" fill="#3b82f6" opacity="0.18"/>'}`, '#fff') },
    { id: 'il-jastrow', title: 'Which shape is bigger?', emoji: '🌈',
      text: 'Which of the two curved shapes is bigger?',
      why: 'They are identical. The brain compares the short inner edge of the top shape with the long outer edge of the one below it, right next to each other.',
      draw: r => {
        const top = annulus(200, 330, 170, 240, -118, -62), bottom = annulus(200, 420, 170, 240, -118, -62);
        return svg(`<path d="${top}" fill="#ef4444"/><path d="${bottom}" fill="#3b82f6"/>` +
          (r ? `<path d="${top}" transform="translate(0 90)" fill="none" stroke="#111" stroke-width="3" stroke-dasharray="8 6"/>` : ''), '#fff');
      } }
  ].map(x => Object.assign({ topic: 'Optical illusions' }, x));

  const F = (topic, emoji, title, text, why) => ({ topic, emoji, title, text, why });
  const FACTS = [
    Object.assign(F('Human body', '🔭', 'Why are huge and tiny things so hard to imagine?', 'Our brains evolved to understand things about our own size: things we can throw, catch, eat or run away from, over distances we can walk and times we can wait.',
      'Nothing in our ancestors\' lives was a billion kilometres away or a millionth of a metre across, so we never needed a feel for it. A million and a billion both just feel "huge", yet a million seconds is about 11 days and a billion seconds is about 32 years. Science lets us measure and calculate far beyond this "middle world" (the biologist Richard Dawkins\' name for it), even where our imagination can\'t follow.'), { first: true }),
    // Space
    F('Space', '🪐', 'A day on Venus is longer than its year', 'Venus takes about 243 Earth days to spin once, but only about 225 days to go round the Sun.', 'Venus spins very slowly, and backwards compared with most planets. Its thick atmosphere and the Sun\'s pull may have slowed it down over billions of years.'),
    F('Space', '🌟', 'A teaspoon of neutron star', 'A teaspoon of material from a neutron star would weigh billions of tonnes.', 'A neutron star is the crushed core of a giant star that exploded: more mass than the Sun squeezed into a ball about 20 km across, as dense as an atom\'s nucleus.'),
    F('Space', '☀️', 'You see the Sun as it was 8 minutes ago', 'Sunlight takes about 8 minutes 20 seconds to reach us.', 'The Sun is about 150 million km away and light travels at about 300 000 km per second. If the Sun vanished, we wouldn\'t know for 8 minutes.'),
    F('Space', '👣', 'Footprints on the Moon', 'The astronauts\' footprints on the Moon could last for millions of years.', 'The Moon has no air, wind or rain to wear them away. Only tiny meteorites slowly churn the dust.'),
    F('Space', '🪐', 'Saturn is less dense than water', 'On average, Saturn is less dense than water.', 'Saturn is mostly hydrogen and helium, the two lightest elements. (There is no bath big enough to test whether it floats.)'),
    F('Space', '🌙', 'The Moon is drifting away', 'The Moon moves about 3.8 cm further from Earth every year.', 'The Moon\'s pull raises tides; the tides drag on the spinning Earth and pass a little energy to the Moon, nudging it outwards. Scientists measure it by bouncing lasers off mirrors the astronauts left there.'),
    // Physics
    F('Physics', '⚡', 'Lightning is hotter than the Sun\'s surface', 'A lightning bolt can heat the air to around 30 000 °C, about five times hotter than the surface of the Sun.', 'A huge current flows through a channel of air only a few centimetres wide in a fraction of a second. The air expands so fast that it makes the shock wave we hear as thunder.'),
    F('Physics', '🧊', 'Humanity in a sugar cube', 'If you removed all the empty space from the atoms of every person on Earth, everyone would fit into something about the size of a sugar cube.', 'An atom is almost all empty space: if the nucleus were the size of a pea, the atom would be the size of a football stadium.'),
    F('Physics', '🛰️', 'GPS needs Einstein', 'The clocks on GPS satellites run about 38 microseconds a day fast compared with clocks on the ground.', 'Einstein\'s relativity: clocks tick faster where gravity is weaker and slower when they move fast. Without correcting for it, GPS positions would drift by kilometres every day.'),
    F('Physics', '🌈', 'Rainbows are circles', 'A rainbow is really a full circle. From the ground, the Earth hides the bottom part.', 'Each colour comes back from raindrops at a fixed angle (about 42° for red) around the point opposite the Sun. From a plane you can sometimes see the whole circle.'),
    F('Physics', '🍌', 'Bananas are slightly radioactive', 'Bananas contain a tiny amount of radioactive potassium-40.', 'A small fraction of all natural potassium is radioactive. Your own body contains it too; the dose from a banana is far too small to matter.'),
    // Chemistry
    F('Chemistry', '🥄', 'A metal that melts in your hand', 'Gallium is a metal that melts at about 30 °C, so it melts in your hand.', 'Its atoms are held together loosely for a metal. A gallium spoon would melt in a cup of tea.'),
    F('Chemistry', '☀️', 'Found on the Sun before the Earth', 'Helium was discovered in the Sun\'s light in 1868, almost 30 years before it was found on Earth.', 'Each element gives out light of particular colours. Astronomers saw a yellow line in sunlight that matched no known element, and named it after Helios, the Greek Sun god.'),
    F('Chemistry', '💎', 'Diamonds can burn', 'Diamond is pure carbon, so in a very hot fire it burns, making carbon dioxide.', 'Diamond and the graphite in a pencil are both carbon; only the way the atoms are arranged is different.'),
    F('Chemistry', '🌧️', 'The smell of rain', 'The smell after rain is called petrichor. Part of it is geosmin, made by bacteria in the soil.', 'Our noses are extremely sensitive to geosmin: we can smell a tiny drop of it mixed into an Olympic swimming pool.'),
    F('Chemistry', '🧲', 'Liquid oxygen is blue and magnetic', 'Liquid oxygen is pale blue, and it sticks between the poles of a strong magnet.', 'Oxygen molecules have unpaired electrons, which make them attracted to magnets. Nitrogen doesn\'t, so liquid nitrogen just pours past.'),
    F('Chemistry', '🪙', 'Gold you can see through', 'Gold can be beaten into leaf so thin that light shines through it, looking green.', 'Gold is the most malleable metal. One gram can be beaten into a sheet of about one square metre.'),
    // Biology
    F('Biology', '🐻', 'Animals that survived space', 'Tardigrades (water bears) survived 10 days in open space in 2007.', 'They can dry out and shut down almost completely, protecting their cells until conditions improve.'),
    F('Biology', '🐙', 'Three hearts and blue blood', 'An octopus has three hearts and blue blood.', 'Its blood carries oxygen with a copper-based molecule (haemocyanin) instead of iron-based haemoglobin, which works better in cold water low in oxygen.'),
    F('Biology', '🍓', 'Bananas are berries, strawberries aren\'t', 'To a botanist, bananas, grapes and tomatoes are berries; strawberries and raspberries are not.', 'A berry grows from one flower with one ovary and has its seeds inside. A strawberry\'s "seeds" are on the outside, and each one is actually a tiny fruit.'),
    F('Biology', '🪼', 'The jellyfish that can turn back time', 'The jellyfish Turritopsis dohrnii can turn back into its young polyp stage when it is stressed or injured.', 'Its cells can change into other types of cells. In theory it can repeat this again and again, although in the sea most are still eaten or killed by disease.'),
    F('Biology', '🦎', 'Regrowing body parts', 'Axolotls can regrow lost legs, and even parts of their heart and spinal cord.', 'Cells at the wound become like young cells again and rebuild the missing part. Scientists study them to learn about healing in humans.'),
    F('Biology', '🍄', 'A fungus that controls ants', 'A fungus in rainforests makes infected ants climb a plant and clamp onto a leaf before they die.', 'The fungus grows through the ant\'s body. From that high spot its spores fall onto more ants below.'),
    // Human body
    F('Human body', '📏', 'You\'re taller in the morning', 'You are about 1 cm taller when you wake up than when you go to bed.', 'The soft discs between the bones of your spine get squashed during the day and spread out again while you lie down.'),
    F('Human body', '🦠', 'Half bacteria?', 'Your body contains roughly as many bacteria as human cells.', 'A 2016 estimate: about 38 trillion bacteria and 30 trillion human cells, most of the bacteria in the gut. Bacteria are much smaller, so they only weigh about 0.2 kg.'),
    F('Human body', '🫄', 'A new stomach lining every few days', 'The cells lining your stomach are replaced every few days.', 'They live in strong acid. Mucus protects them, but they still wear out quickly and are constantly replaced.'),
    F('Human body', '🙈', 'You have a blind spot', 'Each eye has a blind spot where you can\'t see anything, and you never notice it.', 'It\'s where the nerve leaves the eye, so there are no light-detecting cells there. Your brain fills in the gap. Try it: draw a cross and a dot 8 cm apart, close your left eye, look at the cross and move the paper closer until the dot vanishes.'),
    F('Human body', '🐒', 'Goosebumps are left from fur', 'Goosebumps are tiny muscles pulling your hairs upright.', 'In furry animals, raised fur traps warm air or makes them look bigger to an enemy. We have kept the reflex but lost most of the fur.'),
    // Earth
    F('Earth', '🌋', 'Is Everest really the tallest?', 'Everest is the highest mountain above sea level, at about 8 849 m. But measured from its base on the sea floor, Mauna Kea in Hawaii is about 10 200 m tall. And the summit of Chimborazo in Ecuador is the point on Earth furthest from the centre of the Earth.', 'It depends on what you measure. Most of Mauna Kea is under the sea. Chimborazo is only about 6 263 m above sea level, but it is almost on the equator, where the Earth bulges outwards because it spins. That puts its summit about 2 km further from the Earth\'s centre than Everest\'s.'),
    F('Earth', '⏱️', 'Days are getting longer', 'Earth\'s day gets about 2 milliseconds longer every century.', 'The tides act like a brake on the spinning Earth. Near the end of the dinosaurs, 70 million years ago, a day was about half an hour shorter.'),
    F('Earth', '🧊', 'The largest desert is cold', 'Antarctica is the largest desert on Earth.', 'A desert is a place with very little rain or snow, not necessarily hot. Parts of Antarctica have had no rain or snow for a very long time.')
  ];

  // ids from the titles, so adding facts later doesn't mix up which ones a class has seen
  const slug = t => 'f-' + t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  CB.factsLibrary = ILLUSIONS.concat(FACTS.map(x => Object.assign({ id: slug(x.title) }, x)));
})();
