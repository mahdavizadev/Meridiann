# Meridian progress

## Home screen and notifications
- The source already supports one active/spotlight message at a time, multiple scheduled messages per day, independently configurable visibility for Today's Focus and Log, and an editable morning notification defaulting to 06:10.
- Updated the Today screen presentation: compact exam countdown at the top, reduced vertical gaps, and a larger message spotlight.
- Existing native notification scheduling and its Android exact-alarm/battery guidance are preserved.

## Build
- GitHub Actions extracts the committed `Meridian-source.zip`, applies the reviewed home-screen patch, installs locked dependencies, type-checks, runs Meridian tests, syncs Capacitor, and builds a debug APK.
- The workflow uploads the APK as `Meridian-debug-APK`.
- The same workflow runs on the feature branch so the exact proposed commit can be built before merging.

## Verification
- Source patch and workflow are committed on a feature branch; not yet merged.
- Tests and APK build have not run yet.
- No APK is available until GitHub Actions completes successfully.
