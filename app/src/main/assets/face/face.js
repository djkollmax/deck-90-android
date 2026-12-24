'use strict';
// ═══════════════════════════════════════
//  THE CAR STEREO'S FRONT on the phone: the photo of the DP940 with its keys (as on Deck 90 for the PC, its
//  hotspots in % of the face), its display drawn by the same component (dp940-display.js), fed by the app
//  (Deck90Android.state(), levels()); the keys go to the app (Deck90Android.key()). Held 1 s: the memories are 7–12,
//  BAND is A.MEM; VOL repeats while held. In a browser (no app) it shows itself with a demo state.
// ═══════════════════════════════════════
const ST_KEYS = [   // [key, left %, top %, width %, height %, round]: Deck 90's src/remote/stereo.js
  ['volup', 2.399, 27.458, 5.197, 12.987], ['voldown', 2.399, 64.007, 5.197, 13.544],
  ['sel', 3.598, 46.011, 7.996, 16.141, 1], ['mode', 10.195, 27.829, 6.397, 15.213, 1],
  ['disp', 14.193, 45.269, 5.897, 15.213, 1], ['band', 10.195, 63.636, 6.397, 15.028, 1],
  ['hdb', 20.090, 31.911, 4.698, 16.327, 1], ['sdm', 20.090, 57.143, 4.798, 16.698, 1],
  ['att', 9.595, 80.891, 6.997, 12.987],
  ['scan', 17.191, 80.891, 6.85, 12.987], ['loc', 24.041, 80.891, 6.643, 12.987],   // the MONO · LOC rocker: SCAN on the left, LOC on the right
  ['prev', 31.784, 80.891, 6.697, 12.987], ['next', 38.481, 80.891, 6.697, 12.987],
  ['m1', 46.377, 80.891, 5.997, 12.987], ['m2', 52.374, 80.891, 6.997, 12.987],
  ['m3', 59.970, 80.891, 6.997, 12.987], ['m4', 66.967, 80.891, 6.897, 12.987],
  ['m5', 74.663, 80.891, 6.597, 12.987], ['m6', 81.259, 80.891, 8.996, 12.987],
  ['slot', 17.091, 15.213, 73.463, 10.019], ['eject', 91.854, 24.490, 4.998, 15.955, 1],
  ['aux', 92.079, 46.753, 4.748, 17.625, 1],                       // 0.1.20: AUX, the other apps' music (as Deck 90 7.10.34)
  ['pwr', 2.599, 80.891, 6.397, 12.987],                           // as on the PC's front (src/index.html)
  ['view', 28.886, 42.857, 53.373, 27.458],                         // the display itself: the VU, then the spectrum
];
// 0.1.14: the double DIN, as on the PC (Deck 90 7.10.30, src/ui/stereo/stereo.js): its photo's pixels (1683 × 935)
const DDIN = { img: 'img/front-ddin.jpg', w: 1683, h: 935, display: [466, 297, 934, 382], aux: [1556, 432, 22, 22],
  keys: [['volup', 55, 285, 95, 135], ['voldown', 55, 560, 95, 130], ['sel', 78, 428, 170, 125, 1], ['mode', 178, 290, 138, 102, 1],
    ['disp', 265, 440, 118, 105, 1], ['band', 178, 578, 138, 107, 1], ['hdb', 325, 315, 107, 105, 1], ['sdm', 325, 562, 107, 106, 1],
    ['pwr', 58, 782, 122, 73], ['att', 190, 782, 115, 73], ['scan', 315, 782, 125, 73], ['loc', 440, 782, 125, 73],
    ['prev', 582, 782, 124, 73], ['next', 706, 782, 126, 73], ['m1', 843, 782, 112, 78], ['m2', 958, 782, 112, 78],
    ['m3', 1073, 782, 112, 78], ['m4', 1190, 782, 112, 78], ['m5', 1308, 782, 112, 78], ['m6', 1425, 782, 115, 78],
    ['slot', 150, 118, 1380, 87], ['eject', 1513, 207, 101, 101, 1], ['aux', 1522, 398, 90, 90, 1], ['view', 466, 297, 934, 382]] };
const el = id => document.getElementById(id);
const app = window.Deck90Android || {                              // a browser: a stand-in, for a look at the face
  state: () => JSON.stringify({ band: 'FM1', slot: 3, freq: '95.1', station: 'Metro', song: 'Un tema de prueba', playing: true, power: true, quality: 'AAC 128', path: 'FLAC · c2.android.flac.decoder · SOFTWARE → PCM 16/44.1 → BLUETOOTH EDIFIER S1000MK II',
    memories: ['Aspen', '80s80s', 'Metro', 'Rock & Pop', 'La 100', 'Vorterix', '', '', '', '', '', ''], ends: ['AAC 64 AR', 'MP3 128 DE', 'AAC 128 AR', 'AAC 64 AR', 'AR', 'MP3 128 AR'], wx: { t: 24.3, max: 28, min: 17, code: 1, place: 'Buenos Aires' } }),
  search: (q, cc) => setTimeout(() => faceFound([{ name: 'Radio de prueba ' + (q || cc), url: 'http://x', codec: 'FLAC', bitrate: 0, cc: cc || 'AR', place: 'Buenos Aires' },
    { name: 'Otra radio', url: 'http://y', codec: 'MP3', bitrate: 128, cc: 'UY', place: '' }]), 300),
  tune: j => toast('sintonizo ' + JSON.parse(j).name),
  levels: () => { const t = Date.now() / 300, l = 0.5 + 0.4 * Math.sin(t), r = 0.5 + 0.4 * Math.cos(t * 1.3); return [l, r, l * .35, r * .35].join(','); },
  spectrum: () => { const t = Date.now() / 400; return Array.from({ length: 28 }, (_, k) => (-28 - k * 0.9 + 8 * Math.sin(t + k * .7)).toFixed(1)).join(','); },
  discs: () => JSON.stringify(Array.from({ length: 9 }, (_, i) => ({ d: i + 1, name: ['Abbey Road', 'Kind of Blue', 'Rumours', 'Artaud', 'Clics Modernos', 'Discovery', 'Random Access Memories', 'Thriller', 'Nevermind'][i], songs: 9 + i }))),
  // SERVER, for a look in a browser: a small pretend library
  jfServer: () => JSON.stringify({ server: 'http://192.168.0.199:8096', name: 'Damián', signedIn: !!window.jfDemo, source: window.jfDemoSrc || 'srv', ready: window.jfDemoSrc === 'tel' || !!window.jfDemo,
    albums: window.jfDemoSrc === 'tel' ? 37 : 1415, artists: window.jfDemoSrc === 'tel' ? 21 : 840, reading: false }),
  jfSignIn: (a, u) => setTimeout(() => { window.jfDemo = true; faceJf('signed', { name: u, albums: 1402 }); }, 300),
  jfSignOut: () => { window.jfDemo = false; },
  jfPlay: () => {},
  jfList: (req, kind, id, text) => setTimeout(() => {
    const albums = [['Immunity', 'Jon Hopkins', 2013], ['Discovery', 'Daft Punk', 2001], ['Random Access Memories', 'Daft Punk', 2013], ['After Hours', 'The Weeknd', 2020], ['Inside In / Inside Out', 'The Kooks', 2006], ['In Ghost Colours', 'Cut Copy', 2008]]
      .map(([name, a, y], i) => ({ t: 'album', id: 'a' + i, name, sub: a + ' · ' + y }));
    const songs = ['We Disappear', 'Open Eye Signal', 'Breathe This Air', 'Collider', 'Abandon Window', 'Form by Firelight', 'Sun Harmonics', 'Immunity']
      .map((name, i) => ({ t: 'song', id: 's' + i, i, n: i + 1, name, sub: 'Jon Hopkins · Immunity', len: 200 + i * 37, q: 'FLAC 24/44.1' }));
    const items = kind === 'album' || kind === 'queue' ? songs : kind === 'artists' ? ['Cut Copy', 'Daft Punk', 'Jon Hopkins', 'The Kooks', 'The Weeknd'].map((name, i) => ({ t: 'artist', id: 'r' + i, name }))
      : kind === 'search' ? [{ t: 'artist', id: 'r2', name: 'Jon Hopkins' }, albums[0], { ...songs[1], t: 'found' }] : albums;
    faceJfList(req, { kind, id, items, title: kind === 'album' ? 'Immunity' : '' });
  }, 150),
  // the equalizer, for a look in a browser
  eq: () => JSON.stringify(window.eqDemo || (window.eqDemo = { on: true, preset: 'ROCK', gains: [5, 4, 3, 1, -1, -1, 1, 3, 4, 5], users: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [3, 2, 0, 0, 0, 0, 0, 2, 3, 4], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]],
    presets: ['FLAT', 'ROCK', 'POP', 'JAZZ', 'CLASSIC', 'VOCAL', 'BASS', 'LOUD'], bands: [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000] })),
  eqOn: on => { window.eqDemo.on = on; },
  eqUse: () => true, eqBand: () => {}, eqKeep: () => true,
  lfm: () => JSON.stringify(window.lfmDemo || { hasKey: false, signedIn: false, user: '', waiting: false, sent: 0, queued: 0 }),
  lfmBegin: () => setTimeout(() => { window.lfmDemo = { hasKey: true, signedIn: false, waiting: true, sent: 0, queued: 0 }; faceLfm('', window.lfmDemo); }, 300),
  lfmFinish: () => setTimeout(() => { window.lfmDemo = { hasKey: true, signedIn: true, user: 'djkollmax', waiting: false, sent: 0, queued: 0 }; faceLfm('', window.lfmDemo); }, 300),
  lfmOut: () => { window.lfmDemo = null; faceLfm('', JSON.parse(app.lfm())); }, lfmPage: () => {},
  lbz: () => JSON.stringify(window.lbzDemo || { signedIn: false, user: '', sent: 0, queued: 0 }),
  lbzConnect: t => setTimeout(() => { if (t.length !== 36) return faceLbz('El token tiene 36 letras, números y guiones (está en listenbrainz.org/settings)', JSON.parse(app.lbz()));
    window.lbzDemo = { signedIn: true, user: 'djkollmax', sent: 0, queued: 0 }; faceLbz('', window.lbzDemo); }, 300),
  lbzOut: () => { window.lbzDemo = null; faceLbz('', JSON.parse(app.lbz())); }, lbzPage: () => {},
  key: (k, hold) => { if (k === 'loc' && hold) setTimeout(() => faceNear('Mar del Plata', [{ name: 'Radio de la costa', url: 'http://x', codec: 'MP3', bitrate: 128, cc: 'AR', place: 'Mar del Plata' }, { name: 'Onda Atlántica', url: 'http://y', codec: 'AAC', bitrate: 64, cc: 'AR', place: '' }]), 300); else toast('tecla ' + k); },
};
const face = el('stFace');
let disp = null, view = {};
let ripSaid = '';                                                   // 0.1.40: the rip's end, said once
let lfmSeen = null;                                                  // 0.1.29: Last.fm's last scrobble seen (lfmTag)

function toast(text, ms = 1800) {
  const t = el('toast'); t.textContent = text; t.classList.add('show');
  // 0.1.48: long enough to be read: at least 3 s, more the longer it is (up to 10 s)
  const long = Math.min(10000, Math.max(ms, 3000 + String(text).length * 60));
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), long);
}
window.faceToast = toast;

(function build() {
  for (const [k, l, t, w, h, round] of ST_KEYS) {
    const b = document.createElement('button');
    b.className = 'st-hot' + (round ? ' round' : ''); b.dataset.st = k;
    b.style.cssText = 'left:' + l + '%;top:' + t + '%;width:' + w + '%;height:' + h + '%';
    b.setAttribute('aria-label', k);
    face.append(b);
  }
  const pct = ([x, y, w, h]) => 'left:' + (x / DDIN.w * 100).toFixed(3) + '%;top:' + (y / DDIN.h * 100).toFixed(3) + '%;width:' + (w / DDIN.w * 100).toFixed(3) + '%;height:' + (h / DDIN.h * 100).toFixed(3) + '%';
  for (const [k, x, y, w, h, round] of DDIN.keys) {
    const b = document.createElement('button');
    b.className = 'st-hot dd' + (round ? ' round' : ''); b.dataset.st = k; b.style.cssText = pct([x, y, w, h]);
    b.setAttribute('aria-label', k);
    face.append(b);
  }
  DDIN.at = pct;
})();
// the front (HDB held, 0.1.14): the DP940 or the double DIN, its photo, its display's place and its own display.
// 0.1.49: or the DM-90, the PC's music unit as a stereo (dm90.js, the PC's own): its keys and its list instead of the photo
let ddin = false, dmFront = false, dm = null;
// 0.1.55: the DM-90 front set aside for now (its code stays; 'dm90' back in FRONTS brings it)
const FRONTS = ['dp940', 'ddin'], FRONT_NAMES = { dp940: 'DP940', ddin: 'DOBLE DIN', dm90: 'DM-90' };
const DM_ROW_OF = { 446: 'a', 493: 'b', 444: 'p', 474: 's', 500: 't' };   // the component's key rows, by their y
const DM_COLORS = [['CIAN', '#80ffe5', '#193e34'], ['VERDE', '#b8ff6a', '#2a3a17'], ['ÁMBAR', '#ffbf5a', '#3f2e12'], ['AZUL', '#7cc4ff', '#18304a'],
  ['BLANCO', '#eef6ff', '#2f3640'], ['ROJO', '#ff6a55', '#3e1813'], ['VIOLETA', '#d59bff', '#33224a']];
const DM_KEYS = {   // the keys' words by source: [key, label, what it does] ('' hides the key)
  radio: { repeat: 'LOC', shuffle: 'SCAN', artists: 'FM1', albums: 'FM2', songs: 'FM3', folders: 'FM4', lists: 'FM5', list: 'HI-FI', search: 'AM', back: 'LOCAL', enter: 'WORLD', queue: 'MEMO' },
  usb: { repeat: 'REPEAT', shuffle: 'RAND', artists: '◀ FOLDER', albums: 'FOLDERS', songs: 'FOLDER ▶', folders: '', lists: '', list: '', search: '', back: '', enter: '', queue: '' },
  cd: { repeat: 'REPEAT', shuffle: 'RAND', artists: '⏏ EJECT', albums: 'RIP', songs: '', folders: '', lists: '', list: '', search: '', back: '', enter: '', queue: '' },
  server: { repeat: 'REPEAT', shuffle: 'RAND', artists: 'MUSIC', albums: 'ARTISTS', songs: 'ALBUMS', folders: 'RECENT', lists: 'LISTS', list: 'QUEUE', search: 'SEARCH', back: '', enter: '', queue: '' },
  aux: { repeat: '', shuffle: '', artists: '', albums: '', songs: '', folders: '', lists: '', list: '', search: '', back: '', enter: '', queue: '' },
};
const DM_FIXED = { setup: 'FRONT', all: 'EQ', dimmer: 'DIMMER', color: 'DISP' };   // 0.1.53: DISP in COLOR's place (COLOR: DIMMER held)
const DM_DISP = { song: ['rest', 'elapsed', 'clock'], radio: ['clock', 'time'] }, DM_DISP_NAME = { rest: 'LO QUE FALTA', elapsed: 'LO QUE VA', clock: 'HORA', time: 'TIEMPO EN ESTA RADIO' };
const dmL = { top: 0, scrolled: 0, last: '', mode: '', cover: '' };
const frontDp940 = { display: el('stDisplay').getAttribute('style'), aux: face.querySelector('.st-aux').getAttribute('style') };
function frontApply() {
  dmFront = look.front === 'dm90' && typeof Deck90Music === 'function';
  ddin = !dmFront && look.front === 'ddin' && typeof Deck90DoubleDin === 'function';
  face.dataset.front = dmFront ? 'dm90' : ddin ? 'ddin' : 'dp940';
  document.body.dataset.front = face.dataset.front;                // 0.1.16: the layout around it (face.css)
  face.querySelector('.st-photo').src = ddin ? DDIN.img : 'img/front.jpg';
  el('stDisplay').setAttribute('style', ddin ? DDIN.at(DDIN.display) : frontDp940.display);
  face.querySelector('.st-aux').setAttribute('style', ddin ? DDIN.at(DDIN.aux) : frontDp940.aux);
  document.documentElement.style.setProperty('--face-ratio', dmFront ? (1200 / 560).toFixed(4) : ddin ? (DDIN.w / DDIN.h).toFixed(4) : '3.7124');
  if (disp) disp.destroy();
  disp = null;
  dmMount(dmFront);
  if (dmFront) { read.last = ''; return; }
  if (ddin) disp = new Deck90DoubleDin(el('stDisplay'), { attackMs: 35, releaseMs: 140 });
  else if (typeof Deck90Display === 'function') {
    disp = new Deck90Display(el('stDisplay'), { attackMs: 35, releaseMs: 140 });
    disp.svg.removeAttribute('width'); disp.svg.removeAttribute('height');
  }
  if (disp) {
    const svg = disp.svg;                                         // the DP940's: only its glass, over the photo's own LCD
    if (!ddin) svg.setAttribute('viewBox', '23 24 1141 156');
    svg.setAttribute('preserveAspectRatio', 'none');
  }
  read.last = '';
}

