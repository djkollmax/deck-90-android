// Deck 90 for iPhone: the site, built from the app's own face (app/src/main/assets/face, as it is) and web/src.
//   node web/build.mjs            → web/dist (the site) and web/deck-90-web.zip (what's uploaded to Cloudflare Pages)
// The face's files are copied untouched; index.html gets the web's head (the manifest, the icon, web.css), web.js
// before face.js, and a few words that are the iPhone's (the server's https address, what the equalizer reaches).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..');
const face = path.join(root, 'app/src/main/assets/face'), src = path.join(here, 'src'), dist = path.join(here, 'dist');
const version = fs.readFileSync(path.join(root, 'version.txt'), 'utf8').trim();

fs.rmSync(dist, { recursive: true, force: true });
fs.cpSync(face, dist, { recursive: true });
fs.cpSync(path.join(src, 'icons'), path.join(dist, 'icons'), { recursive: true });
for (const f of ['web.css', 'manifest.webmanifest']) fs.copyFileSync(path.join(src, f), path.join(dist, f));
for (const f of ['web.js', '_worker.js']) fs.writeFileSync(path.join(dist, f), fs.readFileSync(path.join(src, f), 'utf8').replaceAll('__VERSION__', version));
// Cloudflare: _worker.js is the worker, not a file to serve; the page and the service worker never kept by a browser
fs.writeFileSync(path.join(dist, '_headers'), '/\n  Cache-Control: no-cache\n/index.html\n  Cache-Control: no-cache\n/sw.js\n  Cache-Control: no-cache\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: same-origin\n');

const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('build: not in index.html: ' + a.slice(0, 60)); return s.replace(a, b); };
let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
html = swap(html, '<title>Deck 90</title>', `<title>Deck 90</title>
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<meta name="apple-mobile-web-app-title" content="Deck 90">
<meta name="theme-color" content="#050607">
<meta name="format-detection" content="telephone=no">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="icon" type="image/png" href="icons/icon-192.png">`);
html = swap(html, '<link rel="stylesheet" href="face.css">', '<link rel="stylesheet" href="face.css">\n<link rel="stylesheet" href="web.css">');
html = swap(html, '<script src="face.js"></script>', `<script src="web.js"></script>
<script src="face.js"></script>
<script>if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});</script>`);
html = swap(html, 'placeholder="192.168.0.199:8096"', 'placeholder="https://max-3090.tu-red.ts.net"');
html = swap(html, `Fuera de casa, con Tailscale prendido en el celular, poné la dirección de Tailscale de la PC (100.x.x.x:8096).`,
  `En el iPhone el servidor tiene que ser https: prendé el HTTPS de Tailscale en la PC (tailscale serve) y poné su dirección
      (https://max-3090.tu-red.ts.net), con Tailscale prendido en el iPhone.`);
html = swap(html, 'Vale para la radio, USB, CD, SERVER, TEL y el auto.', 'Vale para la radio y SERVER (una radio HLS suena directo, sin ecualizador).');
// 0.1.64: the page's own files with the version in their address: a new version is never served from what the phone kept
html = html.replace(/(<(?:script|link)\b[^>]*?\b(?:src|href)=")((?!https?:|data:|#)[^"?]+\.(?:js|css|webmanifest|png))(")/g, (m, a, f, b) => a + f + '?v=' + version + b);
fs.writeFileSync(path.join(dist, 'index.html'), html);

// the service worker, with every file of the site to keep
const files = [];
(function walk(d, rel) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const r = rel + e.name; if (e.isDirectory()) walk(path.join(d, e.name), r + '/'); else if (!/^(_worker\.js|_headers|sw\.js)$/.test(r)) files.push('./' + r); } })(dist, '');
files.sort();
const versioned = new Set([...html.matchAll(/(?:src|href)="([^"]+\?v=[^"]+)"/g)].map(m => './' + m[1]));
const kept = files.filter(f => f !== './index.html').map(f => [...versioned].find(v => v.startsWith(f + '?v=')) || f);
fs.writeFileSync(path.join(dist, 'sw.js'), fs.readFileSync(path.join(src, 'sw.js'), 'utf8').replaceAll('__VERSION__', version).replace('__FILES__', JSON.stringify(['./'].concat(kept))));

const zip = path.join(here, 'deck-90-web.zip');
fs.rmSync(zip, { force: true });
execFileSync('zip', ['-qr', zip, '.', '-x', '*.DS_Store'], { cwd: dist });
console.log('web ' + version + ': ' + files.length + ' files → web/dist, web/deck-90-web.zip');
