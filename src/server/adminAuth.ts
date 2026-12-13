/**
 * EXIMERA — Admin Portal Kimlik Katmanı (ADMIN_MODE + WebAuthn Passkey)
 *
 * Bu modül, admin portalının AYRI Node.js kurulumunda (ADMIN_MODE=true) kullanılan:
 *  1. admin_sessions oturum katmanı — ana app'in `sessions` tablosundan BİLEŞİK:
 *     admin oturumları yalnızca ADMIN_MODE kurulumda geçerlidir (origen ayrımı).
 *  2. WebAuthn passkey altyapısı — ikinci faktör: kayıt + doğrulama uçları,
 *     challenge bellek-içi saklama (TTL 120 sn, tek süreç).
 *
 * Güvenlik notları:
 *  - ADMIN_MODE=true iken temporary-login / passwordless-login KAPANIR (parola
 *    atlayarak 2FA'yı bypass etmemek için).
 *  - admin_sessions yalnızca role='admin' kullanıcılar için çözülür.
 *  - Passkey doğrulamasında userVerification='required' zorlanır (Windows Hello /
 *    Touch ID / YubiKey PIN) — cihaz-bağı giriş hedefi bununla sağlanır.
 *  - Passkey'ler RP ID'ye (origin) bağlıdır: yalnızca kaydedildiği alan adında
 *    çalışırlar → passkey kaydı admin subdomain'inde yapılmalıdır.
 *  - rpID/origin isteğin Host başlığından türetilir; env ile sabitlenebilir
 *    (ADMIN_RP_ID / ADMIN_ORIGIN) — subdomain'e taşınırken sabitleme ÖNERİLİR.
 */

import { Router, type Request, type Response, type NextFunction } from 'express';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
} from '@simplewebauthn/server';
import type {
  RegistrationResponseJSON,
  AuthenticationResponseJSON,
} from '@simplewebauthn/server';
import { getMainStore } from './database';

type AuthenticatorTransportFuture = 'usb' | 'nfc' | 'ble' | 'smart-card' | 'hybrid' | 'internal' | 'cable';

export function isAdminMode(): boolean {
  return process.env.ADMIN_MODE === 'true' || process.env.ADMIN_MODE === '1';
}

export function adminCookieName(): string {
  return process.env.ADMIN_SESSION_COOKIE || 'eximera_admin_session';
}

const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000; // admin oturumu 8 saat (public 24 saat)
const CHALLENGE_TTL_MS = 120 * 1000;

function tokenHash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

// ── İstek yardımcıları (storageRouter'dan bağımsız — dairesel import yok) ────
function readCookie(req: Request, name: string): string {
  return (req.headers.cookie || '').split(';').map((x) => x.trim()).find((x) => x.startsWith(name + '='))?.slice(name.length + 1) || '';
}
function requestToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.startsWith('Bearer ')) return auth.slice(7).trim() || null;
  const header = req.headers['x-auth-token'];
  if (typeof header === 'string' && header.trim()) return header.trim();
  if (Array.isArray(header) && header[0]?.trim()) return header[0].trim();
  return null;
}
function isHttps(req: Request): boolean {
  return req.secure
    || req.headers['x-forwarded-proto'] === 'https'
    || req.headers['x-forwarded-ssl'] === 'on'
    || (typeof req.headers.origin === 'string' && req.headers.origin.startsWith('https://'));
}
function sessionCookieOptions(req: Request) {
  return isHttps(req)
    ? { httpOnly: true, sameSite: 'none' as const, secure: true, partitioned: true, maxAge: ADMIN_SESSION_TTL_MS, path: '/' }
    : { httpOnly: true, sameSite: 'lax' as const, secure: false, maxAge: ADMIN_SESSION_TTL_MS, path: '/' };
}

// ── RP / origin türetme ──────────────────────────────────────────────────────
function requestOrigin(req: Request): string {
  if (process.env.ADMIN_ORIGIN) return process.env.ADMIN_ORIGIN;
  const proto = req.secure || req.headers['x-forwarded-proto'] === 'https' ? 'https' : 'http';
  return `${proto}://${req.headers.host || 'localhost'}`;
}

