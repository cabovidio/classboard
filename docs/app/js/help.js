/* Help for each widget: the ? button on a widget's top bar opens this.
   CB.help[type] = { what, how: [...], more: [...], tips: [...] } (HTML allowed). */
CB.help = {
  main: {
    what: 'Your lesson display in one place: the visualiser (document camera), the iPad or another window, and your slides, each on its own tab. Every tab stays live in the background, so switching is instant.',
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
    tips: ['If Google asks you to sign in inside the slides, sign in to drive.google.com in another tab of the same browser, then reload ClassBoard.', 'Full screen while the slides have the keyboard: <kbd>F</kbd> only works after clicking ClassBoard itself, so use ⋯ → ⛶ Full screen, or <kbd>F11</kbd> (always works; press F11 again to leave).']
  },
  clock: {
    what: 'The time, the date and the class name, big and clear.',
    how: [
      'Click the time to switch between 12-hour and 24-hour.',
      'Click the class name to type a lesson title for today (it clears itself when the lesson ends, or at midnight).',
      'Point at the clock for tick boxes to hide the class name or the date.'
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
      'The numbers turn orange for the last 10 seconds. Add a second timer with Shift+click on its toolbar icon.'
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
      'Double-click for settings: 🚪 <b>Out by</b> (Auto lets pupils out 3 minutes early when another lesson follows straight away, at the bell before a break), 🎒 <b>Packing</b> time (default 2 min), <b>Warm up</b> (default 10 min), and whether to show the start and pack-up times.',
      '<b>▶ Test</b> runs a pretend lesson in about a minute, so you can see the colours without waiting.',
      'Point at the bar for a tooltip with the time left. The Christmas theme can appear by itself at pack-up time.'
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
      'The first line can be a bold title (<b>T</b>), with its own size (<b>t−</b> / <b>t+</b>).',
      '<b>A−</b> / <b>A+</b> change the text size; <b>⤡ Fit</b> makes it as big as the note allows.'
    ],
    more: [
      'The list button cycles through plain text, bullet points, numbers and a <b>checklist</b> you can tick in front of the class.',
      '<b>≡</b> centres the text. The colour dots change the note colour.'
    ]
  },
  music: {
    what: 'Background music and calm sounds while pupils work. The built-in pieces and sounds are made by the browser itself: no internet and no copyright worries.',
    how: [
      'Choose a piece or sound from the list and press <b>▶</b>. Use the slider for the volume.',
      'Built-in: Gentle canon in D, Little marimba dance, Silent Night and Jingle Bells (music box), ocean waves, rain and a soft hum.'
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
      'When the class is at a good working noise, press <b>🎯 Calibrate</b>: the limit is set just above that level.',
      'The face and the bar change as the room gets louder; above the line it is too loud.'
    ],
    more: [
      'Adjust <b>Sensitivity</b> and <b>Limit</b> with the sliders. Tick "Chime when too loud" for a gentle sound.',
      'Short spikes (a cough, a dropped book) are smoothed out. The level is relative, not real decibels.'
    ]
  },
  traffic: {
    what: 'A traffic light to show the expected noise level or working mode.',
    how: ['Click a light to switch it on.', 'Double-click the words under it to change them (for example "Silent work").'],
    more: ['Each class keeps its own wording.']
  },
  qr: {
    what: 'Makes a QR code from a link, so pupils can open it on a phone or tablet. Works offline.',
    how: ['Paste a link and press <b>Show</b>.', 'Make it big (⤢) so it scans easily from the back of the room.'],
    more: ['Useful for a homework page, a quiz, a form or an exit ticket.']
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
      '<b>Ticks</b> switches the clicking sound on or off. Each class keeps its own options.'
    ]
  },
  bingo: {
    what: 'Bingo with numbers, maths questions or science keywords, plus printable cards.',
    how: [
      'Click the ball or card to draw the next one. It never repeats.',
      'Point at it and press <b>⚙ Game</b> to choose: 🎱 <b>Numbers</b> (1 to a maximum you set), ➗ <b>Maths</b> (the screen shows 7 × 8, pupils cross off 56) or 🔤 <b>Keywords</b> (the screen shows a definition, pupils cross off the word).',
      '<b>🖨 Cards</b> prints as many different cards as you need, 4 per A4 page, with a teacher sheet.'
    ],
    more: [
      'Keyword packs: AQA 2026 Y7, Y8 and Y9 Science, Y10 and Y11 Biology, Chemistry and Physics, or <b>✎ My own list</b> (one per line: keyword = definition).',
      'In Maths and Keywords the board is hidden so it doesn\'t give answers away. <b>Show answer</b> reveals the answer; <b>👁 Board</b> shows the board to check a "Bingo!".',
      '<b>▶ Auto</b> runs it on its own, a new one every few seconds (set the time in ⚙ Game, or − / + while it runs). ⏸ pauses it.',
      'Click a number on the board to mark it yourself (for example with a real bingo machine). <b>↶ Undo</b> takes back the last one.',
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
      'The toolbar at the bottom: your class name (click to switch class), <b>⋯</b> to manage classes, the main tools, and <b>➕ More</b> for everything else.',
      'Click a tool in the toolbar to show or hide it. Shift+click (or + in ➕ More) adds another one.',
      'Press <b>?</b> on any widget for help with it.'
    ],
    more: [
      '<kbd>C</kbd> your classes · <kbd>H</kbd> hide or show the toolbar · <kbd>F</kbd> full screen (or <kbd>F11</kbd>, which always works)',
      '<kbd>Backspace</kbd> undo ◉ / ⤢ · <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> Main screen tabs · <kbd>U</kbd> unstick the slides · <kbd>Esc</kbd> close a panel',
      '<b>⋯ → Export backup</b> saves everything (classes, timetable, PDFs, sounds) in one file. <b>Import backup</b> on another laptop or browser brings it all back.'
    ],
    tips: ['Keys like F, C and H only reach ClassBoard when you last clicked ClassBoard itself, not inside the slides.']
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
      'The tile pictures are real miniatures of each board, updated as you use them.'
    ]
  },
  timetable: {
    title: '🗓️ Timetable',
    what: 'Tells ClassBoard when you teach each class, so it opens the right class at the start of each lesson and the Lesson bar knows the times.',
    how: [
      '<b>⬇️ Download template</b> (also in the templates folder), fill in your bell times and classes in Excel, save it.',
      'Two-week timetable: fill in Week A and Week B. Then tell ClassBoard which week this is with the Week A / Week B buttons.',
      '<b>Holidays</b> sheet: one row per holiday, INSET day or day off (first and last day). They are skipped everywhere.',
      '<b>Import Excel file</b>. Importing replaces the whole timetable; it never deletes classes.'
    ],
    more: [
      '<b>🔄 Auto-switch</b> on/off: whether ClassBoard opens the class by itself at the start of each lesson.',
      'Break and Lunch rows tell the Lesson bar whether pupils go straight to another lesson (out a few minutes early) or to a break (out at the bell).',
      'New class names in the file become new classes (it asks first); archived classes in it are restored.',
      '"Back on" in the Holidays sheet restarts the two-week cycle on Week A or B after that holiday.'
    ],
    tips: ['Click a class in the timetable grid to open it.']
  },
  background: {
    title: '🎨 Background and themes',
    what: 'Changes the background of the current class, and switches on seasonal themes for all classes.',
    how: [
      'Click a colour, a gradient or a picture. Each class keeps its own background.',
      '<b>Custom colour</b>, <b>🖼️ Upload image</b>, or copy any picture and press <kbd>Ctrl</kbd>+<kbd>V</kbd>.'
    ],
    more: [
      '🎄 <b>Christmas</b>: gentle snow and/or fairy lights. With <b>Only at pack-up time</b> they appear when the Lesson bar turns red and fade after the bell. They switch off by themselves after 6 January.',
      '⭐ <b>Add a sticker</b>: Christmas stickers you can drag and resize; double-click to change, ✕ to remove.'
    ]
  },
  more: {
    title: '➕ More',
    what: 'Every tool and game you can add to the board, plus a few settings.',
    how: [
      'Click a tool to add it to this class. It then appears in the toolbar while the class has one.',
      '<b>🎲 Games</b>: Scoreboard, Spinner and Bingo.'
    ],
    more: [
      '<b>⛶ Full screen on first click</b>: ClassBoard covers the whole screen on your first click after opening it.',
      '<b>☀️ Stay awake</b>: stops the laptop dimming or locking the screen while ClassBoard is showing.',
      '<b>🎨 Background &amp; themes</b>: see its own ?.'
    ]
  }
};
