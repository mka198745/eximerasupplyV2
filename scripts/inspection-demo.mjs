/** Explicit, removable TEST ONLY training fixtures. Never runs on boot.
 * node scripts/inspection-demo.mjs create|status|remove --confirm=TEST_ONLY
 * Optional --data-dir=/absolute/data --storage-root=/absolute/storage/inspection
 * Local filesystem access is required. No existing user/password is changed.
 */
import { DatabaseSync } from "node:sqlite";
import { randomUUID, randomBytes, scryptSync, createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  writeFileSync,
  unlinkSync,
  realpathSync,
  statSync,
} from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const KEY = "demo.phase7.v1",
  PREFIX = "[TEST ONLY / DEMO]",
  ACTOR = "TEST ONLY synthetic fixture setup (not human inspection approval)";
const arg = (name) =>
  process.argv
    .find((x) => x.startsWith("--" + name + "="))
    ?.slice(name.length + 3);
const json = (x) => JSON.stringify(x);
function requireValue(condition, message) {
  if (!condition) throw new Error(message);
}
export function openDemoDatabase({
  dataDir = path.resolve("data"),
  mainPath = path.join(dataDir, "eximera.sqlite"),
  inspectionPath = path.join(dataDir, "eximera-inspection.db"),
  storageRoot = path.resolve("storage/inspection"),
} = {}) {
  const inspection = path.resolve(inspectionPath),
    identity = path.resolve(mainPath);
  requireValue(
    inspection !== identity,
    "Identity and inspection DB must be separate.",
  );
  requireValue(
    existsSync(inspection) && existsSync(identity),
    "Existing main/inspection DB required. Boot the application/migration first.",
  );
  const db = new DatabaseSync(inspection),
    identityDb = new DatabaseSync(identity);
  identityDb.exec("PRAGMA busy_timeout=5000; PRAGMA foreign_keys=OFF;");
  db.exec("PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;");
  try {
    requireValue(
      [6,7,8,9].includes(db.prepare("SELECT MAX(version) v FROM schema_migrations").get().v),
      "Schema v6/v7/v8/v9 required. Refusing an unknown schema.",
    );
  } catch (e) {
    db.close();
    identityDb.close();
    throw e;
  }
  return {
    db,
    identityDb,
    storageRoot: path.resolve(storageRoot),
    dataDir: path.resolve(dataDir),
  };
}
export function demoManifest(db) {
  const r = db
    .prepare("SELECT value FROM inspection_settings WHERE key=?")
    .get(KEY);
  if (!r) return null;
  const m = JSON.parse(r.value);
  requireValue(
    m.kind === "inspection-phase7-test-only" &&
      m.version === 1 &&
      Array.isArray(m.templates) &&
      Array.isArray(m.auditIds) &&
      Array.isArray(m.noticeIds) &&
      Array.isArray(m.companies) &&
      Array.isArray(m.requests) &&
      Array.isArray(m.workOrders) &&
      Array.isArray(m.users),
    "Invalid demo manifest; no automatic mutation.",
  );
  return m;
}
function insert(db, table, r) {
  const keys = Object.keys(r);
  db.prepare(
    `INSERT INTO ${table}(${keys.join(",")}) VALUES(${keys.map(() => "?").join(",")})`,
  ).run(...keys.map((k) => r[k]));
  return r.id;
}
function containedFile(root, ref) {
  requireValue(
    /^(?:(?:field|quality)\/)?[0-9a-f-]{36}\.(?:pdf|png|jpg|jpeg|webp|mp4|webm|txt)$/.test(
      ref,
    ),
    "Unexpected demo file reference; refusing cleanup.",
  );
  const abs = path.resolve(root, ref);
  requireValue(
    abs.startsWith(root + path.sep),
    "File outside private inspection storage.",
  );
  if (existsSync(abs)) {
    const base = realpathSync(root),
      real = realpathSync(abs);
    requireValue(
      real.startsWith(base + path.sep) && statSync(real).isFile(),
      "Unsafe demo file path.",
    );
  }
  return abs;
}
function fileRefs(db, manifest) {
  const refs = [];
  for (const w of manifest.workOrders) {
    for (const table of [
      "inspection_quality_files",
      "inspection_media",
      "inspection_documents",
    ])
      for (const r of db
        .prepare(
          `SELECT file_ref FROM ${table} WHERE work_order_id=? AND file_ref IS NOT NULL`,
        )
        .all(w.id))
        refs.push(r.file_ref);
    for (const f of db
      .prepare("SELECT id FROM inspection_findings WHERE work_order_id=?")
      .all(w.id))
      for (const a of db
        .prepare(
          "SELECT id FROM inspection_corrective_actions WHERE finding_id=?",
        )
        .all(f.id))
        for (const r of db
          .prepare(
            "SELECT file_ref FROM inspection_corrective_action_evidence WHERE action_id=? AND file_ref IS NOT NULL",
          )
          .all(a.id))
          refs.push(r.file_ref);
  }
  for (const rid of manifest.requests) {
    for (const r of db
      .prepare(
        "SELECT file_ref FROM inspection_request_documents WHERE request_id=? AND file_ref IS NOT NULL",
      )
      .all(rid))
      refs.push(r.file_ref);
    for (const q of db
      .prepare("SELECT id FROM inspection_quotes WHERE request_id=?")
      .all(rid))
      for (const r of db
        .prepare(
          "SELECT file_ref FROM inspection_quote_documents WHERE quote_id=? AND file_ref IS NOT NULL",
        )
        .all(q.id))
        refs.push(r.file_ref);
  }
  return [...new Set(refs)];
}
export function validateDemoOwnership(db, m, identityDb) {
  const companyIds = new Set(m.companies.map((c) => c.id)),
    requestIds = new Set(m.requests),
    woIds = new Set(m.workOrders.map((w) => w.id)),
    userIds = new Set(m.users.map((u) => u.id));
  for (const c of m.companies) {
    const r = db
      .prepare("SELECT name,code FROM inspection_companies WHERE id=?")
      .get(c.id);
    requireValue(
      r && r.name.startsWith(PREFIX) && r.code === c.code,
      "Demo company identity changed; refusing cleanup.",
    );
    for (const w of db
      .prepare("SELECT id FROM inspection_work_orders WHERE company_id=?")
      .all(c.id))
      requireValue(
        woIds.has(w.id),
        "Additional work order outside the seed manifest: review it before cleanup.",
      );
    for (const a of db
      .prepare(
        "SELECT request_id FROM inspection_request_assignments WHERE company_id=?",
      )
      .all(c.id))
      requireValue(
        requestIds.has(a.request_id),
        "An external request was assigned to the demo company; refusing cleanup.",
      );
    for (const u of identityDb
      .prepare("SELECT id FROM users WHERE company_id=?")
      .all(c.id))
      requireValue(
        userIds.has(u.id),
        "Additional company user outside the demo manifest; refusing cleanup.",
      );
  }
  for (const u of m.users) {
    const r = identityDb
      .prepare("SELECT username,company_id,role FROM users WHERE id=?")
      .get(u.id);
    requireValue(
      r &&
        r.username === u.username &&
        r.company_id === u.companyId &&
        r.role === u.role,
      "Demo user identity/role changed; refusing cleanup.",
    );
  }
  for (const rid of m.requests) {
    const r = db
      .prepare(
        "SELECT request_no,commodity_name FROM inspection_requests WHERE id=?",
      )
      .get(rid);
    requireValue(
      r &&
        r.request_no.startsWith("DEMO-P7-") &&
        r.commodity_name.startsWith(PREFIX),
      "Demo request changed; refusing cleanup.",
    );
    for (const a of db
      .prepare(
        "SELECT company_id FROM inspection_request_assignments WHERE request_id=?",
      )
      .all(rid))
      requireValue(
        companyIds.has(a.company_id),
        "Demo request shared with a non-demo company; refusing cleanup.",
      );
    for (const q of db
      .prepare("SELECT company_id FROM inspection_quotes WHERE request_id=?")
      .all(rid))
      requireValue(
        companyIds.has(q.company_id),
        "Non-demo quote attached; refusing cleanup.",
      );
    for (const w of db
      .prepare("SELECT id FROM inspection_work_orders WHERE request_id=?")
      .all(rid))
      requireValue(
        woIds.has(w.id),
        "Additional work order outside manifest; refusing cleanup.",
      );
  }
  for (const tid of m.templates) {
    for (const r of db
      .prepare(
        "SELECT request_id FROM inspection_request_checklists WHERE template_id=?",
      )
      .all(tid))
      requireValue(
        requestIds.has(r.request_id),
        "Demo checklist shared with an external request; refusing cleanup.",
      );
    for (const w of db
      .prepare(
        "SELECT id FROM inspection_work_orders WHERE checklist_template_id=?",
      )
      .all(tid))
      requireValue(
        woIds.has(w.id),
        "Demo checklist shared with an external work order; refusing cleanup.",
      );
    for (const o of db
      .prepare(
        "SELECT o.work_order_id FROM inspection_operation_checklists c JOIN inspection_operations o ON o.id=c.operation_id WHERE c.template_id=?",
      )
      .all(tid))
      requireValue(
        woIds.has(o.work_order_id),
        "Demo checklist shared with an external operation; refusing cleanup.",
      );
  }
  for (const w of m.workOrders) {
    const r = db
      .prepare(
        "SELECT wo_no,request_id,company_id FROM inspection_work_orders WHERE id=?",
      )
      .get(w.id);
    requireValue(
      r &&
        r.wo_no.startsWith("DEMO-WO-P7-") &&
        requestIds.has(r.request_id) &&
        companyIds.has(r.company_id),
      "Work order ownership changed; refusing cleanup.",
    );
    for (const table of ["inspection_reports", "inspection_invoices"])
      requireValue(
        !db
          .prepare(`SELECT id FROM ${table} WHERE work_order_id=? LIMIT 1`)
          .get(w.id),
        "Report/invoice attached: manual review required before demo cleanup.",
      );
  }
}
export function removeDemo(ctx) {
  const { db, identityDb, storageRoot } = ctx,
    m = demoManifest(db);
  if (!m) return { removed: false };
  let paths = [];
  try {
    identityDb.exec("BEGIN IMMEDIATE");
    db.exec("BEGIN IMMEDIATE");
    requireValue(!db.prepare("SELECT key FROM inspection_settings WHERE key='demo.phase9.v1'").get(), 'Remove phase9 demo first.');
    validateDemoOwnership(db, m, identityDb);
    paths = fileRefs(db, m).map((ref) => containedFile(storageRoot, ref));
    // Inspection FKs stay ON; main identity FKs are OFF, matching application
    // storage (company references intentionally cross module boundaries).
    // Parents cascade only their own children. Any non-owned cross-reference/FK
    // blocks the transaction; no FK disabling, wildcard DELETE or sequence rewind.
    for (const w of m.workOrders)
      db.prepare("DELETE FROM inspection_work_orders WHERE id=?").run(w.id);
    for (const rid of m.requests) {
      db.prepare("DELETE FROM inspection_quotes WHERE request_id=?").run(rid);
      db.prepare("DELETE FROM inspection_requests WHERE id=?").run(rid);
    }
    for (const t of m.templates)
      db.prepare("DELETE FROM inspection_checklist_templates WHERE id=?").run(
        t,
      );
    for (const id of m.auditIds)
      db.prepare("DELETE FROM inspection_audit_logs WHERE id=?").run(id);
    for (const id of m.noticeIds)
      db.prepare("DELETE FROM inspection_notifications WHERE id=?").run(id);
    // Later UI-generated history/outbox/audits are retained as audit evidence;
    // domain data is gone and no unrelated audit row is wildcard-deleted.
    for (const u of m.users) {
      for (const table of [
        "sessions",
        "admin_sessions",
        "passkey_credentials",
        "passkey_challenges",
      ])
        if (
          identityDb
            .prepare(
              "SELECT 1 FROM sqlite_master WHERE type='table' AND name=?",
            )
            .get(table)
        )
          identityDb.prepare(`DELETE FROM ${table} WHERE user_id=?`).run(u.id);
      identityDb.prepare("DELETE FROM users WHERE id=?").run(u.id);
    }
    for (const c of m.companies)
      db.prepare("DELETE FROM inspection_companies WHERE id=?").run(c.id);
    db.prepare("DELETE FROM inspection_settings WHERE key=?").run(KEY);
    // Separate module DBs have no distributed transaction. Run while stopped /
    // maintenance mode, with a backup; do not interrupt between the two commits.
    identityDb.exec("COMMIT");
    db.exec("COMMIT");
  } catch (e) {
    if (db.isTransaction) db.exec("ROLLBACK");
    if (identityDb.isTransaction) identityDb.exec("ROLLBACK");
    throw e;
  }
  const failed = [];
  for (const p of paths)
    if (existsSync(p))
      try {
        unlinkSync(p);
      } catch {
        failed.push(p);
      }
  const credentials = path.join(storageRoot, "demo", "ACCOUNTS.md");
  if (existsSync(credentials))
    try {
      unlinkSync(credentials);
    } catch {
      failed.push(credentials);
    }
  return { removed: true, bundleId: m.bundleId, fileCleanupFailures: failed };
}
export async function createDemo(ctx) {
  const { db, identityDb, storageRoot } = ctx,
    existing = demoManifest(db);
  if (existing) {
    validateDemoOwnership(db, existing, identityDb);
    for (const ref of fileRefs(db, existing))
      requireValue(
        existsSync(containedFile(storageRoot, ref)),
        "Demo attachment missing; restore private storage before reuse.",
      );
    return {
      created: false,
      bundleId: existing.bundleId,
      credentials: path.join(storageRoot, "demo", "ACCOUNTS.md"),
    };
  }
  const now = Date.now(),
    iso = (offset) => new Date(now + offset * 60000).toISOString(),
    day = (offset) =>
      new Date(now + offset * 86400000).toISOString().slice(0, 10),
    at = iso(0),
    token = randomUUID(),
    short = token.slice(0, 8);
  const m = {
    kind: "inspection-phase7-test-only",
    version: 1,
    bundleId: token,
    createdAt: at,
    companies: [],
    users: [],
    requests: [],
    workOrders: [],
    templates: [],
    auditIds: [],
    noticeIds: [],
  };
  const accounts = [],
    written = [],
    credentials = path.join(storageRoot, "demo", "ACCOUNTS.md");
  const { default: PDFDocument } = await import("pdfkit");
  const pdf = await new Promise((resolve, reject) => {
    const d = new PDFDocument({ size: "A4" }),
      chunks = [];
    d.on("data", (x) => chunks.push(x));
    d.on("end", () => resolve(Buffer.concat(chunks)));
    d.on("error", reject);
    d.fontSize(36)
      .fillColor("#b91c1c")
      .text("TEST ONLY / DEMO", { align: "center" });
    d.moveDown()
      .fontSize(19)
      .fillColor("#111827")
      .text("NOT A LABORATORY OR INSPECTION REPORT");
    d.moveDown()
      .fontSize(12)
      .text(
        "Synthetic training attachment for testing private upload/download screens.\nNo actual sample, measurement, test, accreditation, certification, approval or conformity claim exists.\n\nGERCEK RAPOR DEGILDIR. YALNIZCA EGITIM / TEST VERISIDIR.",
      );
    d.end();
  });
  function audit(event, entityId) {
    const id = randomUUID();
    m.auditIds.push(id);
    insert(db, "inspection_audit_logs", {
      id,
      action: "demo.fixture_created",
      actor: ACTOR,
      payload: json({ bundleId: token, event, entityId, testOnly: true }),
      created_at: at,
    });
  }
  function history(w, type, id, action, snapshot = {}) {
    insert(db, "inspection_quality_history", {
      id: randomUUID(),
      work_order_id: w.id,
      entity_type: type,
      entity_id: id,
      action: "demo." + action,
      snapshot: json({ ...snapshot, testOnly: true }),
      reason: PREFIX + " eğitim senaryosu; gerçek olay/insan onayı değildir.",
      actor_id: "demo-fixture-generator",
      actor: ACTOR,
      created_at: at,
    });
  }
  function evidence(w, type, id) {
    const fid = randomUUID(),
      ref = "quality/" + fid + ".pdf",
      abs = containedFile(storageRoot, ref);
    mkdirSync(path.dirname(abs), { recursive: true, mode: 0o700 });
    writeFileSync(abs, pdf, { mode: 0o600, flag: "wx" });
    written.push(abs);
    insert(db, "inspection_quality_files", {
      id: fid,
      work_order_id: w.id,
      entity_type: type,
      entity_id: id,
      title: PREFIX + " Gerçek rapor olmayan eğitim eki",
      file_name: "TEST-ONLY-NOT-A-REPORT.pdf",
      file_ref: ref,
      mime_type: "application/pdf",
      file_size: pdf.length,
      sha256: createHash("sha256").update(pdf).digest("hex"),
      uploaded_by: ACTOR,
      created_at: at,
    });
    history(w, type, id, "file_created", { fileId: fid });
    return fid;
  }
  try {
    identityDb.exec("BEGIN IMMEDIATE");
    db.exec("BEGIN IMMEDIATE");
    for (let i = 0; i < 2; i++) {
      const c = {
        id: randomUUID(),
        code: `DEMO-P7-${short}-${i + 1}`,
        name:
          PREFIX + (i ? " İzolasyon Firması B" : " Eğitim Gözetim Firması A"),
      };
      m.companies.push(c);
      insert(db, "inspection_companies", {
        ...c,
        legal_name: PREFIX + " Gerçek ticari kuruluş değildir",
        country: "Türkiye",
        city: "Adana",
        contact_person: "TEST ONLY eğitim sorumlusu",
        status: "approved",
        status_note:
          PREFIX +
          " Yalnız demo girişinin çalışması için fixture durumu. Gerçek firma değerlendirmesi değildir.",
        services: json(["psi", "sampling", "lab_coordination"]),
        notes: PREFIX + " TEMPORARY FIXTURE " + token,
        active: 1,
        created_at: at,
      });
      insert(db, "inspection_company_capabilities", {
        id: randomUUID(),
        company_id: c.id,
        service_key: "psi",
        verified: 0,
        note: PREFIX + " Doğrulanmamış eğitim beyanı",
        created_at: at,
      });
      insert(db, "inspection_company_regions", {
        id: randomUUID(),
        company_id: c.id,
        country: "Türkiye",
        city: "Adana",
        area_type: "warehouse_zone",
        area_name: PREFIX + " Gerçek saha olmayan eğitim alanı",
        created_at: at,
      });
      insert(db, "inspection_company_certificates", {
        id: randomUUID(),
        company_id: c.id,
        cert_no: "DEMO-NOT-A-CERTIFICATE",
        issuer: PREFIX + " Akreditasyon kuruluşu DEĞİLDİR",
        scope: PREFIX + " Gerçek sertifika/akreditasyon yoktur",
        valid_until: day(60),
        verified: 0,
        notes: PREFIX + " Eğitim ekranı, belge geçerliliği iddiası değildir",
        created_at: at,
      });
      audit("company", c.id);
    }
    for (const [label, role, company] of [
      ["yonetici", "insp_admin", 0],
      ["saha", "insp_surveyor", 0],
      ["alici", "insp_surveyor", 0],
      ["izleyici", "insp_readonly", 0],
      ["rakip", "insp_admin", 1],
    ]) {
      const id = randomUUID(),
        username = `demo_p7_${label}_${short}`,
        password = randomBytes(18).toString("base64url") + "!7a",
        salt = randomBytes(16).toString("hex");
      insert(identityDb, "users", {
        id,
        username,
        password_hash:
          salt + ":" + scryptSync(password, salt, 64).toString("hex"),
        role,
        company_id: m.companies[company].id,
        active: 1,
        created_at: at,
      });
      m.users.push({
        id,
        username,
        role,
        companyId: m.companies[company].id,
        label,
      });
      accounts.push({ username, password, role, label });
    }
    const manager = m.users[0],
      surveyor = m.users[1],
      receiver = m.users[2];
    const checklist = [
      {
        code: "DEMO-01",
        title: PREFIX + " Ambalaj gözlemi girişini deneyin",
        method: "TEST ONLY eğitim yöntemi; gerçek gözlem yapılmadı",
        acceptance: "TEST ONLY kullanıcı tarafından değerlendirilecek",
        unit: "",
      },
      {
        code: "DEMO-02",
        title: PREFIX + " Mühür / lot gözlemi girişini deneyin",
        method: "TEST ONLY eğitim yönergesi",
        acceptance: "TEST ONLY kullanıcı kararı bekliyor",
        unit: "",
      },
    ];
    const template = randomUUID();
    m.templates.push(template);
    insert(db, "inspection_checklist_templates", {
      id: template,
      name: PREFIX + " Eğitim checklisti " + short,
      version: 1,
      items_json: json(checklist),
      created_by: ACTOR,
      created_at: at,
    });
    function request(index, title, mode = "direct_assignment", company = 0) {
      const id = randomUUID();
      m.requests.push(id);
      insert(db, "inspection_requests", {
        id,
        request_no: `DEMO-P7-${short}-${index}`,
        internal_ref: "TEST ONLY internal admin note",
        request_date: day(0),
        created_by: ACTOR,
        request_type: mode,
        service_keys: json(["psi"]),
        location_country: "Türkiye",
        location_city: "Adana",
        location_name: PREFIX + " Eğitim alanı",
        planned_date: day(0),
        quote_deadline: day(14),
        report_due_date: day(30),
        commodity_name: PREFIX + " " + title,
        scope_summary:
          PREFIX + " Gerçek gözetim veya test kapsamı değildir. " + title,
        special_instructions:
          PREFIX + " Sahada uygulanmaz. Yalnız portal eğitimi.",
        sample_required: 1,
        test_required: 1,
        photo_required: 0,
        video_required: 0,
        status: "sent",
        created_at: at,
      });
      const aid = randomUUID();
      insert(db, "inspection_request_assignments", {
        id: aid,
        request_id: id,
        company_id: m.companies[company].id,
        status: "sent",
        assigned_at: at,
        created_at: at,
      });
      insert(db, "inspection_request_checklists", {
        id: randomUUID(),
        request_id: id,
        template_id: template,
        template_version: 1,
        created_at: at,
      });
      insert(db, "inspection_request_status_history", {
        id: randomUUID(),
        request_id: id,
        new_status: "sent",
        note: PREFIX + " Synthetic initial state; not an actual dispatch",
        actor: ACTOR,
        created_at: at,
      });
      audit("request", id);
      return { id, aid };
    }
    function job(index, title, status = "in_progress", company = 0) {
      const r = request(index, title, "direct_assignment", company),
        id = randomUUID(),
        wo_no = `DEMO-WO-P7-${short}-${index}`;
      const w = {
        id,
        wo_no,
        title: PREFIX + " " + title,
        companyId: m.companies[company].id,
      };
      m.workOrders.push(w);
      const req = db
        .prepare("SELECT * FROM inspection_requests WHERE id=?")
        .get(r.id);
      delete req.internal_ref;
      insert(db, "inspection_work_orders", {
        id,
        wo_no,
        request_id: r.id,
        company_id: w.companyId,
        scope: json(["psi"]),
        sample_required: 1,
        report_due_date: day(30),
        special_instructions:
          PREFIX +
          " İnsan incelemelerini kendiniz deneyin. Otomatik kabul/onay yoktur.",
        status,
        created_by: ACTOR,
        accepted_at: status === "assigned" ? null : at,
        assigned_at: at,
        request_snapshot: json({
          request: { ...req, service_keys: ["psi"] },
          checklists: [
            {
              name: PREFIX + " Eğitim checklisti",
              version: 1,
              items: checklist,
            },
          ],
        }),
        edit_version: 0,
        created_at: at,
      });
      insert(db, "inspection_work_order_status_history", {
        id: randomUUID(),
        work_order_id: id,
        new_status: status,
        note:
          PREFIX +
          " Synthetic training starting state; no actual acceptance or inspection",
        actor: ACTOR,
        side: "internal",
        action: "demo.fixture_created",
        created_at: at,
      });
      const personnel = [];
      for (const u of company ? [m.users[4]] : [surveyor, receiver]) {
        const pid = randomUUID();
        personnel.push(pid);
        insert(db, "inspection_work_order_personnel", {
          id: pid,
          work_order_id: id,
          user_id: u.id,
          person_name: u.username,
          expertise: "TEST ONLY training identity",
          certificate: "TEST ONLY no certification claim",
          assigned_by: ACTOR,
          assigned_at: at,
        });
      }
      if (status !== "assigned") {
        const op = randomUUID();
        w.operationId = op;
        insert(db, "inspection_operations", {
          id: op,
          work_order_id: id,
          location_name: PREFIX + " " + title,
          field_lead: company ? m.users[4].username : surveyor.username,
          lead_personnel_id: personnel[0],
          status: status === "planned" ? "planned" : "in_progress",
          starts_at: iso(-60),
          ends_at: iso(180),
          actual_started_at: status === "planned" ? null : iso(-60),
          checklist_initialized: status === "planned" ? 0 : 1,
          note: PREFIX + " Gerçek operasyon değildir",
          created_at: at,
        });
        if (status !== "planned")
          for (const [i, item] of checklist.entries())
            insert(db, "inspection_operation_checklists", {
              id: randomUUID(),
              operation_id: op,
              source_key: "0:" + item.code,
              template_name: PREFIX + " Eğitim checklisti",
              template_version: 1,
              item_code: item.code,
              item_title: item.title,
              method: item.method,
              acceptance: item.acceptance,
              unit: "",
              result: "pending",
              created_at: at,
            });
      }
      const nid = randomUUID();
      m.noticeIds.push(nid);
      insert(db, "inspection_notifications", {
        id: nid,
        audience: "company",
        company_id: w.companyId,
        event: "demo.fixture_created",
        entity_type: "inspection_work_order",
        entity_id: id,
        title: PREFIX + " Test senaryosu hazır",
        body: w.title,
        email_status: "not_scheduled",
        dedupe_key: "demo:" + id,
        created_at: at,
      });
      audit("work_order", id);
      return w;
    }
    function sample(w, index, label) {
      const id = randomUUID();
      insert(db, "inspection_samples", {
        id,
        sample_no: `DEMO-SMP-${short}-${index}`,
        work_order_id: w.id,
        request_id: db
          .prepare("SELECT request_id FROM inspection_work_orders WHERE id=?")
          .get(w.id).request_id,
        managed_v6: 1,
        operation_id: w.operationId,
        product: PREFIX + " " + label,
        lot_no: "TEST-ONLY-LOT",
        sample_type: "TEST ONLY eğitim nesnesi (gerçek numune değil)",
        quantity_text: "1.000",
        unit: "DEMO-UNIT (fiziksel miktar değil)",
        taken_at: iso(-45),
        location: PREFIX + " Gerçek numune alınmadı",
        method: PREFIX + " Synthetic training record",
        taken_by: surveyor.username,
        packaging: "TEST ONLY ambalaj örneği",
        seal_no: "TEST-ONLY-SEAL-" + index,
        status: "taken",
        custodian: surveyor.username,
        custodian_user_id: surveyor.id,
        last_event_at: iso(-45),
        created_at: at,
      });
      history(w, "sample", id, "sample_created");
      return id;
    }
    function transfer(w, sid, mode = "received", broken = false) {
      const dispatch = randomUUID();
      insert(db, "inspection_sample_transfers", {
        id: dispatch,
        sample_id: sid,
        event: "dispatch",
        from_party: surveyor.username,
        to_party: receiver.username,
        seal_no: db
          .prepare("SELECT seal_no FROM inspection_samples WHERE id=?")
          .get(sid).seal_no,
        note: PREFIX + " Synthetic handover; no real custody transfer",
        actor: ACTOR,
        receiver_user_id: receiver.id,
        transfer_at: iso(-40),
        created_at: at,
      });
      if (mode === "pending") {
        db.prepare(
          "UPDATE inspection_samples SET status='in_transit',pending_transfer_id=?,last_event_at=? WHERE id=?",
        ).run(dispatch, iso(-40), sid);
      } else {
        insert(db, "inspection_sample_transfers", {
          id: randomUUID(),
          sample_id: sid,
          event: "receive",
          dispatch_id: dispatch,
          from_party: surveyor.username,
          to_party: receiver.username,
          seal_no: db
            .prepare("SELECT seal_no FROM inspection_samples WHERE id=?")
            .get(sid).seal_no,
          note:
            PREFIX +
            " Synthetic receipt fixture; receiver has NOT signed real custody",
          actor: ACTOR,
          receipt_ref: "TEST ONLY NO ACTUAL RECEIPT",
          seal_condition: broken ? "broken" : "intact",
          transfer_at: iso(-35),
          created_at: at,
        });
        db.prepare(
          "UPDATE inspection_samples SET status='received',custodian=?,custodian_user_id=?,integrity_hold=?,last_event_at=? WHERE id=?",
        ).run(receiver.username, receiver.id, broken ? 1 : 0, iso(-35), sid);
      }
      history(w, "sample", sid, "custody_fixture", {
        pending: mode === "pending",
        broken,
      });
    }
    function lab(w, sid, status = "requested") {
      const id = randomUUID();
      insert(db, "inspection_laboratory_tests", {
        id,
        sample_id: sid,
        managed_v6: 1,
        test_name: PREFIX + " Gerçek test olmayan sonuç giriş denemesi",
        test_standard: "TEST ONLY — uygulanmış standart yok",
        method: "TEST ONLY — gerçek analiz yapılmadı",
        parameters: "TEST ONLY ekran eğitimi parametresi",
        lab_name: PREFIX + " Gerçek laboratuvar değildir",
        lab_ref_no: "TEST-ONLY-NOT-A-REPORT",
        accredited_scope: "TEST ONLY — akreditasyon beyanı/iddiası YOKTUR",
        accreditation_reference: "TEST ONLY — sertifika yok",
        test_date: status === "in_progress" ? day(0) : null,
        status,
        created_at: at,
      });
      history(w, "test", id, "test_created");
      return id;
    }
    function finding(w, index, description, blocking = true) {
      const id = randomUUID();
      insert(db, "inspection_findings", {
        id,
        finding_no: `DEMO-NC-${short}-${index}`,
        work_order_id: w.id,
        operation_id: w.operationId,
        managed_v6: 1,
        type: "nonconformity",
        severity: blocking ? "critical" : "minor",
        blocking: blocking ? 1 : 0,
        description: PREFIX + " " + description,
        found_at: iso(-20),
        acceptance: PREFIX + " Gerçek kriter ihlali değildir",
        risk_level: PREFIX + " Yalnız iş akışı eğitim senaryosu",
        suggested_action:
          PREFIX + " Kanıt ekleyip insan incelemesine sunmayı deneyin",
        status: "in_progress",
        created_by: ACTOR,
        side: "company",
        created_at: at,
      });
      history(w, "finding", id, "finding_created");
      return id;
    }
    function action(w, fid, status) {
      const id = randomUUID();
      insert(db, "inspection_corrective_actions", {
        id,
        finding_id: fid,
        request_note:
          PREFIX +
          " " +
          (status === "submitted"
            ? "EXIMERA incelemesini kendiniz deneyin"
            : "Kök neden/uygulama/kanıt girişini deneyin"),
        responsible: PREFIX + " Eğitim sorumlusu",
        target_date: day(7),
        root_cause:
          status === "submitted"
            ? PREFIX + " Gerçek kök neden analizi değildir"
            : null,
        action_taken:
          status === "submitted" ? PREFIX + " Gerçek faaliyet yapılmadı" : null,
        control_result:
          status === "submitted"
            ? PREFIX + " Etkinlik ölçülmedi; inceleme bekliyor"
            : null,
        status,
        submitted_at: status === "submitted" ? at : null,
        created_at: at,
      });
      if (status === "submitted") evidence(w, "action", id);
      history(w, "action", id, "action_created", { status });
      return id;
    }
    const a = job("01", "Saha, numune ve bekleyen iç teslim");
    const as = sample(a, "01", "Teslim alıcı hesabıyla kabul bekliyor");
    transfer(a, as, "pending");
    sample(a, "02", "Yeni transfer denemesi için hazır");
    const b = job("02", "Laboratuvar ve mühür bütünlüğü");
    const bs = sample(b, "03", "Teslim alınmış eğitim nesnesi");
    transfer(b, bs);
    const bt = lab(b, bs, "in_progress"),
      report = evidence(b, "test", bt);
    const r1 = randomUUID(),
      r2 = randomUUID();
    for (const [id, replaces, superseded, value] of [
      [r1, null, r2, "TEST ONLY eski örnek metin; gerçek sonuç DEĞİL"],
      [r2, r1, null, "TEST ONLY düzeltilmiş eğitim metni; gerçek sonuç DEĞİL"],
    ])
      insert(db, "inspection_laboratory_results", {
        id,
        test_id: bt,
        parameter: "TEST ONLY metinsel sonuç ekranı",
        value,
        unit: "",
        limit_value: "TEST ONLY uygunluk hesabı yapılmaz",
        verdict: "not_assessed",
        report_ref: report,
        reported_at: iso(-10),
        recorded_by: ACTOR,
        replaces_id: replaces,
        superseded_by: superseded,
        created_at: at,
      });
    history(b, "test", bt, "result_fixture", {
      verdict: "not_assessed",
      reportId: report,
    });
    const broken = sample(
      b,
      "04",
      "Mühür kırık / EXIMERA değerlendirmesi bekliyor",
    );
    transfer(b, broken, "received", true);
    lab(b, broken);
    const c = job("03", "Uygunsuzluk ve düzeltici faaliyet");
    const nc = finding(
      c,
      "01",
      "Kritik eğitim bulgusu — kapanış engelini deneyin",
    );
    action(c, nc, "submitted");
    const nc2 = finding(
      c,
      "02",
      "Faaliyet uygulama ve kanıt yükleme alıştırması",
      false,
    );
    action(c, nc2, "in_progress");
    action(c, nc2, "requested");
    job("04", "Firma kabulü bekleyen eğitim işi", "assigned");
    job("05", "Başlatılacak planlı eğitim operasyonu", "planned");
    job("06", "Diğer tenant verisi (A firması göremez)", "in_progress", 1);
    const quoteRequest = request(
      "07",
      "Teklif oluşturma / gönderme denemesi",
      "quotation_required",
    );
    const qid = randomUUID();
    insert(db, "inspection_quotes", {
      id: qid,
      quote_no: `DEMO-QT-P7-${short}`,
      request_id: quoteRequest.id,
      assignment_id: quoteRequest.aid,
      company_id: m.companies[0].id,
      status: "draft",
      revision: 0,
      edit_version: 0,
      currency: "TRY",
      service_fee: 0,
      total_fee: 0,
      valid_until: day(14),
      op_duration_days: 1,
      report_lead_days: 1,
      note:
        PREFIX +
        " Gerçek fiyat teklifi değildir; fiyatı kendiniz deneyin. Seçilmiş/onaylı teklif yoktur.",
      created_at: at,
    });
    insert(db, "inspection_quote_items", {
      id: randomUUID(),
      quote_id: qid,
      line_no: 1,
      description: PREFIX + " Gerçek hizmet/fiyat DEĞİLDİR",
      fee_type: "service",
      quantity: 1,
      unit_price: 0,
      amount: 0,
      note: "TEST ONLY",
    });
    insert(db, "inspection_quote_history", {
      id: randomUUID(),
      quote_id: qid,
      action: "demo.fixture_created",
      note: PREFIX + " Taslak, onaylanmamış eğitim teklifi",
      visibility: "shared",
      actor: ACTOR,
      created_at: at,
    });
    insert(db, "inspection_settings", {
      key: KEY,
      value: json(m),
      updated_at: at,
      updated_by: ACTOR,
    });
    mkdirSync(path.dirname(credentials), { recursive: true, mode: 0o700 });
    requireValue(
      !existsSync(credentials),
      "Existing credentials file without a manifest: review it first.",
    );
    writeFileSync(
      credentials,
      `# TEST ONLY / DEMO — Gözetim Portalı deneme hesapları\n\nBu dosya özeldir; Git/dağıtım paketine eklenmez. Yalnız oluşturulan geçici demo hesaplarının parolalarıdır. Gerçek firma/ölçüm/test/akreditasyon/rapor yoktur.\n\nFirma portalına /giris üzerinden girin; başarılı giriş /gozetimportali adresine götürür. Admin için mevcut hesabınızı kullanın; değiştirilmedi. Aynı tarayıcıda farklı rolleri denemek için çıkış yapın veya ayrı gizli profil kullanın.\n\n| Rol | Kullanıcı adı | Geçici parola |\n|---|---|---|\n${accounts.map((a) => `| ${a.label} (${a.role}) | ${a.username} | ${a.password} |`).join("\n")}\n\n## Gezinme\nAdmin: Gözetim Portalı → Özet → Faz 7 veya Numune ve Uygunsuzluklar. Firma: Özet → Faz 7.\n\n${m.workOrders.map((w) => `- **${w.wo_no}** — ${w.title}`).join("\n")}\n\n01: alici hesabıyla açık transferi kabul edin. 02: saha/alici hesabıyla laboratuvarı ve ekli açıkça TEST ONLY PDF'yi görün; mühür bekletmesini yalnız admin çözebilir. 03: admin hesabıyla sunulan faaliyeti inceleyin; kabul ve NC kapanışını siz yapın. Otomatik EXIMERA kabul/rapor onayı verilmedi. 04/05: yöneticiyle kabul/planlama/saha başlatmayı deneyin. 06: yalnız rakip hesabı ve admin görür. Tekliflerim: seçilmemiş DEMO taslağını düzenleyin.\n\n## Temizleme\nUygulama klasöründe: node scripts/inspection-demo.mjs remove --confirm=TEST_ONLY\nYalnız manifestteki DEMO kökleri ve bağlı test içerikleri temizlenir; sayaçlar geri alınmaz. Eklenmiş dış atama/iş/kullanıcı veya rapor/fatura varsa güvenlik için durur. Temizledikten sonra demo parolaları çalışmaz.\n\nPaket: ${token}\n`,
      { mode: 0o600, flag: "wx" },
    );
    written.push(credentials);
    identityDb.exec("COMMIT");
    db.exec("COMMIT");
  } catch (e) {
    if (db.isTransaction) db.exec("ROLLBACK");
    if (identityDb.isTransaction) identityDb.exec("ROLLBACK");
    for (const p of written)
      try {
        unlinkSync(p);
      } catch {}
    throw e;
  }
  return {
    created: true,
    bundleId: token,
    credentials,
    counts: {
      companies: m.companies.length,
      users: m.users.length,
      requests: m.requests.length,
      workOrders: m.workOrders.length,
    },
  };
}
async function main() {
  requireValue(
    !process.env.DB_ENGINE || process.env.DB_ENGINE === "sqlite",
    "Demo supports SQLite only.",
  );
  const command = process.argv[2] || "status";
  requireValue(
    ["create", "status", "remove"].includes(command),
    "Use create|status|remove.",
  );
  if (command !== "status")
    requireValue(
      arg("confirm") === "TEST_ONLY",
      "Explicit --confirm=TEST_ONLY required; never auto-seed live data.",
    );
  const ctx = openDemoDatabase({
    dataDir: path.resolve(
      arg("data-dir") ||
        path.dirname(
          process.env.SQLITE_MAIN_PATH ||
            process.env.SQLITE_PATH ||
            "data/eximera.sqlite",
        ),
    ),
    ...(!arg("data-dir")
      ? {
          mainPath:
            process.env.SQLITE_MAIN_PATH ||
            process.env.SQLITE_PATH ||
            "data/eximera.sqlite",
          inspectionPath:
            process.env.SQLITE_INSPECTION_PATH ||
            path.join(
              path.dirname(
                process.env.SQLITE_MAIN_PATH ||
                  process.env.SQLITE_PATH ||
                  "data/eximera.sqlite",
              ),
              "eximera-inspection.db",
            ),
        }
      : {}),
    storageRoot: path.resolve(arg("storage-root") || "storage/inspection"),
  });
  try {
    const result =
      command === "create"
        ? await createDemo(ctx)
        : command === "remove"
          ? removeDemo(ctx)
          : { active: !!demoManifest(ctx.db), manifest: demoManifest(ctx.db) };
    console.log(json(result));
    if (result.fileCleanupFailures?.length) process.exitCode = 1;
  } finally {
    ctx.db.close();
    ctx.identityDb.close();
  }
}
if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  main().catch((e) => {
    console.error("Demo işlemi durduruldu:", e.message);
    process.exitCode = 1;
  });
