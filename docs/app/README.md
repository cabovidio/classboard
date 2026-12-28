# ClassBoard (working title)

A classroom screen for your laptop. It has a background, timers, a stopwatch, a clock, sticky notes and a visualiser (document camera) panel. Each class gets its own saved screen.

## Getting started

1. Unzip the folder anywhere, for example in Documents.
2. Double-click `index.html`. It opens in your browser. **Chrome or Edge** work best.
3. Tip: make it a bookmark, or pin the tab.

It works fully offline. Nothing is sent anywhere.

## Using it

- **Background:** click **🎨 Background** to choose a colour, upload a picture, or copy a picture from anywhere (right-click → Copy Image) and press **Ctrl+V** in ClassBoard. Each class keeps its own background.
- **Classes:** click the class name on the left of the toolbar (or press `C`) to see all your classes as tiles. Each tile shows a real miniature of that class's screen, refreshed every 30 seconds while the class is showing, when you leave it, and when you open the tiles. Camera, iPad and slides show as a dark panel with their icon. A class you haven't opened since this update shows a simple layout diagram until it has been on screen. Click a tile to switch class. Hover over a tile to rename, duplicate or delete that class, and use the last tile to add a new class. The **⋯** button has the same options for the class on screen. Every class keeps its own background and widgets, and they save automatically.
- **Archiving classes:** in the class tiles, hover over a class and click **📦** to archive it. It disappears from the tiles, the timetable and auto-switch, but its layout, notes and backgrounds are all kept. **📦 Archive all** (top right) archives every class at once and starts you with one new, empty class. That's useful when moving school for a while. Archived classes are listed under **Archived classes** at the bottom of the tiles. Click one to restore it and open it, use **↩️** to restore it, or **Restore all**. If you re-import a timetable that uses archived classes, they're restored automatically.
- **Toolbar:** **Main screen**, **Clock**, **Timer** and **🌡️ Lesson bar** are there to start with. Choose your own in **➕ More → 📌 Choose your toolbar**. A tool you've added from More also appears in the toolbar while that class has one, with its dot, so you can hide or show it.
- **📚 Subject packs** (in ➕ More): ready-made content for a subject (cards, DINTs, bingo keywords). Add only the ones you teach. ClassBoard works without any.
- **Toolbar dots (like a taskbar):** a dot under a toolbar icon means that widget is on this screen. One dot per widget, up to 3. A **filled** dot means it's showing; a **hollow** dot means it's hidden but still running.
- **Hiding a widget:** click **–** in its title bar. It disappears but keeps running, so music keeps playing and a timer keeps counting. Click its toolbar icon to bring it back. Clicking the icon of a widget that's showing hides it again.
- **Adding another of the same kind:** hover over its toolbar icon and click the small blue **+**, or Shift+click the icon.
- **Widgets:** click a toolbar button to add one. Drag a widget by its top bar and resize it from the bottom-right corner. Click ⤢ to make a widget **big**: it fills the board. You can also double-click the visualiser or screen-share picture. A big widget sits *behind* your other widgets, so a timer or note stays on top of a full-screen visualiser, iPad feed or slide. It's remembered for that class, so a starter screen (e.g. a full-screen task with a timer) is ready each lesson. Press ⤢ again or **Backspace** to restore it. While a widget is big, its title bar only appears when you point at the top edge.
  - **Full screen is now separate:** ⤢ and ◉ only change widgets; they never switch the browser's full screen. **Browser full screen** (ClassBoard covering the whole monitor, with no tabs or address bar) happens by itself on your **first click** after opening ClassBoard. Turn that off in **➕ More → ⛶ Full screen on first click**. `F` switches it off and on. In browser full screen the browser keeps the Esc key for itself (it leaves full screen), which is why Backspace undoes ◉ and ⤢.
  - **◉ Show only this:** fills the screen with that one widget and hides **everything else**, including other widgets and the toolbar. Use it for a DINT on its own. It's remembered for that class, so the class can open straight into it. Press **Backspace**, or point at the top edge and click ◉ again, to bring everything back.
