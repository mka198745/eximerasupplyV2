/** Phase 8: independent inspection DB, immutable submissions/PDFs, explicit
 * EXIMERA decisions. PDF work is outside transactions; locks and sources are
 * rechecked inside the final synchronous transaction (no async transaction). */
import express, {
  type RequestHandler,
  type Request,
  type Response,
  type NextFunction,
} from "express";
import { randomUUID } from "node:crypto";
import {
  store,
  order,
  requestLive,
  lock,
  manager,
  text,
  reason,
  now,
  fail,
  session,
  WorkOrderError,
  type Session,
} from "./inspectionWorkOrders";
import {
  REPORT_FIELDS,
  REPORT_RESULTS,
  REPORT_STATUSES,
  emptyReport,
  type ReportContent,
} from "../shared/inspectionReports";
import {
  reportSources,
  reportProblems,
  verifyReportEvidence,
  digest,
} from "./inspectionReportSources";
import { renderReportPdf, withReportPdf } from "./inspectionReportPdf";
type Row = Record<string, any>;
const wrap =
  (fn: (req: Request, res: Response) => unknown): RequestHandler =>
  (req, res, next) => {
    try {
      Promise.resolve(fn(req, res)).catch(next);
    } catch (e) {
      next(e);
    }
  };
const fields = [...Object.keys(REPORT_FIELDS), "result", "report_language"];
const CONTENT_MAX: Record<string, number> = {
  title: 200,
  surveyor: 120,
  inspection_type: 200,
  inspection_date: 10,
  location: 500,
  commodity: 300,
  quantity_text: 300,
  inspected_quantity: 300,
  result: 30,
  report_language: 2,
};
function writer(s: Session) {
  if (!manager(s) && s.role !== "insp_surveyor")
    fail(403, "Rapor yazma yetkisi gerekli.");
}
function internal(s: Session) {
  if (!s.internal)
    fail(
      403,
      "İnceleme/revizyon kararı ve nihai onay yalnız EXIMERA iç biriminindir.",
    );
}
function writable(w: Row) {
  requestLive(w);
  if (!["in_progress", "field_completed"].includes(w.status))
    fail(409, "Bu iş emri rapor yazımına açık değil.");
}
function managed(r: Row) {
  if (!r.managed_v7)
    fail(409, "Legacy rapor salt okunur; geçmiş rapor/PDF/onay uydurulamaz.");
}
function getReport(id: string, s: Session) {
  const r = store()
    .db.prepare(
      "SELECT * FROM inspection_reports WHERE id=? AND deleted_at IS NULL",
    )
    .get(id) as Row | undefined;
  if (!r) fail(404, "Rapor bulunamadı.");
  const w = order(r.work_order_id, s);
  if (r.company_id !== w.company_id) fail(404, "Rapor bulunamadı.");
  return { r, w };
}
function locks(r: Row, w: Row, b: Row) {
  if (
    !Number.isSafeInteger(b.edit_version) ||
    b.edit_version !== r.edit_version
  )
    fail(409, "Rapor değişti; güncel sürümü yenileyin.");
  lock(w, { edit_version: b.work_order_edit_version });
}
function content(r: Row): ReportContent {
  return Object.fromEntries(
    fields.map((k) => [k, r[k] ?? ""]),
  ) as ReportContent;
}
function parseContent(input: unknown, base: Row = emptyReport()) {
  if (!input || typeof input !== "object" || Array.isArray(input))
    fail(400, "Rapor içeriği nesne olmalı.");
  const b = input as Row;
  for (const k of Object.keys(b))
    if (!fields.includes(k)) fail(400, "Bilinmeyen rapor alanı.");
  const result = content(base);
  for (const k of fields)
    if (Object.hasOwn(b, k))
      (result as Row)[k] = text(b[k], CONTENT_MAX[k] || 4000);
  if (
    !["tr", "en"].includes(result.report_language) ||
    !Object.hasOwn(REPORT_RESULTS, result.result)
  )
    fail(400, "Geçerli rapor dili ve insan değerlendirmesi seçin.");
  if (result.inspection_date) {
    const d = result.inspection_date;
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(d) ||
      !Number.isFinite(Date.parse(d)) ||
      new Date(d).toISOString().slice(0, 10) !== d ||
      d > now().slice(0, 10)
    )
      fail(400, "Gözetim tarihi geçerli, geçmiş/bugün UTC tarihi olmalı.");
  }
  return result;
}
function validateSubmission(r: Row) {
  for (const k of Object.keys(REPORT_FIELDS))
    if (!String(r[k] || "").trim())
      fail(
        400,
        `${(REPORT_FIELDS as Row)[k]} gerekli; uygulanmıyorsa gerekçesini açıkça yazın.`,
      );
  if (r.result === "pending")
    fail(
      400,
      "Sonuç otomatik hesaplanmaz; açık insan değerlendirmesi gerekli.",
    );
  parseContent(content(r));
  if (r.revision_due_date && r.revision_due_date < now().slice(0, 10))
    fail(409, "Revizyon son tarihi geçti. EXIMERA yeni tarih belirlemeli.");
}
function readiness(w: Row) {
  const problems = reportProblems(w);
  if (problems.length) fail(409, problems.join(" "));
  verifyReportEvidence(w);
}
function version(r: Row, no = r.version) {
  const v = store()
    .db.prepare(
      "SELECT * FROM inspection_report_versions WHERE report_id=? AND version=? AND managed_v7=1",
    )
    .get(r.id, no) as Row | undefined;
  if (!v) fail(404, "İzlenebilir rapor sürümü bulunamadı.");
  return v;
}
function matches(w: Row, v?: Row) {
  return !!v && digest(JSON.stringify(reportSources(w))) === v.source_sha256;
}
function versionConfirmation(r: Row, b: Row) {
  const v = version(r);
  if (b.version !== r.version || b.content_sha256 !== v.content_sha256)
    fail(409, "İncelenen rapor sürümü/hash değişti; doğru sürümü açın.");
  return v;
}
function deadline(v: unknown) {
  const s = text(v, 10);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(s) ||
    !Number.isFinite(Date.parse(s)) ||
    new Date(s).toISOString().slice(0, 10) !== s ||
    s < now().slice(0, 10)
  )
    fail(400, "Geçerli, geçmiş olmayan revizyon hedef tarihi gerekli.");
  return s;
}
function journal(
  r: Row,
  w: Row,
  s: Session,
  action: string,
  note: string,
  metadata: Row = {},
) {
  const db = store().db,
    at = now();
  if (
    (
      db
        .prepare(
          "SELECT COUNT(*) n FROM inspection_report_approvals WHERE report_id=?",
        )
        .get(r.id) as Row
    ).n >= 2000
  )
    fail(409, "Rapor geçmiş sınırı 2000. EXIMERA ile kontrollü arşivleyin.");
  db.prepare(
    "UPDATE inspection_reports SET edit_version=edit_version+1,updated_at=? WHERE id=?",
  ).run(at, r.id);
  db.prepare(
    "UPDATE inspection_work_orders SET edit_version=edit_version+1,updated_at=? WHERE id=?",
  ).run(at, w.id);
  const updated = db
    .prepare("SELECT version,status FROM inspection_reports WHERE id=?")
    .get(r.id) as Row;
  db.prepare(
    "INSERT INTO inspection_report_approvals(id,report_id,action,note,actor,acted_at,created_at,report_version,actor_id,metadata) VALUES(?,?,?,?,?,?,?,?,?,?)",
  ).run(
    randomUUID(),
    r.id,
    "report." + action,
    note,
    s.username,
    at,
    at,
    updated.version,
    s.id,
    JSON.stringify({ before: r.status, after: updated.status, ...metadata }),
  );
  db.prepare(
    "INSERT INTO inspection_work_order_status_history(id,work_order_id,prev_status,new_status,note,actor,side,created_at,action) VALUES(?,?,?,?,?,?,?,?,?)",
  ).run(
    randomUUID(),
    w.id,
    w.status,
    w.status,
    note,
    s.username,
    s.internal ? "internal" : "company",
    at,
    "report." + action,
  );
  const payload = JSON.stringify({
    reportId: r.id,
    workOrderId: w.id,
    companyId: w.company_id,
    version: updated.version,
    status: updated.status,
    testOnly: !!r.test_only,
    ...metadata,
  });
  db.prepare(
    "INSERT INTO inspection_audit_logs(id,action,company_id,actor,payload,created_at) VALUES(?,?,?,?,?,?)",
  ).run(
    randomUUID(),
    "report." + action,
    w.company_id,
    s.username,
    payload,
    at,
  );
  const key = `report.${action}:${r.id}:${r.edit_version}`;
  db.prepare(
    "INSERT INTO inspection_outbox_events(id,event,entity_type,entity_id,payload,idempotency_key,created_at) VALUES(?,?,?,?,?,?,?)",
  ).run(
    randomUUID(),
    "inspection.report." + action,
    "inspection_report",
    r.id,
    payload,
    key,
    at,
  );
  if (!["created", "saved", "revision_started"].includes(action))
    db.prepare(
      "INSERT INTO inspection_notifications(id,audience,company_id,event,entity_type,entity_id,title,body,email_status,dedupe_key,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)",
    ).run(
      randomUUID(),
      s.internal ? "company" : "internal",
      s.internal ? w.company_id : null,
      "report." + action,
      "inspection_report",
      r.id,
      (r.test_only ? "TEST ONLY / DEMO · " : "") + "Rapor durumu güncellendi",
      `${r.report_no} · v${updated.version} · ${REPORT_STATUSES[updated.status] || updated.status}`,
      "not_scheduled",
      key,
      at,
    );
}
function putDocument(
  r: Row,
  vid: string,
  kind: string,
  pdf: Buffer,
  s: Session,
) {
  const db = store().db;
  if (pdf.length > 8 * 1024 * 1024) fail(413, "PDF en fazla 8 MB olabilir.");
  if (
    Number(
      (
        db
          .prepare(
            "SELECT COALESCE(SUM(file_size),0) n FROM inspection_report_documents WHERE report_id=?",
          )
          .get(r.id) as Row
      ).n,
    ) +
      pdf.length >
    64 * 1024 * 1024
  )
    fail(409, "Bu raporun immutable PDF toplam sınırı 64 MB.");
  db.prepare(
    "INSERT INTO inspection_report_documents(id,report_id,version_id,kind,content,sha256,file_size,created_by,created_at) VALUES(?,?,?,?,?,?,?,?,?)",
  ).run(
    randomUUID(),
    r.id,
    vid,
    kind,
    pdf,
    digest(pdf),
    pdf.length,
    s.username,
    now(),
  );
}
function projection(r: Row, w: Row) {
  return {
    ...Object.fromEntries(
      [
        "id",
        "report_no",
        "work_order_id",
        "company_id",
        "managed_v7",
        "edit_version",
        "version",
        "status",
        "prepared_by",
        "submitted_at",
        "approved_at",
        "approved_by",
        "revision_reason",
        "revision_due_date",
        "test_only",
        "created_at",
        "updated_at",
      ].map((k) => [k, r[k] ?? null]),
    ),
    ...content(r),
    wo_no: w.wo_no,
    company_name: w.company_name,
    commodity_name: w.commodity_name,
  };
}
function wo(w: Row) {
  return {
    id: w.id,
    wo_no: w.wo_no,
    company_name: w.company_name,
    commodity_name: w.commodity_name,
    status: w.status,
    edit_version: w.edit_version,
  };
}
function detail(r: Row, w: Row, s: Session) {
  const db = store().db,
    vs = db
      .prepare(
        "SELECT id,version,status,managed_v7,content_sha256,source_sha256,created_by,created_at,test_only FROM inspection_report_versions WHERE report_id=? ORDER BY version,id",
      )
      .all(r.id) as Row[];
  const current = vs.find((v) => v.version === r.version && v.managed_v7),
    sourceMatches = matches(w, current),
    problems = reportProblems(w);
  if (r.status === "approved" && sourceMatches && !problems.length) {
    try {
      verifyReportEvidence(w);
    } catch (e) {
      if (e instanceof WorkOrderError) problems.push(e.message);
      else throw e;
    }
  }
  return {
    report: projection(r, w),
    workOrder: wo(w),
    versions: vs,
    documents: db
      .prepare(
        "SELECT id,version_id,kind,sha256,file_size,created_at,invalidated_at,invalidation_reason FROM inspection_report_documents WHERE report_id=? ORDER BY created_at,rowid",
      )
      .all(r.id),
    history: db
      .prepare(
        "SELECT id,action,note,actor,report_version,acted_at,metadata FROM inspection_report_approvals WHERE report_id=? ORDER BY created_at DESC,rowid DESC LIMIT 20",
      )
      .all(r.id),
    historyTotal: (
      db
        .prepare(
          "SELECT COUNT(*) n FROM inspection_report_approvals WHERE report_id=?",
        )
        .get(r.id) as Row
    ).n,
    problems,
    sourceMatches,
    approvalValid: r.status === "approved" && sourceMatches && !problems.length,
    editable:
      !!r.managed_v7 &&
      (manager(s) || s.role === "insp_surveyor") &&
      ["draft", "revising"].includes(r.status) &&
      ["in_progress", "field_completed"].includes(w.status),
    canSubmit:
      !!r.managed_v7 &&
      manager(s) &&
      ["draft", "revising"].includes(r.status) &&
      !problems.length,
  };
}
function sendPdf(res: Response, pdf: Buffer, name: string, sha: string) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Security-Policy", "default-src 'none'; sandbox");
  res.setHeader("X-Report-SHA256", sha);
  res.setHeader("Content-Disposition", `attachment; filename="${name}"`);
  res.type("application/pdf").send(pdf);
}
const filename = (r: Row, suffix: string) =>
  `${r.test_only ? "TEST-ONLY-" : ""}${String(r.report_no).replace(/[^a-zA-Z0-9_-]/g, "_")}-v${r.version}-${suffix}.pdf`;
