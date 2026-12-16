// ═══════════════════════════════════════
//  Deck 90 for iPhone: the site's own worker (Cloudflare Pages, advanced mode). The page itself is static (env.ASSETS);
//  /api/ is what a page can't do in Safari:
//   /api/stream?u=  a radio's stream, passed through as it comes: an http station plays on the https page, and it is
//                   the site's own sound, so Web Audio may read it (the VU, the spectrum, the equalizer)
//   /api/icy?u=     the song a stream says now (its ICY title), its bitrate and format: the first bytes, then closed
//   /api/where?u=   where a station's address sends a listener now (0.1.75): the redirects followed by hand, the last
//                   address said, nothing of the stream read (StreamTheWorld sends each listener to one of its servers)
//   /api/get?u=     a question to one of a few services that don't answer pages (CORS): Radio Paradise's song,
//                   Last.fm, ListenBrainz, MusicBrainz, the town's name
//  The whole site sits behind Cloudflare Access (a code to the person's mail), so none of this is open to anyone else.
// ═══════════════════════════════════════
const UA = 'Deck90-Web/__VERSION__ ( https://github.com/djkollmax/deck-90-android )';
const GET_HOSTS = /^(api\.radioparadise\.com|ws\.audioscrobbler\.com|api\.listenbrainz\.org|musicbrainz\.org|api\.bigdatacloud\.net|([a-z0-9-]+\.)?api\.radio-browser\.info)$/i;

