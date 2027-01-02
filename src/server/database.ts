import { migrateProductMenu } from './productMenuMigration';
/**
 * EXIMERA — Modüler Veritabanı Engine Abstraction
 *
 * Üç mantıksal modül, üç ayrı veri kaynağı — ana veritabanına bağlı:
 *   main   → Sistemin çekirdeği: users, sessions, records (audit, auth:temporary,
 *            coffee:* Ürünler alanı)
 *   wxm    → Kurumsal web vitrini + WXM admin paneli içerikleri: app_state
 *            (wxm_* anahtarları, sayfalar, blog, formlar, medya, ziyaretçi tercihleri)
 *   portal → Alıcı Portalı: companies, quotation_requests, quotations, orders,
 *            documents, invoices, payments, support_tickets, ai_* + records
 *            (portal_audit, ai:knowledge)
 *
 * SQLite (node:sqlite):
 *   DB_ENGINE=sqlite
 *   SQLITE_MAIN_PATH   (varsayılan SQLITE_PATH, o da yoksa data/eximera.sqlite)
 *   SQLITE_WXM_PATH    (varsayılan: ana DB'nin klasöründe wxm.sqlite)
 *   SQLITE_PORTAL_PATH (varsayılan: ana DB'nin klasöründe portal.sqlite)
 *
 * MySQL (mysql2): MYSQL_DATABASE (+ varsayılan türetmeler: <db>_wxm, <db>_portal)
 *
 * Eski TEK-dosya kurulumdan otomatik göç: main DB'de app_state / portal tabloları
 * varsa ilk açılışta wxm/portal dosyalarına kopyalanır, sayım doğrulanır ve
 * main'den düşürülür (bkz. migrateFromLegacySingleFile).
 */

