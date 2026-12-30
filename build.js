// Baut die Upload-Pakete für beide Stores: node build.js
// Ergebnis: dist/mapjump-firefox.zip und dist/mapjump-chrome.zip
// manifest.json ist die Firefox-Fassung; für Chrome entfallen nur die Firefox-Angaben.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const FILES = ['content.js', 'inject.js', 'content.css', 'options.html', 'options.js', 'popup.html', 'popup.js', 'icons'];
const root = __dirname;
const dist = path.join(root, 'dist');
// bsdtar kann ZIP schreiben; unter Windows liegt es in System32
const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : 'bsdtar';

fs.rmSync(dist, { recursive: true, force: true });
const firefox = JSON.parse(fs.readFileSync(path.join(root, 'manifest.json'), 'utf8'));
const { browser_specific_settings, ...chrome } = firefox;
chrome.minimum_chrome_version = '111';

for (const [name, manifest] of Object.entries({ firefox, chrome })) {
  const dir = path.join(dist, name);
  fs.mkdirSync(dir, { recursive: true });
  for (const file of FILES) fs.cpSync(path.join(root, file), path.join(dir, file), { recursive: true });
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  execFileSync(tar, ['-a', '-cf', path.join('..', `mapjump-${name}.zip`), 'manifest.json', ...FILES], { cwd: dir });
}
// Direkt installierbares Paket für Zen/Firefox
fs.copyFileSync(path.join(dist, 'mapjump-firefox.zip'), path.join(root, 'mapjump.xpi'));
console.log(`MapJump ${firefox.version} gebaut: ${dist}`);
