// Seals a GitHub token with the writing password, so only someone who knows
// the password can unlock it in the browser. Neither the password nor the
// token is ever stored in this repository in readable form.
//
//   MV_TOKEN=github_pat_... MV_PASSWORD=... node tools/seal.mjs > sealed.json
import { webcrypto as crypto } from 'node:crypto';

const token = process.env.MV_TOKEN, password = process.env.MV_PASSWORD;
if (!token || !password) { console.error('Set MV_TOKEN and MV_PASSWORD'); process.exit(1); }

const enc = new TextEncoder();
const iterations = 600000;
const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(token)));
const b64 = (u) => Buffer.from(u).toString('base64');
console.log(JSON.stringify({ v: 1, iterations, salt: b64(salt), iv: b64(iv), ct: b64(ct) }, null, 2));
