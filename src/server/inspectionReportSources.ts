/** All report sources are allowlisted inspection-domain data. Never prices,
 * internal request references, raw storage paths, user credentials or other DBs. */
import { createHash } from "node:crypto";
import { statSync, openSync, readSync, closeSync } from "node:fs";
import { store, fail } from "./inspectionWorkOrders";
import { qualityCompletionProblem } from "./inspectionQualityRules";
import { fieldCompletionProblem } from "./inspectionFieldRules";
import { qualityPath } from "./inspectionQualityMedia";
import { mediaPath } from "./inspectionFieldMedia";
type Row = Record<string, any>;
export const digest = (value: string | Buffer) =>
  createHash("sha256").update(value).digest("hex");
function queryRows(
  db: ReturnType<typeof store>["db"],
  sql: string,
  id: string,
): Row[] {
  const r = db.prepare(sql + " LIMIT 501").all(id) as Row[];
  if (r.length > 500)
    fail(
      413,
      "Rapor kaynak bölümü 500 kayıt sınırını aşıyor; kontrollü arşivleme gerekli.",
    );
  return r;
}
export function reportSources(w: Row, db = store().db) {
  const rows = (sql: string, id: string) => queryRows(db, sql, id);
  const source = {
    workOrder: {
      id: w.id,
      wo_no: w.wo_no,
      request_id: w.request_id,
      company_id: w.company_id,
      company_name: w.company_name,
      commodity_name: w.commodity_name,
      status: w.status,
      scope: JSON.parse(w.scope),
      sample_required: w.sample_required,
      report_due_date: w.report_due_date,
      special_instructions: w.special_instructions,
    },
    request: db
      .prepare(
        "SELECT id,request_no,request_type,service_keys,scope_summary,commodity_name,product_desc,product_standard,location_name,location_country,location_city,required_standard,special_instructions,report_language FROM inspection_requests WHERE id=?",
      )
      .get(w.request_id),
    personnel: rows(
      "SELECT id,user_id,person_name,expertise,certificate,assigned_at,removed_at FROM inspection_work_order_personnel WHERE work_order_id=? ORDER BY id",
      w.id,
    ),
    operations: rows(
      "SELECT id,location_name,field_lead,starts_at,ends_at,actual_started_at,actual_ended_at,status,note,checklist_initialized FROM inspection_operations WHERE work_order_id=? ORDER BY id",
      w.id,
    ),
    checklists: rows(
      "SELECT c.id,c.operation_id,c.template_name,c.template_version,c.item_code,c.item_title,c.method,c.acceptance,c.unit,c.value,c.result,c.note,c.filled_by,c.filled_at,c.revision FROM inspection_operation_checklists c JOIN inspection_operations o ON o.id=c.operation_id WHERE o.work_order_id=? ORDER BY c.id",
      w.id,
    ),
    measurements: rows(
      "SELECT m.id,m.operation_id,m.checklist_item_id,m.value,m.unit,m.measured_at,m.measured_by,m.device_name,m.device_serial,m.calibration_ok,m.test_standard,m.tolerance,m.acceptance,m.result,m.note,m.replaces_id,m.superseded_by,m.voided_at,m.void_reason FROM inspection_operation_measurements m JOIN inspection_operations o ON o.id=m.operation_id WHERE o.work_order_id=? ORDER BY m.id",
      w.id,
    ),
    media: rows(
      "SELECT id,operation_id,kind,category,file_name,mime_type,file_size,sha256,caption,taken_at,uploaded_by,voided_at,void_reason FROM inspection_media WHERE work_order_id=? ORDER BY id",
      w.id,
    ),
    issues: rows(
      "SELECT id,operation_id,type,severity,blocking,title,description,observed_at,status,resolution,resolved_by,resolved_at FROM inspection_operation_issues WHERE work_order_id=? ORDER BY id",
      w.id,
    ),
    samples: rows(
      "SELECT id,sample_no,operation_id,managed_v6,product,lot_no,sample_type,quantity,quantity_text,unit,taken_at,location,method,taken_by,packaging,seal_no,status,custodian,custodian_user_id,pending_transfer_id,integrity_hold,void_reason FROM inspection_samples WHERE work_order_id=? ORDER BY id",
      w.id,
    ),
    transfers: rows(
      "SELECT t.id,t.sample_id,t.event,t.from_party,t.to_party,t.seal_no,t.actor,t.transfer_at,t.note,t.dispatch_id,t.receipt_ref,t.seal_condition,t.external_attestation,t.replacement_seal_no FROM inspection_sample_transfers t JOIN inspection_samples s ON s.id=t.sample_id WHERE s.work_order_id=? ORDER BY t.id",
      w.id,
    ),
    tests: rows(
      "SELECT t.id,t.sample_id,t.managed_v6,t.test_name,t.test_standard,t.method,t.parameters,t.lab_name,t.lab_ref_no,t.accredited_scope,t.accreditation_reference,t.test_date,t.status,t.review_note,t.reviewed_by,t.reviewed_at FROM inspection_laboratory_tests t JOIN inspection_samples s ON s.id=t.sample_id WHERE s.work_order_id=? ORDER BY t.id",
      w.id,
    ),
    results: rows(
      "SELECT r.id,r.test_id,r.parameter,r.value,r.unit,r.limit_value,r.verdict,r.report_ref,r.reported_at,r.recorded_by,r.replaces_id,r.superseded_by,r.voided_at,r.void_reason FROM inspection_laboratory_results r JOIN inspection_laboratory_tests t ON t.id=r.test_id JOIN inspection_samples s ON s.id=t.sample_id WHERE s.work_order_id=? ORDER BY r.id",
      w.id,
    ),
    findings: rows(
      "SELECT id,finding_no,managed_v6,operation_id,sample_id,test_id,measurement_id,issue_id,type,severity,blocking,description,found_at,acceptance,risk_level,suggested_action,status,quality_cycle,closed_by,closed_at,closure_note FROM inspection_findings WHERE work_order_id=? ORDER BY id",
      w.id,
    ),
    actions: rows(
      "SELECT a.id,a.finding_id,a.request_note,a.responsible,a.target_date,a.quality_cycle,a.root_cause,a.action_taken,a.control_result,a.status,a.submitted_at,a.review_note,a.closed_by,a.closed_at FROM inspection_corrective_actions a JOIN inspection_findings f ON f.id=a.finding_id WHERE f.work_order_id=? ORDER BY a.id",
      w.id,
    ),
    qualityFiles: rows(
      "SELECT id,entity_type,entity_id,title,file_name,mime_type,file_size,sha256,uploaded_by,created_at,voided_at,void_reason FROM inspection_quality_files WHERE work_order_id=? ORDER BY id",
      w.id,
    ),
    documents: rows(
      "SELECT id,category,title,file_name,mime_type,file_size,created_at FROM inspection_documents WHERE work_order_id=? ORDER BY id",
      w.id,
    ),
  };
  if (Buffer.byteLength(JSON.stringify(source)) > 512 * 1024)
    fail(413, "Rapor kaynak snapshot sınırı 512 KB; veri sessizce kesilmez.");
  return source;
}
export type ReportSources = ReturnType<typeof reportSources>;
export function reportProblems(w: Row): string[] {
  const db = store().db,
    problems: string[] = [];
  if (w.status !== "field_completed")
    problems.push(
      "Rapor sunumu/onayı için iş emri Saha Tamamlandı durumunda olmalı.",
    );
  if (
    !db
      .prepare(
        "SELECT r.id FROM inspection_requests r JOIN inspection_companies c ON c.id=? WHERE r.id=? AND r.status='sent' AND r.deleted_at IS NULL AND c.active=1 AND c.status='approved' AND c.deleted_at IS NULL",
      )
      .get(w.company_id, w.request_id)
  )
    problems.push("Kaynak talep açık, firma onaylı ve aktif olmalı.");
  const ops = db
    .prepare(
      "SELECT id,status FROM inspection_operations WHERE work_order_id=?",
    )
    .all(w.id) as Row[];
  if (
    !ops.some((o) => o.status === "completed") ||
    ops.some((o) => !["completed", "cancelled"].includes(o.status))
  )
    problems.push(
      "En az bir operasyon tamamlanmış olmalı ve açık operasyon kalmamalı.",
    );
  for (const o of ops.filter((o) => o.status === "completed")) {
    const p = fieldCompletionProblem(w, o.id);
    if (p && !problems.includes(p)) problems.push(p);
  }
  const qp = qualityCompletionProblem(w);
  if (qp) problems.push(qp);
  if (
    db
      .prepare(
        "SELECT id FROM inspection_findings WHERE work_order_id=? AND severity='critical' AND status NOT IN ('closed','void')",
      )
      .get(w.id)
  )
    problems.push("Açık kritik uygunsuzluk rapor onayını engeller.");
  if (
    db
      .prepare(
        "SELECT id FROM inspection_samples WHERE work_order_id=? AND status<>'void' AND (integrity_hold=1 OR pending_transfer_id IS NOT NULL)",
      )
      .get(w.id)
  )
    problems.push(
      "Numunelerin bekleyen teslim/bütünlük yükümlülükleri sonuçlandırılmalı.",
    );
  if (
    db
      .prepare(
        "SELECT t.id FROM inspection_laboratory_tests t JOIN inspection_samples s ON s.id=t.sample_id WHERE s.work_order_id=? AND t.status NOT IN ('reviewed','cancelled')",
      )
      .get(w.id)
  )
    problems.push(
      "Tüm laboratuvar testleri EXIMERA tarafından incelenmiş veya gerekçeyle iptal edilmiş olmalı.",
    );
  if (
    db
      .prepare(
        "SELECT id FROM inspection_samples WHERE work_order_id=? AND managed_v6=0 AND status NOT IN ('void','disposed','lost')",
      )
      .get(w.id)
  )
    problems.push(
      "Legacy numune kimliği/teslimi otomatik doğrulanmaz; EXIMERA kontrollü veri geçişi gerekli.",
    );
  return [...new Set(problems)];
}
export function verifyReportEvidence(w: Row) {
  const db = store().db;
  for (const [table, pathFor] of [
    ["inspection_quality_files", qualityPath],
    ["inspection_media", mediaPath],
  ] as const) {
    for (const f of db
      .prepare(
        `SELECT file_ref,file_size,sha256 FROM ${table} WHERE work_order_id=? AND voided_at IS NULL`,
      )
      .all(w.id) as Row[]) {
      try {
        const file = pathFor(f.file_ref);
        if (!f.sha256 || statSync(file).size !== f.file_size)
          fail(409, "Kanıt metadata/içerik uyuşmazlığı.");
        const fd = openSync(file, "r");
        try {
          const hash = createHash("sha256"),
            chunk = Buffer.alloc(64 * 1024);
          let n = 0;
          while ((n = readSync(fd, chunk, 0, chunk.length, null)) > 0)
            hash.update(chunk.subarray(0, n));
          if (hash.digest("hex") !== f.sha256)
            fail(409, "Kanıt özeti uyuşmuyor.");
        } finally {
          closeSync(fd);
        }
      } catch {
        fail(
          409,
          "Aktif özel kanıt eksik veya metadata/içerik özeti ile uyuşmuyor; kanıt deposunu kontrol edin.",
        );
      }
    }
  }
}