// ═══ the display as on the PC (src/ui/stereo/stereo.js): SDM its colour, six lights and then whole looks (each its
// own glass, letters and meters; three change the whole front), held the one before; HDB four brightnesses; DISP
// what the big letters show. Kept on this phone.
const STEREO_HUES = [0, 38, 150, 196, 248, 300];
const STEREO_DIM = [1, 1.32, .72, .48], STEREO_DIM_NAME = ['NORMAL', 'ALTO', 'MEDIO', 'BAJO'];
const STEREO_LOOKS = [
  { id: 'hd', name: 'HD', say: 'negro, letras amarillas' },
  { id: 'amber', name: 'ÁMBAR', say: 'negro, letras ámbar de los 80' },
  { id: 'ice', name: 'HIELO', say: 'azul noche, letras celestes de VFD' },
  { id: 'night', name: 'VERDE NOCHE', say: 'negro verdoso, letras verdes' },
  { id: 'sport', name: 'ROJO SPORT', say: 'negro, letras rojas' },
  { id: 'white', name: 'BLANCO', say: 'negro, letras blancas' },
  { id: 'lcd', name: 'LCD CLARO', say: 'vidrio claro, letras oscuras', light: true },
  { id: 'miami', name: 'MIAMI', say: 'violeta, letras rosas, vúmetros celestes' },
  { id: 'gold', name: 'ORO', say: 'marrón profundo, letras doradas' },
  { id: 'aqua', name: 'AQUA', say: 'verde agua, letras turquesa' },
  { id: 'cobalt', name: 'COBALTO', say: 'azul profundo, letras blanco azulado' },
  { id: 'lime', name: 'LIMA', say: 'negro, letras verde lima' },
  { id: 'rose', name: 'ROSA', say: 'negro, letras rosa' },
  { id: 'violet', name: 'VIOLETA', say: 'negro, letras violeta' },
  { id: 'fire', name: 'FUEGO', say: 'negro, letras naranja, vúmetros rojos' },
  { id: 'matrix', name: 'MATRIX', say: 'fósforo verde de terminal' },
  { id: 'sunset', name: 'ATARDECER', say: 'violeta oscuro, letras naranja, vúmetros rosa' },
  { id: 'nixie', name: 'NIXIE', say: 'marrón, el naranja de los tubos nixie' },
  { id: 'oled', name: 'OLED', say: 'negro puro, blanco frío, vúmetros azules' },
  { id: 'lcdblue', name: 'LCD AZUL', say: 'LCD con luz azul, letras blancas' },
  { id: 'lcdamber', name: 'LCD ÁMBAR', say: 'LCD con luz ámbar, letras oscuras', light: true },
  { id: 'duo', name: 'BICOLOR', say: 'negro, letras amarillas, carteles celestes, vúmetros verdes' },
  { id: 'carbon', name: 'CARBONO', say: 'negro, letras blancas, carteles rojos' },
  { id: 'neon', name: 'NEÓN', say: 'negro, letras celestes, carteles fucsia' },
  { id: 'emerald', name: 'ESMERALDA', say: 'verde profundo, letras verde claro, vúmetros dorados' },
  { id: 'plasma', name: 'PLASMA', say: 'el naranja rojizo de las pantallas de plasma' },
  { id: 'tokio', name: 'TOKIO', say: 'al estilo Sony de los 2000: frente negro, teclas con luz azul, letras blancas', face: 'tokio' },
  { id: 'studio', name: 'ESTUDIO', say: 'frente negro mate de equipo pro, letras ámbar, vúmetros verdes', face: 'pro' },
  { id: 'titan', name: 'TITANIO', say: 'frente plateado de equipo pro, vidrio negro, letras blancas y naranja', face: 'titan' },
  { id: 'real', name: 'ORIGINAL', say: 'los colores del DP940 de verdad: vidrio violeta, letras amarillas, segmentos apagados verde oliva' },
];
const STEREO_COLORS = STEREO_HUES.length + STEREO_LOOKS.length;
const STEREO_DISP = ['song', 'clock', 'temp', 'clocktemp', 'time'];
const STEREO_DISP_NAME = { song: 'NORMAL', clock: 'HORA', temp: 'TEMPERATURA', clocktemp: 'HORA Y TEMPERATURA', time: 'TIEMPO' };
const look = { color: 1, dimI: 0, disp: 'song', front: 'dp940' };
try { Object.assign(look, JSON.parse(localStorage.getItem('deck90-face') || '{}')); } catch (_) {}
try { const kept = app.lookKept ? app.lookKept() : ''; if (kept) Object.assign(look, JSON.parse(kept)); } catch (_) {}   // 0.1.49: the app's copy wins
if (!FRONTS.includes(look.front)) look.front = 'dp940';
if (!(look.color >= 1 && look.color <= STEREO_COLORS)) look.color = 1;
if (!(look.dimI >= 0 && look.dimI < STEREO_DIM.length)) look.dimI = 0;
if (!STEREO_DISP.includes(look.disp)) look.disp = 'song';
const stereoLook = () => STEREO_LOOKS[look.color - STEREO_HUES.length - 1] || null;
const lookHue = () => stereoLook() ? 0 : STEREO_HUES[look.color - 1];
function lookApply() {
  const lk = stereoLook(), d = el('stDisplay');
  face.style.setProperty('--st-hue', lookHue() + 'deg'); face.style.setProperty('--st-dim', STEREO_DIM[look.dimI]);
  d.className = d.className.replace(/\s*\blook(-[a-z]+)?\b/g, '') + (lk ? ' look look-' + lk.id + (lk.light ? ' look-light' : '') : '');
  face.dataset.face = lk && lk.face || '';
  const meters = el('mCanvas'), hue = lookHue(), dim = Math.min(1, STEREO_DIM[look.dimI]);
  meters.style.filter = ((dmFront ? look.dmView || 'spec' : look.view) === 'spec' && hue ? 'hue-rotate(' + hue + 'deg) ' : '') + (dim < 1 ? 'brightness(' + dim + ')' : '');
  try { localStorage.setItem('deck90-face', JSON.stringify(look)); } catch (_) {}
  try { if (app.lookKeep) app.lookKeep(JSON.stringify(look)); } catch (_) {}
}
lookApply();
frontApply();
if (/temp/.test(look.disp)) setTimeout(() => app.key('weather', false), 1500);   // DISP left on the temperature

function frontNext() {
  look.front = FRONTS[(FRONTS.indexOf(look.front) + 1) % FRONTS.length]; lookApply(); frontApply();
  if (typeof viewSet === 'function') viewSet(dmFront ? look.dmView || 'spec' : look.view, true);
  read();
  toast('FRENTE · ' + FRONT_NAMES[look.front] + (look.front === 'dm90' ? ' · SETUP: el frente siguiente' : ' · HDB apretado: el siguiente'), 2400);
}
function key(k, hold) {
  if (k === 'mode' && hold) { srcOpen(); return; }                // 0.1.56: MODE held: FUENTE
  if (k === 'view') { viewNext(); return; }
  if (k === 'sdm') {
    look.color = (look.color - 1 + (hold ? STEREO_COLORS - 1 : 1)) % STEREO_COLORS + 1; lookApply();
    const lk = stereoLook();
    toast('SDM ' + look.color + '/' + STEREO_COLORS + ' · ' + (lk ? lk.name + ': ' + lk.say : 'COLOR ' + look.color), lk ? 2000 : 1200);
    return;
  }
  if (k === 'hdb' && hold || k === 'front') { frontNext(); return; }   // 0.1.14: held, the other front (0.1.49: three)
  if (k === 'hdb') { look.dimI = (look.dimI + 1) % STEREO_DIM.length; lookApply(); toast('HDB · brillo ' + STEREO_DIM_NAME[look.dimI], 1200); return; }
  if (k === 'disp' && hold) { menuOpen(); return; }                 // 0.1.29: DISP held: MENÚ (0.1.31: before DISP's own turn)
  if (k === 'disp') {
    look.disp = STEREO_DISP[(STEREO_DISP.indexOf(look.disp) + 1) % STEREO_DISP.length]; lookApply();
    if (/temp/.test(look.disp)) app.key('weather', false);           // the temperature where the phone is: the app asks
    toast('DISP · ' + STEREO_DISP_NAME[look.disp] + (look.disp === 'time' ? ' (la radio es en vivo)' : ''), 1500);
    read.last = ''; read(); return;
  }
  if (k === 'scan' && hold && (view.mode || 'radio') === 'radio') { finderOpen(true); return; }   // as on the PC: held, any station in the world
  if ((k === 'sel' && hold) || k === 'eq') { eqOpen(); return; }   // 0.1.28: SEL held (or EQ standing up): the equalizer
  app.key(k, !!hold);
  setTimeout(read, 60);
}
(function keys() {
  let holdT = 0, held = false, volT = 0;
  face.addEventListener('pointerdown', e => {
    const b = e.target.closest('.st-hot'); if (!b) return;
    e.preventDefault(); b.classList.add('down'); held = false;
    const k = b.dataset.st;
    if (/^vol(up|down)$/.test(k)) {
      held = true; key(k);
      volT = setTimeout(function rep() { key(k); volT = setTimeout(rep, 100); }, 350);
      return;
    }
    if (/^(m[1-6]|sdm|band|scan|pwr|loc|mode|hdb|sel|disp)$/.test(k)) holdT = setTimeout(() => { held = true; key(k, true); }, 1000);
  });
  const up = () => { clearTimeout(holdT); clearTimeout(volT); face.querySelectorAll('.st-hot.down').forEach(b => b.classList.remove('down')); };
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => face.addEventListener(ev, up));
  face.addEventListener('click', e => {
    const b = e.target.closest('.st-hot'); if (!b) return;
    if (held) { held = false; return; }
    key(b.dataset.st);
  });
  face.addEventListener('contextmenu', e => e.preventDefault());
})();

// standing up: the bands and the memories as big keys. A memory held 1 s keeps the station playing there (as
// A.MEM and a number on the face); a band touched shows its memories and plays its first
const BANDS = ['FM1', 'FM2', 'FM3', 'FM4', 'FM5', 'HI-FI', 'AM', 'LOCAL'];   // LOCAL: LOC's, the radios of the place
(function pad() {
  el('padBands').append(...BANDS.map(b => { const x = document.createElement('button'); x.textContent = b; x.dataset.band = b; return x; }));
  el('padMems').append(...Array.from({ length: 12 }, (_, i) => { const x = document.createElement('button'); x.dataset.m = i + 1; x.innerHTML = '<b>' + (i + 1) + '</b><small>—</small><i></i>'; return x; }));
  let holdT = 0, held = false;
  const pad = el('pad');
  pad.addEventListener('pointerdown', e => {
    const m = e.target.closest('[data-m]'), k = e.target.closest('[data-k]'); held = false;
    if (m && (view.mode || 'radio') === 'radio') holdT = setTimeout(() => { held = true; app.key('keep' + m.dataset.m, true); setTimeout(read, 80); }, 1000);
    else if (k && k.dataset.k === 'scan') holdT = setTimeout(() => { held = true; key('scan', true); }, 1000);   // as on the face: the world search
    else if (k && k.dataset.k === 'sel') holdT = setTimeout(() => { held = true; eqOpen(); }, 1000);   // 0.1.28: the equalizer, as on the face
    else if (k && k.dataset.k === 'disp') holdT = setTimeout(() => { held = true; menuOpen(); }, 1000);   // 0.1.29: MENÚ, as on the face
    else if (k && k.dataset.k === 'rip') holdT = setTimeout(() => { held = true; app.key('rip', true); }, 1000);   // 0.1.40: where the rips go
    // 0.1.47: CARPETAS held, or the USB (SERVER) switch held, is MODE held: USB's folder chosen again (SERVER's next source)
    else if (k && k.dataset.k === 'discs') holdT = setTimeout(() => { held = true; app.key('mode', true); setTimeout(read, 80); }, 1000);
    else if (e.target.closest('#padViews [data-v=radio]')) holdT = setTimeout(() => { held = true; srcOpen(); }, 1000);   // 0.1.56: the source's tab held: FUENTE
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => pad.addEventListener(ev, () => clearTimeout(holdT)));
  pad.addEventListener('click', e => {
    if (held) { held = false; return; }
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.v) { if (b.dataset.v === 'radio' && b.classList.contains('on')) { srcOpen(); return; } viewSet(b.dataset.v); return; }   // 0.1.56: the source's tab, showing: FUENTE
    if (b.dataset.k === 'fuente') { srcOpen(); return; }
    if (b.dataset.band) app.key('band:' + b.dataset.band.replace('-', ''), false);
    else if (b.dataset.m) app.key('mem' + b.dataset.m, false);
    else if (b.dataset.k === 'discs') { discsOpen(); return; }
    else if (b.dataset.k === 'jfbrowse') { faceJf('browse'); return; }
    else if (b.dataset.k) { key(b.dataset.k); return; }
    setTimeout(read, 80);
  });
  pad.addEventListener('contextmenu', e => e.preventDefault());
})();
// 0.1.11: the big number keys: twelve for the radio's memories; for a disc, a folder or the songs playing, one per song,
// three rows showing and the rest a swipe below (the one playing comes into view)
let padShown = 0;
function padKeys(count) {
  const box = el('padMems');
  if (box.children.length !== count) {
    const keep = [...box.children];
    while (keep.length > count) keep.pop().remove();
    for (let i = keep.length; i < count; i++) { const x = document.createElement('button'); x.dataset.m = i + 1; x.innerHTML = '<b>' + (i + 1) + '</b><small>—</small><i></i>'; box.append(x); }
    padShown = 0;
  }
  box.classList.toggle('many', count > 12);
  padFit();
}
// three rows and the top of a fourth: there's more below. 0.1.25: worked out again whenever the room changes (turning
// the tablet, the views coming and going), not only when the song changed: turned while the room was small, the keys
// stayed squashed, their numbers over each other, with the rest of the screen empty. Never shorter than what they hold
function padFit() {
  const box = el('padMems');
  if (!box.classList.contains('many')) { if (box.style.gridAutoRows) box.style.gridAutoRows = ''; return; }
  const h = box.clientHeight; if (!h) return;                         // hidden (VU, ESPECTRO): when it shows again
  const gap = parseFloat(getComputedStyle(box).rowGap) || 6, first = box.children[0];
  const need = first ? [...first.children].reduce((a, c) => a + c.offsetHeight, 0) + 4 + 12 : 44;
  // at most 120 px: on a tall tablet more songs show at once (a phone's three rows are under it)
  const rows = Math.max(44, need, Math.min(120, Math.floor((h - 3 * gap) / 3.28))) + 'px';
  if (box.style.gridAutoRows !== rows) box.style.gridAutoRows = rows;
}
new ResizeObserver(() => padFit()).observe(el('padMems'));
const USB_PAD = [['discprev', '◀ CARPETA'], ['discs', 'CARPETAS'], ['discnext', 'CARPETA ▶'], ['fuente', 'FUENTE']];
const CD_PAD = [['eject', '⏏ EXPULSAR'], ['rip', 'RIP'], ['scan', 'RAND'], ['loc', 'REP'], ['fuente', 'FUENTE']];   // 0.1.40: RIP, the disc to FLAC
const JF_PAD = [['jfbrowse', 'MÚSICA'], ['scan', 'RAND'], ['loc', 'REP'], ['fuente', 'FUENTE']];
function padSync(s) {
  const usb = s.mode === 'usb' || s.mode === 'cd' || s.mode === 'server', bands = el('padBands');
  if (bands.dataset.mode !== s.mode) {                               // USB: the folders in place of the bands
    bands.dataset.mode = s.mode; bands.classList.toggle('usb', usb);
    bands.replaceChildren(...(usb ? (s.mode === 'cd' ? CD_PAD : s.mode === 'server' ? JF_PAD : USB_PAD).map(([k, t]) => { const x = document.createElement('button'); x.dataset.k = k; x.textContent = t; return x; })
      : BANDS.map(b => { const x = document.createElement('button'); x.textContent = b; x.dataset.band = b; return x; })));
    const sc = document.querySelector('.pad-row [data-k=scan]'); if (sc) sc.textContent = usb ? 'RAND' : 'SCAN';
  }
  // 0.1.56: the source's tab says which one plays (▾: touched again, or held, FUENTE)
  const v = document.querySelector('#padViews [data-v=radio]');
  if (v) { const w = (s.mode === 'server' ? (s.jf && s.jf.tel ? 'TEL' : 'SERVER') : (s.mode || 'radio').toUpperCase()) + ' ▾'; if (v.textContent !== w) v.textContent = w; v.classList.add('held'); }
  if (usb) {
    const rip = bands.querySelector('[data-k=rip]'), r = s.rip || {};   // 0.1.40: RIP lit while it rips, with how far
    bands.querySelector('[data-k=discs]')?.classList.add('held');   // 0.1.47: held, another folder
    if (rip) { rip.classList.add('held'); rip.classList.toggle('lit', !!r.busy); rip.textContent = r.busy ? 'RIP ' + r.pct + '%' : r.ripped === 'yes' ? 'RIP ✓' : 'RIP'; }   // 0.1.42: ✓ already ripped
    const u = s.usb || s.cd || s.jf || {}, names = s.memories || [], n = (s.mode === 'cd' ? u.at : u.n) || 0;   // 0.1.24: the CD's by its place
    padKeys(Math.max(12, names.length));                              // 0.1.11: a key for every song, scrolling three rows at a time
    const ends = s.ends || [];
    el('padMems').querySelectorAll('button').forEach((b, i) => {
      const x = names[i] || ''; b.querySelector('small').textContent = x || '—'; b.classList.toggle('empty', !x); b.classList.toggle('on', i + 1 === n);
      padEnd(b, x ? ends[i] : '', false);
    });
    if (n && n !== padShown) { padShown = n; const b = el('padMems').children[n - 1]; if (b) b.scrollIntoView({ block: 'nearest' }); }
    return;
  }
  padKeys(12);
  const aux = s.mode === 'aux';                                      // 0.1.20: on AUX no band or memory is the one playing
  el('padBands').querySelectorAll('button').forEach(b => b.classList.toggle('on', !aux && b.dataset.band === s.band));
  const names = s.memories || [], ends = s.ends || [];
  el('padMems').querySelectorAll('button').forEach((b, i) => {
    const n = names[i] || '';
    b.querySelector('small').textContent = n || '—'; b.classList.toggle('empty', !n); b.classList.toggle('on', !aux && i + 1 === s.slot);   // 0.1.39: an empty one, quiet
    padEnd(b, n ? ends[i] : '', true);
  });
}

// 0.1.83: under a memory's name, the quality it was last heard at (and its country, when it isn't Argentina's), as the
// DM-90's list says it at each row's right; under a song, its length. Only where the key has room (face.css)
function padEnd(b, e, radio) {
  let t = String(e || '').trim(), cc = '';
  if (!radio) t = (t.match(/^\d+:\d\d\b/) || [''])[0];            // a song: its length (its quality is the same for all: the panel says it)
  else { const m = t.match(/^(.*?)\s*\b([A-Za-z]{2})$/); if (m) { t = m[1]; cc = m[2].toUpperCase() === 'AR' ? '' : m[2].toUpperCase(); } }
  const i = b.querySelector('i'), key = t + '|' + cc; if (!i || i.dataset.k === key) return;
  i.dataset.k = key; i.textContent = t || cc;
  if (cc && t) { const c = document.createElement('span'); c.textContent = ' · ' + cc; i.append(c); }   // beside the quality: only on a wide key
}

// the app's state on the display, as the PC's stereo writes it (stereoText, radio mode), and under it
const shortName = n => String(n || '').replace(/\b(fm|radio|am)\b/gi, '').replace(/\s+/g, ' ').trim().slice(0, 12) || 'RADIO';
const two = n => String(n).padStart(2, '0');
function wxTemp(s) { return s.wx && typeof s.wx.t === 'number' ? Math.round(s.wx.t) + '°C' : ''; }
// DISP: the time, the temperature, both taking turns (4 s each), or LIVE (a radio has no time left); the volume first
function dispText(s) {
  if (s.flash) return s.flash;
  let d = look.disp;
  if (d === 'clocktemp') d = wxTemp(s) && Math.floor(Date.now() / 4000) % 2 ? 'temp' : 'clock';
  if (d === 'clock') { const t = new Date(); return two(t.getHours()) + ':' + two(t.getMinutes()); }
  if (d === 'temp') return wxTemp(s) || 'NO WEATHER';
  if (d === 'time') return 'LIVE';
  return '';
}
// 0.1.35: the sky in words, as the PC's clock says it (src/ui/header/clock.js), and the day's highest and lowest as
// MAX and MIN: the display's letters have no arrows (↑ ↓ came out as ?), and a display writes them without accents
const WX_TEXT = { 0: 'DESPEJADO', 1: 'CASI DESPEJADO', 2: 'ALGO NUBLADO', 3: 'NUBLADO', 45: 'NIEBLA', 48: 'NIEBLA',
  51: 'LLOVIZNA', 53: 'LLOVIZNA', 55: 'LLOVIZNA', 56: 'LLOVIZNA HELADA', 57: 'LLOVIZNA HELADA',
  61: 'LLUVIA DÉBIL', 63: 'LLUVIA', 65: 'LLUVIA FUERTE', 66: 'LLUVIA HELADA', 67: 'LLUVIA HELADA',
  71: 'NIEVE', 73: 'NIEVE', 75: 'NIEVE FUERTE', 77: 'NIEVE', 80: 'CHAPARRONES', 81: 'CHAPARRONES', 82: 'CHAPARRONES FUERTES',
  85: 'NEVADAS', 86: 'NEVADAS', 95: 'TORMENTA', 96: 'TORMENTA CON GRANIZO', 99: 'TORMENTA CON GRANIZO' };