function requestRpId(req: Request): string {
  if (process.env.ADMIN_RP_ID) return process.env.ADMIN_RP_ID;
  const host = String(req.headers.host || 'localhost').split(':')[0];
  return host;
}

/**
 * User verification politikası: Google Şifre Yöneticisi ('ekran kilidi ile kaydet'
 * kapalıyken) UV=false döndürebildiği için default 'preferred'; ADMIN_PASSKEY_UV=required
 * ile sıkılaştırılabilir. Kayıt seçenekleri ve tüm doğrulamalar bu tek fonksiyona bağlı.
 */
export function userVerification(): UserVerificationRequirement {
  const v = String(process.env.ADMIN_PASSKEY_UV || 'preferred').toLowerCase();
  return v === 'required' ? 'required' : 'preferred';
}

// ── Challenge deposu (bellek içi, tek süreç) ─────────────────────────────────
export type PasskeyScope = 'admin' | 'portal';

type ChallengeEntry = {
  challenge: string;
  kind: 'register-admin' | 'register-portal' | 'auth-admin' | 'auth-portal';
  userId?: string;
  username?: string;
  expiresAt: number;
};
// Challenge deposu: SQLite (Passenger çok-süreçli çalışabilir — kayıt/doğrulama
// istekleri farklı süreçlere düşse de challenge tutarlıdır).
function storeChallenge(kind: ChallengeEntry['kind'], data: Omit<ChallengeEntry, 'expiresAt' | 'kind'>): string {
  const id = randomBytes(16).toString('hex');
  const db = getMainStore().db;
  db.prepare('DELETE FROM passkey_challenges WHERE expires_at<?').run(Date.now());
  db.prepare('INSERT INTO passkey_challenges(id,kind,challenge,user_id,username,expires_at) VALUES(?,?,?,?,?,?)')
    .run(id, kind, data.challenge, data.userId ?? null, data.username ?? null, Date.now() + CHALLENGE_TTL_MS);
  return id;
}
export function takeChallenge(id: string, kind: ChallengeEntry['kind'], match?: { userId?: string }): ChallengeEntry | null {
  const db = getMainStore().db;
  const row = db.prepare('SELECT * FROM passkey_challenges WHERE id=?').get(id) as
    { id: string; kind: string; challenge: string; user_id: string | null; username: string | null; expires_at: number } | undefined;
  if (row) db.prepare('DELETE FROM passkey_challenges WHERE id=?').run(id); // tek kullanım
  if (!row || row.kind !== kind || row.expires_at < Date.now()) return null;
  if (match?.userId && row.user_id !== match.userId) return null;
  return { challenge: row.challenge, kind: row.kind as ChallengeEntry['kind'], userId: row.user_id ?? undefined, username: row.username ?? undefined, expiresAt: row.expires_at };
}

// ── admin_sessions katmanı ───────────────────────────────────────────────────
export function createAdminSession(userId: string, ip: string | null, userAgent: string | null): string {
  const db = getMainStore().db;
  const token = randomBytes(32).toString('hex');
  db.prepare('DELETE FROM admin_sessions WHERE expires_at<?').run(Date.now());
  db.prepare('INSERT INTO admin_sessions(token_hash,user_id,expires_at,created_at,ip,user_agent) VALUES(?,?,?,?,?,?)')
    .run(tokenHash(token), userId, Date.now() + ADMIN_SESSION_TTL_MS, new Date().toISOString(), ip, userAgent);
  return token;
}

export type AdminSessionUser = { id: string; username: string; role: string };

/** Sıkı: yalnız admin_sessions tablosundan çözer (ADMIN_MODE kurulum). */
export function resolveAdminSession(req: Request): AdminSessionUser | null {
  const db = getMainStore().db;
  const raw = requestToken(req) || readCookie(req, adminCookieName());
  if (!raw) return null;
  const row = db.prepare(
    `SELECT u.id, u.username, u.role FROM admin_sessions s JOIN users u ON u.id=s.user_id
     WHERE s.token_hash=? AND s.expires_at>?`
  ).get(tokenHash(raw), Date.now()) as { id: string; username: string; role: string } | undefined;
  if (!row) return null;
  if (row.role !== 'admin') return null; // yalnız iç birim oturumları admin kurulumda geçerli
  return row;
}

