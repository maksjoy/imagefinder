// Copies the root index.html (the source of truth, also the GitHub Pages page)
// into www/index.html, which is the web asset bundle Capacitor packages into
// the native apps. Run `npm run sync-web` after every edit of index.html,
// then `npx cap sync` to push the assets into the android/ and ios/ projects.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const src = path.join(root, 'index.html');
const destDir = path.join(root, 'www');
const dest = path.join(destDir, 'index.html');

fs.mkdirSync(destDir, { recursive: true });
fs.copyFileSync(src, dest);
console.log('sync-web: index.html -> www/index.html (' + fs.statSync(dest).size + ' bytes)');