const wxSky = s => s.wx && typeof s.wx.code === 'number' ? WX_TEXT[s.wx.code] || '' : '';
const wxRange = (s, sep) => s.wx && typeof s.wx.max === 'number' && typeof s.wx.min === 'number'
  ? 'MAX ' + Math.round(s.wx.max) + '°' + sep + 'MIN ' + Math.round(s.wx.min) + '°' : '';
function context(s) {
  if (look.disp === 'temp' && wxTemp(s)) {   // the place and the sky; MAX and MIN on the double DIN's line under it,
    const range = ddin ? '' : wxRange(s, ' · ');  // on the DP940's single line taking turns with them (4 s each)
    return range && Math.floor(Date.now() / 4000) % 2 ? range : [s.wx.place || 'TEMPERATURA', wxSky(s)].filter(Boolean).join(' · ');
  }
  return s.station ? (s.freq ? s.band + ' ' + s.freq + ' · ' : '') + s.station : s.band;
}
// the display told only what changed. setPlayback(false) zeroes its meters, so it is called once (it is already in
// radio mode after); setRadio redraws everything (the big digits, the labels, the footer), so a new song or station
// line only rewrites that line, and a new corner (quality, SLEEP) only the footer: the meters never stumble
function dispRadio(radio) {
  if (disp.state.mode !== 'radio') disp.setPlayback(false);
  if (ddin) { disp.setRadio(radio); return; }                       // the double DIN redraws only what changed
  const was = disp.state.radio, text = v => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').slice(0, 512);
  const preset = Math.max(1, Math.min(99, Math.trunc(Number(radio.preset) || 1)));
  const same = was.band === text(radio.band) && was.frequency === text(radio.frequency) && was.preset === preset &&
    was.live === !!radio.live && was.mono === !!radio.mono && !!was.local === !!radio.local;
  const canLine = disp._artist && typeof disp._renderFooter === 'function';   // the component's own parts (dp940-display.js)
  if (!same || !canLine) { disp.setRadio(radio); return; }
  const name = text(radio.name), quality = text(radio.quality).slice(0, 12);
  if (was.name !== name) { was.name = name; disp._artist.textContent = (was.live ? name : '').toLocaleUpperCase('es').slice(0, 42); }
  if (was.quality !== quality) { was.quality = quality; disp._renderFooter(); }
}
// USB (MODE): a pendrive's song on the display as the PC's stereo shows a CD (title big; artist, album and the
// folder under it; the song's number, the time left and the quality below)
function usbTrack(s, u, extra) {
  let title, artist;
  if (!u.picked) { title = 'NO USB'; artist = 'MODE HELD: PICK THE PENDRIVE OR A FOLDER'; }
  else if (u.reading) { title = 'READING'; artist = (u.root || 'USB').toUpperCase(); }
  else if (!u.discs) { title = s.error ? 'NO USB' : 'NO MUSIC'; artist = 'EJECT READS ' + (u.root || 'THE FOLDER').toUpperCase() + ' AGAIN'; }
  else if (s.error) { title = 'NO USB'; artist = 'PLUG THE PENDRIVE IN AND PRESS SEL'; }
  else {
    title = extra || u.title || 'USB';
    artist = [u.artist || u.by, u.album || u.discName].filter(Boolean).join(' · ') + (s.playing ? '' : ' · PAUSE') + (u.all ? ' · RAND ALL' : u.rand ? ' · RAND' : '') + (u.rep === 1 ? ' · REP' : u.rep === 2 ? ' · REP 1' : '');   // 0.1.48: the band from the folder above
  }
  return { title, artist, number: u.discs && !s.error ? u.n : 0, length: u.len || 0, quality: s.quality || '', disc: !!u.discs, source: 'USB', playing: true };
}
// the CD (a USB drive): as the PC's stereo shows the DC-90's disc
const CD_SAY = { none: ['NO CD DRIVE', 'CONNECT A CD DRIVE BY USB (OTG)'], perm: ['ALLOW THE DRIVE', 'ACCEPT ANDROID\'S QUESTION'], nodisc: ['NO DISC', 'INSERT A DISC'],
  reading: ['READING', 'THE DISC'], empty: ['NO AUDIO', 'THIS DISC HAS NO MUSIC'], error: ['CD ERROR', 'UNPLUG THE DRIVE AND PLUG IT IN AGAIN'] };
function cdTrack(s, u, extra) {
  const say = CD_SAY[u.status], r = s.rip || {};
  let title, artist;
  if (r.busy) { title = 'RIP ' + String(r.index).padStart(2, '0') + '/' + String(r.total).padStart(2, '0'); artist = (r.title || '') + ' · ' + r.pct + '%'; }   // 0.1.40
  else if (r.result) { title = !/^LISTO/.test(r.result) ? 'RIP' : r.verified === 'ok' ? 'VERIFIED' : r.verified === 'fail' ? 'AR FAIL' : 'RIP OK'; artist = r.result.replace('✓', 'OK'); }   // 0.1.44: AccurateRip's word
  else if (say) [title, artist] = say;
  else if (s.error) { title = 'NO DISC'; artist = 'INSERT A DISC AND PRESS SEL'; }
  else {
    title = extra || u.title || 'TRACK ' + String(u.n).padStart(2, '0');
    artist = (u.files ? [u.artist || 'MP3', 'DISC ' + u.n + '/' + u.total] : [u.artist, u.album].filter(Boolean)).join(' · ') || 'CD · ' + u.total + ' TRACKS';
    artist += (s.playing ? '' : ' · PAUSE') + (u.rand ? ' · RAND' : '') + (u.rep === 1 ? ' · REP' : u.rep === 2 ? ' · REP 1' : '');
  }
  return { title, artist, number: say || s.error ? 0 : u.n, length: u.len || 0, quality: s.quality || '', disc: !say, source: 'CD', playing: true };
}
function cdNow(s, u) {
  const say = CD_SAY[u.status], r = s.rip || {};
  if (r.busy || r.result) {                                          // 0.1.40: the rip, how far, how it ended
    el('nowBand').textContent = 'CD · RIP' + (r.busy ? ' ' + r.index + '/' + r.total + ' · ' + r.pct + '%' : '');
    el('nowName').textContent = r.busy ? r.title || 'Ripeando' : !/^LISTO/.test(r.result) ? 'Ripeo' : r.verified === 'ok' ? 'Ripeo verificado ✓' : r.verified === 'fail' ? 'Ripeo con diferencias' : 'Ripeo terminado';
    el('nowSong').textContent = r.busy ? 'Ripeando a FLAC · tema ' + r.index + ' de ' + r.total + ' · RIP de nuevo cancela' : r.result;
    const q = el('nowQ'); q.textContent = 'FLAC 16/44.1'; q.classList.add('hifi');
    if (r.result && r.result !== ripSaid) { ripSaid = r.result; toast('RIP · ' + r.result); }
    return;
  }
  el('nowBand').textContent = 'CD' + (say ? '' : ' · ' + (u.files ? 'ARCHIVO ' : 'PISTA ') + u.n + '/' + u.total) + (u.rand ? ' · RAND' : '') + (u.rep ? ' · REP' : '') + (s.sleep > 0 ? ' · SLEEP ' + s.sleep + "'" : '');
  el('nowName').textContent = say ? ({ none: 'Sin lectora', perm: 'Permiso para la lectora', nodisc: 'Sin disco', reading: 'Leyendo el disco…', empty: 'El disco no tiene música', error: 'No pude leer la lectora' })[u.status] : u.title || 'CD';
  el('nowSong').textContent = say ? ({ none: 'Conectá una lectora de CD por USB (OTG)', perm: 'Aceptá la pregunta de Android', nodisc: 'Poné un disco', reading: '', empty: 'Probá con otro disco', error: 'Desenchufala y volvé a enchufarla' })[u.status]
    : [u.artist, u.album, u.year].filter(Boolean).join(' · ');
  const q = el('nowQ'); q.textContent = s.quality ? (/PCM|FLAC/.test(s.quality) ? 'HI-FI · ' : '') + s.quality : ''; q.classList.toggle('hifi', /PCM|FLAC/.test(s.quality || ''));
}
// SERVER (MODE): a Jellyfin song as the PC's stereo shows the DM-90's (its display speaks English, as the units do)
function jfTrack(s, u, extra) {
  let title, artist, ok = false;
  if (!u.signedIn && u.tel) { title = 'PHONE MUSIC'; artist = 'ALLOW ANDROID TO READ IT · SEL'; }
  else if (!u.signedIn) { title = 'SIGN IN'; artist = 'SERVER, USER AND PASSWORD · EJECT'; }
  else if (s.error === 'NO SERVER') { title = 'NO SERVER'; artist = 'IS IT ON? AWAY FROM HOME: TAILSCALE'; }
  else if (s.error === 'NO TAILSCALE') { title = 'TAILSCALE OFF'; artist = 'TURN IT ON, OR THE HOME WI-FI'; }   // 0.1.56
  else if (!u.total) { title = u.reading ? 'READING' : u.tel ? 'PHONE' : 'SERVER'; artist = (u.albums ? u.albums + ' ALBUMS · ' : '') + 'EJECT: THE LISTS · MODE HELD: SOURCE'; }
  else {
    ok = true; title = extra || u.title || 'SERVER';
    artist = [u.artist, u.album].filter(Boolean).join(' · ') + (s.playing ? '' : ' · PAUSE') + (u.rand ? ' · RAND' : '') + (u.rep === 1 ? ' · REP' : u.rep === 2 ? ' · REP 1' : '');
  }
  return { title, artist, number: ok ? (u.track || u.n) : 0, length: u.len || 0, quality: s.quality || '', disc: ok, source: u.source || 'SRV', playing: true };
}
function jfNow(s, u) {
  el('nowBand').textContent = (u.tel ? 'TEL' : 'SERVER') + (u.total ? ' · TEMA ' + u.n + '/' + u.total : u.name ? ' · ' + u.name.toUpperCase() : '') + (u.rand ? ' · RAND' : '') + (u.rep ? ' · REP' : '') + (s.sleep > 0 ? ' · SLEEP ' + s.sleep + "'" : '');
  el('nowName').textContent = !u.signedIn && u.tel ? 'La música del teléfono' : !u.signedIn ? 'Tu música de Jellyfin' : s.error === 'NO SERVER' ? 'No contesta el servidor' : s.error === 'NO TAILSCALE' ? 'Tailscale está apagado' : u.title || 'Elegí qué escuchar';
  el('nowSong').textContent = !u.signedIn && u.tel ? 'SEL: Android te pide permiso para leerla' : !u.signedIn ? 'MÚSICA → SERVIDOR: servidor, usuario y contraseña' : s.error === 'NO SERVER' ? '¿Está prendido? Fuera de casa: Tailscale' : s.error === 'NO TAILSCALE' ? 'Prendelo en el celular, o conectate al Wi-Fi de casa: ahí lo busco solo' : u.total ? [u.artist, u.album].filter(Boolean).join(' · ') : 'MÚSICA (abajo) o EJECT: las listas';
  const hi = /FLAC|ALAC|WAV/.test(s.quality || ''), q = el('nowQ'); q.textContent = (hi ? 'HI-FI · ' : '') + (s.quality || ''); q.classList.toggle('hifi', hi);
}
function usbNow(s, u) {
  el('nowBand').textContent = 'USB' + (u.discs ? ' · ' + u.disc + '/' + u.discs + ' · TEMA ' + u.n + '/' + u.total : '') + (u.all ? ' · RAND TODO' : u.rand ? ' · RAND' : '') + (u.rep ? ' · REP' : '') + (s.sleep > 0 ? ' · SLEEP ' + s.sleep + "'" : '');
  el('nowName').textContent = u.title || (u.picked ? u.root || 'USB' : 'USB');
  el('nowSong').textContent = s.error ? 'Enchufá el pendrive y tocá ▶' : [u.artist || u.by, u.album || u.discName].filter(Boolean).join(' · ');
  const q = el('nowQ'); q.textContent = (/FLAC|ALAC|WAV/.test(s.quality || '') ? 'HI-FI · ' : '') + (s.quality || ''); q.classList.toggle('hifi', /FLAC|ALAC|WAV/.test(s.quality || ''));
}
// 0.1.20: AUX, another app's music (Spotify, YouTube Music…): its song as a CD's; the app in the quality's corner
function auxTrack(s, u, extra) {
  let title, artist, ok = false;
  if (!u.granted) { title = 'AUX'; artist = 'ALLOW DECK 90 IN ANDROID\'S LIST · AUX'; }
  else if (!u.app) { title = 'AUX'; artist = 'PLAY MUSIC IN ANOTHER APP'; }
  else { ok = !!u.title; title = extra || u.title || u.app.toUpperCase(); artist = (ddin ? u.artist : [u.artist, u.album].filter(Boolean).join(' · ')) + (u.playing ? '' : ' · PAUSE'); }
  // no DISC mark (it isn't one); on the double DIN the album on its own line
  return { title, artist, album: ddin && ok ? u.album || '' : '', number: 0, length: u.len || 0, quality: s.quality || '', disc: false, source: 'AUX', playing: true };
}
function auxNow(s, u) {
  el('nowBand').textContent = 'AUX' + (u.app ? ' · ' + u.app.toUpperCase() : '') + (s.sleep > 0 ? ' · SLEEP ' + s.sleep + "'" : '');
  el('nowName').textContent = !u.granted ? 'La música de otras apps' : u.title || (u.app ? u.app : 'Nada sonando');
  el('nowSong').textContent = !u.granted ? 'AUX: Android te pide permiso (prendé Deck 90 en la lista)' : u.app ? [u.artist, u.album].filter(Boolean).join(' · ') + (u.playing ? '' : ' · en pausa')
    : 'Poné música en Spotify, YouTube Music o la que uses';
  const q = el('nowQ'); q.textContent = ''; q.classList.remove('hifi');
}
// 0.1.14: on the double DIN the artist alone on the first dot line, and under it the album, its year and the place
function ddTrack(track, s, u) {
  if (!track.disc || !u.artist) return;
  track.artist = u.artist + (s.playing ? '' : ' · PAUSE') + (u.rand ? ' · RAND' : '') + (u.rep === 1 ? ' · REP' : u.rep === 2 ? ' · REP 1' : '');
  track.album = [u.album || u.discName, u.year, u.total > 1 ? u.n + '/' + u.total : ''].filter(Boolean).join(' · ');
}
function read() {
  let s;
  try { s = JSON.parse(app.state()); } catch (_) { return; }
  view = s;
  // PWR (or SLEEP's end): GOOD BYE a moment, then the front goes dark; HELLO when it comes on
  const greet = s.greet || '', live = !!s.playing && !greet, extra = dispText(s), off = s.power === false && !greet;
  const trouble = s.error === 'RECONNECT' ? 'RECONNECTING…' : s.error ? 'NO SIGNAL' : s.buffering ? 'TUNING…' : '';
  const line = trouble || (!live ? '' : ddin ? s.song || s.station || '' : s.song && Math.floor(Date.now() / 4000) % 3 !== 2 ? s.song : s.station || '');
  // 0.1.14: the double DIN's second line: the station (when the song is above) and where it is
  const line2 = ddin && live ? [s.song || trouble ? s.station : '', s.town || '', s.cc || ''].filter(Boolean).join(' · ') : '';
  // SLEEP: the minutes left take turns with the quality, in its corner of the display
  const corner = s.sleep > 0 && Math.floor(Date.now() / 4000) % 2 ? 'SLEEP ' + s.sleep : live ? s.quality || '' : '';
  const u = s.mode === 'usb' && s.usb || s.mode === 'cd' && s.cd || s.mode === 'server' && s.jf || s.mode === 'aux' && s.aux, usbOn = !!u && !greet;
  const radio = greet ? { band: '', frequency: greet, preset: s.slot || 1, live: false, name: '', mono: false, local: false, quality: '' }
    : extra
    ? { band: '', frequency: extra, preset: s.slot || 1, live, name: context(s), line2: ddin ? (look.disp === 'temp' && wxTemp(s) ? wxRange(s, ' · ') : line2) : '', mono: !!s.mono, local: s.band === 'LOCAL' && !s.tuned, quality: corner }
    : { band: s.memo ? 'A.MEM' : s.tuned ? '' : s.band, frequency: s.freq || shortName(s.station).toUpperCase(), preset: s.slot || 1, live, name: line, line2, mono: !!s.mono, local: s.band === 'LOCAL' && !s.tuned, quality: corner };
  const track = usbOn ? (s.mode === 'cd' ? cdTrack(s, u, extra) : s.mode === 'server' ? jfTrack(s, u, extra) : s.mode === 'aux' ? auxTrack(s, u, extra) : usbTrack(s, u, extra)) : null;
  if (track && ddin) ddTrack(track, s, u);
  if (disp && disp.setLoud) disp.setLoud(!!s.loud);
  // 0.1.39: amber is what's on: EQ shaping the sound, SCAN running (RAND on the CD, USB and SERVER)
  const u0 = s.usb || s.cd || s.jf || {};
  document.querySelector('.pad-row [data-k=eq]')?.classList.toggle('lit', !!s.loud);
  const sk = document.querySelector('.pad-row [data-k=scan]');
  sk?.classList.toggle('lit', s.mode === 'radio' || !s.mode ? !!s.scan : !!u0.rand);
  if (sk && s.mode === 'usb') sk.textContent = u0.all ? 'RAND TODO' : 'RAND';   // 0.1.48: RAND, then RAND TODO (every folder)                 // 0.1.36: LOUD red with the equalizer on a curve
  if (ddin && disp) { const t = new Date(); disp.setClock(two(t.getHours()) + ':' + two(t.getMinutes())); disp.setTemp(wxTemp(s)); }
  const key = JSON.stringify([track || radio, off, s.memories, s.scan, s.slot, s.band, s.mode, s.lfm, s.lfmName, s.lfmAt, s.path]);
  face.classList.toggle('off', off);
  el('stereoView').classList.toggle('aux-on', live);
  if (usbOn && disp && !off) disp.setElapsed(u.pos || 0);
  if (dm) dmPaint(s, track, off, greet, trouble);
  artPaint(s, usbOn ? u : null);
  if (key === read.last) return;
  read.last = key;
  lfmTag(s);
  el('nowPath').textContent = s.path || '';                           // 0.1.30: decoder → PCM → where it comes out (0.1.32: whole)
  if (disp) { if (track) disp.setTrack(track); else dispRadio(radio); }
  padSync(s);
  if (u) { if (s.mode === 'cd') cdNow(s, u); else if (s.mode === 'server') jfNow(s, u); else if (s.mode === 'aux') auxNow(s, u); else usbNow(s, u); return; }
  el('nowBand').textContent = (s.memo ? 'A.MEM · ' : '') + (s.tuned ? 'MUNDO' + (s.cc ? ' · ' + s.cc : '') : s.band + (s.town ? ' · ' + s.town.toUpperCase() : '') + ' · ' + s.slot + (s.freq ? ' · ' + s.freq : '')) + (s.scan ? ' · SCAN' : '') + (s.sleep > 0 ? ' · SLEEP ' + s.sleep + "'" : '');
  el('nowName').textContent = s.station || 'DECK 90';
  el('nowSong').textContent = trouble || s.song || '';
  const q = el('nowQ'); q.textContent = (/FLAC/.test(s.quality || '') ? 'HI-FI · ' : '') + (s.quality || ''); q.classList.toggle('hifi', /FLAC/.test(s.quality || ''));
  if (finderShown()) finderKeepSync();
}
// 0.1.66: the song's cover on the glass's right (the radio's found by the app, the server's, CD's and USB's own), the
// glass lit in its color, and big when it's tapped. A cover that goes (the song changed) waits a moment for the next one.
const art = { key: '', url: '', info: null, gone: 0 };
function artPaint(s, u) {
  let src = '', info = null;
  if (s.power !== false && !s.greet) {
    if (!u && s.art && s.art.url) {
      src = s.art.url;
      info = { title: s.art.title || '', artist: s.art.artist || '', album: [s.art.album, s.art.year].filter(Boolean).join(' · '), from: s.station || '' };
    } else if (u && s.coverKey && app.cover) {
      src = 'key:' + s.mode + ':' + s.coverKey;
      info = { title: u.title || '', artist: u.artist || u.by || '', album: [u.album || u.discName, u.year].filter(Boolean).join(' · '),
        from: s.mode === 'cd' ? 'CD' : s.mode === 'usb' ? 'USB' : u.tel ? 'TELÉFONO' : 'SERVIDOR' };
    }
  }
  if (info) art.info = info;
  songQueryPaint(s, u);
  if (src === art.key) return;
  art.key = src;
  const box = el('nowArt'), now = el('now');
  box.classList.remove('ok');
  clearTimeout(art.gone);
  if (!src) { art.gone = setTimeout(artHide, 3000); return; }
  const url = src.startsWith('key:') ? app.cover() : src;
  if (!url) { artHide(); return; }
  const im = new Image();
  if (!url.startsWith('data:')) im.crossOrigin = 'anonymous';
  im.onload = () => {
    if (art.key !== src) return;
    const c = artColor(im);
    for (const e of [now, el('artBig')]) if (c) e.style.setProperty('--art', c); else e.style.removeProperty('--art');
    art.url = url;
    el('nowArtImg').src = url;
    box.hidden = false;
    now.classList.add('has-art');
    artPlace();
    requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add('ok')));
    if (!el('artBig').hidden) artBigFill();
  };
  im.onerror = () => { if (art.key !== src) return; if (im.crossOrigin) { im.removeAttribute('crossorigin'); im.src = url; } else artHide(); };   // a server that doesn't share: the cover without its color
  im.src = url;
}
// 0.1.69: the cover square in the panel's band between the top line and the level strip, centred in it, its right
// edge on the tags' right edge; a panel too short for it grows. Again whenever the panel or its top line changes size
function artPlace() {
  const now = el('now'), box = el('nowArt');
  if (box.hidden) { now.style.minHeight = ''; return; }
  const cs = getComputedStyle(now), size = box.offsetWidth, gap = size > 70 ? 12 : 8;
  const top = el('now').querySelector('.now-top'), lv = now.querySelector('.now-lv');
  const r = now.getBoundingClientRect(), t = top.getBoundingClientRect().bottom - r.top;
  const below = lv ? r.bottom - lv.getBoundingClientRect().top : parseFloat(cs.paddingBottom);
  const need = Math.ceil(t + gap + size + gap + below);
  if (now.offsetHeight < need || now.style.minHeight) now.style.minHeight = need + 'px';
  const h = now.getBoundingClientRect().height;
  box.style.top = Math.round(t - now.clientTop + Math.max(gap, (h - t - below - size) / 2)) + 'px';   // (top counts from inside the border)
  box.style.right = cs.paddingRight;
}
new ResizeObserver(() => requestAnimationFrame(artPlace)).observe(el('now'));
new ResizeObserver(() => requestAnimationFrame(artPlace)).observe(el('now').querySelector('.now-top'));
new ResizeObserver(() => requestAnimationFrame(artPlace)).observe(el('nowArt'));   // the front changes its size (DOBLE DIN: bigger)
// 0.1.69: COPIAR: the song as Spotify's search finds it best: "artist song", no "(Remastered)", "[Live]", "feat. …"
// or " - 2009 Remaster"; the names of the found cover when there is one (Apple's spelling), else the station's
function songClean(x) {
  return String(x || '').replace(/[(\[][^)\]]*[)\]]/g, ' ').replace(/\s+-\s+(\d{4}\s+)?(remaster|remastered|re-?master|mono|stereo|single|radio edit|version)\b.*$/i, '')
    .replace(/\s+(feat|ft|featuring)\.?\s.*$/i, '').replace(/\s+/g, ' ').trim();
}
let songQuery = '';
function songQueryPaint(s, u) {
  let a = '', t = '';
  if (s.power !== false && !s.greet) {
    if (u) { a = u.artist || u.by || ''; t = u.title || ''; }
    else if (s.art && s.art.title) { a = s.art.artist; t = s.art.title; }
    else if (s.song) { const m = /^(.+?)\s+[-–—]\s+(.+)$/.exec(s.song.trim()); if (m) { a = m[1]; t = m[2]; } else t = s.song; }
  }
  const q = [songClean(a), songClean(t)].filter(Boolean).join(' ');
  if (q === songQuery) return;
  songQuery = q;
  el('nowCopy').hidden = !q;
  el('artCopy').hidden = !q;
}
function songCopy(btn) {
  const q = songQuery; if (!q) return;
  let ok = false;
  try { if (app.copy) { app.copy(q); ok = true; } } catch (_) {}
  if (!ok) {                                                       // a browser: the page's own clipboard
    try { navigator.clipboard.writeText(q); ok = true; } catch (_) {}
  }
  for (const b of [el('nowCopy'), el('artCopy')]) { b.classList.add('done'); b.querySelector('b').textContent = 'COPIADO'; }
  clearTimeout(songCopy.t);
  songCopy.t = setTimeout(() => { el('nowCopy').classList.remove('done'); el('artCopy').classList.remove('done');
    el('nowCopy').querySelector('b').textContent = 'COPIAR'; el('artCopy').querySelector('b').textContent = 'COPIAR PARA BUSCAR'; }, 1800);
  toast(ok ? 'COPIADO: ' + q + ' · pegalo en Spotify' : 'NO SE PUDO COPIAR');
}
el('nowCopy').addEventListener('click', e => { e.stopPropagation(); songCopy(); });
el('artCopy').addEventListener('click', e => { e.stopPropagation(); songCopy(); });
function artHide() {
  art.url = '';
  el('nowArt').hidden = true;
  el('now').classList.remove('has-art');
  artPlace();
}
// the cover's color as a lamp would show it: the lively pixels count more than the grey and dark ones
function artColor(im) {
  try {
    const n = 24, c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(im, 0, 0, n, n);
    const d = g.getImageData(0, 0, n, n).data;
    let r = 0, gr = 0, b = 0, w = 0;
    for (let i = 0; i < d.length; i += 4) {
      const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
      const sat = mx ? (mx - mn) / mx : 0, wt = .02 + sat * sat * (mx / 255);
      r += d[i] * wt; gr += d[i + 1] * wt; b += d[i + 2] * wt; w += wt;
    }
    const v = [r / w, gr / w, b / w], mx = Math.max(...v), mn = Math.min(...v);
    if (mx < 1 || (mx - mn) / mx < .12) return '';                    // grey: the glass's own cyan
    return v.map(x => Math.round(Math.min(255, x * 230 / mx))).join(' ');
  } catch (_) { return ''; }
}
function artBigFill() {
  const i = art.info || {};
  el('artBigImg').src = art.url;
  el('artBg').style.backgroundImage = 'url("' + art.url + '")';
  el('artTitle').textContent = i.title || '';
  el('artArtist').textContent = i.artist || '';
  el('artAlbum').textContent = i.album || '';
  el('artFrom').textContent = (i.from || '').toUpperCase();
}
el('nowArt').addEventListener('click', e => {
  e.stopPropagation();
  if (!art.url) return;
  const b = el('artBig');
  artBigFill();
  b.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => b.classList.add('on')));
});
el('artBig').addEventListener('click', () => {
  const b = el('artBig');
  b.classList.remove('on');
  setTimeout(() => { if (!b.classList.contains('on')) b.hidden = true; }, 350);
});
// a new song (or station) comes into the glass from below
for (const id of ['nowSong', 'nowName']) {
  const e = el(id);
  let was = e.textContent;
  new MutationObserver(() => {
    const now = e.textContent;
    if (now === was) return;
    if (now && was) { e.classList.remove('swap'); void e.offsetWidth; e.classList.add('swap'); }
    was = now;
  }).observe(e, { childList: true, characterData: true, subtree: true });
  e.addEventListener('animationend', () => e.classList.remove('swap'));   // nothing left on the text once it's in
}
setInterval(read, 250); read();

