Deep Dive Chess website refresh

This package contains only website source changes. It is not a complete deployable site. Do not drag it into Netlify.

1. In GitHub Desktop select the repository deep-dive-chess-homepage and main. Fetch origin and pull if offered. Preserve the existing stash.
2. Extract this ZIP to Downloads. Open its website folder.
3. Open C:\Users\Girish\Documents\deep-dive-chess-homepage in another Explorer window.
4. Copy the extracted website folder into the repository folder. Choose merge and replace when Windows asks. This updates index.html, study-rc83.css, site-files.json and adds four screenshots under assets/rc98. It does not remove any existing files.
5. In GitHub Desktop, review all changes. Expect three modified files and four new PNG files. If unrelated files appear, inspect them carefully before committing.
6. Commit with a message such as Refresh website screenshots and push main. Netlify builds and publishes main automatically.
7. In Netlify open the deepdivechess project and Deploys. Wait for Published. Open the website and check the homepage, screenshots, app, games, and privacy page.

If main has changed since this package was prepared, compare the three existing files before replacing them so newer edits are preserved. A branch other than main must be merged and pushed to main to publish. Do not restore the stash as part of this update.

This update was based on the GitHub main versions fetched on 1 January 2027. It uses screenshots captured from the RC98 web app. Earlier images still used in other parts of the page are retained. The site build and homepage layout were checked locally. No live deployment was performed.
