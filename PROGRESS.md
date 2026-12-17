# Meridian progress

## Home screen
- The Today screen now puts the exam countdown first and the single current message immediately below it as the visual spotlight.
- Reduced vertical spacing and moved the daily checklist below the message.
- Added independent Plan settings for showing or hiding Today's Focus and the study Log. Both default to hidden to keep the home screen uncluttered.
- Existing one-message-at-a-time display is preserved.

## Notifications
- Existing native Android local notifications continue to schedule multiple messages per day, including randomized schedules.
- Added an enabled-by-default morning message at 06:10, configurable in Plan.
- Existing notification permission, exact-alarm, and battery-optimization guidance is preserved. Android may still delay delivery if permissions or device battery restrictions prevent exact alarms.

## Build and verification
- GitHub Actions extracts the repository's committed `Meridian-source.zip` and applies `patches/apply-meridian-refresh.mjs` to the extracted source before building.
- JDK 21, Node 24, Android SDK 36, locked npm dependencies, TypeScript checks, Meridian tests, Capacitor sync, and Gradle debug APK build are part of the workflow.
- The APK artifact is uploaded as `Meridian-debug-APK`.
- Build commit `d600b23f3c3e65327a50ea4bec38e3fb2b21b00b` completed successfully; all test/build/verification/upload steps passed. APK package ID: `app.meridian.study`.
- A progress-only update and final build will follow so the exact PR head is verified.


## Motivational message bank
- Replaced the old built-in message library with the uploaded English-language bank.
- Source file contains 550 JSONL records: 400 original messages and 150 quotation entries.
- The build integration removes 40 repeated quotation entries, leaving 510 unique messages: 400 original messages and 110 distinct quotations.
- Quote attributions are displayed with the message; entries marked as popular/disputed attributions are explicitly labeled uncertain.
- Existing user-created custom lines, personal reasons, favorites, and message rotation/adaptive selection remain separate and are preserved.
- CI generates the typed app catalog from the JSONL source and tests its count, IDs, categories, and phase eligibility.

- Temporary extracted-source artifact is enabled for the current implementation pass.