// ═══ the meters: the sound the player sends to the speakers (Levels.kt). The stereo's own around its loudness, as
// the PC's stereo does; VU (RMS with a needle's swing, 0 VU a little over the station's own level, PEAK near the
// top of the scale) and ESPECTRO (28 bands, 40 Hz – 16 kHz, +3 dB per octave so music sits level, peaks held a moment)
const VIEWS = ['radio', 'vu', 'spec', 'stereo'], VIEW_NAMES = { radio: 'RADIO', vu: 'VU', spec: 'ESPECTRO', stereo: 'ESTÉREO' };
const cv = el('mCanvas'), cx = cv.getContext('2d', { alpha: false });
// a phone lying down: only the face, the meters full screen. A tablet lying down is tall enough for the keys
const wide = matchMedia('(min-aspect-ratio: 3/2) and (max-height: 560px)');
// a tablet lying down also has ESTÉREO: the face alone, as big as it fits (a phone lying down already shows it so)
const roomy = matchMedia('(min-aspect-ratio: 1/1) and (min-height: 561px)');
const views = () => dmFront ? ['spec', 'vu'] : roomy.matches && !wide.matches ? VIEWS : VIEWS.slice(0, 3);
const staticLayer = document.createElement('canvas');
const staticContext = staticLayer.getContext('2d', { alpha: false });
let artwork = null, dirty = true;
const VU_SKINS = [
  { name: 'ÁMBAR', paper: ['#fff2ca', '#edc477', '#a66f32'], ink: '#2a1d12', red: '#a42b1e', needle: '#2c140b' },
  { name: 'CREMA', paper: ['#fff9e7', '#e8dac0', '#a99980'], ink: '#28201a', red: '#ae281d', needle: '#361713' },
  { name: 'HI-FI 90', paper: ['#213847', '#12212d', '#050a11'], ink: '#c9e9f6', red: '#ff8053', needle: '#fff1bc' }
];
// 0.1.28: seven more, from the displays of good '90s gear: the blue of a late minisystem, a deck's LED ladder,
// red LEDs, a showroom's teal and magenta, the DP940's own (its magenta film), sapphire and ice. glass: the window
// behind the bars (top, middle, bottom); label: its letters
const SPEC_SKINS = [
  { name: 'FL 90', colors: ['#42ef94', '#ffe27b', '#ff8453'], peak: '#ffe8a3' },
  { name: 'CIAN', colors: ['#28dccf', '#a7f7ff', '#e2fcff'], peak: '#d8ffff' },
  { name: 'ÁMBAR', colors: ['#eb9a35', '#ffcf70', '#ffe7ac'], peak: '#fff2b8' },
  { name: 'AZUL FL', colors: ['#2f8dff', '#6fc9ff', '#e4f6ff'], peak: '#ffffff', glass: ['#0d1626', '#050a14', '#070c16'], label: '#8fb8e6' },
  { name: 'LED 3 COLORES', colors: ['#2fe05a', '#f2e23c', '#ff3b2f'], peak: '#ff6a5a', glass: ['#141414', '#070707', '#0a0a0a'], label: '#b9c2b5' },
  { name: 'LED ROJO', colors: ['#d8242a', '#ff4e3a', '#ffae96'], peak: '#ffd2c0', glass: ['#1a0c0c', '#0b0505', '#0e0707'], label: '#d79a8e' },
  { name: 'SHOWROOM', colors: ['#2ff3e0', '#7fb8ff', '#ff5fd2'], peak: '#ffc2f0', glass: ['#0e1420', '#06080f', '#0a0b14'], label: '#9fc8e6' },
  { name: 'DP940', colors: ['#7fe3c4', '#c9f7e6', '#ffffff'], peak: '#ffffff', glass: ['#4d203c', '#681e43', '#3c162b'], label: '#c9f7e6', ghost: '30' },
  { name: 'ZAFIRO', colors: ['#2b4cff', '#6a6cff', '#c9b8ff'], peak: '#efe6ff', glass: ['#0a1430', '#04091c', '#060c22'], label: '#9fc0f0' },
  { name: 'HIELO', colors: ['#bfe6ff', '#eaf7ff', '#ffffff'], peak: '#ffffff', glass: ['#122230', '#081420', '#0b1824'], label: '#cfe6f6' }
];
function skinIndex(value, skins) {
  return Number.isInteger(value) && skins[value] ? value : 0;
}
function meterAction() {
  if (dmMeterHeld) { dmMeterHeld = false; return; }
  if (dmFront) { viewNext(); toast(mode === 'vu' ? 'VU · tocá para el espectro · apretado: otro diseño' : 'ESPECTRO · tocá para el VU · apretado: otro diseño', 1500); return; }   // 0.1.49
  if (wide.matches) { viewNext(); return; }
  const [property, skins] = mode === 'vu' ? ['vuSkin', VU_SKINS] : ['specSkin', SPEC_SKINS];
  look[property] = (skinIndex(look[property], skins) + 1) % skins.length;
  lookApply();
  dirty = true;
  toast(skins[look[property]].name);
}
const sizeObserver = new ResizeObserver(() => { dirty = true; });
sizeObserver.observe(cv);
let mode = 'radio';
function viewSet(v, quiet) {
  mode = views().includes(v) ? v : views()[0];
  if (dmFront) look.dmView = mode; else look.view = mode;
  lookApply();
  document.body.dataset.view = mode;
  dirty = true;
  el('padViews').querySelectorAll('button').forEach(button => {
    const selected = button.dataset.v === mode;
    button.classList.toggle('on', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  meterLabel();
  if (dmFront) return;
  if (!quiet && mode === 'stereo') toast('ESTÉREO · tocá el display para volver');
  if (!quiet && wide.matches)
    toast(mode === 'radio' ? 'RADIO' : VIEW_NAMES[mode] + ' · tocá la pantalla para ' + (mode === 'vu' ? 'el espectro' : 'volver a la radio'));
}
function viewNext() { const list = views(); viewSet(list[(list.indexOf(mode) + 1) % list.length]); }
[wide, roomy].forEach(q => q.addEventListener('change', () => { if (!views().includes(mode)) viewSet('radio', true); }));
function meterLabel() {
  cv.setAttribute('aria-label', wide.matches ? 'Pasar a la vista siguiente' : 'Cambiar diseño del medidor');
}
wide.addEventListener('change', meterLabel);
cv.addEventListener('click', meterAction);
cv.addEventListener('keydown', event => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  meterAction();
});
viewSet(dmFront ? look.dmView || 'spec' : look.view, true);
// 0.1.49: on the DM-90's strip a touch changes ESPECTRO and VU; held, the skin (as a touch does on the other fronts)
let dmMeterHeld = false;
(function () {
  let t = 0;
  cv.addEventListener('pointerdown', () => { dmMeterHeld = false; if (!dmFront) return;
    t = setTimeout(() => { dmMeterHeld = true; const [property, skins] = mode === 'vu' ? ['vuSkin', VU_SKINS] : ['specSkin', SPEC_SKINS];
      look[property] = (skinIndex(look[property], skins) + 1) % skins.length; lookApply(); dirty = true; toast(skins[look[property]].name); }, 700); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => clearTimeout(t)));
})();

const db = x => x > 0 ? 20 * Math.log10(x) : -90;
let avg = -24, at = 0;
const vu = { l: -20, r: -20, vl: 0, vr: 0, rms: -18, peakL: 0, peakR: 0 };
const SB = 28, BARS = 14;                                          // measured in 28 bands, shown as 14 wide bars (each the louder of two)
const sp = { bar: new Float32Array(BARS), peak: new Float32Array(BARS), hold: new Float32Array(BARS), top: -24 };
const fc = k => 40 * Math.pow(400, (k + .5) / SB);                 // a band's middle: 40 Hz × 400^…, up to 16 kHz
// 0.1.14: the double DIN's twenty bands from the app's 28 (each the louder of its share), +3 dB an octave, around
// a top that follows the music
const dd = { top: -24, out: new Float32Array(20) };
function ddSpectrum(str, dt) {
  const vals = str ? str.split(',').map(Number) : [];
  if (vals.length !== SB) return null;
  const fine = vals.map((v, k) => v + 3 * Math.log2(fc(k) / 1000));
  for (let b = 0; b < 20; b++) {
    let m = -140; for (let k = Math.floor(b * SB / 20); k < Math.max(Math.floor(b * SB / 20) + 1, Math.floor((b + 1) * SB / 20)); k++) m = Math.max(m, fine[k]);
    dd.out[b] = m;
  }
  const mx = Math.max(...dd.out); if (mx > -80) dd.top += (Math.min(0, mx + 3) - dd.top) * (1 - Math.exp(-dt / 3000));
  for (let b = 0; b < 20; b++) dd.out[b] = Math.max(0, Math.min(1, (dd.out[b] - (dd.top - 44)) / 44));
  return dd.out;
}
let stillFor = 0, stillMode = '';
function frame(now) {
  requestAnimationFrame(frame);
  const dt = at ? Math.min(200, now - at) : 16; at = now;
  const on = !!view.playing;
  const [pl = 0, pr = 0, rl = 0, rr = 0] = on ? String(app.levels()).split(',').map(Number) : [];
  if (disp) {
    const dl = db(pl), dr = db(pr), loud = Math.max(dl, dr);
    if (loud > -60) avg += (loud - avg) * (1 - Math.exp(-dt / 2500));
    const f = d => d < -60 ? 0 : Math.max(0, Math.min(1, (d - (avg - 8)) / 13));
    disp.setLevels(f(dl), f(dr));
    lvL.style.transform = 'scaleX(' + f(dl).toFixed(3) + ')'; lvR.style.transform = 'scaleX(' + f(dr).toFixed(3) + ')';   // 0.1.29: the strip under the station
    if (ddin) disp.setSpectrum(on ? ddSpectrum(String(app.spectrum ? app.spectrum() : ''), dt) : null);
  }
  if (dm) {                                                          // 0.1.49: the DM-90's own L and R
    const dl = db(pl), dr = db(pr), loud = Math.max(dl, dr);
    if (loud > -60) avg += (loud - avg) * (1 - Math.exp(-dt / 2500));
    const f = d => d < -60 ? 0 : Math.max(0, Math.min(1, (d - (avg - 8)) / 13));
    dm.setLevels(f(dl), f(dr));
  }
  if (mode === 'radio') return;
  // 0.1.58: nothing playing for 4 s (the needles on their stop, the bars down): the meters aren't drawn again until
  // something plays or changes them (60 drawings a second of the same picture, for nothing)
  stillFor = on ? 0 : stillFor + dt;
  const d = Math.min(2, window.devicePixelRatio || 1);           // 2× is sharp on a phone; more only costs frames
  if (stillFor > 4000 && !dirty && artwork?.d === d && stillMode === mode) return;
  stillMode = mode;
  if (dirty || artwork?.d !== d) {
    dirty = false;
    artwork = buildArtwork(d);
  }
  if (!artwork) return;
  const { w, h } = artwork;
  cx.drawImage(staticLayer, 0, 0, w, h);
  if (mode === 'vu') vuFrame(rl, rr, pl, pr, dt, w, h);
  else specFrame(on ? String(app.spectrum ? app.spectrum() : '') : '', dt, w, h);
}
requestAnimationFrame(frame);
const lvL = el('lvL'), lvR = el('lvR');
document.fonts?.ready.then(() => { dirty = true; });                 // 0.1.29: the meters' letters once their font is in

// VU calibration and ballistics.
const VU_MARKS = [-20, -10, -7, -5, -3, -2, -1, 0, 1, 2, 3];
const vuPos = v => Math.max(-0.03, Math.min(1.06, (Math.pow(10, v / 20) - 0.1) / (Math.pow(10, 3 / 20) - 0.1)));
// 0.1.59: as the PC's VU (src/ui/app/audio.js tickVU, loop.js AUTO). The RMS over ~93 ms (the app's 4096 frames);
// AUTO: 0 VU follows the music slowly (6 s), the needles living around −4 VU whether a quiet 70s master or a loud one
// plays; the needle a damped spring (ωn 17 rad/s, ζ 0.8): ~300 ms to rise, with a moving coil's slight overshoot; the
// PEAK lamp lit a quarter second for the needle in the red (+1 VU) or a peak within 3 dB of full scale
function vuSpring(key, vel, target, dt) {
  const T = dt / 1000, steps = Math.max(1, Math.ceil(T / 0.004)), h = T / steps, wn = 17, z = 0.8;
  for (let i = 0; i < steps; i++) { const a = wn * wn * (target - vu[key]) - 2 * z * wn * vu[vel]; vu[vel] += a * h; vu[key] += vu[vel] * h; }
  if (vu[key] < -70) { vu[key] = -70; vu[vel] = 0; }
  if (vu[key] > 6) { vu[key] = 6; vu[vel] = 0; }                  // the pin stop
}
function vuFrame(rl, rr, pl, pr, dt, W, H) {
  const dl = db(rl), dr = db(rr), loud = Math.max(dl, dr);
  if (loud > -55) vu.rms += (loud - vu.rms) * (1 - Math.exp(-dt / 6000));   // silence and fades left out
  const ref = Math.max(4, Math.min(24, -vu.rms - 4));               // 0 VU = −ref dBFS
  vuSpring('l', 'vl', Math.max(-70, dl + ref), dt); vuSpring('r', 'vr', Math.max(-70, dr + ref), dt);
  vu.peakL = vu.l >= 1 || pl > .708 ? 250 : Math.max(0, vu.peakL - dt); vu.peakR = vu.r >= 1 || pr > .708 ? 250 : Math.max(0, vu.peakR - dt);
  drawNeedle(artwork.meters[0], vu.l, vu.peakL > 0);
  drawNeedle(artwork.meters[1], vu.r, vu.peakR > 0);
}

const SPEC_LABELS = [[63, '63'], [125, '125'], [250, '250'], [500, '500'], [1000, '1k'], [2000, '2k'], [4000, '4k'], [8000, '8k'], [16000, '16k']];
// 0.1.29: ten bars, as thick as they get (standing up, and a tablet's square meter); fourteen only when the meter is
// much wider than tall (a phone lying down, a tablet lying down). Each bar the loudest of its share of the 28 bands
const barsFor = (w, h) => w > h * 1.6 ? BARS : 10;
const barSpan = n => Array.from({ length: n }, (_, j) => [Math.floor(j * SB / n), Math.max(Math.floor(j * SB / n) + 1, Math.floor((j + 1) * SB / n))]);
const SPANS = { 10: barSpan(10), [BARS]: barSpan(BARS) };
function specFrame(str, dt, W, H) {
  const n = artwork.n || BARS, span = SPANS[n];
  const vals = str ? str.split(',').map(Number) : [];
  const fine = vals.length === SB ? vals.map((v, k) => v + 3 * Math.log2(fc(k) / 1000)) : null;
  const tilt = fine && span.map(([a, b]) => { let m = -140; for (let k = a; k < b; k++) m = Math.max(m, fine[k]); return m; });
  if (tilt) { const mx = Math.max(...tilt); if (mx > -80) sp.top += (Math.min(0, mx + 3) - sp.top) * (1 - Math.exp(-dt / 3000)); }
  const RANGE = 48, fall = dt / 1000 * 1.4;
  for (let k = 0; k < n; k++) {
    const t = tilt ? Math.max(0, Math.min(1, (tilt[k] - (sp.top - RANGE)) / RANGE)) : 0;
    sp.bar[k] = t > sp.bar[k] ? t : Math.max(t, sp.bar[k] - fall);
    if (sp.bar[k] >= sp.peak[k]) { sp.peak[k] = sp.bar[k]; sp.hold[k] = 700; }
    else if ((sp.hold[k] -= dt) < 0) sp.peak[k] = Math.max(sp.bar[k], sp.peak[k] - fall * .6);
  }
  drawSpectrum(artwork);
}

/* Artwork is rebuilt only when the view, skin or backing-store size changes. */
function buildArtwork(d) {
  const w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d);
  if (!w || !h) return null;
  cv.width = staticLayer.width = w;
  cv.height = staticLayer.height = h;
  const g = staticContext;
  g.setTransform(d, 0, 0, d, 0, 0);
  const width = w / d, height = h / d;
  g.fillStyle = '#090909';
  g.fillRect(0, 0, width, height);
  if (mode === 'spec') return { d, w, h, ...spectrumArtwork(g, width, height) };
  const skin = VU_SKINS[skinIndex(look.vuSkin, VU_SKINS)];
  const side = width / height >= 1.9;                               // two faces side by side when they fit
  const gap = Math.min(12, Math.min(width, height) * .04);
  const mw = side ? (width - gap) / 2 : width;
  const mh = side ? height : (height - gap) / 2;
  // 0.1.54: side by side, the two faces together in the middle (a wide strip left them at its ends)
  const fw = side && dmFront ? Math.min(mw, mh * 1.9) : mw, x0 = side ? (width - 2 * fw - gap) / 2 : 0;   // (the DM-90's strip only)
  const meters = ['L', 'R'].map((ch, i) =>
    vuArtwork(g, side ? x0 + i * (fw + gap) : 0, side ? 0 : i * (mh + gap), fw, mh, ch, skin, d));
  return { d, w, h, meters };
}

function panel(g, x, y, w, h) {
  const metal = g.createLinearGradient(x, y, x, y + h);
  metal.addColorStop(0, '#938477');
  metal.addColorStop(.026, '#453a31');
  metal.addColorStop(.55, '#2d2925');
  metal.addColorStop(.985, '#171412');
  metal.addColorStop(1, '#766456');
  g.fillStyle = metal;
  g.fillRect(x, y, w, h);
  g.strokeStyle = '#95816b';
  g.lineWidth = 1;
  g.strokeRect(x + .5, y + .5, w - 1, h - 1);
  g.strokeStyle = '#090806';
  g.strokeRect(x + 2.5, y + 2.5, w - 5, h - 5);
  g.fillStyle = '#080909';
  g.fillRect(x + 5, y + 5, w - 10, h - 10);
}

const SWING = 47 * Math.PI / 180;
const angle = p => -SWING + 2 * SWING * p;
function dialPoint(dial, radius, position) {
  const a = angle(position);
  return [dial.px + radius * Math.sin(a), dial.py - radius * Math.cos(a)];
}
function vuArtwork(g, x, y, w, h, ch, skin, d) {
  const fw = Math.min(w, h * 1.9), fh = fw / 1.9;
  x += (w - fw) / 2;
  y += (h - fh) / 2;
  panel(g, x, y, fw, fh);
  const inset = Math.max(7, fh * .045);
  const ix = x + inset, iy = y + inset, iw = fw - 2 * inset, ih = fh - 2 * inset;
  const dial = { px: ix + iw / 2, py: iy + ih * 1.18, radius: ih * 1.02, skin, d };
  const plate = iy + ih * .8;
  const lx = ix + iw - ih * .15, ly = (plate + iy + ih) / 2;
  Object.assign(dial, { ix, iy, iw, ih, plate, lx, ly });

  const paper = g.createRadialGradient(dial.px, iy + ih * .64, 0, dial.px, iy + ih * .58, iw * .65);
  skin.paper.forEach((color, i) => paper.addColorStop(i / 2, color));
  g.fillStyle = paper;
  g.fillRect(ix, iy, iw, ih);
  const glass = g.createLinearGradient(0, iy, 0, plate);
  glass.addColorStop(0, '#ffffff45');
  glass.addColorStop(.28, '#ffffff00');
  glass.addColorStop(.92, '#00000000');
  glass.addColorStop(1, '#00000029');
  g.fillStyle = glass;
  g.fillRect(ix, iy, iw, plate - iy);

  const scaleRadius = dial.radius * .8;
  for (const [from, to, color, weight] of [[0, vuPos(0), skin.ink, .008], [vuPos(0), 1, skin.red, .029]]) {
    g.beginPath();
    g.arc(dial.px, dial.py, scaleRadius, angle(from) - Math.PI / 2, angle(to) - Math.PI / 2);
    g.strokeStyle = color;
    g.lineWidth = Math.max(1, ih * weight);
    g.stroke();
  }
  g.font = '700 ' + Math.max(8, Math.round(ih * .072)) + 'px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const mark of VU_MARKS) {
    const position = vuPos(mark);
    const a = dialPoint(dial, scaleRadius, position);
    const b = dialPoint(dial, dial.radius * .878, position);
    const label = dialPoint(dial, dial.radius * .96, position);
    g.strokeStyle = g.fillStyle = mark > 0 ? skin.red : skin.ink;
    g.lineWidth = Math.max(1, ih * .01);
    g.beginPath();
    g.moveTo(...a);
    g.lineTo(...b);
    g.stroke();
    g.fillText(mark > 0 ? '+' + mark : String(Math.abs(mark)), ...label);
  }
  g.fillStyle = skin.ink;
  g.font = '700 ' + Math.round(ih * .15) + 'px Georgia, serif';
  g.fillText('VU', dial.px, iy + ih * .61);
  g.font = '700 ' + Math.max(8, Math.round(ih * .057)) + 'px "Share Tech Mono", monospace';
  g.textAlign = 'left';
  g.fillText('CANAL ' + ch, ix + 7, iy + ih * .09);
  g.textAlign = 'right';
  g.fillText('DECK 90', ix + iw - 7, iy + ih * .09);
  g.fillStyle = '#100e0c';
  g.fillRect(ix, plate, iw, iy + ih - plate);
  g.strokeStyle = '#080604';
  g.strokeRect(ix + .5, iy + .5, iw - 1, ih - 1);
  g.fillStyle = '#a5a096';
  g.fillText('PEAK', lx - Math.max(6, ih * .055), ly);
  g.fillStyle = '#4d201d';
  g.beginPath();
  g.arc(lx, ly, Math.max(2.5, ih * .023), 0, 2 * Math.PI);
  g.fill();
  return dial;
}