// an address out there: http or https, a name that isn't this network's own (no local or private addresses)
function target(u, local) {
  let t; try { t = new URL(u); } catch (_) { return null; }
  if (!/^https?:$/.test(t.protocol) || t.username || t.password) return null;
  const h = t.hostname.toLowerCase();
  if (local) return t;                                              // the tests' own pretend station, on this machine
  if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal') || /^\[/.test(h)) return null;
  const ip = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(h);
  if (ip) {
    const [a, b] = [+ip[1], +ip[2]];
    if (a === 10 || a === 127 || a === 0 || a >= 224 || a === 169 && b === 254 || a === 172 && b >= 16 && b <= 31 || a === 192 && b === 168 || a === 100 && b >= 64 && b <= 127) return null;
  }
  return t;
}
const bad = (code, msg) => new Response(JSON.stringify({ error: msg }), { status: code, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

// 0.1.75: the address a station's redirects end at, so the sound and the meters' copy go to the same server
async function where(req, t, local) {
  let at = t;
  for (let hop = 0; hop < 5; hop++) {
    // 0.1.76: past the first hop the address found is already a server; one slow to answer its own stream (StreamTheWorld's
    // edges take 1-3 s) is that server, not a failure: the lookup used to run out of time and the sound and the copy
    // went to two different edges
    const ac = new AbortController(), timer = setTimeout(() => ac.abort(), hop ? 2500 : 4000);
    let r;
    try { r = await fetch(at.toString(), { headers: { 'User-Agent': UA, 'Icy-MetaData': '0', Accept: '*/*' }, redirect: 'manual', signal: ac.signal }); }
    catch (e) { if (hop) break; throw e; }
    finally { clearTimeout(timer); }
    const next = r.status >= 300 && r.status < 400 ? r.headers.get('location') : null;
    try { r.body && r.body.cancel(); } catch (_) {}
    ac.abort();
    if (!next) break;
    const n = target(new URL(next, at).toString(), local); if (!n) break;
    at = n;
  }
  return new Response(JSON.stringify({ url: at.toString() }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
}

async function stream(req, t) {
  const r = await fetch(t.toString(), { headers: { 'User-Agent': UA, 'Icy-MetaData': '0', Accept: '*/*' }, redirect: 'follow', signal: req.signal });
  if (!r.ok || !r.body) return bad(502, 'the station answered ' + r.status);
  const type = r.headers.get('content-type') || 'audio/mpeg';
  if (/text\/html|application\/json/i.test(type)) return bad(502, 'not a stream');
  // Safari doesn't know aacp (AAC+): it's AAC to it
  const ctype = /aacp|aac\+/i.test(type) ? 'audio/aac' : /audio|ogg|mpegurl|octet/i.test(type) ? type : 'audio/mpeg';
  const h = new Headers({ 'content-type': ctype, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' });
  for (const k of ['icy-br', 'icy-name', 'icy-sr', 'icy-genre']) { const v = r.headers.get(k); if (v) h.set('x-' + k, v.slice(0, 120)); }
  return new Response(r.body, { status: 200, headers: h });
}

// the ICY title: what comes after the first icy-metaint bytes (one length byte × 16)
async function icy(req, t) {
  const ac = new AbortController(), timer = setTimeout(() => ac.abort(), 8000);
  try {
    const r = await fetch(t.toString(), { headers: { 'User-Agent': UA, 'Icy-MetaData': '1', Accept: '*/*' }, redirect: 'follow', signal: ac.signal });
    const out = { type: (r.headers.get('content-type') || '').slice(0, 60), br: parseInt(r.headers.get('icy-br') || '', 10) || 0, name: (r.headers.get('icy-name') || '').slice(0, 120) };
    const every = parseInt(r.headers.get('icy-metaint') || '', 10);
    if (!r.ok || !r.body || !(every > 0 && every <= 262144)) { try { r.body && r.body.cancel(); } catch (_) {} return json(out); }
    const reader = r.body.getReader(); let seen = 0, need = every + 1, meta = null, mlen = -1;
    const parts = [];
    while (true) {
      const { done, value } = await reader.read(); if (done) break;
      parts.push(value); seen += value.length;
      if (mlen < 0 && seen >= every + 1) { const all = join(parts); mlen = all[every] * 16; need = every + 1 + mlen; }
      if (mlen >= 0 && seen >= need) { meta = join(parts).subarray(every + 1, every + 1 + mlen); break; }
      if (seen > every + 4200) break;
    }
    try { reader.cancel(); } catch (_) {}
    if (meta && meta.length) {
      const text = decode(meta), m = /StreamTitle='(.*?)';/s.exec(text);
      if (m) out.title = m[1].replace(/\s+/g, ' ').trim().slice(0, 200);
    } else if (mlen === 0) out.title = undefined;
    return json(out);
  } catch (e) { return bad(502, String(e && e.message || e).slice(0, 120)); }
  finally { clearTimeout(timer); }
}
function join(parts) { const n = parts.reduce((a, p) => a + p.length, 0), o = new Uint8Array(n); let i = 0; for (const p of parts) { o.set(p, i); i += p.length; } return o; }
// most stations send UTF-8; some, Latin-1
function decode(b) { const end = b.indexOf(0); const s = end >= 0 ? b.subarray(0, end) : b; try { return new TextDecoder('utf-8', { fatal: true }).decode(s); } catch (_) { return new TextDecoder('latin1').decode(s); } }
const json = o => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

async function get(req, t) {
  if (t.protocol !== 'https:' || !GET_HOSTS.test(t.hostname)) return bad(403, 'not allowed');
  const h = { 'User-Agent': UA, Accept: req.headers.get('accept') || 'application/json' };
  for (const k of ['content-type', 'authorization']) { const v = req.headers.get(k); if (v) h[k] = v; }
  const body = req.method === 'POST' ? await req.arrayBuffer() : undefined;
  if (body && body.byteLength > 256 * 1024) return bad(413, 'too big');
  const r = await fetch(t.toString(), { method: req.method === 'POST' ? 'POST' : 'GET', headers: h, body, redirect: 'follow' });
  return new Response(r.body, { status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'application/json', 'cache-control': 'no-store' } });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    const t = target(url.searchParams.get('u') || '', !!(env && env.DEV_LOCAL));
    if (!t) return bad(400, 'bad address');
    try {
      if (url.pathname === '/api/stream') return await stream(req, t);
      if (url.pathname === '/api/icy') return await icy(req, t);
      if (url.pathname === '/api/where') return await where(req, t, !!(env && env.DEV_LOCAL));
      if (url.pathname === '/api/get') return await get(req, t);
    } catch (e) { return bad(502, String(e && e.message || e).slice(0, 120)); }
    return bad(404, 'no such thing');
  },
};
