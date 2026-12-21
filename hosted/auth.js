import {
  generateAuthenticationOptions, generateRegistrationOptions,
  verifyAuthenticationResponse, verifyRegistrationResponse,
} from '@simplewebauthn/server';
import { validDomain } from './shared.js';
import { Problem, reply } from './http.js';

const session = '__Host-motif', flow = '__Host-motif-flow';
const challengeTTL = 300, sessionTTL = 7 * 86400;
const algorithms = [-7, -257];
const cookie = (name, value = '', seconds = 0) =>
  `${name}=${value}; Secure; HttpOnly; Path=/; SameSite=Strict; Max-Age=${seconds}`;
const hex = (bytes) => Array.from(bytes, (n) => n.toString(16).padStart(2, '0')).join('');
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
const hash = async (s) => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))));
async function token(req, name) {
  const entry = (req.headers.get('cookie') || '').split(';').map((x) => x.trim()).find((x) => x.startsWith(name + '='));
  const raw = entry?.slice(name.length + 1);
  return raw && /^[a-f0-9]{64}$/.test(raw) ? hash(raw) : '';
}

export async function account(req, db, required = true) {
  const id = await token(req, session);
  const user = id && await db.prepare(
    'SELECT u.id, u.school FROM users u JOIN sessions s ON u.id=s.user_id WHERE s.token=? AND s.expires>unixepoch()',
  ).bind(id).first();
  if (!user && required) throw new Problem(401, 'Sign in to your account first.');
  return user || null;
}

export async function logout(req, db) {
  await db.prepare('DELETE FROM sessions WHERE token=?').bind(await token(req, session)).run();
  return reply({ ok: true }, 200, [cookie(session), cookie(flow)]);
}

const failed = () => new Problem(401, 'Passkey verification failed or timed out. Start again with the matching passkey.');

// Each challenge is bound to this browser by an HttpOnly cookie. A typed
// email is a private passkey label, never the key of a user or a credential.
export async function begin(req, db, origin, { kind, school }) {
  if (!['register', 'login', 'close'].includes(kind)) throw new Problem(400, 'Choose a passkey action.');
  const current = await account(req, db, kind === 'close');
  if (current && kind !== 'close') throw new Problem(409, 'Sign out before switching accounts.');
  if (kind === 'register' && !validDomain(school)) throw new Problem(400, 'Enter a valid school email.');
  const rpID = new URL(origin).hostname;
  const options = kind === 'register'
    ? await generateRegistrationOptions({
      rpName: 'Motif', rpID, userName: 'Motif', attestationType: 'none',
      supportedAlgorithmIDs: algorithms,
      authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
      timeout: 120000,
    })
    : await generateAuthenticationOptions({
      rpID, userVerification: 'required', timeout: 120000,
      ...(current ? { allowCredentials: (await db.prepare(
        'SELECT id FROM passkeys WHERE user_id=?',
      ).bind(current.id).all()).results } : {}),
    });
  const ticket = random();
  await db.batch([
    db.prepare('DELETE FROM challenges WHERE expires<=unixepoch() OR token=?').bind(await token(req, flow)),
    db.prepare('DELETE FROM sessions WHERE expires<=unixepoch()'),
    db.prepare('INSERT INTO challenges(token,kind,challenge,user_id,school,expires) VALUES(?,?,?,?,?,unixepoch()+?)')
      .bind(await hash(ticket), kind, options.challenge, options.user?.id ?? current?.id ?? null,
        kind === 'register' ? school : null, challengeTTL),
  ]);
  return reply(options, 200, [cookie(flow, ticket, challengeTTL)]);
}

export async function finish(req, db, origin, { response, kind }) {
  // Atomic consumption also covers concurrent submissions in different Workers.
  const claim = await db.prepare('DELETE FROM challenges WHERE token=? AND expires>unixepoch() RETURNING *')
    .bind(await token(req, flow)).first();
  if (!claim || claim.kind !== kind || typeof response?.id !== 'string' || response.id.length > 1500) throw failed();
  const check = {
    response, expectedChallenge: claim.challenge, expectedOrigin: origin, expectedRPID: new URL(origin).hostname,
    requireUserVerification: true,
  };
  let owner = claim.user_id;
  const writes = [];
  if (kind === 'register') {
    const result = await verifyRegistrationResponse({
      ...check, requireUserPresence: true, supportedAlgorithmIDs: algorithms,
    }).catch(() => null);
    if (!result?.verified || !result.registrationInfo?.userVerified) throw failed();
    const { credential } = result.registrationInfo;
    writes.push(
      db.prepare('INSERT INTO users(id,school,created) VALUES(?,?,unixepoch())').bind(owner, claim.school),
      db.prepare('INSERT INTO passkeys(id,user_id,public_key,counter) VALUES(?,?,?,?)')
        .bind(credential.id, owner, new Uint8Array(credential.publicKey), credential.counter),
    );
  } else {
    const key = await db.prepare('SELECT * FROM passkeys WHERE id=?').bind(response.id).first();
    if (!key || (owner && key.user_id !== owner) ||
        (response.response?.userHandle && response.response.userHandle !== key.user_id)) throw failed();
    const result = await verifyAuthenticationResponse({
      ...check, credential: { id: key.id, publicKey: new Uint8Array(key.public_key), counter: key.counter },
    }).catch(() => null);
    if (!result?.verified || !result.authenticationInfo?.userVerified) throw failed();
    owner = key.user_id;
    if (kind === 'close') {
      if ((await account(req, db)).id !== owner) throw failed();
      await db.prepare('DELETE FROM users WHERE id=?').bind(owner).run();
      return reply({ ok: true }, 200, [cookie(session), cookie(flow)]);
    }
    const updated = await db.prepare('UPDATE passkeys SET counter=? WHERE id=? AND counter=?')
      .bind(result.authenticationInfo.newCounter, key.id, key.counter).run();
    if (!updated.meta.changes) throw failed();
  }
  const secret = random();
  writes.push(
    db.prepare('DELETE FROM sessions WHERE token=?').bind(await token(req, session)),
    db.prepare('INSERT INTO sessions(token,user_id,expires) VALUES(?,?,unixepoch()+?)')
      .bind(await hash(secret), owner, sessionTTL),
  );
  await db.batch(writes);
  return reply({ ok: true }, 200, [cookie(session, secret, sessionTTL), cookie(flow)]);
}
