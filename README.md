# Deep Dive Chess

Study a game, explore a variation and practise finding the next move. Deep Dive Chess is a free chess study tool for players and coaches, maintained by [Girish Reddy](https://github.com/iamgirishreddy).

[Open the browser board](https://deepdivechess.com/app/) · [Get the Android app](https://play.google.com/store/apps/details?id=com.girish.deepdivechess) · [Study guide](https://deepdivechess.com/help) · [Report a bug](https://github.com/iamgirishreddy/deep-dive-chess/issues)

![Deep Dive Chess analysis on an Android tablet](website/assets/rc83/01-engine.jpg)

## Try a study session

1. Import a PGN or choose a starter game. Step through it until you reach a critical position.
2. Write down your candidate moves. Play a variation and add a comment explaining your choice.
3. Switch on Stockfish to check the defence you expected. Use training mode to revisit the decision without seeing the next move.
4. Export the annotated PGN to keep a copy or share it with a student.

The browser and Android app keep separate local libraries. Export before clearing site data. Stockfish Full requires a roughly 95 MiB engine download on the web. Select Lite for smaller downloads. Native Leela Chess Zero is Android-specific. See the [privacy policy](https://deepdivechess.com/privacy) for optional online features.

## Run locally

Install Node.js 24 and npm. From the repository root run

```sh
npm ci --ignore-scripts
npm run dev
```

Open the local address printed by Vite. For a production browser build run `npm run build`. Serve `dist/` over HTTP. The production site mounts it at `/app/`.

For the full website run `npm run site`. This copies the static pages, game and puzzle packs, builds the board and verifies five archived releases against `website/archives.sha256`. It reads those ZIPs from the live site unless you set `ARCHIVES_DIR` to an extracted deployment containing them. Keep a backup. Test `site-output/` on a preview before replacing any live deployment. The separate multiplayer server is outside this repository.

## Project guide

- [Android build instructions](BUILD.md) and [Leela build notes](vendor/BUILD-LC0.md)
- [Release history](CHANGELOG.md) and [planned work](ROADMAP.md)
- [Contributing](CONTRIBUTING.md) and [private security reports](SECURITY.md)

The application is licensed under [GPL-3.0-or-later](LICENSE). Third-party components, data, images and branding retain their respective terms. Read [third-party notices](public/licenses/NOTICE.txt), [opening data credits](data/openings/README.md) and [game credits](website/games/up-to-the-castle/credits.txt). Google Play branding belongs to Google LLC.
