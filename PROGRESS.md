# Meridian progress

## Home screen and notification refinement

- Moved the exam countdown to the top of the Today screen.
- Made the daily message the primary, larger spotlight card and show its scheduled/delivered time.
- The home screen displays a single current or next scheduled message; the underlying schedule can still contain multiple messages per day.
- Added Home screen settings to show or hide Today’s focus and the study log. Both are hidden by default to reduce clutter; saved data is preserved.
- Added a dedicated morning notification, enabled by default at 06:10, independently of the random/fixed daytime schedule. Its time can be changed or the reminder disabled in settings.
- Updated Android notification channel/title for the morning message and other daily reminders.
- Removed obsolete future notification previews when the schedule is changed.
- Added notification-plan tests for the morning reminder and its settings.
- Bumped the local Zustand persisted-state version to 4; existing saved data remains merged with defaults.

## Verification status

- Meridian notification-plan, pace, and message-bank tests: passed locally (18/18).
- Full dependency installation/typecheck: not verified; npm ci did not complete in the available environment.
- Android APK build: not run.
- GitHub Actions build: pending upload of the updated source archive and merge of the workflow PR.
