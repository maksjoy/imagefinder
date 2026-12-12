// Builds www/ — the web asset bundle Capacitor packages into the native apps.
//
// The root index.html stays the source of truth (and the GitHub Pages page,
// loading MapLibre from the CDN). For the native bundle this script:
//   1. copies index.html -> www/index.html, rewriting the MapLibre CDN
//      <script>/<link> to LOCAL vendor copies and adding the offline-map
//      vendor bundle, so the app works with zero network in the field;
//   2. copies maplibre-gl.js/.css from node_modules into www/assets/vendor/;
//   3. bundles scripts/offline-entry.js (pmtiles + @protomaps/basemaps)
//      into www/assets/vendor/offline.js with esbuild;
//   4. copies the offline map package + glyph fonts from offline-assets/
//      into www/assets/ (cnrl-area-z15.pmtiles, fonts/{fontstack}/{range}.pbf).
// Run `npm run sync-web` after every edit of index.html, then `npx cap sync`.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const www = path.join(root, 'www');
const vendorDir = path.join(www, 'assets', 'vendor');
fs.mkdirSync(vendorDir, { recursive: true });

/* 1. index.html with native-only rewrites */
let html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const mlJs = '<script src="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js"></script>';
const mlCss = '<link rel="stylesheet" href="https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css">';
if (!html.includes(mlJs) || !html.includes(mlCss)) {
  console.error('sync-web: MapLibre CDN tags not found in index.html — aborting');
  process.exit(1);
}
html = html.replace(mlCss, '<link rel="stylesheet" href="assets/vendor/maplibre-gl.css">');
html = html.replace(mlJs,
  '<script src="assets/vendor/maplibre-gl.js"></script>\n' +
  '<script src="assets/vendor/offline.js"></script>');
fs.writeFileSync(path.join(www, 'index.html'), html);
console.log('sync-web: index.html -> www/index.html (' + html.length + ' bytes, local vendor)');

/* 2. MapLibre vendor copies */
for (const f of ['maplibre-gl.js', 'maplibre-gl.css']) {
  fs.copyFileSync(path.join(root, 'node_modules', 'maplibre-gl', 'dist', f), path.join(vendorDir, f));
}
console.log('sync-web: maplibre-gl vendor copies done');

/* 3. Offline vendor bundle (pmtiles + protomaps basemaps) */
require('esbuild').buildSync({
  entryPoints: [path.join(__dirname, 'offline-entry.js')],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  outfile: path.join(vendorDir, 'offline.js'),
});
console.log('sync-web: offline.js bundled (' + fs.statSync(path.join(vendorDir, 'offline.js')).size + ' bytes)');

/* 4. Offline map package + glyph fonts */
const offSrc = path.join(root, 'offline-assets');
function copyTree(src, dest) {
  if (!fs.existsSync(src)) { console.warn('sync-web: WARNING missing ' + src); return; }
  fs.mkdirSync(dest, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (e.isDirectory()) copyTree(path.join(src, e.name), path.join(dest, e.name));
    else fs.copyFileSync(path.join(src, e.name), path.join(dest, e.name));
  }
}
copyTree(offSrc, path.join(www, 'assets'));
const pm = path.join(www, 'assets', 'cnrl-area-z15.pmtiles');
console.log('sync-web: offline assets copied; pmtiles ' +
  (fs.existsSync(pm) ? fs.statSync(pm).size + ' bytes' : 'MISSING'));
