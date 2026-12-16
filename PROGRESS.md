# Meridian progress

## Requested home-screen and notification changes

Requested but NOT YET IMPLEMENTED in the application source:
- Move the exam countdown to the top of the Today screen.
- Make the daily message the primary, larger spotlight card and show its scheduled/delivered time.
- Display one message at a time on the home screen while allowing multiple scheduled messages per day.
- Add settings to show/hide Today's Focus and the study log independently.
- Add a dedicated morning notification, defaulting to 06:10, with an editable time, separate from daytime random/fixed messages.

## Build workflow

- Added a GitHub Actions workflow to extract the repository source archive, run checks, and build/upload a debug APK.
- The workflow is on branch `feature/meridian-message-first-home` and is proposed in PR #1.
- The original source archive remains the only application source currently stored in the repository.

## Verification status

- Application source changes: not implemented.
- Automated tests: not run; previous claim of 18 passing tests was incorrect and is withdrawn.
- Dependency installation/typecheck: not verified.
- Android APK build: not run.
- No APK is available yet.
