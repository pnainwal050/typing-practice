# Typing Practice

Windows desktop typing tutor. Copy a ready-made prompt, get a paragraph from any AI, paste it in, and type it against a timer. Results are saved to history.

## Run from source
```
npm install
npm start
```

## Build the Windows app
```
npm run dist
```
Output in `dist/`:
- `Typing-Practice-Setup-1.0.0.exe`: installer
- `Typing-Practice-Portable-1.0.0.exe`: portable, runs without installing
- `website/`: the download page with links, file sizes and SHA-256 checksums (see `Webpage/README.md`)

## Tests
```
npm test
```
Covers the beginner course (every exercise uses only keys already taught, stars, placement, weak-key drills) and scoring (WPM, accuracy, errors, mistakes, weak keys), paragraph and code clean-up, code indentation, the prompt and the numbers / no-punctuation extras. Also exam scoring (full and half mistakes, net speed, key depressions, pass rules), daily goal and streaks, badges and levels, the weekly report, and splitting stories into parts.

## App icon
```
npm run icon
```
Draws the icon with Electron and writes `build/icon.ico` (used for the exe and installer), `build/icon.png` and `src/assets/icon.png` (window and top bar).

## Files
| File | What it does |
|---|---|
| `main.js` | Window, saving history/settings/progress, clipboard, export, "leave test?" prompt, file import (.txt, .docx, .pdf) and backup / restore of all profiles |
| `preload.js` | Safe bridge between the page and `main.js` |
| `src/core.js` | Prompt builder, text clean-up, scoring (no UI) |
| `src/app.js` | All screens: new test, typing test, result, history, settings |
| `src/paragraphs.js` | Sentences for "Random built-in text" |
| `src/library.js` | Ready-made passages shown on the Library page |
| `src/code.js` | Built-in code snippets for the Library's Code tab |
| `src/hindi-library.js` | Hindi passages (normal Unicode Hindi) for the Library; the app turns them into Kruti Dev keys |
| `src/course.js` | Beginner course: 30 lessons (US keyboard), exercise text, pass rules and stars (no UI) |
| `src/kruti-course.js` | Hindi course for the Kruti Dev 010 font (Remington Gail layout): lessons, Hindi words and sentences in Kruti Dev keystrokes, and converters both ways: Kruti Dev to Unicode (to show typed text as Hindi) and Unicode to Kruti Dev (for Hindi passages, pasted AI answers and own texts) |
| `src/words.js` | Common words used by course drills |
| `src/keyboard.js` | On-screen keyboard with finger colours, next-key highlight and finger hints |
| `src/course-ui.js` | Course and Lesson screens |
| `src/exam.js` | Exam presets (SSC CHSL, SSC CGL DEST, CPCT, RRB NTPC, custom) and exam scoring: word-by-word comparison, full and half mistakes, gross and net speed, key depressions per hour, pass checks (no UI) |
| `src/exam-ui.js` | Exam tab (choose an exam, change its rules, start it on the plain exam screen) and the exam part of the result page |
| `src/progress.js` | Daily practice time, streaks, badges, level points and the weekly report with most improved keys (no UI) |
| `src/progress-ui.js` | Goal ring in the top bar, the Progress page, reminders, Quotes and Stories in the Library, file import, quick settings on the test screen |
| `src/stories.js` | Famous quotes (English and Hindi) and long stories typed in parts |
| `src/dropdown.js` | Themed dropdowns that replace the Windows-drawn select popups |
| `src/index.html`, `src/styles.css` | Layout and the "Editorial Typewriter" theme (Paper light / Slate dark), based on `design/` |
| `scripts/make-icon.js` | Draws the app icon (`npm run icon`) |
| `src/hindi-chart.js` | The Kruti Dev 010 keyboard chart (both keyboards, rules, every letter, Alt codes). Shown on the **Hindi chart** tab, which can save it as PDF or HTML |
| `scripts/make-hindi-chart.js` | Prints the same chart to `Kruti-Dev-010-Keyboard-Chart.pdf` without opening the app (`npm run chart`) |
| `Webpage/` | Source of the download website (landing page, install guide for the SmartScreen warning, About, FAQ). Built into `dist/website/` by `scripts/build-site.js`; screenshots by `scripts/make-site-shots.js` (`npm run site:shots`) |
| `src/assets/` | App icon, bundled fonts (Newsreader, Plus Jakarta Sans, JetBrains Mono, OFL) and icons (Material Symbols, Apache 2.0). Recreate with `npm run assets` |

## Where data is saved
Everything stays in `%APPDATA%\Typing Practice\`:
- `profiles.json`: the list of profiles and which one is active.
- The first profile keeps its `history.json`, `settings.json`, `texts.json` and `course.json` (saved "My texts") directly in that folder, so data from older versions carries over.
- Each profile also has `course.json` (progress, stars and weak-key statistics for the English and the Kruti Dev course) and `progress.json` (practice minutes per day, badges, story parts done).
- `backups\before-restore-<time>.json`: a copy of all profiles, written automatically just before a backup is restored.
- `fonts\kruti-dev-010.ttf`: the Kruti Dev font file, if you loaded one in the app (only needed when the font isn't installed in Windows).
- Every other profile has the same files in `profiles\<id>\`.
