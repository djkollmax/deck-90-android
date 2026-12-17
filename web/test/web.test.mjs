// Deck 90 for iPhone, as a person uses it: the site built (node web/build.mjs) and served with its worker, a pretend
// station and a pretend Jellyfin (serve.mjs), Chromium at an iPhone's size. Radio Browser answers with the station.
//   node web/build.mjs && node --test web/test/        (Playwright: PW_DIR=<a folder with node_modules/playwright>)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import zlib from 'node:zlib';
import { site, station, jellyfin, SONGS } from './serve.mjs';

const pwRoot = process.env.PW_DIR ? path.join(process.env.PW_DIR, 'node_modules') : execFileSync('npm', ['root', '-g']).toString().trim();
const { chromium } = createRequire(path.join(pwRoot, 'x'))('playwright');
let web, st, jf, browser, page;
const errors = [];
// a 16×16 red PNG
const RED = (() => {
  const crc = b => { let c = ~0; for (const x of b) { c ^= x; for (let k = 0; k < 8; k++) c = c >>> 1 ^ (c & 1 ? 0xedb88320 : 0); } return ~c >>> 0; };
  const chunk = (t, d) => { const h = Buffer.alloc(4); h.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([h, td, c]); };
  const ih = Buffer.alloc(13); ih.writeUInt32BE(16, 0); ih.writeUInt32BE(16, 4); ih[8] = 8; ih[9] = 2;
  const raw = Buffer.concat(Array.from({ length: 16 }, () => Buffer.concat([Buffer.from([0]), Buffer.from(Array(16).fill([220, 30, 40]).flat())])));
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
})();
const until = async (f, ms = 15000, what = '') => { const t0 = Date.now(); let v; while (Date.now() - t0 < ms) { v = await f(); if (v) return v; await new Promise(r => setTimeout(r, 200)); } assert.fail('waited ' + ms + ' ms for ' + what + ' (last: ' + JSON.stringify(v) + ')'); };
const state = () => page.evaluate(() => JSON.parse(Deck90Android.state()));
const pad = sel => page.click('#pad ' + sel);

before(async () => {
  [web, st, jf] = await Promise.all([site(), station(), jellyfin()]);
  browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 440, height: 956 }, deviceScaleFactor: 1, hasTouch: true });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);   // 0.1.69: COPIAR
  // Radio Browser: the pretend station for any name asked
  await ctx.route(/^https:\/\/[a-z0-9-]+\.api\.radio-browser\.info\//, r => {
    const u = new URL(r.request().url());
    if (u.pathname === '/json/servers') return r.fulfill({ json: [{ name: 'de1.api.radio-browser.info' }] });
    const name = u.searchParams.get('name') || u.searchParams.get('state') || 'Radio';
    r.fulfill({ json: [{ name, url_resolved: st.url + '/s', codec: 'MP3', bitrate: 128, countrycode: 'AR', state: 'Buenos Aires', clickcount: 9 },
      { name: name + ' backup', url_resolved: st.url + '/gone', codec: 'MP3', bitrate: 64, countrycode: 'AR', clickcount: 1 }] });
  });
  await ctx.route(/^https:\/\/(icecast\.radiofrance\.fr|kexp|streams\.fluxfm|live-ar1|api\.open-meteo|api\.bigdatacloud)/, r => r.abort());
  // iTunes Search: the record of each of the station's songs, its picture a red square (mzstatic lets any page read it)
  await ctx.route(/^https:\/\/itunes\.apple\.com\/search/, r => {
    const term = new URL(r.request().url()).searchParams.get('term') || '';
    const i = SONGS.findIndex(x => x.replace(' - ', ' ') === term);
    const [artistName, trackName] = i < 0 ? ['', ''] : SONGS[i].split(' - ');
    r.fulfill({ json: { resultCount: i < 0 ? 0 : 2, results: i < 0 ? [] : [
      { artistName, trackName: trackName + ' (En Vivo)', collectionName: 'En vivo en Obras', releaseDate: '1994-05-01T07:00:00Z', artworkUrl100: 'https://is1-ssl.mzstatic.com/image/thumb/live/' + i + '/100x100bb.jpg' },
      { artistName, trackName, collectionName: 'Disco de prueba', releaseDate: '1990-01-01T08:00:00Z', artworkUrl100: 'https://is1-ssl.mzstatic.com/image/thumb/test/' + i + '/100x100bb.jpg' }] } });
  });
  await ctx.route(/^https:\/\/is1-ssl\.mzstatic\.com\//, r => r.fulfill({ body: RED, contentType: 'image/png', headers: { 'Access-Control-Allow-Origin': '*' } }));
  page = await ctx.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(web.url + '/');
  await page.waitForFunction(() => window.Deck90Android && window.faceToast);
});
after(async () => { await browser?.close(); web?.close(); st?.close(); jf?.close(); });

