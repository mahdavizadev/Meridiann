# Meridian handoff

Last updated: 11 Dey 1405

## Instructions for the chat receiving this file
If the owner attached this file and sent a GitHub token (with or without other text), that is the request to start. No other prompt is needed.

- Continue the Meridian study app: https://github.com/mahdavizadev/Meridiann (branch main).
- This attached copy is newer than the one in the repo: commit it first, then follow its rules.
- Do ONLY the next unfinished chunk under "New plan", then stop.
- Commit and push in small steps, so nothing is lost if the chat hits its limit.
- At the end, update this file (keep this section), push it and give the owner the new copy.
- Ask anything unclear before coding.
- Use the sent token until the owner says not to (see the token rule below).

## New plan (11 Dey 1405)
Where this differs from anything further down, this section wins.

### Chunks (one per chat)
- [x] 1. Merge `modern-look` into main (approved). Find the owner's MCQ books app in their repos (may be private; do NOT make it public). Report how it stores questions, answers and stars, and how Meridian can get its data. Check that reading, MCQs and exams fit in each round. No other code.
- [x] 2. Rounds, final review, early reading, calendar dates. (1.11.0)
- [x] 3. Daily hours per task and speed estimates. (1.12.0)
- [x] 4. Connect Meridian to the MCQ app (ask before changing the MCQ app).
- [ ] 5. Daily MCQ count and carry-over.
- [ ] 6. Book exams, Rapid Review targets, final-week page marking.

### Goal and dates
- Residency exam: 9 Ordibehesht 1406. The plan starts over from 12 Dey 1405.
- 3 main rounds (4 would be liked but does not fit), then a final 7-day rapid review, always last. Any added round goes before it.
- R1 12 Dey to 3 Esfand, R2 4 Esfand to 5 Farvardin, R3 6 Farvardin to 1 Ordibehesht, final 2 to 8 Ordibehesht. Replace the old round dates.
- No rest days.

### Early reading (ON in round 1)
- Ortho, Psychiatry, Pathology, in parallel with the main books. They are already last in the list.
- Reading only: no MCQ, book exam or rapid review until each book's normal turn.

### Time
- 9 to 10 hours a day (use 9.5, editable).
- Show sensible hours per task from the day's workload and total hours. Rough split: reading 65%, MCQ 25%, Rapid Review 10% (workload may shift it).
- Reading speed per 30 minutes: 25 pages in some books, 18 to 20 in most, about 10 in a few. Reading includes a daily review where Anki cards are made. Do not be too generous.
- MCQ speed: 3 to 6 a minute. Be careful.
- Starting guesses (editable): 35 pages/hour in R1, 40 in R2, 50 in R3; 3 MCQs a minute. Correct them from actual times.

### MCQs
- Per book: pages read today / all pages in the book x total questions. Missed days carry over.
- R1: all questions. R2 and R3: starred ones PLUS any question not studied in earlier rounds.
- Stars are set in R1 and can be added or removed in R2 and R3.
- In R2 and R3, "total questions" means the book's starred + unstudied questions at the start of the round.
- About 22,000 questions now; two books of about 700 each are not imported yet.

### Exams
- Main exams are in the app calendar and can be moved. Two comprehensive exams are available on 3 and 4 Ordibehesht (the calendar shows 3 and 6: ask the owner). Leave them; the owner decides then whether to attend.
- One single-subject exam per book or subject: mostly 60 questions, some about 30, Pediatrics and Surgery 120. About 0.3 of a day per 60 questions (scale the others). All in R1, when that book's normal reading ends. Remind, and allow recording a score.

### Rapid review
- The sheet is about 500 pages. Aim: 70 after three rounds by dropping facts that are too easy (suggested 250 after R1, 130 after R2, 70 after R3).
- Final week: all books again in 6 days; day 7 morning, the hard books (perhaps early ones in the order); day 7 afternoon, the 70-page sheet.
- A full reread is about 1,370 pages a day. Suggested, not yet confirmed: mark pages in R3 and reread only those.