- **Timer:** compact. It shows just the time and a thin bar. **Click the numbers** to start or pause. Point at it to see **+ / −** above and below each digit (or scroll the mouse wheel over a digit). These work while it's running too, adding or taking away time without stopping it. Along the bottom are ▶, ↺ (reset) and quick times (1, 2, 3, 5, 10, 15 minutes). It goes orange in the last 10 seconds and chimes at the end. Click "Time's up!" to reset.
- **🌡️ Lesson bar** (in the toolbar): a quiet alternative to the clock. A slim vertical bar that starts at the left edge of the screen (drag it anywhere, resize it from the corner). It starts full and drains as the lesson goes. The colours stay warm: soft white while you teach, warming very slightly towards the end, then amber and orange in the warm-up, while the bar's outline glows orange so the change shows even when the bar is nearly empty. It's empty at pack-up time, when the whole bar turns red until pupils must be out. There are no numbers on screen: point at it to see the time left. **Outside a lesson**, for example while you're preparing, the bar shows that class's **next lesson** written up the bar, e.g. "Next: Thu 17 Dec · P2 · 09:45" (or "today" / "tomorrow"). It comes from your timetable and knows Week A/B, but not holidays or INSET days. It disappears when the lesson starts. If there's nothing to show, the bar says why: "No timetable imported", or "8RE isn't in the timetable" when the class you're looking at doesn't appear in it. **Double-click** it for its settings:
  - **Starts / Bell:** taken from your timetable when this class is on; otherwise type them here.
  - **🚪 Out by** (Auto): when another lesson follows straight away, pupils must be out 3 minutes before the bell; when a break, lunch or the end of the day follows, they can leave at the bell. Auto works this out from your timetable's bell times. Without a timetable, Auto means at the bell. You can also fix it: at the bell, or 1–5 min before.
  - **🎒 Packing** (default 2 min): the bar turns red this long before Out by.
  - **Warm up** (default 10 min): how long before pack-up the colours start warming.
  - **Show times** (on by default): the times at the ends of the bar (outside a lesson, the next lesson's times): the lesson start at the top, and at the bottom the time the bar empties (pack-up time, not the bell).
  - **▶ Test** plays a whole lesson in about a minute: the main part in 20 seconds, then the warm-up and pack-up over 40 seconds. A small purple TEST label shows beside the bar while it runs.
- **🎡 Spinner** (in ➕ More): a colourful wheel that spins and lands on an option, shown big in the middle. Click the wheel or SPIN, or click the result to spin again. It starts with 🎄 Christmas, 🔬 Science, ➗ Maths, 📖 English and 🎲 Wildcard (for anything else). Point at it for **✎ Edit** (one option per line, up to 24), **Don't repeat** (a picked option sits out, shown faded, until all the others have had a turn) and **Ticks** (soft clicks as it slows down). Options are saved per class.
- **🏆 Scoreboard** (in ➕ More): a list of teams, each with **−** / **+** and a big score. Use it for games, quizzes, team plenaries, table points, or a form competition that runs for weeks. Click a team name to rename it. Point at the board for **＋ Add team**, ✕ to remove a team, and **↺ Reset scores** (it asks first). The leading team is lightly tinted in its colour. Scores are kept per class.
- **Clock:** just a clock: the time, the date and the **class name**. Click the class name to type a title for this lesson only, for example "8RE: The Five Pillars". It goes back to the class name when the lesson ends. Click the time to switch 12/24 hour. Hover over it to hide the class name or the date. Lesson timings are in the 🌡️ Lesson bar.
- **Visualiser:** the first time, your browser asks to use the camera. Click Allow. Point at the **bottom strip** of the picture for these controls: choose camera, flip, mirror, fill/fit, freeze and save picture. They don't appear when you move the mouse anywhere else, so pointing at the top edge for the tabs or title bar won't bring them up. Screen share works the same way.
- **Notes:** a new note opens ready to type. Click away and it shows formatted; click the text to edit again. Hover for the buttons:
  - **Title**: the first line becomes a bold title (click again to turn it off). **Title − / +** change only the title's size.
  - **Text − / +**: change only the main text's size. **⤡ Fit**: makes everything as big as the note allows, and keeps fitting when you resize the note. After Fit, − and + carry on from the size you see.
  - **☰ / • / 1. / ☑**: list style. Plain, bullets, numbers, or a **checklist**. In checklist mode, click a line to tick it off in front of the class (e.g. success criteria or the lesson agenda). Ticks are remembered.
  - **≡**: centre the text. The coloured dots change the note colour.
- **Unplugging the visualiser:** you can unplug the visualiser's USB when you don't need it. ClassBoard shows "Your visualiser isn't connected" and reconnects by itself as soon as you plug it back in, in the Visualiser widget and in the Main screen's Visualiser tab. It never switches to the laptop's own webcam by itself. To use a different camera, click **Use another camera**.
- **🖥️ Main screen:** the visualiser, the iPad / screen share and slides together in **one widget with tabs**. All tabs stay live in the background: the camera stays on, the shared window stays connected and slides stay on the same page. Switching is instant, and you only choose the iPad window once. Click a tab, or press **1, 2, 3…**, which also works when it's big (◉ or ⤢). In full screen the tabs hide; point at the top edge to see them. **＋** adds a tab, for example a second slide deck, and **✕** on a tab removes it. Each class remembers its tabs. The Main screen always opens on its **Slides** tab, because lessons start with the DINT; press 1, 2 or 3 to switch. The Visualiser, Screen share and Slides no longer have their own toolbar icons: use the Main screen's tabs. A class that still has one of those separate widgets shows its icon, so you can bring it back or remove it. The camera doesn't start by itself when the Main screen opens: it starts the first time you choose the Visualiser tab (click it or press its number), or press **📷 Start the visualiser**. After that it stays on, even on another tab, so switching back is instant. You can unplug it when you don't need it.
- **Slides:** to change or clear the presentation during a lesson, point at the bottom-right corner and click the small **⋯**. Nothing else shows on top of the slides. To start, click **Paste a link** and paste a Google Slides link: the normal Share link is fine, **no need to publish**. ClassBoard shows it in Google's presentation view (click to advance, animations work). The deck must be shared **"Anyone with the link" (Viewer)**. The easy way: share your whole **lessons folder** that way once in Google Drive, and every presentation in it, including ones you add later, works. Published links (File → Share → Publish to web) still work too. If a deck doesn't load, use **⋯ → Other Google viewer**. Other links work too: a PowerPoint embed link from OneDrive (File → Share → Embed), a YouTube video or a web page. Or click **Choose a PDF**, which works offline. For a PowerPoint file on your laptop, save or export it as PDF first. The PDF is kept in the browser with that class, so it's still there next time. Links need the internet. Some websites refuse to be shown inside another page.
- **Slides menu:** the faint **⋯** in the bottom-right corner of the slides has **⟲ Unstick**, change link, choose PDF and clear.
- **Slides stuck after a video:** if you click a YouTube video inside Google Slides, the keyboard focus goes into the video, so the remote's buttons go to YouTube and the slides stop moving. Click **⋯ → ⟲ Unstick**, then use the remote again. If you've already clicked somewhere else in ClassBoard (not on the slides), pressing **U** does the same. Tip: in Google Slides, set videos to **Play (automatically)** (Format options → Video playback), so you never need to click them.
- **Presenter remote (clicker):** a USB remote works with the Slides widget. If ClassBoard has focus, the first click hands control to the slides and a message says so. After that, each click changes slide. A **green outline** around the slides means they're listening to the remote. If you click something else in ClassBoard (a timer, a note), the next remote click reconnects it. While a Slides widget is on screen, **F5** (which many remotes press for "start show") is blocked so it doesn't reload ClassBoard. Use **Ctrl+R** to reload.
- **Music / background sound:** choose from the list.
  - **Built-in calm sounds:** 🌊 Ocean waves, 🌧️ Gentle rain and 🌫️ Soft background hum.
  - ClassBoard makes all of these itself, so they work offline, need no files and have no copyright issues. They fade in gently and loop forever.
  - **Your files:** click **📁 Add files** to add .mp3, .wav or .ogg files. They're kept for that class, so they're still there next time. Several files play one after another, round and round.
  - **Links:** **＋ Link** plays an internet radio station or audio stream. It needs a direct audio link, not a web page.
  - **🗑** removes the selected file or link.
- **Screen share (iPad / AirServer):** add the widget and click **Choose window**. Then pick the AirServer window, or any other window. The iPad picture then appears in the panel, live, next to your other widgets. Hover for these buttons: **✂ Trim** (on by default) cuts off the empty bars around the picture, for example when a portrait iPad page arrives inside a landscape frame. **↻ Rotate** turns the picture 90° if it arrives on its side. **Fill/Fit** and **Stop** are there too. In GoodNotes, choose Share → **Mirror Presenter Page** if you want the class to see you zoom in. The browser asks you to choose the window each time you open the page, for privacy. Use ⤢ to make it fill the screen.
- **Timetable:** open **⋯ → Timetable** (or the Timetable button on the class tiles).
  1. Click **Download template**. The same file is also in the `templates` folder: `templates/ClassBoard-timetable-template.xlsx`.
  2. In Excel, fill in your bell times and type a class into each lesson (e.g. 7B Maths). Fill in the Week B sheet if you have a two-week timetable. Save it.
  3. Click **Import Excel file**. Any class names ClassBoard doesn't have yet are added for you. Names are matched ignoring capital letters.
  After that, ClassBoard switches to the right class at the start of each lesson and sets the clock's lesson end time. **Auto-switch** can be turned off, for example for cover or trips. For two-week timetables, click **This week is Week A / Week B** once, and it alternates from there. Click a lesson in the grid to jump to that class. Re-import whenever your timetable changes.
- **Noise meter:** uses the laptop microphone and shows a bar that goes green → amber → red, with a face. Nothing is recorded. Short noises like a cough or a dropped book are smoothed out. The easiest way to set it up: while the class is working at a noise level you're happy with, hover over the meter and press **🎯 Calibrate**. It listens for 4 seconds and puts the limit just above that. You can still adjust **Sensitivity** and **Limit** by hand. If the class stays over the limit for 2 seconds, it shows **Too loud!** and, if **Chime when too loud** is ticked, plays 3 beeps, repeating every 6 seconds until the noise comes back down.
- **Traffic light:** click a light to switch it on. Double-click the words underneath to change them (e.g. "Silent work").
- **QR code:** hover, paste a link (a Google Form, a website…) and click **Show**. You can add a title such as "Exit ticket". Double-click the title to change it.
- **Pictures:** under **➕ More → 🎨 Background & themes → Pictures**, one click sets a built-in picture as the background for this class: four Christmas scenes (Snowy night, Winter dawn, Fairy lights, Pine and snowflakes) and three calm ones (Calm sea, Misty hills, Soft clouds). They were drawn in code, so there are no copyright issues and they work offline. The files are in media/backgrounds.
- **⭐ Stickers:** in **➕ More → 🎨 Background**, click **Add a sticker…** and pick one: Christmas tree, snowman, bauble, gold star, present, holly, candy cane or snowflake. Drag it anywhere, resize it from the corner, double-click it to choose a different one, and point at it and click ✕ to remove it.
- **🎄 Christmas theme:** in **➕ More → 🎨 Background & themes**, tick **❄️ Gentle snow** and/or **💡 Fairy lights**. With **🎒 Only at pack-up time** ticked (the default), they stay hidden during the lesson and fade in by themselves when the 🌡️ Lesson bar turns red, as a cheerful end-of-lesson signal, then fade out after the bell. This uses the Lesson bar's timings for that class, or the usual defaults with your timetable, and also follows the Lesson bar's ▶ Test. Untick it to have them on all the time. They sit behind every widget, apply to all classes, and switch themselves off after 6 January.
- **Stay awake:** switch this on in the toolbar to stop the laptop screen dimming or locking while ClassBoard is open. This is useful when you're writing on the iPad and not touching the laptop. The setting is remembered.
- **Keyboard:** `C` opens the class tiles, `H` hides or shows the toolbar, `F` switches the browser's full screen on or off, `Backspace` undoes ◉ / ⤢, and `Esc` closes menus.
- **Feedback or ideas:** **⋯ → 💬 Feedback or ideas** opens a short form in a new tab (needs internet).
- **Backups and moving to another laptop:** **⋯ → Export backup** saves **everything** in one file: all classes (archived ones too) with their layouts, backgrounds and notes, the timetable, settings, and the files kept in the browser (slide PDFs, sound files, tile thumbnails). To move to another laptop:
  1. On the old laptop: **⋯ → Export backup**.
  2. Copy two things to the new laptop: the **classboard** folder (the program) and the **backup file**.
  3. On the new laptop: open classboard/index.html, then **⋯ → Import backup** and choose the file. It replaces the classes there and reloads.
  Backups made before this version only had the classes; PDFs and sounds had to be chosen again.

Note: your classes are saved **inside the browser**, not in the classboard folder. Copying the folder alone doesn't copy your classes. If you switch browser or laptop, or clear browsing data, export a backup first.

**If the camera won't start from the file:** some browsers are strict about cameras on pages opened from a file. Run a tiny local server in this folder instead, then open http://localhost:8000:

    python3 -m http.server 8000

## Project structure (for adding features later)

    index.html            page layout and the list of scripts
    templates/            Excel timetable template
    media/                a place for your own backgrounds and sounds (see media/README.txt)
    css/styles.css        all styling
    js/core.js            saving, the widget registry, shared helpers
    js/app.js             screens, dragging/resizing, toolbar and menus
    js/timetable.js       timetable import, display and auto-switch
    js/xlsx-reader.js     reads Excel files offline
    js/qrcode.js          makes QR codes offline
    js/widgets/*.js       one file per tool

### Adding a new widget

Create `js/widgets/mywidget.js`:

```js
CB.registerWidget('mywidget', {
  label: 'My widget', icon: '⭐', size: { w: 0.25, h: 0.3 },   // fraction of screen
  mount(body, state, ctx) {
    body.innerHTML = '<div class="big-display">Hello</div>';
    // `state` is saved with the class. Change it, then call ctx.save()
    return { destroy() { /* stop timers, cameras, etc. */ } };
  }
});
```

Then add `<script src="js/widgets/mywidget.js"></script>` to `index.html` with the other widgets. Its button appears in the toolbar automatically.

### Ideas for later

- More widgets: random name picker, group maker, work symbols, drawing layer, blank-screen mode.
- Desktop app: wrap the folder with Electron or Tauri.
- Online version with free and paid tiers: move saving from `core.js` (browser storage) to a backend with accounts (for example Supabase or Firebase) and add Stripe for payments. Widgets don't need to change, because they only talk to `state` and `ctx.save()`.

## Class tiles in lesson order (16 Dec)
With a timetable imported, the class tiles (press C) put the class you're teaching now first (green "Now" label),
then the soonest next lesson, top left. Each tile shows when it's next taught, e.g. "Tomorrow · P2 · 09:45".
Classes with nothing coming up stay at the end in their usual order.

## Holidays and days off (16 Dec)
The timetable template has a **Holidays** sheet: What | From | To | Back on. One row per holiday, INSET day or other
day with no lessons (dates as day/month/year; leave To empty for a single day). ClassBoard skips those days for
auto-switching, the Lesson bar's "Next" and the class tiles. "Back on" (Week A / Week B) restarts a two-week timetable
on that week after the holiday; leave it empty if the weeks just carry on. They're listed in ⋯ → Timetable.

## 🎲 Games section and 🎱 Bingo (16 Dec)
➕ More now has a **Games** section: Scoreboard, Spinner and Bingo (widgets registered with `group: 'games'`).
Bingo draws numbers from 1 to Max (default 90) without repeats. Click the ball to draw (it rolls for a moment);
the board fills in called numbers, the latest in red, and the last five are listed under the ball. Click a number
on the board to mark or unmark it yourself (for a real bingo machine). On hover: Max (changing it starts a new game),
↶ Undo, ↺ New game (asks), 🔊 Say it (reads the number aloud if the browser has a voice), Bingo calls
("Two little ducks"). Saved per class.

## Bingo: Maths and Keywords games, printable cards (16 Dec)
Point at Bingo → ⚙ Game to choose:
- 🎱 Numbers: 1 to Max, with bingo calls.
- ➗ Maths: the screen shows a question, pupils cross off the answer. Times tables (type which, e.g. 2-12 or 3,4,8),
  Add and subtract (answers 1–40) or Mixed + − × ÷ (answers 1–50). A new question is made each time.
- 🔤 Keywords: the screen shows a definition, pupils cross off the keyword. Keyword lists come in subject packs
  (➕ More → 📚 Subject packs), or ✎ My own list (keyword = definition, one per line).
In Maths and Keywords the board starts hidden (it would give answers away) and "Show answer" reveals the answer to the class.
👁 Board shows it to check a "Bingo!". 🖨 Cards prints any number of random cards for the current game, 4 per A4 page
(4×4 grid, or 3×3 for short lists), plus a teacher sheet (keywords with definitions, or the list of maths answers).
To add your own pack for everyone, copy one block in bingo-packs.js.

## Bingo ▶ Auto (16 Dec)
▶ Auto (on hover) runs the game by itself: a new number / question / definition every N seconds, with a progress bar,
⏸ pause, − / + to change the time while it runs, and ✕ to stop. Times are kept per game type and set in ⚙ Game
(defaults: Numbers 6 s, Maths 12 s, Keywords 25 s). In Maths and Keywords it shows the answer for the last few
seconds of each turn (can be switched off). Clicking the card draws the next one at once and restarts the timer.
It stops by itself when everything has been called, and when you start a new game or change the game.

## First run and ? help (16 Dec)
- The very first time ClassBoard opens in a browser (nothing saved yet) it creates "7X Demo class" with the Calm sea
  background, a welcome note, clock, timer, traffic light and Lesson bar, so there's something to try. Existing data
  is never touched. (Code: `demoScreen()` in core.js.)
- Every widget has a **?** on its top bar that opens detailed help: what it does, how to use it, more it can do,
  tips, and the controls every widget shares. The Lesson bar's help is in its settings (double-click → ? Help).
  Help texts live in `js/help.js` (`CB.help[type]`).

## More ? help (16 Dec)
- The Lesson bar shows ? with its – and ✕ when you point at it (and ? Help in its settings).
- ? next to the titles of Your classes, Timetable, ➕ More and Background & themes, and ⋯ → ❓ Help and shortcuts
  (basics and keyboard shortcuts). Any element with `data-help="<topic>"` opens `CB.helpTopics[topic]` from help.js.
- Esc closes only the help, not the panel under it.