test('the face opens with the web bridge, nothing broken, the iPhone head', async () => {
  const s = await state();
  assert.equal(s.mode, 'radio'); assert.equal(s.band, 'FM1'); assert.equal(s.memories[0], 'Aspen');
  assert.match(await page.getAttribute('link[rel=manifest]', 'href'), /^manifest\.webmanifest\?v=/);
  assert.match(await page.getAttribute('link[rel=apple-touch-icon]', 'href'), /^icons\/apple-touch-icon\.png\?v=/);
  assert.equal(await page.evaluate(() => typeof window.__deck90web.md5), 'function');
  assert.equal(await page.evaluate(() => window.__deck90web.md5('The quick brown fox jumps over the lazy dog')), '9e107d9d372bb6826bd81d3542a419d6');
  assert.deepEqual(errors, []);
});

test('a memory plays through the site\'s worker, with the song\'s name and the quality', async () => {
  await pad('#padMems [data-m="1"]');
  const s = await until(async () => { const s = await state(); return s.playing && s.song ? s : null; }, 20000, 'the station playing with a song');
  assert.equal(s.station, 'Aspen');
  assert.ok(SONGS.includes(s.song), s.song);
  assert.equal(s.quality, 'MP3 128');
  assert.match(await page.evaluate(() => window.__deck90web.P.use.src), /\/api\/stream\?u=http%3A%2F%2F127\.0\.0\.1%3A\d+%2Fs$/);
  assert.match(await page.textContent('#nowName'), /Aspen/);
  // the address that played is kept for the next time
  assert.match(await page.evaluate(() => window.__deck90web.K.url['aspen|AR']), /\/s$/);
});

test('the meters move: the VU\'s peaks and RMS, the spectrum\'s 28 bands', async () => {
  const l = await until(async () => { const v = (await page.evaluate(() => Deck90Android.levels())).split(',').map(Number); return v[0] > 0.01 ? v : null; }, 8000, 'levels');
  assert.equal(l.length, 4); assert.ok(l[2] > 0.001 && l[2] <= 1);
  const sp = (await page.evaluate(() => Deck90Android.spectrum())).split(',').map(Number);
  assert.equal(sp.length, 28); assert.ok(Math.max(...sp) > -40, String(sp));
});