/** Esnek: ADMIN_MODE'da admin_sessions; tek-app kurulumda mevcut sessions tablosu (role=admin). */
function resolveAdminUserAnySetup(req: Request): AdminSessionUser | null {
  if (isAdminMode()) return resolveAdminSession(req);
  const db = getMainStore().db;
  const raw = requestToken(req) || readCookie(req, 'wxm_session');
  if (!raw) return null;
  const row = db.prepare(
    `SELECT u.id, u.username, u.role FROM sessions s JOIN users u ON u.id=s.user_id
     WHERE s.token_hash=? AND s.expires_at>?`
  ).get(tokenHash(raw), Date.now()) as { id: string; username: string; role: string } | undefined;
  if (!row || row.role !== 'admin') return null;
  return row;
}

export function logoutAdminSession(req: Request): void {
  const raw = requestToken(req) || readCookie(req, adminCookieName());
  if (raw) getMainStore().db.prepare('DELETE FROM admin_sessions WHERE token_hash=?').run(tokenHash(raw));
}

function setAdminCookie(req: Request, res: Response, token: string): void {
  res.clearCookie('wxm_session', { path: '/' });
  res.cookie(adminCookieName(), token, sessionCookieOptions(req));
}

// ── Passkey CRUD ─────────────────────────────────────────────────────────────
type PasskeyRow = {
  id: string; user_id: string; credential_id: string; public_key: string;
  counter: number; transports: string | null; device_type: string | null;
  backed_up: number; label: string | null; created_at: string; last_used_at: string | null;
};
function listPasskeys(userId: string): PasskeyRow[] {
  return getMainStore().db.prepare('SELECT * FROM passkey_credentials WHERE user_id=? ORDER BY created_at').all(userId) as unknown as PasskeyRow[];
}
function findPasskeyByCredentialId(credentialId: string): PasskeyRow | undefined {
  return getMainStore().db.prepare('SELECT * FROM passkey_credentials WHERE credential_id=?').get(credentialId) as unknown as PasskeyRow | undefined;
}
export function anyAdminHasPasskey(): boolean {
  const row = getMainStore().db.prepare("SELECT COUNT(*) c FROM passkey_credentials pc JOIN users u ON u.id=pc.user_id WHERE u.role='admin'").get() as { c: number };
  return row.c > 0;
}
function passkeyRequiredEnforced(): boolean {
  return process.env.ADMIN_PASSKEY_REQUIRED !== 'false'; // default: zorunlu
}

function publicPasskeyList(userId: string): Array<{ id: string; label: string | null; deviceType: string | null; backedUp: boolean; createdAt: string; lastUsedAt: string | null }> {
  return listPasskeys(userId).map((p) => ({
    id: p.id, label: p.label, deviceType: p.device_type, backedUp: p.backed_up === 1,
    createdAt: p.created_at, lastUsedAt: p.last_used_at,
  }));
}

// ── Uç middleware ────────────────────────────────────────────────────────────
function requireAdminUser(req: Request, res: Response, next: NextFunction): void {
  const session = resolveAdminUserAnySetup(req);
  if (!session) { res.status(401).json({ error: 'Yönetici oturumu gerekli.' }); return; }
  (res.locals as { adminUser?: AdminSessionUser }).adminUser = session;
  next();
}

/** Kullanıcının kayıtlı passkey'i var mı? (login akışı kararını verir) */
export function hasUserPasskeys(userId: string): boolean {
  const row = getMainStore().db.prepare('SELECT COUNT(*) c FROM passkey_credentials WHERE user_id=?').get(userId) as { c: number };
  return row.c > 0;
}

