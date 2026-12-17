'use strict';
// ═══════════════════════════════════════
//  DECK 90 FOR iPHONE (the web version): what the Android app's Kotlin side does for the face (MainActivity's bridge,
//  RadioService, Store, RadioBrowser, Jellyfin, Eq, Levels, Sleep, LastFm, ListenBrainz), here in the page, so the
//  same face (face.js, index.html, face.css: copied as they are by web/build.mjs) runs in Safari and from the iPhone's
//  home screen. It defines window.Deck90Android before face.js loads, with the same calls.
//
//  What the iPhone can't: USB, the CD, TEL (the Music app's songs) and AUX (other apps) — a web page reaches none of
//  them — nor CarPlay or Siri. The radio's streams go through the site's own worker (_worker.js: /api/stream), so a
//  station without HTTPS plays too and Web Audio may read it (the VU, the spectrum, the equalizer, EVEN LEVEL); the
//  song's name comes from /api/icy (the page can't read a stream's ICY titles itself). HLS stations play straight.
//  SERVER talks to the person's Jellyfin from the phone (it has to be https: Tailscale's own HTTPS from outside).
//  Everything kept stays in this phone (localStorage): memories, the server's token, Last.fm's and ListenBrainz's keys.
// ═══════════════════════════════════════
(function () {
  const VERSION = '__VERSION__';
  const KEY = 'deck90-web';
  const on = (t, e, f) => t.addEventListener(e, f);
  const now = () => Date.now();
  const sleepMs = ms => new Promise(r => setTimeout(r, ms));
  const json = s => { try { return JSON.parse(s); } catch (_) { return null; } };
  const enc = encodeURIComponent;
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]+/g, '');
  const WORKER = location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);   // /api/* there

  // ═══ WHAT'S KEPT (Store.kt): one object in localStorage, written a moment after it changes ═══
  const K = Object.assign({
    band: 'FM1', lastBand: 'FM1', slot: 1, lastSlot: 1, mem: {}, tuned: null, onTuned: false, mode: 'radio',
    jfQueue: [], jfIndex: 0, jfPos: 0, jfList: '', rand: false, rep: 0, even: true, gain: {}, url: {}, heard: {}, hq: {},
    localAt: null, wxAt: null, look: '', vol: 1, eq: null, lfm: { queue: [] }, lbz: { queue: [] }, jf: {}, device: '',
  }, json(localStorage.getItem(KEY)) || {});
  if (!K.device) K.device = 'web-' + Math.random().toString(36).slice(2, 12);
  let saveT = 0;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(K)); } catch (_) {} }, 300); };
  on(window, 'pagehide', () => { try { localStorage.setItem(KEY, JSON.stringify(K)); } catch (_) {} });

  // ═══ THE BANDS (Stations.kt: the same as Deck 90 on the PC) ═══
  const SLOTS = 12, ORDER = ['FM1', 'FM2', 'FM3', 'FM4', 'FM5', 'HIFI', 'AM'], LOCAL = 'LOCAL', ALL = ORDER.concat(LOCAL);
  const label = b => b === 'HIFI' ? 'HI-FI' : b;
  const S = (name, freq, q, cc, url = '') => ({ name, freq, q, cc, url });
  const DEFAULTS = {
    FM1: [S('Aspen', '102.3', 'Aspen', 'AR'), S('80s80s', '', '80s80s', 'DE'), S('Metro', '95.1', 'Metro 95', 'AR'), S('Rock & Pop', '95.9', 'Rock & Pop', 'AR'),
      S('La 100', '99.9', 'La 100', 'AR'), S('Vorterix', '92.1', 'Vorterix', 'AR')],
    // 0.1.71 (Stations.kt 0.1.70): the world's classical, country and rock. D-dur in AAC 256 here: Safari plays no Ogg
    FM2: [S('CRo D-dur', '', 'Czech Radio ČRo D-dur', 'CZ', 'https://rozhlas.stream/ddur_high.aac'),
      S('WFMT Chicago', '', 'WFMT Classical AAC 256', 'US', 'https://wfmt.streamguys1.com/main-source'),
      S('WSM 650', '', 'WSM Radio', 'US', 'https://ais-sa8.cdnstream1.com/3666_96.aac'),
      S('Boot Liquor', '', 'SomaFM Boot Liquor (320k MP3)', 'US', 'https://ice2.somafm.com/bootliquor-320-mp3'),
      S('1.FM Country', '', '1.FM - Classic Country Radio', 'CH', 'http://strm112.1.fm/ccountry_mobile_mp3'),
      S('Radio BOB!', '', 'RADIO BOB', 'DE', 'https://streams.radiobob.de/bob-national/mp3-192/streams.radiobob.de/'),
      S('ROKS Classic', '', 'Radio ROKS Classic Rock', 'UA', 'https://online.radioroks.ua/RadioROKS_ClassicRock_HD'),
      S('Left Coast', '', 'SomaFM Left Coast 70s (320k MP3)', 'US', 'https://ice6.somafm.com/seventies-320-mp3')],
    FM3: [S('SwissClassic', '', 'Radio Swiss Classic', 'CH'), S('Swiss Jazz', '', 'Radio Swiss Jazz', 'CH'), S('Ibiza Global', '', 'Ibiza Global Radio', 'ES'),
      S('Heart 80s', '', 'Heart 80s', 'GB'), S('Groove Salad', '', 'Groove Salad', 'US'), S('Paradise', '', 'Radio Paradise', 'US')],
    FM4: [S('FIP', '', 'FIP', 'FR', 'https://icecast.radiofrance.fr/fip-hifi.aac'), S('FIP Jazz', '', 'FIP Jazz', 'FR', 'https://icecast.radiofrance.fr/fipjazz-hifi.aac'),
      S('KEXP', '', 'KEXP', 'US', 'https://kexp.streamguys1.com/kexp160.aac'), S('Linn Jazz', '', 'Linn Jazz', 'GB', 'http://radio.linn.co.uk:8000/autodj'),
      S('Linn Classic', '', 'Linn Classical', 'GB', 'http://radio.linn.co.uk:8004/autodj'), S('Linn Radio', '', 'Linn Radio', 'GB', 'http://radio.linn.co.uk:8003/autodj')],
    FM5: [S('FluxFM', '', 'FluxFM', 'DE', 'https://streams.fluxfm.de/live/mp3-320/audio/'), S('Jazzradio', '', 'Jazzradio Berlin', 'DE', 'https://streams.fluxfm.de/jazzradio/mp3-320/audio/'),
      S('VeniceClassic', '', 'Venice Classic Radio', 'IT', 'https://uk2.streamingpulse.com/ssl/vcr1'), S('ChillHop', '', 'FluxFM ChillHop', 'DE', 'https://streams.fluxfm.de/Chillhop/mp3-320/audio/'),
      S('Naim Radio', '', 'Naim Radio', 'GB'), S('Jazz24', '', 'Jazz24', 'US')],
    HIFI: [S('Paradise', '', 'Radio Paradise Main Mix FLAC', 'US', 'http://stream.radioparadise.com/flac'), S('RP Mellow', '', 'Radio Paradise Mellow Mix FLAC', 'US', 'http://stream.radioparadise.com/mellow-flac'),
      S('RP Rock', '', 'Radio Paradise Rock Mix FLAC', 'US', 'http://stream.radioparadise.com/rock-flac'), S('RP Global', '', 'Radio Paradise Global Mix FLAC', 'US', 'http://stream.radioparadise.com/global-flac'),
      S('Intense', '', 'Intense Radio', 'NL', 'http://secure.live-streams.nl/flac.flac'), S('Hi On Line', '', 'Hi On Line Radio', 'NL', 'http://mscp2.live-streams.nl:8100/flac.flac')],
    AM: [S('Mitre', '790', 'Radio Mitre', 'AR'), S('AM 750', '750', 'AM750', 'AR'), S('Continental', '590', 'Continental 590', 'AR'), S('Rivadavia', '630', 'Rivadavia', 'AR'),
      S('Radio Nacional', '870', 'Radio Nacional', 'AR'), S('La Red', '910', 'La Red', 'AR')],
  };
  const stOf = o => o && o.name ? S(String(o.name), String(o.freq || ''), String(o.q || o.name), String(o.cc || ''), String(o.url || '')) : null;
  function memories(band) {
    const kept = K.mem[band], out = [];
    for (let i = 0; i < SLOTS; i++) out.push(kept && i < kept.length ? stOf(kept[i]) : (DEFAULTS[band] || [])[i] || null);
    return out;
  }
  const station = (band, slot) => memories(band)[slot - 1] || null;
  // 0.1.71: FM2's new stations once, where Buenos Aires' were kept (Bands.fm2Renew): the first eight places get them,
  // one kept there by hand moves to the first free place after them
  if (!(K.fm2v >= 3)) {
    if (Array.isArray(K.mem.FM2)) {
      const BEFORE = ['Urbana|Urbana Play 104.3', 'Clásica|Nacional Clasica', 'Blackie|Blackie', 'Delta|Delta 90.3', 'Blue|Blue FM 100.7', 'Nac Rock|Nacional Rock'];
      const now = DEFAULTS.FM2, kept = memories('FM2'), brought = new Set(BEFORE.concat(now.map(s => s.name + '|' + s.q)));
      const mine = kept.slice(0, now.length).filter(s => s && !brought.has(s.name + '|' + s.q));
      const out = kept.map((s, i) => i < now.length ? now[i] : s);
      for (const s of mine) { const f = out.findIndex((x, i) => i >= now.length && !x); if (f < 0) break; out[f] = s; }
      K.mem.FM2 = out;
    }
    K.fm2v = 3; save();
  }
  const current = () => K.onTuned && K.tuned ? stOf(K.tuned) : station(K.band, K.slot);
  const stKey = st => norm(st.q) + '|' + st.cc;
  function keepAt(band, slot, st) { const l = memories(band); l[slot - 1] = st; K.mem[band] = l; save(); }
  function setBand(b) { K.band = b; if (ORDER.includes(b)) K.lastBand = b; save(); }
  const keepBand = () => K.band === LOCAL ? K.lastBand : K.band;

  // ═══ THE FACE'S OWN: toasts, what it shows ═══
  const toast = (text, ms = 1800) => { if (window.faceToast) window.faceToast(text, ms); };
  const call = (fn, ...a) => { if (typeof window[fn] === 'function') window[fn](...a); };
  const Now = { song: '', error: '', power: true, greet: '', greetUntil: 0, quality: '' };
  const say = (w, ms) => { Now.greet = w; Now.greetUntil = now() + ms; };
  const powerOn = () => { if (!Now.power) { Now.power = true; say('HELLO', 1200); } };
  const powerOff = w => { Now.power = false; say(w, 1800); };
  let flash = '', flashUntil = 0, memoUntil = 0, scanning = false, scanT = 0, wx = null;
  const flashSet = (t, ms = 2000) => { flash = t; flashUntil = now() + ms; };

  // ═══ fetch with a deadline; what the page may not ask straight (no CORS) goes through the site's worker ═══
  async function get(url, opt = {}, ms = 8000) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms);
    try { return await fetch(url, Object.assign({}, opt, { signal: ac.signal })); } finally { clearTimeout(t); }
  }
  async function xget(url, opt = {}, ms = 10000) {
    try { return await get(url, opt, ms); }
    catch (e) { if (!WORKER || e.name === 'AbortError') throw e; return get('/api/get?u=' + enc(url), opt, ms); }
  }

  // ═══ RADIO BROWSER (RadioBrowser.kt) ═══
  const RB = {
    // 0.1.79 (as deck-90 7.10.51): the address kept is the station's own, not where it sent Radio Browser's checker
    // the day it checked (url_resolved): one of StreamTheWorld's servers, which come and go, or an address with that
    // listener's token (80s80s' ?sABC=…). url_resolved only for a playlist (.pls, .m3u); kept ones made lasting too
    stable(u) {
      u = String(u || '');
      const e = /^https?:\/\/\d+\.live\.streamtheworld\.com(?::\d+)?\/([A-Za-z0-9_]+?)(?:_SC)?(\.(?:aac|mp3))?(?:[?#].*)?$/i.exec(u);
      if (e) return 'https://playerservices.streamtheworld.com/api/livestream-redirect/' + e[1] + (e[2] || '');
      const a = /^(https?:\/\/[^/?#]*streamabc\.net\/[^?#]+)\?.*\bsABC=/i.exec(u);
      return a ? a[1] : u;
    },
    addr(o) {
      const u = String(o.url || ''), res = String(o.url_resolved || '');
      const list = /\.(pls|m3u|asx|xspf)(\?|$)/i.test(u) && !/\.m3u8(\?|$)/i.test(u);
      return this.stable(!u || list && res ? res : u);
    },
    // 0.1.79 (as deck-90 7.10.51): what a station sends between its songs isn't a song: its name, an ad's mark ("AD 4",
    // "STOP ADBREAK 1"), its site ("Radio Swiss Jazz - www.radioswissjazz.ch"), a slogan under its name ("Intense Radio -
    // We love Dance", "80s80s Digital Web"), "you're listening to…" ("Du hörst HIT RADIO FFH"). Kiss FM playing Kiss stays
    notSong(t, station) {
      const bare = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\b(radio|fm|am|the|la|el)\b/g, '').replace(/[^a-z0-9]/g, '');
      t = String(t || '').trim(); if (!t) return true;
      const name = bare(station), b = bare(t);
      if (!b || name && b === name) return true;
      if (/^(stop\s*)?ad\s*-?\s*break\b|^ads?\b\s*\d*\s*$|^advert|^commercials?\b|^(publicidad|tanda|comerciales)\b|^spot\s*\d*\s*$/i.test(t)) return true;
      if (/^(du h(ö|oe|o)rst|you('| a)?re listening|now on air|est[aá]s escuchando|escuch[aá]s)\b/i.test(t)) return true;
      const parts = t.split(/\s+[-–—|]\s+/).map(x => x.trim());
      const site = x => /^(https?:\/\/|www\.)\S+$/i.test(x) || /^[a-z0-9-]{2,}(\.[a-z0-9-]{2,})*\.(com|net|org|info|radio|live|online|stream|fm|de|ch|at|ar|uy|cl|mx|br|es|it|fr|nl|be|uk|co\.uk|us|ca|au)(\/\S*)?$/i.test(x);
      if (parts.some(site)) return true;
      const head = parts[0];
      return name.length >= 3 && (parts.length > 1 ? bare(head) === name && (/\b(radio|fm)\b/i.test(head) || head.toLowerCase() === String(station || '').trim().toLowerCase()) : b.startsWith(name));
    },
    known: ['de1', 'de2', 'all'].map(h => 'https://' + h + '.api.radio-browser.info'), hosts: null, good: 0, listAt: 0,
    worth: { FLAC: 20, OPUS: 1.7, 'AAC+': 1.6, AAC: 1.5, OGG: 1.3, MP3: 1 },
    score(codec, kbps) { return (kbps > 0 ? kbps : 64) * (this.worth[String(codec).toUpperCase()] || 1); },
    base: n => norm(n).replace(/\b(\d+\s*k(bps)?|aac\+?|mp3|flac|ogg|opus|hq|hd|hi-?fi|lossless|stream|low|high|quality)\b/g, '').replace(/[^a-z0-9]+/g, ''),
    tokens: s => norm(s).split(/[^a-z0-9]+/).filter(Boolean),
    small: new Set(['radio', 'fm', 'am', 'the', 'la', 'el', 'los', 'las', 'de', 'del']),
    fits(q, name) {
      const ws = this.tokens(q).filter(w => !this.small.has(w)); if (!ws.length) return true;
      const nw = this.tokens(name); if (ws.every(w => nw.includes(w))) return true;
      const glued = this.tokens(q).join('');
      for (let i = 0; i < nw.length; i++) { let run = ''; for (let j = i; j < nw.length; j++) { run += nw[j]; if (run === glued) return true; if (run.length >= glued.length) break; } }
      return false;
    },
    isHls: u => /\.m3u8(\?|$)/i.test(u),
    codecOf: (codec, url, name) => /^(OGG|UNKNOWN|)$/i.test(codec) && (/[./-]flac(\?|\/?$)/i.test(url) || /\bflac\b/i.test(name)) ? 'FLAC' : codec,
    best(found) {
      if (!found.length) return found;
      const first = this.base(found[0].name), same = found.filter(f => this.base(f.name) === first), rest = found.filter(f => this.base(f.name) !== first);
      return same.sort((a, b) => this.score(b.codec, b.bitrate) - this.score(a.codec, a.bitrate)).concat(rest);
    },
    parse(a) {
      return (Array.isArray(a) ? a : []).map(o => {
        const url = this.addr(o), name = String(o.name || '').trim(), codec = this.codecOf(String(o.codec || ''), url, name);
        if (!name || /H\.?26[45]|VIDEO|MP4V/i.test(codec) || /\b(720p|1080p|tv)\b/i.test(name) || !/^https?:\/\//i.test(url) || url.length >= 600) return null;
        return { name: name.slice(0, 80), url, codec: codec.slice(0, 12), bitrate: o.bitrate | 0, cc: /^[A-Z]{2}$/.test(o.countrycode) ? o.countrycode : '',
          place: String(o.state || '').trim().slice(0, 40), clicks: o.clickcount | 0, hls: o.hls === 1 };
      }).filter(Boolean);
    },
    async refresh() {
      if (now() - this.listAt < 86400000 && this.hosts) return;
      this.listAt = now();
      try {
        const a = await (await get('https://all.api.radio-browser.info/json/servers', {}, 5000)).json();
        const names = [...new Set(a.map(x => String(x.name || '').toLowerCase()).filter(n => /^[a-z0-9-]+\.api\.radio-browser\.info$/.test(n)))];
        if (names.length) { this.hosts = [...new Set(names.map(n => 'https://' + n).concat(this.known))]; this.good = 0; }
      } catch (_) {}
    },
    async ask(query) {
      await this.refresh();
      const hosts = this.hosts || this.known; let last = null;
      for (let i = 0; i < hosts.length; i++) {
        const k = (this.good + i) % hosts.length;
        try { const r = await get(hosts[k] + '/json/stations/search?' + query, {}, 7000); if (!r.ok) throw new Error('HTTP ' + r.status); const a = await r.json(); this.good = k; return this.parse(a); }
        catch (e) { last = e; }
      }
      throw last || new Error('sin respuesta');
    },
    find(q, cc) { return this.ask('name=' + enc(q.slice(0, 60)) + (/^[A-Z]{2}$/.test(cc) ? '&countrycode=' + cc : '') + '&hidebroken=true&order=clickcount&reverse=true&limit=10').then(r => this.best(r)); },
    search(q, cc) {
      const name = q.trim().slice(0, 60), country = /^[A-Z]{2}$/.test(cc) ? cc : '';
      if (!name && !country) return Promise.resolve([]);
      return this.ask((name ? 'name=' + enc(name) + '&' : '') + (country ? 'countrycode=' + country + '&' : '') + 'hidebroken=true&order=clickcount&reverse=true&limit=60');
    },
    merge(lists) {
      const by = new Map();
      for (const f of lists.flat()) { const k = this.base(f.name), was = by.get(k); if (!was || this.score(f.codec, f.bitrate) > this.score(was.codec, was.bitrate)) by.set(k, Object.assign({}, f, { clicks: Math.max(f.clicks, was ? was.clicks : 0) })); }
      return [...by.values()].sort((a, b) => b.clicks - a.clicks).slice(0, 60);
    },
    async near(lat, lon, town, cc) {
      const country = /^[A-Z]{2}$/.test(cc) ? 'countrycode=' + cc + '&' : '', tail = 'hidebroken=true&order=clickcount&reverse=true&limit=60';
      const asks = ['geo_lat=' + lat.toFixed(3) + '&geo_long=' + lon.toFixed(3) + '&geo_distance=40000&' + tail];
      const t = town.trim().slice(0, 40); if (t) asks.push('state=' + enc(t) + '&' + country + tail, 'name=' + enc(t) + '&' + country + tail);
      return this.merge(await Promise.all(asks.map(q => this.ask(q).catch(() => []))));
    },
    rpChannel(url) {
      let u; try { u = new URL(url); } catch (_) { return -1; }
      if (!/(^|\.)radioparadise\.com$/i.test(u.hostname)) return -1;
      const m = /^\/(?:(mellow|rock|global|world)-)?(?:flac|aac-\d+|mp3-\d+)(?:$|[/?.-])/i.exec(u.pathname); if (!m) return -1;
      return { mellow: 1, rock: 2, global: 3, world: 3 }[String(m[1] || '').toLowerCase()] || 0;
    },
  };

  // ═══ THE PLAYER: two audio elements. The graph's goes through Web Audio (the equalizer, the meters, EVEN LEVEL, the
  //  volume, SLEEP's fade): the site's own streams (/api/stream) and the server's songs (Jellyfin answers with CORS).
  //  The plain one plays what Web Audio may not read (an HLS station straight from its server): it sounds, with
  //  the meters still. iOS lets a page start sound only from a touch: the first key unlocks both ═══
  // ── what happened with the sound, for MENÚ → DIAGNÓSTICO (the iPhone can't be looked at from here) ──
  const LOG = [];
  const log = (...a) => { const t = new Date(); LOG.push(t.toTimeString().slice(0, 8) + '.' + String(t.getMilliseconds()).padStart(3, '0') + ' ' + a.join(' ')); if (LOG.length > 80) LOG.shift(); };
  const short = u => String(u || '').replace(/^https?:\/\/[^/]+\/api\/stream\?u=/, 'W:').replace(/^data:.*/, 'SILENT').slice(0, 70);
  const P = { ctx: null, g: new Audio(), plain: new Audio(), use: null, want: 0, playing: false, buffering: false, startedAt: 0, nodes: null, wireless: false, own: null };
  // 0.1.74: AirPlay: the iPhone says when the sound goes to another device, and the meters wait for it there (Tap's lag)
  const AIRPLAY_LAG = 2.0, LAGS = ['auto', 0.2, 0.4, 0.7, 1, 1.5, 2, 2.5];
  // 0.1.75: when the player's first sound arrived (its first progress or metadata), for the copy's place in its time
  for (const el of [P.g, P.plain]) for (const ev of ['progress', 'loadedmetadata', 'canplay']) el.addEventListener(ev, () => { if (el === P.use && !P.firstData && P.srcAt) P.firstData = now(); });
  for (const el of [P.g, P.plain]) {
    el.setAttribute('x-webkit-airplay', 'allow');
    el.addEventListener('webkitcurrentplaybacktargetiswireless', () => {
      const w = !!el.webkitCurrentPlaybackTargetIsWireless;
      if (w === P.wireless) return;
      P.wireless = w; log('airplay', w ? 'on' : 'off');
      if (K.vuLag == null || K.vuLag === 'auto') toast(w ? 'AIRPLAY · el VU y el espectro esperan 2 s, con la música' : 'ESTE iPHONE · el VU y el espectro, sin esperar');
      if (typeof airPaint === 'function') airPaint();
    });
  }
  // 0.1.64: on the iPhone (and iPad) Safari never lets a stream's sound into Web Audio (WebKit bug 180696, open since 2017:
  // the analysers read zeros and the sound goes mute): everything plays on the plain element there, and the meters come
  // from a copy of the stream decoded apart (Tap, below)
  const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1 || /[?&]ios=1\b/.test(location.search);
  P.graphOff = IOS;
  P.g.crossOrigin = 'anonymous'; P.g.preload = 'none'; P.plain.preload = 'none';
  for (const a of [P.g, P.plain]) { a.setAttribute('playsinline', ''); a.setAttribute('webkit-playsinline', ''); }
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
  let unlocked = false;
  function unlock() {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (_) {}   // iOS 17: sound with the screen locked and the switch on silent
    if (!P.graphOff || K.own === true) graph();
    if (P.ctx && P.ctx.state !== 'running') P.ctx.resume().catch(() => {});
    if (unlocked) return;
    unlocked = true; log('unlock', 'ctx', P.ctx ? P.ctx.state + ' ' + P.ctx.sampleRate : 'none', 'session', navigator.audioSession ? navigator.audioSession.type : 'n/a');
    for (const a of [P.g, P.plain]) if (!a.src) { a.src = SILENT; a.play().then(() => { if (a.src === SILENT) a.pause(); }).catch(() => {}); }
  }
  const BANDS10 = [31, 62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
  function graph() {
    if (P.ctx) return P.nodes;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    const ctx = P.ctx = new AC({ latencyHint: 'playback' });
    const src = P.graphOff ? null : ctx.createMediaElementSource(P.g);   // the iPhone: the graph only for SONIDO DECK 90
    const pre = ctx.createGain();
    const eq = BANDS10.map((f, i) => { const b = ctx.createBiquadFilter(); b.type = i === 0 ? 'lowshelf' : i === 9 ? 'highshelf' : 'peaking'; b.frequency.value = f; b.Q.value = 1.1; b.gain.value = 0; return b; });
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -1; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.003; lim.release.value = 0.1;
    const even = ctx.createGain(), vol = ctx.createGain(), fade = ctx.createGain();
    if (src) src.connect(pre); let n = pre; for (const b of eq) { n.connect(b); n = b; } n.connect(lim); lim.connect(even); even.connect(vol); vol.connect(fade); fade.connect(ctx.destination);
    // the meters' tap: after the equalizer, before the volume (as Levels in the app)
    const split = ctx.createChannelSplitter(2), aL = ctx.createAnalyser(), aR = ctx.createAnalyser(), aMix = ctx.createAnalyser();
    aL.fftSize = aR.fftSize = 8192; aMix.fftSize = 4096; aMix.smoothingTimeConstant = 0; aMix.minDecibels = -120; aMix.maxDecibels = 0;
    lim.connect(split); split.connect(aL, 0); split.connect(aR, 1); lim.connect(aMix);
    // EVEN LEVEL's loudness: K-weighted (BS.1770: a shelf up at 1.7 kHz, a high-pass at 38 Hz), each side
    const kS = ctx.createBiquadFilter(), kH = ctx.createBiquadFilter(), kSplit = ctx.createChannelSplitter(2), kL = ctx.createAnalyser(), kR = ctx.createAnalyser();
    kS.type = 'highshelf'; kS.frequency.value = 1681; kS.gain.value = 4; kH.type = 'highpass'; kH.frequency.value = 38; kH.Q.value = 0.5; kL.fftSize = kR.fftSize = 16384;
    lim.connect(kS); kS.connect(kH); kH.connect(kSplit); kSplit.connect(kL, 0); kSplit.connect(kR, 1);
    vol.gain.value = K.muted ? 0 : K.vol;
    P.nodes = { pre, eq, lim, even, vol, fade, aL, aR, aMix, kL, kR, bufL: new Float32Array(8192), bufR: new Float32Array(8192), spec: new Float32Array(2048), kb: new Float32Array(16384) };
    on(ctx, 'statechange', () => { log('ctx', ctx.state); if (ctx.state !== 'running' && P.playing && (P.use === P.g || P.own && P.own.active())) ctx.resume().catch(e => log('ctx resume', e.name)); });
    eqApply(true);
    return P.nodes;
  }
  const ramp = (param, v, t = 0.05) => { if (!P.ctx) { param.value = v; return; } param.setTargetAtTime(v, P.ctx.currentTime, t); };
  function stopAll() { if (P.own) P.own.stop(); for (const a of [P.g, P.plain]) { if (!a.paused) a.pause(); if (a.src && a.src !== SILENT) { a.removeAttribute('src'); a.load(); } } P.use = null; P.playing = false; P.buffering = false; }
  // a source on one of the two, played; a promise that says whether it really sounds (12 s at most)
  function start(url, plain) {
    if (P.graphOff) plain = true;
    const a = plain ? P.plain : P.g, other = plain ? P.g : P.plain;
    if (!other.paused) other.pause();
    if (other.src && other.src !== SILENT) { other.removeAttribute('src'); other.load(); }
    P.use = a; P.buffering = true; P.playing = false; P.startedAt = 0;
    if (!plain) graph();
    Tap.stop(); if (P.own) P.own.stop();
    if (P.ctx && P.ctx.state !== 'running') P.ctx.resume().catch(() => {});
    a.src = url; P.srcAt = now(); P.firstData = 0;
    if (plain) plainVol();
    // 0.1.75: the meters' copy asked for at the same moment as the sound: stations that send a burst of what they
    // played (Vorterix: some 20 s) start it at steps, and a copy asked a second or two later could start a step apart
    // 0.1.77: SONIDO DECK 90 starts with it too, and then the meters are its own
    if (plain && K.mode === 'radio' && document.visibilityState === 'visible' && /^\/api\/stream\?u=/.test(url)) {
      if (P.own) P.own.early(url);
      if (!(P.own && P.own.active()) && K.tap !== false) Tap.early(url);
    }
    const my = ++P.want;
    return new Promise(res => {
      let done = false;
      const end = ok => { if (done) return; done = true; clearTimeout(t); a.removeEventListener('playing', yes); a.removeEventListener('error', no); res(ok && my === P.want); };
      const yes = () => end(true), no = () => end(false), t = setTimeout(() => end(!a.paused && a.readyState >= 3), 12000);
      a.addEventListener('playing', yes); a.addEventListener('error', no);
      log('start', plain ? 'plain' : 'graph', short(url), 'ctx', P.ctx ? P.ctx.state : '-');
      a.play().catch(e => { log('play() refused', e && e.name, e && e.message); if (e && e.name === 'NotAllowedError') { Now.error = 'TOUCH'; } end(false); });
    });
  }
  for (const a of [P.g, P.plain]) {
    const nm = a === P.g ? 'graph' : 'plain';
    for (const ev of ['loadedmetadata', 'canplay', 'playing', 'waiting', 'stalled', 'pause', 'ended', 'abort', 'emptied'])
      on(a, ev, () => { if (a.src && a.src !== SILENT) log(nm, ev, 't=' + a.currentTime.toFixed(1), 'rs=' + a.readyState); });
    on(a, 'error', () => { if (a.src && a.src !== SILENT) log(nm, 'ERROR', a.error ? a.error.code + ' ' + (a.error.message || '') : '?', short(a.src)); });
    on(a, 'playing', () => { if (a !== P.use) return; P.playing = true; P.buffering = false; if (!P.startedAt) P.startedAt = now(); Now.error = ''; media(); });
    on(a, 'pause', () => { if (a !== P.use) return; P.playing = false; media(); });
    on(a, 'waiting', () => { if (a !== P.use) return; P.buffering = true; });
    on(a, 'ended', () => { if (a !== P.use) return; P.playing = false; if (K.mode === 'server') jfEnded(); else radioDropped(); });
    on(a, 'error', () => { if (a !== P.use || a.src === SILENT || !a.src) return; if (P.startedAt && K.mode === 'radio') radioDropped(); else if (P.startedAt && K.mode === 'server') jfDropped(); });
    on(a, 'stalled', () => { if (a === P.use && K.mode === 'radio' && P.startedAt) setTimeout(() => { if (a === P.use && a.readyState < 3 && !a.paused) radioDropped(); }, 8000); });
  }
  const isPlaying = () => !!(P.use && !P.use.paused && P.playing);
  // ── the sound through Web Audio that doesn't come out (an AudioContext the iPhone keeps stopped, or that gets
  //  nothing from a stream): 8 s playing with the meters at exact zero, the context woken first; still nothing, the
  //  radio goes on straight (the plain element: it sounds, without the VU), and so does the rest of this session ──
  const dog = { t: 0, quiet: 0, lv: '' };
  setInterval(() => {
    if (P.use !== P.g || !isPlaying() || K.mode !== 'radio' || !P.nodes) { dog.quiet = 0; dog.t = 0; return; }
    dog.t = P.g.currentTime;
    // nothing measured: exact zeros, the same numbers frozen (a stopped context keeps its last ones), or a context not running
    const lv = levels(), peak = Math.max(...lv.split(',').slice(0, 2).map(Number)), frozen = lv === dog.lv; dog.lv = lv;
    if (peak > 0 && !frozen && P.ctx.state === 'running' || now() - P.startedAt < 3000) { dog.quiet = 0; return; }
    if (++dog.quiet === 3 && P.ctx.state !== 'running') { log('watchdog: ctx', P.ctx.state, '→ resume'); P.ctx.resume().catch(() => {}); }
    if (dog.quiet >= 8 && radioUrl) {
      log('watchdog: Web Audio silent 8 s, ctx', P.ctx.state, '→ plain'); dog.quiet = 0;
      P.graphOff = true; const u = radioUrl, st = current();
      start(viaWorker(radioEdge || u), true).then(ok => { if (ok && st) played(st, u); });
      toast('VU · este equipo no deja medir el sonido de la radio por Web Audio: sigue sonando, y el VU sale de una copia del stream', 5000);
    }
  }, 1000);
  function pause() { if (P.own) P.own.stop(); if (P.use) P.use.pause(); P.playing = false; }

  // ═══ THE RADIO ═══
  const can = {
    flac: () => !!P.g.canPlayType('audio/flac'), ogg: () => !!P.g.canPlayType('audio/ogg; codecs="vorbis"') || !!P.g.canPlayType('audio/ogg; codecs="opus"'),
    oggFlac: () => !!P.g.canPlayType('audio/ogg; codecs="flac"'),
  };
  // what this phone can't play is left out of a station's addresses (Ogg in Safari, an HLS without https)
  function playable(url, codec) {
    if (RB.isHls(url)) return /^https:/i.test(url) || !WORKER || location.protocol !== 'https:';
    if (/\.(ogg|oga|opus)(\?|$)/i.test(url) || /^(OGG|OPUS)$/i.test(codec || '')) return can.ogg();
    return true;
  }
  // Radio Paradise's FLAC is FLAC in Ogg, which Safari doesn't play: its AAC 320 then, the same mix
  function rpFallback(url) {
    if (RB.rpChannel(url) < 0 || !/flac/i.test(url) || can.oggFlac()) return url;
    return url.replace(/^http:/i, 'https:').replace(/(\/(?:(?:mellow|rock|global|world)-)?)flac\b/i, '$1aac-320');
  }
  const viaWorker = url => WORKER && !RB.isHls(url) ? '/api/stream?u=' + enc(url) : url;
  // 0.1.75: a station that sends each listener to one of its servers (StreamTheWorld: Aspen, Metro, La 100…): the server
  // asked for once, and the sound and the meters' copy both go there. Two listeners on two servers heard the radio up to
  // a couple of seconds apart, and the iPhone's VU ran ahead or behind. Any other address goes as it is
  const REDIRECTS = /\/livestream-redirect\/|\.pls(\?|$)|\/listen\.(pls|m3u)(\?|$)/i;
  async function edge(u) {
    if (!WORKER || RB.isHls(u) || !REDIRECTS.test(u)) return u;
    try {
      const r = await fetch('/api/where?u=' + enc(u), { cache: 'no-store', signal: AbortSignal.timeout(5000) });
      const o = r.ok ? await r.json() : null;
      if (o && o.url && /^https?:/i.test(o.url)) { if (o.url !== u) log('edge', short(u), '→', short(o.url)); return o.url; }
    } catch (e) { log('edge', e.name); }
    return u;
  }
  const failed = {};
  let radioEdge = '', radioTry = 0, radioUrl = '', radioCodec = { codec: '', bitrate: 0 }, playingSince = 0, retried = '', reTries = 0;
  async function addresses(st) {
    const key = stKey(st), bad = failed[key]; delete failed[key];
    let list = [K.url[key], st.url].filter(Boolean).map(u => RB.stable(rpFallback(u)));
    let found = [];
    try { found = (await RB.find(st.q, st.cc)).filter(f => RB.fits(st.q, f.name)); } catch (_) {}
    if (!found.length && /flac/i.test(st.q)) { try { found = (await RB.find(st.q.replace(/\s*flac\s*/i, ' ').trim(), st.cc)).filter(f => RB.fits(st.q.replace(/flac/i, ''), f.name)); } catch (_) {} }
    list = list.concat(found.filter(f => playable(f.url, f.codec)).map(f => rpFallback(f.url)));
    const seen = new Set(), out = [];
    for (const u of list) if (u && !seen.has(u) && playable(u, '')) { seen.add(u); out.push(u); }
    if (bad && out.includes(bad)) { out.splice(out.indexOf(bad), 1); out.push(bad); }
    radioCodec = Object.fromEntries(found.map(f => [rpFallback(f.url), { codec: f.codec, bitrate: f.bitrate }]));
    return out;
  }
  // an address through the site's worker; an https one the worker couldn't reach (a port it doesn't go to) straight,
  // without the meters
  async function attempt(u) {
    const e = await edge(u); radioEdge = e;
    if (await start(viaWorker(e), RB.isHls(u) || P.graphOff)) return true;
    return WORKER && !RB.isHls(u) && /^https:/i.test(u) && Now.error !== 'TOUCH' && await start(u, true);
  }
  async function playStation(st) {
    const my = ++radioTry; Now.song = ''; Now.quality = ''; Now.error = ''; radioUrl = ''; radioEdge = ''; P.buffering = true; P.playing = false;
    icySeen = ''; icyTrack = null;
    const key = stKey(st);
    // the address that played last plays at once (still inside the touch: iOS lets it start)
    const first = [K.url[key], st.url].filter(Boolean).map(u => RB.stable(rpFallback(u))).find(u => playable(u, ''));
    const tried = new Set();
    if (first) { tried.add(first); if (await attempt(first)) { if (my === radioTry) played(st, first); return; } }
    if (my !== radioTry) return;
    const all = await addresses(st);
    for (const u of all) {
      if (my !== radioTry) return;
      if (tried.has(u)) continue; tried.add(u);
      if (await attempt(u)) { if (my === radioTry) played(st, u); return; }
    }
    if (my !== radioTry) return;
    P.buffering = false; Now.error = Now.error === 'TOUCH' ? 'TOUCH' : 'NO SIGNAL';
    if (Now.error === 'TOUCH') toast('RADIO · tocá ▶ (SEL) para que suene: el iPhone pide un toque');
  }
  function played(st, url) {
    radioUrl = url; playingSince = now(); reTries = 0;
    const key = stKey(st);
    if (url !== st.url) K.url[key] = RB.stable(url); else delete K.url[key];
    save();
    const c = radioCodec[url]; Now.quality = c ? [c.codec === 'FLAC' ? 'FLAC' : c.codec.toUpperCase(), c.codec === 'FLAC' ? '' : c.bitrate || ''].filter(Boolean).join(' ') : '';
    icyAt = 0; icyTick(); media();
  }
  // a station that stopped: the same address again (the network came back), then the others
  async function radioDropped() {
    if (K.mode !== 'radio' || !Now.power) return;
    const st = current(); if (!st) return;
    if (playingSince && now() - playingSince > 30000) { retried = ''; reTries = 0; }
    reTries++;
    if (reTries > 4) { Now.error = 'NO SIGNAL'; P.buffering = false; return; }
    Now.error = 'RECONNECT';
    await sleepMs(Math.min(8000, 1000 * reTries));
    if (K.mode !== 'radio' || !Now.power) return;
    if (reTries >= 2 && radioUrl) { failed[stKey(st)] = radioUrl; delete K.url[stKey(st)]; save(); }
    playStation(st);
  }
  on(window, 'online', () => { if (K.mode === 'radio' && Now.power && (Now.error === 'NO SIGNAL' || Now.error === 'RECONNECT')) { reTries = 0; const st = current(); if (st) playStation(st); } });

  function tune(band, slot) {
    const st = station(band, slot);
    if (!st) { toast('MEMORIA ' + slot + ' VACÍA'); return; }
    setBand(band); K.slot = slot; K.onTuned = false; K.mode = 'radio'; save();
    powerOn(); unlock(); playStation(st);
  }
  function step(dir) {
    const full = []; for (let i = 1; i <= SLOTS; i++) if (station(K.band, i)) full.push(i);
    if (!full.length) return;
    const from = K.onTuned ? (dir > 0 ? 0 : SLOTS + 1) : K.slot;
    tune(K.band, dir > 0 ? (full.find(i => i > from) || full[0]) : ([...full].reverse().find(i => i < from) || full[full.length - 1]));
  }
  function keep(n) {
    const st = current(); if (!st) { toast('Primero sintonizá una radio'); return; }
    const band = keepBand(); keepAt(band, n, st); toast('GUARDADA EN ' + label(band) + ' · ' + n);
    K.onTuned = false; tune(band, n);
  }
  function tuneFound(o) {
    const name = String(o.name || '').trim().slice(0, 80), url = String(o.url || '');
    if (!name || !/^https?:\/\//i.test(url)) return;
    K.tuned = S(name, '', name.slice(0, 60), String(o.cc || '').slice(0, 2), url); K.onTuned = true; K.mode = 'radio'; save();
    scanning = false; clearInterval(scanT); powerOn(); unlock(); playStation(stOf(K.tuned));
  }
  function toRadio() {
    if (K.mode === 'server' && P.use) { K.jfPos = Math.round((P.use.currentTime || 0) * 1000); }
    K.mode = 'radio'; save(); Now.error = '';
    const st = current(); if (st) { unlock(); playStation(st); }
    toast('MODE · RADIO');
  }

  // ── the song's name (ICY, through /api/icy) and Radio Paradise's (its page), every 15 s while the radio plays ──
  let icyAt = 0, icySeen = '', icyTrack = null;
  async function icyTick() {
    if (K.mode !== 'radio' || !isPlaying() || !radioUrl || now() - icyAt < 14000) return;
    icyAt = now();
    const url = radioUrl, chan = RB.rpChannel(url);
    try {
      if (chan >= 0) {
        const o = await (await xget('https://api.radioparadise.com/api/now_playing?chan=' + chan, {}, 7000)).json();
        const t = [o.artist, o.title].map(x => String(x || '').replace(/\s+/g, ' ').trim()).filter(Boolean);
        if (url === radioUrl && t.length === 2) Now.song = t.join(' - ').slice(0, 200);
      }
      if (!WORKER || RB.isHls(url)) return;
      const o = await (await get('/api/icy?u=' + enc(url), {}, 9000)).json();
      if (url !== radioUrl) return;
      if (chan < 0 && typeof o.title === 'string') { const st = current(); Now.song = RB.notSong(o.title, st && st.name) ? '' : o.title.slice(0, 200); }
      const codec = /flac/i.test(o.type || '') ? 'FLAC' : /aac|mp4/i.test(o.type || '') ? 'AAC' : /mpeg|mp3/i.test(o.type || '') ? 'MP3' : /ogg|opus/i.test(o.type || '') ? 'OGG' : '';
      if (codec) Now.quality = codec === 'FLAC' ? 'FLAC' : codec + (o.br ? ' ' + o.br : '');
      const st = current(); if (st && Now.quality) { K.heard[stKey(st)] = Now.quality; save(); }
      media();
    } catch (e) { log('icy', e.name, e.message); }
  }

  // ── SCAN: 8 s of each memory ──
  function scanSet(v) {
    scanning = v; clearInterval(scanT);
    if (v) { toast('SCAN · 8 s de cada radio, SCAN otra vez para quedarte; apretado, buscás cualquier radio'); scanT = setInterval(() => step(1), 8000); }
    else toast('SCAN · te quedás en esta');
  }

  // ── EVEN LEVEL (RadioService.evenStep): each station brought down to about −16 LUFS, never up, slowly ──
  const ev = { key: '', full: NaN, n: 0, saved: 0, vol: 1 };
  function loudness() {
    const n = P.nodes; if (!n) return NaN;
    let e = 0;
    for (const a of [n.kL, n.kR]) { a.getFloatTimeDomainData(n.kb); let s = 0; for (let i = 0; i < n.kb.length; i++) s += n.kb[i] * n.kb[i]; e += s / n.kb.length; }
    return e > 0 ? -0.691 + 10 * Math.log10(e) : NaN;
  }
  function evenSet(v) { ev.vol = v; if (P.nodes) ramp(P.nodes.even.gain, v, 0.3); }
  function evenStep() {
    const st = K.even && K.mode === 'radio' && Now.power && (P.use === P.g || ownOn()) ? current() : null;
    if (!st) { ev.key = ''; if (ev.vol !== 1) evenSet(1); return; }
    const key = stKey(st);
    if (key !== ev.key) { ev.key = key; ev.full = NaN; ev.n = 0; ev.saved = now(); evenSet(K.gain[key] > 0 ? K.gain[key] : 1); }
    if (!isPlaying()) return;
    const l = loudness(); if (!isFinite(l) || l < -50) return;
    ev.n++;
    const k = ev.n < 20 ? 1 / ev.n : 0.5 / 30;
    ev.full = isNaN(ev.full) ? l : ev.full + k * (l - ev.full);
    if (ev.n < 6) return;
    const want = 20 * Math.log10(Math.min(1, Math.pow(10, (-16 - ev.full) / 20))), cur = 20 * Math.log10(Math.max(0.01, ev.vol));
    const stepDb = ev.n < 30 ? 2 : 0.5, next = Math.abs(want - cur) <= stepDb ? want : cur + Math.sign(want - cur) * stepDb;
    evenSet(Math.min(1, Math.max(0.05, Math.pow(10, next / 20))));
    if (ev.n >= 30 && now() - ev.saved > 30000) { ev.saved = now(); K.gain[key] = Math.round(ev.vol * 1000) / 1000; save(); }
  }

  // ═══ LOC and the weather: where the phone is (Safari asks once), the town from BigDataCloud, the weather from
  //  Open-Meteo (both free, no key); rounded to about a kilometre before it leaves the phone ═══
  function where() {
    return new Promise((res, rej) => {
      if (!navigator.geolocation) return rej(new Error('no'));
      navigator.geolocation.getCurrentPosition(p => res([p.coords.latitude, p.coords.longitude]), rej, { maximumAge: 30 * 60000, timeout: 15000, enableHighAccuracy: false });
    });
  }
  async function placeOf(lat, lon) {
    try {
      const o = await (await xget('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' + lat + '&longitude=' + lon + '&localityLanguage=es', {}, 8000)).json();
      return [String(o.city || o.locality || o.principalSubdivision || '').slice(0, 40), String(o.countryCode || '').toUpperCase()];
    } catch (_) { return ['', '']; }
  }
  const km = (a, b, c, d) => { const r = Math.PI / 180, x = (d - b) * r * Math.cos((a + c) / 2 * r), y = (c - a) * r; return Math.hypot(x, y) * 6371; };
  let wxWanted = false, wxT = 0;
  async function weather() {
    clearTimeout(wxT); wxT = setTimeout(weather, 15 * 60000);
    let p = null; try { p = await where(); } catch (_) { p = K.wxAt; }
    if (!p) return;
    const la = Math.round(p[0] * 100) / 100, lo = Math.round(p[1] * 100) / 100; K.wxAt = [la, lo]; save();
    try {
      const o = await (await get('https://api.open-meteo.com/v1/forecast?latitude=' + la + '&longitude=' + lo + '&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1', {}, 10000)).json();
      const [town] = await placeOf(la, lo);
      wx = { t: o.current.temperature_2m, code: o.current.weather_code, max: o.daily.temperature_2m_max[0], min: o.daily.temperature_2m_min[0], place: town.slice(0, 24) };
    } catch (_) {}
  }
  function wantWeather() { if (wxWanted) return; wxWanted = true; toast('DISP · para la temperatura de donde estés, el iPhone te pide la ubicación'); weather(); }
  async function loc(hold) {
    if (!hold && K.band === LOCAL && !K.onTuned) { tune(K.lastBand, K.lastSlot); toast('LOC · de vuelta a ' + label(K.lastBand)); return; }
    let p; try { p = await where(); } catch (_) { toast('Sin la ubicación no hay radios locales: el iPhone la pide (Ajustes → Safari → Ubicación)'); call('faceNear', '', []); return; }
    const [lat, lon] = p, at = K.localAt;
    const stale = !at || !station(LOCAL, 1) || now() - at.t > 12 * 3600000 || km(lat, lon, at.lat, at.lon) > 25;
    if (!hold && !stale) { toLocal(); return; }
    toast('LOC · buscando las radios de la zona…');
    const [town, cc] = await placeOf(lat, lon);
    let found = []; try { found = await RB.near(lat, lon, town, cc); } catch (_) {}
    if (found.length) { K.mem[LOCAL] = Array.from({ length: SLOTS }, (_, i) => found[i] ? S(found[i].name, '', found[i].name.slice(0, 60), found[i].cc, found[i].url) : null); K.localAt = { lat, lon, town, t: now() }; save(); }
    if (hold) { call('faceNear', town, found.map(f => ({ name: f.name, url: f.url, codec: f.codec, bitrate: f.bitrate, cc: f.cc, place: f.place }))); return; }
    if (!found.length) toast('LOC · no encontré radios cerca. Probá con SCAN apretado, por país'); else toLocal();
  }
  function toLocal() {
    if (K.band !== LOCAL) K.lastSlot = K.slot;
    tune(LOCAL, 1);
    const town = K.localAt && K.localAt.town || '';
    toast('LOCAL · ' + (town ? 'las radios de ' + town : 'las radios de la zona') + ' · LOC otra vez para volver; apretado, la lista entera');
  }

  // ═══ SLEEP (Sleep.kt): 15 → 30 → 60 → 90 → off; the last 10 s fade out ═══
  const SLEEP = { steps: [15, 30, 60, 90], at: 0, chosen: 0, t: 0 };
  function fadeTo(v) { P.fadeV = v; if (P.nodes) ramp(P.nodes.fade.gain, v, 0.02); plainVol(); }
  function sleepStep() {
    const next = !SLEEP.at ? 15 : SLEEP.steps[SLEEP.steps.indexOf(SLEEP.chosen) + 1] || 0;
    clearInterval(SLEEP.t); fadeTo(1);
    if (!next) { SLEEP.at = 0; SLEEP.chosen = 0; return 0; }
    SLEEP.chosen = next; SLEEP.at = now() + next * 60000;
    SLEEP.t = setInterval(() => {
      const rest = SLEEP.at - now();
      if (rest <= 0) { clearInterval(SLEEP.t); pause(); fadeTo(1); SLEEP.at = 0; SLEEP.chosen = 0; powerOff('GOOD BYE'); }
      else if (rest <= 10000) fadeTo(rest / 10000);
    }, 250);
    return next;
  }
  const sleepLeft = () => SLEEP.at ? Math.max(1, Math.ceil((SLEEP.at - now()) / 60000)) : 0;
  function sleepCancel() { clearInterval(SLEEP.t); if (SLEEP.at) fadeTo(1); SLEEP.at = 0; SLEEP.chosen = 0; }

  // ═══ THE VOLUME: the page's own. On the graph, its gain; on the plain element (all of the iPhone's sound), the
  //  element's: ATT (muted) works everywhere, the level only where the browser lets a page set it (an iPad with
  //  iPadOS 26, a computer). 0.1.76: the iPhone keeps an element's volume at 1 whatever a page says (Safari's
  //  :volume-locked): VOL says so on the display and ATT still silences ═══
  const VOL_LOCKED = /[?&]vollock=1\b/.test(location.search) || (() => { try { const t = document.createElement('audio'); t.volume = 0.5; return Math.abs(t.volume - 0.5) > 0.01; } catch (_) { return true; } })();
  K.muted = false;   // ATT is for now: a restart sounds
  P.fadeV = 1;
  const ownOn = () => !!(P.own && P.own.sounding());
  function plainVol() {
    P.plain.muted = !!K.muted || !!(P.own && P.own.mutes()); if (!P.graphOff) P.g.muted = false;
    if (!VOL_LOCKED) try { P.plain.volume = Math.max(0, Math.min(1, K.vol * P.fadeV)); } catch (_) {}
  }
  function volume(d) {
    if (d === 'att') K.muted = !K.muted;
    else if (P.graphOff && VOL_LOCKED && !ownOn()) {
      if (K.muted) { K.muted = false; plainVol(); }
      flashSet('VOL iPHONE');
      toast(K.own === true ? 'VOLUMEN · ahora suena directo (por AirPlay, una radio HLS, SERVER): con los botones del costado'
        : 'VOLUMEN · el iPhone no deja que una página cambie el volumen: con los botones del costado, o MENÚ → SONIDO DECK 90. ATT sí silencia desde acá', 4000);
      return;
    } else { K.muted = false; K.vol = Math.min(1, Math.max(0, Math.round((K.vol + d) * 100) / 100)); }
    save(); if (P.nodes) ramp(P.nodes.vol.gain, K.muted ? 0 : K.vol); plainVol();
    flashSet(K.muted ? 'ATT' : 'VOL ' + Math.round(K.vol * 100));
  }

  // ═══ THE EQUALIZER (Eq.kt, the PC's DE-90) ═══
  const PRESETS = { FLAT: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], ROCK: [5, 4, 3, 1, -1, -1, 1, 3, 4, 5], POP: [-1, 1, 3, 4, 3, 0, -1, -1, 1, 2], JAZZ: [3, 2, 1, 2, -1, -1, 0, 1, 2, 3],
    CLASSIC: [4, 3, 2, 1, -1, -1, 0, 2, 3, 4], VOCAL: [-2, -1, 0, 2, 4, 4, 3, 1, 0, -1], BASS: [7, 6, 5, 3, 1, 0, 0, 0, 0, 0], LOUD: [6, 4, 1, 0, -1, -1, 0, 1, 4, 6] };
  const E = Object.assign({ on: false, preset: 'FLAT', gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], users: [[0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]] }, K.eq || {});
  const clamp = g => isNaN(g) ? 0 : Math.round(Math.max(-12, Math.min(12, g)) * 2) / 2;
  function eqSave() { K.eq = E; save(); eqApply(); }
  function eqApply(now0) {
    const n = P.nodes; if (!n) return;
    const g = E.on ? E.gains : PRESETS.FLAT, top = Math.max(0, ...g);
    n.eq.forEach((b, i) => now0 ? (b.gain.value = g[i]) : ramp(b.gain, g[i]));
    const pre = Math.pow(10, -top / 2 / 20); if (now0) n.pre.gain.value = pre; else ramp(n.pre.gain, pre);
  }
  const userIndex = name => { const m = /^USER ([1-3])$/.exec(name); return m ? m[1] - 1 : -1; };

  // ═══ SERVER: the person's Jellyfin (Jellyfin.kt). The token is what's kept, never the password ═══
  const Jf = {
    lib: { albums: [], artists: [], readAt: 0 }, reading: false, error: '', songs: {}, byId: {},
    get signedIn() { return !!(K.jf.token && K.jf.user && K.jf.server); },
    clean(s) {
      let t = String(s || '').trim().replace(/\/+$/, ''); if (!t) return '';
      if (!/^https?:\/\//i.test(t)) t = 'https://' + t;
      return /^https?:\/\/[^\s/?#]+(:\d+)?(\/[^\s?#]*)?$/i.test(t) ? t : '';
    },
    auth(withToken = true) {
      return 'MediaBrowser Client="Deck 90 iPhone", Device="iPhone", DeviceId="' + K.device + '", Version="' + VERSION + '"' + (withToken && K.jf.token ? ', Token="' + K.jf.token + '"' : '');
    },
    async call(method, path, query = {}, body = null, base = K.jf.server, withToken = true, ms = 20000) {
      const q = Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => enc(k) + '=' + enc(v)).join('&');
      const r = await get(base + path + (q ? '?' + q : ''), { method, headers: Object.assign({ Authorization: this.auth(withToken), Accept: 'application/json' }, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined }, ms);
      if (r.status === 401) { const e = new Error('unauthorized'); e.code = 401; throw e; }
      if (!r.ok) { const e = new Error('HTTP ' + r.status); e.code = r.status; throw e; }
      const t = await r.text(); return t ? json(t) : null;
    },
    why(e, s = K.jf.server) {
      if (/^http:/i.test(s) && location.protocol === 'https:') return 'el iPhone no deja usar un servidor sin https: activá el HTTPS de Tailscale en la PC (tailscale serve) y entrá con https://';
      if (e && e.code === 401) return 'el servidor ya no te reconoce';
      if (e && e.code) return 'el servidor contestó ' + e.code;
      return 'no contesta ' + (s.replace(/^https?:\/\//, '') || 'el servidor') + ': ¿está prendido? Fuera de casa: Tailscale';
    },
    async signIn(addr, user, pw) {
      const s = this.clean(addr);
      if (!s) return 'La dirección no parece la de un servidor: por ejemplo https://max-3090.tu-red.ts.net';
      if (/^http:/i.test(s) && location.protocol === 'https:') return 'El iPhone no deja usar un servidor sin https. Activá el HTTPS de Tailscale en la PC (tailscale serve) y entrá con https://';
      try {
        const r = await this.call('POST', '/Users/AuthenticateByName', {}, { Username: user.slice(0, 128), Pw: pw.slice(0, 256) }, s, false, 30000);
        if (!r || !r.AccessToken || !r.User) return 'El servidor no contestó como Jellyfin';
        K.jf = { server: s, token: r.AccessToken, user: r.User.Id, name: r.User.Name || user }; save();
        this.lib = { albums: [], artists: [], readAt: 0 }; this.songs = {}; this.byId = {}; this.error = '';
        try { localStorage.removeItem(KEY + '-lib'); } catch (_) {}
        return '';
      } catch (e) { return e.code === 401 ? 'Usuario o contraseña incorrectos' : e.code === 404 ? 'En ' + s + ' no hay un Jellyfin' : this.why(e, s).replace(/^./, c => c.toUpperCase()); }
    },
    signOut() { if (this.signedIn) this.call('POST', '/Sessions/Logout').catch(() => {}); K.jf = { server: K.jf.server, name: K.jf.name }; save(); this.lib = { albums: [], artists: [], readAt: 0 }; this.songs = {}; },
    async libraries() { const v = await this.call('GET', '/Users/' + K.jf.user + '/Views'); return ((v && v.Items) || []).filter(i => i.CollectionType === 'music').map(i => i.Id); },
    async all(path, query) {
      const out = [], seen = new Set(), libs = await this.libraries().catch(() => []);
      for (const lib of libs.length ? libs : ['']) {
        for (let start = 0; ;) {
          const r = await this.call('GET', path, Object.assign({}, query, { ParentId: lib, StartIndex: start, Limit: 2000, EnableImages: false, EnableUserData: false, ImageTypeLimit: 0 }), null, K.jf.server, true, 60000);
          const items = (r && r.Items) || [];
          for (const i of items) if (!seen.has(i.Id)) { seen.add(i.Id); out.push(i); }
          start += items.length;
          if (items.length < 2000 || start >= (r.TotalRecordCount || 0)) break;
        }
      }
      return out;
    },
    sortKey: s => norm(s).replace(/^(the|los|las|el|la)\s+/, '').trim(),
    artistIds: o => (o.AlbumArtists || []).map(a => a.Id).filter(id => id && !id.includes(',')).join(','),
    loadCache() { if (this.lib.albums.length) return; const c = json(localStorage.getItem(KEY + '-lib')); if (c && c.server === K.jf.server && c.user === K.jf.user) this.lib = c; },
    async read(force) {
      if (!this.signedIn) return false;
      this.loadCache();
      if (!force && this.lib.albums.length && now() - this.lib.readAt < 6 * 3600000) return true;
      if (this.reading) { for (let t = 0; this.reading && t < 1800; t++) await sleepMs(100); return this.lib.albums.length > 0; }
      this.reading = true;
      try {
        const al = (await this.all('/Users/' + K.jf.user + '/Items', { IncludeItemTypes: 'MusicAlbum', Recursive: true, SortBy: 'SortName', Fields: 'AlbumArtist,ProductionYear' }))
          .map(i => [i.Id, i.Name || 'UNTITLED', i.AlbumArtist || '', i.ProductionYear | 0, this.artistIds(i)]);
        const ar = (await this.all('/Artists/AlbumArtists', { UserId: K.jf.user, SortBy: 'SortName' })).map(i => [i.Id, i.Name || '?']);
        al.sort((a, b) => this.sortKey(a[1]).localeCompare(this.sortKey(b[1]))); ar.sort((a, b) => this.sortKey(a[1]).localeCompare(this.sortKey(b[1])));
        this.lib = { server: K.jf.server, user: K.jf.user, albums: al, artists: ar, readAt: now() }; this.error = '';
        try { localStorage.setItem(KEY + '-lib', JSON.stringify(this.lib)); } catch (_) {}
        return true;
      } catch (e) { this.error = this.why(e); if (e.code === 401) this.expired(); return this.lib.albums.length > 0; }
      finally { this.reading = false; }
    },
    expired() { K.jf = { server: K.jf.server, name: K.jf.name }; save(); },
    album: a => ({ id: a[0], name: a[1], artist: a[2], year: a[3], artistId: a[4] || '' }),
    songsFrom(items) {
      return (items || []).map(i => {
        const src = (i.MediaSources || [])[0] || {}, st = (src.MediaStreams || []).find(x => x.Type === 'Audio') || {};
        const s = { id: i.Id, name: i.Name || 'UNTITLED', artist: (i.Artists || []).filter(Boolean).join(', ') || i.AlbumArtist || '', album: i.Album || '', albumId: i.AlbumId || '',
          n: i.IndexNumber | 0, disc: i.ParentIndexNumber | 0, len: Math.round((i.RunTimeTicks || 0) / 1e7), codec: String(st.Codec || '').toLowerCase(),
          kbps: Math.round(((st.BitRate > 0 ? st.BitRate : src.Bitrate) || 0) / 1000), rate: st.SampleRate | 0, bits: st.BitDepth | 0 };
        this.byId[s.id] = s; return s;
      });
    },
    async songsOf(albumId) {
      if (this.songs[albumId]) return this.songs[albumId];
      const r = await this.call('GET', '/Users/' + K.jf.user + '/Items', { ParentId: albumId, IncludeItemTypes: 'Audio', Recursive: true, SortBy: 'ParentIndexNumber,IndexNumber,SortName', Fields: 'MediaSources' });
      return (this.songs[albumId] = this.songsFrom(r && r.Items));
    },
    async albumsOf(artistId) {
      const mine = this.lib.albums.map(this.album).filter(a => a.artistId === artistId || a.artistId.split(',').includes(artistId));
      if (mine.length) return mine;
      const r = await this.call('GET', '/Users/' + K.jf.user + '/Items', { AlbumArtistIds: artistId, IncludeItemTypes: 'MusicAlbum', Recursive: true, SortBy: 'ProductionYear,SortName', Fields: 'AlbumArtist,ProductionYear' });
      return ((r && r.Items) || []).map(i => this.album([i.Id, i.Name, i.AlbumArtist || '', i.ProductionYear | 0, this.artistIds(i)]));
    },
    async recent() {
      const r = await this.call('GET', '/Users/' + K.jf.user + '/Items', { IncludeItemTypes: 'MusicAlbum', Recursive: true, SortBy: 'DateCreated', SortOrder: 'Descending', Limit: 60, Fields: 'AlbumArtist,ProductionYear' });
      return ((r && r.Items) || []).map(i => this.album([i.Id, i.Name, i.AlbumArtist || '', i.ProductionYear | 0]));
    },
    async shuffle(count = 100) { const r = await this.call('GET', '/Users/' + K.jf.user + '/Items', { IncludeItemTypes: 'Audio', Recursive: true, SortBy: 'Random', Limit: count, Fields: 'MediaSources' }); return this.songsFrom(r && r.Items); },
    async search(text) {
      const words = norm(text).split(/\s+/).filter(Boolean), hit = s => { const k = norm(s); return words.every(w => k.includes(w)); };
      const ar = this.lib.artists.filter(a => hit(a[1])).slice(0, 30), al = this.lib.albums.filter(a => hit(a[1] + ' ' + a[2])).slice(0, 60).map(this.album);
      let so = []; try { const r = await this.call('GET', '/Users/' + K.jf.user + '/Items', { SearchTerm: text.trim().slice(0, 100), IncludeItemTypes: 'Audio', Recursive: true, Limit: 60, Fields: 'MediaSources' }); so = this.songsFrom(r && r.Items); } catch (_) {}
      return [ar, al, so];
    },
    async lists() {
      const r = await this.call('GET', '/Users/' + K.jf.user + '/Items', { IncludeItemTypes: 'Playlist', Recursive: true, SortBy: 'SortName', Fields: 'ChildCount', EnableImages: false });
      return ((r && r.Items) || []).filter(i => !i.MediaType || i.MediaType === 'Audio').map(i => ({ id: i.Id, name: i.Name || 'LISTA', count: i.ChildCount | 0 }));
    },
    async listSongs(id) { const r = await this.call('GET', '/Playlists/' + id + '/Items', { UserId: K.jf.user, Fields: 'MediaSources', EnableImages: false }, null, K.jf.server, true, 60000); return this.songsFrom(r && r.Items); },
    async prefs() { return (await this.call('GET', '/DisplayPreferences/deck90', { userId: K.jf.user, client: 'deck90' })) || {}; },
    async place(id) { try { const c = (await this.prefs()).CustomPrefs || {}; return c['list:' + id] ? json(c['list:' + id]) : null; } catch (_) { return null; } },
    async placeSet(id, song, i, t) {
      try {
        const r = await this.prefs(), c = r.CustomPrefs || {};
        c['list:' + id] = JSON.stringify({ song, i, t, at: now() });
        r.Id = r.Id || 'deck90'; r.Client = 'deck90'; r.CustomPrefs = c;
        await this.call('POST', '/DisplayPreferences/deck90', { userId: K.jf.user, client: 'deck90' }, r);
      } catch (_) {}
    },
    stream(id) {
      return K.jf.server + '/Audio/' + id + '/universal?UserId=' + K.jf.user + '&DeviceId=' + K.device + '&MaxStreamingBitrate=140000000' +
        '&Container=' + enc('flac,mp3,aac,m4a|aac,m4b|aac,m4a|alac,wav') + '&TranscodingContainer=' + (can.flac() ? 'flac' : 'aac') + '&TranscodingProtocol=http&AudioCodec=' + (can.flac() ? 'flac' : 'aac') + '&ApiKey=' + K.jf.token;
    },
    // the meters' copy of a song on the iPhone (the Tap): MP3, made by Jellyfin, from its start
    tapUrl(id) {
      return K.jf.server + '/Audio/' + id + '/universal?UserId=' + K.jf.user + '&DeviceId=' + K.device + '-vu&MaxStreamingBitrate=192000&Container=mp3' +
        '&TranscodingContainer=mp3&TranscodingProtocol=http&AudioCodec=mp3&ApiKey=' + K.jf.token;
    },
    image: id => K.jf.server && id ? K.jf.server + '/Items/' + id + '/Images/Primary?maxHeight=512&quality=85' : '',
    quality(s) {
      if (!s) return '';
      const c = { flac: 'FLAC', alac: 'ALAC', mp3: 'MP3', aac: 'AAC', opus: 'OPUS', vorbis: 'OGG', pcm_s16le: 'WAV', pcm_s24le: 'WAV', pcm_s32le: 'WAV', '': '' }[s.codec] ?? s.codec.toUpperCase().slice(0, 5);
      const lossless = ['FLAC', 'ALAC', 'WAV'].includes(c), khz = s.rate > 0 ? (s.rate % 1000 === 0 ? String(s.rate / 1000) : (s.rate / 1000).toFixed(1)) : '';
      return lossless && s.bits > 0 && khz ? c + ' ' + s.bits + '/' + khz : !lossless && s.kbps > 0 ? c + ' ' + s.kbps : c;
    },
  };
  const jfNowSong = () => K.jfQueue[K.jfIndex] || null;
  let jfSkips = 0, jfStartedAt = 0;
  async function playServer(songs, at, pos = 0, list = '') {
    if (!songs.length) return;
    K.jfList = list; K.jfQueue = songs.slice(0, 500); K.jfIndex = Math.max(0, Math.min(at, K.jfQueue.length - 1)); K.jfPos = pos; K.mode = 'server'; save();
    scanning = false; clearInterval(scanT); powerOn(); Now.error = ''; Now.song = '';
    jfSkips = 0; unlock(); jfPlayIndex(K.jfIndex, pos);
  }
  async function jfPlayIndex(i, pos = 0) {
    const s = K.jfQueue[i]; if (!s) return;
    K.jfIndex = i; K.jfPos = pos; save(); jfStartedAt = now(); media();
    const ok = await start(Jf.stream(s.id), false);
    if (!ok) { jfDropped(); return; }
    if (pos > 0) try { P.use.currentTime = pos / 1000; } catch (_) {}
    media();
  }
  function jfNext(user) {
    const q = K.jfQueue; if (!q.length) return;
    if (K.rep === 2 && !user) return jfPlayIndex(K.jfIndex);
    let i;
    if (K.rand && q.length > 1) { do { i = Math.floor(Math.random() * q.length); } while (i === K.jfIndex); }
    else i = K.jfIndex + 1;
    if (i >= q.length) { if (K.rep === 1 || user) i = 0; else { pause(); K.jfIndex = 0; K.jfPos = 0; save(); return; } }
    jfPlayIndex(i);
  }
  function jfPrev() { if (P.use && P.use.currentTime > 3) { P.use.currentTime = 0; P.use.play().catch(() => {}); return; } jfPlayIndex(Math.max(0, K.jfIndex - 1)); }
  function jfEnded() { jfSkips = 0; jfNext(false); }
  async function jfDropped() {
    if (K.mode !== 'server') return;
    const ok = await Jf.call('GET', '/Users/' + K.jf.user).then(() => true, e => e.code === 401 ? false : null);
    if (ok === false) { Jf.expired(); Now.error = 'SIGN IN'; return; }
    if (ok === null) { Now.error = 'NO SERVER'; P.buffering = false; return; }
    if (jfSkips < 3 && K.jfIndex + 1 < K.jfQueue.length) { jfSkips++; jfNext(true); } else { Now.error = 'NO SERVER'; P.buffering = false; }
  }
  function toServer() {
    K.mode = 'server'; save(); Now.error = '';
    if (!Jf.signedIn) { pause(); toast('SERVER · tu música de Jellyfin: poné el servidor, el usuario y la contraseña'); call('faceJf', 'login'); return; }
    Jf.read();
    if (K.jfQueue.length) { playServer(K.jfQueue, K.jfIndex, K.jfPos, K.jfList); toast('MODE · SERVER · ' + (K.jf.name || '')); }
    else { pause(); toast('MODE · SERVER · ' + (K.jf.name || '') + ' · elegí qué escuchar'); call('faceJf', 'browse'); }
  }
  async function jfAlbumStep(back) {
    const now0 = (jfNowSong() || {}).albumId || '';
    await Jf.read(); const all = Jf.lib.albums; if (!all.length) return;
    const i = all.findIndex(a => a[0] === now0), next = Jf.album(all[i < 0 ? 0 : (i + (back ? -1 : 1) + all.length) % all.length]);
    try { const songs = await Jf.songsOf(next.id); if (songs.length) { playServer(songs, 0); toast('ALBUM · ' + next.name + (next.artist ? ' · ' + next.artist : '')); } } catch (_) {}
  }
  function jfState() {
    const a = P.use, q = K.jfQueue, i = K.jfIndex, s = q[i], here = K.mode === 'server' && !!a && !!a.src && a.src !== SILENT;
    const len = here && isFinite(a.duration) && a.duration > 0 ? a.duration : (s ? s.len : 0);
    return { signedIn: Jf.signedIn, server: K.jf.server || '', name: K.jf.name || '', reading: Jf.reading, albums: Jf.lib.albums.length, artists: Jf.lib.artists.length, error: Jf.error,
      source: 'SRV', tel: false, n: s ? i + 1 : 0, total: q.length, track: s ? s.n : 0, title: s ? s.name : '', artist: s ? s.artist : '', album: s ? s.album : '', albumId: s ? s.albumId : '',
      len, pos: here ? a.currentTime : K.jfPos / 1000, rand: K.rand, rep: K.rep };
  }
  // where a list is goes back to Jellyfin every 15 s while it plays (the PC's DM-90 goes on from there, and back)
  setInterval(() => { if (K.mode === 'server' && K.jfList && isPlaying()) { const s = jfNowSong(); if (s) Jf.placeSet(K.jfList, s.id, K.jfIndex, Math.round(P.use.currentTime)); } }, 15000);
  setInterval(() => { if (K.mode === 'server' && P.use && isPlaying()) { K.jfPos = Math.round(P.use.currentTime * 1000); save(); } }, 5000);

  async function jfList(req, kind, id, text) {
    const o = { kind, id };
    const album = a => ({ t: 'album', id: a.id, name: a.name, sub: [a.artist, a.year > 0 ? String(a.year) : ''].filter(Boolean).join(' · ') });
    const song = (x, i) => ({ t: 'song', id: x.id, i, name: x.name, sub: [x.artist, x.album].filter(Boolean).join(' · '), n: x.n, len: x.len, q: Jf.quality(x) });
    try {
      if (['albums', 'artists', 'search'].includes(kind) && !Jf.lib.albums.length) await Jf.read();
      else if (kind !== 'queue') Jf.read();
      let items = [];
      if (kind === 'albums') items = Jf.lib.albums.map(a => album(Jf.album(a)));
      else if (kind === 'artists') items = Jf.lib.artists.map(a => ({ t: 'artist', id: a[0], name: a[1] }));
      else if (kind === 'artist') { items = (await Jf.albumsOf(id)).map(album); const a = Jf.lib.artists.find(x => x[0] === id); o.title = a ? a[1] : ''; }
      else if (kind === 'album') { const l = await Jf.songsOf(id); items = l.map(song); const a = Jf.lib.albums.find(x => x[0] === id); o.title = a ? a[1] : (l[0] || {}).album || ''; }
      else if (kind === 'recent') items = (await Jf.recent()).map(album);
      else if (kind === 'lists') items = (await Jf.lists()).map(l => ({ t: 'plist', id: l.id, name: l.name, sub: l.count + (l.count === 1 ? ' tema' : ' temas') }));
      else if (kind === 'plist') {
        items = (await Jf.listSongs(id)).map(song);
        const p = await Jf.place(id);
        if (p) { let at = items[p.i] && items[p.i].id === p.song ? p.i : items.findIndex(x => x.id === p.song); if (at >= 0) o.place = at; }
      }
      else if (kind === 'queue') items = K.jfQueue.map(song);
      else if (kind === 'search') { const [ar, al, so] = await Jf.search(text); items = ar.map(a => ({ t: 'artist', id: a[0], name: a[1] })).concat(al.map(album), so.map((x, i) => Object.assign(song(x, i), { t: 'found' }))); }
      o.items = items; o.albums = Jf.lib.albums.length; o.artists = Jf.lib.artists.length; o.tel = false;
      o.error = !Jf.signedIn ? 'signed out' : '';
    } catch (e) { o.items = []; o.error = e.code === 401 ? (Jf.expired(), 'signed out') : Jf.why(e); }
    call('faceJfList', req, o);
  }
  async function jfPlay(kind, id, index) {
    try {
      let songs = [], at = index, pos = 0, list = '';
      if (kind === 'album') songs = await Jf.songsOf(id);
      else if (kind === 'shuffle') { songs = await Jf.shuffle(100); at = 0; }
      else if (kind === 'artist') { for (const a of await Jf.albumsOf(id)) { songs = songs.concat(await Jf.songsOf(a.id)); if (songs.length >= 500) break; } at = 0; }
      else if (kind === 'found') { const s = Jf.byId[id]; songs = s && s.albumId ? await Jf.songsOf(s.albumId) : s ? [s] : []; at = Math.max(0, songs.findIndex(x => x.id === id)); }
      else if (kind === 'queue') { if (index < K.jfQueue.length) { K.mode = 'server'; unlock(); jfPlayIndex(index); } return; }
      else if (kind === 'plist') { songs = await Jf.listSongs(id); const p = await Jf.place(id), s = songs[index]; pos = p && s && p.song === s.id ? (p.t | 0) * 1000 : 0; list = id; }
      if (!songs.length) { toast('SERVER · ' + (Jf.error || 'no hay temas')); return; }
      playServer(songs, at, pos, list);
    } catch (e) { toast('SERVER · ' + Jf.why(e)); }
  }

  // ═══ LAST.FM and LISTENBRAINZ (LastFm.kt, ListenBrainz.kt): the same songs, at the same moments ═══
  // md5 for Last.fm's signature (RFC 1321)
  function md5(str) {
    const b = new TextEncoder().encode(str), n = ((b.length + 8) >> 6) + 1, w = new Uint32Array(n * 16);
    for (let i = 0; i < b.length; i++) w[i >> 2] |= b[i] << ((i % 4) * 8);
    w[b.length >> 2] |= 0x80 << ((b.length % 4) * 8); w[n * 16 - 2] = b.length * 8;
    const S4 = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21], T = Array.from({ length: 64 }, (_, i) => (Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0);
    let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
    for (let o = 0; o < w.length; o += 16) {
      let a = a0, bb = b0, c = c0, d = d0;
      for (let i = 0; i < 64; i++) {
        let f, g; const r = i >> 4;
        if (r === 0) { f = (bb & c) | (~bb & d); g = i; } else if (r === 1) { f = (d & bb) | (~d & c); g = (5 * i + 1) % 16; }
        else if (r === 2) { f = bb ^ c ^ d; g = (3 * i + 5) % 16; } else { f = c ^ (bb | ~d); g = (7 * i) % 16; }
        const t = d; d = c; c = bb;
        const x = (a + f + T[i] + w[o + g]) >>> 0, s = S4[r * 4 + (i % 4)];
        bb = (bb + ((x << s) | (x >>> (32 - s)))) >>> 0; a = t;
      }
      a0 = (a0 + a) >>> 0; b0 = (b0 + bb) >>> 0; c0 = (c0 + c) >>> 0; d0 = (d0 + d) >>> 0;
    }
    return [a0, b0, c0, d0].map(v => [0, 8, 16, 24].map(s => ((v >>> s) & 255).toString(16).padStart(2, '0')).join('')).join('');
  }
  const L = K.lfm, B = K.lbz;
  if (!Array.isArray(L.queue)) L.queue = []; if (!Array.isArray(B.queue)) B.queue = [];
  const Lfm = {
    API: 'https://ws.audioscrobbler.com/2.0/', sentAt: 0, proUntil: 0,
    get signedIn() { return !!L.session; },
    status() { return { hasKey: !!(L.key && L.secret), signedIn: this.signedIn, user: L.user || '', waiting: !!L.token, sent: L.sent | 0, queued: L.queue.length }; },
    sign(p) { return md5(Object.keys(p).sort().map(k => k + p[k]).join('') + L.secret); },
    async call(method, params, post, signed = true) {
      const p = { method, api_key: L.key }; for (const [k, v] of Object.entries(params)) if (v !== '' && v != null) p[k] = String(v);
      if (signed) p.api_sig = this.sign(p); p.format = 'json';
      const body = Object.entries(p).map(([k, v]) => enc(k) + '=' + enc(v)).join('&');
      const r = post ? await xget(this.API, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body }) : await xget(this.API + '?' + body);
      const j = json(await r.text()) || {};
      if (j.error) { const e = new Error(j.message || 'error'); e.code = j.error; throw e; }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return j;
    },
    lost(e) { if (e && [4, 9, 10, 26].includes(e.code)) { delete L.session; save(); } },
    async begin(key, secret) {
      const k = key.trim(), s = secret.trim();
      if (k || s) {
        if (!/^[0-9a-f]{32}$/i.test(k) || !/^[0-9a-f]{32}$/i.test(s)) return [null, 'La API key y el secret son de 32 letras y números (los da Last.fm al crear la cuenta de API)'];
        if (k !== L.key || s !== L.secret) { L.key = k; L.secret = s; delete L.session; delete L.user; } save();
      }
      if (!L.key || !L.secret) return [null, 'Falta la API key y el secret'];
      try { const t = (await this.call('auth.getToken', {}, false)).token; L.token = t; save(); return ['https://www.last.fm/api/auth/?api_key=' + enc(L.key) + '&token=' + enc(t), '']; }
      catch (e) { return [null, e.code === 10 || e.code === 26 ? 'Last.fm no reconoce esa API key' : 'No contesta Last.fm (' + e.message + ')']; }
    },
    async finish() {
      if (!L.token) return 'Primero CONECTAR';
      try { const r = (await this.call('auth.getSession', { token: L.token }, false)).session; L.session = r.key; L.user = r.name; delete L.token; save(); this.flush(); return ''; }
      catch (e) { return e.code === 14 ? 'Todavía no autorizaste a Deck 90 en la página de Last.fm' : e.message ? 'No contesta Last.fm (' + e.message + ')' : 'error'; }
    },
    signOut() { delete L.session; delete L.user; delete L.token; save(); },
    fields(t, i) {
      const n = i == null ? '' : '[' + i + ']', o = { ['artist' + n]: t.artist.slice(0, 200), ['track' + n]: t.title.slice(0, 200) };
      if (t.album) o['album' + n] = t.album.slice(0, 200); if (t.dur > 0 && t.dur < 36000) o['duration' + n] = t.dur; if (i != null) o['timestamp' + n] = Math.floor(t.at / 1000);
      return o;
    },
    nowPlaying(t) { if (this.signedIn) this.call('track.updateNowPlaying', Object.assign(this.fields(t), { sk: L.session }), true).catch(e => this.lost(e)); },
    scrobble(t) { if (!this.signedIn || !(t.at > 0)) return; L.queue.push(t); if (L.queue.length > 1000) L.queue.splice(0, L.queue.length - 1000); save(); this.flush(); },
    async flush() {
      while (this.signedIn && L.queue.length) {
        const batch = L.queue.slice(0, 50), p = { sk: L.session };
        batch.forEach((t, i) => Object.assign(p, this.fields(t, i)));
        try { await this.call('track.scrobble', p, true); } catch (e) { this.lost(e); return; }
        L.queue.splice(0, batch.length); L.sent = (L.sent | 0) + batch.length; save(); this.sentAt = now();
      }
    },
    // which way round a radio's "A - B" goes (Last.fm's listeners, or MusicBrainz's recordings each way)
    async flipped(a, b) {
      if (L.key && now() > this.proUntil) {
        const listeners = async (ar, tr) => { try { return +((await this.call('track.getInfo', { artist: ar, track: tr, autocorrect: 1 }, false, false)).track || {}).listeners || 0; } catch (e) { if (e.code === 6) return 0; throw e; } };
        try { const as = await listeners(a, b), flip = await listeners(b, a); return flip > as * 3 && flip > 50; }
        catch (e) { if (!/pro required/i.test(e.message || '')) return null; this.proUntil = now() + 86400000; }
      }
      try { const as = (await mbCount(a, b)) * 100; await sleepMs(1100); const flip = (await mbCount(b, a)) * 100; return flip > as * 3 && flip > 50; } catch (_) { return null; }
    },
  };
  async function mbCount(artist, title) {
    const c = t => t.replace(/["\\]/g, ' ').trim();
    const r = await xget('https://musicbrainz.org/ws/2/recording?query=' + enc('artist:"' + c(artist) + '" AND recording:"' + c(title) + '"') + '&limit=1&fmt=json', { headers: { Accept: 'application/json' } }, 8000);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return (await r.json()).count | 0;
  }
  const Lbz = {
    API: 'https://api.listenbrainz.org/1/', sentAt: 0,
    get signedIn() { return !!B.token; },
    status() { return { signedIn: this.signedIn, user: B.user || '', sent: B.sent | 0, queued: B.queue.length }; },
    async call(method, endpoint, body, token = B.token) {
      const r = await xget(this.API + endpoint, { method, headers: Object.assign({ Authorization: 'Token ' + token }, body ? { 'Content-Type': 'application/json' } : {}), body: body ? JSON.stringify(body) : undefined }, 15000);
      const j = json(await r.text()) || {};
      if (!r.ok) { const e = new Error(j.error || 'HTTP ' + r.status); e.code = r.status; throw e; }
      return j;
    },
    lost(e) { if (e && e.code === 401) { delete B.token; save(); } },
    async connect(token) {
      const t = token.trim();
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t)) return 'El token tiene 36 letras, números y guiones (está en listenbrainz.org/settings)';
      try {
        const r = await this.call('GET', 'validate-token', null, t);
        if (!r.valid || !r.user_name) return 'ListenBrainz no reconoce ese token';
        B.token = t; B.user = String(r.user_name).slice(0, 64); save(); this.flush(); return '';
      } catch (e) { return e.code === 401 ? 'ListenBrainz no reconoce ese token' : 'No contesta ListenBrainz (' + e.message + ')'; }
    },
    signOut() { delete B.token; delete B.user; save(); },
    meta(t) {
      const info = { media_player: 'Deck 90 for iPhone', submission_client: 'Deck 90 for iPhone', submission_client_version: VERSION };
      if (t.dur > 0 && t.dur < 36000) info.duration_ms = t.dur * 1000;
      const m = { artist_name: t.artist.slice(0, 200), track_name: t.title.slice(0, 200) }; if (t.album) m.release_name = t.album.slice(0, 200);
      m.additional_info = info; return m;
    },
    nowPlaying(t) { if (this.signedIn) this.call('POST', 'submit-listens', { listen_type: 'playing_now', payload: [{ track_metadata: this.meta(t) }] }).catch(e => this.lost(e)); },
    scrobble(t) { if (!this.signedIn || !(t.at > 0)) return; B.queue.push({ listened_at: Math.floor(t.at / 1000), track_metadata: this.meta(t) }); if (B.queue.length > 1000) B.queue.splice(0, B.queue.length - 1000); save(); this.flush(); },
    async flush() {
      while (this.signedIn && B.queue.length) {
        const batch = B.queue.slice(0, 100);
        try { await this.call('POST', 'submit-listens', { listen_type: batch.length === 1 ? 'single' : 'import', payload: batch }); } catch (e) { this.lost(e); return; }
        B.queue.splice(0, batch.length); B.sent = (B.sent | 0) + batch.length; save(); this.sentAt = now();
      }
    },
  };
  // the Scrobbler (LastFm.kt): "playing now" after 5 s, a scrobble when it ends heard half of it, 4 minutes, or 90 s of radio
  const sc = { cur: null, heard: 0, told: false, at: 0 };
  const split = icy => { const m = /^(.+?)\s+[-–—]\s+(.+)$/.exec(icy.trim()); return m && m[1].trim().length >= 2 && m[2].trim().length >= 2 ? [m[1].trim(), m[2].trim()] : null; };
  const enough = (dur, ms) => dur > 30 ? ms >= Math.min(dur * 500, 240000) : dur === 0 && ms >= 90000;

  // ═══ 0.1.66: THE RADIO'S COVERS (Covers.kt): "Artist - Song" looked up in Apple's iTunes Search (no key, and it lets a
  // page ask), the record's picture at 600 px for the face and the lock screen. A result counts only when its artist and
  // its song are the two halves of what the station said (either way round), a live take or a remix only when it said so ═══
  const Cov = {
    cache: new Map(),
    norm: s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]+/g, '').replace(/[(\[][^)\]]*[)\]]/g, ' ')
      .replace(/\b(feat|ft|featuring)\b.*$/, ' ').replace(/&/g, ' y ').replace(/[^a-z0-9]+/g, ' ').trim(),
    words: s => s.split(' ').filter(Boolean),
    within(x, y) {
      const [a, b] = Cov.words(x).length <= Cov.words(y).length ? [x, y] : [y, x];
      const wb = new Set(Cov.words(b)), wa = Cov.words(a);
      return wa.length > 0 && wa.every(w => wb.has(w));
    },
    ODD: /\b(live|en vivo|ao vivo|en directo|karaoke|remix|remixed|rework|extended|club mix|dub mix|demo|acoustic|acustico|unplugged|instrumental|tribute|cover|version karaoke|8 bit)\b/i,
    pick(o, a, b, said) {
      const list = o && Array.isArray(o.results) ? o.results : [];
      const na = Cov.norm(a), nb = Cov.norm(b), odd = Cov.ODD.test(said);
      let best = null, top = -Infinity, topYear = '';
      for (const r of list) {
        const art = r && r.artworkUrl100; if (!art) continue;
        const ar = Cov.norm(r.artistName), tr = Cov.norm(r.trackName);
        if (!ar || !tr) continue;
        const fits = (artist, song) => !!artist && !!song && Cov.within(ar, artist) &&
          (tr === song || tr.startsWith(song + ' ') || song.startsWith(tr + ' ') || Cov.within(tr, song) && Cov.words(tr).length >= 2);
        if (!fits(na, nb) && !fits(nb, na)) continue;
        let score = 0;
        if (tr === nb || tr === na) score += 3;
        if (ar === na || ar === nb) score += 2;
        if (Cov.ODD.test((r.trackName || '') + ' ' + (r.collectionName || ''))) score += odd ? 2 : -5;
        if (/\b(greatest hits|grandes exitos|best of|lo mejor|hits)\b/i.test(r.collectionName || '')) score -= 1;
        const year = String(r.releaseDate || '').slice(0, 4);
        if (score > top || score === top && year && year < topYear) {      // a tie: the oldest, the record it came out on
          top = score; topYear = year;
          best = { url: art.replace(/\/\d+x\d+bb\./, '/600x600bb.'), artist: r.artistName || '', title: r.trackName || '', album: r.collectionName || '', year };
        }
      }
      return best;
    },
    // what's asked: both halves without brackets; and, when a half names several artists, only the first of them
    terms(a, b) {
      const clean = s => s.replace(/[(\[][^)\]]*[)\]]/g, ' ').replace(/\s+/g, ' ').trim();
      const first = s => clean(s).split(/\s*(?:\/|;|\s&\s|\s(?:feat|ft|featuring)\.?\s)\s*/i)[0];
      const t0 = (clean(a) + ' ' + clean(b)).slice(0, 120), t1 = (first(a) + ' ' + first(b)).slice(0, 120);
      return [t0, t1 !== t0 ? t1 : ''];
    },
    async find(said, cc) {
      const ab = split(said); if (!ab) return null;
      const key = Cov.norm(said);
      if (Cov.cache.has(key)) return Cov.cache.get(key);
      const terms = Cov.terms(ab[0], ab[1]), cs = [...new Set([/^[A-Z]{2}$/.test(String(cc || '').toUpperCase()) ? String(cc).toUpperCase() : '', 'US'].filter(Boolean))];
      let found = null, asked = false;
      // the whole names in the station's store, then in the US one; then the first artist alone ("A/B", "A & B", "A feat. B")
      for (const [term, c] of [[terms[0], cs[0]], [terms[0], cs[1]], [terms[1], cs[0]]]) {
        if (!term || !c) continue;
        let o = null;
        try { const r = await fetch('https://itunes.apple.com/search?term=' + enc(term) + '&entity=song&limit=15&country=' + c, { signal: AbortSignal.timeout(8000) }); if (r.ok) o = await r.json(); } catch (_) {}
        if (!o) continue;
        asked = true;
        found = Cov.pick(o, ab[0], ab[1], said); if (found) break;
      }
      if (asked) { Cov.cache.set(key, found); if (Cov.cache.size > 200) Cov.cache.delete(Cov.cache.keys().next().value); }
      return found;
    },
  };
  let coverSong = '', cover = null;
  function coverTick() {
    const st = current(), song = Now.power && K.mode === 'radio' ? Now.song : '';
    if (song === coverSong) return;
    coverSong = song; cover = null;
    if (song) Cov.find(song, st ? st.cc : '').then(c => { if (coverSong === song && c) { cover = c; media(); } }).catch(() => {});
  }
  function scrobbleTick() {
    const t0 = now(), played = sc.at && isPlaying() ? t0 - sc.at : 0; sc.at = t0;
    if (!Lfm.signedIn && !Lbz.signedIn) return;
    let t = null;
    if (Now.power && K.mode === 'radio') {
      if (Now.song !== icySeen) {
        const icy = icySeen = Now.song; icyTrack = null;
        const ab = split(icy);
        if (ab) Lfm.flipped(ab[0], ab[1]).then(flip => { if (icySeen === icy) icyTrack = flip ? { artist: ab[1], title: ab[0], album: '', dur: 0 } : { artist: ab[0], title: ab[1], album: '', dur: 0 }; });
      }
      t = icyTrack;
    } else if (Now.power && K.mode === 'server') {
      const s = jfNowSong(); if (s && s.artist && s.name) t = { artist: s.artist, title: s.name, album: s.album, dur: s.len };
    }
    const same = t && sc.cur && t.artist === sc.cur.artist && t.title === sc.cur.title;
    if (!same) {
      if (sc.cur && enough(sc.cur.dur, sc.heard)) { Lfm.scrobble(sc.cur); Lbz.scrobble(sc.cur); }
      sc.cur = t ? Object.assign({}, t, { at: t0 }) : null; sc.heard = 0; sc.told = false; return;
    }
    sc.heard += played;
    if (!sc.told && sc.heard >= 5000) { sc.told = true; Lfm.nowPlaying(sc.cur); Lbz.nowPlaying(sc.cur); }
  }
  const lfmName = () => Lfm.signedIn && Lbz.signedIn ? 'SCROBBLE' : Lbz.signedIn ? 'LISTENBRAINZ' : 'LAST.FM';
  on(document, 'visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (L.token && !L.session) Lfm.finish().then(err => call('faceLfm', err, Lfm.status()));   // back from Last.fm's page
    if (P.ctx && P.ctx.state !== 'running' && isPlaying()) P.ctx.resume().catch(() => {});
  });

  // ═══ THE LOCK SCREEN (Media Session): what plays, its picture, and ▶ ⏸ ⏭ ⏮ ═══
  let mediaKey = '';
  function media() {
    if (!('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    let m;
    if (K.mode === 'server') { const s = jfNowSong(); m = s ? { title: s.name, artist: s.artist, album: s.album, art: Jf.image(s.albumId) } : { title: 'Deck 90', artist: 'SERVER', album: '', art: '' }; }
    else { const st = current(); m = { title: Now.song || (st ? st.name : 'Deck 90'), artist: st ? (Now.song ? st.name + ' · ' : '') + (K.onTuned ? 'MUNDO' : label(K.band) + ' ' + K.slot + (st.freq ? ' · ' + st.freq : '')) : '', album: cover ? [cover.album, cover.year].filter(Boolean).join(' · ') : 'Deck 90', art: cover ? cover.url : '' }; }
    const key = JSON.stringify(m);
    if (key !== mediaKey) {
      mediaKey = key;
      try { ms.metadata = new MediaMetadata({ title: m.title, artist: m.artist, album: m.album, artwork: m.art ? [{ src: m.art, sizes: cover && m.art === cover.url ? '600x600' : '512x512' }] : [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] }); } catch (_) {}
    }
    try { ms.playbackState = isPlaying() ? 'playing' : 'paused'; } catch (_) {}
  }
  if ('mediaSession' in navigator) {
    const h = (a, f) => { try { navigator.mediaSession.setActionHandler(a, f); } catch (_) {} };
    h('play', () => { if (P.use && P.use.src && P.use.src !== SILENT) { P.use.play().catch(() => {}); powerOn(); } else keyDo('sel', false); });
    h('pause', () => pause());
    h('nexttrack', () => keyDo('next', false));
    h('previoustrack', () => keyDo('prev', false));
  }

  // ═══ THE KEYS (MainActivity.key) ═══
  const NOT_HERE = { aux: 'AUX · en el iPhone una página no puede manejar la música de otras apps',
    slot: 'CD · el iPhone no lee lectoras de CD: el CD anda en la app de Android y en la PC', eject: 'RADIO · MODE pasa al SERVER (tu Jellyfin)',
    usbpick: 'USB · el iPhone no deja que una página lea un pendrive', discs: 'USB · el iPhone no deja que una página lea un pendrive', rip: 'RIP · el CD anda en la app de Android y en la PC',
    discprev: 'USB · no hay pendrive en el iPhone', discnext: 'USB · no hay pendrive en el iPhone' };
  function keyDo(k, hold) {
    if (k !== 'scan' && scanning) { scanning = false; clearInterval(scanT); }
    if (!Now.power && !(k === 'pwr' && !hold || k === 'sel' || k.startsWith('src:') || k === 'band' && !hold || /^(m[1-6]|mem\d{1,2}|band:.+)$/.test(k))) return;
    unlock();
    if (k === 'mode') { if (hold) return; if (K.mode === 'server') toRadio(); else toServer(); return; }
    if (k.startsWith('src:')) {
      const src = k.slice(4), off = !Now.power; if (off) powerOn();
      if (src === 'radio') { if (K.mode !== 'radio' || off) toRadio(); return; }
      if (src === 'server') { if (K.mode === 'server' && !off) { call('faceJf', 'browse'); return; } toServer(); return; }
      toast(NOT_HERE[src === 'cd' ? 'slot' : src === 'usb' ? 'usbpick' : 'aux'] || 'No está en el iPhone'); return;
    }
    if (k === 'even' && P.graphOff && K.own !== true) { toast('VOLUMEN PAREJO · en el iPhone, con MENÚ → SONIDO DECK 90 prendido', 3500); return; }
    if (k === 'even') { K.even = !K.even; save(); toast('VOLUMEN PAREJO · ' + (K.even ? 'las radios suenan parejas' : 'cada radio con su volumen')); return; }
    if (k === 'mode:radio') { toRadio(); return; }
    if (k === 'weather') { wantWeather(); return; }
    if (NOT_HERE[k] && !(k === 'eject' && K.mode === 'server')) { toast(NOT_HERE[k], 3000); return; }
    if (K.mode === 'server' && Now.power && serverKey(k, hold)) return;
    if (k === 'pwr' && hold) {
      const m = sleepStep(); flashSet(m > 0 ? 'SLEEP ' + m : 'SLEEP OFF');
      toast(m > 0 ? 'SLEEP · se apaga sola en ' + m + ' minutos, a las ' + new Date(SLEEP.at).toTimeString().slice(0, 5) + ' (PWR apretado otra vez: más tiempo o sin apagado)' : 'SLEEP · sin apagado automático');
      return;
    }
    if (k === 'pwr' && Now.power) { sleepCancel(); pause(); powerOff('GOOD BYE'); return; }
    if (k === 'pwr' || !Now.power && (k === 'band' || k === 'sel')) {
      powerOn();
      if (K.mode === 'server') { if (K.jfQueue.length) playServer(K.jfQueue, K.jfIndex, K.jfPos, K.jfList); else toServer(); }
      else { const st = current(); if (st) playStation(st); }
      return;
    }
    if (k === 'sel') {
      if (isPlaying()) { pause(); toast('RADIO · pausa'); return; }
      powerOn(); const st = current(); if (st) playStation(st); return;
    }
    if (k === 'band' && hold) { if (!current()) { toast('Primero sintonizá una radio y después BAND apretado y el número'); return; } memoUntil = now() + 6000; toast('A.MEM · tocá el 1–6 donde guardarla (mantenelo apretado para el 7–12)'); return; }
    if (k === 'band') { const next = K.band === LOCAL ? K.lastBand : ORDER[(ORDER.indexOf(K.band) + 1) % ORDER.length]; tune(next, 1); toast('BAND · ' + label(next) + ' · doce memorias (1–6, y 7–12 manteniendo apretado)'); return; }
    let m;
    if ((m = /^m([1-6])$/.exec(k))) { const n = +m[1] + (hold ? 6 : 0); if (now() < memoUntil) { memoUntil = 0; keep(n); } else tune(K.band, n); return; }
    if (k === 'band:LOCAL') { loc(false); return; }
    if (k.startsWith('band:')) { const b = k.slice(5); if (ORDER.includes(b)) { tune(b, 1); toast('BAND · ' + label(b)); } return; }
    if ((m = /^mem(\d{1,2})$/.exec(k))) { tune(K.band, Math.max(1, Math.min(SLOTS, +m[1]))); return; }
    if ((m = /^keep(\d{1,2})$/.exec(k))) { keep(Math.max(1, Math.min(SLOTS, +m[1]))); return; }
    if (k === 'next' || k === 'prev') { step(k === 'next' ? 1 : -1); return; }
    if (k === 'scan') { scanSet(!scanning); return; }
    if (k === 'volup') { volume(0.05); return; }
    if (k === 'voldown') { volume(-0.15); return; }
    if (k === 'att') { volume('att'); return; }
    if (k === 'loc') { loc(hold); return; }
  }
  function serverKey(k, hold) {
    const q = K.jfQueue, here = !!P.use && !!P.use.src && P.use.src !== SILENT;
    if (!Jf.signedIn && ['sel', 'next', 'prev', 'band', 'eject', 'slot'].includes(k)) { toast('SERVER · tu música de Jellyfin: poné el servidor, el usuario y la contraseña'); call('faceJf', 'login'); return true; }
    if (k === 'eject' || k === 'slot' || k === 'jfbrowse') { call('faceJf', 'browse'); return true; }
    if (k === 'sel') { if (isPlaying()) pause(); else if (here) { P.use.play().catch(() => {}); powerOn(); } else if (q.length) playServer(q, K.jfIndex, K.jfPos, K.jfList); else call('faceJf', 'browse'); return true; }
    if (k === 'next') { if (q.length) jfNext(true); return true; }
    if (k === 'prev') { if (q.length) jfPrev(); return true; }
    let m;
    if ((m = /^m([1-6])$/.exec(k)) || (m = /^mem(\d{1,3})$/.exec(k))) {
      const n = k.startsWith('mem') ? +m[1] : +m[1] + (hold ? 6 : 0);
      if (n >= 1 && n <= q.length) { jfPlayIndex(n - 1); toast('TRACK · ' + String(n).padStart(2, '0') + ' · ' + q[n - 1].name); }
      else toast(q.length ? 'Suenan ' + q.length + ' temas' : 'SERVER · elegí un disco con MÚSICA');
      return true;
    }
    if (k === 'band') { jfAlbumStep(hold); return true; }
    if (k === 'scan') { K.rand = !K.rand; save(); toast(K.rand ? 'RAND · los temas al azar' : 'RAND · en orden'); return true; }
    if (k === 'loc') { K.rep = (K.rep + 1) % 3; save(); toast(['REP · sin repetir', 'REP · repite el disco', 'REP · repite el tema'][K.rep]); return true; }
    if (k.startsWith('keep')) { toast('SERVER · los números guardan radios: MODE para volver a la radio'); return true; }
    return false;
  }

  // ═══ THE TAP (0.1.64): the meters on the iPhone. Safari won't hand a stream's sound to Web Audio, so while the face is
  //  in sight a second copy of what plays is read (the radio's stream through the site's worker; a server song as MP3
  //  from Jellyfin), its MP3 or AAC frames decoded in half-second pieces (decodeAudioData: nothing of it is played), and
  //  measured as Levels.kt does: each block's peaks and RMS, and the spectrum in 28 bands (a 4096-point FFT, Hann). Each
  //  measure is kept with its time in the stream; the meters show the one for the time the player is at (a live stream:
  //  the copy starts where the player's download is, less the server's first burst). Out of sight, or with VU EN EL
  //  iPHONE off in MENÚ, nothing is read: the copy costs data (the radio twice) only while it's looked at ═══
  // what a copy of the playing station reads (the Tap, SONIDO DECK 90): the same server as the sound (0.1.75); Radio
  // Paradise's FLAC (Ogg) can't be cut in pieces here: its AAC 320, the same mix
  function copySrc() {
    return RB.rpChannel(radioUrl) >= 0 && /flac/i.test(radioUrl) ? radioUrl.replace(/^http:/i, 'https:').replace(/(\/(?:(?:mellow|rock|global|world)-)?)flac\b/i, '$1aac-320') : radioEdge || radioUrl;
  }
  const Tap = (() => {
    const BLOCK = 1024, N = 4096, BANDS = 28;
    let run = null;                                           // { key, ac, live, at0, entries[], rate, ... }
    let dec = null;
    const decoder = () => dec || (dec = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 48000));
    // the FFT's tables
    const win = new Float64Array(N), re = new Float64Array(N), im = new Float64Array(N);
    for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));
    function fft() {
      for (let i = 1, j = 0; i < N; i++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
      for (let len = 2; len <= N; len <<= 1) {
        const ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
        for (let i = 0; i < N; i += len) {
          let cr = 1, ci = 0;
          for (let k = 0; k < len / 2; k++) {
            const a = i + k, b = a + len / 2, tr = re[b] * cr - im[b] * ci, ti = re[b] * ci + im[b] * cr;
            re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
            const nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
          }
        }
      }
    }
    // MP3 and ADTS AAC frames: where each starts and how long it is (0: not a frame here)
    const MP3_BR = { 1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };
    const MP3_SR = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };
    const AAC_SR = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
    function frame(b, i, kind) {
      if (i + 7 > b.length || b[i] !== 0xff) return null;
      if (kind === 'aac') {
        if ((b[i + 1] & 0xf6) !== 0xf0) return null;
        const len = ((b[i + 3] & 3) << 11) | (b[i + 4] << 3) | (b[i + 5] >> 5), sr = AAC_SR[(b[i + 2] >> 2) & 15];
        return len > 7 && sr ? { len, samples: 1024, sr } : null;
      }
      if ((b[i + 1] & 0xe0) !== 0xe0) return null;
      const ver = (b[i + 1] >> 3) & 3, layer = (b[i + 1] >> 1) & 3, bri = b[i + 2] >> 4, sri = (b[i + 2] >> 2) & 3, pad = (b[i + 2] >> 1) & 1;
      if (ver === 1 || layer !== 1 || bri === 0 || bri === 15 || sri === 3) return null;   // MPEG audio layer III only
      const br = MP3_BR[ver === 3 ? 1 : 2][bri] * 1000, sr = MP3_SR[ver][sri], samples = ver === 3 ? 1152 : 576;
      return { len: Math.floor(samples / 8 * br / sr) + pad, samples, sr, br };
    }
    function stop() { if (run) { try { run.ac.abort(); } catch (_) {} run = null; } }
    // 0.1.75: the copy's start in the player's time from when each got its first bytes. 0.1.76: also when the copy's came
    // first (the player's start was slower): then the copy began before the player, and its time runs ahead of the
    // player's (it was clamped at 0, and 1.FM Country's meters went 3.5 s late)
    function firstSync(r) {
      if (!r || !r.live || r.firstSync || !r.firstAt || !(P.firstData && P.firstData >= P.srcAt) || r.key.split('|').pop() !== String(P.srcAt)) return;
      const was = r.at0; r.at0 = (r.firstAt - P.firstData) / 1000; r.firstSync = true; log('tap first bytes', was.toFixed(2), '→', r.at0.toFixed(2));
    }
    // the measures of a decoded piece, appended at its time in the stream
    function measure(r, buf, t0) {
      const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L, rate = buf.sampleRate;
      for (let o = 0; o + BLOCK <= L.length; o += BLOCK) {
        let pl = 0, pr = 0, sl = 0, sr = 0;
        for (let i = o; i < o + BLOCK; i++) {
          const l = L[i], rr = R[i]; sl += l * l; sr += rr * rr;
          const al = l < 0 ? -l : l, ar = rr < 0 ? -rr : rr; if (al > pl) pl = al; if (ar > pr) pr = ar;
          r.ring[r.ringAt] = (l + rr) / 2; r.ringAt = (r.ringAt + 1) % N;
        }
        let spec = r.lastSpec;
        if (++r.since >= 2) {
          r.since = 0; spec = new Float32Array(BANDS);
          for (let i = 0; i < N; i++) { re[i] = r.ring[(r.ringAt + i) % N] * win[i]; im[i] = 0; }
          fft();
          const bw = rate / N, lo = 40, hi = Math.min(16000, rate / 2);
          for (let k = 0; k < BANDS; k++) {
            const f0 = lo * Math.pow(hi / lo, k / BANDS), f1 = lo * Math.pow(hi / lo, (k + 1) / BANDS);
            let i0 = Math.ceil(f0 / bw), i1 = Math.floor(f1 / bw);
            if (i1 < i0) { i0 = Math.round(Math.sqrt(f0 * f1) / bw); i1 = i0; }
            i0 = Math.max(1, Math.min(N / 2 - 1, i0)); i1 = Math.max(i0, Math.min(N / 2 - 1, i1));
            let e = 0; for (let i = i0; i <= i1; i++) { const v = re[i] * re[i] + im[i] * im[i]; if (v > e) e = v; }
            spec[k] = 10 * Math.log10(e / (N * N / 16) + 1e-12);
          }
          r.lastSpec = spec;
        }
        r.entries.push({ t: t0 + (o + BLOCK) / rate, pl: Math.min(1, pl), pr: Math.min(1, pr), sl: sl / BLOCK, sr: sr / BLOCK, spec });
      }
      const keep = r.live ? 90 : 1e9; while (r.entries.length && r.entries[r.entries.length - 1].t - r.entries[0].t > keep) r.entries.shift();
    }
    async function read(r, url, kind) {
      const res = await fetch(url, { signal: r.ac.signal, cache: 'no-store' });
      if (!res.ok || !res.body) throw new Error('HTTP ' + res.status);
      const type = res.headers.get('content-type') || '';
      kind = kind || (/aac|mp4a|aacp/i.test(type) ? 'aac' : /mpeg|mp3/i.test(type) ? 'mp3' : '');
      if (!kind) { r.why = 'el stream es ' + (type || '?') + ': sin VU'; log('tap', r.why); return; }
      const rd = res.body.getReader(); let pend = new Uint8Array(0), frames = [], prev = null, dur = 0, firstAt = 0, got = 0;
      while (run === r) {
        const { done, value } = await rd.read(); if (done) break;
        if (!firstAt) {
          firstAt = now();
          r.firstAt = firstAt; firstSync(r);
        }
        got += value.length;
        if (!r.burst && now() - firstAt > 300) r.burst = Math.max(0, got / Math.max(1, r.byteRate || 16000) - 0.3);   // what came at once: the server's buffer
        const b = new Uint8Array(pend.length + value.length); b.set(pend); b.set(value, pend.length);
        let i = 0;
        while (i + 7 <= b.length) {
          const f = frame(b, i, kind);
          if (!f) { i++; continue; }
          if (i + f.len > b.length) break;
          const g = frame(b, i + f.len, kind);
          if (i + f.len + 7 <= b.length && !g) { i++; continue; }       // a false sync: the next one has to be a frame too
          if (f.br) r.byteRate = f.br / 8; else if (!r.byteRate) r.byteRate = 16000;
          frames.push(b.subarray(i, i + f.len)); dur += f.samples / f.sr; r.frameDur = f.samples / f.sr; i += f.len;
          if (dur >= (r.pieces ? 0.5 : 0.25)) {
            const chunk = (prev ? [prev] : []).concat(frames), size = chunk.reduce((a, c) => a + c.length, 0), ab = new Uint8Array(size);
            let o = 0; for (const c of chunk) { ab.set(c, o); o += c.length; }
            const t0 = r.pos, skip = prev ? r.frameDur : 0;
            prev = frames[frames.length - 1].slice(); r.pos += dur; frames = []; dur = 0; r.pieces++;
            try {
              const buf = await decoder().decodeAudioData(ab.buffer);
              if (run !== r) return;
              const cut = Math.round(skip * buf.sampleRate);
              if (cut > 0 && cut < buf.length) {                     // the frame before, given for the decoder's sake, taken off
                const out = new AudioBuffer({ length: buf.length - cut, numberOfChannels: buf.numberOfChannels, sampleRate: buf.sampleRate });
                for (let c = 0; c < buf.numberOfChannels; c++) out.copyToChannel(buf.getChannelData(c).subarray(cut), c);
                measure(r, out, t0);
              } else measure(r, buf, t0);
            } catch (e) { r.fails++; if (r.fails === 3) log('tap decode', e.name, e.message); }
          }
        }
        pend = b.slice(i);
        if (pend.length > 65536) pend = pend.slice(-8192);
      }
    }
    function begin(key, url, live, kind) {
      stop();
      const a = P.use, r = run = { key, ac: new AbortController(), live, entries: [], ring: new Float32Array(N), ringAt: 0, since: 0, lastSpec: null, pos: 0, pieces: 0, fails: 0, burst: 0, byteRate: 0, why: '', shift: 0, moved: 0 };
      // a live stream: both connections start a burst behind the live edge, so the copy's start is the player's time at
      // the moment the copy was asked for, counted from the player's own request (0.1.65: the burst itself left out:
      // StreamTheWorld's, 10 s, put Aspen's measures ahead of anything decoded)
      r.at0 = live ? Math.max(0, (now() - (P.srcAt || now())) / 1000) : 0;
      log('tap', live ? 'live' : 'file', short(url), 'at', r.at0.toFixed(1));
      read(r, url, kind).catch(e => { if (run === r && e.name !== 'AbortError') { r.why = e.message; log('tap', e.name, e.message); setTimeout(() => { if (run === r) run = null; }, 5000); } });
    }
    // 0.1.74: the meters as late as the sound. AirPlay (to the Volumio, a speaker, the TV) plays the sound about 2 s
    // after the iPhone gives it, Bluetooth a little: AUTO waits 2 s while it goes by AirPlay and nothing otherwise, or
    // what's chosen in MENÚ → VU · SINCRONÍA
    const lag = () => K.vuLag == null || K.vuLag === 'auto' ? (P.wireless ? AIRPLAY_LAG : 0) : +K.vuLag || 0;
    // which measure goes with the player's time
    function at() {
      const r = run, a = P.use; if (!r || !a || !r.entries.length || !isPlaying()) return null;
      if (!r.firstSync) firstSync(r);
      let t = r.live ? a.currentTime - r.at0 + r.shift : a.currentTime;
      const e = r.entries;
      // out of what's measured (the player stalled a while, a burst unlike the copy's): the nearest end, and the copy's
      // time moved there so it follows from then on
      // (0.1.75: only well into the copy: at the start the player is still in what came before the copy's first
      // bytes, and moving then put the meters seconds ahead on stations that send a big burst: Aspen, Metro, La 100)
      if (r.live && (a.currentTime - r.at0 > 6) && (t > e[e.length - 1].t + 0.5 || t < e[0].t - 0.5) && e[e.length - 1].t - e[0].t > 2) {
        const to = t > e[e.length - 1].t ? e[e.length - 1].t - 0.3 : e[0].t + 0.3; r.shift += to - t; t = to; r.moved++;
      }
      t -= lag();                                               // what's heard now (0.1.74), after the copy is kept in time
      if (t < e[0].t - 0.05 || t > e[e.length - 1].t + 0.5) return null;
      let lo = 0, hi = e.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (e[m].t < t) lo = m + 1; else hi = m; }
      return lo;
    }
    // every second: running when it's wanted, for what plays now
    setInterval(() => {
      const want = P.use === P.plain && isPlaying() && document.visibilityState === 'visible' && K.tap !== false && Now.power && !Own.active();
      let key = '', url = '', live = false, kind = '';
      if (want && K.mode === 'radio' && radioUrl && !RB.isHls(radioUrl)) {
        const u = copySrc();
        key = 'r|' + u + '|' + P.srcAt; url = WORKER ? '/api/stream?u=' + enc(u) : u; live = true;
      } else if (want && K.mode === 'server' && Jf.signedIn) {
        const s = jfNowSong(); if (s) { key = 's|' + s.id + '|' + K.jfIndex; url = Jf.tapUrl(s.id); kind = 'mp3'; }
      }
      if (!key) { if (run && !(run.early && run.early === P.srcAt && P.buffering)) stop(); return; }   // (an early copy waits while the sound starts)
      if (!run || run.key !== key) begin(key, url, live, kind);
    }, 1000);
    on(document, 'visibilitychange', () => { if (document.visibilityState !== 'visible') stop(); });
    return {
      stop, frame, on: () => !!run && run.entries.length > 0,
      early(url) { const u = decodeURIComponent(url.replace(/^\/api\/stream\?u=/, '')); if (RB.rpChannel(u) >= 0 && /flac/i.test(u)) return; begin('r|' + u + '|' + P.srcAt, url, true, ''); if (run) run.early = P.srcAt; },
      say: () => !run ? (P.use === P.plain ? (K.tap === false ? 'apagado en MENÚ' : 'en espera') : 'Web Audio') : run.why ? run.why : run.entries.length + ' medidas · ' + (run.live ? 'en vivo, copia desde ' + run.at0.toFixed(2) + ' s' + (run.firstSync ? ' (1.os bytes)' : '') + (run.moved ? ', corrida ' + run.shift.toFixed(1) + ' s' : '') : 'tema') + (lag() ? ' · ' + lag().toFixed(1) + ' s atrás' + (P.wireless ? ' (AirPlay)' : '') : '') + (at() == null ? ' · fuera de tiempo' : ''),
      levels() {
        const i = at(); if (i == null) return '0,0,0,0';
        const e = run.entries[i]; let l = 0, r = 0, n = 0;
        for (let k = i; k >= 0 && k > i - 8; k--) { l += run.entries[k].sl; r += run.entries[k].sr; n++; }   // RMS over 8 blocks, as the app's
        return e.pl.toFixed(4) + ',' + e.pr.toFixed(4) + ',' + Math.sqrt(l / n).toFixed(4) + ',' + Math.sqrt(r / n).toFixed(4);
      },
      spectrum() { const i = at(); if (i == null) return ''; let k = i; while (k > 0 && !run.entries[k].spec) k--; const s = run.entries[k].spec; return s ? Array.from(s, v => v.toFixed(1)).join(',') : ''; },
    };
  })();

  // ═══ SONIDO DECK 90 (0.1.77): the iPhone keeps a page's <audio> at full volume and out of Web Audio, so with this on
  //  (MENÚ, off at first) and the face in sight, the radio sounds from Deck 90's own player: the stream read here, its
  //  MP3 or AAC frames decoded by WebCodecs (Safari 26), resampled to the context's rate and played through the graph
  //  (EQ, EVEN LEVEL, VOL, SLEEP's fade, the meters on what's heard). The <audio> keeps playing the same station muted:
  //  out of sight (iOS stops a page's work there), by AirPlay, or when this one fails, it sounds again at once, so the
  //  lock screen and AirPlay go on as before (with the iPhone's own volume) ═══
  const Own = (() => {
    let run = null;
    const bad = {};
    const can = () => typeof AudioDecoder === 'function' && typeof EncodedAudioChunk === 'function';
    // a resampler that carries on across pieces (a windowed sinc, 32 taps): the pieces join with no click
    function resampler(inRate, outRate) {
      const H = 16, PH = 4096, step = inRate / outRate, cut = Math.min(1, outRate / inRate) * 0.96, W = 2 * H;
      const tab = new Float32Array((PH + 1) * W);
      for (let p = 0; p <= PH; p++) for (let k = 0; k < W; k++) {
        const d = (k - H + 1) - p / PH, a = Math.PI * d * cut;
        const w = Math.abs(d) >= H ? 0 : 0.42 + 0.5 * Math.cos(Math.PI * d / H) + 0.08 * Math.cos(2 * Math.PI * d / H);
        tab[p * W + k] = cut * (a === 0 ? 1 : Math.sin(a) / a) * w;
      }
      let hist = [new Float32Array(H - 1), new Float32Array(H - 1)], x = H - 1;
      return chans => {
        const buf = chans.map((c, i) => { const b = new Float32Array(hist[i].length + c.length); b.set(hist[i]); b.set(c, hist[i].length); return b; });
        const n = buf[0].length, m = Math.max(0, Math.ceil((n - H - x) / step));
        const out = [new Float32Array(m), new Float32Array(m)];
        for (let j = 0; j < m; j++) {
          const xi = x + j * step, i0 = Math.floor(xi), t = Math.round((xi - i0) * PH) * W, base = i0 - H + 1;
          for (let c = 0; c < 2; c++) { const b = buf[c]; let v = 0; for (let k = 0; k < W; k++) v += b[base + k] * tab[t + k]; out[c][j] = v; }
        }
        x += m * step;
        const drop = Math.max(0, Math.floor(x) - H + 1);
        hist = buf.map(b => b.slice(drop)); x -= drop;
        return out;
      };
    }
    // an AudioData's samples, both sides as Float32 (one side given twice for a mono station)
    function samples(ad) {
      const n = ad.numberOfFrames, ch = ad.numberOfChannels, out = [];
      try {
        for (let c = 0; c < Math.min(2, ch); c++) { const a = new Float32Array(n); ad.copyTo(a, { planeIndex: c, format: 'f32-planar' }); out.push(a); }
      } catch (_) {
        out.length = 0;
        const f = ad.format, planar = /planar/.test(f), T = /^s16/.test(f) ? Int16Array : /^s32/.test(f) ? Int32Array : /^u8/.test(f) ? Uint8Array : Float32Array;
        const sc = T === Int16Array ? 1 / 32768 : T === Int32Array ? 1 / 2147483648 : 1, off = T === Uint8Array ? 128 : 0, sc8 = T === Uint8Array ? 1 / 128 : sc;
        if (planar) for (let c = 0; c < Math.min(2, ch); c++) { const a = new T(n); ad.copyTo(a, { planeIndex: c }); out.push(Float32Array.from(a, v => (v - off) * sc8)); }
        else { const a = new T(n * ch); ad.copyTo(a, { planeIndex: 0 }); for (let c = 0; c < Math.min(2, ch); c++) { const o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = (a[i * ch + c] - off) * sc8; out.push(o); } }
      }
      if (out.length === 1) out.push(out[0]);
      return out;
    }
    // 0.1.78: the screen kept on while Deck 90 sounds: when the iPhone locks it, the page stops at once (nothing of it
    // runs to hand the sound to the <audio>), and the radio went on only for what was already decoded, then quiet
    let wake = null;
    function wakeOn() {
      if (wake || !navigator.wakeLock) return;
      navigator.wakeLock.request('screen').then(w => { if (!run) { w.release().catch(() => {}); return; } wake = w; log('own', 'pantalla prendida'); w.addEventListener('release', () => { if (wake === w) wake = null; }); }, e => log('own', 'pantalla: ' + e.name));
    }
    function wakeOff() { const w = wake; wake = null; if (w) w.release().catch(() => {}); }
    function stop(why) {
      const r = run; if (!r) return;
      run = null; wakeOff(); try { r.ac.abort(); } catch (_) {}
      try { if (r.dec && r.dec.state !== 'closed') r.dec.close(); } catch (_) {}
      for (const s of r.srcs) try { s.stop(); } catch (_) {}
      clearTimeout(r.holdT); clearTimeout(r.soundT);
      if (why) { r.why = why; bad[r.key] = now(); log('own', why); }
      plainVol();
      // the <audio> sounds again: if the iPhone paused it meanwhile, played again (it was playing for the person)
      if (r.sounding && P.use === P.plain && P.plain.paused && P.playing !== false && Now.power) P.plain.play().catch(e => log('own', 'el <audio> no siguió: ' + e.name));
    }
    // the decoded pieces (about 0.4 s), resampled and placed one after the other on the context's clock
    function flush(r) {
      if (!r.pendLen || run !== r) return;
      const ctx = P.ctx, pend = r.pend; r.pend = []; r.pendLen = 0;
      const join = c => { const a = new Float32Array(pend.reduce((t, p) => t + p[c].length, 0)); let o = 0; for (const p of pend) { a.set(p[c], o); o += p[c].length; } return a; };
      let ch = [join(0), join(1)];
      if (r.rate !== ctx.sampleRate) { if (!r.rs || r.rsRate !== r.rate) { r.rs = resampler(r.rate, ctx.sampleRate); r.rsRate = r.rate; } ch = r.rs(ch); }
      if (!ch[0].length) return;
      const buf = ctx.createBuffer(2, ch[0].length, ctx.sampleRate); buf.copyToChannel(ch[0], 0); buf.copyToChannel(ch[1], 1);
      const t = ctx.currentTime;
      if (!r.next || r.next < t + 0.02) {                       // the start, or the stream fell behind: some room first
        if (r.next) { r.under++; log('own', 'falta sonido', r.under); }
        r.next = t + (r.next ? 0.8 : 0.35);
        if (!r.firstStart) { r.firstStart = r.next; r.soundT = setTimeout(() => { if (run === r && P.ctx.state === 'running') { r.sounding = true; log('own', 'suena'); plainVol(); wakeOn(); } }, Math.max(0, (r.next - t) * 1000)); }
      }
      const s = ctx.createBufferSource(); s.buffer = buf; s.connect(P.nodes.pre); s.start(r.next); r.next += buf.duration;
      r.srcs.add(s); s.onended = () => r.srcs.delete(s);
    }
    function decoderFor(r, cfg) {
      r.cfg = cfg;
      r.dec = new AudioDecoder({
        output: ad => { if (run !== r) { ad.close(); return; } r.rate = ad.sampleRate; const c = samples(ad); ad.close(); r.pend.push(c); r.pendLen += c[0].length; r.out += c[0].length; if (r.pendLen >= r.rate * 0.4) flush(r); },
        error: e => { if (run === r) stop('el iPhone no decodificó: ' + (e && e.message || e)); },
      });
      r.dec.configure(cfg);
    }
    async function read(r, url) {
      const res = await fetch(url, { signal: r.ac.signal, cache: 'no-store' });
      if (!res.ok || !res.body) throw new Error('HTTP ' + res.status);
      const type = res.headers.get('content-type') || '';
      const kind = /aac|mp4a|aacp/i.test(type) ? 'aac' : /mpeg|mp3/i.test(type) ? 'mp3' : '';
      if (!kind) return stop('el stream es ' + (type || '?'));
      r.kind = kind;
      const rd = res.body.getReader(); let pend = new Uint8Array(0), ts = 0;
      while (run === r) {
        const { done, value } = await rd.read(); if (done) break;
        r.last = now();
        const b = new Uint8Array(pend.length + value.length); b.set(pend); b.set(value, pend.length);
        let i = 0;
        while (i + 7 <= b.length && run === r) {
          const f = Tap.frame(b, i, kind);
          if (!f) { i++; continue; }
          if (i + f.len > b.length) break;
          if (i + f.len + 7 <= b.length && !Tap.frame(b, i + f.len, kind)) { i++; continue; }   // a false sync
          let cfg, data;
          if (kind === 'aac') {
            const ot = (b[i + 2] >> 6) + 1, sfi = (b[i + 2] >> 2) & 15, cc = ((b[i + 2] & 1) << 2) | (b[i + 3] >> 6), hl = b[i + 1] & 1 ? 7 : 9;
            cfg = { codec: 'mp4a.40.' + ot, sampleRate: f.sr, numberOfChannels: cc || 2, description: new Uint8Array([(ot << 3) | (sfi >> 1), ((sfi & 1) << 7) | ((cc || 2) << 3)]) };
            data = b.slice(i + hl, i + f.len);
          } else {
            cfg = { codec: 'mp3', sampleRate: f.sr, numberOfChannels: (b[i + 3] >> 6) === 3 ? 1 : 2 };
            data = b.slice(i, i + f.len);
          }
          if (!r.cfg || r.cfg.sampleRate !== cfg.sampleRate || r.cfg.numberOfChannels !== cfg.numberOfChannels || r.cfg.codec !== cfg.codec) {
            const ok = await AudioDecoder.isConfigSupported(cfg).then(x => x.supported, () => false);
            if (run !== r) return;
            if (!ok) return stop('el iPhone no decodifica ' + cfg.codec + ' ' + cfg.sampleRate + ' Hz');
            if (r.dec) { try { await r.dec.flush(); r.dec.close(); } catch (_) {} flush(r); }
            decoderFor(r, cfg);
          }
          r.dec.decode(new EncodedAudioChunk({ type: 'key', timestamp: ts, data }));
          ts += Math.round(f.samples / f.sr * 1e6); r.frames++;
          i += f.len;
        }
        pend = b.slice(i);
        if (pend.length > 65536) pend = pend.slice(-8192);
        if (r.dec && r.dec.decodeQueueSize > 50) await new Promise(res => setTimeout(res, 20));
      }
      if (run === r) stop('el stream se cortó');
    }
    function start(key, url, early) {
      stop();
      if (!graph() || !P.ctx) return;
      const r = run = { key, url, ac: new AbortController(), dec: null, cfg: null, rs: null, rsRate: 0, rate: 0, pend: [], pendLen: 0, srcs: new Set(), next: 0, firstStart: 0,
        sounding: false, hold: !!early, t0: now(), last: now(), under: 0, frames: 0, out: 0, why: '', kind: '', early: early ? P.srcAt : 0 };
      log('own', early ? 'con la radio' : 'toma', short(url));
      // tuned with it on: the <audio> waits muted while this one starts (both begin at the station's same place); 8 s
      // without sound and it sounds again
      if (early) { plainVol(); r.holdT = setTimeout(() => { if (run === r && !r.sounding) stop('no arrancó en 8 s'); }, 8000); }
      read(r, url).catch(e => { if (run === r && e.name !== 'AbortError') stop(e.message); });
    }
    function wanted() {
      return K.own === true && P.graphOff && can() && WORKER && K.mode === 'radio' && Now.power && P.use === P.plain && radioUrl && !RB.isHls(radioUrl)
        && document.visibilityState === 'visible' && !P.wireless && P.ctx && P.ctx.state === 'running';
    }
    // twice a second: playing when wanted, for what plays now; out of sight, by AirPlay, paused: the <audio> again
    setInterval(() => {
      const r = run;
      if (r && r.sounding && P.ctx && P.ctx.currentTime > r.next + 4) { stop('sin sonido 4 s'); return; }
      if (r && !r.sounding && !r.early && now() - r.t0 > 10000) { stop('no arrancó en 10 s'); return; }
      // started with the sound: kept while the station starts (the radio's address is known once it sounds)
      if (r && r.early && r.early === P.srcAt && !P.startedAt && P.use === P.plain && K.own === true && document.visibilityState === 'visible') return;
      const want = wanted() && isPlaying();
      if (!want) { if (r) stop(); return; }
      const key = 'o|' + copySrc() + '|' + P.srcAt;
      if (bad[key] && now() - bad[key] < 60000) return;
      if (!r || r.key !== key) start(key, '/api/stream?u=' + enc(copySrc()), false);
    }, 500);
    const off = () => { if (run) stop(); };
    on(document, 'visibilitychange', () => { if (document.visibilityState !== 'visible') off(); });
    on(window, 'pagehide', off);
    return P.own = {
      can, stop: off, active: () => !!run, sounding: () => !!(run && run.sounding),
      mutes: () => !!(run && (run.sounding || run.hold && !run.why)),
      // tuned: started with the sound, at the same place in the station's stream
      early(url) {
        if (!(K.own === true && P.graphOff && can() && K.mode === 'radio' && document.visibilityState === 'visible' && !P.wireless && P.ctx && P.ctx.state === 'running')) return;
        const u = decodeURIComponent(url.replace(/^\/api\/stream\?u=/, '')); if (RB.rpChannel(u) >= 0 && /flac/i.test(u)) return;
        start('o|' + u + '|' + P.srcAt, url, true);
      },
      say: () => !K.own ? 'apagado' : !can() ? 'este iPhone no tiene WebCodecs (iOS 26)' : !run ? 'directo' + (Object.keys(bad).length ? ' · ' + (LOG.filter(l => / own /.test(l)).pop() || '').slice(13) : '') :
        (run.sounding ? 'SUENA' : 'arrancando') + ' · ' + run.kind + ' ' + (run.rate || '?') + ' Hz → ' + (P.ctx ? P.ctx.sampleRate : '?') + ' Hz · ' + run.frames + ' cuadros' + (run.under ? ' · cortes ' + run.under : '') + (P.ctx && run.next ? ' · colchón ' + Math.max(0, run.next - P.ctx.currentTime).toFixed(1) + ' s' : ''),
    };
  })();

  // ═══ THE METERS (Levels.kt): peaks and RMS of each side, and the spectrum in 28 bands (dBFS of a sine, as the app's) ═══
  function levels() {
    if (P.use === P.plain && !ownOn()) return Tap.levels();
    const n = P.nodes; if (!n || !isPlaying() || P.use !== P.g && !ownOn()) return '0,0,0,0';
    n.aL.getFloatTimeDomainData(n.bufL); n.aR.getFloatTimeDomainData(n.bufR);
    const side = b => { let p = 0, s = 0; for (let i = 0; i < b.length; i++) { const v = b[i]; s += v * v; if (i >= b.length - 1024) { const a = Math.abs(v); if (a > p) p = a; } } return [Math.min(1, p), Math.min(1, Math.sqrt(s / b.length))]; };
    const [pl, rl] = side(n.bufL), [pr, rr] = side(n.bufR);
    return pl.toFixed(4) + ',' + pr.toFixed(4) + ',' + rl.toFixed(4) + ',' + rr.toFixed(4);
  }
  // the analyser's dB are of |X|/N with a Blackman window (a full sine reads about −13.6 dB); the app's read 0
  const SPEC_CAL = 13.6;
  function spectrum() {
    if (P.use === P.plain && !ownOn()) return Tap.spectrum();
    const n = P.nodes; if (!n || !isPlaying() || P.use !== P.g && !ownOn()) return '';
    n.aMix.getFloatFrequencyData(n.spec);
    const rate = P.ctx.sampleRate, N = n.aMix.fftSize, bw = rate / N, lo = 40, hi = Math.min(16000, rate / 2), out = [];
    for (let k = 0; k < 28; k++) {
      const f0 = lo * Math.pow(hi / lo, k / 28), f1 = lo * Math.pow(hi / lo, (k + 1) / 28);
      let i0 = Math.ceil(f0 / bw), i1 = Math.floor(f1 / bw);
      if (i1 < i0) { i0 = Math.round(Math.sqrt(f0 * f1) / bw); i1 = i0; }
      i0 = Math.max(1, Math.min(N / 2 - 1, i0)); i1 = Math.max(i0, Math.min(N / 2 - 1, i1));
      let e = -200; for (let i = i0; i <= i1; i++) if (n.spec[i] > e) e = n.spec[i];
      out.push((Math.max(-120, e) + SPEC_CAL).toFixed(1));
    }
    return out.join(',');
  }

  // ═══ THE STATE the face reads four times a second (MainActivity.refresh) ═══
  function sources() {
    const st = current(), host = (K.jf.server || '').replace(/^https?:\/\//, '');
    return JSON.stringify([
      { id: 'radio', name: 'RADIO', sub: K.band + ' · ' + K.slot + (st ? ' · ' + st.name : ''), ok: true, on: K.mode === 'radio' },
      { id: 'server', name: 'SERVER', sub: Jf.signedIn ? (K.jf.name || '') + ' · ' + host : 'Entrá a tu Jellyfin: servidor (https), usuario y contraseña', ok: Jf.signedIn, on: K.mode === 'server' },
    ]);
  }
  function quality() {
    if (K.mode === 'server') return Jf.quality(jfNowSong());
    return Now.quality;
  }
  function path() {
    if (!isPlaying()) return '';
    const q = quality(), rate = P.ctx ? Math.round(P.ctx.sampleRate / 100) / 10 : 0;
    if (ownOn()) return [q || 'STREAM', 'DECK 90 ' + rate + ' kHz', E.on ? 'EQ' : '', 'iPHONE'].filter(Boolean).join(' → ');
    return P.use === P.plain ? [q || 'HLS', 'SAFARI', 'iPHONE'].join(' → ') + (Tap.on() ? ' · VU' : '') : [q || 'STREAM', 'WEB AUDIO ' + (rate ? rate + ' kHz' : ''), E.on ? 'EQ' : '', 'iPHONE'].filter(Boolean).join(' → ');
  }
  function state() {
    const t = now();
    if (flashUntil && flashUntil < t) { flash = ''; flashUntil = 0; }
    if (Now.greetUntil && Now.greetUntil < t) { Now.greet = ''; Now.greetUntil = 0; }
    const st = current(), band = K.band, tuned = !!(K.onTuned && K.tuned), playing = isPlaying();
    const mems = K.mode === 'server' ? K.jfQueue.map(s => s.name) : memories(band).map(s => s ? s.name : '');
    const mmss = s => s > 0 ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : '';
    const ends = K.mode === 'server' ? K.jfQueue.map(s => [mmss(s.len), Jf.quality(s)].filter(Boolean).join(' ')) : memories(band).map(s => s ? [K.heard[stKey(s)] || '', s.cc].filter(Boolean).join(' ') : '');
    return JSON.stringify({
      mode: K.mode, usb: null, cd: null, rip: {}, jf: K.mode === 'server' ? jfState() : null, aux: null,
      band: label(band), slot: tuned ? 0 : K.slot, freq: st ? st.freq : '', tuned, station: st ? st.name : '', song: Now.song, cc: st ? st.cc : '',
      playing, buffering: P.buffering && !playing, error: playing ? '' : Now.error === 'TOUCH' ? '' : Now.error,
      mono: band === 'AM' && !tuned, quality: quality(), memo: t < memoUntil, scan: scanning, power: Now.power, greet: Now.greet, flash, sleep: sleepLeft(),
      lfm: Lfm.signedIn || Lbz.signedIn, lfmAt: Math.max(Lfm.sentAt, Lbz.sentAt), lfmName: lfmName(), loud: (!P.graphOff || ownOn()) && E.on && E.gains.some(g => g !== 0), even: K.even && (!P.graphOff || K.own === true), path: path(),
      art: K.mode === 'radio' && cover ? cover : null, memories: mems, keepBand: label(keepBand()), coverKey: K.mode === 'server' && jfNowSong() && jfNowSong().albumId ? jfNowSong().albumId : '', ends, town: band === LOCAL && K.localAt ? K.localAt.town || '' : '', wx,
    });
  }

  // ═══ every few seconds: the song's name, EVEN LEVEL, the scrobbler, the lock screen ═══
  setInterval(() => { icyTick(); scrobbleTick(); coverTick(); media(); }, 3000);
  setInterval(() => { try { evenStep(); } catch (_) {} }, 500);
  if (K.wxAt) setTimeout(() => { wxWanted = true; weather(); }, 2500);   // the last place known: the weather at once (asked again after)

  // ═══ THE BRIDGE: what face.js calls (MainActivity.Bridge) ═══
  window.Deck90Android = {
    state, levels, spectrum, version: () => VERSION,
    // 0.1.69: COPIAR: the song on the iPhone's clipboard (in the touch itself: Safari allows it only then)
    copy: t => {
      t = String(t || '').slice(0, 300);
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).catch(() => toast('NO SE PUDO COPIAR')); return; }
      const a = document.createElement('textarea'); a.value = t; a.readOnly = true; a.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(a); a.select(); a.setSelectionRange(0, t.length);
      const ok = document.execCommand('copy'); a.remove(); if (!ok) throw new Error('copy');
    },
    key: (k, hold) => { try { keyDo(String(k), !!hold); } catch (e) { console.error(e); } },
    eq: () => JSON.stringify({ on: E.on, preset: E.preset, gains: E.gains, users: E.users, presets: Object.keys(PRESETS), bands: BANDS10 }),
    eqOn: v => { if (v && P.graphOff && K.own !== true) { toast('EQ · en el iPhone, con MENÚ → SONIDO DECK 90 prendido (la radio, con la pantalla prendida)', 4000); E.on = false; eqSave(); return; } E.on = !!v; eqSave(); },
    eqUse: name => { const g = PRESETS[name] || E.users[userIndex(name)]; if (!g) return false; E.gains = g.slice(); E.preset = name; eqSave(); return true; },
    eqBand: (i, db) => { if (i < 0 || i > 9) return; E.gains = E.gains.slice(); E.gains[i] = clamp(+db); E.preset = 'USER'; eqSave(); },
    eqKeep: slot => { if (slot < 1 || slot > 3) return false; E.users[slot - 1] = E.gains.slice(); E.preset = 'USER ' + slot; eqSave(); return true; },
    lfm: () => JSON.stringify(Lfm.status()),
    lfmBegin: (key, secret) => {
      // Safari opens a page only right on the touch: one opened now, sent to Last.fm when the token is back
      const w = window.open('about:blank', '_blank');
      Lfm.begin(key, secret).then(([url, err]) => { if (url && w) w.location.href = url; else if (url) location.href = url; else if (w) w.close(); call('faceLfm', err, Lfm.status()); });
    },
    lfmFinish: () => Lfm.finish().then(err => call('faceLfm', err, Lfm.status())),
    lfmOut: () => { Lfm.signOut(); call('faceLfm', '', Lfm.status()); },
    lfmPage: which => window.open(which === 'create' ? 'https://www.last.fm/api/account/create' : 'https://www.last.fm/api/accounts', '_blank'),
    lbz: () => JSON.stringify(Lbz.status()),
    lbzConnect: token => Lbz.connect(token).then(err => call('faceLbz', err, Lbz.status())),
    lbzOut: () => { Lbz.signOut(); call('faceLbz', '', Lbz.status()); },
    lbzPage: () => window.open('https://listenbrainz.org/settings/', '_blank'),
    discs: () => '[]',
    jfSignIn: (server, user, pw) => {
      Jf.signIn(server, user, pw).then(async err => {
        call('faceJf', 'signed', { error: err, name: K.jf.name || '' });
        if (err) return;
        K.mode = 'server'; save();
        const ok = await Jf.read(true);
        call('faceJf', 'read', { albums: Jf.lib.albums.length, error: ok ? '' : Jf.error });
      });
    },
    jfSignOut: () => { Jf.signOut(); if (K.mode === 'server') pause(); },
    jfList: (req, kind, id, text) => { jfList(req, kind, id, text); },
    jfPlay: (kind, id, index) => { unlock(); jfPlay(kind, id, index | 0); },
    jfServer: () => JSON.stringify({ server: K.jf.server || '', name: K.jf.name || '', signedIn: Jf.signedIn, source: 'srv', ready: Jf.signedIn,
      albums: Jf.lib.albums.length, artists: Jf.lib.artists.length, reading: Jf.reading }),
    jfSource: src => { if (src !== 'srv') toast(src === 'tel' ? 'TEL · el iPhone no deja que una página lea la música de la app Música' : NOT_HERE.usbpick, 3000); },
    sources,
    search: (q, cc) => { RB.search(String(q), String(cc)).then(r => call('faceFound', r.map(f => ({ name: f.name, url: f.url, codec: f.codec, bitrate: f.bitrate, cc: f.cc, place: f.place }))), () => call('faceFound', null)); },
    tune: s => { const o = json(s); if (o) tuneFound(o); },
    lookKept: () => K.look || '',
    lookKeep: s => { if (String(s).length < 4000) { K.look = String(s); save(); } },
    tick: () => {}, cover: () => { const s = K.mode === 'server' && jfNowSong(); return s && s.albumId ? Jf.image(s.albumId) : ''; },
  };
  Jf.loadCache();
  // for the tests (web/test): the inside, to look at
  // ═══ MENÚ → DIAGNÓSTICO: how the sound goes, live, and what happened (to send as a screenshot) ═══
  function diag() {
    const a = P.use, c = P.ctx, n = P.nodes;
    const lines = [
      'Deck 90 web ' + VERSION + ' · ' + (navigator.standalone ? 'app de inicio' : 'Safari') + ' · ' + navigator.userAgent.replace(/^Mozilla\/5\.0 /, '').slice(0, 90),
      'audioSession: ' + (navigator.audioSession ? navigator.audioSession.type : 'no existe') + ' · AudioContext: ' + (c ? c.state + ' ' + c.sampleRate + ' Hz' : 'no creado'),
      'suena por: ' + (a === P.g ? 'WEB AUDIO (con VU)' : a === P.plain ? 'DIRECTO' : 'nada') + (P.graphOff ? ' · modo iPhone' : '') + ' · VU: ' + Tap.say(),
      'SONIDO DECK 90: ' + (P.own ? P.own.say() : '—'),
      a ? 'elemento: ' + short(a.src) + ' · t=' + a.currentTime.toFixed(1) + ' · rs=' + a.readyState + ' · ns=' + a.networkState + ' · ' + (a.paused ? 'pausa' : 'play') + (a.error ? ' · error ' + a.error.code : '') : '',
      'niveles: ' + levels() + (n ? ' · vol ' + n.vol.gain.value.toFixed(2) + ' parejo ' + n.even.gain.value.toFixed(2) + ' fade ' + n.fade.gain.value.toFixed(2) : ''),
      'puede: mp3 ' + (P.g.canPlayType('audio/mpeg') || 'no') + ' · aac ' + (P.g.canPlayType('audio/aac') || 'no') + ' · flac ' + (P.g.canPlayType('audio/flac') || 'no') + ' · ogg ' + (P.g.canPlayType('audio/ogg') || 'no'),
      'radio: ' + (radioUrl ? short(radioUrl) : '—') + ' · error: ' + (Now.error || '—'),
      'prueba: ' + (probe.text || '—'),
      '── lo que pasó ──',
    ].concat(LOG.slice(-30));
    return lines.filter(Boolean).join('\n');
  }
  // what the page's own server answers for the station playing: its status, its kind, the first bytes (Cloudflare Access
  // answering instead of the stream, a station that doesn't answer the server…)
  const probe = { text: '', busy: false };
  async function probeRun() {
    if (probe.busy) return; probe.busy = true; probe.text = 'probando…';
    const u = radioUrl || 'https://streams.fluxfm.de/live/mp3-320/audio/', ac = new AbortController(), t0 = now();
    try {
      const r = await fetch('/api/stream?u=' + enc(u), { signal: ac.signal, cache: 'no-store' });
      let n = 0; const rd = r.body.getReader();
      while (n < 32768 && now() - t0 < 6000) { const x = await rd.read(); if (x.done) break; n += x.value.length; }
      ac.abort();
      const i = await (await fetch('/api/icy?u=' + enc(u), { cache: 'no-store' })).text();
      probe.text = 'stream ' + r.status + ' ' + (r.headers.get('content-type') || '?') + (r.redirected ? ' REDIRIGIDO' : '') + ' · ' + n + ' bytes en ' + (now() - t0) + ' ms · icy ' + i.slice(0, 80);
    } catch (e) { probe.text = 'falló: ' + e.name + ' ' + e.message; }
    probe.busy = false;
  }
  // what VU · SINCRONÍA says: AUTO (as the sound goes now) or the delay chosen, with where it fits
  function syncSay() {
    const v = K.vuLag == null ? 'auto' : K.vuLag;
    if (v === 'auto') return 'AUTO · ' + (P.wireless ? 'AIRPLAY, ' + AIRPLAY_LAG + ' S' : 'SIN ESPERA');
    return '+' + String(v).replace('.', ',') + ' S' + (v <= 0.4 ? ' · BLUETOOTH' : v >= 1.5 ? ' · AIRPLAY' : '');
  }
  function airPaint() {
    const a = document.getElementById('menuAirState'), s = document.getElementById('menuSyncState');
    if (a) a.textContent = P.wireless ? 'SUENA EN OTRO EQUIPO' : 'VOLUMIO, UN PARLANTE, LA TELE';
    if (s) s.textContent = syncSay();
  }
  function diagBuild() {
    const card = document.querySelector('#menuBox .menu-card'), even = document.getElementById('menuEven');
    if (!card || !even || document.getElementById('menuDiag')) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'menu-go'; b.id = 'menuDiag';
    b.innerHTML = 'DIAGNÓSTICO <small>CÓMO SUENA · VU EN EL iPHONE</small>';
    even.after(b);
    const box = document.createElement('div'); box.id = 'diagBox'; box.className = 'sheet'; box.setAttribute('role', 'dialog');
    box.innerHTML = '<div class="rf-card diag-card"><div class="rf-head"><span>DIAGNÓSTICO</span><button type="button" id="diagClose" aria-label="Cerrar">✕</button></div>' +
      '<pre id="diagText"></pre><div class="lfm-go"><button type="button" id="diagCopy">COPIAR</button><button type="button" id="diagTap">VU</button></div>' +
      '<div class="rf-help">Sacale una captura y mandásela a Claude, o COPIAR y pegalo. VU prende o apaga la copia del stream que mueve el VU y el espectro en el iPhone: con la pantalla prendida usa el doble de datos.</div></div>';
    document.body.append(box);
    let t = 0;
    const paint = () => { document.getElementById('diagText').textContent = diag(); };
    b.addEventListener('click', () => { document.getElementById('menuBox').classList.remove('show'); box.classList.add('show'); probeRun(); paint(); clearInterval(t); t = setInterval(paint, 1000); });
    const close = () => { box.classList.remove('show'); clearInterval(t); };
    box.addEventListener('click', e => { if (e.target === box) close(); });
    document.getElementById('diagClose').addEventListener('click', close);
    document.getElementById('diagCopy').addEventListener('click', () => { const txt = diag(); (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast('DIAGNÓSTICO · copiado'), () => toast('DIAGNÓSTICO · sacale una captura')); });
    // 0.1.74: AIRPLAY (the iPhone's list of devices, from here) and VU · SINCRONÍA (how long the meters wait)
    if ('webkitShowPlaybackTargetPicker' in HTMLMediaElement.prototype) {
      const ap = document.createElement('button'); ap.type = 'button'; ap.className = 'menu-go'; ap.id = 'menuAir';
      ap.innerHTML = 'AIRPLAY <small id="menuAirState">—</small>';
      b.before(ap);
      ap.addEventListener('click', () => { try { (P.use || P.plain).webkitShowPlaybackTargetPicker(); } catch (e) { toast('AIRPLAY · ' + e.message); } });
    }
    // 0.1.77: SONIDO DECK 90 (Own): the radio from Deck 90's own player while the face is in sight
    if (P.graphOff) {
      const ow = document.createElement('button'); ow.type = 'button'; ow.className = 'menu-go'; ow.id = 'menuOwn';
      ow.innerHTML = 'SONIDO DECK 90 <small id="menuOwnState">—</small>';
      b.before(ow);
      const paintOwn = () => { document.getElementById('menuOwnState').textContent = !P.own.can() ? 'ESTE iPHONE NO PUEDE: HACE FALTA iOS 26' : K.own === true ? 'PRENDIDO · LA PANTALLA QUEDA PRENDIDA' : 'APAGADO · SUENA DIRECTO'; };
      paintOwn();
      ow.addEventListener('click', () => {
        if (!P.own.can()) { toast('SONIDO DECK 90 · este iPhone no tiene WebCodecs: hace falta iOS 26', 3500); return; }
        K.own = K.own !== true; save(); paintOwn();
        if (K.own) {
          graph(); if (P.ctx && P.ctx.state !== 'running') P.ctx.resume().catch(() => {});
          toast('SONIDO DECK 90 · la radio suena por Deck 90 y la pantalla queda prendida: VOL, EQ, VOLUMEN PAREJO y el VU justo. Para escucharla con el iPhone bloqueado, apagalo: bloqueado, el iPhone frena a Deck 90 y la radio se corta', 7000);
        } else { P.own.stop(); toast('SONIDO DECK 90 · apagado: la radio suena directo', 3000); }
      });
    }
    const sy = document.createElement('button'); sy.type = 'button'; sy.className = 'menu-go'; sy.id = 'menuSync';
    sy.innerHTML = 'VU · SINCRONÍA <small id="menuSyncState">—</small>';
    b.before(sy);
    sy.addEventListener('click', () => {
      const i = LAGS.indexOf(K.vuLag == null ? 'auto' : K.vuLag);
      K.vuLag = LAGS[(i + 1) % LAGS.length]; save(); airPaint();
      toast('VU · ' + syncSay() + (K.vuLag === 'auto' ? '' : ' · si va adelantado, uno más; si atrasado, uno menos'));
    });
    airPaint();
    const tapPaint = () => { document.getElementById('diagTap').textContent = 'VU EN EL iPHONE: ' + (K.tap === false ? 'APAGADO' : 'PRENDIDO'); };
    tapPaint();
    document.getElementById('diagTap').addEventListener('click', () => { K.tap = K.tap === false; save(); tapPaint(); if (K.tap === false) Tap.stop(); toast(K.tap === false ? 'VU · apagado: no se lee la copia del stream' : 'VU · prendido: el VU y el espectro siguen la radio con la pantalla prendida'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', diagBuild); else diagBuild();
  // 0.1.65: the page as tall as the window really is (web.css --app-h): measured now, and again whenever the window
  // might have changed under it (turned, back from another app, the keyboard gone), a few times while iOS settles
  // 0.1.73: the home-screen app (iOS 26/27 lays a frosted veil over its top, WebKit bug 301994): the stereo starts
  // under it, in portrait, where the status bar is (web.css html.home-app)
  if (navigator.standalone || /[?&]homeapp=1/.test(location.search)) document.documentElement.classList.add('home-app');
  function fitHeight() { const h = Math.round(window.visualViewport && document.activeElement?.tagName !== 'INPUT' ? Math.max(innerHeight, visualViewport.height) : innerHeight); document.documentElement.style.setProperty('--app-h', h + 'px'); }
  const refit = () => { fitHeight(); for (const ms of [100, 350, 800]) setTimeout(fitHeight, ms); };
  for (const ev of ['resize', 'orientationchange', 'pageshow', 'focus']) on(window, ev, refit);
  on(document, 'visibilitychange', () => { if (document.visibilityState === 'visible') refit(); });
  // 0.1.78: for DIAGNÓSTICO: when the page went out of sight and back, and how long the iPhone kept it stopped
  on(document, 'visibilitychange', () => log('pantalla', document.visibilityState === 'visible' ? 'a la vista' : 'oculta'));
  { let last = now(); setInterval(() => { const t = now(); if (t - last > 3000) log('página detenida', ((t - last) / 1000).toFixed(0) + ' s'); last = t; }, 1000); }
  on(document, 'focusout', refit);
  refit();

  window.__deck90web = { K, P, Now, RB, Jf, Lfm, Lbz, md5, keyDo, levels, spectrum, state, diag, LOG, Tap };
})();