// 0.1.66: the song's cover, found in iTunes: on the glass with its color, on the lock screen, and big when tapped
test('the song\'s cover: found, beside the song with its color, on the lock screen, big when tapped', async () => {
  const s = await until(async () => { const s = await state(); return s.art && s.art.url ? s : null; }, 15000, 'a cover');
  assert.match(s.art.url, /\/test\/\d\/600x600bb\.jpg$/, 'the studio take, at 600 px');
  assert.ok(SONGS.some(x => x.startsWith(s.art.artist + ' - ')), s.art.artist);
  assert.equal(s.art.album, 'Disco de prueba'); assert.equal(s.art.year, '1990');
  await until(() => page.evaluate(() => el('now').classList.contains('has-art') && !el('nowArt').hidden && /600x600bb/.test(el('nowArtImg').src)), 8000, 'the cover on the glass');
  const rgb = (await page.evaluate(() => el('now').style.getPropertyValue('--art'))).split(' ').map(Number);
  assert.ok(rgb[0] > 150 && rgb[1] < 80 && rgb[2] < 90, 'the glass lit red: ' + rgb);
  assert.match(await page.evaluate(() => navigator.mediaSession.metadata && navigator.mediaSession.metadata.artwork[0].src), /600x600bb/);
  await page.click('#nowArt');
  await until(() => page.evaluate(() => !el('artBig').hidden && el('artBig').classList.contains('on')), 3000, 'the big cover');
  const t = await page.textContent('#artTitle'), a = await page.textContent('#artArtist');
  assert.ok(SONGS.includes(a + ' - ' + t), a + ' - ' + t);
  assert.match(await page.textContent('#artFrom'), /ASPEN/);
  await page.click('#artBig');
  await until(() => page.evaluate(() => el('artBig').hidden), 3000, 'the big cover closed');
  // 0.1.69: COPIAR beside the quality: the song as Spotify's search takes it, "artist song", and the cover squared up
  const box = await page.evaluate(() => { const n = el('now').getBoundingClientRect(), a = el('nowArt').getBoundingClientRect(), t = el('now').querySelector('.now-top').getBoundingClientRect(), l = el('now').querySelector('.now-lv').getBoundingClientRect(), q = el('nowQ').getBoundingClientRect();
    return { above: a.top - t.bottom, below: l.top - a.bottom, right: Math.abs(a.right - q.right) }; });
  assert.ok(Math.abs(box.above - box.below) <= 1.5 && box.above >= 6 && box.right <= 1, 'the cover centred and lined up: ' + JSON.stringify(box));
  assert.ok(await page.isVisible('#nowCopy'));
  await page.click('#nowCopy');
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  assert.ok(SONGS.some(x => x.replace(' - ', ' ') === copied), 'copied: ' + copied);
  assert.ok(await page.evaluate(() => el('nowCopy').classList.contains('done')));
  assert.deepEqual(errors, []);
});

test('A.MEM: BAND held, then 3 keeps the station there; the next memory and back', async () => {
  await page.evaluate(() => Deck90Android.key('band', true));
  assert.equal((await state()).memo, true);
  await page.evaluate(() => Deck90Android.key('m3', false));
  await until(async () => (await state()).slot === 3, 5000, 'slot 3');
  assert.equal((await state()).memories[2], 'Aspen');
  await pad('[data-k=next]');
  await until(async () => (await state()).slot === 4, 5000, 'slot 4');
  await until(async () => (await state()).playing, 15000, 'playing again');
});

test('the equalizer: ROCK on lights LOUD; the curve is kept', async () => {
  await page.evaluate(() => { Deck90Android.eqOn(true); Deck90Android.eqUse('ROCK'); });
  assert.equal((await state()).loud, true);
  const g = await page.evaluate(() => window.__deck90web.P.nodes.eq.map(b => b.gain.value));
  await until(async () => (await page.evaluate(() => window.__deck90web.P.nodes.eq[0].gain.value)) > 4, 3000, 'the 31 Hz band at +5');
  assert.equal(g.length, 10);
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('deck90-web')).eq.preset), 'ROCK');
  await page.evaluate(() => Deck90Android.eqOn(false));
  assert.equal((await state()).loud, false);
});

test('SLEEP: PWR held 15, again 30; PWR off says GOOD BYE and stops', async () => {
  await page.evaluate(() => Deck90Android.key('pwr', true));
  assert.equal((await state()).sleep, 15);
  await page.evaluate(() => Deck90Android.key('pwr', true));
  assert.equal((await state()).sleep, 30);
  await page.evaluate(() => Deck90Android.key('pwr', false));
  const s = await state();
  assert.equal(s.power, false); assert.equal(s.greet, 'GOOD BYE'); assert.equal(s.sleep, 0);
  await until(async () => !(await state()).playing, 3000, 'stopped');
  await page.evaluate(() => Deck90Android.key('pwr', false));
  await until(async () => (await state()).playing, 15000, 'on again, playing');
});

