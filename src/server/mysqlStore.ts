/**
 * EXIMERA — MySQL Store (SQLiteStore API surface ile uyumlu)
 *
 * Tüm metotlar SQLiteStore ile aynı isim ve imzalarda;
 * SQL dialect farkı (ON CONFLICT → ON DUPLICATE KEY, PRAGMA → SHOW COLUMNS,
 * json_extract, datetime('now') → NOW(), vb.) burada çözümlenir.
 */

import { createPool, type Pool, type PoolConnection, type RowDataPacket, type ResultSetHeader } from 'mysql2/promise';
import { randomUUID, randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { mkdirSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DEFAULT_HEADER, DEFAULT_FOOTER, DEFAULT_THEMES, DEFAULT_FORMS, DEFAULT_ANALYTICS } from '../wxm/data/defaultConfig';
import { ALL_SYSTEM_PAGES } from '../wxm/data/allSystemPages';
import { DEFAULT_BLOG_POSTS, DEFAULT_BLOG_CATEGORIES, DEFAULT_BLOG_TAGS } from '../wxm/data/defaultBlog';
import { DEFAULT_ICON_LIBRARY } from '../wxm/data/defaultIconLibrary';

export interface StateRow { key: string; value: string; revision: number }
export class ConflictError extends Error {}

/** scrypt ile parola hash — portal kullanıcı oluşturma için ortak yardımcı. */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function tokenHash(token: string) { return createHash('sha256').update(token).digest('hex'); }

/**
 * SQLite DatabaseSync API'sine uyumlu async wrapper.
 * router'ların db.db.prepare(sql).get()/all()/run() çağrılarını
 * MySQL için async olarak çalıştırır.
 */
export class MySQLDbWrapper {
  constructor(private store: MySQLStore) {}

  prepare(sql: string) {
    const store = this.store;
    return {
      async get(...params: any[]): Promise<any> {
        const [rows] = await store.pool.query(sql, params);
        return (rows as RowDataPacket[])[0] ?? undefined;
      },
      async all(...params: any[]): Promise<any[]> {
        const [rows] = await store.pool.query(sql, params);
        return rows as RowDataPacket[];
      },
      async run(...params: any[]): Promise<{ changes: number }> {
        const [result] = await store.pool.query(sql, params);
        return { changes: (result as ResultSetHeader).affectedRows ?? 0 };
      },
    };
  }

  async exec(sql: string) {
    await this.store.pool.query(sql);
  }
}

export class MySQLStore {
  pool: Pool;
  private acquiredConn: PoolConnection | null = null;
  /** SQLite DatabaseSync uyumlu async wrapper — router'lar db.db.prepare() kullanabilir */
  db: MySQLDbWrapper;

  constructor(public config: { host: string; port: number; user: string; password: string; database: string; role?: 'main' | 'wxm' | 'portal' | 'uretici' | 'hizmet' | 'ship' | 'insurance' | 'inspection' }) {
    this.pool = createPool({
      host: config.host,
      port: config.port,
      user: config.user,
      password: config.password,
      database: config.database,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      multipleStatements: false,
      dateStrings: true,
      namedPlaceholders: false,
    });
    this.db = new MySQLDbWrapper(this);
  }

  // ── Tablo oluşturma (MySQL DDL) ────────────────────────────────────
  async init() {
    // Modüler şema: rol'e göre yalnız ilgili modülün tabloları oluşturulur.
    // (main=çekirdek, wxm=vitrin+admin içerik, portal=alıcı portalı)
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INT PRIMARY KEY,
        applied_at VARCHAR(30) NOT NULL
      )
    `);
    await this.pool.query('SET FOREIGN_KEY_CHECKS=0');
    if (this.config.role === 'main') await this.ensureMainSchema();
    if (this.config.role === 'wxm') await this.ensureWxmSchema();
    if (this.config.role === 'portal') await this.ensurePortalSchema();
    if (this.config.role === 'uretici' || this.config.role === 'hizmet') await this.ensureWorkSchema();
    if (this.config.role === 'ship') await this.ensureShipSchema();
    if (this.config.role === 'insurance') await this.ensureInsuranceSchema();
    await this.pool.query('SET FOREIGN_KEY_CHECKS=1');
  }


  /** Ship Agency Portal şeması (v43) — RFQ→Teklif→Karşılaştırma→Award→Operasyon. */
  private async ensureShipSchema() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS ship_agencies(
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(200) NOT NULL,
        legal_name VARCHAR(200) NULL, country VARCHAR(80) NULL, city VARCHAR(80) NULL, address VARCHAR(300) NULL,
        website VARCHAR(200) NULL, email VARCHAR(160) NULL, phone VARCHAR(60) NULL, contact_person VARCHAR(120) NULL,
        tax_id VARCHAR(60) NULL, company_reg_no VARCHAR(60) NULL, bank_info TEXT NULL, swift VARCHAR(30) NULL,
        currency VARCHAR(10) NOT NULL DEFAULT 'USD', ports TEXT NULL, service_regions TEXT NULL,
        operation_types TEXT NULL, certificates TEXT NULL, notes TEXT NULL, active INT NOT NULL DEFAULT 1,
        created_by VARCHAR(64) NULL, created_at VARCHAR(30) NOT NULL, updated_at VARCHAR(30) NULL, deleted_at VARCHAR(30) NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_rfqs(
        id VARCHAR(64) PRIMARY KEY,
        rfq_no VARCHAR(40) NOT NULL UNIQUE,
        title VARCHAR(200) NULL, priority VARCHAR(20) NOT NULL DEFAULT 'normal',
        op_type VARCHAR(40) NULL, direction VARCHAR(20) NOT NULL DEFAULT 'export',
        currency VARCHAR(10) NOT NULL DEFAULT 'USD', request_date VARCHAR(10) NULL, container_type VARCHAR(40) NULL, container_count INT NULL, container_features TEXT NULL, deadline VARCHAR(30) NULL, description TEXT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'draft',
        vessel_name VARCHAR(120) NULL, imo VARCHAR(20) NULL, mmsi VARCHAR(20) NULL, vessel_type VARCHAR(60) NULL, flag VARCHAR(60) NULL,
        loa DOUBLE NULL, beam DOUBLE NULL, draft DOUBLE NULL, gt DOUBLE NULL, dwt DOUBLE NULL, call_sign VARCHAR(20) NULL,
        port_country VARCHAR(80) NULL, port_name VARCHAR(120) NULL, terminal VARCHAR(120) NULL, berth VARCHAR(60) NULL,
        loading_country VARCHAR(2) NULL, incoterm VARCHAR(3) NULL, loading_address TEXT NULL, delivery_address TEXT NULL, loading_port VARCHAR(5) NULL, transshipment_port VARCHAR(120) NULL, delivery_country VARCHAR(2) NULL, discharge_port VARCHAR(5) NULL, vessel_voyage VARCHAR(200) NULL, free_storage_entry VARCHAR(19) NULL, instructions_cut_off VARCHAR(19) NULL, customs_cut_off VARCHAR(19) NULL,
        eta VARCHAR(30) NULL, etd VARCHAR(30) NULL, prev_port VARCHAR(120) NULL, next_port VARCHAR(120) NULL,
        cargo_desc TEXT NULL, commodity VARCHAR(120) NULL, hs_code VARCHAR(30) NULL, quantity DOUBLE NULL, unit VARCHAR(20) NULL,
        weight DOUBLE NULL, volume DOUBLE NULL, package_type VARCHAR(60) NULL, dangerous_goods VARCHAR(5) NOT NULL DEFAULT '',
        imo_class VARCHAR(60) NULL, special_handling TEXT NULL, attachments_note VARCHAR(300) NULL, customer VARCHAR(200) NULL,
        created_by VARCHAR(64) NULL, created_at VARCHAR(30) NOT NULL, updated_at VARCHAR(30) NULL, deleted_at VARCHAR(30) NULL,
        INDEX idx_rfqs_status (status, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_rfq_agencies(
        id VARCHAR(64) PRIMARY KEY,
        rfq_id VARCHAR(64) NOT NULL,
        agency_id VARCHAR(64) NOT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'sent', viewed_at VARCHAR(30) NULL, quoted_at VARCHAR(30) NULL,
        created_at VARCHAR(30) NOT NULL,
        UNIQUE KEY uq_rfq_agency (rfq_id, agency_id),
        INDEX idx_rfq_agencies_agency (agency_id, status),
        CONSTRAINT fk_rfq_agencies_rfq FOREIGN KEY (rfq_id) REFERENCES ship_rfqs(id) ON DELETE CASCADE,
        CONSTRAINT fk_rfq_agencies_agency FOREIGN KEY (agency_id) REFERENCES ship_agencies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_rfq_services(
        id VARCHAR(64) PRIMARY KEY,
        rfq_id VARCHAR(64) NOT NULL,
        service_key VARCHAR(60) NOT NULL, description VARCHAR(500) NULL, quantity DOUBLE NULL, unit VARCHAR(20) NULL,
        required INT NOT NULL DEFAULT 1,
        INDEX idx_rfq_services_rfq (rfq_id),
        CONSTRAINT fk_rfq_services_rfq FOREIGN KEY (rfq_id) REFERENCES ship_rfqs(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_quotations(
        id VARCHAR(64) PRIMARY KEY,
        rfq_id VARCHAR(64) NOT NULL,
        agency_id VARCHAR(64) NOT NULL,
        quote_no VARCHAR(40) NOT NULL, revision INT NOT NULL DEFAULT 1,
        status VARCHAR(30) NOT NULL DEFAULT 'draft', currency VARCHAR(10) NOT NULL DEFAULT 'USD',
        subtotal DECIMAL(18,2) NOT NULL DEFAULT 0, tax_amount DECIMAL(18,2) NOT NULL DEFAULT 0,
        extra_amount DECIMAL(18,2) NOT NULL DEFAULT 0, total DECIMAL(18,2) NOT NULL DEFAULT 0,
        validity VARCHAR(30) NULL, payment_terms VARCHAR(500) NULL, included_services VARCHAR(1000) NULL,
        excluded_services VARCHAR(1000) NULL, notes VARCHAR(2000) NULL,
        created_by VARCHAR(64) NULL, created_at VARCHAR(30) NOT NULL, updated_at VARCHAR(30) NULL,
        INDEX idx_quotes_rfq (rfq_id, agency_id, revision),
        CONSTRAINT fk_quotes_rfq FOREIGN KEY (rfq_id) REFERENCES ship_rfqs(id) ON DELETE CASCADE,
        CONSTRAINT fk_quotes_agency FOREIGN KEY (agency_id) REFERENCES ship_agencies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_quotation_items(
        id VARCHAR(64) PRIMARY KEY,
        quotation_id VARCHAR(64) NOT NULL,
        service_key VARCHAR(60) NULL, description VARCHAR(300) NOT NULL,
        quantity DOUBLE NOT NULL DEFAULT 1, unit VARCHAR(20) NULL,
        unit_price DECIMAL(18,2) NOT NULL DEFAULT 0, line_total DECIMAL(18,2) NOT NULL DEFAULT 0,
        INDEX idx_quote_items (quotation_id),
        CONSTRAINT fk_quote_items_quote FOREIGN KEY (quotation_id) REFERENCES ship_quotations(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_operations(
        id VARCHAR(64) PRIMARY KEY,
        op_no VARCHAR(40) NOT NULL UNIQUE,
        rfq_id VARCHAR(64) NULL, quotation_id VARCHAR(64) NULL,
        agency_id VARCHAR(64) NOT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'created', op_type VARCHAR(40) NULL, direction VARCHAR(20) NULL,
        vessel_name VARCHAR(120) NULL, imo VARCHAR(20) NULL, port_name VARCHAR(120) NULL, port_country VARCHAR(80) NULL,
        terminal VARCHAR(120) NULL, berth VARCHAR(60) NULL, cargo_desc TEXT NULL, quantity DOUBLE NULL, unit VARCHAR(20) NULL,
        eta VARCHAR(30) NULL, etb VARCHAR(30) NULL, etd VARCHAR(30) NULL, ata VARCHAR(30) NULL, atb VARCHAR(30) NULL, atd VARCHAR(30) NULL,
        responsible_officer VARCHAR(120) NULL, internal_notes TEXT NULL, agency_notes TEXT NULL,
        awarded_total DECIMAL(18,2) NULL, awarded_currency VARCHAR(10) NULL,
        customer VARCHAR(200) NULL,
        created_by VARCHAR(64) NULL, created_at VARCHAR(30) NOT NULL, updated_at VARCHAR(30) NULL, deleted_at VARCHAR(30) NULL,
        INDEX idx_ops_agency (agency_id, status),
        CONSTRAINT fk_ops_agency FOREIGN KEY (agency_id) REFERENCES ship_agencies(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_operation_events(
        id VARCHAR(64) PRIMARY KEY,
        operation_id VARCHAR(64) NOT NULL,
        event VARCHAR(40) NOT NULL, note VARCHAR(500) NULL, actor VARCHAR(64) NULL, actor_role VARCHAR(30) NULL,
        created_at VARCHAR(30) NOT NULL,
        INDEX idx_op_events (operation_id, created_at),
        CONSTRAINT fk_op_events_op FOREIGN KEY (operation_id) REFERENCES ship_operations(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_audit(
        id VARCHAR(64) PRIMARY KEY,
        action VARCHAR(60) NOT NULL,
        agency_id VARCHAR(64) NULL, agency_name VARCHAR(200) NULL, actor VARCHAR(64) NULL,
        payload TEXT NOT NULL, created_at VARCHAR(30) NOT NULL,
        INDEX idx_ship_audit (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      -- S2 (v44): Port Call + görev takibi
      CREATE TABLE IF NOT EXISTS ship_port_calls(
        id VARCHAR(64) PRIMARY KEY,
        port_call_no VARCHAR(40) NOT NULL UNIQUE,
        operation_id VARCHAR(64) NOT NULL,
        agency_id VARCHAR(64) NOT NULL,
        pilot_station VARCHAR(120) NULL, prev_port VARCHAR(120) NULL, next_port VARCHAR(120) NULL,
        cargo_op_type VARCHAR(40) NULL,
        ata VARCHAR(30) NULL, atb VARCHAR(30) NULL, atd VARCHAR(30) NULL,
        created_by VARCHAR(64) NULL, created_at VARCHAR(30) NOT NULL, updated_at VARCHAR(30) NULL, deleted_at VARCHAR(30) NULL,
        INDEX idx_port_calls_op (operation_id),
        CONSTRAINT fk_port_calls_op FOREIGN KEY (operation_id) REFERENCES ship_operations(id) ON DELETE CASCADE,
        CONSTRAINT fk_port_calls_agency FOREIGN KEY (agency_id) REFERENCES ship_agencies(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_port_call_events(
        id VARCHAR(64) PRIMARY KEY,
        port_call_id VARCHAR(64) NOT NULL,
        event VARCHAR(40) NOT NULL, event_at VARCHAR(30) NOT NULL, source VARCHAR(10) NULL,
        note VARCHAR(500) NULL, actor VARCHAR(64) NULL, actor_role VARCHAR(30) NULL,
        created_at VARCHAR(30) NOT NULL,
        UNIQUE KEY uq_pc_event (port_call_id, event),
        INDEX idx_pc_events_call (port_call_id, event_at),
        CONSTRAINT fk_pc_events_call FOREIGN KEY (port_call_id) REFERENCES ship_port_calls(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_operation_tasks(
        id VARCHAR(64) PRIMARY KEY,
        operation_id VARCHAR(64) NOT NULL,
        title VARCHAR(300) NOT NULL, assigned_role VARCHAR(10) NOT NULL DEFAULT 'agency',
        due_date VARCHAR(30) NULL, status VARCHAR(20) NOT NULL DEFAULT 'open',
        done_at VARCHAR(30) NULL, done_by VARCHAR(64) NULL,
        created_by VARCHAR(64) NULL, created_at VARCHAR(30) NOT NULL, updated_at VARCHAR(30) NULL, deleted_at VARCHAR(30) NULL,
        INDEX idx_op_tasks (operation_id, status),
        CONSTRAINT fk_op_tasks_op FOREIGN KEY (operation_id) REFERENCES ship_operations(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      -- S3 (v45): Doküman yönetimi
      CREATE TABLE IF NOT EXISTS ship_documents(
        id VARCHAR(64) PRIMARY KEY,
        doc_no VARCHAR(40) NOT NULL UNIQUE,
        category VARCHAR(40) NOT NULL, title VARCHAR(200) NOT NULL,
        scope VARCHAR(10) NOT NULL DEFAULT 'agency',
        rfq_id VARCHAR(64) NULL, operation_id VARCHAR(64) NULL, agency_id VARCHAR(64) NULL,
        owner_side VARCHAR(10) NOT NULL DEFAULT 'agency',
        version_no INT NOT NULL DEFAULT 1,
        file_path VARCHAR(200) NOT NULL, file_name VARCHAR(200) NULL, mime_type VARCHAR(100) NULL, file_size INT NULL, sha256 CHAR(64) NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'uploaded', reviewed_by VARCHAR(64) NULL, reviewed_at VARCHAR(30) NULL, review_note VARCHAR(500) NULL,
        valid_until VARCHAR(10) NULL, description VARCHAR(1000) NULL,
        uploaded_by VARCHAR(64) NULL, created_at VARCHAR(30) NOT NULL, updated_at VARCHAR(30) NULL, deleted_at VARCHAR(30) NULL,
        INDEX idx_ship_docs_scope (scope, rfq_id, operation_id, agency_id),
        INDEX idx_ship_docs_status (status, created_at),
        CONSTRAINT fk_ship_docs_rfq FOREIGN KEY (rfq_id) REFERENCES ship_rfqs(id) ON DELETE CASCADE,
        CONSTRAINT fk_ship_docs_op FOREIGN KEY (operation_id) REFERENCES ship_operations(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_document_versions(
        id VARCHAR(64) PRIMARY KEY,
        document_id VARCHAR(64) NOT NULL,
        version_no INT NOT NULL, file_path VARCHAR(200) NULL, file_name VARCHAR(200) NULL,
        mime_type VARCHAR(100) NULL, file_size INT NULL, sha256 CHAR(64) NULL,
        note VARCHAR(500) NULL, uploaded_by VARCHAR(64) NULL, created_at VARCHAR(30) NOT NULL,
        UNIQUE KEY uq_doc_version (document_id, version_no),
        CONSTRAINT fk_doc_versions_doc FOREIGN KEY (document_id) REFERENCES ship_documents(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_document_downloads(
        id VARCHAR(64) PRIMARY KEY,
        document_id VARCHAR(64) NOT NULL,
        viewer VARCHAR(64) NULL, viewer_role VARCHAR(30) NULL, viewer_side VARCHAR(10) NOT NULL,
        ip VARCHAR(60) NULL, user_agent VARCHAR(200) NULL, created_at VARCHAR(30) NOT NULL,
        CONSTRAINT fk_doc_downloads_doc FOREIGN KEY (document_id) REFERENCES ship_documents(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_document_requirements(
        id VARCHAR(64) PRIMARY KEY,
        operation_id VARCHAR(64) NOT NULL,
        category VARCHAR(40) NOT NULL, note VARCHAR(500) NULL,
        created_by VARCHAR(64) NULL, created_at VARCHAR(30) NOT NULL,
        UNIQUE KEY uq_doc_req (operation_id, category),
        CONSTRAINT fk_doc_req_op FOREIGN KEY (operation_id) REFERENCES ship_operations(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      -- S4 (v46): PDA/FDA + Finans + Kur kütüphanesi
      CREATE TABLE IF NOT EXISTS ship_pdas(
        id VARCHAR(64) PRIMARY KEY,
        pda_no VARCHAR(40) NOT NULL UNIQUE,
        operation_id VARCHAR(64) NOT NULL, agency_id VARCHAR(64) NOT NULL,
        currency VARCHAR(10) NOT NULL DEFAULT 'USD',
        revision_no INT NOT NULL DEFAULT 1,
        subtotal DECIMAL(18,2) NOT NULL DEFAULT 0,
        status VARCHAR(20) NOT NULL DEFAULT 'draft',
        notes VARCHAR(1000) NULL, review_note VARCHAR(500) NULL,
        missing_rate TINYINT NOT NULL DEFAULT 0, mixed_currency TINYINT NOT NULL DEFAULT 0,
        submitted_by VARCHAR(64) NULL, submitted_at VARCHAR(30) NULL,
        reviewed_by VARCHAR(64) NULL, reviewed_at VARCHAR(30) NULL,
        created_by VARCHAR(64) NULL, created_at VARCHAR(30) NOT NULL, updated_at VARCHAR(30) NULL, deleted_at VARCHAR(30) NULL,
        INDEX idx_ship_pdas_op (operation_id, agency_id, status),
        CONSTRAINT fk_pdas_op FOREIGN KEY (operation_id) REFERENCES ship_operations(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_pda_items(
        id VARCHAR(64) PRIMARY KEY,
        pda_id VARCHAR(64) NOT NULL,
        category VARCHAR(40) NOT NULL, description VARCHAR(500) NULL,
        quantity DECIMAL(18,3) NOT NULL DEFAULT 1,
        currency VARCHAR(10) NOT NULL DEFAULT 'USD',
        unit_price DECIMAL(18,2) NOT NULL DEFAULT 0,
        amount DECIMAL(18,2) NOT NULL DEFAULT 0,
        notes VARCHAR(500) NULL, sort INT NOT NULL DEFAULT 0,
        INDEX idx_ship_pda_items_pda (pda_id),
        CONSTRAINT fk_pda_items_pda FOREIGN KEY (pda_id) REFERENCES ship_pdas(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_fdas(
        id VARCHAR(64) PRIMARY KEY,
        fda_no VARCHAR(40) NOT NULL UNIQUE,
        pda_id VARCHAR(64) NOT NULL, operation_id VARCHAR(64) NOT NULL, agency_id VARCHAR(64) NOT NULL,
        currency VARCHAR(10) NOT NULL DEFAULT 'USD',
        subtotal DECIMAL(18,2) NOT NULL DEFAULT 0,
        status VARCHAR(20) NOT NULL DEFAULT 'draft',
        notes VARCHAR(1000) NULL, review_note VARCHAR(500) NULL,
        missing_rate TINYINT NOT NULL DEFAULT 0, mixed_currency TINYINT NOT NULL DEFAULT 0,
        submitted_by VARCHAR(64) NULL, submitted_at VARCHAR(30) NULL,
        verified_by VARCHAR(64) NULL, verified_at VARCHAR(30) NULL,
        reviewed_by VARCHAR(64) NULL, reviewed_at VARCHAR(30) NULL,
        created_by VARCHAR(64) NULL, created_at VARCHAR(30) NOT NULL, updated_at VARCHAR(30) NULL, deleted_at VARCHAR(30) NULL,
        INDEX idx_ship_fdas_op (operation_id, agency_id, status),
        CONSTRAINT fk_fdas_pda FOREIGN KEY (pda_id) REFERENCES ship_pdas(id) ON DELETE CASCADE,
        CONSTRAINT fk_fdas_op FOREIGN KEY (operation_id) REFERENCES ship_operations(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_fda_items(
        id VARCHAR(64) PRIMARY KEY,
        fda_id VARCHAR(64) NOT NULL,
        pda_item_id VARCHAR(64) NULL,
        category VARCHAR(40) NOT NULL, description VARCHAR(500) NULL,
        quantity DECIMAL(18,3) NOT NULL DEFAULT 1,
        currency VARCHAR(10) NOT NULL DEFAULT 'USD',
        unit_price DECIMAL(18,2) NOT NULL DEFAULT 0,
        amount DECIMAL(18,2) NOT NULL DEFAULT 0,
        variance_note VARCHAR(500) NULL, notes VARCHAR(500) NULL, sort INT NOT NULL DEFAULT 0,
        INDEX idx_ship_fda_items_fda (fda_id),
        CONSTRAINT fk_fda_items_fda FOREIGN KEY (fda_id) REFERENCES ship_fdas(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_payments(
        id VARCHAR(64) PRIMARY KEY,
        payment_no VARCHAR(40) NOT NULL UNIQUE,
        operation_id VARCHAR(64) NOT NULL, agency_id VARCHAR(64) NOT NULL,
        pda_id VARCHAR(64) NULL, fda_id VARCHAR(64) NULL,
        amount DECIMAL(18,2) NOT NULL DEFAULT 0, currency VARCHAR(10) NOT NULL DEFAULT 'USD',
        paid_at VARCHAR(30) NULL, method VARCHAR(30) NULL, reference VARCHAR(100) NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'recorded',
        recorded_by VARCHAR(64) NULL, confirmed_by VARCHAR(64) NULL, confirmed_at VARCHAR(30) NULL,
        notes VARCHAR(500) NULL, created_at VARCHAR(30) NOT NULL, updated_at VARCHAR(30) NULL, deleted_at VARCHAR(30) NULL,
        INDEX idx_ship_payments_op (operation_id, agency_id, status),
        CONSTRAINT fk_payments_op FOREIGN KEY (operation_id) REFERENCES ship_operations(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_exchange_rates(
        id VARCHAR(64) PRIMARY KEY,
        currency VARCHAR(10) NOT NULL, date VARCHAR(10) NOT NULL,
        rate DECIMAL(18,6) NOT NULL, base VARCHAR(10) NOT NULL DEFAULT 'USD',
        source VARCHAR(40) NULL, created_by VARCHAR(64) NULL, created_at VARCHAR(30) NOT NULL,
        UNIQUE KEY uq_rate (date, currency, base)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      -- S5 (v47): İletişim & Bildirim Merkezi
      CREATE TABLE IF NOT EXISTS ship_messages(
        id VARCHAR(64) PRIMARY KEY,
        context VARCHAR(20) NOT NULL, context_id VARCHAR(64) NOT NULL,
        agency_id VARCHAR(64) NOT NULL,
        from_side VARCHAR(10) NOT NULL DEFAULT 'internal',
        author VARCHAR(64) NULL, author_role VARCHAR(30) NULL,
        body VARCHAR(3000) NOT NULL,
        attachment_doc_id VARCHAR(64) NULL,
        read_at VARCHAR(30) NULL, read_by VARCHAR(64) NULL,
        created_at VARCHAR(30) NOT NULL, deleted_at VARCHAR(30) NULL,
        INDEX idx_ship_msg_ctx (context, context_id, agency_id, created_at),
        CONSTRAINT fk_msg_doc FOREIGN KEY (attachment_doc_id) REFERENCES ship_documents(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_notifications(
        id VARCHAR(64) PRIMARY KEY,
        event VARCHAR(40) NOT NULL,
        context VARCHAR(20) NULL, context_id VARCHAR(64) NULL, ref_no VARCHAR(40) NULL,
        agency_id VARCHAR(64) NULL, target_side VARCHAR(10) NOT NULL DEFAULT 'internal',
        title VARCHAR(200) NOT NULL, body VARCHAR(1000) NULL,
        severity VARCHAR(10) NOT NULL DEFAULT 'info',
        email_sent TINYINT NOT NULL DEFAULT 0,
        read_at VARCHAR(30) NULL, read_by VARCHAR(64) NULL,
        created_at VARCHAR(30) NOT NULL, deleted_at VARCHAR(30) NULL,
        INDEX idx_ship_notif_target (target_side, agency_id, created_at),
        INDEX idx_ship_notif_event (event, context_id, agency_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_notification_prefs(
        event VARCHAR(40) PRIMARY KEY,
        in_app TINYINT NOT NULL DEFAULT 1, email TINYINT NOT NULL DEFAULT 0,
        updated_by VARCHAR(64) NULL, updated_at VARCHAR(30) NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      -- S6 (v48): Maritime Intelligence — kural tabanlı (harici LLM YASAK)
      CREATE TABLE IF NOT EXISTS ship_ai_rules(
        agent VARCHAR(30) PRIMARY KEY,
        label VARCHAR(100) NOT NULL,
        description VARCHAR(500) NULL,
        params TEXT NOT NULL,
        active TINYINT NOT NULL DEFAULT 1,
        updated_by VARCHAR(64) NULL, updated_at VARCHAR(30) NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS ship_ai_insights(
        id VARCHAR(64) PRIMARY KEY,
        agent VARCHAR(30) NOT NULL,
        ref_type VARCHAR(20) NOT NULL, ref_id VARCHAR(64) NOT NULL, ref_no VARCHAR(40) NULL,
        agency_id VARCHAR(64) NULL,
        severity VARCHAR(10) NOT NULL DEFAULT 'info',
        title VARCHAR(200) NOT NULL, body VARCHAR(1000) NULL, suggestion VARCHAR(500) NULL,
        signature CHAR(64) NULL,
        status VARCHAR(15) NOT NULL DEFAULT 'new',
        status_by VARCHAR(64) NULL, status_at VARCHAR(30) NULL, note VARCHAR(500) NULL,
        computed_at VARCHAR(30) NOT NULL, created_at VARCHAR(30) NOT NULL, updated_at VARCHAR(30) NULL,
        INDEX idx_ship_ai_insights_open (agent, ref_id, status),
        INDEX idx_ship_ai_insights_status (status, computed_at),
        CONSTRAINT fk_ai_insight_rule FOREIGN KEY (agent) REFERENCES ship_ai_rules(agent)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      INSERT IGNORE INTO schema_migrations VALUES(1, UTC_TIMESTAMP());
      INSERT IGNORE INTO schema_migrations VALUES(2, UTC_TIMESTAMP());
      INSERT IGNORE INTO schema_migrations VALUES(3, UTC_TIMESTAMP());
      INSERT IGNORE INTO schema_migrations VALUES(4, UTC_TIMESTAMP());
      INSERT IGNORE INTO schema_migrations VALUES(5, UTC_TIMESTAMP());
      INSERT IGNORE INTO schema_migrations VALUES(6, UTC_TIMESTAMP());
    `);
    await this.ensureColumn('ship_rfqs', 'request_date', 'request_date VARCHAR(10) NULL');
    await this.ensureColumn('ship_rfqs', 'container_type', 'container_type VARCHAR(40) NULL');
    await this.ensureColumn('ship_rfqs', 'container_count', 'container_count INT NULL');
    await this.ensureColumn('ship_rfqs', 'container_features', 'container_features TEXT NULL');
    await this.ensureColumn('ship_rfqs', 'loading_country', 'loading_country VARCHAR(2) NULL');
    await this.ensureColumn('ship_rfqs', 'incoterm', 'incoterm VARCHAR(3) NULL');
    await this.ensureColumn('ship_rfqs', 'loading_address', 'loading_address TEXT NULL');
    await this.ensureColumn('ship_rfqs', 'delivery_address', 'delivery_address TEXT NULL');
    await this.ensureColumn('ship_rfqs', 'loading_port', 'loading_port VARCHAR(5) NULL');
    await this.ensureColumn('ship_rfqs', 'transshipment_port', 'transshipment_port VARCHAR(120) NULL');
    await this.ensureColumn('ship_rfqs', 'delivery_country', 'delivery_country VARCHAR(2) NULL');
    await this.ensureColumn('ship_rfqs', 'discharge_port', 'discharge_port VARCHAR(5) NULL');
    await this.ensureColumn('ship_rfqs', 'vessel_voyage', 'vessel_voyage VARCHAR(200) NULL');
    await this.ensureColumn('ship_rfqs', 'free_storage_entry', 'free_storage_entry VARCHAR(19) NULL');
    await this.ensureColumn('ship_rfqs', 'instructions_cut_off', 'instructions_cut_off VARCHAR(19) NULL');
    await this.ensureColumn('ship_rfqs', 'customs_cut_off', 'customs_cut_off VARCHAR(19) NULL');
    await this.ensureColumn('ship_quotations', 'transport_plan', 'transport_plan TEXT NULL');
    await this.ensureColumn('ship_quotations', 'revision_requested_at', 'revision_requested_at VARCHAR(30) NULL');
    await this.ensureColumn('ship_quotations', 'revision_requested_by', 'revision_requested_by VARCHAR(200) NULL');
  }

  /** İş portalı şeması (P0 iskelet + P1.1 üretici v2) — uretici/hizmet DB'leri ortak yapı. */
  /** Sigorta Acenteleri Portalı şeması (v49 — S1): RFQ→Teklif→Karşılaştırma→Seçim→Poliçe. */
  private async ensureInsuranceSchema() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS insurance_agencies(
        id VARCHAR(64) PRIMARY KEY,
        code VARCHAR(40) NULL, name VARCHAR(200) NOT NULL, legal_name VARCHAR(200) NULL,
        country VARCHAR(80) NULL, city VARCHAR(80) NULL, tax_id VARCHAR(60) NULL,
        email VARCHAR(160) NULL, phone VARCHAR(60) NULL, contact_person VARCHAR(120) NULL,
        website VARCHAR(200) NULL, address VARCHAR(400) NULL, notes TEXT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'approved', active INT NOT NULL DEFAULT 1,
        created_at VARCHAR(30) NOT NULL, updated_at VARCHAR(30) NULL, deleted_at VARCHAR(30) NULL,
        INDEX idx_ins_agencies_status (status, active)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_rfqs(
        id VARCHAR(64) PRIMARY KEY,
        rfq_no VARCHAR(40) NOT NULL UNIQUE,
        title VARCHAR(200) NOT NULL,
        commodity VARCHAR(160) NULL, product_desc TEXT NULL, hs_code VARCHAR(30) NULL,
        transport_mode VARCHAR(20) NULL, incoterms VARCHAR(10) NULL,
        origin_country VARCHAR(80) NULL, origin_port VARCHAR(120) NULL,
        dest_country VARCHAR(80) NULL, dest_port VARCHAR(120) NULL, transit_route VARCHAR(400) NULL,
        packing_type VARCHAR(120) NULL, container_type VARCHAR(60) NULL,
        quantity DOUBLE NULL, unit VARCHAR(30) NULL, weight_kg DOUBLE NULL,
        cargo_value DOUBLE NULL, currency VARCHAR(10) NOT NULL DEFAULT 'USD',
        coverage_requested TEXT NULL, requested_limit DOUBLE NULL,
        voyage_start VARCHAR(30) NULL, voyage_end VARCHAR(30) NULL,
        special_notes TEXT NULL, internal_notes TEXT NULL,
        renewed_from VARCHAR(64) NULL, renewed_at VARCHAR(30) NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'draft', priority VARCHAR(20) NOT NULL DEFAULT 'normal',
        created_by VARCHAR(64) NULL, created_at VARCHAR(30) NOT NULL, updated_at VARCHAR(30) NULL,
        INDEX idx_ins_rfqs_status (status, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_rfq_items(
        id VARCHAR(64) PRIMARY KEY,
        rfq_id VARCHAR(64) NOT NULL,
        line_no INT NOT NULL DEFAULT 0,
        commodity VARCHAR(160) NULL, hs_code VARCHAR(30) NULL,
        quantity DOUBLE NULL, unit VARCHAR(30) NULL,
        package_count INT NULL, gross_weight_kg DOUBLE NULL,
        cargo_value BIGINT NULL,
        note VARCHAR(300) NULL,
        created_at VARCHAR(30) NOT NULL,
        INDEX idx_ins_items_rfq (rfq_id, line_no)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_status_history(
        id VARCHAR(64) PRIMARY KEY,
        entity_type VARCHAR(30) NOT NULL,
        entity_id VARCHAR(64) NOT NULL,
        from_status VARCHAR(40) NULL, to_status VARCHAR(40) NOT NULL,
        actor VARCHAR(100) NULL, note VARCHAR(300) NULL,
        created_at VARCHAR(30) NOT NULL,
        INDEX idx_ins_hist_entity (entity_type, entity_id, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_rfq_agencies(
        id VARCHAR(64) PRIMARY KEY,
        rfq_id VARCHAR(64) NOT NULL,
        agency_id VARCHAR(64) NOT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'assigned', viewed_at VARCHAR(30) NULL, responded_at VARCHAR(30) NULL,
        created_at VARCHAR(30) NOT NULL,
        UNIQUE KEY uq_ins_rfq_agency (rfq_id, agency_id),
        INDEX idx_ins_rfq_ag (agency_id, status),
        CONSTRAINT fk_ins_rfq_ag_rfq FOREIGN KEY (rfq_id) REFERENCES insurance_rfqs(id) ON DELETE CASCADE,
        CONSTRAINT fk_ins_rfq_ag_agency FOREIGN KEY (agency_id) REFERENCES insurance_agencies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_quotes(
        id VARCHAR(64) PRIMARY KEY,
        quote_no VARCHAR(40) NULL,
        rfq_id VARCHAR(64) NOT NULL,
        agency_id VARCHAR(64) NOT NULL,
        revision INT NOT NULL DEFAULT 1,
        insurer_company VARCHAR(200) NOT NULL, branch VARCHAR(40) NOT NULL, icc_clause VARCHAR(20) NULL,
        insured_value BIGINT NOT NULL, currency VARCHAR(10) NOT NULL,
        premium_rate_bp INT NOT NULL, rate_source VARCHAR(500) NOT NULL,
        net_premium BIGINT NOT NULL, tax_bp INT NOT NULL DEFAULT 0,
        tax_amount BIGINT NOT NULL DEFAULT 0, charges_amount BIGINT NOT NULL DEFAULT 0,
        gross_premium BIGINT NOT NULL,
        deductible BIGINT NULL, coverage_limit BIGINT NULL,
        payment_terms VARCHAR(500) NULL, underwriting_notes TEXT NULL,
        valid_until VARCHAR(30) NOT NULL, status VARCHAR(30) NOT NULL DEFAULT 'draft',
        created_by VARCHAR(64) NULL, created_at VARCHAR(30) NOT NULL, updated_at VARCHAR(30) NULL,
        INDEX idx_ins_quotes_rfq (rfq_id, agency_id, revision)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_quote_coverages(
        id VARCHAR(64) PRIMARY KEY,
        quote_id VARCHAR(64) NOT NULL,
        name VARCHAR(200) NOT NULL, description TEXT NULL,
        coverage_limit BIGINT NULL, deductible BIGINT NULL, special_terms TEXT NULL,
        seq INT NOT NULL DEFAULT 0,
        INDEX idx_ins_qcov (quote_id),
        CONSTRAINT fk_ins_qcov_quote FOREIGN KEY (quote_id) REFERENCES insurance_quotes(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_policies(
        id VARCHAR(64) PRIMARY KEY,
        policy_no VARCHAR(40) NOT NULL UNIQUE,
        quote_id VARCHAR(64) NOT NULL,
        rfq_id VARCHAR(64) NOT NULL,
        agency_id VARCHAR(64) NOT NULL,
        insurer_company VARCHAR(200) NOT NULL, branch VARCHAR(40) NOT NULL, icc_clause VARCHAR(20) NULL,
        insured_value BIGINT NOT NULL, currency VARCHAR(10) NOT NULL,
        premium_rate_bp INT NOT NULL, rate_source VARCHAR(500) NULL,
        net_premium BIGINT NOT NULL, tax_amount BIGINT NOT NULL DEFAULT 0, charges_amount BIGINT NOT NULL DEFAULT 0,
        gross_premium BIGINT NOT NULL,
        deductible BIGINT NULL, coverage_limit BIGINT NULL,
        start_date VARCHAR(30) NOT NULL, end_date VARCHAR(30) NOT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'draft',
        issued_by VARCHAR(64) NULL, issued_at VARCHAR(30) NULL, notes TEXT NULL,
        created_by VARCHAR(64) NULL, created_at VARCHAR(30) NOT NULL, updated_at VARCHAR(30) NULL,
        INDEX idx_ins_policies_ag (agency_id, status), INDEX idx_ins_policies_quote (quote_id),
        CONSTRAINT fk_ins_pol_quote FOREIGN KEY (quote_id) REFERENCES insurance_quotes(id),
        CONSTRAINT fk_ins_pol_rfq FOREIGN KEY (rfq_id) REFERENCES insurance_rfqs(id),
        CONSTRAINT fk_ins_pol_agency FOREIGN KEY (agency_id) REFERENCES insurance_agencies(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_policy_coverages(
        id VARCHAR(64) PRIMARY KEY,
        policy_id VARCHAR(64) NOT NULL,
        name VARCHAR(200) NOT NULL, description TEXT NULL,
        coverage_limit BIGINT NULL, deductible BIGINT NULL, special_terms TEXT NULL,
        seq INT NOT NULL DEFAULT 0,
        INDEX idx_ins_pcov (policy_id),
        CONSTRAINT fk_ins_pcov_policy FOREIGN KEY (policy_id) REFERENCES insurance_policies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_rfq_messages(
        id VARCHAR(64) PRIMARY KEY,
        rfq_id VARCHAR(64) NOT NULL,
        agency_id VARCHAR(64) NULL,
        author_side VARCHAR(20) NOT NULL, author_name VARCHAR(120) NOT NULL,
        body TEXT NOT NULL, created_at VARCHAR(30) NOT NULL,
        INDEX idx_ins_msg (rfq_id, created_at),
        CONSTRAINT fk_ins_msg_rfq FOREIGN KEY (rfq_id) REFERENCES insurance_rfqs(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_audit(
        id VARCHAR(64) PRIMARY KEY,
        action VARCHAR(120) NOT NULL,
        agency_id VARCHAR(64) NULL, agency_name VARCHAR(200) NULL, actor VARCHAR(120) NULL,
        payload TEXT NULL, created_at VARCHAR(30) NOT NULL,
        INDEX idx_ins_audit (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_request_coverages(
        id VARCHAR(64) PRIMARY KEY,
        request_id VARCHAR(64) NOT NULL,
        name VARCHAR(200) NOT NULL, description TEXT NULL, special_conditions TEXT NULL,
        requested_limit BIGINT NULL, deductible_preference VARCHAR(200) NULL, seq INT NOT NULL DEFAULT 0,
        INDEX idx_ins_rcov (request_id),
        CONSTRAINT fk_ins_rcov_req FOREIGN KEY (request_id) REFERENCES insurance_rfqs(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_documents(
        id VARCHAR(64) PRIMARY KEY,
        category VARCHAR(30) NOT NULL,
        request_id VARCHAR(64) NULL, quote_id VARCHAR(64) NULL, policy_id VARCHAR(64) NULL, endorsement_id VARCHAR(64) NULL, claim_id VARCHAR(64) NULL,
        title VARCHAR(200) NOT NULL, doc_type VARCHAR(60) NULL, file_name VARCHAR(200) NULL, file_path VARCHAR(300) NULL, mime_type VARCHAR(80) NULL,
        file_size BIGINT NULL, sha256 CHAR(64) NULL, version_no INT NOT NULL DEFAULT 1, doc_date VARCHAR(30) NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'pending', review_note TEXT NULL,
        uploaded_by VARCHAR(64) NULL, uploaded_side VARCHAR(10) NOT NULL DEFAULT 'internal', share_with_agency INT NOT NULL DEFAULT 0,
        created_at VARCHAR(30) NOT NULL,
        INDEX idx_ins_docs_req (request_id, category), INDEX idx_ins_docs_pol (policy_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_shipments(
        id VARCHAR(64) PRIMARY KEY,
        request_id VARCHAR(64) NOT NULL,
        policy_id VARCHAR(64) NULL, shipment_ref VARCHAR(60) NOT NULL,
        commodity VARCHAR(160) NULL, quantity DOUBLE NULL, unit VARCHAR(30) NULL, insured_value DOUBLE NULL, currency VARCHAR(10) NULL,
        transport_mode VARCHAR(20) NULL, origin_port VARCHAR(120) NULL, dest_port VARCHAR(120) NULL,
        vessel_name VARCHAR(120) NULL, voyage_no VARCHAR(60) NULL, container_no VARCHAR(60) NULL,
        est_load_date VARCHAR(30) NULL, act_load_date VARCHAR(30) NULL, est_arrival_date VARCHAR(30) NULL, act_arrival_date VARCHAR(30) NULL,
        insurance_status VARCHAR(30) NOT NULL DEFAULT 'requested', shipment_status VARCHAR(30) NOT NULL DEFAULT 'planned',
        created_by VARCHAR(64) NULL, created_at VARCHAR(30) NOT NULL, updated_at VARCHAR(30) NULL,
        INDEX idx_ins_ship_req (request_id),
        CONSTRAINT fk_ins_ship_req FOREIGN KEY (request_id) REFERENCES insurance_rfqs(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_shipment_events(
        id VARCHAR(64) PRIMARY KEY, shipment_id VARCHAR(64) NOT NULL,
        event VARCHAR(60) NOT NULL, note TEXT NULL, actor VARCHAR(64) NULL, side VARCHAR(10) NOT NULL, created_at VARCHAR(30) NOT NULL,
        INDEX idx_ins_ship_ev (shipment_id),
        CONSTRAINT fk_ins_ship_ev FOREIGN KEY (shipment_id) REFERENCES insurance_shipments(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_coverage_alerts(
        id VARCHAR(64) PRIMARY KEY, request_id VARCHAR(64) NULL, policy_id VARCHAR(64) NULL, shipment_id VARCHAR(64) NULL,
        alert_type VARCHAR(40) NOT NULL, severity VARCHAR(20) NOT NULL DEFAULT 'info', message TEXT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'new', created_at VARCHAR(30) NOT NULL, resolved_at VARCHAR(30) NULL, resolved_by VARCHAR(64) NULL,
        INDEX idx_ins_alerts (status, alert_type)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_endorsements(
        id VARCHAR(64) PRIMARY KEY, endorsement_no VARCHAR(40) NULL, policy_id VARCHAR(64) NOT NULL,
        type VARCHAR(30) NOT NULL, reason VARCHAR(500) NOT NULL, old_value TEXT NULL, new_value TEXT NULL,
        extra_premium BIGINT NULL, refund_amount BIGINT NULL, currency VARCHAR(10) NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'requested',
        requested_by VARCHAR(64) NULL, requested_at VARCHAR(30) NOT NULL, responded_at VARCHAR(30) NULL, responded_by VARCHAR(64) NULL,
        decided_by VARCHAR(64) NULL, decided_at VARCHAR(30) NULL, notes TEXT NULL,
        INDEX idx_ins_end_pol (policy_id),
        CONSTRAINT fk_ins_end_pol FOREIGN KEY (policy_id) REFERENCES insurance_policies(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_claims(
        id VARCHAR(64) PRIMARY KEY, claim_no VARCHAR(40) NULL, policy_id VARCHAR(64) NOT NULL,
        request_id VARCHAR(64) NULL, shipment_ref VARCHAR(60) NULL, claim_date VARCHAR(30) NOT NULL, description TEXT NOT NULL,
        estimated_amount DOUBLE NULL, currency VARCHAR(10) NULL, status VARCHAR(30) NOT NULL DEFAULT 'reported',
        insurer_file_ref VARCHAR(80) NULL, reported_by VARCHAR(64) NULL, created_at VARCHAR(30) NOT NULL, updated_at VARCHAR(30) NULL,
        INDEX idx_ins_claims_pol (policy_id),
        CONSTRAINT fk_ins_claims_pol FOREIGN KEY (policy_id) REFERENCES insurance_policies(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_claim_events(
        id VARCHAR(64) PRIMARY KEY, claim_id VARCHAR(64) NOT NULL,
        event VARCHAR(60) NOT NULL, note TEXT NULL, actor VARCHAR(64) NULL, side VARCHAR(10) NOT NULL, created_at VARCHAR(30) NOT NULL,
        INDEX idx_ins_claim_ev (claim_id),
        CONSTRAINT fk_ins_claim_ev FOREIGN KEY (claim_id) REFERENCES insurance_claims(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_certificates(
        id VARCHAR(64) PRIMARY KEY, cert_no VARCHAR(40) NOT NULL UNIQUE,
        policy_id VARCHAR(64) NOT NULL, shipment_ref VARCHAR(60) NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'pending', doc_id VARCHAR(64) NULL,
        uploaded_by VARCHAR(100) NULL, uploaded_at VARCHAR(30) NULL,
        reviewed_by VARCHAR(100) NULL, reviewed_at VARCHAR(30) NULL, review_note TEXT NULL,
        created_at VARCHAR(30) NOT NULL, updated_at VARCHAR(30) NULL,
        INDEX idx_ins_certs_policy (policy_id, status),
        CONSTRAINT fk_ins_cert_pol FOREIGN KEY (policy_id) REFERENCES insurance_policies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_notifications(
        id VARCHAR(64) PRIMARY KEY, username VARCHAR(100) NOT NULL, agency_id VARCHAR(64) NULL,
        audience VARCHAR(10) NOT NULL, event_type VARCHAR(60) NOT NULL, entity_type VARCHAR(40) NOT NULL,
        entity_id VARCHAR(64) NULL, dedupe VARCHAR(80) NULL, title VARCHAR(300) NOT NULL, body TEXT NULL,
        email_status VARCHAR(10) NOT NULL DEFAULT 'disabled', email_error VARCHAR(300) NULL,
        read_at VARCHAR(30) NULL, created_at VARCHAR(30) NOT NULL,
        INDEX idx_ins_notif_user (username, read_at, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_tasks(
        id VARCHAR(64) PRIMARY KEY, assigned_to VARCHAR(100) NOT NULL, entity_type VARCHAR(40) NULL,
        entity_id VARCHAR(64) NULL, title VARCHAR(300) NOT NULL, due_at VARCHAR(10) NULL,
        status VARCHAR(10) NOT NULL DEFAULT 'open', created_by VARCHAR(100) NULL,
        created_at VARCHAR(30) NOT NULL, updated_at VARCHAR(30) NULL,
        INDEX idx_ins_tasks_user (assigned_to, status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_idempotency(
        id VARCHAR(80) PRIMARY KEY, scope VARCHAR(140) NOT NULL, endpoint VARCHAR(80) NOT NULL,
        request_hash VARCHAR(80) NOT NULL, status INT NOT NULL, response MEDIUMTEXT NOT NULL,
        created_at VARCHAR(30) NOT NULL,
        INDEX idx_ins_idem_lookup (scope, endpoint, id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_user_prefs(
        username VARCHAR(100) PRIMARY KEY, agency_id VARCHAR(64) NULL,
        muted_events TEXT NOT NULL, updated_at VARCHAR(30) NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_api_events(
        id VARCHAR(64) PRIMARY KEY, direction VARCHAR(10) NOT NULL, endpoint VARCHAR(120) NOT NULL,
        event_id VARCHAR(80) NULL, event_type VARCHAR(80) NULL, signature_valid INT NULL,
        status_code INT NOT NULL, request_hash VARCHAR(80) NULL, response_summary VARCHAR(300) NULL,
        error VARCHAR(300) NULL, created_at VARCHAR(30) NOT NULL,
        INDEX idx_ins_api_events_dir (direction, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_inbox_events(
        id VARCHAR(64) PRIMARY KEY, event_id VARCHAR(80) NOT NULL UNIQUE, event_type VARCHAR(80) NOT NULL,
        occurred_at VARCHAR(30) NULL, payload MEDIUMTEXT NOT NULL, signature_valid INT NOT NULL DEFAULT 0,
        status VARCHAR(20) NOT NULL DEFAULT 'received', note VARCHAR(300) NULL, processed_at VARCHAR(30) NULL,
        created_at VARCHAR(30) NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_outbox_events(
        id VARCHAR(64) PRIMARY KEY, event_type VARCHAR(80) NOT NULL, entity_type VARCHAR(40) NOT NULL,
        entity_id VARCHAR(64) NOT NULL, payload MEDIUMTEXT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'pending', attempts INT NOT NULL DEFAULT 0,
        last_error VARCHAR(300) NULL, delivered_at VARCHAR(30) NULL, created_at VARCHAR(30) NOT NULL,
        INDEX idx_ins_outbox_status (status, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_job_queue(
        id VARCHAR(64) PRIMARY KEY, type VARCHAR(60) NOT NULL, payload MEDIUMTEXT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'queued', attempts INT NOT NULL DEFAULT 0,
        max_attempts INT NOT NULL DEFAULT 5, next_run_at VARCHAR(30) NULL, last_error VARCHAR(300) NULL,
        created_by VARCHAR(100) NULL, created_at VARCHAR(30) NOT NULL, updated_at VARCHAR(30) NULL,
        INDEX idx_ins_jobs_due (status, next_run_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
      CREATE TABLE IF NOT EXISTS insurance_settings(
        ins_key VARCHAR(80) PRIMARY KEY, ins_value TEXT NOT NULL,
        updated_by VARCHAR(100) NULL, updated_at VARCHAR(30) NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
    `);
    // v50 — revize uyum kolonları + poliçe durum göçü
    for (const [t, c, d] of [
      ['insurance_quotes', 'cargo_value', 'cargo_value INTEGER NULL'],
      ['insurance_quotes', 'freight_value', 'freight_value INTEGER NULL'],
      ['insurance_quotes', 'other_charges', 'other_charges INTEGER NULL'],
      ['insurance_quotes', 'valuation_ratio_bp', 'valuation_ratio_bp INTEGER NULL'],
      ['insurance_quotes', 'revision_request_type', 'revision_request_type VARCHAR(40) NULL'],
      ['insurance_quote_coverages', 'exclusions', 'exclusions TEXT NULL'],
      ['insurance_policy_coverages', 'exclusions', 'exclusions TEXT NULL'],
      ['insurance_rfqs', 'production_country', 'production_country VARCHAR(60) NULL'],
      ['insurance_rfqs', 'incoterms_named_place', 'incoterms_named_place VARCHAR(120) NULL'],
      ['insurance_agencies', 'branches', 'branches TEXT NULL'],
      ['insurance_rfq_agencies', 'assignment_note', 'assignment_note VARCHAR(500) NULL'],
      ['insurance_endorsements', 'requested_source', "requested_source VARCHAR(10) NOT NULL DEFAULT 'internal'"],
      ['insurance_agencies', 'mfa_required', 'mfa_required INT NOT NULL DEFAULT 0'],
      ['insurance_policy_coverages', 'franchise', 'franchise INTEGER NULL'],
      ['insurance_policy_coverages', 'sub_limit', 'sub_limit INTEGER NULL'],
      ['insurance_policy_coverages', 'clause_ref', 'clause_ref VARCHAR(200) NULL'],
      ['insurance_rfqs', 'eximera_ref', 'eximera_ref VARCHAR(60) NULL'],
      ['insurance_rfqs', 'quote_deadline', 'quote_deadline VARCHAR(30) NULL'],
      ['insurance_rfqs', 'description', 'description TEXT NULL'],
      ['insurance_rfqs', 'origin_city', 'origin_city VARCHAR(80) NULL'],
      ['insurance_rfqs', 'dest_city', 'dest_city VARCHAR(80) NULL'],
      ['insurance_rfqs', 'transit_countries', 'transit_countries VARCHAR(200) NULL'],
      ['insurance_rfqs', 'producer_country', 'producer_country VARCHAR(80) NULL'],
      ['insurance_rfqs', 'package_count', 'package_count INT NULL'],
      ['insurance_rfqs', 'container_count', 'container_count INT NULL'],
      ['insurance_rfqs', 'net_weight_kg', 'net_weight_kg DOUBLE NULL'],
      ['insurance_rfqs', 'carrier_name', 'carrier_name VARCHAR(120) NULL'],
      ['insurance_rfqs', 'vessel_name', 'vessel_name VARCHAR(120) NULL'],
      ['insurance_rfqs', 'voyage_no', 'voyage_no VARCHAR(60) NULL'],
      ['insurance_rfqs', 'container_no', 'container_no VARCHAR(60) NULL'],
      ['insurance_rfqs', 'est_load_date', 'est_load_date VARCHAR(30) NULL'],
      ['insurance_rfqs', 'est_arrival_date', 'est_arrival_date VARCHAR(30) NULL'],
      ['insurance_rfqs', 'act_load_date', 'act_load_date VARCHAR(30) NULL'],
      ['insurance_rfqs', 'act_arrival_date', 'act_arrival_date VARCHAR(30) NULL'],
      ['insurance_rfqs', 'freight_value', 'freight_value DOUBLE NULL'],
      ['insurance_rfqs', 'other_charges', 'other_charges DOUBLE NULL'],
      ['insurance_rfqs', 'valuation_method', 'valuation_method VARCHAR(200) NULL'],
      ['insurance_rfqs', 'requested_insured_value', 'requested_insured_value DOUBLE NULL'],
      ['insurance_rfqs', 'gtip_verified', 'gtip_verified INT NOT NULL DEFAULT 0'],
      ['insurance_quotes', 'extra_premium', 'extra_premium BIGINT NOT NULL DEFAULT 0'],
      ['insurance_quotes', 'exclusions', 'exclusions TEXT NULL'],
      ['insurance_quotes', 'franchise', 'franchise BIGINT NULL'],
      ['insurance_quotes', 'sub_limit', 'sub_limit BIGINT NULL'],
      ['insurance_quotes', 'clause_reference', 'clause_reference VARCHAR(200) NULL'],
      ['insurance_quotes', 'policy_issue_days', 'policy_issue_days INT NULL'],
      ['insurance_quotes', 'required_docs', 'required_docs TEXT NULL'],
      ['insurance_quotes', 'risk_terms', 'risk_terms TEXT NULL'],
      ['insurance_quotes', 'insured_value_note', 'insured_value_note VARCHAR(500) NULL'],
      ['insurance_quote_coverages', 'franchise', 'franchise BIGINT NULL'],
      ['insurance_quote_coverages', 'sub_limit', 'sub_limit BIGINT NULL'],
      ['insurance_quote_coverages', 'clause_ref', 'clause_ref VARCHAR(200) NULL'],
      ['insurance_policies', 'insurer_policy_no', 'insurer_policy_no VARCHAR(80) NULL'],
      ['insurance_policies', 'policyholder', 'policyholder VARCHAR(200) NULL'],
      ['insurance_policies', 'insured_party', 'insured_party VARCHAR(200) NULL'],
      ['insurance_policies', 'beneficiary', 'beneficiary VARCHAR(200) NULL'],
      ['insurance_policies', 'issue_conditions', 'issue_conditions TEXT NULL'],
      // v56 FAZ F — yenileme akışı: poliçeden RFQ türetme kaynak bağları
      ['insurance_rfqs', 'renewed_from', 'renewed_from VARCHAR(64) NULL'],
      ['insurance_rfqs', 'renewed_at', 'renewed_at VARCHAR(30) NULL'],
      // v57 FAZ G — harç ayrı kalem (§8.3: vergi/harç/masraf üçlüsü)
      ['insurance_quotes', 'duty_amount', 'duty_amount BIGINT NOT NULL DEFAULT 0'],
      ['insurance_policies', 'duty_amount', 'duty_amount BIGINT NOT NULL DEFAULT 0'],
    ] as [string, string, string][]) await this.ensureColumn(t, c, d);
    await this.pool.query("UPDATE insurance_policies SET status='preparation' WHERE status='draft'");
  }

  private async ensureWorkSchema() {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS companies (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(200) NOT NULL,
        tax_id VARCHAR(60) NULL,
        country VARCHAR(80) NULL,
        currency VARCHAR(10) NOT NULL DEFAULT 'USD',
        sector VARCHAR(50) NOT NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NULL,
        deleted_at VARCHAR(30) NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    if (this.config.role === 'uretici') {
      await this.ensureColumn('companies', 'industry_sectors', 'industry_sectors TEXT NULL');
      await this.ensureColumn('companies', 'legal_name', 'legal_name TEXT NULL');
      await this.ensureColumn('companies', 'city', 'city TEXT NULL');
      await this.ensureColumn('companies', 'product_groups', 'product_groups TEXT NULL');
      await this.ensureColumn('companies', 'contact_person', 'contact_person TEXT NULL');
      await this.ensureColumn('companies', 'email', 'email TEXT NULL');
      await this.ensureColumn('companies', 'phone', 'phone TEXT NULL');
      await this.ensureColumn('companies', 'swift', 'swift TEXT NULL');
      await this.ensureColumn('companies', 'bank_info', 'bank_info TEXT NULL');
      await this.ensureColumn('companies', 'certificates', 'certificates TEXT NULL');
    }
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS records (
        id VARCHAR(64) PRIMARY KEY,
        collection VARCHAR(100) NOT NULL,
        owner VARCHAR(100) NOT NULL,
        payload MEDIUMTEXT NOT NULL,
        created_at VARCHAR(30) NOT NULL,
        INDEX idx_records_collection (collection, owner, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS manufacturer_profiles (
        id VARCHAR(64) PRIMARY KEY,
        company_id VARCHAR(64) NOT NULL UNIQUE,
        brand_name VARCHAR(150) NULL,
        city VARCHAR(80) NULL,
        address VARCHAR(400) NULL,
        website VARCHAR(200) NULL,
        founded_year INT NULL,
        trade_registry_no VARCHAR(60) NULL,
        company_type VARCHAR(60) NULL,
        main_sector VARCHAR(80) NULL,
        sub_sectors TEXT NULL,
        export_countries TEXT NULL,
        export_experience VARCHAR(600) NULL,
        employee_count INT NULL,
        facility_count INT NULL,
        monthly_capacity_note VARCHAR(300) NULL,
        presentation TEXT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'taslak',
        updated_by VARCHAR(100) NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS manufacturer_factories (
        id VARCHAR(64) PRIMARY KEY,
        company_id VARCHAR(64) NOT NULL,
        name VARCHAR(150) NOT NULL,
        country VARCHAR(80) NULL,
        city VARCHAR(80) NULL,
        address VARCHAR(400) NULL,
        production_area_m2 INT NULL,
        product_groups TEXT NULL,
        monthly_capacity INT NULL,
        annual_capacity INT NULL,
        capacity_unit VARCHAR(20) NULL DEFAULT 'adet',
        shift_count INT NULL,
        working_calendar VARCHAR(400) NULL,
        maintenance_note VARCHAR(300) NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NULL,
        deleted_at VARCHAR(30) NULL,
        INDEX idx_factories_company (company_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS factory_production_lines (
        id VARCHAR(64) PRIMARY KEY,
        factory_id VARCHAR(64) NOT NULL,
        name VARCHAR(120) NOT NULL,
        product_groups TEXT NULL,
        monthly_capacity INT NULL,
        status VARCHAR(20) NULL DEFAULT 'aktif',
        created_at VARCHAR(30) NOT NULL,
        INDEX idx_lines_factory (factory_id),
        CONSTRAINT fk_lines_factory FOREIGN KEY (factory_id) REFERENCES manufacturer_factories(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS capacity_history (
        id VARCHAR(64) PRIMARY KEY,
        company_id VARCHAR(64) NOT NULL,
        factory_id VARCHAR(64) NULL,
        monthly_capacity INT NULL,
        annual_capacity INT NULL,
        note VARCHAR(200) NULL,
        changed_by VARCHAR(100) NULL,
        created_at VARCHAR(30) NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS manufacturer_documents (
        id VARCHAR(64) PRIMARY KEY,
        company_id VARCHAR(64) NOT NULL,
        category VARCHAR(50) NOT NULL,
        title VARCHAR(200) NOT NULL,
        doc_no VARCHAR(100) NULL,
        issue_date VARCHAR(10) NULL,
        expiry_date VARCHAR(10) NULL,
        file_path VARCHAR(400) NULL,
        file_name VARCHAR(200) NULL,
        mime_type VARCHAR(100) NULL,
        file_size INT NULL,
        version_no INT NOT NULL DEFAULT 1,
        status VARCHAR(30) NOT NULL DEFAULT 'yuklendi',
        uploaded_by VARCHAR(100) NULL,
        verified_by VARCHAR(100) NULL,
        verified_at VARCHAR(30) NULL,
        created_at VARCHAR(30) NOT NULL,
        INDEX idx_docs_company (company_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS document_versions (
        id VARCHAR(64) PRIMARY KEY,
        document_id VARCHAR(64) NOT NULL,
        version_no INT NOT NULL,
        file_path VARCHAR(400) NULL,
        file_name VARCHAR(200) NULL,
        mime_type VARCHAR(100) NULL,
        file_size INT NULL,
        note VARCHAR(300) NULL,
        uploaded_by VARCHAR(100) NULL,
        created_at VARCHAR(30) NOT NULL,
        CONSTRAINT fk_versions_document FOREIGN KEY (document_id) REFERENCES manufacturer_documents(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS certificate_expiry_events (
        id VARCHAR(64) PRIMARY KEY,
        document_id VARCHAR(64) NOT NULL,
        company_id VARCHAR(64) NOT NULL,
        kind VARCHAR(30) NOT NULL,
        due_date VARCHAR(10) NOT NULL,
        notified_at VARCHAR(30) NULL,
        created_at VARCHAR(30) NOT NULL,
        CONSTRAINT fk_events_document FOREIGN KEY (document_id) REFERENCES manufacturer_documents(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS factory_audits (
        id VARCHAR(64) PRIMARY KEY,
        company_id VARCHAR(64) NOT NULL,
        factory_id VARCHAR(64) NULL,
        audit_date VARCHAR(10) NOT NULL,
        performed_by VARCHAR(100) NOT NULL,
        total_score DOUBLE NOT NULL DEFAULT 0,
        max_score DOUBLE NOT NULL DEFAULT 25,
        status VARCHAR(30) NOT NULL DEFAULT 'tamamlandi',
        note VARCHAR(500) NULL,
        created_at VARCHAR(30) NOT NULL,
        INDEX idx_audits_company (company_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS factory_audit_items (
        id VARCHAR(64) PRIMARY KEY,
        audit_id VARCHAR(64) NOT NULL,
        criterion_no INT NOT NULL,
        category VARCHAR(80) NOT NULL,
        question VARCHAR(300) NOT NULL,
        result VARCHAR(20) NOT NULL,
        note VARCHAR(300) NULL,
        created_at VARCHAR(30) NOT NULL,
        UNIQUE KEY uk_audit_criterion (audit_id, criterion_no),
        CONSTRAINT fk_audit_items_audit FOREIGN KEY (audit_id) REFERENCES factory_audits(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    // v3 iletişim alanları — mevcut tabloda yoksa ekle (MySQL 8: IF NOT EXISTS yok)
    try {
      const [cols] = await this.pool.query(`SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='manufacturer_profiles'`);
      const names = new Set((cols as Array<{ COLUMN_NAME: string }>).map(c => c.COLUMN_NAME));
      for (const [col, def] of [['contact_name', 'VARCHAR(150) NULL'], ['contact_email', 'VARCHAR(200) NULL'], ['contact_phone', 'VARCHAR(50) NULL']] as const) {
        if (!names.has(col)) await this.pool.query(`ALTER TABLE manufacturer_profiles ADD COLUMN ${col} ${def}`);
      }
    } catch { /* INFORMATION_SCHEMA kısıtlıysa şema CREATE'de zaten tam gelir */ }
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS product_categories (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(120) NOT NULL UNIQUE,
        sort_order INT NOT NULL DEFAULT 0,
        active TINYINT(1) NOT NULL DEFAULT 1,
        created_at VARCHAR(30) NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS manufacturer_products (
        id VARCHAR(64) PRIMARY KEY,
        company_id VARCHAR(64) NOT NULL,
        code VARCHAR(50) NULL,
        name VARCHAR(200) NOT NULL,
        category_id VARCHAR(64) NULL,
        hs_code VARCHAR(20) NULL,
        description TEXT NULL,
        unit VARCHAR(20) NULL,
        moq_quantity DOUBLE NULL,
        moq_note VARCHAR(300) NULL,
        lead_time_days INT NULL,
        price_min DOUBLE NULL,
        price_max DOUBLE NULL,
        price_currency VARCHAR(10) NULL,
        specs MEDIUMTEXT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'taslak',
        status_note VARCHAR(300) NULL,
        version_no INT NOT NULL DEFAULT 1,
        published_by VARCHAR(100) NULL,
        published_at VARCHAR(30) NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NULL,
        deleted_at VARCHAR(30) NULL,
        INDEX idx_products_company (company_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS product_versions (
        id VARCHAR(64) PRIMARY KEY,
        product_id VARCHAR(64) NOT NULL,
        version_no INT NOT NULL,
        payload MEDIUMTEXT NOT NULL,
        changed_by VARCHAR(100) NULL,
        created_at VARCHAR(30) NOT NULL,
        UNIQUE KEY uk_product_version (product_id, version_no),
        CONSTRAINT fk_product_versions_product FOREIGN KEY (product_id) REFERENCES manufacturer_products(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS capacity_plans (
        id VARCHAR(64) PRIMARY KEY,
        company_id VARCHAR(64) NOT NULL,
        factory_id VARCHAR(64) NOT NULL,
        period VARCHAR(7) NOT NULL,
        planned_monthly DOUBLE NULL,
        actual_monthly DOUBLE NULL,
        note VARCHAR(300) NULL,
        created_by VARCHAR(100) NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NULL,
        UNIQUE KEY uk_capacity_factory_period (factory_id, period),
        CONSTRAINT fk_capacity_plans_factory FOREIGN KEY (factory_id) REFERENCES manufacturer_factories(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    // v4 varsayılan ürün kategorileri (SQLite göçüyle aynı set)
    const DEFAULT_PRODUCT_CATEGORIES = ['Tekstil / Hazır Giyim', 'Gıda ve Tarım Ürünleri', 'Makine ve Yedek Parça', 'Mobilya ve Ağaç Ürünleri', 'İnşaat Malzemeleri', 'Kimya ve Plastik', 'Elektrik ve Elektronik', 'Ambalaj ve Baskı', 'Otomotiv Yan Sanayi', 'Diğer'];
    for (const [i, catName] of DEFAULT_PRODUCT_CATEGORIES.entries()) {
      await this.pool.query(`INSERT IGNORE INTO product_categories (id, name, sort_order, active, created_at) VALUES (?, ?, ?, 1, NOW())`, [randomUUID(), catName, i]);
    }
    // v5 — RFQ (EXM-RFQ) + teklif versiyonlama (SQLite göçüyle aynı set)
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS rfqs (
        id VARCHAR(64) PRIMARY KEY,
        rfq_no VARCHAR(40) UNIQUE NULL,
        title VARCHAR(200) NOT NULL,
        category_id VARCHAR(64) NULL,
        sector VARCHAR(40) NULL,
        description TEXT NULL,
        quantity DOUBLE NULL,
        quantity_unit VARCHAR(20) NULL,
        target_price DOUBLE NULL,
        target_currency VARCHAR(10) NULL,
        delivery_country VARCHAR(80) NULL,
        delivery_city VARCHAR(80) NULL,
        deadline VARCHAR(10) NULL,
        incoterm VARCHAR(5) NULL,
        buyer_name VARCHAR(150) NULL,
        buyer_contact VARCHAR(150) NULL,
        buyer_email VARCHAR(200) NULL,
        buyer_phone VARCHAR(50) NULL,
        buyer_ref VARCHAR(100) NULL,
        internal_note VARCHAR(1000) NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'taslak',
        winner_quote_id VARCHAR(64) NULL,
        created_by VARCHAR(100) NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NULL,
        deleted_at VARCHAR(30) NULL,
        INDEX idx_rfqs_status (status)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS rfq_assignments (
        id VARCHAR(64) PRIMARY KEY,
        rfq_id VARCHAR(64) NOT NULL,
        company_id VARCHAR(64) NOT NULL,
        note VARCHAR(500) NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'acik',
        assigned_by VARCHAR(100) NULL,
        created_at VARCHAR(30) NOT NULL,
        UNIQUE KEY uk_rfq_company (rfq_id, company_id),
        INDEX idx_rfq_assignments_company (company_id),
        CONSTRAINT fk_rfq_assignments_rfq FOREIGN KEY (rfq_id) REFERENCES rfqs(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS quotes (
        id VARCHAR(64) PRIMARY KEY,
        quote_no VARCHAR(40) UNIQUE NULL,
        rfq_id VARCHAR(64) NOT NULL,
        company_id VARCHAR(64) NOT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'gonderildi',
        price DOUBLE NULL,
        currency VARCHAR(10) NULL,
        lead_time_days INT NULL,
        valid_until VARCHAR(10) NULL,
        note TEXT NULL,
        version_no INT NOT NULL DEFAULT 1,
        decided_by VARCHAR(100) NULL,
        decided_at VARCHAR(30) NULL,
        decision_note VARCHAR(500) NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NULL,
        deleted_at VARCHAR(30) NULL,
        UNIQUE KEY uk_quote_rfq_company (rfq_id, company_id),
        INDEX idx_quotes_company (company_id),
        CONSTRAINT fk_quotes_rfq FOREIGN KEY (rfq_id) REFERENCES rfqs(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS quote_versions (
        id VARCHAR(64) PRIMARY KEY,
        quote_id VARCHAR(64) NOT NULL,
        version_no INT NOT NULL,
        payload MEDIUMTEXT NOT NULL,
        changed_by VARCHAR(100) NULL,
        created_at VARCHAR(30) NOT NULL,
        UNIQUE KEY uk_quote_version (quote_id, version_no),
        CONSTRAINT fk_quote_versions_quote FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS purchase_orders (
        id VARCHAR(64) PRIMARY KEY,
        po_no VARCHAR(40) UNIQUE NULL,
        quote_id VARCHAR(64) NULL,
        rfq_id VARCHAR(64) NULL,
        company_id VARCHAR(64) NOT NULL,
        title VARCHAR(200) NOT NULL,
        description TEXT NULL,
        quantity DOUBLE NULL,
        quantity_unit VARCHAR(20) NULL,
        unit_price DOUBLE NULL,
        currency VARCHAR(10) NULL,
        total_amount DOUBLE NULL,
        incoterm VARCHAR(5) NULL,
        delivery_country VARCHAR(80) NULL,
        delivery_city VARCHAR(80) NULL,
        order_date VARCHAR(10) NOT NULL,
        planned_delivery_date VARCHAR(10) NULL,
        revised_delivery_date VARCHAR(10) NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'gonderildi',
        delay_note VARCHAR(500) NULL,
        delay_reported_by VARCHAR(100) NULL,
        delay_reported_at VARCHAR(30) NULL,
        accepted_by VARCHAR(100) NULL,
        accepted_at VARCHAR(30) NULL,
        producer_note VARCHAR(500) NULL,
        decided_by VARCHAR(100) NULL,
        decided_at VARCHAR(30) NULL,
        decision_note VARCHAR(500) NULL,
        internal_note VARCHAR(1000) NULL,
        created_by VARCHAR(100) NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NULL,
        deleted_at VARCHAR(30) NULL,
        INDEX idx_pos_company (company_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS po_items (
        id VARCHAR(64) PRIMARY KEY,
        po_id VARCHAR(64) NOT NULL,
        product_id VARCHAR(64) NULL,
        name VARCHAR(200) NOT NULL,
        quantity DOUBLE NULL,
        unit VARCHAR(20) NULL,
        unit_price DOUBLE NULL,
        specs MEDIUMTEXT NULL,
        created_at VARCHAR(30) NOT NULL,
        INDEX idx_po_items_po (po_id),
        CONSTRAINT fk_po_items_po FOREIGN KEY (po_id) REFERENCES purchase_orders(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS po_stages (
        id VARCHAR(64) PRIMARY KEY,
        po_id VARCHAR(64) NOT NULL,
        stage_no INT NOT NULL,
        name VARCHAR(150) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'beklemede',
        planned_date VARCHAR(10) NULL,
        started_at VARCHAR(30) NULL,
        completed_at VARCHAR(30) NULL,
        note VARCHAR(500) NULL,
        updated_by VARCHAR(100) NULL,
        created_at VARCHAR(30) NOT NULL,
        UNIQUE KEY uk_po_stage (po_id, stage_no),
        INDEX idx_po_stages_po (po_id),
        CONSTRAINT fk_po_stages_po FOREIGN KEY (po_id) REFERENCES purchase_orders(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.ensureColumn('po_stages', 'created_at', 'created_at VARCHAR(30) NOT NULL');
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS samples (
        id VARCHAR(64) PRIMARY KEY,
        sample_no VARCHAR(40) UNIQUE NULL,
        rfq_id VARCHAR(64) NULL,
        po_id VARCHAR(64) NULL,
        company_id VARCHAR(64) NOT NULL,
        title VARCHAR(200) NOT NULL,
        product_id VARCHAR(64) NULL,
        quantity DOUBLE NULL,
        unit VARCHAR(20) NULL,
        note VARCHAR(500) NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'talep',
        courier VARCHAR(100) NULL,
        tracking_no VARCHAR(100) NULL,
        sent_date VARCHAR(10) NULL,
        received_date VARCHAR(10) NULL,
        decision_by VARCHAR(100) NULL,
        decision_at VARCHAR(30) NULL,
        decision_note VARCHAR(500) NULL,
        producer_note VARCHAR(500) NULL,
        created_by VARCHAR(100) NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NULL,
        deleted_at VARCHAR(30) NULL,
        INDEX idx_samples_company (company_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS integration_events (
        id VARCHAR(64) PRIMARY KEY,
        event_type VARCHAR(60) NOT NULL,
        idempotency_key VARCHAR(120) UNIQUE NOT NULL,
        entity_id VARCHAR(64) NULL,
        entity_table VARCHAR(60) NULL,
        payload MEDIUMTEXT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'pending',
        processed_at VARCHAR(30) NULL,
        error VARCHAR(500) NULL,
        created_at VARCHAR(30) NOT NULL,
        INDEX idx_integration_events_entity (entity_table, entity_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS qc_records (
        id VARCHAR(64) PRIMARY KEY,
        po_id VARCHAR(64) NOT NULL,
        company_id VARCHAR(64) NOT NULL,
        kind VARCHAR(30) NOT NULL,
        stage_no INT NULL,
        checked_by VARCHAR(100) NOT NULL,
        check_date VARCHAR(10) NOT NULL,
        sample_size INT NULL,
        defect_count INT NULL DEFAULT 0,
        result VARCHAR(20) NOT NULL,
        items MEDIUMTEXT NULL,
        note VARCHAR(500) NULL,
        created_at VARCHAR(30) NOT NULL,
        deleted_at VARCHAR(30) NULL,
        INDEX idx_qc_po (po_id),
        CONSTRAINT fk_qc_po FOREIGN KEY (po_id) REFERENCES purchase_orders(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS ncrs (
        id VARCHAR(64) PRIMARY KEY,
        ncr_no VARCHAR(40) UNIQUE NULL,
        po_id VARCHAR(64) NULL,
        qc_record_id VARCHAR(64) NULL,
        company_id VARCHAR(64) NOT NULL,
        title VARCHAR(200) NOT NULL,
        description TEXT NULL,
        severity VARCHAR(20) NOT NULL DEFAULT 'major',
        source VARCHAR(30) NOT NULL DEFAULT 'kalite_kontrol',
        status VARCHAR(30) NOT NULL DEFAULT 'acik',
        root_cause VARCHAR(1000) NULL,
        corrective_action VARCHAR(1000) NULL,
        responsible_person VARCHAR(100) NULL,
        due_date VARCHAR(10) NULL,
        closed_by VARCHAR(100) NULL,
        closed_at VARCHAR(30) NULL,
        closure_note VARCHAR(500) NULL,
        created_by VARCHAR(100) NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NULL,
        deleted_at VARCHAR(30) NULL,
        INDEX idx_ncrs_company (company_id),
        INDEX idx_ncrs_po (po_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS packaging_records (
        id VARCHAR(64) PRIMARY KEY,
        po_id VARCHAR(64) NOT NULL,
        company_id VARCHAR(64) NOT NULL,
        box_count INT NOT NULL,
        items_per_box INT NULL,
        net_weight_kg DOUBLE NULL,
        gross_weight_kg DOUBLE NULL,
        dims VARCHAR(200) NULL,
        packing_note VARCHAR(500) NULL,
        packed_by VARCHAR(100) NULL,
        packed_at VARCHAR(30) NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NULL,
        UNIQUE KEY uk_packaging_po (po_id),
        CONSTRAINT fk_packaging_po FOREIGN KEY (po_id) REFERENCES purchase_orders(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS dispatch_approvals (
        id VARCHAR(64) PRIMARY KEY,
        po_id VARCHAR(64) NOT NULL,
        company_id VARCHAR(64) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'beklemede',
        blockers VARCHAR(500) NULL,
        approved_by VARCHAR(100) NULL,
        approved_at VARCHAR(30) NULL,
        note VARCHAR(500) NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NULL,
        UNIQUE KEY uk_dispatch_po (po_id),
        CONSTRAINT fk_dispatch_po FOREIGN KEY (po_id) REFERENCES purchase_orders(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS role_permissions (
        id VARCHAR(64) PRIMARY KEY,
        role VARCHAR(50) NOT NULL,
        module VARCHAR(50) NOT NULL,
        can_view TINYINT(1) NOT NULL DEFAULT 0,
        can_edit TINYINT(1) NOT NULL DEFAULT 0,
        UNIQUE KEY uk_role_module (role, module)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`INSERT IGNORE INTO schema_migrations(version, applied_at) VALUES (1, NOW()), (2, NOW())`);
    await this.pool.query(`INSERT IGNORE INTO schema_migrations(version, applied_at) VALUES (3, NOW())`);
    await this.pool.query(`INSERT IGNORE INTO schema_migrations(version, applied_at) VALUES (4, NOW())`);
    await this.pool.query(`INSERT IGNORE INTO schema_migrations(version, applied_at) VALUES (5, NOW())`);
    await this.pool.query(`INSERT IGNORE INTO schema_migrations(version, applied_at) VALUES (6, NOW())`);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS po_invoices (
        id VARCHAR(64) PRIMARY KEY,
        invoice_no VARCHAR(30) UNIQUE NULL,
        po_id VARCHAR(64) NOT NULL,
        company_id VARCHAR(64) NOT NULL,
        kind VARCHAR(20) NOT NULL DEFAULT 'final',
        status VARCHAR(20) NOT NULL DEFAULT 'bekliyor',
        issue_date VARCHAR(30) NOT NULL,
        due_date VARCHAR(30) NULL,
        currency VARCHAR(10) NOT NULL DEFAULT 'USD',
        total_amount DOUBLE NOT NULL,
        paid_amount DOUBLE NOT NULL DEFAULT 0,
        items TEXT NULL,
        note VARCHAR(500) NULL,
        created_by VARCHAR(100) NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NULL,
        deleted_at VARCHAR(30) NULL,
        INDEX idx_po_invoices_company (company_id),
        INDEX idx_po_invoices_po (po_id),
        CONSTRAINT fk_po_invoices_po FOREIGN KEY (po_id) REFERENCES purchase_orders(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS po_payments (
        id VARCHAR(64) PRIMARY KEY,
        invoice_id VARCHAR(64) NOT NULL,
        company_id VARCHAR(64) NOT NULL,
        amount DOUBLE NOT NULL,
        currency VARCHAR(10) NOT NULL DEFAULT 'USD',
        paid_at VARCHAR(30) NOT NULL,
        method VARCHAR(20) NOT NULL DEFAULT 'havale',
        reference VARCHAR(100) NULL,
        note VARCHAR(500) NULL,
        recorded_by VARCHAR(100) NULL,
        created_at VARCHAR(30) NOT NULL,
        INDEX idx_po_payments_invoice (invoice_id),
        CONSTRAINT fk_po_payments_invoice FOREIGN KEY (invoice_id) REFERENCES po_invoices(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS po_messages (
        id VARCHAR(64) PRIMARY KEY,
        po_id VARCHAR(64) NOT NULL,
        company_id VARCHAR(64) NOT NULL,
        sender_side VARCHAR(10) NOT NULL,
        sender_name VARCHAR(100) NOT NULL,
        body VARCHAR(4000) NOT NULL,
        read_at VARCHAR(30) NULL,
        created_at VARCHAR(30) NOT NULL,
        INDEX idx_po_messages_po (po_id),
        CONSTRAINT fk_po_messages_po FOREIGN KEY (po_id) REFERENCES purchase_orders(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`INSERT IGNORE INTO schema_migrations(version, applied_at) VALUES (7, NOW())`);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS ai_rules (
        id VARCHAR(64) PRIMARY KEY,
        rule_key VARCHAR(50) UNIQUE NULL,
        assistant_id VARCHAR(20) NOT NULL,
        pattern VARCHAR(200) NOT NULL,
        reply VARCHAR(2000) NOT NULL,
        priority INT NOT NULL DEFAULT 100,
        enabled TINYINT(1) NOT NULL DEFAULT 1,
        updated_by VARCHAR(100) NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NULL,
        INDEX idx_ai_rules_assistant (assistant_id, enabled)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS assistant_sessions (
        id VARCHAR(64) PRIMARY KEY,
        assistant_id VARCHAR(20) NOT NULL,
        company_id VARCHAR(64) NULL,
        title VARCHAR(200) NOT NULL,
        created_by VARCHAR(100) NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NOT NULL,
        INDEX idx_asst_sess_company (company_id, updated_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS assistant_messages (
        id VARCHAR(64) PRIMARY KEY,
        session_id VARCHAR(64) NOT NULL,
        role VARCHAR(10) NOT NULL,
        content VARCHAR(4000) NOT NULL,
        intent VARCHAR(40) NULL,
        created_at VARCHAR(30) NOT NULL,
        INDEX idx_asst_msg_session (session_id, created_at),
        CONSTRAINT fk_asst_msg_session FOREIGN KEY (session_id) REFERENCES assistant_sessions(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    await this.pool.query(`INSERT IGNORE INTO schema_migrations(version, applied_at) VALUES (8, NOW())`);
    await this.pool.query(`INSERT IGNORE INTO schema_migrations(version, applied_at) VALUES (9, NOW())`);
  }

  private async ensureMainSchema() {
await this.pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(64) PRIMARY KEY,
        username VARCHAR(100) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL,
        created_at VARCHAR(30) NOT NULL,
        company_id VARCHAR(64) NULL,
        active TINYINT(1) NOT NULL DEFAULT 1
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci,
      INDEX idx_users_company (company_id)
    `);
    // company_id portal DB'sindeki companies'e mantıksal referanstır (çapraz-DB FK yok)

await this.pool.query(`
      CREATE TABLE IF NOT EXISTS sessions (
        token_hash VARCHAR(64) PRIMARY KEY,
        user_id VARCHAR(64) NOT NULL,
        expires_at BIGINT NOT NULL,
        INDEX idx_sessions_user (user_id),
        CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

await this.pool.query(`
      CREATE TABLE IF NOT EXISTS records (
        id VARCHAR(64) PRIMARY KEY,
        collection VARCHAR(100) NOT NULL,
        owner VARCHAR(100) NOT NULL,
        payload LONGTEXT NOT NULL,
        created_at VARCHAR(30) NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci,
      INDEX idx_records_col (collection, owner, created_at)
    `);

await this.pool.query(`INSERT IGNORE INTO schema_migrations VALUES (1, NOW())`);

await this.pool.query(`INSERT IGNORE INTO schema_migrations VALUES (2, NOW())`);

await this.pool.query(`INSERT IGNORE INTO schema_migrations VALUES (3, NOW())`);

await this.ensureColumn('users', 'company_id', 'company_id VARCHAR(64) NULL');

await this.ensureColumn('users', 'active', 'active TINYINT(1) NOT NULL DEFAULT 1');

await this.ensureColumn('users', 'email', 'email VARCHAR(200) NULL');
  }

  private async ensureWxmSchema() {
await this.pool.query(`
      CREATE TABLE IF NOT EXISTS app_state (
        scope VARCHAR(50) NOT NULL,
        key VARCHAR(200) NOT NULL,
        value LONGTEXT,
        revision INT NOT NULL DEFAULT 1,
        updated_at VARCHAR(30) NOT NULL,
        PRIMARY KEY (scope, key)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
  }

  private async ensurePortalSchema() {
await this.pool.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INT PRIMARY KEY,
        applied_at VARCHAR(30) NOT NULL
      )
    `);

await this.pool.query(`
      CREATE TABLE IF NOT EXISTS records (
        id VARCHAR(64) PRIMARY KEY,
        collection VARCHAR(100) NOT NULL,
        owner VARCHAR(100) NOT NULL,
        payload LONGTEXT NOT NULL,
        created_at VARCHAR(30) NOT NULL,
        INDEX idx_records_collection (collection, owner, created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

await this.pool.query(`
      CREATE TABLE IF NOT EXISTS companies (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(200) NOT NULL,
        tax_id VARCHAR(50),
        country VARCHAR(100),
        currency VARCHAR(10) NOT NULL DEFAULT 'USD',
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NOT NULL,
        deleted_at VARCHAR(30) NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

    await this.ensureColumn('companies', 'legal_name', 'legal_name TEXT NULL');
    await this.ensureColumn('companies', 'city', 'city TEXT NULL');
    await this.ensureColumn('companies', 'product_groups', 'product_groups TEXT NULL');
    await this.ensureColumn('companies', 'contact_person', 'contact_person TEXT NULL');
    await this.ensureColumn('companies', 'email', 'email TEXT NULL');
    await this.ensureColumn('companies', 'phone', 'phone TEXT NULL');
    await this.ensureColumn('companies', 'swift', 'swift TEXT NULL');
    await this.ensureColumn('companies', 'bank_info', 'bank_info TEXT NULL');
    await this.ensureColumn('companies', 'certificates', 'certificates TEXT NULL');

await this.pool.query(`
      CREATE TABLE IF NOT EXISTS quotation_requests (
        id VARCHAR(64) PRIMARY KEY,
        company_id VARCHAR(64) NOT NULL,
        product_name VARCHAR(300) NOT NULL,
        category VARCHAR(200),
        specifications LONGTEXT,
        quantity DOUBLE NOT NULL,
        unit VARCHAR(50) NOT NULL,
        target_price DOUBLE,
        origin_preference VARCHAR(200),
        delivery_country VARCHAR(100),
        delivery_point VARCHAR(200),
        incoterms VARCHAR(50),
        delivery_time VARCHAR(200),
        packaging VARCHAR(200),
        quality_requirements LONGTEXT,
        notes LONGTEXT,
        status VARCHAR(50) NOT NULL DEFAULT 'new',
        created_by VARCHAR(64) NOT NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NOT NULL,
        deleted_at VARCHAR(30) NULL,
        INDEX idx_req_company (company_id, created_at),
        CONSTRAINT fk_req_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

await this.pool.query(`
      CREATE TABLE IF NOT EXISTS quotations (
        id VARCHAR(64) PRIMARY KEY,
        request_id VARCHAR(64) NOT NULL,
        company_id VARCHAR(64) NOT NULL,
        quote_number VARCHAR(50) NOT NULL,
        quote_date VARCHAR(30) NOT NULL,
        valid_until VARCHAR(30),
        product_name VARCHAR(300) NOT NULL,
        quantity DOUBLE NOT NULL,
        unit_price DOUBLE NOT NULL,
        total_price DOUBLE NOT NULL,
        currency VARCHAR(10) NOT NULL,
        incoterms VARCHAR(50),
        payment_terms VARCHAR(200),
        delivery_time VARCHAR(200),
        technical_terms LONGTEXT,
        notes LONGTEXT,
        status VARCHAR(50) NOT NULL DEFAULT 'sent',
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NOT NULL,
        INDEX idx_quot_company (company_id, created_at),
        INDEX idx_quot_request (request_id),
        CONSTRAINT fk_quot_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
        CONSTRAINT fk_quot_request FOREIGN KEY (request_id) REFERENCES quotation_requests(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

await this.pool.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id VARCHAR(64) PRIMARY KEY,
        quotation_id VARCHAR(64) NOT NULL,
        company_id VARCHAR(64) NOT NULL,
        order_number VARCHAR(50) NOT NULL UNIQUE,
        order_date VARCHAR(30) NOT NULL,
        product_name VARCHAR(300) NOT NULL,
        quantity DOUBLE NOT NULL,
        unit_price DOUBLE NOT NULL,
        total_price DOUBLE NOT NULL,
        currency VARCHAR(10) NOT NULL,
        incoterms VARCHAR(50),
        delivery_address VARCHAR(500),
        origin_country VARCHAR(100),
        estimated_delivery VARCHAR(30),
        status VARCHAR(50) NOT NULL DEFAULT 'confirmed',
        lot_number VARCHAR(100) NULL,
        specification LONGTEXT NULL,
        quality_status VARCHAR(30) NOT NULL DEFAULT 'pending',
        quality_note VARCHAR(500) NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NOT NULL,
        deleted_at VARCHAR(30) NULL,
        INDEX idx_ord_company (company_id, created_at),
        CONSTRAINT fk_ord_quotation FOREIGN KEY (quotation_id) REFERENCES quotations(id) ON DELETE CASCADE,
        CONSTRAINT fk_ord_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

await this.pool.query(`
      CREATE TABLE IF NOT EXISTS order_status_history (
        id VARCHAR(64) PRIMARY KEY,
        order_id VARCHAR(64) NOT NULL,
        status VARCHAR(50) NOT NULL,
        note LONGTEXT,
        created_by VARCHAR(64),
        created_at VARCHAR(30) NOT NULL,
        INDEX idx_hist_order (order_id, created_at),
        CONSTRAINT fk_hist_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

await this.pool.query(`
      CREATE TABLE IF NOT EXISTS order_operations (
        id VARCHAR(64) PRIMARY KEY,
        order_id VARCHAR(64) NOT NULL,
        company_id VARCHAR(64) NOT NULL,
        stage VARCHAR(50) NOT NULL,
        status VARCHAR(50) NOT NULL DEFAULT 'pending',
        planned_date VARCHAR(30),
        actual_date VARCHAR(30),
        carrier VARCHAR(200),
        tracking_number VARCHAR(200),
        location VARCHAR(200),
        note LONGTEXT,
        created_by VARCHAR(64),
        updated_by VARCHAR(64),
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NOT NULL,
        INDEX idx_op_order (order_id, created_at),
        INDEX idx_op_company (company_id, created_at),
        CONSTRAINT fk_op_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        CONSTRAINT fk_op_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

await this.pool.query(`
      CREATE TABLE IF NOT EXISTS order_documents (
        id VARCHAR(64) PRIMARY KEY,
        order_id VARCHAR(64) NOT NULL,
        company_id VARCHAR(64) NOT NULL,
        document_type VARCHAR(50) NOT NULL,
        title VARCHAR(300) NOT NULL,
        content LONGTEXT,
        file_name VARCHAR(300),
        mime_type VARCHAR(100),
        created_by VARCHAR(64),
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NOT NULL,
        INDEX idx_doc_order (order_id, created_at),
        INDEX idx_doc_company (company_id, created_at),
        CONSTRAINT fk_doc_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        CONSTRAINT fk_doc_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

await this.pool.query(`
      CREATE TABLE IF NOT EXISTS portal_notifications (
        id VARCHAR(64) PRIMARY KEY,
        company_id VARCHAR(64) NOT NULL,
        order_id VARCHAR(64),
        title VARCHAR(300) NOT NULL,
        message LONGTEXT NOT NULL,
        level VARCHAR(20) NOT NULL DEFAULT 'info',
        is_read TINYINT(1) NOT NULL DEFAULT 0,
        created_at VARCHAR(30) NOT NULL,
        INDEX idx_notif_company (company_id, created_at),
        CONSTRAINT fk_notif_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

await this.ensureColumn('orders', 'product_category', 'product_category VARCHAR(100) NULL');

await this.ensureColumn('orders', 'transport_mode', 'transport_mode VARCHAR(20) NULL');

await this.ensureColumn('orders', 'carrier', 'carrier VARCHAR(200) NULL');

await this.ensureColumn('orders', 'forwarder', 'forwarder VARCHAR(200) NULL');

await this.ensureColumn('orders', 'container_number', 'container_number VARCHAR(100) NULL');

await this.ensureColumn('orders', 'seal_number', 'seal_number VARCHAR(100) NULL');

await this.ensureColumn('orders', 'vessel_name', 'vessel_name VARCHAR(200) NULL');

await this.ensureColumn('orders', 'booking_number', 'booking_number VARCHAR(100) NULL');

await this.ensureColumn('orders', 'bl_number', 'bl_number VARCHAR(100) NULL');

await this.ensureColumn('orders', 'loading_country', 'loading_country VARCHAR(100) NULL');

await this.ensureColumn('orders', 'destination_country', 'destination_country VARCHAR(100) NULL');

await this.ensureColumn('orders', 'loading_port', 'loading_port VARCHAR(200) NULL');

await this.ensureColumn('orders', 'destination_port', 'destination_port VARCHAR(200) NULL');

await this.ensureColumn('orders', 'etd', 'etd VARCHAR(50) NULL');

await this.ensureColumn('orders', 'eta', 'eta VARCHAR(50) NULL');

await this.ensureColumn('orders', 'actual_departure', 'actual_departure VARCHAR(50) NULL');

await this.ensureColumn('orders', 'actual_arrival', 'actual_arrival VARCHAR(50) NULL');

await this.ensureColumn('orders', 'lot_number', 'lot_number VARCHAR(100) NULL');

await this.ensureColumn('orders', 'specification', 'specification LONGTEXT NULL');

await this.ensureColumn('orders', 'quality_note', 'quality_note VARCHAR(500) NULL');

await this.pool.query(`
      CREATE TABLE IF NOT EXISTS documents (
        id VARCHAR(64) PRIMARY KEY,
        order_id VARCHAR(64) NOT NULL,
        company_id VARCHAR(64) NOT NULL,
        category VARCHAR(60) NOT NULL,
        title VARCHAR(300) NOT NULL,
        is_draft TINYINT(1) NOT NULL DEFAULT 0,
        validity_date VARCHAR(30) NULL,
        current_version INT NOT NULL DEFAULT 1,
        deleted_at VARCHAR(30) NULL,
        created_by VARCHAR(64) NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NOT NULL,
        INDEX idx_docs_order (order_id, created_at),
        CONSTRAINT fk_docs_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        CONSTRAINT fk_docs_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

await this.pool.query(`
      CREATE TABLE IF NOT EXISTS document_versions (
        id VARCHAR(64) PRIMARY KEY,
        document_id VARCHAR(64) NOT NULL,
        version_no INT NOT NULL,
        file_path VARCHAR(300) NULL,
        file_name VARCHAR(300) NULL,
        mime_type VARCHAR(120) NULL,
        size_bytes BIGINT NULL,
        content LONGTEXT NULL,
        note VARCHAR(500) NULL,
        created_by VARCHAR(64) NULL,
        created_at VARCHAR(30) NOT NULL,
        UNIQUE KEY uq_docver (document_id, version_no),
        CONSTRAINT fk_docver_doc FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

await this.pool.query(`
      CREATE TABLE IF NOT EXISTS invoices (
        id VARCHAR(64) PRIMARY KEY,
        order_id VARCHAR(64) NOT NULL,
        company_id VARCHAR(64) NOT NULL,
        invoice_number VARCHAR(100) NOT NULL,
        amount DOUBLE NOT NULL,
        currency VARCHAR(10) NOT NULL,
        kind VARCHAR(20) NOT NULL DEFAULT 'final',
        due_date VARCHAR(30) NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'issued',
        note VARCHAR(500) NULL,
        created_by VARCHAR(64) NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NOT NULL,
        INDEX idx_inv_order (order_id, created_at),
        CONSTRAINT fk_inv_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        CONSTRAINT fk_inv_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

await this.pool.query(`
      CREATE TABLE IF NOT EXISTS payments (
        id VARCHAR(64) PRIMARY KEY,
        order_id VARCHAR(64) NOT NULL,
        company_id VARCHAR(64) NOT NULL,
        invoice_id VARCHAR(64) NULL,
        installment_no INT NULL,
        amount DOUBLE NOT NULL,
        currency VARCHAR(10) NOT NULL,
        kind VARCHAR(20) NOT NULL DEFAULT 'advance',
        due_date VARCHAR(30) NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'planned',
        declared_by VARCHAR(64) NULL,
        declared_at VARCHAR(30) NULL,
        declared_reference VARCHAR(200) NULL,
        declared_amount DOUBLE NULL,
        verified_by VARCHAR(64) NULL,
        verified_at VARCHAR(30) NULL,
        reject_reason VARCHAR(500) NULL,
        paid_at VARCHAR(30) NULL,
        note VARCHAR(500) NULL,
        created_by VARCHAR(64) NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NOT NULL,
        INDEX idx_pay_order (order_id, created_at),
        CONSTRAINT fk_pay_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        CONSTRAINT fk_pay_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

await this.pool.query(`
      CREATE TABLE IF NOT EXISTS support_tickets (
        id VARCHAR(64) PRIMARY KEY,
        company_id VARCHAR(64) NOT NULL,
        order_id VARCHAR(64) NULL,
        ticket_number VARCHAR(50) NOT NULL UNIQUE,
        subject VARCHAR(300) NOT NULL,
        category VARCHAR(50) NOT NULL DEFAULT 'other',
        priority VARCHAR(20) NOT NULL DEFAULT 'normal',
        status VARCHAR(30) NOT NULL DEFAULT 'open',
        created_by VARCHAR(64) NULL,
        closed_at VARCHAR(30) NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NOT NULL,
        INDEX idx_tickets_company (company_id, created_at),
        CONSTRAINT fk_tickets_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

await this.pool.query(`
      CREATE TABLE IF NOT EXISTS ticket_messages (
        id VARCHAR(64) PRIMARY KEY,
        ticket_id VARCHAR(64) NOT NULL,
        author VARCHAR(64) NULL,
        author_role VARCHAR(20) NOT NULL,
        message LONGTEXT NOT NULL,
        created_at VARCHAR(30) NOT NULL,
        INDEX idx_tmsg_ticket (ticket_id, created_at),
        CONSTRAINT fk_tmsg_ticket FOREIGN KEY (ticket_id) REFERENCES support_tickets(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

await this.pool.query(`
      CREATE TABLE IF NOT EXISTS ai_conversation_sessions (
        id VARCHAR(64) PRIMARY KEY,
        company_id VARCHAR(64) NULL,
        assistant VARCHAR(30) NOT NULL,
        title VARCHAR(200) NOT NULL,
        created_by VARCHAR(64) NULL,
        created_at VARCHAR(30) NOT NULL,
        updated_at VARCHAR(30) NOT NULL,
        INDEX idx_aisess_company (company_id, updated_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

await this.pool.query(`
      CREATE TABLE IF NOT EXISTS ai_conversation_messages (
        id VARCHAR(64) PRIMARY KEY,
        session_id VARCHAR(64) NOT NULL,
        role VARCHAR(20) NOT NULL,
        content LONGTEXT NOT NULL,
        intent VARCHAR(60) NULL,
        created_at VARCHAR(30) NOT NULL,
        INDEX idx_aimsg_session (session_id, created_at),
        CONSTRAINT fk_aimsg_session FOREIGN KEY (session_id) REFERENCES ai_conversation_sessions(id) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);

await this.pool.query(`
      CREATE TABLE IF NOT EXISTS ai_feedback (
        id VARCHAR(64) PRIMARY KEY,
        message_id VARCHAR(64) NOT NULL,
        session_id VARCHAR(64) NULL,
        helpful TINYINT(1) NOT NULL,
        comment VARCHAR(500) NULL,
        created_by VARCHAR(64) NULL,
        created_at VARCHAR(30) NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
await this.ensureColumn("orders", "quality_status", "quality_status VARCHAR(30) NOT NULL DEFAULT 'pending'");

await this.pool.query(`INSERT IGNORE INTO documents(id,order_id,company_id,category,title,is_draft,current_version,created_by,created_at,updated_at) SELECT id,order_id,company_id,document_type,title,0,1,created_by,created_at,updated_at FROM order_documents`);

await this.pool.query(`INSERT IGNORE INTO document_versions(id,document_id,version_no,file_name,mime_type,content,created_by,created_at) SELECT LOWER(REPLACE(UUID(),'-','')),id,1,file_name,mime_type,content,created_by,created_at FROM order_documents`);

await this.pool.query(`INSERT IGNORE INTO schema_migrations VALUES (5, NOW())`);

await this.pool.query(`INSERT IGNORE INTO schema_migrations VALUES (6, NOW())`);

await this.pool.query(`INSERT IGNORE INTO schema_migrations VALUES (7, NOW())`);

await this.pool.query(`INSERT IGNORE INTO schema_migrations VALUES (9, NOW())`);

  }

  private async ensureColumn(table: string, column: string, ddl: string) {
    const [rows] = await this.pool.query<RowDataPacket[]>(`SHOW COLUMNS FROM ${table}`);
    if (!rows.some((c: any) => c.Field === column)) {
      await this.pool.query(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
    }
  }

  // ── Transaction ────────────────────────────────────────────────────
  async transaction<T>(fn: () => Promise<T> | T): Promise<T> {
    const conn = await this.pool.getConnection();
    await conn.beginTransaction();
    try {
      const result = await fn();
      await conn.commit();
      return result;
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      conn.release();
    }
  }

  // ── app_state CRUD ─────────────────────────────────────────────────
  async get(key: string, scope = 'global'): Promise<StateRow | undefined> {
    const [rows] = await this.pool.query<RowDataPacket[]>(
      'SELECT key, value, revision FROM app_state WHERE scope=? AND key=?', [scope, key]
    );
    return rows[0] as StateRow | undefined;
  }

  async json<T>(key: string, fallback: T, scope = 'global'): Promise<T> {
    const row = await this.get(key, scope);
    return row ? JSON.parse(row.value) : fallback;
  }

  async rows(scope = 'global'): Promise<StateRow[]> {
    const [rows] = await this.pool.query<RowDataPacket[]>(
      'SELECT key, value, revision FROM app_state WHERE scope=?', [scope]
    );
    return rows as unknown as StateRow[];
  }

  async put(key: string, value: string, scope = 'global'): Promise<StateRow> {
    await this.pool.query(
      `INSERT INTO app_state(scope,key,value,revision,updated_at) VALUES(?,?,?,1,NOW())
       ON DUPLICATE KEY UPDATE value=VALUES(value), revision=app_state.revision+1, updated_at=NOW()`,
      [scope, key, value]
    );
    const row = await this.get(key, scope);
    if (!row) throw new Error(`Row not found after put: ${key}`);
    return row;
  }

  async batch(changes: { key: string; value: string | null; revision: number; scope: string }[]) {
    return this.transaction(async () => {
      const result: StateRow[] = [];
      for (const c of changes) {
        const previous = await this.get(c.key, c.scope);
        if ((previous?.revision ?? 0) !== c.revision) throw new ConflictError(`Başka bir oturum bu veriyi değiştirdi: ${c.key}`);
        result.push(await this.put(c.key, c.value ?? 'null', c.scope));
      }
      return result;
    });
  }

  // ── Seed ──────────────────────────────────────────────────────────
  async seed() {
    // Yalnız wxm deposu: vitrin/admin paneli içerik varsayılanları.
    // (Demo hesabı kaldırıldı; çapraz-modül seed'ler database.ts seedAllStores'ta.)
    if ((this.config.role || 'main') !== 'wxm') return;
    // Eski kurulumlardan kalan 'demo' kullanıcısı temizlenir (ANA şemasında).
    if ((this.config.role || 'main') === 'main') { /* main rolünde seed yok */ }
    const defaults: Record<string, unknown> = {
      wxm_header: DEFAULT_HEADER, wxm_footer: DEFAULT_FOOTER, wxm_themes: DEFAULT_THEMES,
      wxm_active_theme_id: 'eximera-corporate', wxm_pages: ALL_SYSTEM_PAGES,
      wxm_forms: [...DEFAULT_FORMS.map(f => ({ ...f, submissionsCount: 0 })), { id: 'form-partner', name: 'Sales partner application', type: 'lead', fields: [], submissionsCount: 0 }], wxm_submissions: [], wxm_logs: [],
      wxm_analytics: DEFAULT_ANALYTICS, wxm_media: [], wxm_icon_library: DEFAULT_ICON_LIBRARY,
      wxm_blog_posts: DEFAULT_BLOG_POSTS, wxm_blog_categories: DEFAULT_BLOG_CATEGORIES,
      wxm_blog_tags: DEFAULT_BLOG_TAGS, wxm_blog_comments: [], wxm_blog_enabled: true, wxm_performance_history_v1: []
    };
    const legacyPath = path.join(process.cwd(), 'data/blog_store.json');
    if (!(await this.get('wxm_blog_posts')) && existsSync(legacyPath)) {
      const legacy = JSON.parse(readFileSync(legacyPath, 'utf8'));
      for (const key of ['posts', 'categories', 'tags', 'comments']) if (Array.isArray(legacy[key])) defaults[`wxm_blog_${key}`] = legacy[key];
    }
    await this.transaction(async () => {
      for (const [key, value] of Object.entries(defaults)) {
        if (!(await this.get(key))) await this.put(key, key === 'wxm_active_theme_id' ? String(value) : JSON.stringify(value));
      }
      const coffeePath = path.join(process.cwd(), 'data/coffee_store.json');
      if (!(await this.get('coffee_imported')) && existsSync(coffeePath)) {
        const coffee = JSON.parse(readFileSync(coffeePath, 'utf8'));
        for (const [collection, rows] of Object.entries(coffee)) if (Array.isArray(rows)) for (const row of rows) await this.addRecord(`coffee:${collection}`, row);
        await this.put('coffee_imported', 'true');
      }
    });
  }

  // ── records ───────────────────────────────────────────────────────
  async addRecord(collection: string, payload: unknown, owner = 'global') {
    const id = randomUUID();
    const value = payload && typeof payload === 'object' && !Array.isArray(payload) ? { id, ...payload } : payload;
    await this.pool.query('INSERT INTO records VALUES(?,?,?,?,NOW())', [id, collection, owner, JSON.stringify(value)]);
    return id;
  }

  async records<T = any>(collection: string, owner?: string): Promise<T[]> {
    const [rows] = owner === undefined
      ? await this.pool.query<RowDataPacket[]>('SELECT payload FROM records WHERE collection=? ORDER BY created_at DESC', [collection])
      : await this.pool.query<RowDataPacket[]>('SELECT payload FROM records WHERE collection=? AND owner=? ORDER BY created_at DESC', [collection, owner]);
    return rows.map((r: any) => JSON.parse(r.payload));
  }

  // ── Auth ───────────────────────────────────────────────────────────
  async createAdmin(username: string, password: string) {
    if (!/^[a-zA-Z0-9_@.\-]{3,100}$/.test(username) || password.length < 12) throw new Error('Kullanıcı adı en az 3, parola en az 12 karakter olmalı.');
    const salt = randomBytes(16).toString('hex');
    const hash = scryptSync(password, salt, 64).toString('hex');
    await this.pool.query('INSERT INTO users(id,username,password_hash,role,created_at,company_id,active) VALUES(?,?,?,?,NOW(),NULL,1)', [
      randomUUID(), username, `${salt}:${hash}`, 'admin'
    ]);
  }

  async getProfile(id: string) {
    const [rows] = await this.pool.query<RowDataPacket[]>('SELECT id,username,role,created_at FROM users WHERE id=?', [id]);
    const user = rows[0] as { id: string; username: string; role: string; created_at: string } | undefined;
    if (!user) return null;
    const expiry = await this.accountExpiry(user.username);
    return { id: user.id, username: user.username, role: user.role, createdAt: user.created_at, temporaryUntil: Number.isFinite(expiry) ? expiry : null };
  }

  async changePassword(id: string, currentPassword: string, newPassword: string, keepTokenHash?: string) {
    if (currentPassword.length < 8 || currentPassword.length > 1024 || newPassword.length < 12 || newPassword.length > 1024) throw new Error('Geçersiz parola uzunluğu.');
    const [rows] = await this.pool.query<RowDataPacket[]>('SELECT * FROM users WHERE id=?', [id]);
    const user = rows[0] as { id: string; username: string; password_hash: string } | undefined;
    if (!user) throw new Error('Hesap bulunamadı.');
    const [salt, hash] = user.password_hash.split(':');
    const derived = scryptSync(currentPassword, salt, 64);
    if (!timingSafeEqual(derived, Buffer.from(hash, 'hex'))) throw new Error('Mevcut parola hatalı.');
    const newSalt = randomBytes(16).toString('hex');
    const newHash = scryptSync(newPassword, newSalt, 64).toString('hex');
    return this.transaction(async () => {
      await this.pool.query('UPDATE users SET password_hash=? WHERE id=?', [`${newSalt}:${newHash}`, id]);
      await this.pool.query('DELETE FROM sessions WHERE user_id=? AND token_hash!=?', [id, keepTokenHash || '']);
      await this.addRecord('audit', { action: 'password.changed', userId: id, username: user.username });
    });
  }

  async accountExpiry(username: string): Promise<number> {
    const [rows] = await this.pool.query<RowDataPacket[]>(
      `SELECT payload FROM records WHERE collection='auth:temporary' AND JSON_EXTRACT(payload,'$.username')=? ORDER BY created_at DESC LIMIT 1`,
      [username]
    );
    return rows[0] ? Number(JSON.parse(rows[0].payload as string).expiresAt) : Infinity;
  }

  async login(username: string, password: string): Promise<string | null> {
    const [rows] = await this.pool.query<RowDataPacket[]>('SELECT * FROM users WHERE username=?', [username]);
    const user = rows[0] as { id: string; password_hash: string } | undefined;
    const [salt, hash] = String(user?.password_hash ?? '00000000000000000000000000000000:' + '0'.repeat(128)).split(':');
    const derived = scryptSync(password, salt, 64);
    if (!user || !timingSafeEqual(derived, Buffer.from(hash, 'hex')) || !(await this.accountExpiry(username) > Date.now())) return null;
    const token = randomBytes(32).toString('hex');
    await this.pool.query('DELETE FROM sessions WHERE expires_at<?', [Date.now()]);
    await this.pool.query('INSERT INTO sessions VALUES(?,?,?)', [tokenHash(token), user.id, Math.min(Date.now() + 86400000, await this.accountExpiry(username))]);
    return token;
  }

  async session(token: string) {
    const [rows] = await this.pool.query<RowDataPacket[]>(
      `SELECT u.id, u.username, u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?`,
      [tokenHash(token), Date.now()]
    );
    const user = rows[0] as { id: string; username: string; role: string } | undefined;
    return user && await this.accountExpiry(user.username) > Date.now() ? user : undefined;
  }

  async createSession(userId: string, ttlMs: number): Promise<string> {
    const token = randomBytes(32).toString('hex');
    await this.pool.query('DELETE FROM sessions WHERE expires_at<?', [Date.now()]);
    await this.pool.query('INSERT INTO sessions VALUES(?,?,?)', [tokenHash(token), userId, Date.now() + ttlMs]);
    return token;
  }

  async logout(token: string) {
    await this.pool.query('DELETE FROM sessions WHERE token_hash=?', [tokenHash(token)]);
  }

  // ── Health ────────────────────────────────────────────────────────
  async health() {
    const [versionRows] = await this.pool.query<RowDataPacket[]>('SELECT VERSION() as version');
    const version = versionRows[0]?.version as string;
    const [tables] = await this.pool.query<RowDataPacket[]>("SELECT table_name as name FROM information_schema.tables WHERE table_schema=DATABASE() ORDER BY table_name");
    const [stateCount] = await this.pool.query<RowDataPacket[]>('SELECT COUNT(*) as count FROM app_state');
    const [recordCounts] = await this.pool.query<RowDataPacket[]>('SELECT collection, COUNT(*) as count FROM records GROUP BY collection');
    return {
      engine: 'MySQL',
      version,
      journalMode: 'InnoDB',
      tables: tables.map((t: any) => t.name),
      stateEntries: Number(stateCount[0]?.count ?? 0),
      records: recordCounts.map((r: any) => ({ collection: r.collection, count: Number(r.count) }))
    };
  }

  // ── Generic query (SQLiteStore.db.prepare() uyumlu) ───────────────
  // storageRouter ve portalRouter'daki db.db.prepare() erişimleri için
  async query<T = any>(sql: string, params: any[] = []): Promise<T[]> {
    const [rows] = await this.pool.query<RowDataPacket[]>(sql, params);
    return rows as unknown as T[];
  }

  async execute(sql: string, params: any[] = []): Promise<ResultSetHeader> {
    const [result] = await this.pool.query<ResultSetHeader>(sql, params);
    return result;
  }

  async close() {
    await this.pool.end();
  }
}
