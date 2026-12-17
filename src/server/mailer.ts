/**
 * EXIMERA — SMTP Bildirim Servisi (opsiyonel)
 *
 * SMTP_HOST tanımlıysa aktifleşir; portal bildirimlerinde kritik olaylar
 * firmanın e-postası kayıtlı aktif kullanıcılarına gönderilir.
 * Tüm gönderimler fire-and-forget'tır: SMTP hatası API yanıtını asla etkilemez.
 *
 * Panel env örnekleri:
 *   SMTP_HOST=mail.alanadiniz.com
 *   SMTP_PORT=587            (465 için SMTP_SECURE=true)
 *   SMTP_USER=portal@alanadiniz.com
 *   SMTP_PASS=...
 *   SMTP_FROM="EXIMERA Portal <portal@alanadiniz.com>"   (boşsa SMTP_USER)
 */

import { getMainStore } from './database';

let cached: { transport: import('nodemailer').Transporter; from: string } | null | undefined;

function cfg() {
  return {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE || '').toLowerCase() === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || process.env.SMTP_USER || '',
  };
}

export function smtpStatus() {
  const c = cfg();
  return {
    enabled: !!c.host,
    host: c.host || null,
    port: c.host ? c.port : null,
    from: c.from || null,
  };
}

async function transporter(): Promise<{ transport: import('nodemailer').Transporter; from: string } | null> {
  if (cached !== undefined) return cached;
  const c = cfg();
  if (!c.host) { cached = null; return cached; }
  try {
    // nodemailer ağır import — yalnızca SMTP yapılandırıldığında yüklenir.
    // ESM bağlamında require yok; dynamic import kullanılır.
    const mod = await import('nodemailer');
    const nodemailer = ((mod as unknown as { default?: typeof import('nodemailer') }).default ?? mod) as typeof import('nodemailer');
    cached = {
      transport: nodemailer.createTransport({
        host: c.host,
        port: c.port,
        secure: c.secure,
        auth: c.user ? { user: c.user, pass: c.pass } : undefined,
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 15000,
      }),
      from: c.from || c.user,
    };
  } catch (err) {
    console.error('SMTP transporter başlatılamadı:', err);
    cached = null;
  }
  return cached;
}

/** Bir firmanın e-posta kayıtlı aktif kullanıcılarına bildirim e-postası gönderir. */
// v39 P3.4: bildirim e-postalarını belirli alıcılara gönderir (tercihi açık kullanıcılar).
// sendCompanyMail bu fonksiyonu kullanır — SSOT mailer'da kalır.
export async function sendToEmails(
  recipients: string[],
  subject: string,
  text: string,
): Promise<void> {
  try {
    const t = await transporter();
    if (!t) return;
    const list = [...new Set(recipients.filter(e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)))];
    if (!list.length) return;
    for (const to of list) {
      try {
        await t.transport.sendMail({
          from: t.from,
          to,
          subject: `[EXIMERA Portal] ${subject}`,
          text,
        });
      } catch (err) {
        console.error(`SMTP gönderim hatası (${to}):`, err);
      }
    }
  } catch (err) {
    console.error('SMTP servis hatası:', err);
  }
}

// Firma aktif kullanıcılarının e-postalarına toplu bildirim (tercih filtresiz; filtre notify'da).
export async function sendCompanyMail(
  companyId: string,
  subject: string,
  text: string,
): Promise<void> {
  try {
    const rows = await getMainStore().db.prepare(
      "SELECT email FROM users WHERE company_id=? AND active=1 AND email IS NOT NULL AND email != ''"
    ).all(companyId) as { email: string }[];
    await sendToEmails(rows.map(r => r.email), subject, text);
  } catch (err) {
    console.error('SMTP firma listesi hatası:', err);
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function normalizeEmail(value: unknown): string | null {
  const v = typeof value === 'string' ? value.trim().slice(0, 200) : '';
  if (!v) return null;
  if (!EMAIL_RE.test(v)) throw new Error('Geçerli bir e-posta adresi girin.');
  return v.toLowerCase();
}
