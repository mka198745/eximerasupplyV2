/**
 * EXIMERA — Veritabanı Engine Abstraction
 *
 * SQLite (node:sqlite) veya MySQL (mysql2) arasında env değişkeni ile seçim:
 *   DB_ENGINE=sqlite  → SQLITE_PATH ile SQLite
 *   DB_ENGINE=mysql   → MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD, MYSQL_DATABASE
 *
 * Tüm metotlar sync (SQLite) ve async (MySQL) olarak iki yüzey sunur.
 * SQLiteStore sync, MySQLStore async — consumer'lar await ile çağrır.
 */

import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { randomUUID, randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { DEFAULT_HEADER, DEFAULT_FOOTER, DEFAULT_THEMES, DEFAULT_FORMS, DEFAULT_ANALYTICS } from '../wxm/data/defaultConfig';
import { ALL_SYSTEM_PAGES } from '../wxm/data/allSystemPages';
import { DEFAULT_BLOG_POSTS, DEFAULT_BLOG_CATEGORIES, DEFAULT_BLOG_TAGS } from '../wxm/data/defaultBlog';
import { DEFAULT_ICON_LIBRARY } from '../wxm/data/defaultIconLibrary';

export const PUBLIC_KEYS = new Set(['wxm_header','wxm_footer','wxm_themes','wxm_active_theme_id','wxm_pages','wxm_media','wxm_icon_library','wxm_blog_posts','wxm_blog_categories','wxm_blog_tags','wxm_blog_comments','wxm_blog_enabled']);
export const PREF_KEYS = new Set(['eximera_theme','eximera_lang']);
export const ADMIN_KEYS = new Set([...PUBLIC_KEYS, 'wxm_forms','wxm_submissions','wxm_logs','wxm_analytics','wxm_wp_themes','wxm_wp_theme_files','wxm_wp_plugins','wxm_performance_history_v1']);
export interface StateRow { key: string; value: string; revision: number }
export class ConflictError extends Error {}

/** scrypt ile parola hash — portal kullanıcı oluşturma için ortak yardımcı. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function tokenHash(token: string) { return createHash('sha256').update(token).digest('hex'); }

// ════════════════════════════════════════════════════════════════════
// SQLite Store (sync — node:sqlite)
// ════════════════════════════════════════════════════════════════════

export class SQLiteStore {
  db: DatabaseSync;
  constructor(public filename: string) {
    if (filename !== ':memory:') mkdirSync(path.dirname(filename), { recursive: true });
    this.db = new DatabaseSync(filename);
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000;
      CREATE TABLE IF NOT EXISTS schema_migrations(version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS app_state(scope TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL, PRIMARY KEY(scope,key));
      CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL, created_at TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY, collection TEXT NOT NULL, owner TEXT NOT NULL, payload TEXT NOT NULL, created_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS records_collection ON records(collection,owner,created_at);
      INSERT OR IGNORE INTO schema_migrations VALUES(1,datetime('now'));

      -- FAZ 1: Buyer Portal
      CREATE TABLE IF NOT EXISTS companies(id TEXT PRIMARY KEY, name TEXT NOT NULL, tax_id TEXT, country TEXT, currency TEXT NOT NULL DEFAULT 'USD', created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT);

      -- FAZ 2
      CREATE TABLE IF NOT EXISTS quotation_requests(id TEXT PRIMARY KEY, company_id TEXT NOT NULL REFERENCES companies(id), product_name TEXT NOT NULL, category TEXT, specifications TEXT, quantity REAL NOT NULL, unit TEXT NOT NULL, target_price REAL, origin_preference TEXT, delivery_country TEXT, delivery_point TEXT, incoterms TEXT, delivery_time TEXT, packaging TEXT, quality_requirements TEXT, notes TEXT, status TEXT NOT NULL DEFAULT 'new', created_by TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT);
      CREATE INDEX IF NOT EXISTS req_company ON quotation_requests(company_id,created_at);
      CREATE TABLE IF NOT EXISTS quotations(id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES quotation_requests(id), company_id TEXT NOT NULL REFERENCES companies(id), quote_number TEXT NOT NULL, quote_date TEXT NOT NULL, valid_until TEXT, product_name TEXT NOT NULL, quantity REAL NOT NULL, unit_price REAL NOT NULL, total_price REAL NOT NULL, currency TEXT NOT NULL, incoterms TEXT, payment_terms TEXT, delivery_time TEXT, technical_terms TEXT, notes TEXT, status TEXT NOT NULL DEFAULT 'sent', created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS quot_company ON quotations(company_id,created_at);
      CREATE INDEX IF NOT EXISTS quot_request ON quotations(request_id);
      CREATE TABLE IF NOT EXISTS orders(id TEXT PRIMARY KEY, quotation_id TEXT NOT NULL REFERENCES quotations(id), company_id TEXT NOT NULL REFERENCES companies(id), order_number TEXT NOT NULL UNIQUE, order_date TEXT NOT NULL, product_name TEXT NOT NULL, product_category TEXT, quantity REAL NOT NULL, unit_price REAL NOT NULL, total_price REAL NOT NULL, currency TEXT NOT NULL, incoterms TEXT, delivery_address TEXT, origin_country TEXT, estimated_delivery TEXT, status TEXT NOT NULL DEFAULT 'confirmed', lot_number TEXT, specification TEXT, quality_status TEXT DEFAULT 'pending', quality_note TEXT, transport_mode TEXT, carrier TEXT, forwarder TEXT, container_number TEXT, seal_number TEXT, vessel_name TEXT, booking_number TEXT, bl_number TEXT, loading_country TEXT, destination_country TEXT, loading_port TEXT, destination_port TEXT, etd TEXT, eta TEXT, actual_departure TEXT, actual_arrival TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT);
      CREATE INDEX IF NOT EXISTS ord_company ON orders(company_id,created_at);
      CREATE TABLE IF NOT EXISTS order_status_history(id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), status TEXT NOT NULL, note TEXT, created_by TEXT, created_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS hist_order ON order_status_history(order_id,created_at);
      INSERT OR IGNORE INTO schema_migrations VALUES(2,datetime('now'));

      -- FAZ 3
      CREATE TABLE IF NOT EXISTS order_operations(id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), company_id TEXT NOT NULL REFERENCES companies(id), stage TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', planned_date TEXT, actual_date TEXT, carrier TEXT, tracking_number TEXT, location TEXT, note TEXT, created_by TEXT, updated_by TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS op_order ON order_operations(order_id,created_at);
      CREATE INDEX IF NOT EXISTS op_company ON order_operations(company_id,created_at);
      CREATE TABLE IF NOT EXISTS order_documents(id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), company_id TEXT NOT NULL REFERENCES companies(id), document_type TEXT NOT NULL, title TEXT NOT NULL, content TEXT, file_name TEXT, mime_type TEXT, created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS doc_order ON order_documents(order_id,created_at);
      CREATE INDEX IF NOT EXISTS doc_company ON order_documents(company_id,created_at);
      CREATE TABLE IF NOT EXISTS portal_notifications(id TEXT PRIMARY KEY, company_id TEXT NOT NULL REFERENCES companies(id), order_id TEXT, title TEXT NOT NULL, message TEXT NOT NULL, level TEXT NOT NULL DEFAULT 'info', is_read INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS notif_company ON portal_notifications(company_id,created_at);
      INSERT OR IGNORE INTO schema_migrations VALUES(3,datetime('now'));`);
    this.ensureColumn('users','company_id','company_id TEXT REFERENCES companies(id)');
    this.ensureColumn('users','active','active INTEGER NOT NULL DEFAULT 1');
    this.ensureColumn('users','email','email TEXT');
    // M1: Sevkiyat & sipariş alanları (master prompt 5.3D)
    this.ensureColumn('orders','product_category','product_category TEXT');
    this.ensureColumn('orders','transport_mode','transport_mode TEXT');
    this.ensureColumn('orders','carrier','carrier TEXT');
    this.ensureColumn('orders','forwarder','forwarder TEXT');
    this.ensureColumn('orders','container_number','container_number TEXT');
    this.ensureColumn('orders','seal_number','seal_number TEXT');
    this.ensureColumn('orders','vessel_name','vessel_name TEXT');
    this.ensureColumn('orders','booking_number','booking_number TEXT');
    this.ensureColumn('orders','bl_number','bl_number TEXT');
    this.ensureColumn('orders','loading_country','loading_country TEXT');
    this.ensureColumn('orders','destination_country','destination_country TEXT');
    this.ensureColumn('orders','loading_port','loading_port TEXT');
    this.ensureColumn('orders','destination_port','destination_port TEXT');
    this.ensureColumn('orders','etd','etd TEXT');
    this.ensureColumn('orders','eta','eta TEXT');
    this.ensureColumn('orders','actual_departure','actual_departure TEXT');
    this.ensureColumn('orders','actual_arrival','actual_arrival TEXT');
    this.db.prepare('INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(4,datetime(\'now\'))').run();
    // M2: Belge Merkezi v2 — documents + document_versions (master prompt 5.3E)
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS documents(id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), company_id TEXT NOT NULL REFERENCES companies(id), category TEXT NOT NULL, title TEXT NOT NULL, is_draft INTEGER NOT NULL DEFAULT 0, validity_date TEXT, current_version INTEGER NOT NULL DEFAULT 1, deleted_at TEXT, created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS docs_order ON documents(order_id,created_at);
      CREATE TABLE IF NOT EXISTS document_versions(id TEXT PRIMARY KEY, document_id TEXT NOT NULL REFERENCES documents(id), version_no INTEGER NOT NULL, file_path TEXT, file_name TEXT, mime_type TEXT, size_bytes INTEGER, content TEXT, note TEXT, created_by TEXT, created_at TEXT NOT NULL, UNIQUE(document_id,version_no));
      -- Eski order_documents kayıtlarını taşı (canlı veri: metin tabanlı belgeler)
      INSERT OR IGNORE INTO documents(id,order_id,company_id,category,title,is_draft,current_version,created_by,created_at,updated_at) SELECT id,order_id,company_id,document_type,title,0,1,created_by,created_at,updated_at FROM order_documents;
      INSERT OR IGNORE INTO document_versions(id,document_id,version_no,file_name,mime_type,content,created_by,created_at) SELECT lower(hex(randomblob(16))),id,1,file_name,mime_type,content,created_by,created_at FROM order_documents;
      INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(5,datetime('now'));
    `);
    // M3: Ödemeler & Finans — invoices + payments (master prompt 5.3F)
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS invoices(id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), company_id TEXT NOT NULL REFERENCES companies(id), invoice_number TEXT NOT NULL, amount REAL NOT NULL, currency TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'final', due_date TEXT, status TEXT NOT NULL DEFAULT 'issued', note TEXT, created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS inv_order ON invoices(order_id,created_at);
      CREATE TABLE IF NOT EXISTS payments(id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), company_id TEXT NOT NULL REFERENCES companies(id), invoice_id TEXT, installment_no INTEGER, amount REAL NOT NULL, currency TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'advance', due_date TEXT, status TEXT NOT NULL DEFAULT 'planned', declared_by TEXT, declared_at TEXT, declared_reference TEXT, declared_amount REAL, verified_by TEXT, verified_at TEXT, reject_reason TEXT, paid_at TEXT, note TEXT, created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS pay_order ON payments(order_id,created_at);
      INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(6,datetime('now'));
    `);
    // M4: Ticket sistemi — support_tickets + ticket_messages
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS support_tickets(id TEXT PRIMARY KEY, company_id TEXT NOT NULL REFERENCES companies(id), order_id TEXT, ticket_number TEXT NOT NULL, subject TEXT NOT NULL, category TEXT NOT NULL DEFAULT 'other', priority TEXT NOT NULL DEFAULT 'normal', status TEXT NOT NULL DEFAULT 'open', created_by TEXT, closed_at TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS tickets_company ON support_tickets(company_id,created_at);
      CREATE TABLE IF NOT EXISTS ticket_messages(id TEXT PRIMARY KEY, ticket_id TEXT NOT NULL REFERENCES support_tickets(id), author TEXT, author_role TEXT NOT NULL, message TEXT NOT NULL, created_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS tmsg_ticket ON ticket_messages(ticket_id,created_at);
      INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(7,datetime('now'));
    `);
    // M5: Ürün/lot/kalite alanları (master prompt 5.3C)
    this.ensureColumn('orders','lot_number','lot_number TEXT');
    this.ensureColumn('orders','specification','specification TEXT');
    this.ensureColumn('orders','quality_status',"quality_status TEXT DEFAULT 'pending'");
    this.ensureColumn('orders','quality_note','quality_note TEXT');
    this.db.prepare('INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(8,datetime(\'now\'))').run();
    // M6: Portal AI Asistanları — konuşma kayıtları + geri bildirim (master prompt 8-9)
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS ai_conversation_sessions(id TEXT PRIMARY KEY, company_id TEXT, assistant TEXT NOT NULL, title TEXT NOT NULL, created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS aisess_company ON ai_conversation_sessions(company_id,updated_at);
      CREATE TABLE IF NOT EXISTS ai_conversation_messages(id TEXT PRIMARY KEY, session_id TEXT NOT NULL REFERENCES ai_conversation_sessions(id), role TEXT NOT NULL, content TEXT NOT NULL, intent TEXT, created_at TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS aimsg_session ON ai_conversation_messages(session_id,created_at);
      CREATE TABLE IF NOT EXISTS ai_feedback(id TEXT PRIMARY KEY, message_id TEXT NOT NULL, session_id TEXT, helpful INTEGER NOT NULL, comment TEXT, created_by TEXT, created_at TEXT NOT NULL);
      INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(9,datetime('now'));
    `);
  }
  private ensureColumn(table: string, column: string, ddl: string) {
    const cols = this.db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (!cols.some(c => c.name === column)) this.db.exec(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
  }
  transaction<T>(fn: () => T | Promise<T>): T | Promise<T> {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      if (result instanceof Promise) {
        return result.then((r: T) => { this.db.exec('COMMIT'); return r; })
          .catch((error: any) => { this.db.exec('ROLLBACK'); throw error; });
      }
      this.db.exec('COMMIT');
      return result;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
  get(key: string, scope = 'global'): StateRow | undefined {
    return this.db.prepare('SELECT key,value,revision FROM app_state WHERE scope=? AND key=?').get(scope,key) as StateRow | undefined;
  }
  json<T>(key: string, fallback: T, scope = 'global'): T { const row = this.get(key,scope); return row ? JSON.parse(row.value) : fallback; }
  rows(scope = 'global'): StateRow[] { return this.db.prepare('SELECT key,value,revision FROM app_state WHERE scope=?').all(scope) as unknown as StateRow[]; }
  put(key: string, value: string, scope = 'global') {
    this.db.prepare(`INSERT INTO app_state(scope,key,value,revision,updated_at) VALUES(?,?,?,1,?) ON CONFLICT(scope,key) DO UPDATE SET value=excluded.value,revision=app_state.revision+1,updated_at=excluded.updated_at`).run(scope,key,value,new Date().toISOString());
    return this.get(key,scope)!;
  }
  batch(changes: { key: string; value: string | null; revision: number; scope: string }[]) {
    return this.transaction(() => changes.map(c => {
      const previous = this.get(c.key,c.scope);
      if ((previous?.revision ?? 0) !== c.revision) throw new ConflictError(`Başka bir oturum bu veriyi değiştirdi: ${c.key}`);
      return this.put(c.key, c.value ?? 'null', c.scope);
    }));
  }
  seed() {
    const defaults: Record<string, unknown> = {
      wxm_header: DEFAULT_HEADER, wxm_footer: DEFAULT_FOOTER, wxm_themes: DEFAULT_THEMES,
      wxm_active_theme_id: 'eximera-corporate', wxm_pages: ALL_SYSTEM_PAGES,
      wxm_forms: [...DEFAULT_FORMS.map(f => ({...f, submissionsCount: 0})),{id:'form-partner',name:'Sales partner application',type:'lead',fields:[],submissionsCount:0}], wxm_submissions: [], wxm_logs: [],
      wxm_analytics: DEFAULT_ANALYTICS, wxm_media: [], wxm_icon_library: DEFAULT_ICON_LIBRARY,
      wxm_blog_posts: DEFAULT_BLOG_POSTS, wxm_blog_categories: DEFAULT_BLOG_CATEGORIES,
      wxm_blog_tags: DEFAULT_BLOG_TAGS, wxm_blog_comments: [], wxm_blog_enabled: true, wxm_performance_history_v1: []
    };
    const legacyPath = path.join(process.cwd(),'data/blog_store.json');
    if (!this.get('wxm_blog_posts') && existsSync(legacyPath)) {
      const legacy = JSON.parse(readFileSync(legacyPath,'utf8'));
      for (const key of ['posts','categories','tags','comments']) if (Array.isArray(legacy[key])) defaults[`wxm_blog_${key}`] = legacy[key];
    }
    this.transaction(() => {
      for (const [key,value] of Object.entries(defaults)) if (!this.get(key)) this.put(key,key==='wxm_active_theme_id'?String(value):JSON.stringify(value));
      const coffeePath = path.join(process.cwd(),'data/coffee_store.json');
      if (!this.get('coffee_imported') && existsSync(coffeePath)) {
        const coffee = JSON.parse(readFileSync(coffeePath,'utf8'));
        for (const [collection, rows] of Object.entries(coffee)) if (Array.isArray(rows)) for (const row of rows) this.addRecord(`coffee:${collection}`,row);
        this.put('coffee_imported','true');
      }
      // Demo alıcı hesabı — giriş ekranındaki "Demo Alıcı Hesabıyla Giriş" butonu için.
      // Şifresiz giriş: parola gönderilmeyen /login yolunda yalnız aktif + şirkete bağlı kullanıcı aranır.
      const demoExists = this.db.prepare("SELECT id FROM users WHERE username='demo'").get();
      if (!demoExists) {
        const now = new Date().toISOString();
        let demoCompany = this.db.prepare("SELECT id FROM companies WHERE name='Demo Alıcı Firma'").get() as { id: string } | undefined;
        if (!demoCompany) {
          demoCompany = { id: randomUUID() };
          this.db.prepare('INSERT INTO companies(id,name,tax_id,country,currency,created_at,updated_at,deleted_at) VALUES(?,?,?,?,?,?,?,NULL)').run(demoCompany.id, 'Demo Alıcı Firma', null, 'Almanya', 'USD', now, now);
        }
        this.db.prepare('INSERT INTO users(id,username,password_hash,role,email,created_at,company_id,active) VALUES(?,?,?,?,?,?,?,1)').run(randomUUID(), 'demo', 'demo-passwordless:not-used', 'company_owner', 'demo@eximera.local', now, demoCompany.id);
      }
    });
  }
  addRecord(collection: string, payload: unknown, owner = 'global') {
    const id = randomUUID();
    const value=payload && typeof payload==='object' && !Array.isArray(payload) ? {id,...payload} : payload;
    this.db.prepare('INSERT INTO records VALUES(?,?,?,?,?)').run(id,collection,owner,JSON.stringify(value),new Date().toISOString());
    return id;
  }
  records<T = any>(collection: string, owner?: string): T[] {
    const rows = owner === undefined ? this.db.prepare('SELECT payload FROM records WHERE collection=? ORDER BY created_at DESC').all(collection) : this.db.prepare('SELECT payload FROM records WHERE collection=? AND owner=? ORDER BY created_at DESC').all(collection,owner);
    return rows.map(r => JSON.parse(r.payload as string));
  }
  createAdmin(username: string, password: string) {
    if (!/^[a-zA-Z0-9_@.\\-]{3,100}$/.test(username) || password.length < 12) throw new Error('Kullanıcı adı en az 3, parola en az 12 karakter olmalı.');
    const salt = randomBytes(16).toString('hex');
    const hash = scryptSync(password,salt,64).toString('hex');
    this.db.prepare('INSERT INTO users(id,username,password_hash,role,created_at,company_id,active) VALUES(?,?,?,?,?,NULL,1)').run(randomUUID(),username,`${salt}:${hash}`,'admin',new Date().toISOString());
  }
  getProfile(id: string) {
    const user=this.db.prepare('SELECT id,username,role,created_at FROM users WHERE id=?').get(id) as {id:string;username:string;role:string;created_at:string} | undefined;
    if(!user) return null;
    const expiry=this.accountExpiry(user.username);
    return {id:user.id,username:user.username,role:user.role,createdAt:user.created_at,temporaryUntil:Number.isFinite(expiry)?expiry:null};
  }
  changePassword(id: string, currentPassword: string, newPassword: string, keepTokenHash?: string) {
    if(currentPassword.length<8 || currentPassword.length>1024 || newPassword.length<12 || newPassword.length>1024) throw new Error('Geçersiz parola uzunluğu.');
    const user=this.db.prepare('SELECT * FROM users WHERE id=?').get(id) as {id:string;username:string;password_hash:string} | undefined;
    if(!user) throw new Error('Hesap bulunamadı.');
    const [salt,hash]=user.password_hash.split(':');
    const derived=scryptSync(currentPassword,salt,64);
    if(!timingSafeEqual(derived,Buffer.from(hash,'hex'))) throw new Error('Mevcut parola hatalı.');
    const newSalt=randomBytes(16).toString('hex');
    const newHash=scryptSync(newPassword,newSalt,64).toString('hex');
    return this.transaction(() => {
      this.db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(`${newSalt}:${newHash}`,id);
      this.db.prepare('DELETE FROM sessions WHERE user_id=? AND token_hash!=?').run(id,keepTokenHash || '');
      this.addRecord('audit',{action:'password.changed',userId:id,username:user.username});
    });
  }
  accountExpiry(username: string): number {
    const record = this.db.prepare("SELECT payload FROM records WHERE collection='auth:temporary' AND json_extract(payload,'$.username')=? ORDER BY created_at DESC LIMIT 1").get(username);
    return record ? Number(JSON.parse(record.payload as string).expiresAt) : Infinity;
  }
  login(username: string, password: string) {
    const user = this.db.prepare('SELECT * FROM users WHERE username=?').get(username);
    const [salt, hash] = String(user?.password_hash ?? '00000000000000000000000000000000:' + '0'.repeat(128)).split(':');
    const derived = scryptSync(password,salt,64);
    if (!user || !timingSafeEqual(derived,Buffer.from(hash,'hex')) || !(this.accountExpiry(username)>Date.now())) return null;
    const token = randomBytes(32).toString('hex');
    this.db.prepare('DELETE FROM sessions WHERE expires_at<?').run(Date.now());
    this.db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(tokenHash(token),user.id as string,Math.min(Date.now()+86400000,this.accountExpiry(username)));
    return token;
  }
  session(token: string) {
    const user = this.db.prepare('SELECT u.id,u.username,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?').get(tokenHash(token),Date.now()) as { id: string; username: string; role: string } | undefined;
    return user && this.accountExpiry(user.username)>Date.now() ? user : undefined;
  }
  createSession(userId: string, ttlMs: number) {
    const token = randomBytes(32).toString('hex');
    this.db.prepare('DELETE FROM sessions WHERE expires_at<?').run(Date.now());
    this.db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(tokenHash(token),userId,Date.now()+ttlMs);
    return token;
  }
  logout(token: string) { this.db.prepare('DELETE FROM sessions WHERE token_hash=?').run(tokenHash(token)); }
  health() {
    return { engine:'SQLite', version: this.db.prepare('SELECT sqlite_version() version').get()!.version, journalMode: this.db.prepare('PRAGMA journal_mode').get()!.journal_mode,
      tables: this.db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all(),
      stateEntries: this.db.prepare('SELECT COUNT(*) count FROM app_state').get()!.count,
      records: this.db.prepare('SELECT collection,COUNT(*) count FROM records GROUP BY collection').all() };
  }
}

// ════════════════════════════════════════════════════════════════════
// Engine Factory
// ════════════════════════════════════════════════════════════════════

export type DBStore = SQLiteStore | import('./mysqlStore').MySQLStore;

let instance: DBStore | undefined;
let instanceReady: Promise<void> | undefined;

function isMySQL(): boolean {
  return process.env.DB_ENGINE === 'mysql' || process.env.MYSQL_HOST !== undefined;
}

export function getStore(): DBStore {
  if (!instance) {
    if (isMySQL()) {
      throw new Error('MySQL store async init gerektirir. Önce await initStore() çağrın.');
    }
    instance = new SQLiteStore(process.env.SQLITE_PATH || path.join(process.cwd(),'data/eximera.sqlite'));
    instance.seed();
    if (process.env.WXM_ADMIN_USERNAME && process.env.WXM_ADMIN_PASSWORD && !instance.db.prepare('SELECT id FROM users LIMIT 1').get()) instance.createAdmin(process.env.WXM_ADMIN_USERNAME, process.env.WXM_ADMIN_PASSWORD);
  }
  return instance;
}

/** MySQL için async initialization — server.ts boot aşamasında çağrılır. */
export async function initStore(): Promise<DBStore> {
  if (instanceReady) return instance!;
  if (!instance) {
    if (isMySQL()) {
      const { MySQLStore } = await import('./mysqlStore');
      const store = new MySQLStore({
        host: process.env.MYSQL_HOST || 'localhost',
        port: parseInt(process.env.MYSQL_PORT || '3306', 10),
        user: process.env.MYSQL_USER || 'root',
        password: process.env.MYSQL_PASSWORD || '',
        database: process.env.MYSQL_DATABASE || 'eximera',
      });
      await store.init();
      await store.seed();
      if (process.env.WXM_ADMIN_USERNAME && process.env.WXM_ADMIN_PASSWORD) {
        const [rows] = await store.query('SELECT id FROM users LIMIT 1');
        if (!rows || rows.length === 0) await store.createAdmin(process.env.WXM_ADMIN_USERNAME, process.env.WXM_ADMIN_PASSWORD);
      }
      instance = store;
    } else {
      instance = new SQLiteStore(process.env.SQLITE_PATH || path.join(process.cwd(),'data/eximera.sqlite'));
      instance.seed();
      if (process.env.WXM_ADMIN_USERNAME && process.env.WXM_ADMIN_PASSWORD && !instance.db.prepare('SELECT id FROM users LIMIT 1').get()) instance.createAdmin(process.env.WXM_ADMIN_USERNAME, process.env.WXM_ADMIN_PASSWORD);
    }
  }
  instanceReady = Promise.resolve();
  return instance;
}

/** MySQL async'te — consumer'lar bu seçeneği kullanır. */
export async function getStoreAsync(): Promise<DBStore> {
  if (instance) return instance;
  return initStore();
}