test('the world search: a station found and tuned', async () => {
  const found = await page.evaluate(() => new Promise(r => { window.faceFound = r; Deck90Android.search('Rock', 'AR'); }));
  assert.ok(found.length >= 1); assert.equal(found[0].name, 'Rock');
  await page.evaluate(f => Deck90Android.tune(JSON.stringify(f)), found[0]);
  const s = await until(async () => { const s = await state(); return s.tuned && s.playing ? s : null; }, 15000, 'tuned');
  assert.equal(s.station, 'Rock');
});

test('a station that stops comes back by itself', async () => {
  st.drop();
  await until(async () => { const s = await state(); return s.playing ? s : null; }, 25000, 'playing again after the drop');
});

test('SERVER: sign in, the albums, an album plays with its quality; RAND and REP', async () => {
  await page.evaluate(() => Deck90Android.key('mode', false));
  await page.waitForSelector('#jfLogin.show');
  await page.fill('#jfAddr', jf.url); await page.fill('#jfUser', 'damian'); await page.fill('#jfPw', 'nope');
  await page.click('#jfGo');
  await until(async () => /incorrectos/.test(await page.textContent('#jfLoginMsg')), 8000, 'wrong password said');
  await page.fill('#jfPw', 'clave'); await page.click('#jfGo');
  await page.waitForSelector('#jfBox.show');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('deck90-web') || '{}').jf?.token || window.__deck90web.K.jf.token), 'tok');
  assert.equal(await page.evaluate(() => window.__deck90web.K.jf.pw), undefined, 'the password is never kept');
  await until(async () => (await page.evaluate(() => JSON.parse(Deck90Android.jfServer()).albums)) === 2, 8000, 'two albums read');
  await page.click('#jfList .rf-item[data-k=albums]');
  await page.waitForSelector('#jfList .rf-item[data-t=album]');
  await page.click('#jfList .rf-item[data-id=a1]');
  await page.waitForSelector('#jfList .rf-item[data-t=song]');
  await page.click('#jfList .rf-item[data-id=s1]');
  const s = await until(async () => { const s = await state(); return s.mode === 'server' && s.playing ? s : null; }, 15000, 'the album playing');
  assert.equal(s.jf.title, 'Persiana americana'); assert.equal(s.jf.total, 2); assert.equal(s.quality, 'FLAC 16/44.1');
  assert.deepEqual(s.memories, ['Persiana americana', 'Signos']);
  assert.match(await page.evaluate(() => window.__deck90web.P.use.src), /\/Audio\/s1\/universal\?.*ApiKey=tok/);
  await pad('[data-k=next]');
  await until(async () => (await state()).jf.n === 2, 8000, 'the second song');
  await page.evaluate(() => Deck90Android.key('scan', false));
  assert.equal((await state()).jf.rand, true);
  await page.evaluate(() => Deck90Android.key('loc', false));
  assert.equal((await state()).jf.rep, 1);
  // a list: where it is goes back to Jellyfin
  await page.evaluate(() => Deck90Android.jfPlay('plist', 'p1', 1));
  await until(async () => (await state()).jf.title === 'Persiana americana', 8000, 'the list from its second song');
  assert.equal(await page.evaluate(() => window.__deck90web.K.jfList), 'p1');
});

test('MODE back to the radio; the sources are the iPhone\'s two', async () => {
  const src = JSON.parse(await page.evaluate(() => Deck90Android.sources()));
  assert.deepEqual(src.map(s => s.id), ['radio', 'server']);
  assert.equal(src[1].ok, true);
  await page.evaluate(() => Deck90Android.key('mode', false));
  await until(async () => { const s = await state(); return s.mode === 'radio' && s.playing ? s : null; }, 15000, 'the radio again');
  // what the iPhone can't: said, nothing breaks
  await page.evaluate(() => Deck90Android.key('aux', false));
  assert.match(await page.textContent('#toast'), /AUX/);
});