/** Giriş challenge'ı üret — admin ve portal login akışları ortak kullanır. */
export async function startLoginChallenge(scope: PasskeyScope, req: Request, user: { id: string; username: string }): Promise<{ challengeId: string; options: Awaited<ReturnType<typeof generateAuthenticationOptions>> }> {
  const passkeys = listPasskeys(user.id);
  const options = await generateAuthenticationOptions({
    rpID: requestRpId(req),
    allowCredentials: passkeys.map((p) => ({ id: p.credential_id, transports: p.transports ? (JSON.parse(p.transports) as AuthenticatorTransportFuture[]) : undefined })),
    userVerification: userVerification(),
  });
  const challengeId = storeChallenge(`auth-${scope}`, { challenge: options.challenge, userId: user.id, username: user.username });
  return { challengeId, options };
}

/**
 * ADMIN_MODE login akışı: parola doğrulandıktan sonra çağrılır.
 *  - Hiçbir admin'in passkey'i yoksa → oturum açılır (kilitlenme koruması;
 *    panel ilk passkey kaydını ister, passkeySetupPending bayrağıyla).
 *  - Admin'in passkey'i varsa → normal oturum OLUŞTURULMAZ; auth challenge döner.
 * Dönüş: bu fonksiyon yanıt yazdıysa true.
 */
export async function handleAdminLoginAfterPassword(req: Request, res: Response, transientTokenOrPromise: string | Promise<string | null>): Promise<boolean> {
  const store = getMainStore();
  const transientToken = await transientTokenOrPromise;
  if (!transientToken) { res.status(401).json({ error: 'Kullanıcı adı veya parola hatalı.' }); return true; }
  const user = store.session(transientToken) as AdminSessionUser | undefined;
  store.logout(transientToken); // geçici genel oturumu derhal imha et — admin akışı kendi oturumunu verir
  if (!user || user.role !== 'admin') { res.status(403).json({ error: 'Bu hesap admin kurulumunda oturum açamaz.' }); return true; }

  const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || null;
  const ua = String(req.headers['user-agent'] || '').slice(0, 200);

  const passkeys = listPasskeys(user.id);
  if (passkeys.length === 0) {
    // Zorunlu mod: hiç passkey kayıtlı değilken parola girişine izin (kurulum yolu),
    // panel kullanıcıyı hemen passkey kaydına yönlendirir.
    const token = createAdminSession(user.id, ip, ua);
    setAdminCookie(req, res, token);
    res.json({ ok: true, token, expiresAt: Date.now() + ADMIN_SESSION_TTL_MS, passkeySetupPending: passkeyRequiredEnforced() });
    return true;
  }

  const { challengeId, options } = await startLoginChallenge('admin', req, user);
  res.json({ ok: true, passkeyRequired: true, challengeId, options });
  return true;
}

