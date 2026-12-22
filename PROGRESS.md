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

## Themes and notification presentation
- Added five coordinated themes: Obsidian, Ivory, Evergreen, Deep Blue, and Rosewood. The selected palette is applied to the app and Android dashboard notification.
- The collapsed notification is a compact study dashboard with task completion, study hours, and a progress bar; it contains no motivational quote or truncated message. Expanding the notification reveals the full daily message, task details, and hours.
- Android still controls the actual collapsed/expanded state and available height.

## Verification
- GitHub Actions runs TypeScript type-checking, Meridian tests, Capacitor Android sync, and a Gradle debug APK build.
- The final APK is published as the `Meridian-debug-APK` workflow artifact after the build and file-size checks pass.

## Android widget (v2)
- The message is the hero: about 60% of the widget, serif, auto-sized from 16sp to 36sp. The category label sits above it.
- Task status is quiet: a slim progress bar, small muted text, and done tasks fade with a strike-through.
- Only tasks enabled for today are shown, and numeric targets display like `MCQ · 20/50`.
- The widget asks the launcher for a 4x5 default size and stays freely resizable.
- The "Tasks first" layout is still available in Plan → Home-screen widget.
- Applied by patches/redesign-meridian-widget-v2.mjs after the earlier widget patches.
