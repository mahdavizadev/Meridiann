# Meridian handoff

Last updated: 11 Dey 1405

## Prompt for the next chat
Copy this, paste your token on the marked line, and attach this file.

```
Continue my Meridian study app: https://github.com/mahdavizadev/Meridiann (branch main).
Read HANDOFF.md first and follow its rules. Do the next unfinished task.
When you finish each task, update HANDOFF.md, push it, and give me the new file.
Use this GitHub token until I tell you not to: [PASTE TOKEN HERE]
```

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
- Version 1.2.0 (versionCode 6): full backup and Jalali task dates (chunk 1). Commit `9c08258`. Build passed: https://github.com/mahdavizadev/Meridiann/actions/runs/53146418177
- Passed type-check, 43 tests, the web build, Capacitor sync and a headless browser export/restore. Not tested on a phone.
- New plugins: `@capacitor/filesystem`, `@capacitor/share`. Backup logic is in `src/lib/meridian/backup.ts`.
- Next: chunk 2.

## Chunks (one per chat)
1. Data safety: done and built; waiting for the phone check.
2. Settings: move book plan, mock dates, rest days, day start, study hours, early-reading switch.
3. Tasks: the six task items and scaling daily amounts.
4. Time estimator.
5. Today: round overrun, undo and missed days, days ahead or behind.
6. Three tabs, calm style, Progress tab, widget and notification, tests.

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
- [ ] Three tabs only: Today, Progress, Settings
- [ ] Move Diagrams and message lines out of the main bar (keep the features)
- [ ] One calm style, large numbers, little text; motivational message is one small line
- Rule: no focus timer

### Settings (the book plan now sits on Today; move it here)
- [x] Books in study order, reorderable: name, first page, last page, skipped ranges, hard, early reading
- [x] Rounds (default 3) with study days each, one after another from a start date; warn if they don't fit before the exam
- [x] Starting point: current round and page (main and early)
- [x] Residency exam date
- [ ] Mock exam dates marked 1, 0.5 or 0 study day (partly: share one text box with rest days)
- [ ] Rest days marked 1, 0.5 or 0; unmarked = 1 (partly: text box only)
- [ ] New study day starts at a chosen time, default 3 a.m. (partly: fixed at 3 a.m.)
- [ ] Available study hours per day

### Tasks (replace the default list, keep old records)
- [ ] Main book (pages, set by planner) (partly: on planner card only)
- [ ] Early reading (pages, set by planner) (partly: same)
- [ ] MCQ (questions, I set the daily amount)
- [ ] Exam (appears automatically on mock exam days)
- [ ] Rapid Review Sheet (pages, I set the daily amount)
- [ ] My own tasks (pages, questions, cards or checkbox); any task can be turned off

### Calculation
- [x] Daily pages = pages left in round ÷ study days left; half day half, 0 day none
- [ ] Scale other daily amounts the same way
- [x] Hard pages count 1.5 (editable)
- [x] A range continues into the next book
- [x] Behind: daily pages go up. Ahead: down
- [ ] Round's days run out with pages left: ask me what to do (partly: only says to raise the days)

### Early reading
- [x] One book at a time, plus early-reading books beside the main route from day 1; done when the main route reaches the first of them; read again in normal turn
- [x] Even daily total, split by pages each side has left
- [x] Test: 1600 + 400 pages, 60 days = 32 + 8 on days 1-50, 40 main on days 51-60
- [ ] On/off switch per round: on in round 1, off in others (partly: fixed that way)

### Time estimator
- [ ] Time = amount × minutes per unit
- [ ] Editable guesses: main and early 4 min/page in round 1, 2.5 later (hard × 1.5); MCQ 2 min/question; Rapid Review 1.5 min/page; own tasks I enter (partly: book guesses fixed in code)
- [ ] After Done, optionally enter actual time (no timer)
- [ ] Average of last 7 entries per task, book and round; guess until there are entries
- [ ] Day's total time, with a warning if over available hours (partly: book time only)

### Today screen
- [x] Countdown, "Round 1 of 3", page ranges, estimated time
- [x] "Done" or "Stop today" (last page read, main and early); new pace shown at once
- [x] Today's range stays fixed; new pace from next day
- [ ] Undo or correct an entry; log a missed day (partly: undo today only)
- [ ] Days ahead or behind

### Other
- [ ] Progress tab: per round and book, expected finish date at real pace
- [ ] Widget and notification show today's page range
- [x] Backup export and import include books, calendar, tasks, progress (Android: share sheet; not tested on a phone)
- [ ] Tests for all calculations (partly: Jalali and early-reading tests)

## Developer notes
- Install: `npx -y npm@11 ci`
- Check: `npm run typecheck`; run the test files listed in the workflow; `npm run build:android`
- Capacitor sync needs Node 24: `npx -y node@24 node_modules/@capacitor/cli/bin/capacitor sync android`
- `npm test` already had 8 failures in `grok-pwa-plugin` (web only).
- The APK is built by GitHub Actions on each push to `main`. In chat sandboxes the Android build and artifact download have been blocked; check the run through the GitHub API.
- Commit with the same author as earlier commits.