// 0.1.63: Web Audio that gives nothing (an iPhone's AudioContext kept stopped): the radio goes on straight, without VU,
// and MENÚ → DIAGNÓSTICO says so, with the page's server answering the stream
test('Web Audio silent: the radio goes on straight; DIAGNÓSTICO tells how it sounds', async () => {
  await until(async () => (await state()).playing && await page.evaluate(() => window.__deck90web.P.use === window.__deck90web.P.g), 15000, 'playing through Web Audio');
  await page.evaluate(() => { const P = window.__deck90web.P; P.ctx.suspend(); P.ctx.resume = () => Promise.resolve(); });
  await until(async () => page.evaluate(() => window.__deck90web.P.graphOff && window.__deck90web.P.use === window.__deck90web.P.plain), 20000, 'the watchdog to go straight');
  await until(async () => (await state()).playing, 10000, 'playing straight');
  assert.match(await page.textContent('#toast'), /no deja medir/);   // and the VU from the copy of the stream
  assert.match((await state()).path, /SAFARI/);
  await page.evaluate(() => menuOpen());                         // DISP held
  await page.click('#menuDiag');
  await page.waitForSelector('#diagBox.show');
  await until(async () => /stream 200 audio\/mpeg · \d+ bytes/.test(await page.textContent('#diagText')), 10000, 'the probe');
  const t = await page.textContent('#diagText');
  assert.match(t, /suena por: DIRECTO · modo iPhone · VU: /); assert.match(t, /watchdog: Web Audio silent/);
  await page.click('#diagClose');
});

test('kept on the phone: a reload comes back where it was (the memory kept, the server signed in)', async () => {
  await page.waitForTimeout(600);
  await page.reload();
  await page.waitForFunction(() => window.Deck90Android && window.faceToast);
  const s = await state();
  assert.equal(s.memories[2], 'Aspen'); assert.equal(s.mode, 'radio');
  assert.equal(JSON.parse(await page.evaluate(() => Deck90Android.jfServer())).signedIn, true);
  assert.deepEqual(errors, []);
});

