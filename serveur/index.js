import { adresseOk, nouvelleCle, pousse } from './push.js';

const CONTACT = 'https://ovazur.github.io/alfred/';
const ORIGINES = /^(https:\/\/ovazur\.github\.io|http:\/\/(localhost|127\.0\.0\.1):\d+)$/;
const TABLES = [
  'CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS fiches(h TEXT PRIMARY KEY, c TEXT NOT NULL, t INTEGER NOT NULL, n INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS fiches_n ON fiches(n)',
  'CREATE TABLE IF NOT EXISTS appareils(id TEXT PRIMARY KEY, qui TEXT NOT NULL, adresse TEXT NOT NULL UNIQUE, p256dh TEXT NOT NULL, auth TEXT NOT NULL, vu INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS programme(id TEXT NOT NULL, qui TEXT NOT NULL, a INTEGER NOT NULL, c TEXT NOT NULL, PRIMARY KEY(qui, id))',
  'CREATE INDEX IF NOT EXISTS programme_a ON programme(a)',
  'CREATE TABLE IF NOT EXISTS partis(id TEXT PRIMARY KEY, a INTEGER NOT NULL)'
];
let pret = null;
const base = env => pret ??= env.DB.batch(TABLES.map(q => env.DB.prepare(q))).catch(e => { pret = null; throw e });
const lire = async (env, k) => (await env.DB.prepare('SELECT v FROM meta WHERE k=?').bind(k).first())?.v ?? null;
const empreinte = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(x => x.toString(16).padStart(2, '0')).join('');
const pareil = (a, b) => { if (!a || !b || a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0 };
const texte = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max;
const nom = v => typeof v === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(v);

async function vapid(env) {
  let v = await lire(env, 'vapid');
  if (!v) { await env.DB.prepare("INSERT OR IGNORE INTO meta(k,v) VALUES('vapid',?)").bind(JSON.stringify(await nouvelleCle())).run(); v = await lire(env, 'vapid') }
  return JSON.parse(v);
}

async function envoyer(env, qui, c, sauf) {
  const L = (await env.DB.prepare('SELECT * FROM appareils WHERE qui=? AND id<>?').bind(qui, sauf || '').all()).results;
  if (!L.length) return 0;
  const cle = await vapid(env); let n = 0;
  for (const a of L) {
    const s = await pousse(a, c, cle, CONTACT).catch(() => 0);
    if (s >= 200 && s < 300) n++;
    else if (s === 404 || s === 410) await env.DB.prepare('DELETE FROM appareils WHERE id=?').bind(a.id).run();
  }
  return n;
}

const actions = {
  /* échange les fiches modifiées ; la plus récente gagne */
  async synchro(env, o) {
    const E = Array.isArray(o.envois) ? o.envois : [], lim = Date.now() + 3e5;
    if (E.length > 400 || E.some(e => !nom(e?.h) || !texte(e.c, 6e4) || !Number.isInteger(e.t) || e.t < 0)) return [400, { erreur: 'envoi' }];
    const Q = [];
    if (E.length) {
      Q.push(env.DB.prepare("INSERT OR IGNORE INTO meta(k,v) VALUES('n','0')"));
      Q.push(env.DB.prepare("UPDATE meta SET v=CAST(CAST(v AS INTEGER)+1 AS TEXT) WHERE k='n'"));
      Q.push(env.DB.prepare(`INSERT INTO fiches(h,c,t,n) SELECT json_extract(value,'$.h'),json_extract(value,'$.c'),json_extract(value,'$.t'),(SELECT CAST(v AS INTEGER) FROM meta WHERE k='n') FROM json_each(?1) WHERE true
        ON CONFLICT(h) DO UPDATE SET c=excluded.c,t=excluded.t,n=excluded.n WHERE excluded.t>fiches.t`).bind(JSON.stringify(E.map(e => ({ h: e.h, c: e.c, t: Math.min(e.t, lim) })))));
    }
    const depuis = Number.isInteger(o.depuis) ? o.depuis : 0;
    Q.push(env.DB.prepare('SELECT h,c,t,n FROM fiches WHERE n>?1 ORDER BY n').bind(depuis));
    const F = (await env.DB.batch(Q)).at(-1).results;
    return [200, { fiches: F.map(({ h, c, t }) => ({ h, c, t })), n: F.length ? F.at(-1).n : depuis }];
  },
  async appareil(env, o) {
    const a = o.abonnement;
    if (!nom(o.id) || !nom(o.qui) || !adresseOk(a?.endpoint) || !texte(a?.keys?.p256dh, 200) || !texte(a?.keys?.auth, 100)) return [400, { erreur: 'abonnement' }];
    await env.DB.batch([
      env.DB.prepare('DELETE FROM appareils WHERE id=? OR adresse=?').bind(o.id, a.endpoint),
      env.DB.prepare('INSERT INTO appareils(id,qui,adresse,p256dh,auth,vu) VALUES(?,?,?,?,?,?)').bind(o.id, o.qui, a.endpoint, a.keys.p256dh, a.keys.auth, Date.now())
    ]);
    return [200, { ok: true }];
  },
  async oublier(env, o) { if (!nom(o.id)) return [400, {}]; await env.DB.prepare('DELETE FROM appareils WHERE id=?').bind(o.id).run(); return [200, { ok: true }] },
  /* remplace les notifications à venir d'une personne */
  async programme(env, o) {
    const L = Array.isArray(o.liste) ? o.liste : null, now = Date.now();
    if (!nom(o.qui) || !L || L.length > 60 || L.some(e => !nom(e?.id) || !Number.isInteger(e.a) || e.a > now + 12e8 || !texte(e.c, 3000))) return [400, { erreur: 'programme' }];
    await env.DB.batch([
      env.DB.prepare('DELETE FROM programme WHERE qui=?').bind(o.qui),
      env.DB.prepare(`INSERT OR REPLACE INTO programme(id,qui,a,c) SELECT json_extract(value,'$.id'),?1,json_extract(value,'$.a'),json_extract(value,'$.c') FROM json_each(?2) WHERE json_extract(value,'$.a')>?3`).bind(o.qui, JSON.stringify(L.map(({ id, a, c }) => ({ id, a, c }))), now - 6e4)
    ]);
    return [200, { ok: true }];
  },
  async prevenir(env, o) { if (!nom(o.qui) || !texte(o.c, 3000)) return [400, {}]; return [200, { envoyes: await envoyer(env, o.qui, o.c, nom(o.sauf) ? o.sauf : '') }] },
  async cle(env) { return [200, { cle: (await vapid(env)).public, appareils: (await env.DB.prepare('SELECT id,qui FROM appareils').all()).results }] },
  async effacer(env) { await env.DB.batch(['meta', 'fiches', 'appareils', 'programme', 'partis'].map(t => env.DB.prepare('DELETE FROM ' + t))); return [200, { ok: true }] }
};

const PAGE = `<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Serveur d’Alfred</title>
<body style="margin:0;min-height:100vh;display:grid;place-content:center;gap:14px;padding:28px;background:#f7efde;color:#1d1719;font:17px/1.45 -apple-system,system-ui,sans-serif;text-align:center">
<h1 style="margin:0;font-size:32px">Le serveur d’Alfred est prêt</h1><p style="margin:0;color:#6b6064">Copiez son adresse, puis collez-la dans Alfred : Maison, Profils et réglages, Nos deux téléphones.</p>
<code id="a" style="background:#fffdf9;border-radius:12px;padding:14px;word-break:break-all"></code><button id="b" style="font:600 17px system-ui;border:0;border-radius:14px;min-height:50px;background:#7a2036;color:#fff">Copier l’adresse</button>
<script>a.textContent=location.origin;b.onclick=()=>navigator.clipboard.writeText(location.origin).then(()=>b.textContent='Adresse copiée')</script></body></html>`;

export default {
  async fetch(req, env) {
    const u = new URL(req.url), o = req.headers.get('origin') || '', ok = ORIGINES.test(o);
    const tete = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', vary: 'origin', ...(ok ? { 'access-control-allow-origin': o, 'access-control-allow-headers': 'content-type,x-foyer', 'access-control-allow-methods': 'POST', 'access-control-max-age': '86400' } : {}) };
    const dit = (s, j) => new Response(JSON.stringify(j), { status: s, headers: { ...tete, 'content-type': 'application/json' } });
    if (req.method === 'OPTIONS') return new Response(null, { status: ok ? 204 : 403, headers: tete });
    if (req.method === 'GET') return u.pathname === '/' ? new Response(PAGE, { headers: { ...tete, 'content-type': 'text/html; charset=utf-8' } }) : dit(404, {});
    if (req.method !== 'POST' || !ok) return dit(403, { erreur: 'origine' });
    if (+(req.headers.get('content-length') || 0) > 3e6) return dit(413, { erreur: 'taille' });
    try {
      await base(env);
      const corps = await req.text(); if (corps.length > 3e6) return dit(413, { erreur: 'taille' });
      let j; try { j = JSON.parse(corps || '{}') } catch { return dit(400, { erreur: 'json' }) }
      const jeton = req.headers.get('x-foyer') || '', a = u.pathname.slice(1);
      if (!/^[0-9a-f]{64}$/.test(jeton)) return dit(401, { erreur: 'foyer' });
      const h = await empreinte(jeton);
      /* un seul foyer : le premier téléphone le crée, les suivants ont besoin de son invitation */
      /* un foyer resté vide (création interrompue, clé perdue) peut être recréé ; dès qu'il contient quelque chose, il est verrouillé */
      if (a === 'creer') await env.DB.prepare("INSERT INTO meta(k,v) VALUES('foyer',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v WHERE NOT EXISTS(SELECT 1 FROM fiches) AND NOT EXISTS(SELECT 1 FROM appareils)").bind(h).run();
      const f = await lire(env, 'foyer');
      if (!f) return dit(404, { erreur: 'aucun_foyer' });
      if (!pareil(f, h)) return dit(a === 'creer' ? 409 : 401, { erreur: a === 'creer' ? 'deja_cree' : 'foyer' });
      if (a === 'creer') return dit(200, { ok: true });
      const g = Object.hasOwn(actions, a) ? actions[a] : null;
      return g ? dit(...await g(env, j || {})) : dit(404, { erreur: 'action' });
    } catch { return dit(500, { erreur: 'serveur' }) }
  },
  async scheduled(ev, env) {
    await base(env);
    const now = Date.now();
    const L = (await env.DB.prepare('SELECT id,qui,a,c FROM programme WHERE a<=?1 ORDER BY a LIMIT 10').bind(now).all()).results;
    for (const e of L) {
      /* marqué avant l'envoi : jamais deux fois la même, même si le programme est réenvoyé entre-temps */
      const k = e.qui + '|' + e.id, r = await env.DB.prepare('INSERT OR IGNORE INTO partis(id,a) VALUES(?,?)').bind(k, now).run();
      await env.DB.prepare('DELETE FROM programme WHERE qui=? AND id=?').bind(e.qui, e.id).run();
      if (r.meta.changes && now - e.a < 18e5) await envoyer(env, e.qui, e.c, '');
    }
    if (L.length) await env.DB.prepare('DELETE FROM partis WHERE a<?').bind(now - 1728e5).run();
  }
};