export function createInspectionReportsRouter(
  auth: RequestHandler,
  admin: RequestHandler,
) {
  const router = express.Router();
  router.use(["/admin/reports", "/company/reports"], auth);
  router.use("/admin/reports", admin);
  router.use("/company/reports", (_req, res, next) => {
    if (session(res).internal || !session(res).companyId) {
      res.status(403).json({ error: "Firma oturumu gerekli." });
      return;
    }
    next();
  });
  router.use(["/admin/reports", "/company/reports"], (req, res, next) => {
    if (
      !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      (req.headers["x-wxm-request"] !== "1" || !req.is("application/json"))
    ) {
      res.status(403).json({ error: "JSON ve X-WXM-Request başlığı gerekli." });
      return;
    }
    next();
  });
  for (const side of ["admin", "company"]) {
    const prefix = `/${side}/reports`;
    router.get(
      `${prefix}/work-orders/:workOrderId`,
      wrap((req, res) => {
        const w = order(String(req.params.workOrderId), session(res));
        const r = store()
          .db.prepare(
            "SELECT id FROM inspection_reports WHERE work_order_id=? AND managed_v7=1 AND deleted_at IS NULL",
          )
          .get(w.id) as Row | undefined;
        res.json({
          workOrder: wo(w),
          reportId: r?.id || null,
          problems: reportProblems(w),
        });
      }),
    );
    for (const candidates of [false, true])
      router.get(
        prefix + (candidates ? "/work-orders" : ""),
        wrap((req, res) => {
          const s = session(res),
            q = text(req.query.q, 120),
            status = text(req.query.status, 40),
            wid = text(req.query.work_order_id, 80),
            page = Number(req.query.page || 1);
          if (!Number.isSafeInteger(page) || page < 1 || page > 100000)
            fail(400, "Geçerli sayfa gerekli.");
          if (status && !Object.hasOwn(REPORT_STATUSES, status))
            fail(400, "Geçersiz rapor durumu.");
          const clauses = ["w.deleted_at IS NULL"],
            args: (string | number)[] = [];
          if (!s.internal) {
            clauses.push("w.company_id=? AND w.status<>'draft'");
            args.push(s.companyId!);
            if (s.role === "insp_surveyor") {
              clauses.push(
                "EXISTS(SELECT 1 FROM inspection_work_order_personnel p WHERE p.work_order_id=w.id AND p.user_id=? AND p.removed_at IS NULL)",
              );
              args.push(s.id);
            }
          }
          if (q) {
            clauses.push(
              `(w.wo_no LIKE ? ESCAPE '\\' OR r.report_no LIKE ? ESCAPE '\\' OR req.commodity_name LIKE ? ESCAPE '\\')`,
            );
            const pattern = "%" + q.replace(/[\\%_]/g, "\\$&") + "%";
            args.push(pattern, pattern, pattern);
          }
          if (wid) {
            clauses.push("w.id=?");
            args.push(wid);
          }
          if (candidates)
            clauses.push(
              "w.status IN ('in_progress','field_completed') AND r.id IS NULL",
            );
          else {
            clauses.push("r.deleted_at IS NULL AND r.id IS NOT NULL");
            if (status) {
              clauses.push("r.status=?");
              args.push(status);
            }
          }
          const from = `FROM inspection_work_orders w JOIN inspection_requests req ON req.id=w.request_id JOIN inspection_companies c ON c.id=w.company_id ${candidates ? "LEFT JOIN" : "JOIN"} inspection_reports r ON r.work_order_id=w.id ${candidates ? "AND r.managed_v7=1 AND r.deleted_at IS NULL" : ""} WHERE ${clauses.join(" AND ")}`;
          const db = store().db,
            total = (
              db.prepare(`SELECT COUNT(*) n ${from}`).get(...args) as Row
            ).n;
          const cols = candidates
            ? "w.id,w.wo_no,w.status,w.edit_version,c.name company_name,req.commodity_name"
            : "r.id,r.report_no,r.work_order_id,r.title,r.status,r.version,r.test_only,r.managed_v7,r.updated_at,w.wo_no,c.name company_name,req.commodity_name";
          res.json({
            entries: db
              .prepare(
                `SELECT ${cols} ${from} ORDER BY w.created_at DESC,w.id,r.id LIMIT 20 OFFSET ?`,
              )
              .all(...args, (page - 1) * 20),
            total,
            page,
          });
        }),
      );
    router.post(
      prefix,
      wrap((req, res) => {
        const s = session(res),
          b = req.body || {},
          note = reason(b);
        writer(s);
        let rid = "";
        store().transaction(() => {
          const w = order(text(b.work_order_id, 80), s);
          writable(w);
          lock(w, { edit_version: b.work_order_edit_version });
          const db = store().db;
          if (
            db
              .prepare(
                "SELECT id FROM inspection_reports WHERE work_order_id=? AND managed_v7=1 AND deleted_at IS NULL",
              )
              .get(w.id)
          )
            fail(409, "Bu iş emrinin izlenebilir raporu zaten var.");
          const testOnly = /TEST ONLY|DEMO/i.test(
              w.company_name + " " + w.commodity_name,
            ),
            c = parseContent(b.content || {}, {
              ...emptyReport(),
              title: testOnly
                ? "TEST ONLY / DEMO — Rapor taslağı"
                : "Gözetim Raporu",
              commodity: w.commodity_name,
            });
          const year = new Date().getUTCFullYear(),
            key = `report:${year}`,
            max = Number(
              (
                db
                  .prepare(
                    "SELECT COALESCE(MAX(CAST(SUBSTR(report_no,-6) AS INTEGER)),0) n FROM inspection_reports WHERE report_no GLOB ?",
                  )
                  .get(`EXM-RPT-${year}-` + "[0-9]".repeat(6)) as Row
              ).n,
            );
          db.prepare(
            "INSERT OR IGNORE INTO inspection_number_sequences(sequence_key,next_value) VALUES(?,?)",
          ).run(key, max + 1);
          const n = Number(
            (
              db
                .prepare(
                  "SELECT next_value FROM inspection_number_sequences WHERE sequence_key=?",
                )
                .get(key) as Row
            ).next_value,
          );
          if (n > 999999) fail(409, "Yıllık rapor numara sınırı.");
          db.prepare(
            "UPDATE inspection_number_sequences SET next_value=next_value+1 WHERE sequence_key=?",
          ).run(key);
          rid = randomUUID();
          const reportNo = `EXM-RPT-${year}-${String(n).padStart(6, "0")}`,
            at = now();
          db.prepare(
            `INSERT INTO inspection_reports(id,report_no,work_order_id,company_id,managed_v7,version,status,prepared_by,prepared_by_id,test_only,created_at,${fields.join(",")}) VALUES(?,?,?,?,1,0,'draft',?,?,?,?,${fields.map(() => "?").join(",")})`,
          ).run(
            rid,
            reportNo,
            w.id,
            w.company_id,
            s.username,
            s.id,
            testOnly ? 1 : 0,
            at,
            ...fields.map((k) => (c as Row)[k]),
          );
          const { r } = getReport(rid, s);
          journal(r, w, s, "created", note);
        });
        res.status(201).json({ id: rid });
      }),
    );
    router.get(
      `${prefix}/:id`,
      wrap((req, res) => {
        const s = session(res),
          { r, w } = getReport(String(req.params.id), s);
        res.json(detail(r, w, s));
      }),
    );
    router.get(
      `${prefix}/:id/sources`,
      wrap((req, res) => {
        const { w } = getReport(String(req.params.id), session(res));
        res.json({ sources: reportSources(w) });
      }),
    );
    router.get(
      `${prefix}/:id/history`,
      wrap((req, res) => {
        const { r } = getReport(String(req.params.id), session(res)),
          page = Number(req.query.page || 1);
        if (!Number.isSafeInteger(page) || page < 1 || page > 100000)
          fail(400, "Geçerli sayfa gerekli.");
        res.json({
          entries: store()
            .db.prepare(
              "SELECT id,action,note,actor,report_version,acted_at,metadata FROM inspection_report_approvals WHERE report_id=? ORDER BY created_at DESC,rowid DESC LIMIT 20 OFFSET ?",
            )
            .all(r.id, (page - 1) * 20),
        });
      }),
    );
    router.get(
      `${prefix}/:id/versions/:version`,
      wrap((req, res) => {
        const { r } = getReport(String(req.params.id), session(res)),
          n = Number(req.params.version);
        if (!Number.isSafeInteger(n) || n < 1)
          fail(400, "Geçerli sürüm gerekli.");
        const v = version(r, n);
        if (digest(v.snapshot) !== v.content_sha256)
          fail(503, "Rapor snapshot bütünlük kontrolü başarısız.");
        res.json({
          version: {
            id: v.id,
            version: v.version,
            content_sha256: v.content_sha256,
            source_sha256: v.source_sha256,
            created_by: v.created_by,
            created_at: v.created_at,
          },
          snapshot: JSON.parse(v.snapshot),
        });
      }),
    );
    router.get(
      `${prefix}/:id/preview.pdf`,
      wrap(async (req, res) => {
        const s = session(res);
        await withReportPdf(s.id, async () => {
          const { r, w } = getReport(String(req.params.id), s);
          managed(r);
          const sources = reportSources(w),
            snap = {
              report_no: r.report_no,
              version:
                r.version + (["draft", "revising"].includes(r.status) ? 1 : 0),
              content: content(r),
              sources,
              source_sha256: digest(JSON.stringify(sources)),
              test_only: !!r.test_only,
              captured_at: now(),
              prepared_by: r.prepared_by,
              submitted_by: null,
            };
          const pdf = await renderReportPdf(snap, "preview");
          getReport(r.id, s);
          store()
            .db.prepare(
              "INSERT INTO inspection_audit_logs(id,action,company_id,actor,payload,created_at) VALUES(?,?,?,?,?,?)",
            )
            .run(
              randomUUID(),
              "report.preview_downloaded",
              w.company_id,
              s.username,
              JSON.stringify({
                reportId: r.id,
                workOrderId: w.id,
                draft: true,
                pdf_sha256: digest(pdf),
                source_sha256: snap.source_sha256,
              }),
              now(),
            );
          sendPdf(
            res,
            pdf,
            filename({ ...r, version: snap.version }, "DRAFT-UNAPPROVED"),
            digest(pdf),
          );
        });
      }),
    );
    router.get(
      `${prefix}/:id/documents/:documentId/download`,
      wrap((req, res) => {
        const s = session(res),
          { r, w } = getReport(String(req.params.id), s),
          d = store()
            .db.prepare(
              "SELECT * FROM inspection_report_documents WHERE id=? AND report_id=?",
            )
            .get(String(req.params.documentId), r.id) as Row | undefined;
        if (!d) fail(404, "PDF bulunamadı.");
        const v = store()
          .db.prepare(
            "SELECT version FROM inspection_report_versions WHERE id=? AND report_id=?",
          )
          .get(d.version_id, r.id) as Row;
        let suffix = "UNAPPROVED-REVIEW";
        if (d.kind === "approved") {
          const valid =
            r.status === "approved" &&
            r.version === v.version &&
            !d.invalidated_at &&
            matches(w, version(r)) &&
            !reportProblems(w).length;
          if (!valid) {
            if (!s.internal || req.query.historical !== "1")
              fail(
                409,
                "Bu onay PDF’si güncel/geçerli değil. Geçmiş kopyaya yalnız EXIMERA açık arşiv isteğiyle erişebilir.",
              );
            suffix = "HISTORICAL-NOT-CURRENT";
          } else {
            verifyReportEvidence(w);
            suffix = "APPROVAL-RECORDED";
          }
        }
        const pdf = Buffer.from(d.content);
        if (digest(pdf) !== d.sha256 || pdf.length !== d.file_size)
          fail(503, "Rapor PDF bütünlük kontrolü başarısız.");
        store()
          .db.prepare(
            "INSERT INTO inspection_audit_logs(id,action,company_id,actor,payload,created_at) VALUES(?,?,?,?,?,?)",
          )
          .run(
            randomUUID(),
            "report.pdf_downloaded",
            w.company_id,
            s.username,
            JSON.stringify({
              reportId: r.id,
              documentId: d.id,
              version: v.version,
              kind: d.kind,
              historical: suffix === "HISTORICAL-NOT-CURRENT",
              sha256: d.sha256,
            }),
            now(),
          );
        sendPdf(
          res,
          pdf,
          filename({ ...r, version: v.version }, suffix),
          d.sha256,
        );
      }),
    );
    router.post(
      `${prefix}/:id/commands`,
      wrap(async (req, res) => {
        const s = session(res),
          b = req.body || {},
          note = reason(b),
          command = text(b.command, 40),
          initial = getReport(String(req.params.id), s);
        writer(s);
        managed(initial.r);
        locks(initial.r, initial.w, b);
        if (command === "submit") {
          if (!manager(s))
            fail(
              403,
              "Raporu EXIMERA’ya yalnız firma yöneticisi/iç birim sunabilir.",
            );
          if (b.attestation !== true)
            fail(
              400,
              "Gerçek girdileri kontrol ettiğinize dair açık sunum beyanı gerekli.",
            );
          await withReportPdf(s.id, async () => {
            const { r, w } = getReport(initial.r.id, s);
            locks(r, w, b);
            writable(w);
            if (!["draft", "revising"].includes(r.status))
              fail(409, "Rapor sunulabilir taslak durumunda değil.");
            validateSubmission(r);
            readiness(w);
            if (r.version >= 50) fail(409, "Rapor sürüm sınırı 50.");
            const sources = reportSources(w),
              sourceHash = digest(JSON.stringify(sources)),
              snap = {
                schema: 1,
                report_no: r.report_no,
                version: r.version + 1,
                content: content(r),
                sources,
                source_sha256: sourceHash,
                test_only: !!r.test_only,
                captured_at: now(),
                prepared_by: r.prepared_by,
                submitted_by: s.username,
              },
              snapshot = JSON.stringify(snap),
              hash = digest(snapshot),
              pdf = await renderReportPdf(snap, "submitted");
            store().transaction(() => {
              const current = getReport(r.id, s);
              locks(current.r, current.w, b);
              writable(current.w);
              readiness(current.w);
              if (
                digest(JSON.stringify(reportSources(current.w))) !== sourceHash
              )
                fail(
                  409,
                  "Rapor kaynakları PDF üretilirken değişti; yeniden deneyin.",
                );
              const vid = randomUUID(),
                at = now(),
                db = store().db;
              db.prepare(
                "INSERT INTO inspection_report_versions(id,report_id,version,status,snapshot,created_by,created_at,managed_v7,content_sha256,source_sha256,submitted_by_id,test_only) VALUES(?,?,?,'submitted',?,?,?,1,?,?,?,?)",
              ).run(
                vid,
                r.id,
                snap.version,
                snapshot,
                s.username,
                at,
                hash,
                sourceHash,
                s.id,
                r.test_only,
              );
              putDocument(r, vid, "submitted", pdf, s);
              db.prepare(
                "UPDATE inspection_reports SET version=?,status='submitted',submitted_at=?,submitted_by_id=?,approved_at=NULL,approved_by=NULL WHERE id=?",
              ).run(snap.version, at, s.id, r.id);
              journal(r, current.w, s, "submitted", note, {
                content_sha256: hash,
                source_sha256: sourceHash,
              });
            });
          });
          res.json({ ok: true });
          return;
        }
        if (command === "approve") {
          internal(s);
          if (b.confirm !== true)
            fail(400, "Açık EXIMERA nihai onay teyidi gerekli.");
          await withReportPdf(s.id, async () => {
            const { r, w } = getReport(initial.r.id, s);
            locks(r, w, b);
            const v = versionConfirmation(r, b);
            if (r.status !== "under_review")
              fail(409, "Rapor önce EXIMERA incelemesine alınmalı.");
            if (v.submitted_by_id === s.id || r.prepared_by_id === s.id)
              fail(
                403,
                "Hazırladığınız veya sunduğunuz raporu kendiniz onaylayamazsınız; farklı EXIMERA yetkilisi gerekli.",
              );
            readiness(w);
            if (!matches(w, v))
              fail(409, "Sunumdan sonra kaynaklar değişti; revizyon isteyin.");
            const snap = JSON.parse(v.snapshot);
            if (digest(v.snapshot) !== v.content_sha256)
              fail(503, "Rapor snapshot bütünlük kontrolü başarısız.");
            const approval = { actor: s.username, at: now(), note },
              pdf = await renderReportPdf(snap, "approved", approval);
            store().transaction(() => {
              const current = getReport(r.id, s);
              locks(current.r, current.w, b);
              versionConfirmation(current.r, b);
              readiness(current.w);
              if (!matches(current.w, v))
                fail(409, "Onay sırasında kaynaklar değişti.");
              putDocument(r, v.id, "approved", pdf, s);
              store()
                .db.prepare(
                  "UPDATE inspection_reports SET status='approved',approved_at=?,approved_by=?,revision_reason=NULL,revision_due_date=NULL WHERE id=?",
                )
                .run(approval.at, s.username, r.id);
              journal(r, current.w, s, "approved", note, {
                content_sha256: v.content_sha256,
                pdf_sha256: digest(pdf),
              });
            });
          });
          res.json({ ok: true });
          return;
        }
        store().transaction(() => {
          const { r, w } = getReport(initial.r.id, s);
          locks(r, w, b);
          const db = store().db;
          if (command === "save") {
            writable(w);
            if (!["draft", "revising"].includes(r.status))
              fail(
                409,
                "Sunulmuş/onaylı içerik değişmez. Önce revizyon kararı gerekli.",
              );
            const c = parseContent(b.content, r);
            db.prepare(
              `UPDATE inspection_reports SET ${fields.map((k) => k + "=?").join(",")} WHERE id=?`,
            ).run(...fields.map((k) => (c as Row)[k]), r.id);
            journal(r, w, s, "saved", note, {
              draft_sha256: digest(JSON.stringify(c)),
            });
          } else if (command === "review") {
            internal(s);
            if (r.status !== "submitted")
              fail(409, "Yalnız sunulmuş rapor incelemeye alınır.");
            versionConfirmation(r, b);
            db.prepare(
              "UPDATE inspection_reports SET status='under_review' WHERE id=?",
            ).run(r.id);
            journal(r, w, s, "review_started", note);
          } else if (command === "request_revision" || command === "reopen") {
            internal(s);
            if (
              command === "reopen"
                ? r.status !== "approved"
                : !["submitted", "under_review"].includes(r.status)
            )
              fail(409, "Bu rapor durumunda revizyon kararı verilemez.");
            versionConfirmation(r, b);
            const due = deadline(b.due_date);
            if (command === "reopen")
              db.prepare(
                "UPDATE inspection_report_documents SET invalidated_at=?,invalidation_reason=? WHERE report_id=? AND kind='approved' AND invalidated_at IS NULL",
              ).run(now(), note, r.id);
            db.prepare(
              "UPDATE inspection_reports SET status='revision_requested',revision_reason=?,revision_due_date=?,approved_at=NULL,approved_by=NULL WHERE id=?",
            ).run(note, due, r.id);
            journal(
              r,
              w,
              s,
              command === "reopen" ? "approval_revoked" : "revision_requested",
              note,
              { due_date: due },
            );
          } else if (command === "start_revision") {
            writable(w);
            if (r.status !== "revision_requested")
              fail(409, "Önce EXIMERA revizyon istemeli.");
            db.prepare(
              "UPDATE inspection_reports SET status='revising' WHERE id=?",
            ).run(r.id);
            journal(r, w, s, "revision_started", note);
          } else if (command === "extend_revision") {
            internal(s);
            if (!["revision_requested", "revising"].includes(r.status))
              fail(409, "Açık revizyon gerekli.");
            const due = deadline(b.due_date);
            db.prepare(
              "UPDATE inspection_reports SET revision_due_date=? WHERE id=?",
            ).run(due, r.id);
            journal(r, w, s, "revision_deadline_updated", note, {
              due_date: due,
            });
          } else fail(400, "Geçersiz rapor komutu.");
        });
        res.json({ ok: true });
      }),
    );
  }
  router.use(
    (error: unknown, _req: Request, res: Response, next: NextFunction) => {
      if (res.headersSent) {
        next(error);
        return;
      }
      if (error instanceof WorkOrderError) {
        res.status(error.status).json({ error: error.message });
        return;
      }
      console.error(
        "[inspection reports]",
        error instanceof Error ? error.message : "unknown error",
      );
      res.status(500).json({ error: "Rapor işlemi tamamlanamadı." });
    },
  );
  return router;
}
