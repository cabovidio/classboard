/* Help for each widget: the ? button on a widget's top bar opens this.
   CB.help[type] = { what, how: [...], more: [...], tips: [...] } (HTML allowed). */
CB.help = {
  main: {
    what: 'Your lesson display in one place: the visualiser (document camera), the iPad or another window, your slides and a ✏️ whiteboard (with graph paper), each on its own tab. Every tab stays live in the background, so switching is instant.',
    how: [
      'Click a tab along the top, or press <kbd>1</kbd>, <kbd>2</kbd>, <kbd>3</kbd>… to switch. The number keys also work when it is big.',
      'It always opens on the <b>Slides</b> tab, ready for the starter (DINT).',
      'The camera only starts when you pick the Visualiser tab (or press <b>📷 Start the visualiser</b>), so opening ClassBoard never switches the camera on by itself.',
      'Press <b>⤢</b> on the top bar to make it fill the board. Backspace takes it back.'
    ],
    more: [
      '<b>＋</b> on the tab bar adds another tab, for example a second slide deck; <b>✕</b> on a tab removes it.',
      'Each tab has its own controls: see the help for Visualiser, Screen share and Slides below.',
      'Each class remembers its own tabs, links and camera.'
    ],
    tips: ['Slides stuck after playing a video? Press <kbd>U</kbd> (Unstick) or use ⋯ → ⟲ Unstick in the bottom-right corner of the slides.', 'After clicking on the slides, the keyboard belongs to Google, so <kbd>F</kbd> (full screen) doesn\'t reach ClassBoard. Use ⋯ → ⛶ Full screen, or <kbd>F11</kbd>, which always works.']
  },
  visualiser: {
    what: 'Shows a document camera (visualiser) or any webcam live on the board.',
    how: [
      'Pick the camera from the list at the bottom (point at the bottom strip of the picture to see the controls).',
      '<b>↻ Flip</b> turns the picture upside down, <b>⇋ Mirror</b> flips it left to right.',
      '<b>▣ Fill</b> switches between showing the whole picture and filling the panel.'
    ],
    more: [
      '<b>❄ Freeze</b> holds the current picture, so you can move the book away and keep talking about it.',
      '<b>📸 Save</b> saves a picture of what the camera shows.',
      'If the camera is unplugged, it says so and offers <b>Retry</b> or another camera. The chosen camera is remembered for each class.'
    ],
    tips: ['The browser asks permission the first time. Choose "Allow" (and "Remember") so it doesn\'t ask every lesson.']
  },
  screen: {
    what: 'Shows another window live, for example UxPlay or AirServer mirroring your iPad (GoodNotes), or any other program.',
    how: [
      'Press the button and choose the window to show. For privacy, the browser makes you pick it each time.',
      '<b>✂ Trim</b> cuts off empty black bars around the picture, so a portrait iPad page fills the space.',
      '<b>↻ Rotate</b> turns the picture 90° if it arrives sideways. <b>▣ Fill</b> fits or fills the panel.'
    ],
    more: [
      '<b>🔁 Change</b> picks a different window; <b>⏹ Stop</b> stops sharing.',
      'It follows the iPad when you rotate it, and warns you if the picture goes black (for example when the mirroring app closes).'
    ],
    tips: ['In GoodNotes, "Mirror Presenter Page" shows your zoom without the pupil list.']
  },
  slides: {
    what: 'Shows a presentation: Google Slides, PowerPoint on OneDrive, a YouTube video, a web page, or a PDF from your computer.',
    how: [
      'Paste the normal Google Slides share link; there is no need to publish it. The deck needs to be shared, or you need to be signed in to Google in this browser (Chrome).',
      'Move through the slides with the arrow keys or a presenter remote (click the slides once first).',
      'For PowerPoint, use OneDrive\'s File → Share → Embed link. For a PDF, choose the file; it is kept in the browser for that class.'
    ],
    more: [
      'The faint <b>⋯</b> in the bottom-right corner: ⟲ Unstick, paste a different link, choose a different PDF, clear, and (for Google decks) switch to the other Google viewer if one doesn\'t load.',
      '<b>Unstick</b> (or <kbd>U</kbd>): after clicking a YouTube video inside a slide, the keyboard is "trapped" in the video and the remote stops working. Unstick gives the control back to the slides.'
    ],
    tips: ['If Google asks you to sign in inside the slides, sign in to drive.google.com in another tab of the same browser, then reload ClassBoard.', 'Full screen while the slides have the keyboard: <kbd>F</kbd> only works after clicking ClassBoard itself, so use ⋯ → ⛶ Full screen, or <kbd>F11</kbd> (always works; press F11 again to leave).', 'With the <b>ClassBoard helper</b> installed in Chrome (see ❓ Help and shortcuts), the clicker\'s <kbd>B</kbd> (Eyes on me) and <kbd>F5</kbd> (full screen) work inside the slides too, with animations and videos as normal.']
  },
  clock: {
    what: 'The time, the date and the class name, big and clear.',
    how: [
      'Click the time to switch between 12-hour and 24-hour.',
      'Click the class name to type a lesson title for today (it clears itself when the lesson ends, or at midnight).',
      'Point at the clock for tick boxes to hide the class name or the date.',
      'A small <b>🗓️</b> in the corner means this class is in your timetable. It shows "off" or "off today" when the timetable is switched off; click it to switch the timetable on, off for today, or off.'
    ],
    more: ['Lesson timing (how long is left, pack-up time) lives in the 🌡️ Lesson bar, so the clock stays simple.']
  },
  timer: {
    what: 'A countdown timer, up to 99 minutes 59 seconds, that chimes at the end.',
    how: [
      'Click the numbers to start or pause.',
      'Point at it: <b>+</b> and <b>−</b> appear above and below each digit (or scroll the mouse wheel over a digit).',
      'Quick times (1–15 minutes), Reset and Start appear along the bottom.'
    ],
    more: [
      '+ and − also work while it is running: time is added or taken away without stopping.',
      'The numbers turn orange for the last 10 seconds. Add a second timer with Shift+click on its toolbar icon.',
      'With a presenter clicker (after clicking the timer once, or with it ⤢ big): forward starts or pauses it, back resets it.'
    ]
  },
  lessonbar: {
    what: 'A slim bar at the side of the board that empties as the lesson goes on, so everyone can see how much time is left without any numbers to distract.',
    how: [
      'With a timetable imported, it knows when each lesson starts and ends. Without one, double-click it and type the start and the bell time.',
      'It starts full and drains to empty at <b>pack-up time</b>. It warms from white to amber and orange in the last 10 minutes, then the whole bar turns red: time to pack up.',
      'Between lessons it shows your <b>next lesson</b> for this class (day, period, time) written up the bar.'
    ],
    more: [
      '<b>Coloured markers</b> (green, purple, blue) come from your lesson plan in the 🧑‍🏫 Teacher view: one where each timed part of the lesson begins. Point at one to see what it is.',
      'Double-click for settings: 🚪 <b>Out by</b> (Auto lets pupils out 3 minutes early when another lesson follows straight away, at the bell before a break), 🎒 <b>Packing</b> time (default 2 min), <b>Warm up</b> (default 10 min), and whether to show the start and pack-up times.',
      '<b>▶ Test</b> runs a pretend lesson in about a minute, so you can see the colours without waiting.',
      '<b>Markers</b>: click the bar to put a small line across it, e.g. near the top for "DINT done by here". When the bar drains past a marker it fades, so you can see at a glance if you\'re behind. Click a marker to remove it. Up to 5; they stay at the same point in every lesson of this class.',
      'When the timetable is off (or off for today), the bar has no lesson times and says so. For a one-off lesson, double-click it and type a start and bell time.',
      'Point at the bar for a tooltip with the time left. With a theme on and <b>Only at pack-up time</b> ticked (🎨 Background &amp; themes), its moving effect (snow, blossom, sunlight or leaves) appears when the bar turns red, as an end-of-lesson signal.'
    ]
  },
  stopwatch: {
    what: 'Counts up from zero, for timing an activity or an experiment.',
    how: ['<b>Start</b> / <b>Stop</b> to run and pause it, <b>Reset</b> to go back to zero.'],
    more: ['Add more than one (Shift+click its icon in ➕ More) to time several groups.']
  },
  note: {
    what: 'A sticky note for instructions, learning objectives, homework or a checklist.',
    how: [
      'Click the text to type. Click away and it is shown nicely formatted.',
      'The first line can be a bold title: click <b>Title</b> to turn it on or off.',
      '<b>Title − +</b> and <b>Text − +</b> each change only their own size; <b>⤡ Fit</b> makes everything as big as the note allows.'
    ],
    more: [
      'The list button cycles through plain text, bullet points, numbers and a <b>checklist</b> you can tick in front of the class.',
      '<b>≡</b> centres the text. The colour dots change the note colour.',
      '<b>👁 One line at a time</b>: the lines are hidden and appear one by one with Page Down or the clicker\'s forward button (back hides the last one again). Good for questions, steps or answers. The counter shows how many are showing.'
    ]
  },
  music: {
    what: 'Background music and calm sounds while pupils work. The built-in pieces and sounds are made by the browser itself: no internet and no copyright worries.',
    how: [
      'Choose a piece or sound from the list and press <b>▶</b>. Use the slider for the volume.',
      'Built-in: Gentle canon in D, Little marimba dance, Sunny day, Silent Night and Jingle Bells (music box), ocean waves, rain and a soft hum.'
    ],
    more: [
      '<b>📁 Add files</b> keeps your own audio files in the browser for this class.',
      '<b>＋ Link</b> adds an internet radio or audio stream. <b>🗑</b> removes the selected file or link.',
      'Hiding the widget (–) keeps the music playing.'
    ]
  },
  noise: {
    what: 'Listens through the laptop microphone and shows how loud the room is. Nothing is recorded or saved.',
    how: [
      '<b>🎯 Calibrate first</b>: while the class is working at a good noise level, press it. ClassBoard listens for 5 seconds and sets the scale so that noise sits just under halfway, with the "too loud" line well above it.',
      'The face and the bar change as the room gets louder. It only counts as too loud after <b>3 seconds</b> above the line, so a cough or a dropped book doesn\'t set it off.'
    ],
    more: [
      'Still too jumpy? Move <b>Sensitivity</b> to the left (less sensitive) or drag <b>Limit</b> higher. Calibrate again whenever the room or the class changes.',
      'Tick "Chime when too loud" for a gentle sound (it repeats at most every 8 seconds). The level is relative, not real decibels.'
    ]
  },
  traffic: {
    what: 'A traffic light to show the expected noise level or way of working.',
    how: ['Click a light to switch it on.', 'Point at it and press <b>⚙ Words</b> to choose a set of words: 🗣️ Voice levels, 👀 Attention, 🧪 Practical or 📝 Exam, or type your own for each light.'],
    more: ['Double-click the words under the light to change just that one. Each class keeps its own words.']
  },
  qr: {
    what: 'Makes a QR code from a link, so pupils can open it on a phone or tablet. Works offline.',
    how: ['Paste a link and press <b>Show</b>.', 'Make it big (⤢) so it scans easily from the back of the room.'],
    more: ['Useful for a homework page, a quiz, a form or an exit ticket.']
  },
  board: {
    what: 'A whiteboard to write and draw on, with graph paper, squares, lines or dots. It is a tab of the 🖥️ Main screen (press its number to switch to it), and can also be added on its own from ➕ More.',
    how: [
      'Choose a colour and a thickness, then draw with the mouse, a touchscreen or a pen.',
      '<b>✏️ Pen</b>, <b>🖍️ Highlighter</b> (see-through, for marking), <b>📏 Straight line</b> (or hold <kbd>Shift</kbd> while drawing with the pen), <b>🧽 Eraser</b> (rubs out whole lines).',
      '<b>↶ Undo</b> and <b>↷ Redo</b> (<kbd>Ctrl</kbd>+<kbd>Z</kbd> / <kbd>Ctrl</kbd>+<kbd>Y</kbd>), <b>🗑️</b> clears the page.',
      '<b>Paper</b>: plain, chalkboard, squares, graph paper (1 mm, 5 mm and 1 cm lines), graph paper with axes (one quadrant or four), lined or dots. Each page keeps its own paper.'
    ],
    more: [
      '<b>▶</b> goes to the next page, or starts a new one; <b>◀</b> goes back. Each class keeps its own pages.',
      '<b>Zoom</b>: <b>− 100% +</b> on the toolbar, Ctrl + scroll, or pinch with two fingers, up to 500%. When zoomed in, scroll, drag with two fingers, or use <b>✋</b> to move around; <b>100%</b> shows the whole board again.',
      '<b>Hold to straighten</b>: draw a line, keep the pen still at the end for half a second, and it turns into a perfectly straight line (keep holding and move to adjust the end). It only happens if what you drew was roughly straight.',
      '<b>📏▾ Measuring tools</b>: a 📏 ruler, a protractor and a 📐 45° set square. Drag to move them, turn them with their ⟳ (they click into 0°, 15°, 30°, 45°…). They measure in the graph paper\'s centimetres. Draw along the ruler\'s top edge and the line comes out straight. Move the ruler near a straight line you have drawn and it lines up with it and slides along it; the protractor\'s centre jumps to the end of a line, and its base lines up with that line. Press the button again to put it away.',
      '<b>💾</b> saves the page as a picture, to print or share (e.g. a graph you drew with the class).',
      'The drawing is kept as lines, so it stays sharp when you resize the board or go full screen.',
      'On the chalkboard, the black pen writes in white.'
    ]
  },
  facts: {
    what: 'Cards for the class, one at a time. How to revise is built in; a subject pack adds more (the Science pack has illusions, amazing facts, famous theories, scientists\' stories and exam skills). Add your own facts and pictures too.',
    how: [
      'The class reads the card (or tries the illusion). Press <b>🤔 Why?</b> to show the explanation; illusions also show the trick (the lines measured, the background taken away).',
      '<b>▶</b> next card, <b>◀</b> back. Cards come in a shuffled order and don\'t repeat until the whole topic has been seen.',
      '<b>🎲 Pick</b> chooses for you: a light hops around the cards and lands on one this class hasn\'t seen yet.',
      'Choose a topic at the bottom, or All topics. <b>📚 Subject packs…</b> at the end of the list adds more.'
    ],
    more: [
      '<b>＋ Add</b> your own: a topic (an existing one or a new one), a title, the fact or question, the explanation and a picture (📁 Choose, or copy a picture and press Ctrl+V in the form). Your own facts are kept in this browser for all your classes and go into ⋯ Export backup.',
      '<b>✓ Seen</b>: each class has its own list. A card counts as seen when 🎲 picks it or you open its explanation. If you were only trying it out, press ✓ Seen (at the bottom) to undo it.',
      'Click the count at the top right to see all the cards as tiles, with a ✓ on the ones this class has seen. Click a tile to open that card, or <b>↺ Start again</b> to clear the ticks for that topic.',
      '<b>✎</b> and <b>🗑</b> appear on your own facts to change or remove them.',
      'The after-image illusion changes by itself after 20 seconds: ask the class to keep staring at the dot.',
      'Presenter clicker: forward shows Why?, forward again goes to the next card; back hides it again or goes back.'
    ]
  },
  dints: {
    what: 'Ready-made starters (DINTs) with their answers, grouped by category. They come in subject packs: add one in ➕ More → 📚 Subject packs.',
    how: [
      'Choose a category and a DINT at the bottom. The four questions fill the widget, as big as they fit.',
      'Click a question to show its answer, and again to hide it. <b>✅ Show answers</b> shows them all.'
    ],
    more: [
      'Press <b>⤢</b> or <b>◉ Show only this</b> to fill the board with it.',
      'Presenter clicker: forward shows the next answer, back hides the last one.'
    ]
  },
  dates: {
    what: 'What\'s coming up for this class (tests, mocks, home learning, deadlines, trips) and how long is left, counted in lessons with this class and in school days.',
    how: [
      '<b>＋ Add date</b>: choose what it is, a name and the date. <b>Next lesson</b> and <b>In 2 lessons</b> fill in the date from your timetable.',
      'Nearest first. A date turns amber when it\'s getting close and red for the last couple of lessons, and disappears when it has passed.',
      'Click ✎ on a date to change or remove it.'
    ],
    more: [
      '<b>For: All classes</b> puts a date (parents\' evening, mock week) in every class.',
      '<b>Count in</b>: <i>Lessons and school days</i> (for things done in school: tests, practicals, trips) or <i>Days</i>, weekends included (for home learning set online or anything submitted online), shown as Due tomorrow, Due in 5 days. It is set from the type, and you can change it for any date.',
      'The next holidays come from your timetable\'s Holidays &amp; other no-class days sheet by themselves.',
      'Lessons are counted from the timetable (Week A/B, holidays and INSET days included); school days skip weekends and holidays.',
      'The class tiles (press C) show each class\'s next date within three weeks.',
      '<b>🔔 Remind me at the start of the lesson</b> (off to start with): when a lesson with this class starts, the next dates show for a few seconds.'
    ]
  },
  scoreboard: {
    what: 'Scores for teams in a quiz or a game.',
    how: [
      'Press <b>+</b> and <b>−</b> next to a team to change its score.',
      'Click a team name to rename it.',
      'Point at the board for <b>＋ Add team</b>, <b>✕</b> to remove a team and <b>↺ Reset scores</b>.'
    ],
    more: ['The team in the lead is gently highlighted in its colour. Scores are kept for each class until you reset them.']
  },
  spinner: {
    what: 'A wheel of options that picks one at random: a topic, a question, a group or a name.',
    how: [
      'Click the wheel or <b>SPIN</b>. The result pops up big; click it to spin again.',
      'Point at it and press <b>✎ Edit</b> to change the options (one per line, 2 to 24).'
    ],
    more: [
      '<b>Don\'t repeat</b>: options that have come up fade out and sit out until all the others have had a turn.',
      '<b>Ticks</b> switches the clicking sound on or off. Each class keeps its own options.',
      'The presenter clicker\'s forward button spins it (after clicking the spinner once, or with it ⤢ big).'
    ]
  },
  bingo: {
    what: 'Bingo with numbers, maths questions or keywords, plus printable cards.',
    how: [
      'Click the ball or card to draw the next one. It never repeats.',
      'Point at it and press <b>⚙ Game</b> to choose: 🎱 <b>Numbers</b> (1 to a maximum you set), ➗ <b>Maths</b> (the screen shows 7 × 8, pupils cross off 56) or 🔤 <b>Keywords</b> (the screen shows a definition, pupils cross off the word).',
      '<b>🖨 Cards</b> prints as many different cards as you need, 4 per A4 page, with a teacher sheet.'
    ],
    more: [
      'Keywords come from a subject pack (the Science pack has a list for each year, from Year 7 to 11), or <b>✎ My own list</b> (one per line: keyword = definition).',
      'In Maths and Keywords the board is hidden so it doesn\'t give answers away. <b>Show answer</b> reveals the answer; <b>👁 Board</b> shows the board to check a "Bingo!".',
      '<b>▶ Auto</b> runs it on its own, a new one every few seconds (set the time in ⚙ Game, or − / + while it runs). ⏸ pauses it.',
      'Click a number on the board to mark it yourself (for example with a real bingo machine). <b>↶ Undo</b> takes back the last one.',
      'Run it from the presenter clicker while you walk round: forward draws the next one, back undoes it (after clicking Bingo once, or with it ⤢ big).',
      'Numbers mode has traditional bingo calls ("Two little ducks").',
      '🔊 <b>Say it aloud</b> (in ⚙ Game) reads out each number, question or definition, with a choice of voice and a Test button. It uses the voices installed on the computer; on Linux install them with <code>sudo apt install speech-dispatcher espeak-ng</code> and restart the browser.',
      'ClassBoard can\'t hear a pupil shout "Bingo!". Pause Auto if it\'s running, press <b>👁 Board</b> and check their card against the numbers called.'
    ]
  }
};