function drawNeedle(dial, value, peak) {
  const { d, ix, iy, iw, plate, px, py, ih, lx, ly, radius, skin } = dial;
  cx.save();
  cx.scale(d, d);
  cx.save();
  cx.beginPath();
  cx.rect(ix + 1, iy + 1, iw - 2, plate - iy - 1);
  cx.clip();
  cx.beginPath();
  cx.moveTo(px, py);
  cx.lineTo(...dialPoint(dial, radius * .93, vuPos(value)));
  cx.strokeStyle = skin.needle;
  cx.lineWidth = Math.max(1.1, ih * .009);
  cx.stroke();
  cx.restore();
  if (peak) {
    cx.fillStyle = '#ff5b42';
    cx.shadowColor = '#ff4d29';
    cx.shadowBlur = 8 * d;
    cx.beginPath();
    cx.arc(lx, ly, Math.max(2.5, ih * .023), 0, 2 * Math.PI);
    cx.fill();
  }
  cx.restore();
}

function spectrumArtwork(g, w, h) {
  const skin = SPEC_SKINS[skinIndex(look.specSkin, SPEC_SKINS)];
  panel(g, 0, 0, w, h);
  const glass = g.createLinearGradient(0, 5, 0, h - 5), gl = skin.glass || ['#131e1b', '#070d0c', '#090e0c'];
  glass.addColorStop(0, gl[0]);
  glass.addColorStop(.2, gl[1]);
  glass.addColorStop(1, gl[2]);
  g.fillStyle = glass;
  g.fillRect(5, 5, w - 10, h - 10);
  const fs = Math.max(9, Math.min(15, Math.round(Math.min(w, h) / 40)));   // letters grow on a tablet
  const n = barsFor(w, h);
  const x0 = 12, y0 = 16 + fs * 1.4, y1 = h - 12 - fs * 1.3, plotW = w - 24, bw = plotW / n;
  const rows = Math.max(10, Math.min(24, Math.round((y1 - y0) / 9)));
  const sh = (y1 - y0) / rows, gap = Math.max(2, Math.min(6, bw * .07));   // 0.1.29: thin gaps, thick bars
  const columns = Array.from({ length: n }, (_, k) => x0 + k * bw + gap / 2);
  const segments = Array.from({ length: rows }, (_, i) => ({
    y: y1 - (i + 1) * sh + sh * .12,
    zone: i >= rows * .88 ? 2 : i >= rows * .7 ? 1 : 0
  }));
  const ledW = bw - gap, ledH = sh * .76;
  for (const { y, zone } of segments) {
    g.fillStyle = skin.colors[zone] + (skin.ghost || '16');
    for (const x of columns) g.fillRect(x, y, ledW, ledH);
  }
  g.font = '700 ' + fs + 'px "Share Tech Mono", monospace';
  g.textBaseline = 'middle';
  g.fillStyle = skin.label || '#a4beb0';
  g.textAlign = 'left';
  g.fillText('ESPECTRO / ' + skin.name, x0, 8 + fs * .9);
  g.textAlign = 'right';
  g.fillText(n + ' BANDAS', w - x0, 8 + fs * .9);
  g.fillStyle = skin.label || '#9aa991';
  g.textAlign = 'center';
  for (const [f, text] of SPEC_LABELS) {
    const half = g.measureText(text).width / 2;
    const x = x0 + Math.log(f / 40) / Math.log(400) * plotW;
    g.fillText(text, Math.max(x0 + half, Math.min(w - x0 - half, x)), h - 6 - fs * .7);
  }
  return { skin, columns, segments, rows, ledW, ledH, n };
}

function drawSpectrum({ d, skin, columns, segments, rows, ledW, ledH, n }) {
  cx.save();
  cx.scale(d, d);
  const lit = new Path2D(), middle = new Path2D(), hot = new Path2D();
  const zones = [lit, middle, hot];
  const peaks = new Path2D(), halo = new Path2D();
  for (let k = 0; k < n; k++) {
    const count = Math.round(sp.bar[k] * rows);
    const pk = Math.min(rows - 1, Math.round(sp.peak[k] * rows) - 1);
    const x = columns[k];
    for (let i = 0; i < count; i++) {
      const { y, zone } = segments[i];
      zones[zone].rect(x, y, ledW, ledH);
    }
    if (pk > 0) { const y = segments[pk].y, h = Math.min(ledH, 3); peaks.rect(x, y, ledW, h); halo.rect(x - 1.5, y - 2, ledW + 3, h + 4); }
  }
  for (let i = 0; i < zones.length; i++) {
    cx.fillStyle = skin.colors[i];
    cx.fill(zones[i]);
  }
  cx.fillStyle = skin.peak;                                          // the peaks' glow: a soft halo, not a blur (a
  cx.globalAlpha = .28; cx.fill(halo);                               // shadow blur costs the whole width every frame)
  cx.globalAlpha = 1; cx.fill(peaks);
  cx.restore();
}


