# Deep Dive Chess • RC98 full website

This is a source overlay for iamgirishreddy/deep-dive-chess. Extract it outside your clone. Never drag this archive, website/ or client/dist into Netlify. The only complete static output is website/site-output/ and the three functions are packaged separately by Netlify.

## 1. Merge locally with GitHub Desktop

1. Keep the current RC98 production deploy published. Record its deploy ID or permalink and retain your original private recovery files outside Git. Linking a repo or pushing a branch may trigger builds automatically. Leave the site unlinked or builds stopped while preparing this change.
2. In GitHub Desktop select the existing repository, fetch origin and update main with a clean working tree. Save any local work first. Create a local branch named rc98-full-site from main. Use Repository → Show in Explorer.
3. Copy netlify.toml, RC98-MERGE.md and the website folder from this package into that repository root. Merge folders. Compare any files changed since your baseline and keep newer independent edits. In particular check website/index.html for “Your chess study Room. Anywhere”, the opening-tree and board drawing images, Web app and Chess activities. Include website/.gitignore and website/.gitattributes. Never delete the existing project or copy a .git folder.
4. The repository root src/, public/, package.json, Android files and index.html stay on their existing RC83 track. For web changes, edit website/client/src/ from now on. No root npm workspace or Android changes are required. Leave any old output, restore script and pinned manifest out of the build. If main already has a separate Netlify configuration, reconcile it before proceeding. Do not commit private files left in your clone.
5. Review the changes in GitHub Desktop. Only the two root files and website/ should change. Check for missing files, secrets, local settings and generated builds. Do not push during local verification.

## 2. Build and preview on Windows

Use Node 24 and npm on a machine with access to the npm registry. No Java, Android SDK, old deploy, restore.mjs or Netlify token is needed. From the repository root in PowerShell, run each line and stop on any error.

    cd website
    npm ci
    npm run build
    py -m http.server 4173 --bind 127.0.0.1 --directory site-output

If Python is unavailable, use npx --yes http-server site-output -a 127.0.0.1 -p 4173 -c-1 instead. Open http://127.0.0.1:4173/ and stop with Ctrl+C. A plain file server tests static routes only. Use /privacy.html locally. Netlify handles /privacy and server functions.

The outer lockfile keeps the three functions on their RC98 dependencies. The build installs the separate client lockfile, generates openings and Stockfish from local data and npm, runs TypeScript and Vite, copies selected public files, replaces the two public game URL markers, adds the fresh app under /app/ and runs checks. Allow space for the roughly 99 MB full engine plus dependencies. npm test repeats checks after a build. For a static-only edit after building, run node assemble.mjs then npm test inside website. The output directory is cleared each time.

## 3. Private configuration for the eventual Netlify connection

Use the existing Netlify site to preserve its domain and Blobs stores. Configure values in Netlify outside Git. Restrict production values to production. Never give untrusted previews access to private settings. The production guard requires all four nonempty settings at build time. Give the two account variables Functions scope as well. Only the two game endpoints are inserted into static files. Never prefix private values with VITE_.

| Variable | Scope | Value to recover privately from the original RC98 Full Site |
| --- | --- | --- |
| DDC_GOOGLE_CLIENT_ID | Builds and Functions | Google web client ID from the client constant in accounts.mjs. No client secret. |
| DDC_OWNER_EMAILS | Builds and Functions | Comma-separated owner addresses from the owners set in accounts.mjs, without quotes or brackets. |
| DDC_COMBAT_ORIGIN | Builds | Existing public HTTPS origin from originCF in public/games/chess-combat/combat.js. No path or token. |
| DDC_CASTLE_URL | Builds | Existing public wss URL ending in /race from public/games/up-to-the-castle/config.js. |

Copy only the values into site settings. Never commit those original files. Keep the existing external multiplayer services, Google authorized origin and production domain https://deepdivechess.com unchanged. The private services, databases and user accounts are outside this package. Missing sign-in configuration fails closed. A nonproduction local build can run without any settings. It will not provide live multiplayer or real account access. A green build does not validate credentials or connectivity.

## 4. Later Git integration and release checks

When ready for a separate deployment decision, review the branch and merge through your usual GitHub workflow. Production should follow main only after local checks and configuration. A push to a connected site may publish automatically. Avoid pointing the existing live site at RC83 main before this merge. Keep the previous production deploy available for rollback.

The root netlify.toml sets base website, build command npm run build, publish site-output and functions netlify/functions relative to the base. From the repository root those paths are website/site-output and website/netlify/functions. Leave the package directory unset. Remove stale UI overrides, old restore commands and build-ignore rules that skip website changes. Check the resolved paths before enabling automatic builds.

Before publishing, check a separate approved preview. Confirm /, /app/, /games/, all five games, /coach, /admin, /history, /help, /source, /privacy and /privacy.html. Check the exact Play Console URL without signing in, including actual policy text. Confirm three functions are listed. RC98 intentionally returns 410 for the retired arena endpoint. GET requests to account and combat should return 405. Use an authorized environment for login, admin access, two-player games and castle races. Production origin checks should remain intact. If anything fails, keep the existing RC98 deploy or restore the recorded deploy and fix the branch before retrying.

## 5. Future edits

- Homepage, navigation, guides and privacy live directly in website/. Existing file edits need only the changed source files. Add new public static paths to website/site-files.json. This list has no hashes or remote asset fetches. Never add private paths.
- Games live in website/games/. The two endpoint placeholders are filled at build time. Keep them in source. Function handlers live in website/netlify/functions/ with helper modules beside website/package.json.
- The React app lives in website/client/. Static app inputs belong in client/public/. The scanner models and game media are runtime assets. No old compiled Vite bundles are needed.
- Keep both package lockfiles. Commit the relevant lockfile if dependencies change. Never commit node_modules, client/dist, site-output, accounts data, environment files or release bundles.
- The five legacy source ZIPs and their checksum list are excluded. The source page offers email requests for those older releases and links to the new web source on main after merge. Keep the originals accessible privately. If old download URLs must remain active, arrange independent hosting and redirects for those exact files before switching. Review distribution obligations for older releases before removing existing direct downloads.
- Git records the changed files. Each enabled production build assembles a complete website again. Future edits to the old root app do not automatically flow into website/client/.

## Local verification performed

A clean installation with Node 24 rebuilt the app from RC98 source. Every rebuilt app file matched the RC98 Full Site copy byte for byte. Eight obsolete hashed bundles were omitted. The homepage, games directory, five game pages, guide pages, privacy and source pages loaded locally. The app opened an advanced endgame. The updated homepage fit 360, 768 and 1440 pixel widths. All three handlers loaded and returned expected method or retirement responses both directly and in local esbuild bundles. The production configuration check rejected missing values. These tests did not connect to live accounts, modify Blobs, run real multiplayer or deploy to Netlify.
