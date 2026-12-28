# Deep Dive Chess RC83

Android test build 1.0-rc83, version code 84. See public/licenses/NOTICE.txt and LICENSE. The supplementary opening tree uses the attributed game records in public/starter/legends.pgn and worlds.pgn. The derived example index is shared under CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/. Stockfish assets are prepared from the pinned npm dependency. Upstream source and build instructions at https://github.com/nmrugg/stockfish.js/tree/v19.0.1. External private test fixtures are omitted.

Install Node 24, JDK 21, Android SDK 36 and Build Tools 35.0.0. Use npm ci --ignore-scripts then npm run android:sync. From android run sh gradlew :app:bundleRelease. For a test build use npm run android:test-assets from the project root then sh gradlew -PisolatedPreview :app:assembleDebug from android. See vendor/BUILD-LC0.md and public/licenses.