// ── Uçlar ────────────────────────────────────────────────────────────────────
export function registerAdminAuthEndpoints(storageRouter: Router): void {
  // Durum: login ekranı akışı buna göre kurar.
  storageRouter.get('/passkey/status', (_req, res) => {
    res.json({
      adminMode: isAdminMode(),
      passkeyEnforced: passkeyRequiredEnforced(),
      anyAdminHasPasskey: anyAdminHasPasskey(),
    });
  });

  // Kayıt seçenekleri (oturum açıkken, panel içinden)
  storageRouter.post('/passkey/register-options', (req, res, next) => { void requireAdminUser(req, res, next); }, async (req, res) => {
    const user = (res.locals as { adminUser?: AdminSessionUser }).adminUser!;
    const options = await generateRegistrationOptions({
      rpName: process.env.ADMIN_RP_NAME || 'EXIMERA Admin Portal',
      rpID: requestRpId(req),
      userName: user.username,
      userDisplayName: `EXIMERA İç Birim · ${user.username}`,
      excludeCredentials: listPasskeys(user.id).map((p) => ({ id: p.credential_id, transports: p.transports ? (JSON.parse(p.transports) as AuthenticatorTransportFuture[]) : undefined })),
      authenticatorSelection: { userVerification: userVerification(), residentKey: 'preferred' },
    });
    const challengeId = storeChallenge('register-admin', { challenge: options.challenge, userId: user.id, username: user.username });
    res.json({ challengeId, options });
  });

  // Kayıt doğrulama
  storageRouter.post('/passkey/register-verify', (req, res, next) => { void requireAdminUser(req, res, next); }, async (req, res) => {
    const user = (res.locals as { adminUser?: AdminSessionUser }).adminUser!;
    const { challengeId, label, credential } = (req.body || {}) as {
      challengeId?: string; label?: string; credential?: RegistrationResponseJSON;
    };
    const entry = takeChallenge(String(challengeId || ''), 'register-admin', { userId: user.id });
    if (!entry || !credential) { res.status(400).json({ error: 'Kayıt oturumu geçersiz veya süresi doldu.' }); return; }
    try {
      const verification = await verifyRegistrationResponse({
        response: credential,
        expectedChallenge: entry.challenge,
        expectedOrigin: requestOrigin(req),
        expectedRPID: requestRpId(req),
        requireUserVerification: userVerification() === 'required',
      });
      if (!verification.verified || !verification.registrationInfo) { res.status(400).json({ error: 'Passkey doğrulaması başarısız.' }); return; }
      const info = verification.registrationInfo;
      const db = getMainStore().db;
      const existing = findPasskeyByCredentialId(info.credential.id);
      if (existing) { res.status(409).json({ error: 'Bu güvenlik anahtarı zaten kayıtlı.' }); return; }
      db.prepare(
        `INSERT INTO passkey_credentials(id,user_id,credential_id,public_key,counter,transports,device_type,backed_up,label,created_at)
         VALUES(?,?,?,?,?,?,?,?,?,?)`
      ).run(
        randomUUID(), user.id, info.credential.id, Buffer.from(info.credential.publicKey).toString('base64'),
        info.credential.counter, JSON.stringify(info.credential.transports || []), info.credentialDeviceType || null,
        info.credentialBackedUp ? 1 : 0, (typeof label === 'string' && label.trim() ? label.trim() : 'Anahtar').slice(0, 60),
        new Date().toISOString()
      );
      res.json({ ok: true, passkeys: publicPasskeyList(user.id) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Kayıt doğrulanamadı.' });
    }
  });

  // Panel listesi
  storageRouter.get('/passkeys', (req, res, next) => { void requireAdminUser(req, res, next); }, (_req, res) => {
    const user = (res.locals as { adminUser?: AdminSessionUser }).adminUser!;
    res.json({ passkeys: publicPasskeyList(user.id) });
  });

  // Silme (son anahtar silinebilir → sonraki giriş parola ile; status ucu bunu bildirir)
  storageRouter.post('/passkeys/:id/delete', (req, res, next) => { void requireAdminUser(req, res, next); }, (req, res) => {
    const user = (res.locals as { adminUser?: AdminSessionUser }).adminUser!;
    const db = getMainStore().db;
    const row = db.prepare('SELECT user_id FROM passkey_credentials WHERE id=?').get(String(req.params.id || '')) as { user_id: string } | undefined;
    if (!row || row.user_id !== user.id) { res.status(404).json({ error: 'Passkey bulunamadı.' }); return; }
    db.prepare('DELETE FROM passkey_credentials WHERE id=?').run(String(req.params.id));
    res.json({ ok: true, passkeys: publicPasskeyList(user.id) });
  });

  // Giriş: challenge üretimi (zaten oturum açmış admin için yeniden doğrulama).
  // Login ekranındaki akış options'ı /login yanıtından alır — bu uç ikincildir.
  storageRouter.post('/passkey/auth-options', (req, res, next) => { void requireAdminUser(req, res, next); }, async (req, res) => {
    const user = (res.locals as { adminUser?: AdminSessionUser }).adminUser!;
    const passkeys = listPasskeys(user.id);
    if (passkeys.length === 0) { res.status(400).json({ error: 'Kayıtlı passkey yok.' }); return; }
    const { challengeId, options } = await startLoginChallenge('admin', req, user);
    res.json({ challengeId, options });
  });

  // Giriş: doğrulama → admin oturumu (oturumsuz; parola + challenge zinciriyle)
  storageRouter.post('/passkey/auth-verify', (req, res, next) => {
    void (async () => {
      const { challengeId, assertion } = (req.body || {}) as { challengeId?: string; assertion?: AuthenticationResponseJSON };
      const entry = takeChallenge(String(challengeId || ''), 'auth-admin');
      if (!entry?.userId || !assertion) { res.status(400).json({ error: 'Giriş oturumu geçersiz veya süresi doldu.' }); return; }
      const passkey = findPasskeyByCredentialId(assertion.id);
      if (!passkey || passkey.user_id !== entry.userId) { res.status(401).json({ error: 'Güvenlik anahtarı tanınmadı.' }); return; }
      try {
        const verification = await verifyAuthenticationResponse({
          response: assertion,
          expectedChallenge: entry.challenge,
          expectedOrigin: requestOrigin(req),
          expectedRPID: requestRpId(req),
          requireUserVerification: userVerification() === 'required',
          credential: {
            id: passkey.credential_id,
            publicKey: new Uint8Array(Buffer.from(passkey.public_key, 'base64')),
            counter: passkey.counter,
          },
        });
        if (!verification.verified) { res.status(401).json({ error: 'Güvenlik anahtarı doğrulanamadı.' }); return; }
        const newCounter = verification.authenticationInfo.newCounter;
        getMainStore().db.prepare('UPDATE passkey_credentials SET counter=?, last_used_at=? WHERE id=?')
          .run(newCounter > 0 ? newCounter : passkey.counter, new Date().toISOString(), passkey.id);
        const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.ip || null;
        const ua = String(req.headers['user-agent'] || '').slice(0, 200);
        const token = createAdminSession(entry.userId, ip, ua);
        setAdminCookie(req, res, token);
        res.json({ ok: true, token, expiresAt: Date.now() + ADMIN_SESSION_TTL_MS });
      } catch (err) {
        res.status(401).json({ error: err instanceof Error ? err.message : 'Güvenlik anahtarı doğrulanamadı.' });
      }
    })();
  });
}

// ── Alıcı portalı passkey uçları (ADMIN_MODE olmayan ana kurulum; Talep 26) ──
/**
 * WebAuthn assertion doğrulama çekirdeği: passkey'i arar, kullanıcı eşleşmesini
 * denetler, imzayı doğrular ve sayaç/son-kullanım alanlarını günceller.
 * Admin akışı kendi ucunda, portal akışı /passkey/portal-verify'da kullanır.
 */
export async function verifyPasskeyAssertion(
  req: Request,
  assertion: AuthenticationResponseJSON,
  entry: ChallengeEntry,
): Promise<{ ok: boolean; error?: string }> {
  const passkey = findPasskeyByCredentialId(assertion.id);
  if (!passkey || !entry.userId || passkey.user_id !== entry.userId) return { ok: false, error: 'Güvenlik anahtarı tanınmadı.' };
  try {
    const verification = await verifyAuthenticationResponse({
      response: assertion,
      expectedChallenge: entry.challenge,
      expectedOrigin: requestOrigin(req),
      expectedRPID: requestRpId(req),
      requireUserVerification: userVerification() === 'required',
      credential: {
        id: passkey.credential_id,
        publicKey: new Uint8Array(Buffer.from(passkey.public_key, 'base64')),
        counter: passkey.counter,
      },
    });
    if (!verification.verified) return { ok: false, error: 'Güvenlik anahtarı doğrulanamadı.' };
    const newCounter = verification.authenticationInfo.newCounter;
    getMainStore().db.prepare('UPDATE passkey_credentials SET counter=?, last_used_at=? WHERE id=?')
      .run(newCounter > 0 ? newCounter : passkey.counter, new Date().toISOString(), passkey.id);
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Güvenlik anahtarı doğrulanamadı.' };
  }
}

type PortalSessionUser = { id: string; username: string; role: string; companyId: string | null };

/**
 * Portal passkey yönetim uçları (portalRouter'a monte edilir):
 *   GET    /passkey                → kullanıcının anahtarları
 *   POST   /passkey/register-options
 *   POST   /passkey/register-verify
 *   DELETE /passkey/:id
 * Aynı `passkey_credentials` tablosu kullanılır (tek DB, admin ile ortak altyapı);
 * RP ID/origin isteğin Host'undan türetilir → anahtar kaydedildiği alan adına bağlıdır.
 */
export function registerPortalPasskeyEndpoints(portalRouter: Router, requirePortalSession: (req: Request, res: Response, next: NextFunction) => void): void {
  const portalUserOf = (res: Response): PortalSessionUser =>
    (res.locals as { portalUser?: PortalSessionUser }).portalUser!;

  portalRouter.get('/passkey', (req, res, next) => { void requirePortalSession(req, res, next); }, (req, res) => {
    res.json({ passkeys: publicPasskeyList(portalUserOf(res).id) });
  });

  portalRouter.post('/passkey/register-options', (req, res, next) => { void requirePortalSession(req, res, next); }, async (req, res) => {
    const user = portalUserOf(res);
    try {
      const options = await generateRegistrationOptions({
        rpName: process.env.ADMIN_RP_NAME || 'EXIMERA Alıcı Portalı',
        rpID: requestRpId(req),
        userName: user.username,
        userDisplayName: `EXIMERA Alıcı Portalı · ${user.username}`,
        excludeCredentials: listPasskeys(user.id).map((p) => ({ id: p.credential_id, transports: p.transports ? (JSON.parse(p.transports) as AuthenticatorTransportFuture[]) : undefined })),
        authenticatorSelection: { userVerification: userVerification(), residentKey: 'preferred' },
      });
      const challengeId = storeChallenge('register-portal', { challenge: options.challenge, userId: user.id, username: user.username });
      res.json({ challengeId, options });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Kayıt seçenekleri oluşturulamadı.' });
    }
  });

  portalRouter.post('/passkey/register-verify', (req, res, next) => { void requirePortalSession(req, res, next); }, async (req, res) => {
    const user = portalUserOf(res);
    const { challengeId, label, credential } = (req.body || {}) as {
      challengeId?: string; label?: string; credential?: RegistrationResponseJSON;
    };
    const entry = takeChallenge(String(challengeId || ''), 'register-portal', { userId: user.id });
    if (!entry || !credential) { res.status(400).json({ error: 'Kayıt oturumu geçersiz veya süresi doldu.' }); return; }
    try {
      const verification = await verifyRegistrationResponse({
        response: credential,
        expectedChallenge: entry.challenge,
        expectedOrigin: requestOrigin(req),
        expectedRPID: requestRpId(req),
        requireUserVerification: userVerification() === 'required',
      });
      if (!verification.verified || !verification.registrationInfo) { res.status(400).json({ error: 'Passkey doğrulaması başarısız.' }); return; }
      const info = verification.registrationInfo;
      const db = getMainStore().db;
      if (findPasskeyByCredentialId(info.credential.id)) { res.status(409).json({ error: 'Bu güvenlik anahtarı zaten kayıtlı.' }); return; }
      db.prepare(
        `INSERT INTO passkey_credentials(id,user_id,credential_id,public_key,counter,transports,device_type,backed_up,label,created_at)
         VALUES(?,?,?,?,?,?,?,?,?,?)`
      ).run(
        randomUUID(), user.id, info.credential.id, Buffer.from(info.credential.publicKey).toString('base64'),
        info.credential.counter, JSON.stringify(info.credential.transports || []), info.credentialDeviceType || null,
        info.credentialBackedUp ? 1 : 0, (typeof label === 'string' && label.trim() ? label.trim() : 'Anahtar').slice(0, 60),
        new Date().toISOString()
      );
      res.json({ ok: true, passkeys: publicPasskeyList(user.id) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Kayıt doğrulanamadı.' });
    }
  });

  portalRouter.delete('/passkey/:id', (req, res, next) => { void requirePortalSession(req, res, next); }, (req, res) => {
    const user = portalUserOf(res);
    const db = getMainStore().db;
    const row = db.prepare('SELECT user_id FROM passkey_credentials WHERE id=?').get(String(req.params.id || '')) as { user_id: string } | undefined;
    if (!row || row.user_id !== user.id) { res.status(404).json({ error: 'Passkey bulunamadı.' }); return; }
    db.prepare('DELETE FROM passkey_credentials WHERE id=?').run(String(req.params.id));
    res.json({ ok: true, passkeys: publicPasskeyList(user.id) });
  });
}