// ═══ THE EQUALIZER (0.1.28; SEL held, or EQ standing up): the PC's DE-90, ten bands, ±12 dB. The app keeps it and
// plays it (Eq.kt): here its faders, its curves (the PC's presets) and USER 1–3, the person's own (held 1 s: the
// curve playing kept there). A band moved or a curve chosen turns it on. Not for AUX: another app's sound
const EQ_LABELS = ['31', '62', '125', '250', '500', '1K', '2K', '4K', '8K', '16K'];
let eqS = null;
const eqRead = () => { try { eqS = JSON.parse(app.eq ? app.eq() : 'null'); } catch (_) { eqS = null; } return eqS; };
const eqDb = v => (v > 0 ? '+' : '') + (Number.isInteger(v) ? v : v.toFixed(1));
(function eqBuild() {
  el('eqFaders').append(...EQ_LABELS.map((f, i) => {
    const b = document.createElement('div'); b.className = 'eq-band'; b.dataset.i = i;
    b.innerHTML = '<b>0</b><div class="eq-track" role="slider" aria-label="' + f + ' Hz" aria-valuemin="-12" aria-valuemax="12" tabindex="0"><span class="eq-fill"></span><span class="eq-knob"></span></div><small>' + f + '</small>';
    return b;
  }));
  el('eqUsers').append(...[1, 2, 3].map(n => { const x = document.createElement('button'); x.type = 'button'; x.dataset.user = n; x.textContent = 'USER ' + n; return x; }));
  // a fader: where the finger is is the gain (half dB steps); two touches put it back to 0
  let drag = null, lastTap = { i: -1, t: 0 }, sendT = 0;
  const at = (track, y) => { const r = track.getBoundingClientRect(), k = (y - r.top - 8) / Math.max(1, r.height - 16); return Math.round((12 - Math.max(0, Math.min(1, k)) * 24) * 2) / 2; };
  const set = (i, v, now) => {
    if (!eqS) return;
    eqS.gains[i] = v; eqS.preset = 'USER';
    if (!eqS.on) { eqS.on = true; app.eqOn(true); }
    eqPaint();
    clearTimeout(sendT);
    if (now) app.eqBand(i, v); else sendT = setTimeout(() => app.eqBand(i, v), 60);
  };
  el('eqFaders').addEventListener('pointerdown', e => {
    const tr = e.target.closest('.eq-track'); if (!tr) return;
    e.preventDefault(); tr.setPointerCapture(e.pointerId);
    const i = +tr.parentElement.dataset.i, t = Date.now();
    if (lastTap.i === i && t - lastTap.t < 350) { set(i, 0, true); lastTap = { i: -1, t: 0 }; drag = null; return; }
    lastTap = { i, t }; drag = { i, tr };
    set(i, at(tr, e.clientY));
  });
  el('eqFaders').addEventListener('pointermove', e => { if (drag) set(drag.i, at(drag.tr, e.clientY)); });
  const end = () => { if (drag) { app.eqBand(drag.i, eqS.gains[drag.i]); drag = null; } };
  ['pointerup', 'pointercancel'].forEach(ev => el('eqFaders').addEventListener(ev, end));
  el('eqFaders').addEventListener('keydown', e => {
    const tr = e.target.closest('.eq-track'); if (!tr || !eqS) return;
    const i = +tr.parentElement.dataset.i, d = e.key === 'ArrowUp' ? .5 : e.key === 'ArrowDown' ? -.5 : 0;
    if (d) { e.preventDefault(); set(i, Math.max(-12, Math.min(12, eqS.gains[i] + d)), true); }
  });
  el('eqPower').addEventListener('click', () => { if (!eqS) return; eqS.on = !eqS.on; app.eqOn(eqS.on); eqPaint(); toast(eqS.on ? 'EQ · ' + eqS.preset : 'EQ APAGADO'); });
  el('eqPresets').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !eqS) return;
    eqUse(b.dataset.p);
  });
  // USER 1–3: touched, that curve; held 1 s, the one playing kept there
  let uT = 0, uHeld = false;
  el('eqUsers').addEventListener('pointerdown', e => {
    const b = e.target.closest('button'); if (!b) return; uHeld = false;
    uT = setTimeout(() => {
      uHeld = true;
      if (eqS && app.eqKeep(+b.dataset.user)) { eqS.users[+b.dataset.user - 1] = eqS.gains.slice(); eqS.preset = 'USER ' + b.dataset.user; eqPaint(); toast('Guardada en USER ' + b.dataset.user); }
    }, 1000);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => el('eqUsers').addEventListener(ev, () => clearTimeout(uT)));
  el('eqUsers').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (uHeld) { uHeld = false; return; }
    eqUse('USER ' + b.dataset.user);
  });
  el('eqUsers').addEventListener('contextmenu', e => e.preventDefault());
  el('eqClose').addEventListener('click', () => el('eqBox').classList.remove('show'));
  el('eqBox').addEventListener('click', e => { if (e.target.id === 'eqBox') el('eqBox').classList.remove('show'); });
})();
function eqUse(name) {
  if (!eqS || !app.eqUse(name)) return;
  const u = /^USER ([1-3])$/.exec(name);
  eqS.gains = (u ? eqS.users[u[1] - 1] : EQ_CURVES[name] || eqS.gains).slice(); eqS.preset = name;
  if (!eqS.on) { eqS.on = true; app.eqOn(true); }
  eqPaint(); toast('EQ · ' + name);
}
// the PC's presets (Eq.kt has the same): what a curve's faders show before the app says
const EQ_CURVES = { FLAT: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ROCK: [5, 4, 3, 1, -1, -1, 1, 3, 4, 5], POP: [-1, 1, 3, 4, 3, 0, -1, -1, 1, 2],
  JAZZ: [3, 2, 1, 2, -1, -1, 0, 1, 2, 3], CLASSIC: [4, 3, 2, 1, -1, -1, 0, 2, 3, 4], VOCAL: [-2, -1, 0, 2, 4, 4, 3, 1, 0, -1],
  BASS: [7, 6, 5, 3, 1, 0, 0, 0, 0, 0], LOUD: [6, 4, 1, 0, -1, -1, 0, 1, 4, 6] };
function eqPaint() {
  if (!eqS) return;
  el('eqBox').classList.toggle('off', !eqS.on);
  el('eqPower').setAttribute('aria-pressed', String(!!eqS.on));
  el('eqName').textContent = eqS.on ? eqS.preset : 'APAGADO';
  el('eqFaders').querySelectorAll('.eq-band').forEach(b => {
    const v = eqS.gains[+b.dataset.i] || 0, k = (12 - v) / 24;
    b.querySelector('b').textContent = eqDb(v);
    const tr = b.querySelector('.eq-track'); tr.setAttribute('aria-valuenow', v);
    b.querySelector('.eq-knob').style.top = 'calc(8px + (100% - 16px) * ' + k + ')';
    const f = b.querySelector('.eq-fill');
    f.style.top = 'calc(8px + (100% - 16px) * ' + Math.min(k, .5) + ')';
    f.style.height = 'calc((100% - 16px) * ' + Math.abs(k - .5) + ')';
  });
  if (!el('eqPresets').children.length) el('eqPresets').append(...(eqS.presets || Object.keys(EQ_CURVES)).map(p => { const x = document.createElement('button'); x.type = 'button'; x.dataset.p = p; x.textContent = p; return x; }));
  el('eqPresets').querySelectorAll('button').forEach(b => b.classList.toggle('on', eqS.on && b.dataset.p === eqS.preset));
  el('eqUsers').querySelectorAll('button').forEach(b => b.classList.toggle('on', eqS.on && eqS.preset === 'USER ' + b.dataset.user));
}
function eqOpen() {
  if (!eqRead()) { toast('El ecualizador necesita la versión nueva de la app'); return; }
  eqPaint();
  el('eqHelp').textContent = (view.mode === 'aux' ? 'AUX es el sonido de otra app: ahí el ecualizador no llega. ' : '') +
    'Tocá una curva o mové las bandas (dos toques: 0 dB). USER 1, 2 y 3 son tuyas: mantenelas apretadas para guardar ahí la curva que suena. Vale para la radio, USB, CD, SERVER, TEL y el auto.';
  el('eqBox').classList.add('show');
}

// ═══ MENÚ (0.1.29; DISP held): the equalizer, and Last.fm (the app keeps it and scrobbles: LastFm.kt). Last.fm wants
// the person's own API account: its key and secret here, then CONECTAR opens Last.fm to allow Deck 90 and coming back
// signs in by itself (LISTO if it didn't)
function lfmTag(s) {
  const t = el('nowLfm'); t.classList.toggle('on', !!s.lfm);
  const name = s.lfmName || 'LAST.FM'; if (t.textContent !== name) { t.textContent = name; t.title = name === 'SCROBBLE' ? 'Last.fm y ListenBrainz' : name === 'LISTENBRAINZ' ? 'ListenBrainz' : 'Last.fm'; }
  if (lfmSeen !== null && s.lfmAt && s.lfmAt !== lfmSeen) { t.classList.add('hit'); clearTimeout(lfmTag.t); lfmTag.t = setTimeout(() => t.classList.remove('hit'), 1600); }
  lfmSeen = s.lfmAt || 0;
}
function lfmPaint(st, err) {
  if (!st) return;
  const box = el('lfmBox');
  box.dataset.st = st.signedIn ? 'on' : st.waiting ? 'wait' : 'off';
  el('lfmState').textContent = st.signedIn ? 'CONECTADO · ' + String(st.user || '').toUpperCase() : st.waiting ? 'ESPERANDO TU OK' : 'APAGADO';
  el('lfmMsg').textContent = err ? '⚠ ' + err : st.signedIn ? (st.sent || 0) + ' temas mandados' + (st.queued ? ' · ' + st.queued + ' esperando internet' : '')
    : st.waiting ? 'Autorizá a Deck 90 en la página de Last.fm y volvé: se conecta solo.' : st.hasKey ? 'La API key y el secret ya están guardados: tocá CONECTAR.' : '';
  el('lfmGo').disabled = false;
}
window.faceLfm = (err, st) => { lfmPaint(typeof st === 'string' ? JSON.parse(st) : st, err); if (!err && st && st.signedIn) toast('LAST.FM · conectado como ' + st.user); };
// 0.1.61: LISTENBRAINZ in MENÚ: the user token pasted, CONECTAR; the same songs as Last.fm, beside it or alone
function lbzPaint(st, err) {
  if (!st) return;
  el('lbzBox').dataset.st = st.signedIn ? 'on' : 'off';
  el('lbzState').textContent = st.signedIn ? 'CONECTADO · ' + String(st.user || '').toUpperCase() : 'APAGADO';
  el('lbzMsg').textContent = err ? '⚠ ' + err : st.signedIn ? (st.sent || 0) + ' temas mandados' + (st.queued ? ' · ' + st.queued + ' esperando internet' : '') : '';
  el('lbzGo').disabled = false;
}
window.faceLbz = (err, st) => { st = typeof st === 'string' ? JSON.parse(st) : st; lbzPaint(st, err); if (!err && st && st.signedIn) { el('lbzToken').value = ''; toast('LISTENBRAINZ · conectado como ' + st.user); } };
// ═══ 0.1.56: FUENTE: the six sources as the app says they are (app.sources()); one touched plays (or asks for what it
// needs: the folder, the server, the permission); USB's and SERVER's corner key sets them up again
function srcOpen() {
  let list = []; try { list = JSON.parse(app.sources ? app.sources() : '[]') || []; } catch (_) {}
  const box = el('srcList'); box.replaceChildren();
  for (const x of list) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'src' + (x.on ? ' on' : '') + (x.ok ? '' : ' off'); b.dataset.src = x.id;
    b.innerHTML = '<b></b><small></small>'; b.querySelector('b').textContent = x.name; b.querySelector('small').textContent = x.sub || '';
    const more = x.id === 'usb' && x.ok ? ['usbpick', 'OTRA CARPETA'] : x.id === 'server' && x.ok ? ['login', 'SERVIDOR'] : null;
    if (more) { const i = document.createElement('i'); i.dataset.more = more[0]; i.textContent = more[1]; b.append(i); }
    box.append(b);
  }
  el('srcBox').classList.add('show');
}
(function srcBuild() {
  const close = () => el('srcBox').classList.remove('show');
  el('srcClose').addEventListener('click', close);
  el('srcBox').addEventListener('click', e => {
    if (e.target.id === 'srcBox') return close();
    const more = e.target.closest('[data-more]'), b = e.target.closest('[data-src]'); if (!b) return;
    close();
    if (more && more.dataset.more === 'login') return jfLoginOpen();
    if (more) app.key(more.dataset.more, false); else app.key('src:' + b.dataset.src, false);
    setTimeout(read, 80);
  });
})();
// 0.1.57: VOLUMEN PAREJO's state in MENÚ
function menuEven() { const s = view || {}; el('menuEvenState').textContent = s.even === false ? 'APAGADO · CADA RADIO CON SU VOLUMEN' : 'PRENDIDO · LAS RADIOS IGUALADAS'; }
function menuOpen() {
  menuEven();
  try { lfmPaint(JSON.parse(app.lfm ? app.lfm() : 'null'), ''); } catch (_) {}
  try { lbzPaint(JSON.parse(app.lbz ? app.lbz() : 'null'), ''); } catch (_) {}
  el('menuBox').classList.add('show');
}
(function menuBuild() {
  el('menuClose').addEventListener('click', () => el('menuBox').classList.remove('show'));
  el('menuBox').addEventListener('click', e => { if (e.target.id === 'menuBox') el('menuBox').classList.remove('show'); });
  el('menuEq').addEventListener('click', () => { el('menuBox').classList.remove('show'); eqOpen(); });
  el('menuEven').addEventListener('click', () => { app.key('even', false); setTimeout(() => { read(); menuEven(); }, 120); });
  el('lfmGo').addEventListener('click', () => {
    if (!app.lfmBegin) return;
    el('lfmGo').disabled = true; el('lfmMsg').textContent = 'Pidiéndole permiso a Last.fm…';
    app.lfmBegin(el('lfmKey').value.trim(), el('lfmSecret').value.trim());
    el('lfmSecret').value = '';
  });
  el('lfmDone').addEventListener('click', () => { el('lfmMsg').textContent = 'Preguntándole a Last.fm…'; app.lfmFinish(); });
  el('lfmOut').addEventListener('click', () => app.lfmOut());
  el('lfmCreate').addEventListener('click', () => app.lfmPage('create'));
  el('lfmMine').addEventListener('click', () => app.lfmPage('mine'));
  el('lbzGo').addEventListener('click', () => {
    if (!app.lbzConnect) return;
    el('lbzGo').disabled = true; el('lbzMsg').textContent = 'Preguntándole a ListenBrainz…';
    app.lbzConnect(el('lbzToken').value.trim());
  });
  el('lbzOut').addEventListener('click', () => app.lbzOut());
  el('lbzPage').addEventListener('click', () => app.lbzPage());
})();

// ═══ RADIO SEARCH (SCAN held, as on the PC: src/ui/tuner/finder.js): any station in the world, by name and/or
// country, from Radio Browser (the app asks it: search(), the answer in faceFound). A station touched plays (a tuned
// station, not a memory); the numbers below keep the one playing in the band's memories
const RF_COUNTRIES = ['AR', 'UY', 'CL', 'BR', 'PY', 'BO', 'PE', 'CO', 'VE', 'EC', 'MX', 'CU', 'US', 'CA', 'ES', 'PT', 'FR', 'IT',
  'DE', 'AT', 'CH', 'GB', 'IE', 'NL', 'BE', 'DK', 'SE', 'NO', 'FI', 'IS', 'PL', 'CZ', 'HU', 'GR', 'TR', 'RU', 'UA', 'IL', 'ZA',
  'EG', 'MA', 'IN', 'CN', 'JP', 'KR', 'TW', 'HK', 'SG', 'TH', 'ID', 'PH', 'AU', 'NZ', 'JM'];
const rfCountryName = (() => { let dn = null; try { dn = new Intl.DisplayNames(['es'], { type: 'region' }); } catch (_) {} return cc => (dn && dn.of(cc)) || cc; })();
let rfResults = [], rfBusy = false;
(function finderBuild() {
  const sel = el('rfCountry');
  const opts = RF_COUNTRIES.map(cc => [cc, rfCountryName(cc)]).sort((a, b) => a[1].localeCompare(b[1], 'es'));
  sel.append(new Option('Todos los países', ''), ...opts.map(([cc, n]) => new Option(n, cc)));
  el('rfKeep').append(...Array.from({ length: 12 }, (_, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.m = i + 1; b.textContent = i + 1; return b; }));
})();
function finderShown() { return el('rfFind').classList.contains('show'); }
function finderOpen(on, near) {
  el('rfFind').classList.toggle('show', on); el('rfFind').classList.remove('list');
  if (!on) return;
  el('rfTitle').textContent = 'BUSCAR RADIO EN EL MUNDO';
  if (near) return finderKeepSync();
  finderKeepSync();
  setTimeout(() => el('rfName').focus(), 50);
}
function finderKeepSync() {
  el('rfBand').textContent = view.keepBand || view.band || 'FM1';
  el('rfKeep').querySelectorAll('button').forEach(b => { b.disabled = !view.playing; });
}
function finderSearch() {
  const q = el('rfName').value.trim(), cc = el('rfCountry').value, msg = el('rfMsg');
  if (!q && !cc) { msg.textContent = 'Escribí un nombre o elegí un país'; return; }
  if (!app.search) { msg.textContent = '⚠ La búsqueda anda en la app'; return; }
  rfBusy = true; msg.textContent = 'Buscando…';
  el('rfName').blur();
  app.search(q, cc);
}
// LOC held: the place's radios, in the search
window.faceNear = (town, r) => {
  finderOpen(true, true);
  el('rfTitle').textContent = 'RADIOS DE ' + (town ? town.toUpperCase() : 'LA ZONA');
  el('rfName').value = ''; el('rfCountry').value = '';
  faceFound(r);
  if (r && !r.length) el('rfMsg').textContent = 'No encontré radios cerca: probá por país';
};
window.faceFound = r => {
  rfBusy = false;
  const msg = el('rfMsg');
  if (!r) { msg.textContent = '⚠ No pude buscar: ¿hay internet?'; return; }
  rfResults = r;
  msg.textContent = r.length ? r.length + (r.length === 1 ? ' radio' : ' radios') + (r.length >= 60 ? ' (las 60 más escuchadas)' : '') : 'No encontré radios con ese nombre';
  finderRender();
};
function finderRender() {
  el('rfList').replaceChildren(...rfResults.map((r, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'rf-item' + (view.tuned && view.station === r.name ? ' on' : ''); b.dataset.i = i;
    const name = document.createElement('b'); name.textContent = r.name;
    const where = document.createElement('small'); where.textContent = [r.place, r.cc ? rfCountryName(r.cc) : ''].filter(Boolean).join(', ');
    const q = document.createElement('i'), codec = String(r.codec || '').toUpperCase();
    q.textContent = (codec === 'FLAC' ? 'HI-FI · ' : '') + [codec, r.bitrate || ''].filter(Boolean).join(' ');
    if (codec === 'FLAC') q.className = 'hifi';
    b.append(name, where, q);
    return b;
  }));
}
el('rfGo').addEventListener('click', finderSearch);
el('rfNear').addEventListener('click', () => { el('rfMsg').textContent = 'Buscando las radios de la zona…'; app.key('loc', true); });
el('rfClose').addEventListener('click', () => finderOpen(false));
el('rfFind').addEventListener('click', e => { if (e.target.id === 'rfFind') finderOpen(false); });
el('rfCountry').addEventListener('change', finderSearch);
el('rfName').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); finderSearch(); } });
// USB's folders (the pad's CARPETAS): the search's window as a list; one touched plays from its first song
function discsOpen() {
  let list = [];
  try { list = JSON.parse(app.discs ? app.discs() : '[]'); } catch (_) {}
  el('rfFind').classList.add('show', 'list');
  el('rfTitle').textContent = 'CARPETAS · ' + ((view.usb && view.usb.root) || 'USB').toUpperCase();
  el('rfMsg').textContent = list.length ? list.length + (list.length === 1 ? ' carpeta' : ' carpetas') + ' con música' : 'No hay música: MODE apretado para elegir el pendrive';
  const now = view.usb ? view.usb.disc : 0;
  el('rfList').replaceChildren(...list.map(d => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'rf-item' + (d.d === now ? ' on' : ''); b.dataset.disc = d.d;
    const name = document.createElement('b'); name.textContent = d.name;
    const n = document.createElement('small'); n.textContent = [d.by, d.songs + (d.songs === 1 ? ' tema' : ' temas'), d.kind].filter(Boolean).join(' · ');   // 0.1.48: the band and the kind of files
    const i = document.createElement('i'); i.textContent = d.d;
    b.append(name, n, i); return b;
  }));
  const on = el('rfList').querySelector('.on'); if (on) on.scrollIntoView({ block: 'center' });
}
el('rfList').addEventListener('click', e => {
  const d = e.target.closest('[data-disc]');
  if (d) { app.key('disc' + d.dataset.disc, false); finderOpen(false); setTimeout(read, 300); return; }
  const b = e.target.closest('.rf-item'); if (!b) return;
  const r = rfResults[Number(b.dataset.i)]; if (!r) return;
  app.tune(JSON.stringify(r));
  setTimeout(() => { read(); finderRender(); }, 300);
});
el('rfKeep').addEventListener('click', e => {
  const b = e.target.closest('button[data-m]'); if (!b || b.disabled) return;
  app.key('keep' + b.dataset.m, true);
  setTimeout(read, 150);
});