// 0.1.64: the iPhone (?ios=1 makes Chromium take the iPhone's way): everything on the plain element, and the VU and the
// spectrum from a copy of the stream decoded apart (the Tap), for the radio and for a server song
test('the iPhone\'s way: the radio plays straight and the VU moves from the copy of the stream', async () => {
  const p2 = await page.context().newPage();
  p2.on('pageerror', e => errors.push(e.message));
  await p2.goto(web.url + '/?ios=1&vollock=1');      // vollock: the element's volume kept at 1, as the iPhone does
  await p2.waitForFunction(() => window.Deck90Android && window.faceToast);
  await p2.evaluate(() => { Deck90Android.key('mode:radio', false); Deck90Android.key('mem1', false); });
  await until(async () => p2.evaluate(() => { const w = window.__deck90web; return JSON.parse(Deck90Android.state()).playing && w.P.use === w.P.plain; }), 20000, 'playing straight');
  assert.equal(await p2.evaluate(() => !!window.__deck90web.P.ctx), false, 'no AudioContext for the sound');
  const l = await until(async () => { const v = (await p2.evaluate(() => Deck90Android.levels())).split(',').map(Number); return v[0] > 0.01 ? v : null; }, 20000, 'the VU from the copy');
  assert.ok(l[2] > 0.001 && l[2] <= 1, String(l));
  const sp = await until(async () => { const v = (await p2.evaluate(() => Deck90Android.spectrum())).split(',').map(Number); return v.length === 28 ? v : null; }, 8000, 'the spectrum from the copy');
  assert.ok(Math.max(...sp) > -40, String(sp));
  assert.match((await p2.evaluate(() => JSON.parse(Deck90Android.state()))).path, /SAFARI → iPHONE · VU/);
  // 0.1.74: by AirPlay the meters wait 2 s for the sound (AUTO), and still move; VU · SINCRONÍA chooses another wait
  assert.match(await p2.evaluate(() => document.getElementById('menuSyncState').textContent), /AUTO · SIN ESPERA/);
  await p2.evaluate(() => { const w = window.__deck90web; w.P.wireless = true; });
  assert.match(await p2.evaluate(() => window.__deck90web.Tap.say()), /2\.0 s atrás \(AirPlay\)/);
  await until(async () => Number((await p2.evaluate(() => Deck90Android.levels())).split(',')[0]) > 0.01, 8000, 'the VU, 2 s later');
  await p2.evaluate(() => { window.__deck90web.P.wireless = false; menuOpen(); });
  await p2.click('#menuSync');
  assert.match(await p2.evaluate(() => document.getElementById('menuSyncState').textContent), /\+0,2 S · BLUETOOTH/);
  assert.match(await p2.evaluate(() => window.__deck90web.Tap.say()), /0\.2 s atrás/);
  for (let i = 0; i < 7; i++) await p2.click('#menuSync');                               // round to AUTO again
  assert.match(await p2.evaluate(() => document.getElementById('menuSyncState').textContent), /AUTO/);
  await p2.evaluate(() => { const m = document.getElementById('menuBox'); m && m.classList.remove('show'); });
  // 0.1.76: VOL on the iPhone: said on the display and in a toast (the phone's own buttons); ATT silences and sounds again
  await p2.evaluate(() => Deck90Android.key('voldown', false));
  assert.equal(JSON.parse(await p2.evaluate(() => Deck90Android.state())).flash, 'VOL iPHONE');
  assert.match(await p2.textContent('#toast'), /botones del costado/);
  await p2.evaluate(() => Deck90Android.key('att', false));
  assert.equal(await p2.evaluate(() => window.__deck90web.P.plain.muted), true, 'ATT silences');
  assert.equal(JSON.parse(await p2.evaluate(() => Deck90Android.state())).flash, 'ATT');
  await p2.evaluate(() => Deck90Android.key('att', false));
  assert.equal(await p2.evaluate(() => window.__deck90web.P.plain.muted), false, 'ATT again sounds');
  // what the iPhone can't: said, not done
  await p2.evaluate(() => Deck90Android.eqOn(true));
  assert.equal(JSON.parse(await p2.evaluate(() => Deck90Android.eq())).on, false);
  assert.match(await p2.textContent('#toast'), /EQ · en el iPhone/);
  // a server song: the copy is Jellyfin's MP3 of it, in the song's own time
  await p2.evaluate(() => Deck90Android.jfPlay('album', 'a1', 0));
  await until(async () => p2.evaluate(() => { const s = JSON.parse(Deck90Android.state()); return s.mode === 'server' && s.playing; }), 15000, 'the song straight');
  await until(async () => Number((await p2.evaluate(() => Deck90Android.levels())).split(',')[0]) > 0.01, 20000, 'the song\'s VU');
  assert.match(await p2.evaluate(() => window.__deck90web.Tap.say()), /tema/);
  await p2.evaluate(() => Deck90Android.key('pwr', false));
  await p2.close();
});