## Chunk 1 report (11 Dey 1405)
### MCQ app
- `MCQBooks/` in https://github.com/mahdavizadev/Android (main). This repo is PUBLIC, including the app's debug signing key (`debug.keystore.base64`). Nothing was changed there.
- `com.mcqbooks.study`, 1.28.1 (versionCode 65), Kotlin. Offline, no INTERNET permission, no exported provider, `allowBackup=false`.
- Room database `mcq.db` (version 13). `books` (unique name); `questions`: `answerLabel`, `answerImagePath` (answer is the printed image), `starred`, `seen`, `seenCount`, `removed`. Star changes per round in `star_events`; right/wrong history in `question_stats`; visits in `round_visits`.
- Settings has a progress export (JSON). It lists only touched questions (except text books' source), so it has no per-book totals.
- It has its own daily plan (Today card) and calendar, with 4 old rounds.

### How Meridian can get the data
- Proposed, needs the owner's OK: a small read-only ContentProvider in MCQ Books giving per book total, starred, unstudied and answered today, limited to Meridian's package and certificate. Meridian reads it with a small native plugin. Book names need a mapping.
- Without changing MCQ Books: importing the export file by hand, but totals would have to be typed.

### Fit check
Assumes 9.5 h; 8,222 pages (the 27 books); 23,400 questions; 3 MCQs a minute; 35/40/50 pages an hour; Rapid Review 0.95 h a day; about 7.2 days of book exams in R1; each calendar exam costs one day.
- R1 (52 days, about 43.8 usable): 188 pages and 534 questions a day, about 9.3 h. Fits, with almost no margin.
- R2 (31 days, 29 with 2 exams): 284 pages, 7.1 h reading. MCQs fit only if starred + unstudied is at most about 7,500 (32%).
- R3 (27 days, 22 with 5 exams): 374 pages, 7.5 h reading. At most about 4,000 questions (18%).
- If calendar exams cost no time: about 46% in R2 and 51% in R3.
- The final 7 days were not checked (see Rapid review).

### Open questions
- Comprehensive exams: 3 and 4, or 3 and 6 Ordibehesht? (MCQ Books' calendar has 3 and 6 Ordibehesht 1406.)
- How much of a day does each calendar exam take?
- OK to change MCQ Books as above (chunk 4)?

## Chunk 2 notes (11 Dey 1405)
- Version 1.11.0 (versionCode 19). **Not on GitHub and no APK yet:** the chat's push was refused ("Claude doesn't have GitHub access" for the account), with the token too. Push it first (owner connects GitHub in claude.ai, or a chat that can push applies the ZIP), then check the Actions build.
- Rounds are now fixed calendar dates (`roundDates` in `planner.ts`): 52/31/27 days plus `final: 7`. Rest and mock days lower the study days inside a round; they no longer push its end.
- Final review: 6 reading days over all books; day 7 only shows a text (hard books, then the 70-page sheet). Added rounds go before it.
- One-time restart in `src/lib/meridian/new-plan.ts` (`plan.v = 2`): position and day log reset; books, own marks, tasks and time records kept; Ortho, Psychiatry, Pathology set to early; exam date 9 Ordibehesht.
- Exams added as mock days (movable under Settings, Rest and mock days): 11/1, 12/7, 12/26, 1/7, 1/13, 1/16, 1/22, 1/28 at half a day; 2/3 and 2/4 at a full day (attending decided then). Owner confirmed 3 and 4 Ordibehesht and half a day.
- **Fit:** the chunk 1 check left out the 1,117 early pages. With book exams R1 needs about 10 h a day (213 pages, 534 questions). Owner chose to keep all three early books and about 10 h (set hours to 10 in chunk 3).
- For chunk 3: the time estimator still uses 4 min a page in R1 (day 1 shows about 12 h for reading alone). Replace with 35/40/50 pages an hour and 3 MCQs a minute.
- MCQ Books' own calendar still has the old 4 rounds; not changed (ask in chunk 4).
- Passed type-check, 65 tests, web build, headless browser check. Not tested on a phone; the Android build has not run.

## Chunk 3 notes (11 Dey 1405)
- 1.11.0 is pushed (`0c2c913`), APK build passed: https://github.com/mahdavizadev/Meridiann/actions/runs/53163872025
- Version 1.12.0 (versionCode 20), commit `563bff0`, APK build passed: https://github.com/mahdavizadev/Meridiann/actions/runs/53164192952
- Speeds: 35/40/50 pages an hour in rounds 1/2/3 (final uses round 3), 3 MCQs a minute, Rapid Review 1.5 min a page. Typed as pages an hour and questions a minute under Edit tasks. Speeds typed in older versions are kept.
- Actual times correct them: average of the last 7 entries per task, book and round; a book with none uses the task's other books.
- Daily hours: 10 is filled in if never set (Settings, Study day). A half day has half.
- Hours per task (`timePlan` in `time.ts`): nothing is padded, spare time is shown. Over the limit, reading, MCQ and Rapid Review are cut in proportion to their work. 65/25/10 is used only for a task with no estimate. Owner may prefer all 10 h to be shared out: not asked yet.
- MCQ and Rapid Review amounts are still typed by hand (chunk 5 computes MCQ).
- Passed type-check, 66 tests, web build, headless browser check. Not tested on a phone.
- Next: chunk 4. Ask before changing the MCQ app (open question in "Chunk 1 report").

## Chunk 4 notes (11 Dey 1405)
Split into parts to stay inside chat limits. One chat may do more than one.
- 4a: MCQ Books read-only provider (needs the owner's OK), version bump, APK build.
- 4b: Meridian native plugin that reads it, and `<queries>` in the manifest.
- 4c: book name mapping, and keeping each book's starred + unstudied count at the start of R2 and R3.

Checked, no app code changed:
- MCQ Books is still 1.28.1 (versionCode 65). The token can push to both repos. Both repos are public.
- The provider needs no database change: total, `starred`, `seen` (unstudied = not seen) and `lastSeenAt` (answered today) are enough.
- The Meridian certificate fingerprint is needed to limit the provider. Job logs can't be downloaded from the chat sandbox; have the Meridian workflow print it as a `::notice::` and read the check-run annotations.
- (Settled by 4a: a read-only provider, and a new calendar in MCQ Books.)
- **4a done** (found already pushed, not recorded): MCQ Books 1.29.0, Android commit `e1be214` (`data/share/MeridianProvider.kt`), and `4e5160a` changes its calendar to three new rounds from 12 Dey 1405. APK build passed: https://github.com/mahdavizadev/Android/actions/runs/53165987976
- **4b done:** Meridian 1.13.0 (versionCode 21), commit `1f32246`: `McqBooksPlugin.java`, `<queries>` in the manifest, Settings > MCQ Books > Read question counts (`mcq-books.tsx`). Nothing is saved yet. Type-check, 67 tests, web build and APK build passed: https://github.com/mahdavizadev/Meridiann/actions/runs/53167024375 The link between the two apps is not tested on a phone.
- **4c done:** Meridian 1.14.0 (versionCode 22), commit `1a4fdd6`. MCQ books match by name, by volumes ("name 1, 2, 3"), or by hand under Settings > MCQ Books (`matchBooks` in `mcq.ts`). In rounds 2+ each MCQ book's starred + unstudied count is saved once (`mcq.pool[round]` in the planner, keyed by MCQ name), on app start, return or planner change (`native-mcq.ts`). Setting an earlier round drops later counts. Type-check, 69 tests, web build and APK build passed: https://github.com/mahdavizadev/Meridiann/actions/runs/53167553144 Not seen on screen or tested on a phone.
- The count is taken when Meridian's round is advanced (by hand), so the owner should open Meridian and start the round before doing its MCQs.
- **Next: chunk 5.** Use `matchBooks`, `mcq.pool` (R2+) and MCQ `total` (R1, not saved yet). Phone test of the MCQ link is still pending.

## Install fix (12 Dey 1405)
- The 4a MCQ Books (1.29.0, versionCode 66) was built from an old `main`. The newer app is on `mcq-books/design-2027` (1.29.17, versionCode 83), so 66 would not install over it (likely cause; the owner's installed version is not confirmed).
- MCQ Books 1.30.0 (versionCode 84), commit `1d09b84`, on `design-2027` and `main`: 1.29.17 plus the Meridian link and new rounds. Same signing key. Build and tests passed: https://github.com/mahdavizadev/Android/actions/runs/53168100246
- Never tell the owner to uninstall MCQ Books: `allowBackup=false`, data would be lost.
- Before changing MCQ Books, check every branch for the highest versionCode.
- Waiting for the owner: does 1.30.0 install, and does Settings > MCQ Books > Read question counts work? Then chunk 5.

## Rules for every chat
- **Token:** the owner allows using the pasted token until they say stop. Never write it into a file, commit, ZIP or git config. Never force-push. It expires 6 Bahman 1405. The repo is public.
- **Update this file** after each task (status, notes, date), commit it to the repo root, and give the owner the new copy. Use `[skip ci]` for commits that only change documents.
- After each step, give the full project as a ZIP and say clearly what you couldn't test.
- Use the Jalali calendar for all dates, in replies and in the app.
- Don't delete features or data without asking.
- Keep the app ID `app.meridian.study`, the Capacitor scheme and hostname, the four `MERIDIAN_*` secrets and `patches/configure-meridian-signing.py`. The new APK must install over the old one.
- Keep the storage keys `meridian`, `meridian-plan`, `meridian-theme`, `meridian-planner`.
- Raise `versionCode` and `versionName` for each APK.

## Current state
- Version 1.4.0 (versionCode 8): first half of chunk 3. Commit `9693522`. Build passed: https://github.com/mahdavizadev/Meridiann/actions/runs/53149263164
- Passed type-check, 48 tests, the web build and a headless browser check. Not tested on a phone.
- Per-day task logic is `tasksFor` and `upgradeTasks` in `src/lib/meridian/day-tasks.ts`. A task's `target` is the full-day amount.
- Version 1.4.1 (versionCode 9): chunk 3 part 2a, task day changes at the chosen day start (tasks, study log, 7-day chart, widget, notification, Android day receiver). Commit `44819c8`, 49 tests, build passed (Java compiled): https://github.com/mahdavizadev/Meridiann/actions/runs/53151085733 Not tested on a phone. The check-in streak and message alarms still use the calendar day.
- Version 1.4.2 (versionCode 10): chunk 3 part 2b. Main book and Early reading are tasks: today's range and pages read from the planner, a tick marks the whole range, each can be turned off. Partial reading is still entered with Stop today on the planner card. Commit `49418bb`, 50 tests, build passed: https://github.com/mahdavizadev/Meridiann/actions/runs/53151740343 ; not checked in a browser or on a phone.
- Version 1.4.3 (versionCode 11): chunk 3 part 2c. Own numeric tasks can count pages, questions or cards (`unit` on the task, `unitOf` in `day-tasks.ts`); MCQ is always questions, Rapid Review always pages. Old numeric tasks stay without a unit. Commit `c4a607a`, type-check, 51 tests and web build passed, adding a cards task checked in a headless browser, APK build passed: https://github.com/mahdavizadev/Meridiann/actions/runs/53152537088 Not tested on a phone.
- Version 1.5.0 (versionCode 12): chunk 4, time estimator (`src/lib/meridian/time.ts`). Guesses are editable under Edit tasks; actual minutes are entered once a task is done (reading: once any page is read) and stored in the planner's `times` by task, book and round. Commit `7535be7`, type-check, 52 tests and web build passed, reading and MCQ time entry checked in a headless browser, APK build passed: https://github.com/mahdavizadev/Meridiann/actions/runs/53153168493 Not tested on a phone.
- Version 1.6.0 (versionCode 13): chunk 5, Today. A round that runs out asks: add study days, or skip the rest and start the next round. "Earlier days and undo" on the planner card logs reading for a missed day (up to 7 back, not before a later entry) and undoes a logged day and everything after it. The card shows days ahead or behind. Commit `2ab3a08`, type-check, 57 tests and web build passed, overrun, add-day and undo flows checked in a headless browser, APK build passed: https://github.com/mahdavizadev/Meridiann/actions/runs/53153815092 Not tested on a phone.
- Ahead/behind is measured from `anchor` in the planner state (reset when the position or round is set by hand, a round is started or days are added; for older data, the last study day before the update). The day log is `log` (last 60 days with reading).
- Version 1.7.0 (versionCode 14): chunk 6 part 1. Tabs are Today, Progress, Settings; Diagrams and Message lines open from buttons on Progress. Progress (`src/lib/meridian/progress.ts`) shows the current round by book with finish dates at the real pace, and the rounds list (no dates for later rounds). Commit `db441a0`, type-check, 58 tests and web build passed, APK build passed: https://github.com/mahdavizadev/Meridiann/actions/runs/53154267541 Not checked in a browser or on a phone.
- Version 1.8.0 (versionCode 15): rest of chunk 6. Widget and notification rows for the reading tasks show the page range (future days assume nothing more is read until the app is opened). Progress estimates later rounds at the current pace. Today: larger countdown, small motivational line. Commit `4a9807b`, type-check, 61 tests and web build passed, APK build passed: https://github.com/mahdavizadev/Meridiann/actions/runs/53154757950 Not checked in a browser or on a phone.
- Version 1.8.1 (versionCode 16): the owner's 27 books (`src/lib/meridian/my-books.ts`, page 1 to the given number, none hard or early) fill the list only when it is empty. Commit `6dda048`, type-check, 61 tests and web build passed, APK build passed: https://github.com/mahdavizadev/Meridiann/actions/runs/53155105565 Not checked in a browser or on a phone.
- Version 1.9.0 (versionCode 17): Settings tidied. All sections start closed; the book plan is split into Books (one row per book, tap to edit), Rounds (one field per round, add/remove), Study day, Rest and mock days, Where you are. Commit `f416c06`, type-check, 61 tests and web build passed, APK build passed: https://github.com/mahdavizadev/Meridiann/actions/runs/53155997615 Not checked in a browser or on a phone.
- Version 1.10.0 (versionCode 18): visual refresh (floating tab bar, sans headings, countdown card, round checkboxes, inputs, progress bars, reading card). No logic changes. Approved and merged into main on 11 Dey 1405 (commit `33e0db1`, 61 tests and web build passed, APK build passed: https://github.com/mahdavizadev/Meridiann/actions/runs/53162107683). Not tested on a phone.
- Next: chunk 4 of "New plan". The phone check is still pending. The calm style was applied to Today's countdown and message only; Settings, Progress and the task list were not restyled.

## Earlier chunks (history)
1. Data safety: done and built; waiting for the phone check.
2. Settings: done.
3. Tasks: done.
4. Time estimator: done.
5. Today: done.
6. Three tabs, calm style, Progress tab, widget and notification, tests: done except the full restyle.

- Progress is stored as last page read per book id. Old page-count positions are converted on load (`upgrade` in `planner.ts`).
- The app has one exam date (`examDate` in the `meridian` store); the planner's old one is moved there on first open of Today.
- Nothing has been tested on a phone.
- The planner is `src/lib/meridian/planner.ts` (logic), `planner.test.ts` and `src/components/meridian/planner-card.tsx` (shown on Today).
- Early pages still unread when the main route reaches the early books are spread over the rest of the round.
- Original order: fix build, wait for install check, Today mockup, then the rest. The mockup was never made. The owner then said "Do the things I asked", and building started.

## Fix first
- [x] Positions are page counts, so editing or reordering books mid-round moves the current page. Store book + page.
- [x] "Stop today" with a page that isn't found silently resets today. Show an error.
- [x] Persian digits are not accepted in dates and numbers.
- [x] The planner has its own exam date, separate from the app's older one. Merge them.

- [x] Setting the current page by number alone jumped to the first book with that number; now book + page
- [x] Task end date and "done by" date are Jalali

## Goal
An efficient, professional, no-fuss study planner that keeps me focused. I'm preparing for the Iran residency exam.

## Tasks
Marks: [x] done in code, [ ] not done. "Partly" says what is missing.

### Build
- [x] Build from committed source, signed with the same key

### Layout
- [x] Three tabs only: Today, Progress, Settings
- [x] Move Diagrams and message lines out of the main bar (keep the features)
- [ ] One calm style (partly: Today countdown and message line), large numbers, little text; motivational message is one small line
- Rule: no focus timer

### Settings (book plan moved here; the tab is now called Settings)
- [x] Books in study order, reorderable: name, first page, last page, skipped ranges, hard, early reading
- [x] Rounds (default 3) with study days each, one after another from a start date; warn if they don't fit before the exam
- [x] Starting point: current round and page (main and early)
- [x] Residency exam date
- [x] Mock exam dates marked 1, 0.5 or 0 study day
- [x] Rest days marked 1, 0.5 or 0; unmarked = 1 (old text-box lines became rest days)
- [x] New study day starts at a chosen time, default 3 a.m. (also tasks, study log, widget and notification since 1.4.1)
- [x] Available study hours per day

### Tasks (replace the default list, keep old records)
- [x] Main book (pages, set by planner)
- [x] Early reading (pages, set by planner)
- [x] MCQ (questions, I set the daily amount)
- [x] Exam (appears automatically on mock exam days)
- [x] Rapid Review Sheet (pages, I set the daily amount)
- [x] My own tasks (pages, questions, cards or checkbox); any task can be turned off

### Calculation
- [x] Daily pages = pages left in round ÷ study days left; half day half, 0 day none
- [x] Scale other daily amounts the same way
- [x] Hard pages count 1.5 (editable)
- [x] A range continues into the next book
- [x] Behind: daily pages go up. Ahead: down
- [x] Round's days run out with pages left: ask me what to do

### Early reading
- [x] One book at a time, plus early-reading books beside the main route from day 1; done when the main route reaches the first of them; read again in normal turn
- [x] Even daily total, split by pages each side has left
- [x] Test: 1600 + 400 pages, 60 days = 32 + 8 on days 1-50, 40 main on days 51-60
- [x] On/off switch per round: on in round 1, off in others by default

### Time estimator
- [x] Time = amount × minutes per unit
- [x] Editable guesses: main and early 4 min/page in round 1, 2.5 later (hard × 1.5); MCQ 2 min/question; Rapid Review 1.5 min/page; own tasks I enter
- [x] After Done, optionally enter actual time (no timer)
- [x] Average of last 7 entries per task, book and round; guess until there are entries
- [x] Day's total time, with a warning if over available hours

### Today screen
- [x] Countdown, "Round 1 of 3", page ranges, estimated time
- [x] "Done" or "Stop today" (last page read, main and early); new pace shown at once
- [x] Today's range stays fixed; new pace from next day
- [x] Undo or correct an entry; log a missed day
- [x] Days ahead or behind

### Other
- [x] Progress tab: per round and book, expected finish date at real pace (later rounds estimated at the current pace)
- [x] Widget and notification show today's page range
- [x] Backup export and import include books, calendar, tasks, progress (Android: share sheet; not tested on a phone)
- [ ] Tests for all calculations (partly: Jalali and early-reading tests)

## Developer notes
- Install: `npx -y npm@11 ci`
- Check: `npm run typecheck`; run the test files listed in the workflow; `npm run build:android`
- Capacitor sync needs Node 24: `npx -y node@24 node_modules/@capacitor/cli/bin/capacitor sync android`
- `npm test` already had 8 failures in `grok-pwa-plugin` (web only).
- The APK is built by GitHub Actions on each push to `main`. In chat sandboxes the Android build and artifact download have been blocked; check the run through the GitHub API.
- Commit with the same author as earlier commits.
- Old saved task lists keep every task (including the Anki ones); MCQ and Rapid Review became numeric once.