// ═══ SERVER: the music lists (MÚSICA, or EJECT) and the sign-in. The app answers a list through faceJfList(req, …);
// an older answer that arrives late is dropped. ◀ goes back through what was opened
const jf = { stack: [], req: 0, view: null, timer: 0 };
function jfShow(on) { el('jfBox').classList.toggle('show', on); if (!on) el('jfFind').blur(); }
function jfServer() { try { return JSON.parse(app.jfServer ? app.jfServer() : '{}'); } catch (_) { return {}; } }
function jfHome() {
  jf.stack = []; el('jfFind').value = '';
  // 0.1.17: the counts asked now, of the source shown (the last state could still be the other source's, just changed)
  const who = jfServer(), tel = who.source === 'tel', j = Object.assign({}, view.jf, who.albums != null ? { albums: who.albums, artists: who.artists, reading: who.reading } : {});
  jfSrcPaint(who);
  jfView({ kind: 'home', title: tel ? 'MÚSICA · TELÉFONO' : 'MÚSICA' + (who.name ? ' · ' + who.name.toUpperCase() : '') });
  if (!who.ready && who.source) {                                   // 0.1.10: the source isn't ready: what it needs
    return jfRender([tel ? { t: 'nav', k: 'allow', name: 'PERMITIR', sub: 'Android te pregunta si Deck 90 puede leer la música del teléfono' }
      : { t: 'nav', k: 'login', name: 'ENTRAR AL SERVIDOR', sub: 'La dirección de tu Jellyfin, el usuario y la contraseña' }], '');
  }
  jfRender([
    { t: 'go', k: 'shuffle', name: 'AL AZAR', sub: tel ? '100 temas de todo el teléfono' : '100 temas de toda la biblioteca' },
    { t: 'nav', k: 'recent', name: 'RECIENTES', sub: tel ? 'Los discos que copiaste último' : 'Los discos que entraron último' },
    { t: 'nav', k: 'albums', name: 'DISCOS', sub: j.albums ? j.albums + ' discos' : '' },
    { t: 'nav', k: 'artists', name: 'ARTISTAS', sub: j.artists ? j.artists + ' artistas' : '' },
    { t: 'nav', k: 'queue', name: 'LO QUE SUENA', sub: j.total ? j.total + ' temas' : '' },
    tel ? null : { t: 'nav', k: 'lists', name: 'LISTAS', sub: 'Las de Jellyfin y del DM-90 de la PC: siguen donde las dejaste' },   // 0.1.20
    tel ? null : { t: 'nav', k: 'login', name: 'SERVIDOR', sub: who.server || '' },
  ].filter(Boolean), j.reading ? 'Leyendo la biblioteca…' : '');
}
// 0.1.10: SOURCE, as tabs over the lists
function jfSrcPaint(who) { for (const b of el('jfSrc').children) b.classList.toggle('on', b.dataset.src === ((who || jfServer()).source || 'srv')); }
el('jfSrc').addEventListener('click', e => {
  const b = e.target.closest('button[data-src]'); if (!b) return;
  if (app.jfSource) app.jfSource(b.dataset.src); else { window.jfDemoSrc = b.dataset.src; if (b.dataset.src !== 'usb') jfHome(); }
});
function jfView(v, push) {
  if (push && jf.view) jf.stack.push(jf.view);
  jf.view = v; el('jfTitle').textContent = v.title; el('jfBack').style.visibility = jf.stack.length ? 'visible' : 'hidden';
  if (v.kind === 'home') return;
  el('jfMsg').textContent = v.kind === 'search' ? 'Buscando…' : 'Cargando…'; el('jfList').replaceChildren();
  const r = ++jf.req;
  if (app.jfList) app.jfList(r, v.kind, v.id || '', v.text || '');
}
window.faceJfList = (req, o) => {
  if (req !== jf.req || !jf.view) return;
  const items = o.items || [];
  if (o.title && jf.view.kind !== 'search') { jf.view.title = o.title.toUpperCase(); el('jfTitle').textContent = jf.view.title; }
  const what = { albums: 'discos', artists: 'artistas', artist: 'discos', album: 'temas', recent: 'discos', queue: 'temas', search: 'resultados', lists: 'listas', plist: 'temas' }[o.kind] || '';
  // 0.1.15: the app says what went wrong in words ("no contesta …: ¿está prendido el servidor?"), only this list's
  if (o.error === 'signed out') return jfRender([{ t: 'nav', k: 'login', name: 'ENTRAR AL SERVIDOR', sub: 'El servidor ya no te reconoce: la contraseña de nuevo' }], '');
  if (o.error && !items.length) return jfRender([{ t: 'nav', k: 'again', name: 'PROBAR DE NUEVO', sub: '' }], '⚠ ' + o.error.charAt(0).toUpperCase() + o.error.slice(1));
  jfRender(items, items.length ? items.length + ' ' + what + (o.error ? ' · ⚠ ' + o.error : '') : o.kind === 'search' ? 'No encontré nada'
    : o.kind === 'lists' ? 'No hay listas: se hacen en el DM-90 de la PC (LISTS) o en Jellyfin' : 'No hay nada acá');
  // 0.1.20: a list: the song it was left on, marked (touching it goes on from its second)
  const here = o.place != null && el('jfList').children[o.place];
  if (here) { here.classList.add('on'); here.scrollIntoView({ block: 'center' }); el('jfMsg').textContent += ' · quedó en el ' + (o.place + 1); }
};
function jfRender(items, msg) {
  el('jfMsg').textContent = msg || '';
  const now = view.jf && view.jf.title;
  el('jfList').replaceChildren(...items.map(it => {
    const b = document.createElement('button'); b.type = 'button';
    b.className = 'rf-item' + (it.t === 'nav' || it.t === 'go' || it.t === 'artist' || it.t === 'album' || it.t === 'plist' ? ' nav' : '') + ((it.t === 'song' || it.t === 'found') && it.name === now ? ' on' : '');
    Object.assign(b.dataset, { t: it.t, id: it.id || '', k: it.k || '', i: it.i != null ? it.i : '', name: it.name || '' });
    const name = document.createElement('b'); name.textContent = (it.t === 'song' && it.n ? String(it.n).padStart(2, '0') + '  ' : '') + it.name;
    const sub = document.createElement('small'); sub.textContent = it.sub || '';
    const side = document.createElement('i');
    side.textContent = it.t === 'song' || it.t === 'found' ? (it.q ? it.q + ' · ' : '') + (it.len ? Math.floor(it.len / 60) + ':' + String(it.len % 60).padStart(2, '0') : '') : it.t === 'go' ? '▶' : '›';
    if (/FLAC|ALAC|WAV/.test(it.q || '')) side.classList.add('hifi');
    b.append(name, sub, side); return b;
  }));
  const on = el('jfList').querySelector('.on'); if (on) on.scrollIntoView({ block: 'center' });
}
el('jfList').addEventListener('click', e => {
  const b = e.target.closest('.rf-item'); if (!b) return;
  const d = b.dataset, v = jf.view || {};
  if (d.t === 'go') { app.jfPlay && app.jfPlay(d.k, '', 0); jfShow(false); return; }
  if (d.t === 'nav') {
    if (d.k === 'login') { jfShow(false); return faceJf('login'); }
    if (d.k === 'allow') { if (app.jfSource) app.jfSource('tel'); return; }
    if (d.k === 'again') return jfView(v);                          // 0.1.15: the same list asked again
    return jfView({ kind: d.k, title: d.name }, true);
  }
  if (d.t === 'artist') return jfView({ kind: 'artist', id: d.id, title: d.name.toUpperCase() }, true);
  if (d.t === 'album') return jfView({ kind: 'album', id: d.id, title: d.name.toUpperCase() }, true);
  if (d.t === 'plist') return jfView({ kind: 'plist', id: d.id, title: d.name.toUpperCase() }, true);
  if (d.t === 'song' && app.jfPlay) app.jfPlay(v.kind === 'queue' ? 'queue' : v.kind === 'plist' ? 'plist' : 'album', v.id || '', Number(d.i) || 0);
  if (d.t === 'found' && app.jfPlay) app.jfPlay('found', d.id, 0);
  setTimeout(read, 400); jfShow(false);
});
el('jfBack').addEventListener('click', () => { const v = jf.stack.pop(); if (!v) return; if (v.kind === 'home') return jfHome(); jfView(v); });
el('jfClose').addEventListener('click', () => jfShow(false));
// any words, as they're typed: artists and albums from what's kept, songs from the server
el('jfFind').addEventListener('input', () => {
  clearTimeout(jf.timer);
  const text = el('jfFind').value.trim();
  jf.timer = setTimeout(() => {
    if (text.length < 2) { if (jf.view && jf.view.kind === 'search') jfHome(); return; }
    jfView({ kind: 'search', text, title: 'BUSCAR' }, !(jf.view && jf.view.kind === 'search'));
  }, 450);
});
el('jfFind').addEventListener('keydown', e => { if (e.key === 'Enter') el('jfFind').blur(); });