// 0.1.77: SONIDO DECK 90 (MENÚ): on the iPhone, with the face in sight, the radio from Deck 90's own player (WebCodecs):
// the <audio> muted under it, VOL, the EQ and the meters on what's heard; out of sight, the <audio> sounds again
test('SONIDO DECK 90: the iPhone\'s radio through Deck 90, VOL and the EQ working, the <audio> back when hidden', async () => {
  const p3 = await page.context().newPage();
  p3.on('pageerror', e => errors.push(e.message));
  await p3.goto(web.url + '/?ios=1&vollock=1');
  await p3.waitForFunction(() => window.Deck90Android && window.faceToast);
  await p3.evaluate(() => menuOpen());
  assert.match(await p3.textContent('#menuOwnState'), /APAGADO/);
  await p3.click('#menuOwn');
  assert.match(await p3.textContent('#menuOwnState'), /PRENDIDO/);
  await p3.evaluate(() => { const m = document.getElementById('menuBox'); m && m.classList.remove('show'); });
  await p3.evaluate(() => { Deck90Android.key('mode:radio', false); Deck90Android.key('mem1', false); });
  await until(async () => p3.evaluate(() => window.__deck90web.P.own.sounding()), 20000, 'Deck 90\'s own sound');
  const w = () => p3.evaluate(() => { const w = window.__deck90web; return { muted: w.P.plain.muted, playing: !w.P.plain.paused, say: w.P.own.say(), vol: w.P.nodes.vol.gain.value }; });
  let o = await w();
  assert.equal(o.muted, true, 'the <audio> muted under it'); assert.equal(o.playing, true, 'and still playing');
  assert.match(o.say, /SUENA · mp3/);
  const l = await until(async () => { const v = (await p3.evaluate(() => Deck90Android.levels())).split(',').map(Number); return v[0] > 0.01 ? v : null; }, 8000, 'the VU on what\'s heard');
  assert.ok(l[2] > 0.001, String(l));
  assert.match((await p3.evaluate(() => JSON.parse(Deck90Android.state()))).path, /DECK 90 .* kHz/);
  await p3.evaluate(() => Deck90Android.key('voldown', false));
  assert.equal(JSON.parse(await p3.evaluate(() => Deck90Android.state())).flash, 'VOL 85');
  await until(async () => Math.abs((await w()).vol - 0.85) < 0.02, 3000, 'the volume down');
  await p3.evaluate(() => Deck90Android.eqOn(true));
  assert.equal(JSON.parse(await p3.evaluate(() => Deck90Android.eq())).on, true, 'the EQ allowed');
  // out of sight: the <audio> sounds again at once; back, Deck 90 takes it again
  await p3.evaluate(() => { Object.defineProperty(document, 'visibilityState', { get: () => 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  o = await w(); assert.equal(o.muted, false, 'the <audio> sounds when hidden'); assert.match(o.say, /^directo/);
  await p3.evaluate(() => { Object.defineProperty(document, 'visibilityState', { get: () => 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await until(async () => p3.evaluate(() => window.__deck90web.P.own.sounding()), 15000, 'Deck 90 again');
  assert.equal((await w()).muted, true);
  await p3.evaluate(() => Deck90Android.eqOn(false));
  await p3.evaluate(() => Deck90Android.key('pwr', false));
  assert.equal((await w()).muted, false, 'off: nothing left muted');
  await p3.close();
});

// 0.1.79 (as deck-90 7.10.51): ads and slogans aren't songs; a station keeps its own address, not a passing one
test('ads, a station\'s site and its slogans are not songs; a station keeps an address that lasts', async () => {
  const r = await page.evaluate(() => {
    const RB = window.__deck90web.RB;
    return {
      not: [['AD 4', 'Absolute Radio 80s'], ['STOP ADBREAK 1', 'Absolute Radio 80s'], ['Radio Swiss Jazz - www.radioswissjazz.ch', 'Swiss Jazz'], ['Intense Radio - We love Dance', 'Intense'],
        ['80s80s Digital Web', '80s80s'], ['Du hörst HIT RADIO FFH', 'HIT RADIO FFH']].map(([t, s]) => RB.notSong(t, s)),
      songs: [['AC/DC - Back In Black', 'Aspen'], ['will.i.am - Scream & Shout', 'Metro'], ['Kiss - I Was Made For Lovin\' You', 'Kiss FM'], ['Queen - Radio Ga Ga', '80s80s']].map(([t, s]) => RB.notSong(t, s)),
      urls: RB.parse([{ name: 'FM ASPEN', url: 'http://playerservices.streamtheworld.com/api/livestream-redirect/ASPENAAC', url_resolved: 'http://24503.live.streamtheworld.com/ASPENAAC.aac' },
        { name: '80s80s Radio', url: 'http://streams.80s80s.de/web/mp3-192/play.m3u', url_resolved: 'http://regiocast.streamabc.net/regc-80s80smweb2517500-mp3-192-1672667?sABC=6o21%230%23&x=1' }]).filter(Boolean).map(f => f.url),
      kept: RB.stable('https://24493.live.streamtheworld.com:443/ASPENAAC.aac'),
    };
  });
  assert.deepEqual(r.not, [true, true, true, true, true, true]);
  assert.deepEqual(r.songs, [false, false, false, false]);
  assert.deepEqual(r.urls, ['http://playerservices.streamtheworld.com/api/livestream-redirect/ASPENAAC', 'http://regiocast.streamabc.net/regc-80s80smweb2517500-mp3-192-1672667']);
  assert.equal(r.kept, 'https://playerservices.streamtheworld.com/api/livestream-redirect/ASPENAAC.aac');
});