import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { randomUUID, randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { DEFAULT_HEADER, DEFAULT_FOOTER, DEFAULT_THEMES, DEFAULT_FORMS, DEFAULT_ANALYTICS } from '../wxm/data/defaultConfig';
import { ALL_SYSTEM_PAGES } from '../wxm/data/allSystemPages';
import { DEFAULT_BLOG_POSTS, DEFAULT_BLOG_CATEGORIES, DEFAULT_BLOG_TAGS } from '../wxm/data/defaultBlog';
import { DEFAULT_ICON_LIBRARY } from '../wxm/data/defaultIconLibrary';

export type StoreRole = 'main' | 'wxm' | 'portal' | 'uretici' | 'hizmet' | 'ship' | 'insurance' | 'inspection';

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

// ── Modül dosya/şema yolları ────────────────────────────────────────────────

export function sqlitePathFor(role: StoreRole): string {
  const mainPath = process.env.SQLITE_MAIN_PATH || process.env.SQLITE_PATH || path.join(process.cwd(), 'data/eximera.sqlite');
  if (role === 'main') return mainPath;
  const dir = path.dirname(mainPath);
  if (role === 'wxm') return process.env.SQLITE_WXM_PATH || path.join(dir, 'wxm.sqlite');
  if (role === 'uretici') return process.env.SQLITE_URETICI_PATH || path.join(dir, 'uretici.sqlite');
  if (role === 'hizmet') return process.env.SQLITE_HIZMET_PATH || path.join(dir, 'hizmet.sqlite');
  if (role === 'ship') return process.env.SQLITE_SHIP_PATH || path.join(dir, 'ship.sqlite');
  if (role === 'insurance') return process.env.SQLITE_INSURANCE_PATH || path.join(dir, 'eximera-insurance.db');
  if (role === 'inspection') return process.env.SQLITE_INSPECTION_PATH || path.join(dir, 'eximera-inspection.db');
  return process.env.SQLITE_PORTAL_PATH || path.join(dir, 'portal.sqlite');
}

export function mysqlDatabaseFor(role: StoreRole): string {
  const base = process.env.MYSQL_DATABASE || 'eximera';
  if (role === 'main') return base;
  if (role === 'wxm') return process.env.MYSQL_DATABASE_WXM || `${base}_wxm`;
  if (role === 'uretici') return process.env.MYSQL_DATABASE_URETICI || `${base}_uretici`;
  if (role === 'hizmet') return process.env.MYSQL_DATABASE_HIZMET || `${base}_hizmet`;
  if (role === 'ship') return process.env.MYSQL_DATABASE_SHIP || `${base}_ship`;
  if (role === 'insurance') return process.env.MYSQL_DATABASE_INSURANCE || `${base}_insurance`;
  if (role === 'inspection') return process.env.MYSQL_DATABASE_INSPECTION || `${base}_inspection`;
  return process.env.MYSQL_DATABASE_PORTAL || `${base}_portal`;
}

// ════════════════════════════════════════════════════════════════════════════
// SQLite Store (sync — node:sqlite) — rol bazlı şema
// ════════════════════════════════════════════════════════════════════════════

export class SQLiteStore {
  db: DatabaseSync;
  constructor(public filename: string, public role: StoreRole = 'main') {
    if (filename !== ':memory:') mkdirSync(path.dirname(filename), { recursive: true });
    this.db = new DatabaseSync(filename);
    // main: users.company_id portal DB'deki companies'e işaret eder (çapraz-DB FK uygulanamaz)
    // → ana DB'de FK zorlaması kapalı; portal DB kendi iç FK'larını uygular.
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=${['portal', 'uretici', 'hizmet', 'ship', 'insurance', 'inspection'].includes(this.role) ? 'ON' : 'OFF'};`);
    this.db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations(version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);`);
    if (this.role === 'main') {
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, username TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
        CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY, collection TEXT NOT NULL, owner TEXT NOT NULL, payload TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS records_collection ON records(collection,owner,created_at);
        INSERT OR IGNORE INTO schema_migrations VALUES(1,datetime('now'));
      `);
      this.ensureColumn('users','company_id','company_id TEXT');
      this.ensureColumn('users','active','active INTEGER NOT NULL DEFAULT 1');
      this.ensureColumn('users','email','email TEXT');
      this.migrateFromLegacySingleFile();
      // v10 — Admin portal (ADMIN_MODE) ayrı oturum tablosu + WebAuthn passkey kayıtları.
      // admin_sessions, sessions'tan BİLEŞİKTİR: ana app'in oturumları admin app'inde,
      // admin app'in oturumları ana app'te geçersizdir (origen-bağımlı oturum ayrımı).
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS admin_sessions(token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL, created_at TEXT NOT NULL, ip TEXT, user_agent TEXT);
        CREATE INDEX IF NOT EXISTS admin_sessions_user ON admin_sessions(user_id);
        CREATE TABLE IF NOT EXISTS passkey_credentials(id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, credential_id TEXT UNIQUE NOT NULL, public_key TEXT NOT NULL, counter INTEGER NOT NULL DEFAULT 0, transports TEXT, device_type TEXT, backed_up INTEGER NOT NULL DEFAULT 0, label TEXT, created_at TEXT NOT NULL, last_used_at TEXT);
        CREATE INDEX IF NOT EXISTS passkey_user ON passkey_credentials(user_id);
        CREATE TABLE IF NOT EXISTS passkey_challenges(id TEXT PRIMARY KEY, kind TEXT NOT NULL, challenge TEXT NOT NULL, user_id TEXT, username TEXT, expires_at INTEGER NOT NULL);
        INSERT OR IGNORE INTO schema_migrations VALUES(10,datetime('now'));
      `);
    }
    if (this.role === 'wxm') {
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS app_state(scope TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL, PRIMARY KEY(scope,key));
        INSERT OR IGNORE INTO schema_migrations VALUES(1,datetime('now'));
      `);
    }
    if (this.role === 'ship') {
      // Ship Agency Portal — S1 Paket 1 (v43): çekirdek zincir RFQ → Teklif → Karşılaştırma
      // → Award → Operasyon + acente kayıtları + audit. Para alanları 2 ondalığa yuvarlanır
      // (MySQL göçünde DECIMAL(18,2)); tarihler UTC ISO saklanır. Soft delete: deleted_at.
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS ship_agencies(
          id TEXT PRIMARY KEY, name TEXT NOT NULL, legal_name TEXT, country TEXT, city TEXT, address TEXT,
          website TEXT, email TEXT, phone TEXT, contact_person TEXT, tax_id TEXT, company_reg_no TEXT,
          bank_info TEXT, swift TEXT, currency TEXT NOT NULL DEFAULT 'USD', ports TEXT, service_regions TEXT,
          operation_types TEXT, certificates TEXT, notes TEXT, active INTEGER NOT NULL DEFAULT 1,
          created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT);
        CREATE TABLE IF NOT EXISTS ship_rfqs(
          id TEXT PRIMARY KEY, rfq_no TEXT UNIQUE NOT NULL, title TEXT, priority TEXT NOT NULL DEFAULT 'normal',
          op_type TEXT, direction TEXT NOT NULL DEFAULT 'export', currency TEXT NOT NULL DEFAULT 'USD',
          request_date TEXT, container_type TEXT, container_count INTEGER, container_features TEXT, deadline TEXT, description TEXT, status TEXT NOT NULL DEFAULT 'draft',
          vessel_name TEXT, imo TEXT, mmsi TEXT, vessel_type TEXT, flag TEXT,
          loa REAL, beam REAL, draft REAL, gt REAL, dwt REAL, call_sign TEXT,
          port_country TEXT, port_name TEXT, terminal TEXT, berth TEXT, eta TEXT, etd TEXT, prev_port TEXT, next_port TEXT,
          loading_country TEXT, incoterm TEXT, loading_address TEXT, delivery_address TEXT, loading_port TEXT, transshipment_port TEXT, delivery_country TEXT, discharge_port TEXT, vessel_voyage TEXT, free_storage_entry TEXT, instructions_cut_off TEXT, customs_cut_off TEXT,
          cargo_desc TEXT, commodity TEXT, hs_code TEXT, quantity REAL, unit TEXT, weight REAL, volume REAL,
          package_type TEXT, dangerous_goods TEXT NOT NULL DEFAULT '', imo_class TEXT, special_handling TEXT,
          attachments_note TEXT, customer TEXT, created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_rfqs_status ON ship_rfqs(status, created_at);
        CREATE TABLE IF NOT EXISTS ship_rfq_agencies(
          id TEXT PRIMARY KEY, rfq_id TEXT NOT NULL REFERENCES ship_rfqs(id) ON DELETE CASCADE,
          agency_id TEXT NOT NULL REFERENCES ship_agencies(id) ON DELETE CASCADE,
          status TEXT NOT NULL DEFAULT 'sent', viewed_at TEXT, quoted_at TEXT,
          created_at TEXT NOT NULL, UNIQUE(rfq_id, agency_id));
        CREATE INDEX IF NOT EXISTS idx_rfq_agencies_agency ON ship_rfq_agencies(agency_id, status);
        CREATE TABLE IF NOT EXISTS ship_rfq_services(
          id TEXT PRIMARY KEY, rfq_id TEXT NOT NULL REFERENCES ship_rfqs(id) ON DELETE CASCADE,
          service_key TEXT NOT NULL, description TEXT, quantity REAL, unit TEXT, required INTEGER NOT NULL DEFAULT 1);
        CREATE INDEX IF NOT EXISTS idx_rfq_services_rfq ON ship_rfq_services(rfq_id);
        CREATE TABLE IF NOT EXISTS ship_quotations(
          id TEXT PRIMARY KEY, rfq_id TEXT NOT NULL REFERENCES ship_rfqs(id) ON DELETE CASCADE,
          agency_id TEXT NOT NULL REFERENCES ship_agencies(id) ON DELETE CASCADE,
          quote_no TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1,
          status TEXT NOT NULL DEFAULT 'draft', currency TEXT NOT NULL DEFAULT 'USD',
          subtotal REAL NOT NULL DEFAULT 0, tax_amount REAL NOT NULL DEFAULT 0, extra_amount REAL NOT NULL DEFAULT 0, total REAL NOT NULL DEFAULT 0,
          validity TEXT, payment_terms TEXT, included_services TEXT, excluded_services TEXT, notes TEXT,
          created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_quotes_rfq ON ship_quotations(rfq_id, agency_id, revision);
        CREATE TABLE IF NOT EXISTS ship_quotation_items(
          id TEXT PRIMARY KEY, quotation_id TEXT NOT NULL REFERENCES ship_quotations(id) ON DELETE CASCADE,
          service_key TEXT, description TEXT NOT NULL, quantity REAL NOT NULL DEFAULT 1, unit TEXT,
          unit_price REAL NOT NULL DEFAULT 0, line_total REAL NOT NULL DEFAULT 0);
        CREATE INDEX IF NOT EXISTS idx_quote_items ON ship_quotation_items(quotation_id);
        CREATE TABLE IF NOT EXISTS ship_operations(
          id TEXT PRIMARY KEY, op_no TEXT UNIQUE NOT NULL, rfq_id TEXT, quotation_id TEXT,
          agency_id TEXT NOT NULL REFERENCES ship_agencies(id),
          status TEXT NOT NULL DEFAULT 'created', op_type TEXT, direction TEXT,
          vessel_name TEXT, imo TEXT, port_name TEXT, port_country TEXT, terminal TEXT, berth TEXT,
          cargo_desc TEXT, quantity REAL, unit TEXT,
          eta TEXT, etb TEXT, etd TEXT, ata TEXT, atb TEXT, atd TEXT,
          responsible_officer TEXT, internal_notes TEXT, agency_notes TEXT,
          awarded_total REAL, awarded_currency TEXT, customer TEXT,
          created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_ops_agency ON ship_operations(agency_id, status);
        CREATE TABLE IF NOT EXISTS ship_operation_events(
          id TEXT PRIMARY KEY, operation_id TEXT NOT NULL REFERENCES ship_operations(id) ON DELETE CASCADE,
          event TEXT NOT NULL, note TEXT, actor TEXT, actor_role TEXT, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_op_events ON ship_operation_events(operation_id, created_at);
        CREATE TABLE IF NOT EXISTS ship_audit(
          id TEXT PRIMARY KEY, action TEXT NOT NULL, agency_id TEXT, agency_name TEXT,
          actor TEXT, payload TEXT NOT NULL DEFAULT '{}', created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_ship_audit ON ship_audit(created_at);
        -- S2 (v44): Port Call + görev takibi
        CREATE TABLE IF NOT EXISTS ship_port_calls(
          id TEXT PRIMARY KEY, port_call_no TEXT UNIQUE NOT NULL,
          operation_id TEXT NOT NULL REFERENCES ship_operations(id) ON DELETE CASCADE,
          agency_id TEXT NOT NULL REFERENCES ship_agencies(id),
          pilot_station TEXT, prev_port TEXT, next_port TEXT, cargo_op_type TEXT,
          ata TEXT, atb TEXT, atd TEXT,
          created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_port_calls_op ON ship_port_calls(operation_id);
        CREATE TABLE IF NOT EXISTS ship_port_call_events(
          id TEXT PRIMARY KEY, port_call_id TEXT NOT NULL REFERENCES ship_port_calls(id) ON DELETE CASCADE,
          event TEXT NOT NULL, event_at TEXT NOT NULL, source TEXT, note TEXT,
          actor TEXT, actor_role TEXT, created_at TEXT NOT NULL,
          UNIQUE(port_call_id, event));
        CREATE INDEX IF NOT EXISTS idx_pc_events_call ON ship_port_call_events(port_call_id, event_at);
        CREATE TABLE IF NOT EXISTS ship_operation_tasks(
          id TEXT PRIMARY KEY, operation_id TEXT NOT NULL REFERENCES ship_operations(id) ON DELETE CASCADE,
          title TEXT NOT NULL, assigned_role TEXT NOT NULL DEFAULT 'agency',
          due_date TEXT, status TEXT NOT NULL DEFAULT 'open', done_at TEXT, done_by TEXT,
          created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_op_tasks ON ship_operation_tasks(operation_id, status);
        -- S3 (v45): Doküman yönetimi — 15 kategori, versiyon/onay, indirme logu, gereksinim listesi
        CREATE TABLE IF NOT EXISTS ship_documents(
          id TEXT PRIMARY KEY, doc_no TEXT UNIQUE NOT NULL,
          category TEXT NOT NULL, title TEXT NOT NULL,
          scope TEXT NOT NULL DEFAULT 'agency',
          rfq_id TEXT REFERENCES ship_rfqs(id) ON DELETE CASCADE,
          operation_id TEXT REFERENCES ship_operations(id) ON DELETE CASCADE,
          agency_id TEXT, owner_side TEXT NOT NULL DEFAULT 'agency',
          version_no INTEGER NOT NULL DEFAULT 1,
          file_path TEXT NOT NULL, file_name TEXT, mime_type TEXT, file_size INTEGER, sha256 TEXT,
          status TEXT NOT NULL DEFAULT 'uploaded', reviewed_by TEXT, reviewed_at TEXT, review_note TEXT,
          valid_until TEXT, description TEXT,
          uploaded_by TEXT, created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_ship_docs_scope ON ship_documents(scope, rfq_id, operation_id, agency_id);
        CREATE INDEX IF NOT EXISTS idx_ship_docs_status ON ship_documents(status, created_at);
        CREATE TABLE IF NOT EXISTS ship_document_versions(
          id TEXT PRIMARY KEY, document_id TEXT NOT NULL REFERENCES ship_documents(id) ON DELETE CASCADE,
          version_no INTEGER NOT NULL, file_path TEXT, file_name TEXT, mime_type TEXT, file_size INTEGER,
          sha256 TEXT, note TEXT, uploaded_by TEXT, created_at TEXT NOT NULL,
          UNIQUE(document_id, version_no));
        CREATE TABLE IF NOT EXISTS ship_document_downloads(
          id TEXT PRIMARY KEY, document_id TEXT NOT NULL REFERENCES ship_documents(id) ON DELETE CASCADE,
          viewer TEXT, viewer_role TEXT, viewer_side TEXT NOT NULL,
          ip TEXT, user_agent TEXT, created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS ship_document_requirements(
          id TEXT PRIMARY KEY, operation_id TEXT NOT NULL REFERENCES ship_operations(id) ON DELETE CASCADE,
          category TEXT NOT NULL, note TEXT, created_by TEXT, created_at TEXT NOT NULL,
          UNIQUE(operation_id, category));
        -- S4 (v46): PDA/FDA + Finans + Kur kütüphanesi
        CREATE TABLE IF NOT EXISTS ship_pdas(
          id TEXT PRIMARY KEY, pda_no TEXT UNIQUE NOT NULL,
          operation_id TEXT NOT NULL REFERENCES ship_operations(id) ON DELETE CASCADE,
          agency_id TEXT NOT NULL,
          currency TEXT NOT NULL DEFAULT 'USD',
          revision_no INTEGER NOT NULL DEFAULT 1,
          subtotal REAL NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'draft',
          notes TEXT, review_note TEXT,
          missing_rate INTEGER NOT NULL DEFAULT 0, mixed_currency INTEGER NOT NULL DEFAULT 0,
          submitted_by TEXT, submitted_at TEXT, reviewed_by TEXT, reviewed_at TEXT,
          created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_ship_pdas_op ON ship_pdas(operation_id, agency_id, status);
        CREATE TABLE IF NOT EXISTS ship_pda_items(
          id TEXT PRIMARY KEY, pda_id TEXT NOT NULL REFERENCES ship_pdas(id) ON DELETE CASCADE,
          category TEXT NOT NULL, description TEXT, quantity REAL NOT NULL DEFAULT 1,
          currency TEXT NOT NULL DEFAULT 'USD', unit_price REAL NOT NULL DEFAULT 0,
          amount REAL NOT NULL DEFAULT 0, notes TEXT, sort INTEGER NOT NULL DEFAULT 0);
        CREATE INDEX IF NOT EXISTS idx_ship_pda_items_pda ON ship_pda_items(pda_id);
        CREATE TABLE IF NOT EXISTS ship_fdas(
          id TEXT PRIMARY KEY, fda_no TEXT UNIQUE NOT NULL,
          pda_id TEXT NOT NULL REFERENCES ship_pdas(id) ON DELETE CASCADE,
          operation_id TEXT NOT NULL REFERENCES ship_operations(id) ON DELETE CASCADE,
          agency_id TEXT NOT NULL,
          currency TEXT NOT NULL DEFAULT 'USD',
          subtotal REAL NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'draft',
          notes TEXT, review_note TEXT,
          missing_rate INTEGER NOT NULL DEFAULT 0, mixed_currency INTEGER NOT NULL DEFAULT 0,
          submitted_by TEXT, submitted_at TEXT, verified_by TEXT, verified_at TEXT,
          reviewed_by TEXT, reviewed_at TEXT,
          created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_ship_fdas_op ON ship_fdas(operation_id, agency_id, status);
        CREATE TABLE IF NOT EXISTS ship_fda_items(
          id TEXT PRIMARY KEY, fda_id TEXT NOT NULL REFERENCES ship_fdas(id) ON DELETE CASCADE,
          pda_item_id TEXT REFERENCES ship_pda_items(id) ON DELETE SET NULL,
          category TEXT NOT NULL, description TEXT, quantity REAL NOT NULL DEFAULT 1,
          currency TEXT NOT NULL DEFAULT 'USD', unit_price REAL NOT NULL DEFAULT 0,
          amount REAL NOT NULL DEFAULT 0, variance_note TEXT, notes TEXT, sort INTEGER NOT NULL DEFAULT 0);
        CREATE INDEX IF NOT EXISTS idx_ship_fda_items_fda ON ship_fda_items(fda_id);
        CREATE TABLE IF NOT EXISTS ship_payments(
          id TEXT PRIMARY KEY, payment_no TEXT UNIQUE NOT NULL,
          operation_id TEXT NOT NULL REFERENCES ship_operations(id) ON DELETE CASCADE,
          agency_id TEXT NOT NULL,
          pda_id TEXT REFERENCES ship_pdas(id) ON DELETE SET NULL,
          fda_id TEXT REFERENCES ship_fdas(id) ON DELETE SET NULL,
          amount REAL NOT NULL DEFAULT 0, currency TEXT NOT NULL DEFAULT 'USD',
          paid_at TEXT, method TEXT, reference TEXT,
          status TEXT NOT NULL DEFAULT 'recorded',
          recorded_by TEXT, confirmed_by TEXT, confirmed_at TEXT,
          notes TEXT, created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_ship_payments_op ON ship_payments(operation_id, agency_id, status);
        CREATE TABLE IF NOT EXISTS ship_exchange_rates(
          id TEXT PRIMARY KEY, currency TEXT NOT NULL, date TEXT NOT NULL,
          rate REAL NOT NULL, base TEXT NOT NULL DEFAULT 'USD',
          source TEXT, created_by TEXT, created_at TEXT NOT NULL,
          UNIQUE(date, currency, base));
        -- S5 (v47): İletişim & Bildirim Merkezi
        CREATE TABLE IF NOT EXISTS ship_messages(
          id TEXT PRIMARY KEY,
          context TEXT NOT NULL, context_id TEXT NOT NULL,
          agency_id TEXT NOT NULL,
          from_side TEXT NOT NULL DEFAULT 'internal',
          author TEXT, author_role TEXT,
          body TEXT NOT NULL,
          attachment_doc_id TEXT REFERENCES ship_documents(id) ON DELETE SET NULL,
          read_at TEXT, read_by TEXT,
          created_at TEXT NOT NULL, deleted_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_ship_msg_ctx ON ship_messages(context, context_id, agency_id, created_at);
        CREATE TABLE IF NOT EXISTS ship_notifications(
          id TEXT PRIMARY KEY, event TEXT NOT NULL,
          context TEXT, context_id TEXT, ref_no TEXT,
          agency_id TEXT, target_side TEXT NOT NULL DEFAULT 'internal',
          title TEXT NOT NULL, body TEXT,
          severity TEXT NOT NULL DEFAULT 'info',
          email_sent INTEGER NOT NULL DEFAULT 0,
          read_at TEXT, read_by TEXT,
          created_at TEXT NOT NULL, deleted_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_ship_notif_target ON ship_notifications(target_side, agency_id, created_at);
        CREATE INDEX IF NOT EXISTS idx_ship_notif_event ON ship_notifications(event, context_id, agency_id);
        CREATE TABLE IF NOT EXISTS ship_notification_prefs(
          event TEXT PRIMARY KEY,
          in_app INTEGER NOT NULL DEFAULT 1, email INTEGER NOT NULL DEFAULT 0,
          updated_by TEXT, updated_at TEXT);
        -- S6 (v48): Maritime Intelligence — kural tabanlı, deterministik (harici LLM YASAK)
        CREATE TABLE IF NOT EXISTS ship_ai_rules(
          agent TEXT PRIMARY KEY,
          label TEXT NOT NULL,
          description TEXT,
          params TEXT NOT NULL DEFAULT '{}',
          active INTEGER NOT NULL DEFAULT 1,
          updated_by TEXT, updated_at TEXT);
        CREATE TABLE IF NOT EXISTS ship_ai_insights(
          id TEXT PRIMARY KEY,
          agent TEXT NOT NULL REFERENCES ship_ai_rules(agent),
          ref_type TEXT NOT NULL, ref_id TEXT NOT NULL, ref_no TEXT,
          agency_id TEXT,
          severity TEXT NOT NULL DEFAULT 'info',
          title TEXT NOT NULL, body TEXT, suggestion TEXT,
          signature TEXT,
          status TEXT NOT NULL DEFAULT 'new',
          status_by TEXT, status_at TEXT, note TEXT,
          computed_at TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_ship_ai_insights_open ON ship_ai_insights(agent, ref_id, status);
        CREATE INDEX IF NOT EXISTS idx_ship_ai_insights_status ON ship_ai_insights(status, computed_at);
        INSERT OR IGNORE INTO schema_migrations VALUES(1, datetime('now'));
        INSERT OR IGNORE INTO schema_migrations VALUES(2, datetime('now'));
        INSERT OR IGNORE INTO schema_migrations VALUES(3, datetime('now'));
        INSERT OR IGNORE INTO schema_migrations VALUES(4, datetime('now'));
        INSERT OR IGNORE INTO schema_migrations VALUES(5, datetime('now'));
        INSERT OR IGNORE INTO schema_migrations VALUES(6, datetime('now'));
        -- S6: agent kataloğu (parametrik eşik kuralları — admin yönetir)
        INSERT OR IGNORE INTO ship_ai_rules(agent,label,description,params,active) VALUES
          ('pricing','Fiyatlandırma Ajanı','Aynı limandaki son 12 ayın ortalama tutarından sapma (yalnız yeterli karşılaştırılabilir kayıt varsa).','{"min_records":3,"deviation_pct":20}',1),
          ('operations','Operasyon Ajanı','ETA''sı 24 saat içinde/yakın operasyonlarda açık görev veya eksik belge; geciken operasyonlar.','{"eta_hours":24,"late_days":0}',1),
          ('documentation','Dokümantasyon Ajanı','Onaylı belgelerin geçerlilik süresi 30 gün içinde bitiyor veya geçti.','{"validity_days":30}',1),
          ('finance','Finans Ajanı','FDA-PDA arası USD varyans yüzdesi; FDA toplamını aşan onaylı ödeme.','{"variance_pct":15}',1),
          ('performance','Acente Performans Ajanı','RFQ''ya cevaplama süresi ve kazanma oranı (yalnız yeterli örnek varsa).','{"min_samples":3,"response_hours":72,"min_win_pct":30}',1),
          ('risk','Risk Ajanı','Operasyon bazlı birleşik risk skoru (gecikme + eksik belge + varyans + açık görev).','{"score_threshold":3}',1);
      `);
      // S2: mevcut v1 ship DB'lerine customer kolonları
      this.ensureColumn('ship_rfqs', 'customer', 'customer TEXT');
      // Optional business date; do not infer/backfill it from created_at.
      this.ensureColumn('ship_rfqs', 'request_date', 'request_date TEXT');
      this.ensureColumn('ship_rfqs', 'container_type', 'container_type TEXT');
      this.ensureColumn('ship_rfqs', 'container_count', 'container_count INTEGER');
      this.ensureColumn('ship_rfqs', 'container_features', 'container_features TEXT');
      // Additive route fields; legacy port values are not migrated or overwritten.
      this.ensureColumn('ship_rfqs', 'loading_country', 'loading_country TEXT');
      this.ensureColumn('ship_rfqs', 'incoterm', 'incoterm TEXT');
      this.ensureColumn('ship_rfqs', 'loading_address', 'loading_address TEXT');
      this.ensureColumn('ship_rfqs', 'delivery_address', 'delivery_address TEXT');
      this.ensureColumn('ship_rfqs', 'loading_port', 'loading_port TEXT');
      this.ensureColumn('ship_rfqs', 'transshipment_port', 'transshipment_port TEXT');
      this.ensureColumn('ship_rfqs', 'delivery_country', 'delivery_country TEXT');
      this.ensureColumn('ship_rfqs', 'discharge_port', 'discharge_port TEXT');
      this.ensureColumn('ship_rfqs', 'vessel_voyage', 'vessel_voyage TEXT');
      this.ensureColumn('ship_rfqs', 'free_storage_entry', 'free_storage_entry TEXT');
      this.ensureColumn('ship_rfqs', 'instructions_cut_off', 'instructions_cut_off TEXT');
      this.ensureColumn('ship_rfqs', 'customs_cut_off', 'customs_cut_off TEXT');
      this.ensureColumn('ship_quotations', 'transport_plan', 'transport_plan TEXT');
      this.ensureColumn('ship_quotations', 'revision_requested_at', 'revision_requested_at TEXT');
      this.ensureColumn('ship_quotations', 'revision_requested_by', 'revision_requested_by TEXT');
      this.ensureColumn('ship_operations', 'customer', 'customer TEXT');
      // S4: mevcut v4 ship DB'lerine (migration'lı kurulum) para toplamı bayrak kolonları
      this.ensureColumn('ship_pdas', 'missing_rate', 'missing_rate INTEGER NOT NULL DEFAULT 0');
      this.ensureColumn('ship_pdas', 'mixed_currency', 'mixed_currency INTEGER NOT NULL DEFAULT 0');
      this.ensureColumn('ship_fdas', 'missing_rate', 'missing_rate INTEGER NOT NULL DEFAULT 0');
      this.ensureColumn('ship_fdas', 'mixed_currency', 'mixed_currency INTEGER NOT NULL DEFAULT 0');
    }
    if (this.role === 'insurance') {
      // Sigorta Acenteleri Portalı şeması (v49 — S1, master §23 çekirdek alt kümesi).
      // Para: minor unit (kuruş) INTEGER; oran: baz puan (bp) INTEGER — kayan nokta yok.
      // Anonimlik: RFQ'da müşteri kimliği YOK; internal_notes asla acenteye dönmez.
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS insurance_agencies(
          id TEXT PRIMARY KEY,
          code TEXT, name TEXT NOT NULL, legal_name TEXT,
          country TEXT, city TEXT, tax_id TEXT,
          email TEXT, phone TEXT, contact_person TEXT,
          website TEXT, address TEXT,
          notes TEXT,
          status TEXT NOT NULL DEFAULT 'approved',
          active INTEGER NOT NULL DEFAULT 1,
          deleted_at TEXT,
          created_at TEXT NOT NULL, updated_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_ins_agencies_status ON insurance_agencies(status, active);
        CREATE TABLE IF NOT EXISTS insurance_rfqs(
          id TEXT PRIMARY KEY,
          rfq_no TEXT UNIQUE,
          title TEXT NOT NULL,
          commodity TEXT, product_desc TEXT, hs_code TEXT,
          transport_mode TEXT, incoterms TEXT,
          origin_country TEXT, origin_port TEXT,
          dest_country TEXT, dest_port TEXT, transit_route TEXT,
          packing_type TEXT, container_type TEXT,
          quantity REAL, unit TEXT, weight_kg REAL,
          cargo_value REAL, currency TEXT NOT NULL DEFAULT 'USD',
          coverage_requested TEXT, requested_limit REAL,
          voyage_start TEXT, voyage_end TEXT,
          special_notes TEXT,
          internal_notes TEXT,
          renewed_from TEXT, renewed_at TEXT,
          status TEXT NOT NULL DEFAULT 'draft',
          priority TEXT NOT NULL DEFAULT 'normal',
          created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_ins_rfqs_status ON insurance_rfqs(status, created_at);
        CREATE TABLE IF NOT EXISTS insurance_rfq_agencies(
          id TEXT PRIMARY KEY,
          rfq_id TEXT NOT NULL REFERENCES insurance_rfqs(id) ON DELETE CASCADE,
          agency_id TEXT NOT NULL REFERENCES insurance_agencies(id) ON DELETE CASCADE,
          status TEXT NOT NULL DEFAULT 'assigned',
          viewed_at TEXT, responded_at TEXT,
          created_at TEXT NOT NULL,
          UNIQUE(rfq_id, agency_id));
        CREATE INDEX IF NOT EXISTS idx_ins_rfq_ag ON insurance_rfq_agencies(agency_id, status);
        CREATE TABLE IF NOT EXISTS insurance_quotes(
          id TEXT PRIMARY KEY,
          quote_no TEXT,
          rfq_id TEXT NOT NULL REFERENCES insurance_rfqs(id) ON DELETE CASCADE,
          agency_id TEXT NOT NULL REFERENCES insurance_agencies(id) ON DELETE CASCADE,
          revision INTEGER NOT NULL DEFAULT 1,
          insurer_company TEXT NOT NULL,
          branch TEXT NOT NULL,
          icc_clause TEXT,
          insured_value INTEGER NOT NULL,
          currency TEXT NOT NULL,
          premium_rate_bp INTEGER NOT NULL,
          rate_source TEXT NOT NULL,
          net_premium INTEGER NOT NULL,
          tax_bp INTEGER NOT NULL DEFAULT 0,
          tax_amount INTEGER NOT NULL DEFAULT 0,
          charges_amount INTEGER NOT NULL DEFAULT 0,
          gross_premium INTEGER NOT NULL,
          deductible INTEGER, coverage_limit INTEGER,
          payment_terms TEXT, underwriting_notes TEXT,
          valid_until TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'draft',
          created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_ins_quotes_rfq ON insurance_quotes(rfq_id, agency_id, revision);
        CREATE TABLE IF NOT EXISTS insurance_quote_coverages(
          id TEXT PRIMARY KEY,
          quote_id TEXT NOT NULL REFERENCES insurance_quotes(id) ON DELETE CASCADE,
          name TEXT NOT NULL, description TEXT,
          coverage_limit INTEGER, deductible INTEGER, special_terms TEXT,
          seq INTEGER NOT NULL DEFAULT 0);
        CREATE INDEX IF NOT EXISTS idx_ins_qcov ON insurance_quote_coverages(quote_id);
        CREATE TABLE IF NOT EXISTS insurance_policies(
          id TEXT PRIMARY KEY,
          policy_no TEXT UNIQUE,
          quote_id TEXT NOT NULL REFERENCES insurance_quotes(id),
          rfq_id TEXT NOT NULL REFERENCES insurance_rfqs(id),
          agency_id TEXT NOT NULL REFERENCES insurance_agencies(id),
          insurer_company TEXT NOT NULL, branch TEXT NOT NULL, icc_clause TEXT,
          insured_value INTEGER NOT NULL, currency TEXT NOT NULL,
          premium_rate_bp INTEGER NOT NULL, rate_source TEXT,
          net_premium INTEGER NOT NULL,
          tax_amount INTEGER NOT NULL DEFAULT 0, charges_amount INTEGER NOT NULL DEFAULT 0,
          gross_premium INTEGER NOT NULL,
          deductible INTEGER, coverage_limit INTEGER,
          start_date TEXT NOT NULL, end_date TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'draft',
          issued_by TEXT, issued_at TEXT, notes TEXT,
          created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_ins_policies_ag ON insurance_policies(agency_id, status);
        CREATE INDEX IF NOT EXISTS idx_ins_policies_quote ON insurance_policies(quote_id);
        CREATE TABLE IF NOT EXISTS insurance_policy_coverages(
          id TEXT PRIMARY KEY,
          policy_id TEXT NOT NULL REFERENCES insurance_policies(id) ON DELETE CASCADE,
          name TEXT NOT NULL, description TEXT,
          coverage_limit INTEGER, deductible INTEGER, special_terms TEXT,
          seq INTEGER NOT NULL DEFAULT 0);
        CREATE INDEX IF NOT EXISTS idx_ins_pcov ON insurance_policy_coverages(policy_id);
        CREATE TABLE IF NOT EXISTS insurance_rfq_messages(
          id TEXT PRIMARY KEY,
          rfq_id TEXT NOT NULL REFERENCES insurance_rfqs(id) ON DELETE CASCADE,
          agency_id TEXT,
          author_side TEXT NOT NULL,
          author_name TEXT NOT NULL,
          body TEXT NOT NULL,
          created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_ins_msg ON insurance_rfq_messages(rfq_id, created_at);
        CREATE TABLE IF NOT EXISTS insurance_audit(
          id TEXT PRIMARY KEY, action TEXT NOT NULL,
          agency_id TEXT, agency_name TEXT, actor TEXT,
          payload TEXT, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_ins_audit ON insurance_audit(created_at);
        INSERT OR IGNORE INTO schema_migrations VALUES(1, datetime('now'));
      `);
      // v50 — Revize master prompt göçü v2: sevkiyat/zeyilname/hasar/belge tabloları + talep-teklif-poliçe yeni kolonlar.
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS insurance_request_coverages(
          id TEXT PRIMARY KEY,
          request_id TEXT NOT NULL REFERENCES insurance_rfqs(id) ON DELETE CASCADE,
          name TEXT NOT NULL, description TEXT, special_conditions TEXT,
          requested_limit INTEGER, deductible_preference TEXT, seq INTEGER NOT NULL DEFAULT 0);
        CREATE INDEX IF NOT EXISTS idx_ins_rcov ON insurance_request_coverages(request_id);
        CREATE TABLE IF NOT EXISTS insurance_documents(
          id TEXT PRIMARY KEY,
          category TEXT NOT NULL,
          request_id TEXT, quote_id TEXT, policy_id TEXT, endorsement_id TEXT, claim_id TEXT,
          title TEXT NOT NULL, doc_type TEXT, file_name TEXT, file_path TEXT, mime_type TEXT,
          file_size INTEGER, sha256 TEXT, version_no INTEGER NOT NULL DEFAULT 1, doc_date TEXT,
          status TEXT NOT NULL DEFAULT 'pending', review_note TEXT,
          uploaded_by TEXT, uploaded_side TEXT NOT NULL DEFAULT 'internal', share_with_agency INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_ins_docs_req ON insurance_documents(request_id, category);
        CREATE INDEX IF NOT EXISTS idx_ins_docs_pol ON insurance_documents(policy_id);
        CREATE TABLE IF NOT EXISTS insurance_shipments(
          id TEXT PRIMARY KEY,
          request_id TEXT NOT NULL REFERENCES insurance_rfqs(id) ON DELETE CASCADE,
          policy_id TEXT, shipment_ref TEXT NOT NULL,
          commodity TEXT, quantity REAL, unit TEXT, insured_value REAL, currency TEXT,
          transport_mode TEXT, origin_port TEXT, dest_port TEXT,
          vessel_name TEXT, voyage_no TEXT, container_no TEXT,
          est_load_date TEXT, act_load_date TEXT, est_arrival_date TEXT, act_arrival_date TEXT,
          insurance_status TEXT NOT NULL DEFAULT 'requested', shipment_status TEXT NOT NULL DEFAULT 'planned',
          created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_ins_ship_req ON insurance_shipments(request_id);
        CREATE TABLE IF NOT EXISTS insurance_shipment_events(
          id TEXT PRIMARY KEY, shipment_id TEXT NOT NULL REFERENCES insurance_shipments(id) ON DELETE CASCADE,
          event TEXT NOT NULL, note TEXT, actor TEXT, side TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS insurance_coverage_alerts(
          id TEXT PRIMARY KEY, request_id TEXT, policy_id TEXT, shipment_id TEXT,
          alert_type TEXT NOT NULL, severity TEXT NOT NULL DEFAULT 'info', message TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL, resolved_at TEXT, resolved_by TEXT);
        CREATE INDEX IF NOT EXISTS idx_ins_alerts ON insurance_coverage_alerts(status, alert_type);
        CREATE TABLE IF NOT EXISTS insurance_endorsements(
          id TEXT PRIMARY KEY, endorsement_no TEXT, policy_id TEXT NOT NULL REFERENCES insurance_policies(id),
          type TEXT NOT NULL, reason TEXT NOT NULL, old_value TEXT, new_value TEXT,
          extra_premium INTEGER, refund_amount INTEGER, currency TEXT,
          status TEXT NOT NULL DEFAULT 'requested',
          requested_by TEXT, requested_at TEXT NOT NULL, responded_at TEXT, responded_by TEXT,
          decided_by TEXT, decided_at TEXT, notes TEXT);
        CREATE INDEX IF NOT EXISTS idx_ins_end_pol ON insurance_endorsements(policy_id);
        CREATE TABLE IF NOT EXISTS insurance_claims(
          id TEXT PRIMARY KEY, claim_no TEXT, policy_id TEXT NOT NULL REFERENCES insurance_policies(id),
          request_id TEXT, shipment_ref TEXT, claim_date TEXT NOT NULL, description TEXT NOT NULL,
          estimated_amount REAL, currency TEXT, status TEXT NOT NULL DEFAULT 'reported',
          insurer_file_ref TEXT, reported_by TEXT, created_at TEXT NOT NULL, updated_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_ins_claims_pol ON insurance_claims(policy_id);
        CREATE TABLE IF NOT EXISTS insurance_claim_events(
          id TEXT PRIMARY KEY, claim_id TEXT NOT NULL REFERENCES insurance_claims(id) ON DELETE CASCADE,
          event TEXT NOT NULL, note TEXT, actor TEXT, side TEXT NOT NULL, created_at TEXT NOT NULL);
      `);
      // v50 — mevcut v1 tablolarına yeni kolonlar (göç idempotent)
      for (const [t, c, d] of [
        ['insurance_policy_coverages', 'franchise', 'franchise INTEGER'],
        ['insurance_policy_coverages', 'sub_limit', 'sub_limit INTEGER'],
        ['insurance_policy_coverages', 'clause_ref', 'clause_ref TEXT'],
        ['insurance_rfqs', 'eximera_ref', 'eximera_ref TEXT'],
        ['insurance_rfqs', 'quote_deadline', 'quote_deadline TEXT'],
        ['insurance_rfqs', 'description', 'description TEXT'],
        ['insurance_rfqs', 'origin_city', 'origin_city TEXT'],
        ['insurance_rfqs', 'dest_city', 'dest_city TEXT'],
        ['insurance_rfqs', 'transit_countries', 'transit_countries TEXT'],
        ['insurance_rfqs', 'producer_country', 'producer_country TEXT'],
        ['insurance_rfqs', 'package_count', 'package_count INTEGER'],
        ['insurance_rfqs', 'container_count', 'container_count INTEGER'],
        ['insurance_rfqs', 'net_weight_kg', 'net_weight_kg REAL'],
        ['insurance_rfqs', 'carrier_name', 'carrier_name TEXT'],
        ['insurance_rfqs', 'vessel_name', 'vessel_name TEXT'],
        ['insurance_rfqs', 'voyage_no', 'voyage_no TEXT'],
        ['insurance_rfqs', 'container_no', 'container_no TEXT'],
        ['insurance_rfqs', 'est_load_date', 'est_load_date TEXT'],
        ['insurance_rfqs', 'est_arrival_date', 'est_arrival_date TEXT'],
        ['insurance_rfqs', 'act_load_date', 'act_load_date TEXT'],
        ['insurance_rfqs', 'act_arrival_date', 'act_arrival_date TEXT'],
        ['insurance_rfqs', 'freight_value', 'freight_value REAL'],
        ['insurance_rfqs', 'other_charges', 'other_charges REAL'],
        ['insurance_rfqs', 'valuation_method', 'valuation_method TEXT'],
        ['insurance_rfqs', 'requested_insured_value', 'requested_insured_value REAL'],
        ['insurance_rfqs', 'gtip_verified', 'gtip_verified INTEGER NOT NULL DEFAULT 0'],
        ['insurance_quotes', 'extra_premium', 'extra_premium INTEGER NOT NULL DEFAULT 0'],
        ['insurance_quotes', 'exclusions', 'exclusions TEXT'],
        ['insurance_quotes', 'franchise', 'franchise INTEGER'],
        ['insurance_quotes', 'sub_limit', 'sub_limit INTEGER'],
        ['insurance_quotes', 'clause_reference', 'clause_reference TEXT'],
        ['insurance_quotes', 'policy_issue_days', 'policy_issue_days INTEGER'],
        ['insurance_quotes', 'required_docs', 'required_docs TEXT'],
        ['insurance_quotes', 'risk_terms', 'risk_terms TEXT'],
        ['insurance_quotes', 'insured_value_note', 'insured_value_note TEXT'],
        ['insurance_quote_coverages', 'franchise', 'franchise INTEGER'],
        ['insurance_quote_coverages', 'sub_limit', 'sub_limit INTEGER'],
        ['insurance_quote_coverages', 'clause_ref', 'clause_ref TEXT'],
        ['insurance_policies', 'insurer_policy_no', 'insurer_policy_no TEXT'],
        ['insurance_policies', 'policyholder', 'policyholder TEXT'],
        ['insurance_policies', 'insured_party', 'insured_party TEXT'],
        ['insurance_policies', 'beneficiary', 'beneficiary TEXT'],
        ['insurance_policies', 'issue_conditions', 'issue_conditions TEXT'],
      ] as [string, string, string][]) this.ensureColumn(t, c, d);
      // v50 — poliçe durum makinesi: draft → preparation (revize §10.4)
      this.db.prepare("UPDATE insurance_policies SET status='preparation' WHERE status='draft'").run();
      this.db.prepare("INSERT OR IGNORE INTO schema_migrations VALUES(2, datetime('now'))").run();
      // v51 FAZ A — bildirim + görev tabloları (master §16/§20)
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS insurance_notifications(
          id TEXT PRIMARY KEY,
          username TEXT NOT NULL,
          agency_id TEXT,
          audience TEXT NOT NULL,
          event_type TEXT NOT NULL,
          entity_type TEXT NOT NULL,
          entity_id TEXT,
          dedupe TEXT,
          title TEXT NOT NULL,
          body TEXT,
          email_status TEXT NOT NULL DEFAULT 'disabled',
          email_error TEXT,
          read_at TEXT,
          created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_ins_notif_user ON insurance_notifications(username, read_at, created_at);
        CREATE TABLE IF NOT EXISTS insurance_tasks(
          id TEXT PRIMARY KEY,
          assigned_to TEXT NOT NULL,
          entity_type TEXT,
          entity_id TEXT,
          title TEXT NOT NULL,
          due_at TEXT,
          status TEXT NOT NULL DEFAULT 'open',
          created_by TEXT,
          created_at TEXT NOT NULL, updated_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_ins_tasks_user ON insurance_tasks(assigned_to, status);
      `);
      this.db.prepare("INSERT OR IGNORE INTO schema_migrations VALUES(3, datetime('now'))").run();
      // v52 FAZ B — sertifika defteri + varlık/alan tamamlama (master §5.4/§6.1/§8.2/§8.4/§9.2/§10.3/§12.1/§22.1)
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS insurance_certificates(
          id TEXT PRIMARY KEY,
          cert_no TEXT UNIQUE NOT NULL,
          policy_id TEXT NOT NULL REFERENCES insurance_policies(id) ON DELETE CASCADE,
          shipment_ref TEXT,
          status TEXT NOT NULL DEFAULT 'pending',
          doc_id TEXT,
          uploaded_by TEXT,
          uploaded_at TEXT,
          reviewed_by TEXT,
          reviewed_at TEXT,
          review_note TEXT,
          created_at TEXT NOT NULL, updated_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_ins_certs_policy ON insurance_certificates(policy_id, status);
      `);
      for (const [t, c, d] of [
        ['insurance_quotes', 'cargo_value', 'cargo_value INTEGER'],
        ['insurance_quotes', 'freight_value', 'freight_value INTEGER'],
        ['insurance_quotes', 'other_charges', 'other_charges INTEGER'],
        ['insurance_quotes', 'valuation_ratio_bp', 'valuation_ratio_bp INTEGER'],
        ['insurance_quotes', 'revision_request_type', 'revision_request_type TEXT'],
        ['insurance_quote_coverages', 'exclusions', 'exclusions TEXT'],
        ['insurance_policy_coverages', 'exclusions', 'exclusions TEXT'],
        ['insurance_rfqs', 'production_country', 'production_country TEXT'],
        ['insurance_rfqs', 'incoterms_named_place', 'incoterms_named_place TEXT'],
        ['insurance_agencies', 'branches', 'branches TEXT'],
        ['insurance_rfq_agencies', 'assignment_note', 'assignment_note TEXT'],
        ['insurance_endorsements', 'requested_source', "requested_source TEXT NOT NULL DEFAULT 'internal'"],
      ] as [string, string, string][]) this.ensureColumn(t, c, d);
      this.db.prepare("INSERT OR IGNORE INTO schema_migrations VALUES(4, datetime('now'))").run();
      // v53 FAZ C — güvenlik sertleştirme + self-service (master §21/§17/§18.5/§22.2):
      // Idempotency-Key deposu + kullanıcı bildirim tercihleri + acente MFA zorunluluk bayrağı
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS insurance_idempotency(
          id TEXT PRIMARY KEY,
          scope TEXT NOT NULL,
          endpoint TEXT NOT NULL,
          request_hash TEXT NOT NULL,
          status INTEGER NOT NULL,
          response TEXT NOT NULL,
          created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_ins_idem_lookup ON insurance_idempotency(scope, endpoint, id);
        CREATE TABLE IF NOT EXISTS insurance_user_prefs(
          username TEXT PRIMARY KEY,
          agency_id TEXT,
          muted_events TEXT NOT NULL DEFAULT '[]',
          updated_at TEXT);
      `);
      this.ensureColumn('insurance_agencies', 'mfa_required', 'mfa_required INTEGER NOT NULL DEFAULT 0');
      this.db.prepare("INSERT OR IGNORE INTO schema_migrations VALUES(5, datetime('now'))").run();
      // v54 FAZ D — EXIMERA Core entegrasyon sistem tabloları (master §20 Sistem, §24.14)
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS insurance_api_events(
          id TEXT PRIMARY KEY,
          direction TEXT NOT NULL,
          endpoint TEXT NOT NULL,
          event_id TEXT,
          event_type TEXT,
          signature_valid INTEGER,
          status_code INTEGER NOT NULL,
          request_hash TEXT,
          response_summary TEXT,
          error TEXT,
          created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_ins_api_events_dir ON insurance_api_events(direction, created_at);
        CREATE TABLE IF NOT EXISTS insurance_inbox_events(
          id TEXT PRIMARY KEY,
          event_id TEXT UNIQUE NOT NULL,
          event_type TEXT NOT NULL,
          occurred_at TEXT,
          payload TEXT NOT NULL,
          signature_valid INTEGER NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'received',
          note TEXT,
          processed_at TEXT,
          created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS insurance_outbox_events(
          id TEXT PRIMARY KEY,
          event_type TEXT NOT NULL,
          entity_type TEXT NOT NULL,
          entity_id TEXT NOT NULL,
          payload TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          attempts INTEGER NOT NULL DEFAULT 0,
          last_error TEXT,
          delivered_at TEXT,
          created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_ins_outbox_status ON insurance_outbox_events(status, created_at);
        CREATE TABLE IF NOT EXISTS insurance_job_queue(
          id TEXT PRIMARY KEY,
          type TEXT NOT NULL,
          payload TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'queued',
          attempts INTEGER NOT NULL DEFAULT 0,
          max_attempts INTEGER NOT NULL DEFAULT 5,
          next_run_at TEXT,
          last_error TEXT,
          created_by TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_ins_jobs_due ON insurance_job_queue(status, next_run_at);
        CREATE TABLE IF NOT EXISTS insurance_settings(
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL,
          updated_by TEXT,
          updated_at TEXT NOT NULL);
      `);
      this.db.prepare("INSERT OR IGNORE INTO schema_migrations VALUES(6, datetime('now'))").run();
      // v56 FAZ F — yenileme (revizyon) akışı (master §2 adım 11): poliçeden RFQ türetme.
      // renewed_from → kaynak poliçe id, renewed_at → türetme zamanı (BACKLOG ⚠4 minimal çözüm)
      this.ensureColumn('insurance_rfqs', 'renewed_from', 'renewed_from TEXT');
      this.ensureColumn('insurance_rfqs', 'renewed_at', 'renewed_at TEXT');
      this.db.prepare("INSERT OR IGNORE INTO schema_migrations VALUES(7, datetime('now'))").run();
      // v57 FAZ G — çok kalemli RFQ (master §20 items; A-6 ⚠6) + harç ayrı kalem (§8.3 üçlü ayrım)
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS insurance_rfq_items(
          id TEXT PRIMARY KEY,
          rfq_id TEXT NOT NULL REFERENCES insurance_rfqs(id) ON DELETE CASCADE,
          line_no INTEGER NOT NULL DEFAULT 0,
          commodity TEXT, hs_code TEXT,
          quantity REAL, unit TEXT,
          package_count INTEGER, gross_weight_kg REAL,
          cargo_value INTEGER,
          note TEXT,
          created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_ins_items_rfq ON insurance_rfq_items(rfq_id, line_no);
      `);
      this.ensureColumn('insurance_quotes', 'duty_amount', 'duty_amount INTEGER NOT NULL DEFAULT 0');
      this.ensureColumn('insurance_policies', 'duty_amount', 'duty_amount INTEGER NOT NULL DEFAULT 0');
      this.db.prepare("INSERT OR IGNORE INTO schema_migrations VALUES(8, datetime('now'))").run();
      // v59 FAZ I — durum zaman çizelgesi (master §20; denetim FAZ I3): yapılandırılmış geçiş kaydı (audit silinmez yanına)
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS insurance_status_history(
          id TEXT PRIMARY KEY,
          entity_type TEXT NOT NULL,
          entity_id TEXT NOT NULL,
          from_status TEXT,
          to_status TEXT NOT NULL,
          actor TEXT,
          note TEXT,
          created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_ins_hist_entity ON insurance_status_history(entity_type, entity_id, created_at);
      `);
      this.db.prepare("INSERT OR IGNORE INTO schema_migrations VALUES(9, datetime('now'))").run();
    }
    if (this.role === 'inspection') {
      mkdirSync(path.join(process.cwd(), 'storage', 'inspection'), { recursive: true, mode: 0o700 });
      // Gözetim ve Sörvey Portalı şeması (v61.13 — FAZ 1, master §25 tam tablo seti).
      // Bağımsız depo: data/eximera-inspection.db (master §4). Para: minor unit (kuruş)
      // INTEGER; ağırlık/miktar REAL; tarih UTC ISO; tenant izolasyonu company_id ile.
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS inspection_companies(
          id TEXT PRIMARY KEY, code TEXT, name TEXT NOT NULL, legal_name TEXT, brand_name TEXT,
          country TEXT, city TEXT, address TEXT, website TEXT, email TEXT, phone TEXT,
          tax_no TEXT, trade_registry_no TEXT, founded_at TEXT,
          contact_person TEXT, ops_manager TEXT, tech_manager TEXT, reporting_manager TEXT,
          status TEXT NOT NULL DEFAULT 'draft',
          status_note TEXT, services TEXT, notes TEXT,
          active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_insp_comp_status ON inspection_companies(status, active);
        CREATE TABLE IF NOT EXISTS inspection_company_capabilities(
          id TEXT PRIMARY KEY, company_id TEXT NOT NULL REFERENCES inspection_companies(id) ON DELETE CASCADE,
          service_key TEXT NOT NULL, verified INTEGER NOT NULL DEFAULT 0, note TEXT,
          created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_cap_comp ON inspection_company_capabilities(company_id, service_key);
        CREATE TABLE IF NOT EXISTS inspection_company_regions(
          id TEXT PRIMARY KEY, company_id TEXT NOT NULL REFERENCES inspection_companies(id) ON DELETE CASCADE,
          country TEXT, city TEXT, area_type TEXT, area_name TEXT, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_region_comp ON inspection_company_regions(company_id);
        CREATE TABLE IF NOT EXISTS inspection_company_certificates(
          id TEXT PRIMARY KEY, company_id TEXT NOT NULL REFERENCES inspection_companies(id) ON DELETE CASCADE,
          cert_no TEXT, issuer TEXT, scope TEXT, valid_until TEXT, file_ref TEXT,
          verified INTEGER NOT NULL DEFAULT 0, verified_by TEXT, verified_at TEXT, notes TEXT,
          created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_cert_comp ON inspection_company_certificates(company_id);

        CREATE TABLE IF NOT EXISTS inspection_requests(
          id TEXT PRIMARY KEY, request_no TEXT UNIQUE, internal_ref TEXT,
          request_date TEXT NOT NULL, created_by TEXT, priority TEXT NOT NULL DEFAULT 'normal',
          request_type TEXT NOT NULL DEFAULT 'quotation_required',
          service_keys TEXT NOT NULL DEFAULT '[]',
          location_country TEXT, location_city TEXT, location_name TEXT, location_address TEXT,
          location_contact TEXT, location_geo TEXT,
          planned_date TEXT, quote_deadline TEXT, report_due_date TEXT,
          commodity_name TEXT, trade_name TEXT, product_desc TEXT, hs_code TEXT, product_standard TEXT,
          origin_country TEXT, quantity REAL, quantity_unit TEXT, net_weight_kg REAL, gross_weight_kg REAL,
          packaging_type TEXT, package_count INTEGER, pallet_count INTEGER, container_count INTEGER, container_type TEXT,
          lot_no TEXT, produced_at TEXT, expires_at TEXT,
          scope_summary TEXT, sample_required INTEGER NOT NULL DEFAULT 0, test_required INTEGER NOT NULL DEFAULT 0,
          photo_required INTEGER NOT NULL DEFAULT 1, video_required INTEGER NOT NULL DEFAULT 0,
          report_language TEXT NOT NULL DEFAULT 'tr', report_format TEXT NOT NULL DEFAULT 'pdf',
          required_standard TEXT, special_instructions TEXT,
          status TEXT NOT NULL DEFAULT 'draft', created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_insp_req_status ON inspection_requests(status, created_at);
        CREATE TABLE IF NOT EXISTS inspection_request_items(
          id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES inspection_requests(id) ON DELETE CASCADE,
          line_no INTEGER NOT NULL DEFAULT 0, commodity TEXT, hs_code TEXT,
          quantity REAL, unit TEXT, package_count INTEGER, gross_weight_kg REAL, note TEXT,
          created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_ri_req ON inspection_request_items(request_id, line_no);
        CREATE TABLE IF NOT EXISTS inspection_request_scopes(
          id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES inspection_requests(id) ON DELETE CASCADE,
          service_key TEXT NOT NULL, instruction TEXT, created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS inspection_request_checklists(
          id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES inspection_requests(id) ON DELETE CASCADE,
          template_id TEXT, template_version INTEGER, created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS inspection_request_documents(
          id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES inspection_requests(id) ON DELETE CASCADE,
          category TEXT NOT NULL, title TEXT NOT NULL, file_name TEXT, file_ref TEXT, mime_type TEXT,
          file_size INTEGER, share_with_firm INTEGER NOT NULL DEFAULT 0, uploaded_by TEXT, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_rd_req ON inspection_request_documents(request_id);
        CREATE TABLE IF NOT EXISTS inspection_request_assignments(
          id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES inspection_requests(id) ON DELETE CASCADE,
          company_id TEXT NOT NULL REFERENCES inspection_companies(id),
          status TEXT NOT NULL DEFAULT 'assigned', assigned_at TEXT NOT NULL, responded_at TEXT,
          info_note TEXT, decided_by TEXT, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_ra_req ON inspection_request_assignments(request_id, company_id);
        CREATE TABLE IF NOT EXISTS inspection_request_status_history(
          id TEXT PRIMARY KEY, request_id TEXT NOT NULL REFERENCES inspection_requests(id) ON DELETE CASCADE,
          prev_status TEXT, new_status TEXT NOT NULL, note TEXT, actor TEXT, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_rsh_req ON inspection_request_status_history(request_id, created_at);

        CREATE TABLE IF NOT EXISTS inspection_quotes(
          id TEXT PRIMARY KEY, quote_no TEXT UNIQUE, request_id TEXT NOT NULL REFERENCES inspection_requests(id),
          assignment_id TEXT REFERENCES inspection_request_assignments(id), company_id TEXT NOT NULL REFERENCES inspection_companies(id),
          revision INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'draft',
          currency TEXT NOT NULL DEFAULT 'USD', service_fee INTEGER, transport_fee INTEGER, lodging_fee INTEGER,
          lab_fee INTEGER, sample_fee INTEGER, extras_fee INTEGER, tax_fee INTEGER, other_fee INTEGER,
          total_fee INTEGER, valid_until TEXT, op_duration_days INTEGER, report_lead_days INTEGER,
          note TEXT, submitted_at TEXT, decided_at TEXT, decided_by TEXT, created_at TEXT NOT NULL, updated_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_insp_q_req ON inspection_quotes(request_id, company_id);
        CREATE TABLE IF NOT EXISTS inspection_quote_versions(
          id TEXT PRIMARY KEY, quote_id TEXT NOT NULL REFERENCES inspection_quotes(id) ON DELETE CASCADE,
          revision INTEGER NOT NULL, snapshot TEXT NOT NULL, created_by TEXT, created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS inspection_quote_items(
          id TEXT PRIMARY KEY, quote_id TEXT NOT NULL REFERENCES inspection_quotes(id) ON DELETE CASCADE,
          line_no INTEGER NOT NULL DEFAULT 0, description TEXT NOT NULL, amount INTEGER NOT NULL DEFAULT 0, note TEXT);
        CREATE TABLE IF NOT EXISTS inspection_quote_documents(
          id TEXT PRIMARY KEY, quote_id TEXT NOT NULL REFERENCES inspection_quotes(id) ON DELETE CASCADE,
          title TEXT NOT NULL, file_name TEXT, file_ref TEXT, mime_type TEXT, file_size INTEGER, created_at TEXT NOT NULL);

        CREATE TABLE IF NOT EXISTS inspection_work_orders(
          id TEXT PRIMARY KEY, wo_no TEXT UNIQUE, request_id TEXT REFERENCES inspection_requests(id),
          quote_id TEXT REFERENCES inspection_quotes(id), company_id TEXT NOT NULL REFERENCES inspection_companies(id),
          scope TEXT NOT NULL DEFAULT '[]', checklist_template_id TEXT, checklist_template_version INTEGER,
          personnel_note TEXT, sample_required INTEGER NOT NULL DEFAULT 0, report_due_date TEXT,
          special_instructions TEXT, status TEXT NOT NULL DEFAULT 'draft',
          created_by TEXT, accepted_at TEXT, declined_reason TEXT, created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_insp_wo_comp ON inspection_work_orders(company_id, status);
        CREATE TABLE IF NOT EXISTS inspection_work_order_tasks(
          id TEXT PRIMARY KEY, work_order_id TEXT NOT NULL REFERENCES inspection_work_orders(id) ON DELETE CASCADE,
          title TEXT NOT NULL, due_date TEXT, assignee_note TEXT, done INTEGER NOT NULL DEFAULT 0, done_at TEXT, created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS inspection_work_order_personnel(
          id TEXT PRIMARY KEY, work_order_id TEXT NOT NULL REFERENCES inspection_work_orders(id) ON DELETE CASCADE,
          person_name TEXT NOT NULL, person_code TEXT, expertise TEXT, certificate TEXT, contact TEXT,
          assigned_by TEXT, assigned_at TEXT NOT NULL, removed_at TEXT);
        CREATE TABLE IF NOT EXISTS inspection_work_order_status_history(
          id TEXT PRIMARY KEY, work_order_id TEXT NOT NULL REFERENCES inspection_work_orders(id) ON DELETE CASCADE,
          prev_status TEXT, new_status TEXT NOT NULL, note TEXT, actor TEXT, side TEXT, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_wsh_wo ON inspection_work_order_status_history(work_order_id, created_at);

        CREATE TABLE IF NOT EXISTS inspection_operations(
          id TEXT PRIMARY KEY, work_order_id TEXT NOT NULL REFERENCES inspection_work_orders(id) ON DELETE CASCADE,
          op_no TEXT UNIQUE, op_date TEXT, start_time TEXT, end_time TEXT, location_name TEXT,
          field_lead TEXT, field_contact TEXT, status TEXT NOT NULL DEFAULT 'planned', note TEXT,
          created_at TEXT NOT NULL, updated_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_insp_op_wo ON inspection_operations(work_order_id);
        CREATE TABLE IF NOT EXISTS inspection_operation_events(
          id TEXT PRIMARY KEY, operation_id TEXT NOT NULL REFERENCES inspection_operations(id) ON DELETE CASCADE,
          event TEXT NOT NULL, note TEXT, actor TEXT, side TEXT, event_at TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS inspection_operation_locations(
          id TEXT PRIMARY KEY, operation_id TEXT NOT NULL REFERENCES inspection_operations(id) ON DELETE CASCADE,
          label TEXT NOT NULL, kind TEXT, address TEXT, geo TEXT, created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS inspection_operation_checklists(
          id TEXT PRIMARY KEY, operation_id TEXT NOT NULL REFERENCES inspection_operations(id) ON DELETE CASCADE,
          template_id TEXT, template_version INTEGER, item_code TEXT NOT NULL, item_title TEXT NOT NULL,
          item_desc TEXT, method TEXT, acceptance TEXT, unit TEXT,
          value TEXT, result TEXT NOT NULL DEFAULT 'pending', photo_ref TEXT, note TEXT,
          filled_by TEXT, filled_at TEXT, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_oc_op ON inspection_operation_checklists(operation_id, item_code);
        CREATE TABLE IF NOT EXISTS inspection_operation_measurements(
          id TEXT PRIMARY KEY, operation_id TEXT NOT NULL REFERENCES inspection_operations(id) ON DELETE CASCADE,
          checklist_item_code TEXT, value TEXT NOT NULL, unit TEXT, device_name TEXT, device_serial TEXT,
          calibration_ok INTEGER, measured_at TEXT, measured_by TEXT, test_standard TEXT, tolerance TEXT,
          acceptance TEXT, result TEXT, superseded_by TEXT, created_at TEXT NOT NULL);

        CREATE TABLE IF NOT EXISTS inspection_media(
          id TEXT PRIMARY KEY, work_order_id TEXT REFERENCES inspection_work_orders(id) ON DELETE CASCADE,
          operation_id TEXT REFERENCES inspection_operations(id), kind TEXT NOT NULL DEFAULT 'photo',
          category TEXT NOT NULL DEFAULT 'operasyon_sirasi', file_name TEXT NOT NULL, file_ref TEXT NOT NULL,
          mime_type TEXT, file_size INTEGER, taken_at TEXT, geo TEXT, caption TEXT,
          checklist_item_code TEXT, uploaded_by TEXT, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_media_wo ON inspection_media(work_order_id);
        CREATE TABLE IF NOT EXISTS inspection_documents(
          id TEXT PRIMARY KEY, work_order_id TEXT REFERENCES inspection_work_orders(id) ON DELETE CASCADE,
          request_id TEXT REFERENCES inspection_requests(id), category TEXT NOT NULL, title TEXT NOT NULL,
          file_name TEXT, file_ref TEXT, mime_type TEXT, file_size INTEGER, doc_date TEXT,
          version_no INTEGER NOT NULL DEFAULT 1, approval_status TEXT NOT NULL DEFAULT 'pending',
          uploaded_by TEXT, side TEXT NOT NULL DEFAULT 'company', created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_doc_wo ON inspection_documents(work_order_id, category);
        CREATE TABLE IF NOT EXISTS inspection_document_versions(
          id TEXT PRIMARY KEY, document_id TEXT NOT NULL REFERENCES inspection_documents(id) ON DELETE CASCADE,
          version_no INTEGER NOT NULL, snapshot TEXT NOT NULL, created_by TEXT, created_at TEXT NOT NULL);

        CREATE TABLE IF NOT EXISTS inspection_samples(
          id TEXT PRIMARY KEY, sample_no TEXT UNIQUE, work_order_id TEXT REFERENCES inspection_work_orders(id) ON DELETE CASCADE,
          request_id TEXT, product TEXT, lot_no TEXT, sample_type TEXT, quantity REAL, unit TEXT,
          taken_at TEXT, location TEXT, method TEXT, taken_by TEXT, packaging TEXT, seal_no TEXT,
          photo_ref TEXT, status TEXT NOT NULL DEFAULT 'taken', created_at TEXT NOT NULL, updated_at TEXT);
        CREATE TABLE IF NOT EXISTS inspection_sample_transfers(
          id TEXT PRIMARY KEY, sample_id TEXT NOT NULL REFERENCES inspection_samples(id) ON DELETE CASCADE,
          event TEXT NOT NULL, from_party TEXT, to_party TEXT, seal_no TEXT, note TEXT,
          actor TEXT, transfer_at TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS inspection_laboratory_tests(
          id TEXT PRIMARY KEY, sample_id TEXT NOT NULL REFERENCES inspection_samples(id) ON DELETE CASCADE,
          test_name TEXT NOT NULL, test_standard TEXT, method TEXT, parameters TEXT,
          lab_name TEXT, lab_ref_no TEXT, accredited_scope TEXT, test_date TEXT, status TEXT NOT NULL DEFAULT 'requested',
          created_at TEXT NOT NULL, updated_at TEXT);
        CREATE TABLE IF NOT EXISTS inspection_laboratory_results(
          id TEXT PRIMARY KEY, test_id TEXT NOT NULL REFERENCES inspection_laboratory_tests(id) ON DELETE CASCADE,
          parameter TEXT NOT NULL, value TEXT, unit TEXT, limit_value TEXT, verdict TEXT, report_ref TEXT,
          created_at TEXT NOT NULL);

        CREATE TABLE IF NOT EXISTS inspection_findings(
          id TEXT PRIMARY KEY, finding_no TEXT UNIQUE, work_order_id TEXT REFERENCES inspection_work_orders(id) ON DELETE CASCADE,
          operation_id TEXT, checklist_item_code TEXT, type TEXT NOT NULL, severity TEXT NOT NULL DEFAULT 'minor',
          description TEXT NOT NULL, found_at TEXT, photo_ref TEXT, measurement TEXT, acceptance TEXT,
          risk_level TEXT, suggested_action TEXT, status TEXT NOT NULL DEFAULT 'open',
          created_by TEXT, side TEXT NOT NULL DEFAULT 'company', created_at TEXT NOT NULL, updated_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_insp_f_wo ON inspection_findings(work_order_id, status);
        CREATE TABLE IF NOT EXISTS inspection_corrective_actions(
          id TEXT PRIMARY KEY, finding_id TEXT NOT NULL REFERENCES inspection_findings(id) ON DELETE CASCADE,
          request_note TEXT, responsible TEXT, target_date TEXT, action_taken TEXT, control_result TEXT,
          closed_at TEXT, closed_by TEXT, status TEXT NOT NULL DEFAULT 'requested', created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS inspection_corrective_action_evidence(
          id TEXT PRIMARY KEY, action_id TEXT NOT NULL REFERENCES inspection_corrective_actions(id) ON DELETE CASCADE,
          title TEXT NOT NULL, file_name TEXT, file_ref TEXT, mime_type TEXT, file_size INTEGER,
          note TEXT, added_by TEXT, created_at TEXT NOT NULL);

        CREATE TABLE IF NOT EXISTS inspection_reports(
          id TEXT PRIMARY KEY, report_no TEXT UNIQUE, work_order_id TEXT NOT NULL REFERENCES inspection_work_orders(id),
          company_id TEXT NOT NULL REFERENCES inspection_companies(id), surveyor TEXT,
          inspection_type TEXT, inspection_date TEXT, location TEXT, commodity TEXT,
          quantity_text TEXT, inspected_quantity TEXT, result TEXT NOT NULL DEFAULT 'pending',
          conclusion TEXT, limitations TEXT, version INTEGER NOT NULL DEFAULT 1,
          status TEXT NOT NULL DEFAULT 'draft', submitted_at TEXT, approved_at TEXT, approved_by TEXT,
          created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_insp_rep_wo ON inspection_reports(work_order_id);
        CREATE TABLE IF NOT EXISTS inspection_report_versions(
          id TEXT PRIMARY KEY, report_id TEXT NOT NULL REFERENCES inspection_reports(id) ON DELETE CASCADE,
          version INTEGER NOT NULL, status TEXT NOT NULL, snapshot TEXT NOT NULL,
          created_by TEXT, created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS inspection_report_findings(
          id TEXT PRIMARY KEY, report_id TEXT NOT NULL REFERENCES inspection_reports(id) ON DELETE CASCADE,
          finding_no TEXT, description TEXT NOT NULL, severity TEXT, created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS inspection_report_approvals(
          id TEXT PRIMARY KEY, report_id TEXT NOT NULL REFERENCES inspection_reports(id) ON DELETE CASCADE,
          action TEXT NOT NULL, note TEXT, actor TEXT, acted_at TEXT NOT NULL, created_at TEXT NOT NULL);

        CREATE TABLE IF NOT EXISTS inspection_invoices(
          id TEXT PRIMARY KEY, invoice_no TEXT, work_order_id TEXT REFERENCES inspection_work_orders(id),
          company_id TEXT NOT NULL REFERENCES inspection_companies(id), invoice_date TEXT,
          amount INTEGER NOT NULL DEFAULT 0, currency TEXT NOT NULL DEFAULT 'USD',
          file_ref TEXT, review_status TEXT NOT NULL DEFAULT 'invoice_submitted', payment_status TEXT NOT NULL DEFAULT 'not_invoiced',
          note TEXT, created_at TEXT NOT NULL, updated_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_insp_inv_comp ON inspection_invoices(company_id, payment_status);
        CREATE TABLE IF NOT EXISTS inspection_payment_records(
          id TEXT PRIMARY KEY, invoice_id TEXT NOT NULL REFERENCES inspection_invoices(id) ON DELETE CASCADE,
          amount INTEGER NOT NULL, currency TEXT NOT NULL, paid_at TEXT, note TEXT,
          recorded_by TEXT, created_at TEXT NOT NULL);

        CREATE TABLE IF NOT EXISTS inspection_messages(
          id TEXT PRIMARY KEY, work_order_id TEXT REFERENCES inspection_work_orders(id) ON DELETE CASCADE,
          request_id TEXT REFERENCES inspection_requests(id), sender_side TEXT NOT NULL,
          sender_name TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'message', body TEXT NOT NULL,
          created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_msg_wo ON inspection_messages(work_order_id, created_at);
        CREATE TABLE IF NOT EXISTS inspection_message_attachments(
          id TEXT PRIMARY KEY, message_id TEXT NOT NULL REFERENCES inspection_messages(id) ON DELETE CASCADE,
          title TEXT NOT NULL, file_name TEXT, file_ref TEXT, mime_type TEXT, file_size INTEGER, created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS inspection_notifications(
          id TEXT PRIMARY KEY, audience TEXT NOT NULL, company_id TEXT, user_id TEXT,
          event TEXT NOT NULL, entity_type TEXT, entity_id TEXT,
          title TEXT NOT NULL, body TEXT, email_status TEXT NOT NULL DEFAULT 'queued',
          read_at TEXT, dedupe_key TEXT, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_notif ON inspection_notifications(audience, company_id, read_at);
        CREATE TABLE IF NOT EXISTS inspection_tasks(
          id TEXT PRIMARY KEY, work_order_id TEXT REFERENCES inspection_work_orders(id) ON DELETE CASCADE,
          owner_side TEXT NOT NULL, company_id TEXT, title TEXT NOT NULL, due_date TEXT,
          done INTEGER NOT NULL DEFAULT 0, done_at TEXT, created_by TEXT, created_at TEXT NOT NULL);

        CREATE TABLE IF NOT EXISTS inspection_audit_logs(
          id TEXT PRIMARY KEY, action TEXT NOT NULL, company_id TEXT, company_name TEXT,
          actor TEXT, payload TEXT, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_audit ON inspection_audit_logs(created_at);
        CREATE TABLE IF NOT EXISTS inspection_api_events(
          id TEXT PRIMARY KEY, direction TEXT NOT NULL, event TEXT NOT NULL, entity_type TEXT, entity_id TEXT,
          payload TEXT, idempotency_key TEXT UNIQUE, received_at TEXT, status TEXT NOT NULL DEFAULT 'received',
          error TEXT, created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS inspection_inbox_events(
          id TEXT PRIMARY KEY, event TEXT NOT NULL, source TEXT, payload TEXT, processed INTEGER NOT NULL DEFAULT 0,
          processed_at TEXT, created_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS inspection_outbox_events(
          id TEXT PRIMARY KEY, event TEXT NOT NULL, entity_type TEXT, entity_id TEXT, payload TEXT,
          idempotency_key TEXT UNIQUE, delivered INTEGER NOT NULL DEFAULT 0, delivered_at TEXT,
          attempts INTEGER NOT NULL DEFAULT 0, last_error TEXT, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_outbox ON inspection_outbox_events(delivered, created_at);
        CREATE TABLE IF NOT EXISTS inspection_job_queue(
          id TEXT PRIMARY KEY, job_type TEXT NOT NULL, payload TEXT, run_at TEXT,
          status TEXT NOT NULL DEFAULT 'pending', attempts INTEGER NOT NULL DEFAULT 0,
          last_error TEXT, locked_at TEXT, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_job ON inspection_job_queue(status, run_at);
        CREATE TABLE IF NOT EXISTS inspection_settings(
          key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT, updated_by TEXT);
      `);
      this.db.prepare("INSERT OR IGNORE INTO inspection_settings VALUES('defaults.report_language','tr',datetime('now'),'seed')").run();
      this.db.prepare("INSERT OR IGNORE INTO inspection_settings VALUES('defaults.priority','normal',datetime('now'),'seed')").run();
      this.db.prepare("INSERT OR IGNORE INTO inspection_settings VALUES('onboarding.self_registration','off',datetime('now'),'seed')").run();
      this.db.prepare("INSERT OR IGNORE INTO schema_migrations VALUES(1, datetime('now'))").run();
      // Faz 3 / v2 — immutable şablon sürümleri ve transaction içi yıllık talep sayacı.
      // Mevcut iş tabloları/veriler değişmez; tekrar boot idempotenttir.
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS inspection_checklist_templates(
          id TEXT PRIMARY KEY, name TEXT NOT NULL, version INTEGER NOT NULL,
          items_json TEXT NOT NULL, created_by TEXT NOT NULL, created_at TEXT NOT NULL,
          UNIQUE(name, version));
        CREATE TABLE IF NOT EXISTS inspection_number_sequences(
          sequence_key TEXT PRIMARY KEY, next_value INTEGER NOT NULL);
        CREATE UNIQUE INDEX IF NOT EXISTS idx_insp_assignment_unique
          ON inspection_request_assignments(request_id, company_id);
        CREATE UNIQUE INDEX IF NOT EXISTS idx_insp_request_template_unique
          ON inspection_request_checklists(request_id, template_id);
        INSERT OR IGNORE INTO schema_migrations VALUES(2, datetime('now'));
      `);
      // Faz 4 / v3: minor-unit kalemler, optimistic locking, değişmez gönderi sürümleri.
      const hadQuoteUnitPrice = (this.db.prepare('PRAGMA table_info(inspection_quote_items)').all() as { name: string }[]).some(c => c.name === 'unit_price');
      this.ensureColumn('inspection_quotes','edit_version','edit_version INTEGER NOT NULL DEFAULT 0');
      this.ensureColumn('inspection_quotes','revision_due_date','revision_due_date TEXT');
      this.ensureColumn('inspection_quotes','revision_reason','revision_reason TEXT');
      this.ensureColumn('inspection_quote_items','fee_type',"fee_type TEXT NOT NULL DEFAULT 'service'");
      this.ensureColumn('inspection_quote_items','quantity','quantity INTEGER NOT NULL DEFAULT 1');
      this.ensureColumn('inspection_quote_items','unit_price','unit_price INTEGER NOT NULL DEFAULT 0');
      if (!hadQuoteUnitPrice) this.db.exec('UPDATE inspection_quote_items SET unit_price=amount');
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS inspection_quote_history(
          id TEXT PRIMARY KEY, quote_id TEXT NOT NULL REFERENCES inspection_quotes(id) ON DELETE CASCADE,
          action TEXT NOT NULL, note TEXT NOT NULL, visibility TEXT NOT NULL,
          actor TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE UNIQUE INDEX IF NOT EXISTS idx_insp_quote_company ON inspection_quotes(request_id,company_id);
        CREATE UNIQUE INDEX IF NOT EXISTS idx_insp_quote_revision ON inspection_quote_versions(quote_id,revision);
        CREATE UNIQUE INDEX IF NOT EXISTS idx_insp_quote_selection ON inspection_quotes(request_id) WHERE status='selected';
        INSERT OR IGNORE INTO schema_migrations VALUES(3, datetime('now'));
      `);
      // Faz 5 / v4: mevcut iskeleti silmeden iş emri ve operasyon yönetimi.
      this.ensureColumn('inspection_work_orders','edit_version','edit_version INTEGER NOT NULL DEFAULT 0');
      this.ensureColumn('inspection_work_orders','request_snapshot',"request_snapshot TEXT NOT NULL DEFAULT '{}'");
      this.ensureColumn('inspection_work_orders','quote_snapshot','quote_snapshot TEXT');
      this.ensureColumn('inspection_work_orders','quote_revision','quote_revision INTEGER');
      this.ensureColumn('inspection_work_orders','assigned_at','assigned_at TEXT');
      this.ensureColumn('inspection_work_order_personnel','user_id','user_id TEXT');
      this.ensureColumn('inspection_work_order_status_history','action',"action TEXT NOT NULL DEFAULT ''");
      this.ensureColumn('inspection_operations','starts_at','starts_at TEXT');
      this.ensureColumn('inspection_operations','ends_at','ends_at TEXT');
      this.ensureColumn('inspection_operations','lead_personnel_id','lead_personnel_id TEXT REFERENCES inspection_work_order_personnel(id)');
      this.ensureColumn('inspection_operations','actual_started_at','actual_started_at TEXT');
      this.ensureColumn('inspection_operations','actual_ended_at','actual_ended_at TEXT');
      this.db.exec(`
        CREATE UNIQUE INDEX IF NOT EXISTS idx_insp_wo_live_request ON inspection_work_orders(request_id)
          WHERE deleted_at IS NULL AND status NOT IN ('cancelled','declined');
        CREATE UNIQUE INDEX IF NOT EXISTS idx_insp_wo_active_person ON inspection_work_order_personnel(work_order_id,user_id)
          WHERE removed_at IS NULL AND user_id IS NOT NULL;
        CREATE INDEX IF NOT EXISTS idx_insp_wo_person_user ON inspection_work_order_personnel(user_id,work_order_id);
        CREATE INDEX IF NOT EXISTS idx_insp_op_schedule ON inspection_operations(starts_at,ends_at,status);
        INSERT OR IGNORE INTO schema_migrations VALUES(4, datetime('now'));
      `);
      // Faz 6 / v5: saha gözlemi, izlenebilir düzeltme, özel medya ve istisna kayıtları.
      this.ensureColumn('inspection_operations','checklist_initialized','checklist_initialized INTEGER NOT NULL DEFAULT 0');
      this.ensureColumn('inspection_operation_checklists','source_key','source_key TEXT');
      this.ensureColumn('inspection_operation_checklists','template_name','template_name TEXT');
      this.ensureColumn('inspection_operation_checklists','revision','revision INTEGER NOT NULL DEFAULT 0');
      this.ensureColumn('inspection_operation_measurements','checklist_item_id','checklist_item_id TEXT REFERENCES inspection_operation_checklists(id)');
      this.ensureColumn('inspection_operation_measurements','note','note TEXT');
      this.ensureColumn('inspection_operation_measurements','replaces_id','replaces_id TEXT REFERENCES inspection_operation_measurements(id)');
      for (const table of ['inspection_operation_measurements','inspection_media']) {
        this.ensureColumn(table,'voided_at','voided_at TEXT');
        this.ensureColumn(table,'voided_by','voided_by TEXT');
        this.ensureColumn(table,'void_reason','void_reason TEXT');
      }
      this.ensureColumn('inspection_media','checklist_item_id','checklist_item_id TEXT REFERENCES inspection_operation_checklists(id)');
      this.ensureColumn('inspection_media','sha256','sha256 TEXT');
      this.db.exec(`
        CREATE UNIQUE INDEX IF NOT EXISTS idx_insp_field_source ON inspection_operation_checklists(operation_id,source_key) WHERE source_key IS NOT NULL;
        CREATE INDEX IF NOT EXISTS idx_insp_field_measure ON inspection_operation_measurements(operation_id,created_at);
        CREATE INDEX IF NOT EXISTS idx_insp_field_media ON inspection_media(operation_id,created_at);
        CREATE TABLE IF NOT EXISTS inspection_field_revisions(
          id TEXT PRIMARY KEY, operation_id TEXT NOT NULL REFERENCES inspection_operations(id) ON DELETE CASCADE,
          entity_type TEXT NOT NULL, entity_id TEXT NOT NULL, action TEXT NOT NULL, snapshot TEXT NOT NULL,
          reason TEXT NOT NULL, actor TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_field_revision ON inspection_field_revisions(operation_id,created_at);
        CREATE TABLE IF NOT EXISTS inspection_operation_issues(
          id TEXT PRIMARY KEY, work_order_id TEXT NOT NULL REFERENCES inspection_work_orders(id) ON DELETE CASCADE,
          operation_id TEXT NOT NULL REFERENCES inspection_operations(id) ON DELETE CASCADE,
          type TEXT NOT NULL, severity TEXT NOT NULL, blocking INTEGER NOT NULL,
          title TEXT NOT NULL, description TEXT NOT NULL, observed_at TEXT NOT NULL, expected_resume_at TEXT,
          status TEXT NOT NULL DEFAULT 'open', opened_by TEXT NOT NULL,
          acknowledged_by TEXT, acknowledged_at TEXT, resolution TEXT, resolved_by TEXT, resolved_at TEXT,
          created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_field_issue ON inspection_operation_issues(operation_id,status,blocking);
        INSERT OR IGNORE INTO schema_migrations VALUES(5, datetime('now'));
      `);
    }
    if (this.role === 'inspection') {
      // FAZ 7: additive; legacy rows stay explicitly unmanaged, no invented custody/results.
      const columns: Record<string, Record<string,string>> = {
        inspection_samples: {managed_v6:'INTEGER NOT NULL DEFAULT 0',operation_id:'TEXT REFERENCES inspection_operations(id)',quantity_text:'TEXT',custodian:'TEXT',custodian_user_id:'TEXT',last_event_at:'TEXT',pending_transfer_id:'TEXT',integrity_hold:'INTEGER NOT NULL DEFAULT 0',void_reason:'TEXT'},
        inspection_sample_transfers: {replacement_seal_no:'TEXT',dispatch_id:'TEXT REFERENCES inspection_sample_transfers(id)',receiver_user_id:'TEXT',receipt_ref:'TEXT',seal_condition:'TEXT',external_attestation:'INTEGER NOT NULL DEFAULT 0'},
        inspection_laboratory_tests: {managed_v6:'INTEGER NOT NULL DEFAULT 0',accreditation_reference:'TEXT',review_note:'TEXT',reviewed_by:'TEXT',reviewed_at:'TEXT'},
        inspection_laboratory_results: {reported_at:'TEXT',recorded_by:'TEXT',replaces_id:'TEXT REFERENCES inspection_laboratory_results(id)',superseded_by:'TEXT',voided_at:'TEXT',void_reason:'TEXT'},
        inspection_findings: {managed_v6:'INTEGER NOT NULL DEFAULT 0',sample_id:'TEXT REFERENCES inspection_samples(id)',test_id:'TEXT REFERENCES inspection_laboratory_tests(id)',measurement_id:'TEXT REFERENCES inspection_operation_measurements(id)',issue_id:'TEXT REFERENCES inspection_operation_issues(id)',blocking:'INTEGER NOT NULL DEFAULT 0',quality_cycle:'INTEGER NOT NULL DEFAULT 1',closed_at:'TEXT',closed_by:'TEXT',closure_note:'TEXT'},
        inspection_corrective_actions: {quality_cycle:'INTEGER NOT NULL DEFAULT 1',root_cause:'TEXT',submitted_at:'TEXT',review_note:'TEXT',updated_at:'TEXT'},
      };
      for (const [table, defs] of Object.entries(columns)) for (const [name, def] of Object.entries(defs)) this.ensureColumn(table,name,`${name} ${def}`);
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS inspection_quality_history(
          id TEXT PRIMARY KEY, work_order_id TEXT NOT NULL REFERENCES inspection_work_orders(id) ON DELETE CASCADE,
          entity_type TEXT NOT NULL, entity_id TEXT NOT NULL, action TEXT NOT NULL, snapshot TEXT NOT NULL,
          reason TEXT NOT NULL, actor_id TEXT NOT NULL, actor TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_quality_history ON inspection_quality_history(work_order_id,created_at);
        CREATE TABLE IF NOT EXISTS inspection_quality_files(
          id TEXT PRIMARY KEY, work_order_id TEXT NOT NULL REFERENCES inspection_work_orders(id) ON DELETE CASCADE,
          entity_type TEXT NOT NULL, entity_id TEXT NOT NULL, title TEXT NOT NULL, file_name TEXT NOT NULL,
          file_ref TEXT NOT NULL, mime_type TEXT NOT NULL, file_size INTEGER NOT NULL, sha256 TEXT NOT NULL,
          uploaded_by TEXT NOT NULL, created_at TEXT NOT NULL, voided_at TEXT, void_reason TEXT);
        CREATE INDEX IF NOT EXISTS idx_insp_quality_files ON inspection_quality_files(work_order_id,entity_type,entity_id);
        CREATE INDEX IF NOT EXISTS idx_insp_samples_wo ON inspection_samples(work_order_id,created_at);
        CREATE INDEX IF NOT EXISTS idx_insp_findings_quality ON inspection_findings(work_order_id,blocking,status);
        CREATE INDEX IF NOT EXISTS idx_insp_transfers_sample ON inspection_sample_transfers(sample_id,created_at);
        CREATE INDEX IF NOT EXISTS idx_insp_tests_sample ON inspection_laboratory_tests(sample_id,created_at);
        INSERT OR IGNORE INTO schema_migrations VALUES(6, datetime('now'));
      `);
    }
    if (this.role === 'inspection') {
      // FAZ 8 / v7: legacy reports are not backfilled with invented versions/approvals.
      const columns: Record<string, Record<string,string>> = {
        inspection_reports: {managed_v7:'INTEGER NOT NULL DEFAULT 0',edit_version:'INTEGER NOT NULL DEFAULT 0',title:'TEXT',scope_summary:'TEXT',methodology:'TEXT',observations:'TEXT',standards:'TEXT',equipment:'TEXT',report_language:"TEXT NOT NULL DEFAULT 'tr'",prepared_by:'TEXT',prepared_by_id:'TEXT',submitted_by_id:'TEXT',revision_reason:'TEXT',revision_due_date:'TEXT',test_only:'INTEGER NOT NULL DEFAULT 0'},
        inspection_report_versions: {managed_v7:'INTEGER NOT NULL DEFAULT 0',content_sha256:'TEXT',source_sha256:'TEXT',submitted_by_id:'TEXT',test_only:'INTEGER NOT NULL DEFAULT 0'},
        inspection_report_approvals: {report_version:'INTEGER',actor_id:'TEXT',metadata:"TEXT NOT NULL DEFAULT '{}'"},
      };
      for (const [table,defs] of Object.entries(columns)) for (const [name,def] of Object.entries(defs)) this.ensureColumn(table,name,`${name} ${def}`);
      this.db.exec(`
        CREATE UNIQUE INDEX IF NOT EXISTS idx_insp_report_live ON inspection_reports(work_order_id) WHERE managed_v7=1 AND deleted_at IS NULL;
        CREATE UNIQUE INDEX IF NOT EXISTS idx_insp_report_version ON inspection_report_versions(report_id,version) WHERE managed_v7=1;
        CREATE TABLE IF NOT EXISTS inspection_report_documents(
          id TEXT PRIMARY KEY, report_id TEXT NOT NULL REFERENCES inspection_reports(id) ON DELETE CASCADE,
          version_id TEXT NOT NULL REFERENCES inspection_report_versions(id) ON DELETE CASCADE,
          kind TEXT NOT NULL CHECK(kind IN ('submitted','approved')), content BLOB NOT NULL,
          sha256 TEXT NOT NULL, file_size INTEGER NOT NULL, created_by TEXT NOT NULL, created_at TEXT NOT NULL,
          invalidated_at TEXT, invalidation_reason TEXT, UNIQUE(version_id,kind));
        CREATE INDEX IF NOT EXISTS idx_insp_report_document ON inspection_report_documents(report_id,version_id);
        CREATE TRIGGER IF NOT EXISTS insp_report_version_immutable BEFORE UPDATE ON inspection_report_versions
          WHEN OLD.managed_v7=1 BEGIN SELECT RAISE(ABORT,'Submitted report versions are immutable'); END;
        CREATE TRIGGER IF NOT EXISTS insp_report_pdf_immutable BEFORE UPDATE OF content,sha256,file_size,report_id,version_id,kind,created_at,created_by ON inspection_report_documents
          BEGIN SELECT RAISE(ABORT,'Report PDF content is immutable'); END;
        INSERT OR IGNORE INTO schema_migrations VALUES(7,datetime('now'));
      `);
    }
    if (this.role === 'inspection') {
      // Phase 9: additive operational follow-up. Never fabricates a domain decision.
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS inspection_tracking_tasks(
          id TEXT PRIMARY KEY, work_order_id TEXT NOT NULL REFERENCES inspection_work_orders(id) ON DELETE CASCADE,
          owner_side TEXT NOT NULL CHECK(owner_side IN ('internal','company')),
          title TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', priority TEXT NOT NULL DEFAULT 'normal' CHECK(priority IN ('normal','high','urgent')),
          status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','in_progress','done','cancelled')),
          due_at TEXT NOT NULL, assignee_id TEXT, assignee_name TEXT,
          edit_version INTEGER NOT NULL DEFAULT 0, test_only INTEGER NOT NULL DEFAULT 0,
          created_by TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL, completed_at TEXT);
        CREATE INDEX IF NOT EXISTS idx_insp_tracking_task ON inspection_tracking_tasks(work_order_id,owner_side,status,due_at);
        CREATE TABLE IF NOT EXISTS inspection_tracking_events(
          id TEXT PRIMARY KEY, work_order_id TEXT NOT NULL REFERENCES inspection_work_orders(id) ON DELETE CASCADE,
          task_id TEXT NOT NULL REFERENCES inspection_tracking_tasks(id) ON DELETE CASCADE,
          owner_side TEXT NOT NULL, action TEXT NOT NULL, note TEXT NOT NULL,
          actor TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_tracking_event ON inspection_tracking_events(work_order_id,created_at);
        CREATE TRIGGER IF NOT EXISTS insp_tracking_event_immutable BEFORE UPDATE ON inspection_tracking_events
          BEGIN SELECT RAISE(ABORT,'Task history is immutable'); END;
        CREATE INDEX IF NOT EXISTS idx_insp_notification_entity ON inspection_notifications(entity_type,entity_id,audience,created_at);
        CREATE TABLE IF NOT EXISTS inspection_notification_reads(
          notification_id TEXT NOT NULL REFERENCES inspection_notifications(id) ON DELETE CASCADE,
          user_id TEXT NOT NULL, read_at TEXT NOT NULL, PRIMARY KEY(notification_id,user_id));
        INSERT OR IGNORE INTO schema_migrations VALUES(8,datetime('now'));
      `);
    }
    if (this.role === 'inspection') {
      // Phase 10: isolated integration ledger. Legacy domain outbox is not marked
      // delivered by a TEST ONLY mock adapter. No other portal DB is attached.
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS inspection_integration_inbox(
          id TEXT PRIMARY KEY, source TEXT NOT NULL, event_id TEXT NOT NULL, idempotency_key TEXT NOT NULL,
          aggregate_id TEXT NOT NULL, sequence INTEGER NOT NULL, envelope TEXT NOT NULL, content_sha256 TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'received' CHECK(status IN ('received','applied','rejected')),
          request_id TEXT REFERENCES inspection_requests(id), edit_version INTEGER NOT NULL DEFAULT 0,
          test_only INTEGER NOT NULL, received_at TEXT NOT NULL, decided_at TEXT, decided_by TEXT,
          UNIQUE(source,event_id), UNIQUE(source,idempotency_key), UNIQUE(source,aggregate_id,sequence));
        CREATE TABLE IF NOT EXISTS inspection_integration_mappings(
          id TEXT PRIMARY KEY, source TEXT NOT NULL, external_id TEXT NOT NULL, local_request_id TEXT NOT NULL REFERENCES inspection_requests(id),
          inbox_id TEXT NOT NULL REFERENCES inspection_integration_inbox(id), created_at TEXT NOT NULL,
          UNIQUE(source,external_id), UNIQUE(inbox_id));
        CREATE TABLE IF NOT EXISTS inspection_integration_outbox(
          id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK(kind IN ('request','quote','work_order','operation','report')),
          entity_id TEXT NOT NULL, company_id TEXT, request_id TEXT REFERENCES inspection_requests(id),
          work_order_id TEXT REFERENCES inspection_work_orders(id), source_event_id TEXT REFERENCES inspection_outbox_events(id),
          envelope TEXT NOT NULL, content_sha256 TEXT NOT NULL, idempotency_key TEXT NOT NULL UNIQUE,
          status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','in_flight','retry','delivered_mock','dead_letter','cancelled')),
          attempts INTEGER NOT NULL DEFAULT 0, cycle_attempts INTEGER NOT NULL DEFAULT 0, next_attempt_at TEXT NOT NULL,
          lease_until TEXT, lease_token TEXT, last_error TEXT, receipt_id TEXT,
          scenario TEXT NOT NULL DEFAULT 'success' CHECK(scenario IN ('success','retry_once','reject','ack_lost_once')),
          test_only INTEGER NOT NULL, edit_version INTEGER NOT NULL DEFAULT 0, created_by TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
          UNIQUE(kind,entity_id,content_sha256));
        CREATE TABLE IF NOT EXISTS inspection_integration_keys(
          idempotency_key TEXT PRIMARY KEY, outbox_id TEXT NOT NULL REFERENCES inspection_integration_outbox(id) ON DELETE CASCADE,
          request_sha256 TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS idx_insp_integration_queue ON inspection_integration_outbox(status,next_attempt_at,created_at);
        CREATE INDEX IF NOT EXISTS idx_insp_integration_scope ON inspection_integration_outbox(company_id,work_order_id,request_id);
        CREATE TABLE IF NOT EXISTS inspection_integration_attempts(
          id TEXT PRIMARY KEY, outbox_id TEXT NOT NULL REFERENCES inspection_integration_outbox(id) ON DELETE CASCADE,
          attempt INTEGER NOT NULL, lease_token TEXT NOT NULL, started_at TEXT NOT NULL, finished_at TEXT, outcome TEXT, error_code TEXT,
          UNIQUE(outbox_id,attempt));
        CREATE TABLE IF NOT EXISTS inspection_integration_mock_receipts(
          id TEXT PRIMARY KEY, outbox_id TEXT NOT NULL UNIQUE REFERENCES inspection_integration_outbox(id) ON DELETE CASCADE,
          content_sha256 TEXT NOT NULL, received_at TEXT NOT NULL, test_only INTEGER NOT NULL CHECK(test_only=1));
        CREATE TABLE IF NOT EXISTS inspection_integration_history(
          id TEXT PRIMARY KEY, inbox_id TEXT REFERENCES inspection_integration_inbox(id) ON DELETE CASCADE,
          outbox_id TEXT REFERENCES inspection_integration_outbox(id) ON DELETE CASCADE,
          action TEXT NOT NULL, actor TEXT NOT NULL, note TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE TRIGGER IF NOT EXISTS insp_integration_outbox_immutable BEFORE UPDATE OF kind,entity_id,company_id,request_id,work_order_id,source_event_id,envelope,content_sha256,idempotency_key,scenario,test_only,created_by,created_at ON inspection_integration_outbox
          BEGIN SELECT RAISE(ABORT,'Integration envelope is immutable'); END;
        CREATE TRIGGER IF NOT EXISTS insp_integration_inbox_immutable BEFORE UPDATE OF source,event_id,idempotency_key,aggregate_id,sequence,envelope,content_sha256,test_only,received_at ON inspection_integration_inbox
          BEGIN SELECT RAISE(ABORT,'Integration inbox content is immutable'); END;
        CREATE TRIGGER IF NOT EXISTS insp_integration_history_immutable BEFORE UPDATE ON inspection_integration_history
          BEGIN SELECT RAISE(ABORT,'Integration history is immutable'); END;
        INSERT OR IGNORE INTO schema_migrations VALUES(9,datetime('now'));
      `);
    }
    if (this.role === 'uretici' || this.role === 'hizmet') {
      // İş portalı çekirdek şeması (P0 iskelet — Talep 28): sector'lu companies + records(audit).
      // Sektör-bazlı iş tabloları P1/P2 göçleriyle eklenir (her DB kendi schema_migrations'ını tutar).
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS companies(id TEXT PRIMARY KEY, name TEXT NOT NULL, tax_id TEXT, country TEXT, currency TEXT NOT NULL DEFAULT 'USD', sector TEXT NOT NULL, created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT);
        CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY, collection TEXT NOT NULL, owner TEXT NOT NULL, payload TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS records_collection ON records(collection,owner,created_at);
        INSERT OR IGNORE INTO schema_migrations VALUES(1,datetime('now'));
      `);
      if (this.role === 'uretici') {
        this.ensureColumn('companies', 'industry_sectors', 'industry_sectors TEXT');
        this.ensureColumn('companies', 'legal_name', 'legal_name TEXT');
        this.ensureColumn('companies', 'city', 'city TEXT');
        this.ensureColumn('companies', 'product_groups', 'product_groups TEXT');
        this.ensureColumn('companies', 'contact_person', 'contact_person TEXT');
        this.ensureColumn('companies', 'email', 'email TEXT');
        this.ensureColumn('companies', 'phone', 'phone TEXT');
        this.ensureColumn('companies', 'swift', 'swift TEXT');
        this.ensureColumn('companies', 'bank_info', 'bank_info TEXT');
        this.ensureColumn('companies', 'certificates', 'certificates TEXT');
      }
      // v2 — Manufacturer Portal FAZ 1 altyapısı (Master Prompt V1.0 / P1.1):
      // profil + fabrikalar + hatlar + kapasite tarihi + belge kasası + sertifika
      // süre olayları + modül bazlı RBAC matrisi. Alan bazlı DOĞRULAMA endpoint'te.
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS manufacturer_profiles(
          id TEXT PRIMARY KEY, company_id TEXT UNIQUE NOT NULL,
          brand_name TEXT, city TEXT, address TEXT, website TEXT,
          founded_year INTEGER, trade_registry_no TEXT, company_type TEXT,
          main_sector TEXT, sub_sectors TEXT, export_countries TEXT,
          export_experience TEXT, employee_count INTEGER, facility_count INTEGER,
          monthly_capacity_note TEXT, presentation TEXT,
          status TEXT NOT NULL DEFAULT 'taslak',
          updated_by TEXT, created_at TEXT NOT NULL, updated_at TEXT
        );
        CREATE TABLE IF NOT EXISTS manufacturer_factories(
          id TEXT PRIMARY KEY, company_id TEXT NOT NULL,
          name TEXT NOT NULL, country TEXT, city TEXT, address TEXT,
          production_area_m2 INTEGER, product_groups TEXT,
          monthly_capacity INTEGER, annual_capacity INTEGER, capacity_unit TEXT DEFAULT 'adet',
          shift_count INTEGER, working_calendar TEXT, maintenance_note TEXT,
          created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_factories_company ON manufacturer_factories(company_id);
        CREATE TABLE IF NOT EXISTS factory_production_lines(
          id TEXT PRIMARY KEY, factory_id TEXT NOT NULL REFERENCES manufacturer_factories(id) ON DELETE CASCADE,
          name TEXT NOT NULL, product_groups TEXT, monthly_capacity INTEGER,
          status TEXT DEFAULT 'aktif', created_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_lines_factory ON factory_production_lines(factory_id);
        CREATE TABLE IF NOT EXISTS capacity_history(
          id TEXT PRIMARY KEY, company_id TEXT NOT NULL, factory_id TEXT,
          monthly_capacity INTEGER, annual_capacity INTEGER, note TEXT,
          changed_by TEXT, created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS manufacturer_documents(
          id TEXT PRIMARY KEY, company_id TEXT NOT NULL,
          category TEXT NOT NULL, title TEXT NOT NULL, doc_no TEXT,
          issue_date TEXT, expiry_date TEXT,
          file_path TEXT, file_name TEXT, mime_type TEXT, file_size INTEGER,
          version_no INTEGER NOT NULL DEFAULT 1,
          status TEXT NOT NULL DEFAULT 'yuklendi',
          uploaded_by TEXT, verified_by TEXT, verified_at TEXT,
          created_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_docs_company ON manufacturer_documents(company_id);
        CREATE TABLE IF NOT EXISTS document_versions(
          id TEXT PRIMARY KEY, document_id TEXT NOT NULL REFERENCES manufacturer_documents(id) ON DELETE CASCADE,
          version_no INTEGER NOT NULL, file_path TEXT, file_name TEXT, mime_type TEXT, file_size INTEGER,
          note TEXT, uploaded_by TEXT, created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS certificate_expiry_events(
          id TEXT PRIMARY KEY, document_id TEXT NOT NULL REFERENCES manufacturer_documents(id) ON DELETE CASCADE,
          company_id TEXT NOT NULL, kind TEXT NOT NULL, due_date TEXT NOT NULL,
          notified_at TEXT, created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS role_permissions(
          id TEXT PRIMARY KEY, role TEXT NOT NULL, module TEXT NOT NULL,
          can_view INTEGER NOT NULL DEFAULT 0, can_edit INTEGER NOT NULL DEFAULT 0,
          UNIQUE(role, module)
        );
        INSERT OR IGNORE INTO schema_migrations VALUES(2,datetime('now'));
      `);
      // v3 — Manufacturer Portal FAZ 2 (P1.2): iletişim alanları + 25 kriter fabrika denetimi.
      // SQLite'ta ADD COLUMN IF NOT EXISTS yok → kolon kontrolüyle ALTER.
      const profileCols = this.db.prepare('PRAGMA table_info(manufacturer_profiles)').all() as { name: string }[];
      for (const [col, def] of [['contact_name', 'TEXT'], ['contact_email', 'TEXT'], ['contact_phone', 'TEXT']] as const) {
        if (!profileCols.some(c => c.name === col)) this.db.exec(`ALTER TABLE manufacturer_profiles ADD COLUMN ${col} ${def};`);
      }
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS factory_audits(
          id TEXT PRIMARY KEY, company_id TEXT NOT NULL, factory_id TEXT,
          audit_date TEXT NOT NULL, performed_by TEXT NOT NULL,
          total_score REAL NOT NULL DEFAULT 0, max_score REAL NOT NULL DEFAULT 25,
          status TEXT NOT NULL DEFAULT 'tamamlandi', note TEXT,
          created_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_audits_company ON factory_audits(company_id);
        CREATE TABLE IF NOT EXISTS factory_audit_items(
          id TEXT PRIMARY KEY, audit_id TEXT NOT NULL REFERENCES factory_audits(id) ON DELETE CASCADE,
          criterion_no INTEGER NOT NULL, category TEXT NOT NULL, question TEXT NOT NULL,
          result TEXT NOT NULL, note TEXT, created_at TEXT NOT NULL,
          UNIQUE(audit_id, criterion_no)
        );
        CREATE INDEX IF NOT EXISTS idx_audit_items_audit ON factory_audit_items(audit_id);
        INSERT OR IGNORE INTO schema_migrations VALUES(3,datetime('now'));
      `);
      // v4 — Manufacturer Portal FAZ 3 (P1.3): ürün kartı + versiyonlama +
      // admin yönetimli kategoriler + kapasite planı (plan/gerçekleşen + kullanım).
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS product_categories(
          id TEXT PRIMARY KEY, name TEXT NOT NULL UNIQUE,
          sort_order INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1,
          created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS manufacturer_products(
          id TEXT PRIMARY KEY, company_id TEXT NOT NULL,
          code TEXT, name TEXT NOT NULL, category_id TEXT,
          hs_code TEXT, description TEXT,
          unit TEXT DEFAULT 'adet', moq_quantity REAL, moq_note TEXT,
          lead_time_days INTEGER, price_min REAL, price_max REAL, price_currency TEXT,
          specs TEXT,
          status TEXT NOT NULL DEFAULT 'taslak', status_note TEXT,
          version_no INTEGER NOT NULL DEFAULT 1,
          published_by TEXT, published_at TEXT,
          created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_products_company ON manufacturer_products(company_id);
        CREATE TABLE IF NOT EXISTS product_versions(
          id TEXT PRIMARY KEY, product_id TEXT NOT NULL REFERENCES manufacturer_products(id) ON DELETE CASCADE,
          version_no INTEGER NOT NULL, payload TEXT NOT NULL,
          changed_by TEXT, created_at TEXT NOT NULL,
          UNIQUE(product_id, version_no)
        );
        CREATE INDEX IF NOT EXISTS idx_product_versions_product ON product_versions(product_id);
        CREATE TABLE IF NOT EXISTS capacity_plans(
          id TEXT PRIMARY KEY, company_id TEXT NOT NULL,
          factory_id TEXT NOT NULL REFERENCES manufacturer_factories(id) ON DELETE CASCADE,
          period TEXT NOT NULL, planned_monthly REAL, actual_monthly REAL,
          note TEXT, created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT,
          UNIQUE(factory_id, period)
        );
        CREATE INDEX IF NOT EXISTS idx_capacity_plans_company ON capacity_plans(company_id);
        INSERT OR IGNORE INTO schema_migrations VALUES(4,datetime('now'));
      `);
      // varsayılan ürün kategorileri — admin yönetimli (ad UNIQUE; yeniden seed etmez)
      const DEFAULT_PRODUCT_CATEGORIES = ['Tekstil / Hazır Giyim', 'Gıda ve Tarım Ürünleri', 'Makine ve Yedek Parça', 'Mobilya ve Ağaç Ürünleri', 'İnşaat Malzemeleri', 'Kimya ve Plastik', 'Elektrik ve Elektronik', 'Ambalaj ve Baskı', 'Otomotiv Yan Sanayi', 'Diğer'];
      for (const [i, catName] of DEFAULT_PRODUCT_CATEGORIES.entries()) {
        this.db.prepare('INSERT OR IGNORE INTO product_categories(id,name,sort_order,active,created_at) VALUES(?,?,?,?,?)')
          .run(randomUUID(), catName, i, 1, new Date().toISOString());
      }
      // v5 — Manufacturer Portal FAZ 4 (P1.4): RFQ (EXM-RFQ) + teklif versiyonlama.
      // ALICI KİMLİĞİ (buyer_*) ASLA üreticiye dönmez — yalnız admin görünümü (Master kuralı).
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS rfqs(
          id TEXT PRIMARY KEY, rfq_no TEXT UNIQUE,
          title TEXT NOT NULL, category_id TEXT, sector TEXT, description TEXT,
          quantity REAL, quantity_unit TEXT, target_price REAL, target_currency TEXT,
          delivery_country TEXT, delivery_city TEXT, deadline TEXT, incoterm TEXT,
          buyer_name TEXT, buyer_contact TEXT, buyer_email TEXT, buyer_phone TEXT, buyer_ref TEXT,
          internal_note TEXT,
          status TEXT NOT NULL DEFAULT 'taslak', winner_quote_id TEXT,
          created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_rfqs_status ON rfqs(status);
        CREATE TABLE IF NOT EXISTS rfq_assignments(
          id TEXT PRIMARY KEY, rfq_id TEXT NOT NULL REFERENCES rfqs(id) ON DELETE CASCADE,
          company_id TEXT NOT NULL, note TEXT, status TEXT NOT NULL DEFAULT 'acik',
          assigned_by TEXT, created_at TEXT NOT NULL,
          UNIQUE(rfq_id, company_id)
        );
        CREATE INDEX IF NOT EXISTS idx_rfq_assignments_company ON rfq_assignments(company_id);
        CREATE TABLE IF NOT EXISTS quotes(
          id TEXT PRIMARY KEY, quote_no TEXT UNIQUE,
          rfq_id TEXT NOT NULL REFERENCES rfqs(id) ON DELETE CASCADE,
          company_id TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'gonderildi',
          price REAL, currency TEXT, lead_time_days INTEGER, valid_until TEXT, note TEXT,
          version_no INTEGER NOT NULL DEFAULT 1,
          decided_by TEXT, decided_at TEXT, decision_note TEXT,
          created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT,
          UNIQUE(rfq_id, company_id)
        );
        CREATE INDEX IF NOT EXISTS idx_quotes_company ON quotes(company_id);
        CREATE TABLE IF NOT EXISTS quote_versions(
          id TEXT PRIMARY KEY, quote_id TEXT NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
          version_no INTEGER NOT NULL, payload TEXT NOT NULL,
          changed_by TEXT, created_at TEXT NOT NULL,
          UNIQUE(quote_id, version_no)
        );
        CREATE INDEX IF NOT EXISTS idx_quote_versions_quote ON quote_versions(quote_id);
        INSERT OR IGNORE INTO schema_migrations VALUES(5,datetime('now'));
      `);
      // v6 — Manufacturer Portal FAZ 5 (P1.5): EXM-PO + 12 aşamalı WIP + numune +
      // integration_events (idempotency — çift kayıt riskine karşı, Master kuralı).
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS purchase_orders(
          id TEXT PRIMARY KEY, po_no TEXT UNIQUE,
          quote_id TEXT REFERENCES quotes(id), rfq_id TEXT,
          company_id TEXT NOT NULL,
          title TEXT NOT NULL, description TEXT,
          quantity REAL, quantity_unit TEXT, unit_price REAL, currency TEXT, total_amount REAL,
          incoterm TEXT, delivery_country TEXT, delivery_city TEXT,
          order_date TEXT NOT NULL, planned_delivery_date TEXT, revised_delivery_date TEXT,
          status TEXT NOT NULL DEFAULT 'gonderildi',
          delay_note TEXT, delay_reported_by TEXT, delay_reported_at TEXT,
          accepted_by TEXT, accepted_at TEXT, producer_note TEXT,
          decided_by TEXT, decided_at TEXT, decision_note TEXT,
          internal_note TEXT,
          created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_pos_company ON purchase_orders(company_id);
        CREATE TABLE IF NOT EXISTS po_items(
          id TEXT PRIMARY KEY, po_id TEXT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
          product_id TEXT, name TEXT NOT NULL, quantity REAL, unit TEXT, unit_price REAL, specs TEXT,
          created_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_po_items_po ON po_items(po_id);
        CREATE TABLE IF NOT EXISTS po_stages(
          id TEXT PRIMARY KEY, po_id TEXT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
          stage_no INTEGER NOT NULL, name TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'beklemede',
          planned_date TEXT, started_at TEXT, completed_at TEXT, note TEXT, updated_by TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          UNIQUE(po_id, stage_no)
        );
        CREATE INDEX IF NOT EXISTS idx_po_stages_po ON po_stages(po_id);
        CREATE TABLE IF NOT EXISTS samples(
          id TEXT PRIMARY KEY, sample_no TEXT UNIQUE,
          rfq_id TEXT, po_id TEXT, company_id TEXT NOT NULL,
          title TEXT NOT NULL, product_id TEXT, quantity REAL, unit TEXT, note TEXT,
          status TEXT NOT NULL DEFAULT 'talep',
          courier TEXT, tracking_no TEXT, sent_date TEXT, received_date TEXT,
          decision_by TEXT, decision_at TEXT, decision_note TEXT, producer_note TEXT,
          created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_samples_company ON samples(company_id);
        CREATE TABLE IF NOT EXISTS integration_events(
          id TEXT PRIMARY KEY, event_type TEXT NOT NULL, idempotency_key TEXT UNIQUE,
          entity_id TEXT, entity_table TEXT, payload TEXT,
          status TEXT NOT NULL DEFAULT 'pending', processed_at TEXT, error TEXT,
          created_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_integration_events_entity ON integration_events(entity_table, entity_id);
        INSERT OR IGNORE INTO schema_migrations VALUES(6,datetime('now'));
      `);
      // po_stages.created_at — v6 ilk şemasında eksik kalmıştı (mevcut DB için ALTER)
      const poStageCols = this.db.prepare('PRAGMA table_info(po_stages)').all() as { name: string }[];
      if (!poStageCols.some(c => c.name === 'created_at')) this.db.exec("ALTER TABLE po_stages ADD COLUMN created_at TEXT;");
      // v7 — Manufacturer Portal FAZ 6 (P1.6): kalite kayıtları + NCR + düzeltici
      // faaliyet + paketleme + fabrika çıkış onayı (Master kuralı: açık NCR / uygun
      // final QC / paketleme kaydı olmadan çıkış verilmez).
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS qc_records(
          id TEXT PRIMARY KEY, po_id TEXT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
          company_id TEXT NOT NULL, kind TEXT NOT NULL, stage_no INTEGER,
          checked_by TEXT NOT NULL, check_date TEXT NOT NULL,
          sample_size INTEGER, defect_count INTEGER DEFAULT 0,
          result TEXT NOT NULL, items TEXT, note TEXT,
          created_at TEXT NOT NULL, deleted_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_qc_po ON qc_records(po_id);
        CREATE TABLE IF NOT EXISTS ncrs(
          id TEXT PRIMARY KEY, ncr_no TEXT UNIQUE,
          po_id TEXT, qc_record_id TEXT, company_id TEXT NOT NULL,
          title TEXT NOT NULL, description TEXT,
          severity TEXT NOT NULL DEFAULT 'major', source TEXT NOT NULL DEFAULT 'kalite_kontrol',
          status TEXT NOT NULL DEFAULT 'acik',
          root_cause TEXT, corrective_action TEXT, responsible_person TEXT, due_date TEXT,
          closed_by TEXT, closed_at TEXT, closure_note TEXT,
          created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_ncrs_company ON ncrs(company_id);
        CREATE INDEX IF NOT EXISTS idx_ncrs_po ON ncrs(po_id);
        CREATE TABLE IF NOT EXISTS packaging_records(
          id TEXT PRIMARY KEY, po_id TEXT NOT NULL UNIQUE REFERENCES purchase_orders(id) ON DELETE CASCADE,
          company_id TEXT NOT NULL, box_count INTEGER NOT NULL, items_per_box INTEGER,
          net_weight_kg REAL, gross_weight_kg REAL,
          dims TEXT, packing_note TEXT, packed_by TEXT, packed_at TEXT,
          created_at TEXT NOT NULL, updated_at TEXT
        );
        CREATE TABLE IF NOT EXISTS dispatch_approvals(
          id TEXT PRIMARY KEY, po_id TEXT NOT NULL UNIQUE REFERENCES purchase_orders(id) ON DELETE CASCADE,
          company_id TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'beklemede',
          blockers TEXT, approved_by TEXT, approved_at TEXT, note TEXT,
          created_at TEXT NOT NULL, updated_at TEXT
        );
        INSERT OR IGNORE INTO schema_migrations VALUES(7,datetime('now'));
      `);
      // v8 — Manufacturer Portal FAZ 7 (P1.7): sipariş faturaları + ödemeler +
      // PO bazlı mesajlaşma (üretici ↔ EXIMERA iç birimi).
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS po_invoices(
          id TEXT PRIMARY KEY, invoice_no TEXT UNIQUE,
          po_id TEXT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
          company_id TEXT NOT NULL,
          kind TEXT NOT NULL DEFAULT 'final',
          status TEXT NOT NULL DEFAULT 'bekliyor',
          issue_date TEXT NOT NULL, due_date TEXT,
          currency TEXT NOT NULL DEFAULT 'USD',
          total_amount REAL NOT NULL, paid_amount REAL NOT NULL DEFAULT 0,
          items TEXT, note TEXT,
          created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT, deleted_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_po_invoices_company ON po_invoices(company_id);
        CREATE INDEX IF NOT EXISTS idx_po_invoices_po ON po_invoices(po_id);
        CREATE TABLE IF NOT EXISTS po_payments(
          id TEXT PRIMARY KEY,
          invoice_id TEXT NOT NULL REFERENCES po_invoices(id) ON DELETE CASCADE,
          company_id TEXT NOT NULL,
          amount REAL NOT NULL, currency TEXT NOT NULL DEFAULT 'USD',
          paid_at TEXT NOT NULL,
          method TEXT NOT NULL DEFAULT 'havale',
          reference TEXT, note TEXT,
          recorded_by TEXT, created_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_po_payments_invoice ON po_payments(invoice_id);
        CREATE TABLE IF NOT EXISTS po_messages(
          id TEXT PRIMARY KEY,
          po_id TEXT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
          company_id TEXT NOT NULL,
          sender_side TEXT NOT NULL,
          sender_name TEXT NOT NULL,
          body TEXT NOT NULL,
          read_at TEXT,
          created_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_po_messages_po ON po_messages(po_id);
        INSERT OR IGNORE INTO schema_migrations VALUES(8,datetime('now'));
      `);
      // v9 — Manufacturer Portal FAZ 8 (P1.8): 8 AI asistanı + DB-backed kurallar
      // (admin yönetimli) + kalıcı sohbet oturumları (uydurma yok prensibi).
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS ai_rules(
          id TEXT PRIMARY KEY, rule_key TEXT UNIQUE,
          assistant_id TEXT NOT NULL,
          pattern TEXT NOT NULL,
          reply TEXT NOT NULL,
          priority INTEGER NOT NULL DEFAULT 100,
          enabled INTEGER NOT NULL DEFAULT 1,
          updated_by TEXT,
          created_at TEXT NOT NULL, updated_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_ai_rules_assistant ON ai_rules(assistant_id, enabled);
        CREATE TABLE IF NOT EXISTS assistant_sessions(
          id TEXT PRIMARY KEY,
          assistant_id TEXT NOT NULL,
          company_id TEXT,
          title TEXT NOT NULL,
          created_by TEXT,
          created_at TEXT NOT NULL, updated_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_asst_sess_company ON assistant_sessions(company_id, updated_at);
        CREATE TABLE IF NOT EXISTS assistant_messages(
          id TEXT PRIMARY KEY,
          session_id TEXT NOT NULL REFERENCES assistant_sessions(id) ON DELETE CASCADE,
          role TEXT NOT NULL,
          content TEXT NOT NULL,
          intent TEXT,
          created_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_asst_msg_session ON assistant_messages(session_id, created_at);
        INSERT OR IGNORE INTO schema_migrations VALUES(9,datetime('now'));
      `);
    }
    if (this.role === 'portal') {
      // FAZ 1: Buyer Portal
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS companies(id TEXT PRIMARY KEY, name TEXT NOT NULL, tax_id TEXT, country TEXT, currency TEXT NOT NULL DEFAULT 'USD', created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT);
        INSERT OR IGNORE INTO schema_migrations VALUES(1,datetime('now'));
      `);
      this.ensureColumn('companies', 'legal_name', 'legal_name TEXT');
      this.ensureColumn('companies', 'city', 'city TEXT');
      this.ensureColumn('companies', 'product_groups', 'product_groups TEXT');
      this.ensureColumn('companies', 'contact_person', 'contact_person TEXT');
      this.ensureColumn('companies', 'email', 'email TEXT');
      this.ensureColumn('companies', 'phone', 'phone TEXT');
      this.ensureColumn('companies', 'swift', 'swift TEXT');
      this.ensureColumn('companies', 'bank_info', 'bank_info TEXT');
      this.ensureColumn('companies', 'certificates', 'certificates TEXT');
      // FAZ 2
      this.db.exec(`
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
      `);
      // FAZ 3
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS order_operations(id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), company_id TEXT NOT NULL REFERENCES companies(id), stage TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', planned_date TEXT, actual_date TEXT, carrier TEXT, tracking_number TEXT, location TEXT, note TEXT, created_by TEXT, updated_by TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS op_order ON order_operations(order_id,created_at);
        CREATE INDEX IF NOT EXISTS op_company ON order_operations(company_id,created_at);
        CREATE TABLE IF NOT EXISTS order_documents(id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), company_id TEXT NOT NULL REFERENCES companies(id), document_type TEXT NOT NULL, title TEXT NOT NULL, content TEXT, file_name TEXT, mime_type TEXT, created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS doc_order ON order_documents(order_id,created_at);
        CREATE INDEX IF NOT EXISTS doc_company ON order_documents(company_id,created_at);
        CREATE TABLE IF NOT EXISTS portal_notifications(id TEXT PRIMARY KEY, company_id TEXT NOT NULL REFERENCES companies(id), order_id TEXT, title TEXT NOT NULL, message TEXT NOT NULL, level TEXT NOT NULL DEFAULT 'info', is_read INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS notif_company ON portal_notifications(company_id,created_at);
        INSERT OR IGNORE INTO schema_migrations VALUES(3,datetime('now'));
      `);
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
      // M2: Belge Merkezi v2
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS documents(id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), company_id TEXT NOT NULL REFERENCES companies(id), category TEXT NOT NULL, title TEXT NOT NULL, is_draft INTEGER NOT NULL DEFAULT 0, validity_date TEXT, current_version INTEGER NOT NULL DEFAULT 1, deleted_at TEXT, created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS docs_order ON documents(order_id,created_at);
        CREATE TABLE IF NOT EXISTS document_versions(id TEXT PRIMARY KEY, document_id TEXT NOT NULL REFERENCES documents(id), version_no INTEGER NOT NULL, file_path TEXT, file_name TEXT, mime_type TEXT, size_bytes INTEGER, content TEXT, note TEXT, created_by TEXT, created_at TEXT NOT NULL, UNIQUE(document_id,version_no));
        -- Eski order_documents kayıtlarını taşı
        INSERT OR IGNORE INTO documents(id,order_id,company_id,category,title,is_draft,current_version,created_by,created_at,updated_at) SELECT id,order_id,company_id,document_type,title,0,1,created_by,created_at,updated_at FROM order_documents;
        INSERT OR IGNORE INTO document_versions(id,document_id,version_no,file_name,mime_type,content,created_by,created_at) SELECT lower(hex(randomblob(16))),id,1,file_name,mime_type,content,created_by,created_at FROM order_documents;
        INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(5,datetime('now'));
      `);
      // M3: Ödemeler & Finans
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS invoices(id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), company_id TEXT NOT NULL REFERENCES companies(id), invoice_number TEXT NOT NULL, amount REAL NOT NULL, currency TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'final', due_date TEXT, status TEXT NOT NULL DEFAULT 'issued', note TEXT, created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS inv_order ON invoices(order_id,created_at);
        CREATE TABLE IF NOT EXISTS payments(id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), company_id TEXT NOT NULL REFERENCES companies(id), invoice_id TEXT, installment_no INTEGER, amount REAL NOT NULL, currency TEXT NOT NULL, kind TEXT NOT NULL DEFAULT 'advance', due_date TEXT, status TEXT NOT NULL DEFAULT 'planned', declared_by TEXT, declared_at TEXT, declared_reference TEXT, declared_amount REAL, verified_by TEXT, verified_at TEXT, reject_reason TEXT, paid_at TEXT, note TEXT, created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS pay_order ON payments(order_id,created_at);
        INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(6,datetime('now'));
      `);
      // M4: Ticket sistemi
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS support_tickets(id TEXT PRIMARY KEY, company_id TEXT NOT NULL REFERENCES companies(id), order_id TEXT, ticket_number TEXT NOT NULL, subject TEXT NOT NULL, category TEXT NOT NULL DEFAULT 'other', priority TEXT NOT NULL DEFAULT 'normal', status TEXT NOT NULL DEFAULT 'open', created_by TEXT, closed_at TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS tickets_company ON support_tickets(company_id,created_at);
        CREATE TABLE IF NOT EXISTS ticket_messages(id TEXT PRIMARY KEY, ticket_id TEXT NOT NULL REFERENCES support_tickets(id), author TEXT, author_role TEXT NOT NULL, message TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS tmsg_ticket ON ticket_messages(ticket_id,created_at);
        INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(7,datetime('now'));
      `);
      // M5: Ürün/lot/kalite alanları
      this.ensureColumn('orders','lot_number','lot_number TEXT');
      this.ensureColumn('orders','specification','specification TEXT');
      this.ensureColumn('orders','quality_status',"quality_status TEXT DEFAULT 'pending'");
      this.ensureColumn('orders','quality_note','quality_note TEXT');
      this.db.prepare('INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(8,datetime(\'now\'))').run();
      // M6: Portal AI Asistanları
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS ai_conversation_sessions(id TEXT PRIMARY KEY, company_id TEXT, assistant TEXT NOT NULL, title TEXT NOT NULL, created_by TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS aisess_company ON ai_conversation_sessions(company_id,updated_at);
        CREATE TABLE IF NOT EXISTS ai_conversation_messages(id TEXT PRIMARY KEY, session_id TEXT NOT NULL REFERENCES ai_conversation_sessions(id), role TEXT NOT NULL, content TEXT NOT NULL, intent TEXT, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS aimsg_session ON ai_conversation_messages(session_id,created_at);
        CREATE TABLE IF NOT EXISTS ai_feedback(id TEXT PRIMARY KEY, message_id TEXT NOT NULL, session_id TEXT, helpful INTEGER NOT NULL, comment TEXT, created_by TEXT, created_at TEXT NOT NULL);
        INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(9,datetime('now'));
      `);
      // Portal günlükleri: portal_audit + ai:knowledge (records koleksiyonları)
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS records(id TEXT PRIMARY KEY, collection TEXT NOT NULL, owner TEXT NOT NULL, payload TEXT NOT NULL, created_at TEXT NOT NULL);
        CREATE INDEX IF NOT EXISTS records_collection ON records(collection,owner,created_at);
      `);
    if (this.role === 'portal') {
      // v10 — P3.1 alıcı rol-matrisi + P3.3 alıcı AI kuralları (DB-backed).
      // buyer_role_permissions override'ları yalnız admin panelinden yazılır; yoksa
      // portalRouter'daki DEFAULT_BUYER_MATRIX geçerlidir. ai_rules üretici deseniyle
      // birebir aynıdır (motor kuralı intent'lerden ÖNCE dener).
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS buyer_role_permissions(
          role TEXT NOT NULL, module TEXT NOT NULL,
          can_view INTEGER NOT NULL DEFAULT 0, can_edit INTEGER NOT NULL DEFAULT 0,
          updated_by TEXT, updated_at TEXT,
          PRIMARY KEY(role, module)
        );
        CREATE TABLE IF NOT EXISTS ai_rules(
          id TEXT PRIMARY KEY, rule_key TEXT UNIQUE,
          assistant_id TEXT NOT NULL,
          pattern TEXT NOT NULL,
          reply TEXT NOT NULL,
          priority INTEGER NOT NULL DEFAULT 100,
          enabled INTEGER NOT NULL DEFAULT 1,
          updated_by TEXT,
          created_at TEXT NOT NULL, updated_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_portal_ai_rules_assistant ON ai_rules(assistant_id, enabled);
        INSERT OR IGNORE INTO schema_migrations VALUES(10,datetime('now'));
      `);
    }
    if (this.role === 'portal') {
      // v11 — P3.4 bildirim tercihleri (kullanıcı baz) + P3.5 hesap kilitleme (kalıcı).
      // portal_notifications.user_id: v11'den itibaren bildirimler KULLANICI bazlı yazılır
      // (tercihi kapalı kullanıcıya kayıt açılmaz); eski satırlarda user_id NULL — herkes görür.
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS notification_preferences(
          user_id TEXT NOT NULL, event_key TEXT NOT NULL,
          in_app INTEGER NOT NULL DEFAULT 1, email INTEGER NOT NULL DEFAULT 1,
          updated_at TEXT,
          PRIMARY KEY(user_id, event_key)
        );
        CREATE TABLE IF NOT EXISTS login_security(
          username TEXT PRIMARY KEY,
          failed_attempts INTEGER NOT NULL DEFAULT 0,
          locked_until TEXT,
          last_ip TEXT, last_attempt_at TEXT,
          unlocked_by TEXT, unlocked_at TEXT
        );
        INSERT OR IGNORE INTO schema_migrations VALUES(11,datetime('now'));
      `);
      // v10 öncesi DB'lerde portal_notifications'a user_id yok — idempotent ALTER:
      const notifCols = this.db.prepare("PRAGMA table_info(portal_notifications)").all() as Array<{ name: string }>;
      if (!notifCols.some(c => c.name === 'user_id')) {
        this.db.exec('ALTER TABLE portal_notifications ADD COLUMN user_id TEXT');
      }
    }
    if (this.role === 'portal') {
      // v12 — P3.8: gözetim/numune/lab kayıtları (§5.3G) — kolon bazlı kalitenin ÖTESİNDE
      // ayrık, denetlenebilir kayıt tabloları. Kayıtları yalnız EXIMERA iç birımı (role='admin')
      // ekler/günceller; alıcı yalnız kendi siparişlerine ait kayıtları GÖRÜR (uydurma yok).
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS quality_inspections(
          id TEXT PRIMARY KEY, order_id TEXT NOT NULL, company_id TEXT NOT NULL,
          inspection_type TEXT NOT NULL DEFAULT 'pre_production',
          status TEXT NOT NULL DEFAULT 'scheduled',
          inspector TEXT, agency TEXT,
          scheduled_at TEXT, performed_at TEXT,
          aql_level TEXT, sample_size INTEGER,
          passed_qty INTEGER, failed_qty INTEGER,
          result TEXT, findings TEXT, attachments_note TEXT,
          created_by TEXT NOT NULL,
          created_at TEXT NOT NULL, updated_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_qi_order ON quality_inspections(order_id, created_at);
        CREATE INDEX IF NOT EXISTS idx_qi_company ON quality_inspections(company_id, created_at);
        CREATE TABLE IF NOT EXISTS quality_samples(
          id TEXT PRIMARY KEY, inspection_id TEXT NOT NULL REFERENCES quality_inspections(id) ON DELETE CASCADE,
          sample_code TEXT NOT NULL, sample_type TEXT NOT NULL DEFAULT 'retained',
          size_qty TEXT, drawn_at TEXT, location TEXT,
          lab_name TEXT, test_method TEXT,
          result TEXT, result_note TEXT,
          created_by TEXT NOT NULL,
          created_at TEXT NOT NULL, updated_at TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_qs_inspection ON quality_samples(inspection_id, created_at);
        INSERT OR IGNORE INTO schema_migrations(version,applied_at) VALUES(12,datetime('now'));
      `);
    }
    }
  }

  private ensureColumn(table: string, column: string, ddl: string) {
    const cols = this.db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (!cols.some(c => c.name === column)) this.db.exec(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
  }

  /**
   * Eski tek-dosya kurulumdan modüler yapıya otomatik göç (yalnız main rolü):
   * app_state → wxm.sqlite; portal tabloları + portal_audit/ai:knowledge → portal.sqlite.
   * Kopya sayımları doğrulanmadan main'den hiçbir tablo düşürülmez; göç idempotenttir.
   */
  private migrateFromLegacySingleFile() {
    const tableNames = new Set((this.db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as { name: string }[]).map(t => t.name));
    const PORTAL_TABLES = ['companies','quotation_requests','quotations','orders','order_status_history','order_operations','order_documents','portal_notifications','documents','document_versions','invoices','payments','support_tickets','ticket_messages','ai_conversation_sessions','ai_conversation_messages','ai_feedback'];
    const legacyAppState = tableNames.has('app_state');
    const legacyPortalTables = PORTAL_TABLES.filter(t => tableNames.has(t));
    if (!legacyAppState && legacyPortalTables.length === 0) return;
    console.log(`[db] Modüler split göçü: ${this.filename} → wxm/portal dosyalarına ayrıştırılıyor…`);
    const countOf = (ref: string) => Number((this.db.prepare(`SELECT COUNT(*) c FROM ${ref}`).get() as { c: number }).c) || 0;

    if (legacyAppState) {
      const wxmPath = sqlitePathFor('wxm');
      mkdirSync(path.dirname(wxmPath), { recursive: true });
      this.db.exec(`ATTACH DATABASE '${wxmPath.replace(/'/g, "''")}' AS wxmsplit`);
      this.db.exec(`
        CREATE TABLE IF NOT EXISTS wxmsplit.schema_migrations(version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS wxmsplit.app_state(scope TEXT NOT NULL, key TEXT NOT NULL, value TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1, updated_at TEXT NOT NULL, PRIMARY KEY(scope,key));
      `);
      const src = countOf('app_state');
      this.db.exec(`INSERT OR REPLACE INTO wxmsplit.app_state(scope,key,value,revision,updated_at) SELECT scope,key,value,revision,updated_at FROM main.app_state`);
      const dst = countOf('wxmsplit.app_state');
      if (dst < src) throw new Error(`Split göçü doğrulaması başarısız: app_state src=${src} dst=${dst}`);
      this.db.exec('DROP TABLE app_state');
      this.db.exec(`INSERT OR REPLACE INTO wxmsplit.schema_migrations(version,applied_at) VALUES(1,datetime('now'))`);
      this.db.exec('DETACH DATABASE wxmsplit');
      console.log(`[db] app_state → wxm.sqlite taşındı (${src} satır)`);
    }

    if (legacyPortalTables.length) {
      const portalPath = sqlitePathFor('portal');
      // Portal şemasını kur (yeni bağlantıda) ve kapat — sonra ATTACH ile kopyala.
      const portalStore = new SQLiteStore(portalPath, 'portal');
      portalStore.close();
      this.db.exec(`ATTACH DATABASE '${portalPath.replace(/'/g, "''")}' AS portalsplit`);
      for (const t of legacyPortalTables) {
        const src = countOf(t);
        // Sütun kesişimiyle kopyala: eski (tek-dosya) tablo şeması yeni portal şemasından
        // dar olabilir (ör. eski orders 18 kolon → yeni 39 kolon). Yalnız ortak kolonlar
        // taşınır; portal'daki yeni kolonlar default/NULL kalır — şema driftine dayanıklı.
        const srcCols = (this.db.prepare(`PRAGMA main.table_info(${t})`).all() as { name: string }[]).map(c => c.name);
        const dstCols = new Set((this.db.prepare(`PRAGMA portalsplit.table_info(${t})`).all() as { name: string }[]).map(c => c.name));
        const common = srcCols.filter(c => dstCols.has(c));
        const colList = common.join(',');
        this.db.exec(`INSERT OR REPLACE INTO portalsplit.${t}(${colList}) SELECT ${colList} FROM main.${t}`);
        const dst = countOf(`portalsplit.${t}`);
        if (dst < src) throw new Error(`Split göçü doğrulaması başarısız: ${t} src=${src} dst=${dst}`);
      }
      // Eski order_documents satırları portal'a kopyalandıktan sonra documents/documents_versions
      // tablolarına da taşınmalı — portal şeması bu taşımayı boş tabloyla zaten çalıştırmıştı;
      // INSERT OR IGNORE sayesinde yeniden çalıştırma güvenlidir.
      if (tableNames.has('order_documents')) {
        this.db.exec(`
          INSERT OR IGNORE INTO portalsplit.documents(id,order_id,company_id,category,title,is_draft,current_version,created_by,created_at,updated_at) SELECT id,order_id,company_id,document_type,title,0,1,created_by,created_at,updated_at FROM portalsplit.order_documents;
          INSERT OR IGNORE INTO portalsplit.document_versions(id,document_id,version_no,file_name,mime_type,content,created_by,created_at) SELECT lower(hex(randomblob(16))),id,1,file_name,mime_type,content,created_by,created_at FROM portalsplit.order_documents;
        `);
      }
      // Portal günlük koleksiyonları
      this.db.exec(`INSERT OR REPLACE INTO portalsplit.records(id,collection,owner,payload,created_at) SELECT id,collection,owner,payload,created_at FROM main.records WHERE collection IN ('portal_audit','ai:knowledge')`);
      this.db.exec(`DELETE FROM main.records WHERE collection IN ('portal_audit','ai:knowledge')`);
      // Çocuk→ebeveyn sırasıyla düşür (FK güvenli)
      const DROP_ORDER = ['ai_feedback','ai_conversation_messages','ai_conversation_sessions','ticket_messages','support_tickets','document_versions','documents','invoices','payments','order_status_history','order_operations','order_documents','portal_notifications','orders','quotations','quotation_requests','companies'];
      for (const t of DROP_ORDER) if (tableNames.has(t)) this.db.exec(`DROP TABLE ${t}`);
      this.db.exec('DETACH DATABASE portalsplit');
      console.log(`[db] portal tabloları → portal.sqlite taşındı (${legacyPortalTables.length} tablo)`);
    }
    this.addRecord('system', { action: 'modular-split-v1', at: new Date().toISOString() });
    console.log('[db] Split göçü tamamlandı.');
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
  /** Yalnız wxm deposu: vitrin/admin paneli içerik varsayılanları. */
  seed() {
    if (this.role !== 'wxm') return;
    const defaults: Record<string, unknown> = {
      wxm_header: DEFAULT_HEADER, wxm_footer: DEFAULT_FOOTER, wxm_themes: DEFAULT_THEMES,
      wxm_active_theme_id: 'eximera-corporate', wxm_pages: ALL_SYSTEM_PAGES,
      wxm_forms: [...DEFAULT_FORMS.map(f => ({...f, submissionsCount: 0})),{id:'form-partner',name:'Sales partner application',type:'lead',fields:[],submissionsCount:0}], wxm_submissions: [], wxm_logs: [],
      wxm_analytics: DEFAULT_ANALYTICS,
      // Marka logosu medya kütüphanesinde hazır bulunur (tam logo — emblem + wordmark).
      wxm_media: [{
        id: 'med-eximera-logo',
        name: 'EXIMERA Tedarik Zinciri Logosu',
        url: '/eximera-logo-full.png',
        size: '651 KB',
        dimensions: '1162x904',
        type: 'image',
        extension: 'png',
        folder: 'General',
        tags: ['logo', 'eximera', 'marka'],
        createdAt: new Date().toISOString().slice(0, 16)
      }],
      wxm_icon_library: DEFAULT_ICON_LIBRARY,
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
    const tables = (this.db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all() as { name: string }[]).map(t => t.name);
    const out: Record<string, unknown> = { engine: 'SQLite', role: this.role, version: (this.db.prepare('SELECT sqlite_version() version').get() as { version: string }).version,
      journalMode: (this.db.prepare('PRAGMA journal_mode').get() as { journal_mode: string }).journal_mode, tables };
    if (tables.includes('app_state')) out.stateEntries = (this.db.prepare('SELECT COUNT(*) count FROM app_state').get() as { count: number }).count;
    if (tables.includes('records')) out.records = this.db.prepare('SELECT collection,COUNT(*) count FROM records GROUP BY collection').all();
    if (tables.includes('users')) out.users = (this.db.prepare('SELECT COUNT(*) count FROM users').get() as { count: number }).count;
    if (tables.includes('orders')) out.orders = (this.db.prepare('SELECT COUNT(*) count FROM orders').get() as { count: number }).count;
    return out;
  }
  close() { this.db.close(); }
}

// ════════════════════════════════════════════════════════════════════════════
// Engine Factory — üç modüllü depo yöneticisi
// ════════════════════════════════════════════════════════════════════════════

export type DBStore = SQLiteStore | import('./mysqlStore').MySQLStore;

const instances = new Map<StoreRole, DBStore>();
const initDone = new Set<StoreRole>();

function isMySQL(): boolean {
  return process.env.DB_ENGINE === 'mysql' || process.env.MYSQL_HOST !== undefined;
}

function getStoreSync(role: StoreRole): DBStore {
  const existing = instances.get(role);
  if (existing) return existing;
  if (isMySQL()) throw new Error(`MySQL store async init gerektirir. Önce await initStore() çağrın. (role=${role})`);
  const store = new SQLiteStore(sqlitePathFor(role), role);
  if (role === 'wxm') store.seed();
  instances.set(role, store);
  return store;
}

export function getMainStore(): DBStore { return getStoreSync('main'); }
export function getWxmStore(): DBStore { return getStoreSync('wxm'); }
export function getPortalStore(): DBStore { return getStoreSync('portal'); }
/** İş portalı depoları (Talep 28 P0): getWorkStore('uretici') → uretici.sqlite, ('hizmet') → hizmet.sqlite */
export function getWorkStore(kind: 'uretici' | 'hizmet'): DBStore { return getStoreSync(kind); }
/** Ship Agency Portal deposu (v43 — S1): getShipStore() → ship.sqlite */
export function getShipStore(): DBStore { return getStoreSync('ship'); }
/** Sigorta Acenteleri Portalı deposu (v49 — S1): getInsuranceStore() → eximera-insurance.db (master §4.1) */
export function getInsuranceStore(): DBStore { return getStoreSync('insurance'); }
/** Gözetim ve Sörvey Portalı deposu (Faz 1): getInspectionStore() → eximera-inspection.db (master §4.1) */
export function getInspectionStore(): DBStore { return getStoreSync('inspection'); }
/** Geriye dönük uyumluluk: getStore() = ana depo (users/sessions/audit/ürünler). */
export function getStore(): DBStore { return getStoreSync('main'); }

/** Yalnız portal günlük koleksiyonları portal deposuna yazılır; sistem günlükleri ana depoda. */
export function recordsStoreFor(collection: string): DBStore {
  return (collection === 'portal_audit' || collection === 'ai:knowledge') ? getPortalStore() : getMainStore();
}

/** MySQL için async initialization — server.ts boot aşamasında çağrılır. Üç modülü de başlatır. */
export async function initStore(): Promise<DBStore> {
  for (const role of ['main', 'wxm', 'portal', 'uretici', 'hizmet', 'ship', 'insurance', 'inspection'] as StoreRole[]) {
    if (initDone.has(role)) continue;
    if (isMySQL()) {
      const { MySQLStore } = await import('./mysqlStore');
      const store = new MySQLStore({
        host: process.env.MYSQL_HOST || 'localhost',
        port: parseInt(process.env.MYSQL_PORT || '3306', 10),
        user: process.env.MYSQL_USER || 'root',
        password: process.env.MYSQL_PASSWORD || '',
        database: mysqlDatabaseFor(role),
        role,
      });
      await store.init();
      instances.set(role, store);
    } else {
      getStoreSync(role);
    }
    initDone.add(role);
  }
  const main = instances.get('main')!;
  const wxm = instances.get('wxm')!;
  const portal = instances.get('portal')!;
  await seedAllStores(main, wxm, portal);
  return main;
}

/** Çapraz-modül seed'ler: ürünler (ANA records) + demo hesap (ANA user + PORTAL company). */
async function seedAllStores(main: DBStore, wxm: DBStore, portal: DBStore): Promise<void> {
  // Ürünler alanı (coffee kataloğu) → ana veritabanı records; işaret anahtarını wxm tutar.
  const coffeePath = path.join(process.cwd(), 'data/coffee_store.json');
  if (!(await wxm.get('coffee_imported')) && existsSync(coffeePath)) {
    const coffee = JSON.parse(readFileSync(coffeePath, 'utf8'));
    for (const [collection, rows] of Object.entries(coffee)) if (Array.isArray(rows)) for (const row of rows) await main.addRecord(`coffee:${collection}`, row);
    await wxm.put('coffee_imported', 'true');
  }
  // Demo hesabı kaldırıldı — eski kurulumlardan kalan 'demo' kullanıcısı ve
  // verisi olmayan 'Demo Alıcı Firma' şirketi ilk açılışta temizlenir.
  await main.db.prepare("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE username='demo')").run();
  await main.db.prepare("DELETE FROM users WHERE username='demo'").run();
  const legacyDemoCompany = await portal.db.prepare("SELECT id FROM companies WHERE name='Demo Alıcı Firma'").get() as { id: string } | undefined;
  if (legacyDemoCompany) {
    const refRow = await portal.db.prepare('SELECT (SELECT COUNT(*) FROM orders WHERE company_id=?) + (SELECT COUNT(*) FROM quotation_requests WHERE company_id=?) + (SELECT COUNT(*) FROM support_tickets WHERE company_id=?) + (SELECT COUNT(*) FROM documents WHERE company_id=?) + (SELECT COUNT(*) FROM payments WHERE company_id=?) + (SELECT COUNT(*) FROM invoices WHERE company_id=?) + (SELECT COUNT(*) FROM portal_notifications WHERE company_id=?) AS c').get(legacyDemoCompany.id) as { c: number };
    if (Number(refRow.c) === 0) await portal.db.prepare('DELETE FROM companies WHERE id=?').run(legacyDemoCompany.id);
  }
  if (process.env.WXM_ADMIN_USERNAME && process.env.WXM_ADMIN_PASSWORD && !(await main.db.prepare('SELECT id FROM users LIMIT 1').get())) {
    await main.createAdmin(process.env.WXM_ADMIN_USERNAME, process.env.WXM_ADMIN_PASSWORD);
  }
  // Add only missing new menu categories once; SQLite/MySQL share this WXM-only path.
  await migrateProductMenu(wxm);
  // Marka logosu v2 göçü: eski varsayılan logoUrl'ler yeni sürümlü dosyalara
  // yönlendirilir (tarayıcı önbelleği eski görseli servis etmesin; özel URL'ler korunur).
  const headerRow = await wxm.get('wxm_header');
  if (headerRow) {
    try {
      const header = JSON.parse(headerRow.value) as { logoUrl?: string };
      const legacyDefaults = new Set(['/eximera-logo-horizontal.png', '/2.png']);
      if (header.logoUrl && legacyDefaults.has(header.logoUrl)) {
        header.logoUrl = '/eximera-logo-v2.png';
        await wxm.put('wxm_header', JSON.stringify(header));
      }
    } catch { /* bozuk kayıt — seed değeri zaten yerinde */ }
  }
}

/** MySQL async'te — consumer'lar bu seçeneği kullanır. */
export async function getStoreAsync(role: StoreRole = 'main'): Promise<DBStore> {
  const existing = instances.get(role);
  if (existing) return existing;
  await initStore();
  return instances.get(role)!;
}