CB.helpCommon = [
  'Drag a widget by its top bar. Resize it from the bottom-right corner.',
  '<b>–</b> hides it but keeps it running (click its icon in the toolbar to bring it back).',
  '<b>◉</b> shows only this widget; <b>⤢</b> makes it fill the board. Click again or press Backspace to go back.',
  '<b>✕</b> removes it. Everything is saved for each class automatically.'
];

/* Help for the parts of ClassBoard that aren't widgets: opened by any element with data-help="<key>". */
CB.helpTopics = {
  basics: {
    title: '❓ ClassBoard basics and shortcuts',
    what: 'ClassBoard is your classroom screen: each class has its own board with its own background and tools (widgets). Everything is saved in this browser automatically.',
    how: [
      'The toolbar at the bottom: your class name (click to switch class), <b>⋯</b> to manage classes, your main tools, and <b>➕ More</b> for everything else. Choose your main tools in <b>➕ More → 📌 Choose your toolbar</b>.',
      'Click a tool in the toolbar to show or hide it. Shift+click (or + in ➕ More) adds another one.',
      'Press <b>?</b> on any widget for help with it.'
    ],
    more: [
      '<kbd>C</kbd> your classes · <kbd>H</kbd> hide or show the toolbar · <kbd>F</kbd> or <kbd>F5</kbd> full screen (or <kbd>F11</kbd>, which always works) · <kbd>B</kbd> 👀 Eyes on me (black screen)',
      '<kbd>Backspace</kbd> undo ◉ / ⤢ · <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> Main screen tabs · <kbd>U</kbd> unstick the slides · <kbd>Esc</kbd> close a panel',
      '<b>⋯ → Export backup</b> saves everything (classes, timetable, PDFs, sounds) in one file. <b>Import backup</b> on another laptop or browser brings it all back.',
      '<b>⋯ → 💬 Feedback or ideas</b> opens a short form: tell us what isn\'t working or what you\'d like next.'
    ],
    tips: ['Keys like F, C and H only reach ClassBoard when you last clicked ClassBoard itself, not inside the slides.',
      '<b>Presenter clicker:</b> forward / back change slides, or work the widget that is ⤢ big, ◉ alone or last clicked: 🎱 Bingo (next / undo), 🎡 Spinner (spin), ⏳ Timer (start-pause / reset), 📝 Notes in 👁 one-at-a-time mode (next line / hide it). The black-screen button (<kbd>B</kbd>) is 👀 Eyes on me. The start-show button (<kbd>F5</kbd>) turns full screen on and off.',
      '<b>ClassBoard helper for Chrome</b> (in the <code>helper</code> folder inside ClassBoard): makes <kbd>B</kbd> (Eyes on me) and <kbd>F5</kbd> (full screen) work even while you are inside Google Slides, PowerPoint or a video, so the clicker always works. Install it once: open <code>chrome://extensions</code>, switch on <b>Developer mode</b> (top right), click <b>Load unpacked</b> and choose the <code>helper</code> folder. It only works inside ClassBoard, reads nothing and sends nothing anywhere else.']
  },
  classes: {
    title: '🗂️ Your classes',
    what: 'Each class has its own board: background, widgets, notes, slides links and game scores.',
    how: [
      'Press <kbd>C</kbd> or click the class name in the toolbar. Click a tile to open that class.',
      'On each tile: ✏️ rename, 📄 duplicate (a quick way to set up a similar class), 📦 archive, 🗑️ delete.',
      '<b>＋ New class</b> makes an empty one.'
    ],
    more: [
      'With a timetable imported, the tiles are in lesson order: the class you\'re teaching now first (green "Now"), then the soonest next lesson. Each tile shows when it\'s next taught.',
      '<b>📦 Archive</b> hides a class but keeps everything, e.g. when you move school for a while. <b>📦 Archive all</b> does every class; restore them from the Archived section at the bottom.',
      'At the end of the school year (with an "End of school year" row in your timetable), <b>📦 Start a new school year</b> archives all your classes under that year, e.g. 2026–27. Look back at them any time, bring one back, or <b>🗑 Delete all 2026–27</b> when you no longer need them.',
      '<b>📋 Copy board from another class…</b> (⋯ menu) copies the background and widgets from any class, archived ones included: handy when a class changes name, e.g. 10CM becomes 11CM.',
      'The tile pictures are real miniatures of each board, updated as you use them.'
    ]
  },
  timetable: {
    title: '🗓️ Timetable',
    what: 'Tells ClassBoard when you teach each class, so it opens the right class at the start of each lesson and the Lesson bar knows the times.',
    how: [
      '<b>✏️ Set up / change</b>: type your timetable into ClassBoard in four steps (bell times, one week or two, your lessons, days that are different), and change it any time. Or use Excel:',
      '<b>⬇️ Download template</b> (also in the templates folder), fill in your bell times and classes in Excel, save it.',
      'Two-week timetable: fill in Week A and Week B. Then tell ClassBoard which week this is with the Week A / Week B buttons.',
      '<b>Holidays &amp; other no-class days</b> sheet: one row per holiday, INSET day or day off (first and last day). They are skipped everywhere.',
      '<b>Half days</b>: put the time school closes in the Holidays &amp; other no-class days sheet\'s <b>Open until</b> column. Lessons after it are left out, and the Lesson bar ends at closing time.',
      '<b>INSET days</b> and days the <b>school is closed</b> (snow, strike, polling day) have no lessons, like holidays. The <b>first day of the school year</b> starts the timetable again after the summer (and can restart the cycle on Week A).',
      '<b>End of school year</b>: a row with that name on the Holidays &amp; other no-class days sheet, on the last day of term. After it there are no more next lessons, and ClassBoard offers <b>📦 Start a new school year</b>.',
      '<b>I\'m away</b> sheet: days you\'re out (training, trips) while school carries on. Your classes keep their lessons; ClassBoard reminds you to set cover.',
      '<b>Import Excel file</b>. Importing replaces the whole timetable; it never deletes classes.'
    ],
    more: [
      '<b>🗓️ Timetable: on / off for today / off</b> (here, in the ⋯ menu, or the 🗓️ on the clock). Off for today is for off-timetable days (trips, exams, activity days): ClassBoard stops switching class and the Lesson bar stops using lesson times, and it all comes back by itself tomorrow.',
      'Break and Lunch rows tell the Lesson bar whether pupils go straight to another lesson (out a few minutes early) or to a break (out at the bell).',
      'New class names in the file become new classes (it asks first). If a name matches an archived class, you choose: tick it to bring that class back with its board, or leave it to start fresh. Classes you archived yourself are ticked to begin with; last year\'s classes are not.',
      '<b>📋 Set cover</b> reminders appear a week (5 school days) before a day you\'re away (change how many under Days you\'re away, below the grid): at the top of your class list (<kbd>C</kbd>), here, and once in a short message when ClassBoard opens. Press <b>✓ Cover set</b> when it\'s done. Those lessons show <b>👤 cover</b> on the class tiles.',
      '"Back on" on the Holidays &amp; other no-class days sheet restarts the two-week cycle on Week A or B after that holiday.'
    ],
    tips: ['Click a class in the timetable grid to open it.']
  },
  background: {
    title: '🎨 Background and themes',
    what: 'Changes the background of the current class, and switches on a seasonal theme for all classes.',
    how: [
      'Click a colour, a gradient or a picture. Each class keeps its own background.',
      '<b>Custom colour</b>, <b>🖼️ Upload image</b>, or copy any picture and press <kbd>Ctrl</kbd>+<kbd>V</kbd>.',
      '<b>Themes</b>: 🎄 Christmas, ❄️ Winter, 🌷 Spring, ☀️ Summer or 🍂 Autumn (or Off). One theme for all classes.'
    ],
    more: [
      'Each theme has a gentle moving effect behind the widgets: snow (Christmas, with fairy lights), snow and frost (Winter), drifting blossom (Spring), floating sunlight (Summer), falling leaves (Autumn). Untick it to keep the theme quiet.',
      '<b>Only at pack-up time</b> (on to start with): the effect appears when the 🌡️ Lesson bar turns red, as an end-of-lesson signal, and fades after the bell.',
      'Each theme has its own <b>backgrounds</b>. Clicking one changes only the class you\'re on, so your classes keep their own looks. Choosing a theme never changes any background.',
      '⭐ <b>Add a sticker</b>: stickers for every season (the current theme\'s first). Drag and resize; double-click to change, ✕ to remove.',
      'The Christmas theme switches itself off after 6 January.'
    ]
  },
  more: {
    title: '➕ More',
    what: 'Every tool and game you can add to the board, plus a few settings.',
    how: [
      'Click a tool to add it to this class. It then appears in the toolbar while the class has one.',
      '<b>📚 Subject packs</b>: add ready-made content for the subjects you teach, or remove it. Press <b>🌐 See the packs online</b>, or <b>📁 Add a pack from a file</b> if you downloaded one. Packs are kept in this browser, stay when you update ClassBoard, and go into ⋯ Export backup.',
      '<b>📌 Choose your toolbar</b>: click the tools you use most to put them in the toolbar, in the order you click them. It is the same for all your classes. <b>🧑‍🏫 Teacher view</b> (your lesson plan), <b>🗓️ Timetable</b>, <b>👀 Eyes on me</b> and <b>🎨 Background</b> can go there too.',
      '<b>Music, signals and games</b> opens the rest: Music, Noise meter, Traffic light, Scoreboard, Spinner and Bingo.'
    ],
    more: [
      '<b>⛶ Full screen on first click</b>: ClassBoard covers the whole screen on your first click after opening it.',
      '<b>☀️ Stay awake</b>: stops the laptop dimming or locking the screen while ClassBoard is showing.',
      '<b>🧑‍🏫 Teacher view (two screens)</b>: set your laptop display to <b>Extend</b> (not Mirror). ClassBoard goes full screen on the projector (Chrome asks once to "manage windows on all your displays"; if it asks for one more click, press the big button) and a Teacher view opens on your laptop that the class never sees: <b>private notes</b> for each class, today\'s lessons (click one to switch class), what\'s coming up, cover reminders, <b>👀 Eyes on me</b>, the Main screen\'s tabs and ◀ ▶ for widgets like the timer, bingo or spinner. <b>📖 Lesson plan</b> (the right-hand side of the Teacher view): a big page for each lesson of the class on the board (from your timetable; one per day without one), with ◀ ▶ to move between lessons. Each row has a <b>time</b>, coloured by kind: <b style="color:#15803d">10</b> = lasts 10 minutes (parts follow on from the start of the lesson), <b style="color:#7e22ce">+10</b> = starts 10 minutes into the lesson, <b style="color:#1d4ed8">10:30</b> = starts at 10:30. Timed parts show as <b>markers in the same colours on the Lesson bar</b> during that lesson. New plans start from your template; <b>✎ Edit template</b> changes it (e.g. add your usual timings). <b>📥 From Word</b> takes the timings and activities from your Word lesson plan (only the first two columns, and only the "Bulk of lesson" row if there is one; parts split by a line of dashes become separate rows), or copy those rows in Word and paste them into the plan. Also <b>📄 Copy last lesson\'s</b>, bigger text and <b>⤢ Big window</b>. In the Teacher view, <kbd>B</kbd>, <kbd>1</kbd>–<kbd>9</kbd> and the clicker work the board, but to change Google Slides with the clicker, click once on the projector screen first.',
      '<b>🎨 Background &amp; themes</b>: see its own ?.'
    ]
  }
};
