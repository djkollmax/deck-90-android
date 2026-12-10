// Deck 90 for iPhone, on this machine: the site (web/dist) with its worker (_worker.js) run in Node as Cloudflare runs
// it, a pretend radio station (an ICY stream of a tone whose title changes) and a pretend Jellyfin (two albums, CORS
// as Jellyfin answers). For the tests (web.test.mjs), and for a look:  node web/test/serve.mjs  → http://127.0.0.1:8790
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), dist = path.join(here, '..', 'dist');
export const TONE = fs.readFileSync(path.join(here, 'fixtures', 'tone.mp3'));
const FLAC = fs.readFileSync(path.join(here, 'fixtures', 'tone-24-96.flac'));
export const SONGS = ['Los Pericos - Párrafo', 'Soda Stereo - De Música Ligera', 'Charly García - Demoliendo Hoteles'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const listen = s => new Promise(r => s.listen(0, '127.0.0.1', () => r(s.address().port)));

// the station: /s an ICY stream (a title every 8 KiB, changing every 3 s, icy-br 128); /gone 404
export async function station() {
  const live = new Set();
  const server = http.createServer((req, res) => {
    if (req.url.startsWith('/gone')) { res.writeHead(404); res.end(); return; }
    const icy = req.headers['icy-metadata'] === '1', metaint = 8192, t0 = Date.now();
    res.writeHead(200, Object.assign({ 'Content-Type': 'audio/mpeg', 'icy-name': 'Test FM', 'icy-br': '128' }, icy ? { 'icy-metaint': metaint } : {}));
    let pos = 0, since = 0, closed = false, burst = 65536;
    live.add(res); req.on('close', () => { closed = true; live.delete(res); });
    const tick = () => {
      if (closed) return;
      let n = burst || 2048; burst = 0;
      while (n > 0) {
        const take = Math.min(n, TONE.length - pos, icy ? metaint - since : Infinity);
        res.write(TONE.subarray(pos, pos + take)); pos = (pos + take) % TONE.length; n -= take; since += take;
        if (icy && since === metaint) {
          since = 0;
          const m = Buffer.from("StreamTitle='" + SONGS[Math.floor((Date.now() - t0) / 3000 + Date.now() / 3000) % SONGS.length] + "';", 'utf8');
          const b = Buffer.alloc(1 + Math.ceil(m.length / 16) * 16); b[0] = Math.ceil(m.length / 16); m.copy(b, 1); res.write(b);
        }
      }
      setTimeout(tick, 125);
    };
    tick();
  });
  const port = await listen(server);
  return { url: 'http://127.0.0.1:' + port, drop() { for (const r of live) r.destroy(); }, close() { for (const r of live) r.destroy(); server.close(); } };
}

// Jellyfin: sign-in, the music view, two albums, their songs, a playlist, display preferences, a song's sound
export async function jellyfin() {
  const prefs = { Id: 'deck90', CustomPrefs: {} }, seen = [];
  const albums = [{ Id: 'a1', Name: 'Signos', AlbumArtist: 'Soda Stereo', ProductionYear: 1986, AlbumArtists: [{ Id: 'r1' }] },
    { Id: 'a2', Name: 'Clics Modernos', AlbumArtist: 'Charly García', ProductionYear: 1983, AlbumArtists: [{ Id: 'r2' }] }];
  const song = (id, name, album, n, codec) => ({ Id: id, Name: name, Artists: [album.AlbumArtist], AlbumArtist: album.AlbumArtist, Album: album.Name, AlbumId: album.Id,
    IndexNumber: n, ParentIndexNumber: 1, RunTimeTicks: 2000000000, MediaSources: [{ Bitrate: 900000, MediaStreams: [{ Type: 'Audio', Codec: codec, SampleRate: 44100, BitDepth: 16, BitRate: codec === 'mp3' ? 320000 : 0 }] }] });
  const songs = { a1: [song('s1', 'Persiana americana', albums[0], 1, 'flac'), song('s2', 'Signos', albums[0], 2, 'flac')], a2: [song('s3', 'Nos siguen pegando abajo', albums[1], 1, 'mp3')] };
  const server = http.createServer(async (req, res) => {
    const u = new URL(req.url, 'http://x'), cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
    let body = ''; for await (const c of req) body += c;
    seen.push(req.method + ' ' + u.pathname);
    const send = o => { res.writeHead(200, Object.assign({ 'Content-Type': 'application/json' }, cors)); res.end(JSON.stringify(o)); };
    const authed = /Token="tok"/.test(req.headers.authorization || '') || u.searchParams.get('ApiKey') === 'tok';
    if (u.pathname === '/Users/AuthenticateByName') {
      const b = JSON.parse(body || '{}');
      if (b.Username === 'damian' && b.Pw === 'clave') return send({ AccessToken: 'tok', User: { Id: 'u1', Name: 'Damián' } });
      res.writeHead(401, cors); res.end(); return;
    }
    if (!authed) { res.writeHead(401, cors); res.end(); return; }
    if (u.pathname === '/Users/u1/Views') return send({ Items: [{ Id: 'lib', CollectionType: 'music' }] });
    if (u.pathname === '/Users/u1/Items') {
      const t = u.searchParams.get('IncludeItemTypes'), parent = u.searchParams.get('ParentId');
      if (t === 'MusicAlbum') return send({ Items: albums, TotalRecordCount: albums.length });
      if (t === 'Audio' && songs[parent]) return send({ Items: songs[parent], TotalRecordCount: songs[parent].length });
      if (t === 'Audio') return send({ Items: songs.a1.concat(songs.a2) });
      if (t === 'Playlist') return send({ Items: [{ Id: 'p1', Name: 'Para el auto', ChildCount: 2, MediaType: 'Audio' }] });
      return send({ Items: [] });
    }
    if (u.pathname === '/Users/u1') return send({ Id: 'u1' });
    if (u.pathname === '/Artists/AlbumArtists') return send({ Items: [{ Id: 'r2', Name: 'Charly García' }, { Id: 'r1', Name: 'Soda Stereo' }], TotalRecordCount: 2 });
    if (u.pathname === '/Playlists/p1/Items') return send({ Items: [songs.a2[0], songs.a1[0]] });
    if (u.pathname === '/DisplayPreferences/deck90') { if (req.method === 'POST') { Object.assign(prefs, JSON.parse(body)); return send({}); } return send(prefs); }
    if (/^\/Audio\/s\d\/universal$/.test(u.pathname)) {
      const flac = (u.pathname.includes('s1') || u.pathname.includes('s2')) && u.searchParams.get('Container') !== 'mp3';   // the iPhone's VU copy asks for MP3
      res.writeHead(200, Object.assign({ 'Content-Type': flac ? 'audio/flac' : 'audio/mpeg' }, cors)); res.end(flac ? FLAC : TONE); return;
    }
    res.writeHead(404, cors); res.end();
  });
  const port = await listen(server);
  return { url: 'http://127.0.0.1:' + port, prefs, seen, close() { server.close(); } };
}

// the site, with its worker
export async function site(port = 0) {
  const worker = (await import(pathToFileURL(path.join(dist, '_worker.js')).href + '?' + Date.now())).default;
  const ASSETS = { async fetch(req) {
    const u = new URL(req.url); let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(dist, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
    if (!f.startsWith(dist) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return new Response('not found', { status: 404 });
    return new Response(fs.readFileSync(f), { headers: { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' } });
  } };
  const env = { ASSETS, DEV_LOCAL: true };
  const server = http.createServer(async (req, res) => {
    const ac = new AbortController(); req.on('close', () => ac.abort());
    const body = req.method === 'POST' ? Buffer.concat(await (async () => { const a = []; for await (const c of req) a.push(c); return a; })()) : undefined;
    const r = await worker.fetch(new Request('http://' + req.headers.host + req.url, { method: req.method, headers: req.headers, body, signal: ac.signal }), env);
    res.writeHead(r.status, Object.fromEntries(r.headers));
    if (!r.body) { res.end(); return; }
    const s = Readable.fromWeb(r.body); s.on('error', () => res.destroy()); res.on('close', () => s.destroy()); s.pipe(res);
  });
  const p = await new Promise(r => server.listen(port, '127.0.0.1', () => r(server.address().port)));
  return { url: 'http://127.0.0.1:' + p, close() { server.closeAllConnections(); server.close(); } };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const s = await site(8790), st = await station(), jf = await jellyfin();
  console.log('Deck 90 web: ' + s.url + '  · station ' + st.url + '/s  · Jellyfin ' + jf.url + ' (damian / clave)');
}
