/* Notifications web : VAPID (RFC 8292) et chiffrement aes128gcm (RFC 8291), sans dépendance */
const te = new TextEncoder();
export const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const deb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const colle = (...L) => { const r = new Uint8Array(L.reduce((n, a) => n + a.length, 0)); let i = 0; for (const a of L) { r.set(a, i); i += a.length } return r };
const hkdf = async (sel, cle, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sel, info }, await crypto.subtle.importKey('raw', cle, 'HKDF', false, ['deriveBits']), n * 8));

/* les seuls services de notification acceptés : rien d'autre n'est joignable depuis ce serveur */
export function adresseOk(u) {
  try {
    const a = new URL(u);
    return a.protocol === 'https:' && !a.port && !a.username && !a.password &&
      (['fcm.googleapis.com', 'updates.push.services.mozilla.com', 'web.push.apple.com'].includes(a.hostname) || /^[a-z0-9-]+\.push\.apple\.com$/.test(a.hostname) || /^[a-z0-9-]+\.notify\.windows\.com$/.test(a.hostname));
  } catch { return false }
}

export async function nouvelleCle() {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']);
  return { prive: await crypto.subtle.exportKey('jwk', k.privateKey), public: b64u(await crypto.subtle.exportKey('raw', k.publicKey)) };
}

async function jeton(adresse, cle, contact) {
  const tete = b64u(te.encode('{"typ":"JWT","alg":"ES256"}')), corps = b64u(te.encode(JSON.stringify({ aud: new URL(adresse).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: contact })));
  const { kty, crv, x, y, d } = cle.prive, k = await crypto.subtle.importKey('jwk', { kty, crv, x, y, d }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return tete + '.' + corps + '.' + b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, te.encode(tete + '.' + corps)));
}

export async function chiffre(texte, p256dh, auth, essai) {
  const ua = deb64u(p256dh), sel = essai?.sel || crypto.getRandomValues(new Uint8Array(16));
  const ici = essai?.paire || await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', ici.publicKey));
  const eux = await crypto.subtle.importKey('raw', ua, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const commun = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: eux }, ici.privateKey, 256));
  const ikm = await hkdf(deb64u(auth), commun, colle(te.encode('WebPush: info\0'), ua, pub), 32);
  const cek = await hkdf(sel, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(sel, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, k, colle(te.encode(texte), new Uint8Array([2]))));
  return colle(sel, new Uint8Array([0, 0, 16, 0, pub.length]), pub, c);
}

export async function pousse(abo, texte, cle, contact) {
  const r = await fetch(abo.adresse, {
    method: 'POST', redirect: 'manual', body: await chiffre(texte, abo.p256dh, abo.auth),
    headers: { 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '3600', urgency: 'high', authorization: `vapid t=${await jeton(abo.adresse, cle, contact)}, k=${cle.public}` }
  });
  return r.status;
}