function jfLoginOpen() {
  const who = jfServer();
  el('jfAddr').value = who.server ? who.server.replace(/^http:\/\//, '') : el('jfAddr').value;
  el('jfPw').value = '';
  if (!el('jfUser').value && who.name) el('jfUser').value = who.name;   // 0.1.10: entering again, only the password
  el('jfLoginMsg').textContent = who.signedIn ? 'Conectado como ' + who.name + '. Para cambiar, entrá de nuevo.' : '';
  el('jfOut').style.display = who.signedIn ? '' : 'none';
  el('jfLogin').classList.add('show');
  setTimeout(() => (el('jfAddr').value ? el(el('jfUser').value ? 'jfPw' : 'jfUser') : el('jfAddr')).focus(), 60);
}
el('jfGo').addEventListener('click', () => {
  const addr = el('jfAddr').value.trim(), user = el('jfUser').value.trim(), pw = el('jfPw').value;
  if (!addr || !user) { el('jfLoginMsg').textContent = 'Falta la dirección del servidor o el usuario'; return; }
  if (!app.jfSignIn) { el('jfLoginMsg').textContent = '⚠ Entrar anda en la app'; return; }
  el('jfLoginMsg').textContent = 'Entrando…'; el('jfGo').disabled = true;
  app.jfSignIn(addr, user, pw); el('jfPw').value = '';
});
el('jfPw').addEventListener('keydown', e => { if (e.key === 'Enter') el('jfGo').click(); });
el('jfLoginClose').addEventListener('click', () => el('jfLogin').classList.remove('show'));
// 0.1.10: no server: the phone's own music (SOURCE TEL)
el('jfUseTel').addEventListener('click', () => { el('jfLogin').classList.remove('show'); if (app.jfSource) app.jfSource('tel'); else { window.jfDemoSrc = 'tel'; faceJf('browse'); } });
el('jfOut').addEventListener('click', () => { app.jfSignOut && app.jfSignOut(); el('jfLogin').classList.remove('show'); toast('SERVER · saliste del servidor'); });

// what the app asks of the face: the sign-in, the lists, the sign-in's answer
window.faceJf = (what, data) => {
  if (what === 'login') return jfLoginOpen();
  if (what === 'browse') { const w = jfServer(); if (!w.signedIn && w.source !== 'tel' && app.jfServer) return jfLoginOpen(); jfShow(true); return jfHome(); }
  if (what === 'source') { if (el('jfBox').classList.contains('show') || jfServer().ready) { jfShow(true); jfHome(); } return; }   // 0.1.10: SOURCE changed
  if (what === 'close') { jfShow(false); return; }
  if (what === 'signed') {
    el('jfGo').disabled = false;
    if (data && data.error) { el('jfLoginMsg').textContent = data.error; return; }
    el('jfLogin').classList.remove('show');
    toast('SERVER · hola ' + (data && data.name || '') + ' · leyendo tu biblioteca…');
    view.jf = Object.assign({}, view.jf, { reading: true });
    jfShow(true); jfHome();
  }
  // 0.1.15: the library read after signing in: the lists' counts, or why it couldn't
  if (what === 'read') {
    if (data && data.albums) toast('SERVER · ' + data.albums + ' discos');
    else if (data && data.error) toast('SERVER · ' + data.error);
    if (view.jf) Object.assign(view.jf, { reading: false, albums: data && data.albums || view.jf.albums });
    if (jf.view && jf.view.kind === 'home' && el('jfBox').classList.contains('show')) jfHome();
  }
};

// ═══ THE DM-90 FRONT (0.1.49; HDB held from the others, SETUP from it): the PC's music unit (dm90.js, the PC's own
// component) as the stereo. Its display tells what plays: the station or the song big, under it where it comes from,
// the quality; the big digits the time (the clock on the radio, which has none); the list the band's memories, or the
// disc's, the folder's or the queue's songs: a row touched plays it (on the radio, held 1 s: the station playing kept
// there). Its keys change with the source (SOURCE: RADIO → USB → CD → SERVER → AUX). Above it a strip with the
// spectrum or the VU (a touch changes them). DIMMER and COLOR as on the PC.
function dmMount(on) {
  const box = el('dmFace');
  if (!on) {
    if (dm) { box.replaceChildren(); dm = null; }
    box.hidden = true;
    const m = el('meters'), pad = el('pad'); if (m.parentElement !== pad) pad.insertBefore(m, pad.querySelector('.pad-row'));
    return;
  }
  box.hidden = false;
  if (!dm) {
    dm = new Deck90Music(box, { theme: look.dmTheme === 'black' ? 'black' : 'silver', rows: dmRowsFor(), keyRoom: dmKeyRoom(), rowScale: dmScale() }); dmL.tm = '';
    if (dmTall() && !dmL.wx) { dmL.wx = 1; setTimeout(() => app.key('weather', false), 1500); }   // the state row's temperature (asks once)
    dm.svg.removeAttribute('width');
    for (const t of dm.svg.querySelectorAll('text')) {
      if (t.textContent === 'DM-90 DIGITAL MUSIC SERVER') t.textContent = 'DM-90 DIGITAL MEDIA RECEIVER';
      if (t.textContent === 'JELLYFIN · PC · USB') t.textContent = 'RADIO · USB · CD · SERVER · AUX';
    }
    if (dm._sources) for (const w of Object.values(dm._sources)) w.style.display = 'none';   // the source is in the list's header
    dmBigKeys();
    dm.onKey(dmKey);
    dmTouch();
    dmL.mode = ''; dmL.last = ''; dmL.cover = '';
  }
  dm.setDimmer(look.dmDim | 0);
  dmColor();
  el('dmStrip').append(el('meters'));
}
// 0.1.51: keys for a finger: the PC's are 29 tall (a mouse's); here 42, the gaps between the rows taken, the letters
// and the symbols bigger. The component's own shapes, moved (its pressing and its lights work as before)
function dmLabelSize(t, r) {
  const wd = r ? +r.getAttribute('width') || 72 : 72, y = r ? +r.getAttribute('y') : 0, h = r ? +r.getAttribute('height') : 29;
  const n = [...t.textContent].length, tall = h > 30, natural = (wd - 10 - (n - 1) * .7) / (n * .7);
  // 0.1.54: on the tall keys a long word is drawn narrower (down to 70 %), as on a real faceplate, so it can be bigger
  const size = Math.max(7, Math.min(tall ? Math.min(19, 13 * h / 42) : 11.5, tall ? natural / .7 : natural));
  t.setAttribute('font-size', size.toFixed(2)); if (r) t.setAttribute('y', (y + h / 2 + size * .36).toFixed(2));
  const width = n * size * .7 + (n - 1) * .7;
  if (tall && width > wd - 10) { t.setAttribute('textLength', (wd - 10).toFixed(1)); t.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
  else { t.removeAttribute('textLength'); t.removeAttribute('lengthAdjust'); }
}
// 0.1.52: the keys fill their area, which a tablet standing up makes about twice as tall (keyRoom); the knob grows too
function dmBigKeys() {
  const area = dm.keysArea ? dm.keysArea() : { top: 436, bottom: 528 }, top = area.top + 1, bottom = area.bottom, gap = 6;
  const hk = (bottom - top - gap) / 2, hp = (bottom - top - 2 * gap) * .38, hs = (bottom - top - 2 * gap - hp) / 2;
  const ROWS_AT = { a: [top, hk], b: [top + hk + gap, hk], p: [top, hp], s: [top + hp + gap, hs], t: [top + hp + hs + 2 * gap, hs] };
  for (const g of dm.svg.querySelectorAll('g[data-key]')) {
    const rects = g.querySelectorAll('rect'), face = rects[1]; if (!face) continue;
    const y0 = +(face.dataset.y0 || face.getAttribute('y')), to = ROWS_AT[DM_ROW_OF[y0]]; if (!to) continue;
    face.dataset.y0 = y0;
    const [y, h] = to, x = +face.getAttribute('x'), w = +face.getAttribute('width');
    rects[0].setAttribute('y', y + 1.8); rects[0].setAttribute('height', h);
    face.setAttribute('y', y); face.setAttribute('height', h);
    const shine = g.querySelector('path:not([pointer-events])'); if (shine) shine.setAttribute('d', `M${x + 3} ${y + 1.3}H${x + w - 3}`);
    const led = rects[2]; if (led) led.setAttribute('y', y + h - 4.4);
    const icon = g.querySelector('path[pointer-events]'); if (icon) icon.setAttribute('transform', `translate(${x + w / 2} ${y + h / 2}) scale(${(1.4 * Math.min(2, h / 42)).toFixed(2)})`);
    const t = g.querySelector('text'); if (t) dmLabelSize(t, face);
  }
  const led = dm._powerLed; if (led) led.setAttribute('cy', (top + hp / 2).toFixed(1));
  const k = Math.min(1.6, (bottom - top) / 92);                     // the knob: as big as the area lets it (it stays left of x 1036)
  if (dm._knob && k > 1.05) dm._knob.setAttribute('transform', `translate(1100 ${((top + bottom) / 2).toFixed(1)}) scale(${k.toFixed(2)}) translate(-1100 -484)`);
}
// 0.1.51: a tablet standing up: the unit alone, as tall as the screen, its list as long as fits (10 to 40 rows);
// lying down, or on a phone, ten. Turned, it's built again for the new size
function dmTall() { return innerWidth >= 600 && innerHeight > innerWidth * 1.1; }
function dmScale() { return dmTall() ? 2 : 1; }                        // 0.1.54: standing up, the list's letters twice as big
function dmKeyRoom() { return dmTall() ? 160 : 0; }                  // 0.1.52: standing up, keys much taller (0.1.53: 160)
function dmRowsFor() {
  const w = innerWidth, h = innerHeight;
  if (!dmTall()) return 10;
  // the unit about four fifths of the height, the meters the rest (0.1.53: the unit first)
  const faceW = w - 16, room = h * .8 - 20;
  return Math.max(5, Math.min(18, Math.floor((room * 1200 / faceW - 560 - dmKeyRoom() + 234) / (23.4 * dmScale()))));
}
addEventListener('resize', () => {
  clearTimeout(dmRowsFor.t);
  dmRowsFor.t = setTimeout(() => { if (dm && dmFront && (dm.rows() !== dmRowsFor() || dm.keysArea().bottom !== 528 + dmKeyRoom() || (dm.rowHeight && dm.rowHeight() !== 23.4 * dmScale()))) { el('dmFace').replaceChildren(); dm = null; dmMount(true); read.last = ''; read(); } }, 250);
});
function dmColor() {
  const c = DM_COLORS[(look.dmColor | 0) % DM_COLORS.length];
  el('dmFace').style.setProperty('--vfd', c[1]); el('dmFace').style.setProperty('--vfd-dim', c[2]);
}
// the words on the keys for this source, and the ones it doesn't use hidden
function dmLabels(m) {
  const words = Object.assign({}, DM_KEYS[m] || DM_KEYS.radio, DM_FIXED);
  for (const [k, w] of Object.entries(words)) {
    const g = dm.svg.querySelector('g[data-key="' + k + '"]'); if (!g) continue;
    g.style.display = w ? '' : 'none';
    const t = g.querySelector('text'); if (!t || !w || t.textContent === w) continue;
    const r = g.querySelector('rect'); t.textContent = w; dmLabelSize(t, r);
  }
}
// DISP: what the time digits show; the radio's time counts from the station tuned (its name, band and memory)
function dmDisp(radio) { const l = DM_DISP[radio ? 'radio' : 'song'], v = look[radio ? 'dmDispR' : 'dmDisp']; return l.includes(v) ? v : l[0]; }
function dmTuned(s) {
  const k = [s.station, s.band, s.slot, s.tuned].join('|');
  if (dmL.tunedKey !== k || !s.playing) { dmL.tunedKey = k; dmL.tunedAt = Date.now(); }
  return Math.floor((Date.now() - dmL.tunedAt) / 1000);
}
function dmTime() { const t = new Date(); return t.getHours() * 60 + t.getMinutes(); }   // the clock in the minutes:seconds digits
function dmPaint(s, track, off, greet, trouble) {
  const m = s.mode === 'tel' ? 'server' : s.mode || 'radio', u = s.mode === 'usb' && s.usb || s.mode === 'cd' && s.cd || s.mode === 'server' && s.jf || s.mode === 'aux' && s.aux || {};
  if (dmL.mode !== m) { dmL.mode = m; dmLabels(m); dmL.top = 0; dmL.scrolled = 0; }
  dm.setPower(!off);
  const names = s.memories || [], radio = m === 'radio';
  let now;
  if (greet) now = { title: greet, artist: '', quality: '', index: 0, total: 0, elapsed: 0, duration: 0, playing: false, paused: false };
  else if (radio) {
    const tunedFor = dmTuned(s);                                    // counted always, so DISP shows it at once
    const where = s.tuned ? ['WORLD', s.cc, s.town].filter(Boolean).join(' · ') : [s.band + (s.freq ? ' ' + s.freq : ''), s.town].filter(Boolean).join(' · ');
    now = { title: trouble || s.song || s.station || 'DECK 90', artist: [s.song || trouble ? s.station : '', where].filter(Boolean).join(' · '),
      quality: [s.quality, s.scan ? 'SCAN' : '', s.memo ? 'A.MEM: TOUCH A MEMORY' : '', s.sleep > 0 ? 'SLEEP ' + s.sleep : ''].filter(Boolean).join(' · '),
      index: s.tuned ? 0 : s.slot || 0, total: 12, elapsed: dmDisp(true) === 'time' ? tunedFor : dmTime(), duration: 0, playing: !!s.playing, paused: !s.playing };
  } else {
    const t = track || {}, n = m === 'cd' ? u.at || u.n : u.n;
    // the song's own lines (the flags go to the quality's line); a state (NO DISC, READING, RIP…) as the other fronts say it
    const artist = t.number ? [u.artist || u.by, u.album || u.discName, m === 'cd' && u.year].filter(Boolean).join(' · ') : t.album ? t.artist + ' · ' + t.album : t.artist || '';
    const q = m === 'cd' && /^PCM 16\/44/.test(s.quality || '') ? 'CD 16/44 · 1411 KBPS' : s.quality;
    // the time counts between the app's states (it tells the position only when something changes)
    const pos = u.pos || 0, idKey = m + ':' + n + ':' + (t.title || '');
    if (dmL.posId !== idKey || dmL.pos !== pos || !s.playing) { dmL.posId = idKey; dmL.pos = pos; dmL.posAt = Date.now(); }
    const elapsed = s.playing ? Math.min(u.len || 1e9, pos + (Date.now() - dmL.posAt) / 1000) : pos;
    const shown = dmDisp(false);
    now = { title: t.title || '', artist, quality: [q, u.rand ? (u.all ? 'RAND ALL' : 'RAND') : '', u.rep === 1 ? 'REPEAT' : u.rep === 2 ? 'REPEAT 1' : '', s.sleep > 0 ? 'SLEEP ' + s.sleep : ''].filter(Boolean).join(' · '),
      index: t.number ? n || t.number : 0, total: u.total || names.length, elapsed: shown === 'clock' ? dmTime() : elapsed, duration: shown === 'clock' ? 0 : u.len || 0,
      playing: !!s.playing, paused: !s.playing && !!t.number };
  }
  now.online = radio ? !!s.playing && !s.error : m === 'server' && !u.tel;
  const tm = dmDisp(radio) === 'rest' ? 'remain' : 'elapsed';
  if (dmL.tm !== tm) { dmL.tm = tm; dm.setTimeMode(tm); }
  dm.setNow(now);
  if (dm.setTrackWord) dm.setTrackWord(radio ? 'PRESET' : 'TRACK');
  dm.setModes({ repeat: radio ? 'off' : u.rep === 2 ? 'one' : u.rep ? 'all' : 'off', shuffle: !radio && !!u.rand });
  // the list: the band's twelve memories, or the songs; the one playing in view, unless the person scrolled lately
  const at = radio ? (s.tuned ? 0 : s.slot || 0) : now.index;
  // 0.1.52: standing up, the list's last two rows tell the sound's path and the state (Last.fm, SLEEP, the time, the weather)
  // 0.1.54: with the big letters a row holds about 39 letters (dm.cols()): the path and the state take two rows each if they need them
  const cols = dm.cols ? dm.cols() : 80, big = cols < 60, info = dmTall(), count = radio ? 12 : names.length;
  const t0 = new Date(), clock = two(t0.getHours()) + ':' + two(t0.getMinutes());
  const state = [s.lfm ? (s.lfmName || 'LAST.FM') + ' ON' : '', s.sleep > 0 ? 'SLEEP ' + s.sleep + ' MIN' : '', s.loud ? 'EQ ON' : '', clock, wxTemp(s) ? wxTemp(s) + (s.wx.place ? ' ' + s.wx.place : '') : ''].filter(Boolean).join(' · ');
  const path = big ? String(s.path || '').replace(/\bc2\./ig, '').replace(/\.decoder\b/ig, '') : s.path;   // "c2.android.flac.decoder": android.flac
  const infoRows = info ? [...dmWrap(path ? 'PATH: ' + path : '', cols - 2), ...dmWrap(state, cols - 2)] : [];
  const rows = dm.rows() - (infoRows.length ? infoRows.length + 1 : 0);
  dmL.rows = rows;
  if (at && Date.now() - dmL.scrolled > 6000 && (at - 1 < dmL.top || at - 1 >= dmL.top + rows)) dmL.top = Math.max(0, Math.min(count - rows, at - 1 - 2));
  dmL.top = Math.max(0, Math.min(Math.max(0, count - rows), dmL.top));
  const head = radio ? (s.tuned ? 'WORLD' : s.band) + ' · MEMORIES' + (s.memo ? ' · A.MEM' : '')
    : m === 'cd' ? 'CD' + (u.album ? ' · ' + u.album + (u.year ? ' (' + u.year + ')' : '') : '') + ' · ' + (u.total || 0)
    : m === 'usb' ? 'USB' + (u.discName ? ' · ' + u.discName : '') + (u.discs ? ' · ' + u.disc + '/' + u.discs : '')
    : m === 'server' ? (u.tel ? 'PHONE' : 'SERVER') + ' · QUEUE' : 'AUX' + (u.app ? ' · ' + u.app : '');
  // 0.1.50: a file's name that starts with its band ("GORILLAZ - THE MOUNTAIN…") loses it when most of the list does:
  // the band is on the line above; and a row never runs past the display (80 letters, less what's at its right)
  const lead = radio ? '' : dmLead(names, u.artist || u.by || '');
  const r = s.rip || {}, next = !radio && at && at < count ? names[at] : '', place = at ? (radio ? 'M' : '') + at + '/' + count : count ? count + '' : '';
  const right = m === 'cd' && r.busy ? 'RIP ' + r.pct + '%' : next ? 'NEXT: ' + dmFit(lead && next.startsWith(lead) ? next.slice(lead.length) : next, 30) : m === 'cd' && s.rip && s.rip.ripped === 'yes' ? 'RIPPED · ' + place : place;
  // a row's end holds 15 letters: "3:10 FLAC 16/44" (the rate's decimals go; with the big letters the rate goes: "3:10 FLAC")
  const ends = (s.ends || []).map(e => dmFit(String(e || '').replace(big ? /\s*\d+\/\d+(\.\d+)?\s*$/ : /(\d+\/\d+)\.\d+/g, big ? '' : '$1'), 15));
  const headFull = head + (!radio && place0(at, count) ? ' · ' + place0(at, count) : '');
  const list = { header: next ? headFull : head, right, cursor: -1, top: dmL.top, count,
    rows: Array.from({ length: Math.min(rows, Math.max(0, count - dmL.top)) }, (_, i) => {
      const k = dmL.top + i, name = (lead && names[k] && names[k].startsWith(lead) ? names[k].slice(lead.length) : names[k]) || '';
      const end = k + 1 === at && radio ? [s.quality, s.cc].filter(Boolean).join(' ') : ends[k] || '';
      return { text: dmFit(String(k + 1).padStart(2, '0') + ' ' + (name || (radio ? '—' : '')), cols - 2 - (end ? [...end].length + 1 : 0)), end, playing: k + 1 === at, dim: !name };
    }) };
  if (infoRows.length) {                                              // a blank row, then the path and the state
    while (list.rows.length < rows) list.rows.push({ text: '', end: '', playing: false, dim: true });
    list.rows.push({ text: '', end: '', dim: true }, ...infoRows.map(text => ({ text, end: '', dim: true })));
  }
  const lk = JSON.stringify(list);
  if (lk !== dmL.last) { dmL.last = lk; dm.setList(list); }
  // the cover in dots, when the app has one (SERVER, TEL, the CD)
  if ((s.coverKey || '') !== dmL.cover) { dmL.cover = s.coverKey || ''; dm.setCover(dmL.cover && app.cover ? app.cover() : ''); }
}
// a line in rows of n letters, cut after its " · " and " → " (two rows at most)
function dmWrap(t, n) {
  if (!t) return [];
  const parts = String(t).split(/(?<= · | → )/), out = [''];
  for (const p of parts) { if (out[out.length - 1] && [...(out[out.length - 1] + p)].length > n) out.push(''); out[out.length - 1] += p; }
  const rows = out.map(r => r.trim()).filter(Boolean);
  return rows.length > 2 ? [rows[0], dmFit(rows.slice(1).join(' '), n)] : rows.map(r => dmFit(r, n));
}
function place0(at, count) { return at && count ? at + '/' + count : ''; }
function dmFit(t, max) { const a = [...String(t)]; return a.length > max ? a.slice(0, Math.max(1, max - 1)).join('') + '…' : a.join(''); }
// the "BAND - " most of the names begin with (the artist's, or any one shared by most of them)
function dmLead(names, artist) {
  const full = names.filter(Boolean); if (full.length < 2) return '';
  const tries = [artist && artist + ' - ', (/^(.{2,40}?) - /.exec(full[0]) || [])[0]].filter(Boolean);
  for (const t of tries) if (full.filter(n => n.toLowerCase().startsWith(t.toLowerCase())).length >= full.length * .7) {
    const hit = full.find(n => n.toLowerCase().startsWith(t.toLowerCase())); return hit.slice(0, t.length);
  }
  return '';
}
function dmJf(kind, title) {
  const w = jfServer();
  if (!w.signedIn && w.source !== 'tel' && app.jfServer) return jfLoginOpen();
  jfShow(true); jfHome();
  if (kind === 'search') { setTimeout(() => el('jfFind').focus(), 60); return; }
  if (kind) jfView({ kind, title }, true);
}
function dmKey(k, info = {}) {
  const hold = !!info.hold, s = view, m = s.mode === 'tel' ? 'server' : s.mode || 'radio', radio = m === 'radio';
  const send = (key, h) => { app.key(key, !!h); setTimeout(read, 80); };
  if (k === 'row') {
    if (info.index >= (dmL.rows || 10)) return;                       // the state's rows
    const n = dmL.top + info.index + 1;
    if (radio && s.memo) send('keep' + n, true); else send('mem' + n);
    return;
  }
  if (k === 'wheel' || k === 'seek') {
    const count = (s.memories || []).length || 12, max = Math.max(0, count - (dmL.rows || dm.rows()));
    dmL.top = Math.max(0, Math.min(max, k === 'wheel' ? dmL.top + info.delta : Math.round(info.fraction * max)));
    dmL.scrolled = Date.now(); dmL.last = ''; if (app.tick && k === 'wheel') app.tick(); read.last = ''; read();
    return;
  }
  switch (k) {
    case 'power': return send('pwr', hold);
    case 'source': if (hold) return srcOpen(); return send(m === 'server' ? 'aux' : 'mode');   // SERVER → AUX → RADIO
    case 'setup': return hold ? menuOpen() : frontNext();
    case 'play': if (!s.playing) send('sel'); return;
    case 'pause': case 'stop': if (s.playing) send('sel'); return;
    case 'prev': case 'next': return send(k);
    case 'all': return eqOpen();
    case 'dimmer': if (hold) return dmKey('colornext');
      look.dmDim = ((look.dmDim | 0) + 1) % 3; dm.setDimmer(look.dmDim); lookApply(); toast('DIMMER · ' + ['NORMAL', 'ALTO', 'BAJO'][look.dmDim] + ' · apretado: COLOR', 1400); return;
    case 'color': {
      if (hold) return menuOpen();
      const r = radio ? 'dmDispR' : 'dmDisp', l = DM_DISP[radio ? 'radio' : 'song'];
      look[r] = l[(l.indexOf(dmDisp(radio)) + 1) % l.length]; lookApply(); read.last = ''; read();
      toast('DISP · ' + DM_DISP_NAME[look[r]] + ' · apretado: el menú', 1500); return;
    }
    case 'colornext': look.dmColor = ((look.dmColor | 0) + 1) % DM_COLORS.length; dmColor(); lookApply(); toast('COLOR · ' + DM_COLORS[look.dmColor][0], 1200); return;
    case 'repeat': return send('loc', hold);
    case 'shuffle': if (radio && hold) return finderOpen(true); return send('scan', hold);
  }
  if (radio) {
    const band = { artists: 'FM1', albums: 'FM2', songs: 'FM3', folders: 'FM4', lists: 'FM5', list: 'HIFI', search: 'AM', back: 'LOCAL' }[k];
    if (band) return send('band:' + band);
    if (k === 'enter') return finderOpen(true);
    if (k === 'queue') { send('band', true); toast('A.MEM · tocá una memoria de la lista para guardar ahí la que suena', 2600); return; }
    return;
  }
  if (m === 'usb') { if (k === 'artists') return send('discprev'); if (k === 'albums') return discsOpen(); if (k === 'songs') return send('discnext'); return; }
  if (m === 'cd') { if (k === 'artists') return send('eject'); if (k === 'albums') return send('rip', hold); return; }
  if (m === 'server') {
    const v = { artists: ['', ''], albums: ['artists', 'ARTISTAS'], songs: ['albums', 'DISCOS'], folders: ['recent', 'RECIENTES'], lists: ['lists', 'LISTAS'], list: ['queue', 'LO QUE SUENA'], search: ['search', ''] }[k];
    if (v) dmJf(v[0], v[1]);
  }
}
// touch: the list follows the finger (a row's height each step, with a click under it), a row held 1 s on the radio
// keeps there the station playing
function dmTouch() {
  let y0 = null, moved = false, holdT = 0, held = false, row = -1, acc = 0;
  const rowH = () => { const m = dm.svg.getScreenCTM(); return m ? (dm.rowHeight ? dm.rowHeight() : 23.4) * m.d : 30; };
  dm.svg.addEventListener('pointerdown', e => {
    const r = e.target.closest && e.target.closest('[data-row]'); if (!r) return;
    y0 = e.clientY; moved = false; held = false; acc = 0; row = Number(r.getAttribute('data-row'));
    clearTimeout(holdT);
    holdT = setTimeout(() => { if (moved || (view.mode || 'radio') !== 'radio') return; held = true; app.key('keep' + (dmL.top + row + 1), true); setTimeout(read, 120); }, 1000);
  });
  dm.svg.addEventListener('pointermove', e => {
    if (y0 === null) return;
    const d = (y0 - e.clientY) / rowH();
    if (!moved && Math.abs(d) < .35) return;
    moved = true; clearTimeout(holdT);
    const n = Math.trunc(d - acc); if (n) { acc += n; dmKey('wheel', { delta: n }); }
  });
  const end = () => { y0 = null; clearTimeout(holdT); };
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => dm.svg.addEventListener(ev, end));
  // a drag or a hold isn't a touch on the row
  dm.svg.addEventListener('click', e => { if ((moved || held) && e.target.closest && e.target.closest('[data-row]')) { e.stopPropagation(); e.preventDefault(); moved = held = false; } }, true);
  dm.svg.addEventListener('contextmenu', e => e.preventDefault());
}
