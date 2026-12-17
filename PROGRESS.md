# Meridian progress

## Home
- The Home tab is intentionally quiet: exam countdown at the top and the current static message as the main focus.
- Daily tasks, study logs, and charts are no longer on Home.
- Message selection follows exam phase and message history, not task completion.

## Study dashboard
- Added a separate Study tab with daily task progress, study-hour logging, question counts, and weak-topic notes.
- Added six selectable task templates: Main book, Anki – Main book, Anki – Compensation, Anki – Due, MCQ, and Rapid Review.
- Each task can be disabled or tracked as either a checkbox or a numeric daily target.
- Custom tasks can also be added.
- Weekly view charts study hours and shows task progress by day. A task appears only on days when it was part of that day's saved plan.
- Disabling a task does not erase its past progress. Legacy checkbox records are migrated into the new progress format.

## Messages and notifications
- The static 510-message bank remains integrated.
- Completing or editing study tasks does not reshuffle the motivational message or trigger a notification-plan rebuild.
- The configurable morning notification remains enabled by default at 06:10.
- Existing notification scheduling, permission guidance, and backup/import/export remain in place.

## Verification
- GitHub Actions runs TypeScript type-checking, Meridian tests, Capacitor Android sync, and a Gradle debug APK build.
- The final APK is published as the `Meridian-debug-APK` workflow artifact after the build and file-size checks pass.
