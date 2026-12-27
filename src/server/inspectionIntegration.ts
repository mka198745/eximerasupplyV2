/** Phase 10 integration boundary. No remote URLs, no fetch(), no automatic
 * business decisions. Network adapters remain disabled until a real contract
 * and deployment credentials have been verified. Mock receipts are TEST ONLY. */
import { createHash, randomUUID } from "node:crypto";
import {
  store,
  order,
  fail,
  now,
  text,
  instant,
  manager,
  type Session,
} from "./inspectionWorkOrders";
import {
  requestData,
  insertInspectionRequestDraft,
} from "./inspectionRequests";
import { REPORT_FIELDS } from "../shared/inspectionReports";
import {
  INTEGRATION_KINDS,
  INTEGRATION_VERSION,
  type IntegrationEnvelope,
} from "../shared/inspectionIntegration";
import { reportSources } from "./inspectionReportSources";
type Row = Record<string, any>;
export const MAX_EXCHANGE_BYTES = 256 * 1024;
export function canonical(v: any): string {
  if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
  if (v && typeof v === "object")
    return (
      "{" +
      Object.keys(v)
        .sort()
        .map((k) => JSON.stringify(k) + ":" + canonical(v[k]))
        .join(",") +
      "}"
    );
  const encoded = JSON.stringify(v);
  if (encoded === undefined) fail(409, "Kaynak aktarım alanı eksik.");
  return encoded;
}
export const exchangeHash = (v: any) =>
  createHash("sha256").update(canonical(v)).digest("hex");
export function integrationMode() {
  const value = process.env.INSPECTION_INTEGRATION_MODE || "disabled";
  return value === "mock" ? "mock" : "disabled";
}
export function requireMock() {
  if (integrationMode() !== "mock")
    fail(
      503,
      "Entegrasyon kapalı. Doğrulanmış canlı adaptör yok; TEST ONLY mock modu açıkça etkinleştirilmeli.",
    );
}
function tx<T>(fn: () => T): T {
  if (store().db.isTransaction) return fn(); // shared synchronous maintenance transaction
  return store().transaction(fn) as T;
}
const row = (sql: string, ...args: any[]) =>
  store()
    .db.prepare(sql)
    .get(...args) as Row | undefined;
const rows = (sql: string, ...args: any[]) =>
  store()
    .db.prepare(sql)
    .all(...args) as Row[];
const pick = (r: Row, keys: string[]) =>
  Object.fromEntries(keys.map((k) => [k, r[k] ?? null]));
function object(v: any, allowed: string[]) {
  if (
    !v ||
    typeof v !== "object" ||
    Array.isArray(v) ||
    Object.keys(v).some((k) => !allowed.includes(k))
  )
    fail(400, "Sözleşme dışı alan veya geçersiz nesne.");
}
const uuid = (v: any) =>
  typeof v === "string" &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    v,
  );
const required = (v: any, max = 100) => {
  const s = text(v, max);
  if (!s) fail(400, "Zorunlu sözleşme alanı eksik.");
  return s;
};
export const INBOUND_DATA_FIELDS = [
  "request_date",
  "commodity_name",
  "scope_summary",
  "service_keys",
  "location_country",
  "location_city",
  "location_name",
  "planned_date",
  "quote_deadline",
  "report_due_date",
  "priority",
  "request_type",
  "report_language",
  "report_format",
  "sample_required",
  "test_required",
  "photo_required",
  "video_required",
];
export function validateInbound(
  value: any,
  catalog: Set<string>,
): IntegrationEnvelope {
  if (Buffer.byteLength(JSON.stringify(value) || "") > MAX_EXCHANGE_BYTES)
    fail(413, "Entegrasyon zarfı 256 KiB sınırını aşıyor.");
  object(value, [
    "schema_version",
    "event_id",
    "idempotency_key",
    "event_type",
    "aggregate_type",
    "aggregate_id",
    "sequence",
    "occurred_at",
    "correlation_id",
    "test_only",
    "data",
  ]);
  if (
    value.schema_version !== INTEGRATION_VERSION ||
    value.event_type !== "eximera.request.transfer_requested.v1" ||
    value.aggregate_type !== "inspection_request" ||
    value.sequence !== 1
  )
    fail(
      400,
      "Desteklenmeyen sürüm/olay/tür/sıra. v1 yalnız yeni talep aktarımı sequence=1 kabul eder.",
    );
  if (!uuid(value.event_id) || !uuid(value.correlation_id))
    fail(400, "event_id ve correlation_id UUID olmalı.");
  required(value.idempotency_key, 100);
  required(value.aggregate_id, 100);
  instant(value.occurred_at);
  if (typeof value.test_only !== "boolean")
    fail(400, "test_only boolean olmalı.");
  object(value.data, INBOUND_DATA_FIELDS);
  if (
    value.test_only &&
    !String(value.data.commodity_name || "").startsWith("[TEST ONLY / DEMO]")
  )
    fail(400, "Test talepleri TEST ONLY / DEMO etiketi taşımalı.");
  try {
    requestData(value.data, catalog);
  } catch (e) {
    fail(400, e instanceof Error ? e.message : "Geçersiz talep içeriği.");
  }
  return JSON.parse(canonical(value));
}
function journal(
  action: string,
  actor: string,
  note: string,
  ids: { inboxId?: string; outboxId?: string } = {},
) {
  const db = store().db,
    at = now();
  db.prepare(
    "INSERT INTO inspection_integration_history(id,inbox_id,outbox_id,action,actor,note,created_at) VALUES(?,?,?,?,?,?,?)",
  ).run(
    randomUUID(),
    ids.inboxId || null,
    ids.outboxId || null,
    action,
    actor,
    note,
    at,
  );
  db.prepare(
    "INSERT INTO inspection_audit_logs(id,action,actor,payload,created_at) VALUES(?,?,?,?,?)",
  ).run(
    randomUUID(),
    "integration." + action,
    actor,
    JSON.stringify({ ...ids, note }),
    at,
  );
}
export function receiveIntegration(
  value: any,
  source: string,
  catalog: Set<string>,
) {
  requireMock();
  const envelope = validateInbound(value, catalog);
  if (!envelope.test_only)
    fail(409, "Mock kanal gerçek iş verisi kabul etmez.");
  const content = canonical(envelope),
    hash = exchangeHash(envelope);
  return tx(() => {
    const existing = rows(
      "SELECT * FROM inspection_integration_inbox WHERE source=? AND (event_id=? OR idempotency_key=? OR (aggregate_id=? AND sequence=?))",
      source,
      envelope.event_id,
      envelope.idempotency_key,
      envelope.aggregate_id,
      envelope.sequence,
    );
    if (existing.length) {
      if (existing.length !== 1 || existing[0].content_sha256 !== hash)
        fail(
          409,
          "Idempotency/event/aggregate anahtarı farklı içerikle kullanıldı.",
        );
      return {
        id: existing[0].id,
        duplicate: true,
        status: existing[0].status,
      };
    }
    const id = randomUUID();
    store()
      .db.prepare(
        "INSERT INTO inspection_integration_inbox(id,source,event_id,idempotency_key,aggregate_id,sequence,envelope,content_sha256,test_only,received_at) VALUES(?,?,?,?,?,?,?,?,?,?)",
      )
      .run(
        id,
        source,
        envelope.event_id,
        envelope.idempotency_key,
        envelope.aggregate_id,
        1,
        content,
        hash,
        1,
        now(),
      );
    journal(
      "inbox_received",
      source,
      "TEST ONLY sözleşme doğrulandı; iş talebi henüz oluşturulmadı.",
      { inboxId: id },
    );
    return { id, duplicate: false, status: "received" };
  });
}
export function decideInbox(
  id: string,
  b: Row,
  s: Session,
  catalog: Set<string>,
) {
  if (!s.internal) fail(403, "EXIMERA yetkisi gerekli.");
  const note = required(b.reason, 1000);
  if (!["apply", "reject"].includes(b.action))
    fail(400, "apply veya reject gerekli.");
  return tx(() => {
    const r =
      row("SELECT * FROM inspection_integration_inbox WHERE id=?", id) ||
      fail(404, "Gelen olay bulunamadı.");
    if (
      !Number.isSafeInteger(b.edit_version) ||
      b.edit_version !== r.edit_version ||
      r.status !== "received"
    )
      fail(409, "Gelen olay değişti veya zaten karara bağlandı.");
    let requestId: string | null = null;
    if (b.action === "apply") {
      const env = validateInbound(JSON.parse(r.envelope), catalog);
      if (
        row(
          "SELECT id FROM inspection_integration_mappings WHERE source=? AND external_id=?",
          r.source,
          r.aggregate_id,
        )
      )
        fail(409, "Dış talep zaten eşlendi.");
      const draft = insertInspectionRequestDraft(
        requestData(env.data, catalog),
        s.username,
      );
      requestId = draft.id;
      store()
        .db.prepare(
          "INSERT INTO inspection_integration_mappings(id,source,external_id,local_request_id,inbox_id,created_at) VALUES(?,?,?,?,?,?)",
        )
        .run(randomUUID(), r.source, r.aggregate_id, requestId, r.id, now());
    }
    store()
      .db.prepare(
        "UPDATE inspection_integration_inbox SET status=?,request_id=?,edit_version=edit_version+1,decided_at=?,decided_by=? WHERE id=?",
      )
      .run(
        b.action === "apply" ? "applied" : "rejected",
        requestId,
        now(),
        s.username,
        id,
      );
    journal("inbox_" + b.action, s.username, note, { inboxId: id });
    return {
      id,
      request_id: requestId,
      status: b.action === "apply" ? "applied" : "rejected",
    };
  });
}
/** SQL visibility is shared by lists, counters, details and retry actions. */
export function integrationVisibility(
  s: Session,
  alias = "e",
): { where: string; args: any[] } {
  if (s.internal) return { where: "1=1", args: [] };
  const survey = s.role === "insp_surveyor";
  return {
    where: `((${alias}.kind='request' AND EXISTS(SELECT 1 FROM inspection_request_assignments a JOIN inspection_requests r ON r.id=a.request_id WHERE a.request_id=${alias}.request_id AND a.company_id=? AND a.status='sent' AND r.status IN ('sent','cancelled') AND r.deleted_at IS NULL) ${survey ? "AND 0" : ""}) OR (${alias}.kind='quote' AND ${alias}.company_id=? ${survey ? "AND 0" : ""}) OR (${alias}.kind IN ('work_order','operation','report') AND EXISTS(SELECT 1 FROM inspection_work_orders w WHERE w.id=${alias}.work_order_id AND w.company_id=? AND w.deleted_at IS NULL AND w.status<>'draft' ${survey ? "AND EXISTS(SELECT 1 FROM inspection_work_order_personnel p WHERE p.work_order_id=w.id AND p.user_id=? AND p.removed_at IS NULL)" : ""})))`,
    args: [
      s.companyId || "",
      s.companyId || "",
      s.companyId || "",
      ...(survey ? [s.id] : []),
    ],
  };
}
export function integrationEntry(id: string, s: Session) {
  const v = integrationVisibility(s);
  return (
    row(
      `SELECT e.* FROM inspection_integration_outbox e WHERE e.id=? AND ${v.where}`,
      id,
      ...v.args,
    ) || fail(404, "Aktarım bulunamadı.")
  );
}
function parse(s: string, maxRows = 500) {
  if (Buffer.byteLength(s) > MAX_EXCHANGE_BYTES)
    fail(413, "Kaynak aktarım sınırını aşıyor.");
  let value: any;
  try {
    value = JSON.parse(s);
  } catch {
    fail(409, "Kaynak JSON biçimi geçersiz.");
  }
  if (Array.isArray(value) && value.length > maxRows)
    fail(413, "Kaynak satır sınırını aşıyor.");
  return value;
}
function sourceRequest(id: string, s: Session) {
  const r =
    row(
      "SELECT * FROM inspection_requests WHERE id=? AND deleted_at IS NULL",
      id,
    ) || fail(404, "Talep bulunamadı.");
  if (
    !s.internal &&
    !row(
      "SELECT id FROM inspection_request_assignments WHERE request_id=? AND company_id=? AND status='sent'",
      id,
      s.companyId || "",
    )
  )
    fail(404, "Talep bulunamadı.");
  return r;
}
export function integrationSnapshot(kind: string, id: string, s: Session) {
  if (!Object.hasOwn(INTEGRATION_KINDS, kind))
    fail(400, "Geçerli aktarım türü gerekli.");
  let companyId: string | null = null,
    workOrderId: string | null = null,
    requestId: string | null = null,
    data: Row = {},
    testOnly = false;
  if (kind === "request") {
    const r = sourceRequest(id, s);
    requestId = r.id;
    data = {
      ...pick(r, [
        "id",
        "request_no",
        "status",
        ...INBOUND_DATA_FIELDS.filter((k) => k !== "service_keys"),
      ]),
      service_keys: parse(r.service_keys),
    };
    testOnly = String(r.commodity_name).startsWith("[TEST ONLY / DEMO]");
  }
  if (kind === "quote") {
    if (!s.internal && s.role === "insp_surveyor")
      fail(403, "Sörveyör ticari teklif aktaramaz.");
    const q =
      row("SELECT * FROM inspection_quotes WHERE id=?", id) ||
      fail(404, "Teklif bulunamadı.");
    if (!s.internal && q.company_id !== s.companyId)
      fail(404, "Teklif bulunamadı.");
    const v =
      row(
        "SELECT * FROM inspection_quote_versions WHERE quote_id=? ORDER BY revision DESC LIMIT 1",
        id,
      ) ||
      fail(
        409,
        "Özel taslak aktarılamaz; önce firma tarafından sunulmuş sürüm gerekli.",
      );
    const snap = parse(v.snapshot);
    companyId = q.company_id;
    requestId = q.request_id;
    const r = sourceRequest(q.request_id, s);
    testOnly = String(r.commodity_name).startsWith("[TEST ONLY / DEMO]");
    data = {
      ...pick(q, ["id", "quote_no", "request_id", "company_id", "status"]),
      revision: v.revision,
      currency: snap.currency,
      total_fee: snap.total_fee,
      valid_until: snap.valid_until ?? null,
      items: Array.isArray(snap.items)
        ? snap.items.map((i: Row) =>
            pick(i, [
              "fee_type",
              "description",
              "quantity",
              "unit_price",
              "amount",
            ]),
          )
        : [],
    };
    if (
      !["TRY", "USD", "EUR", "GBP"].includes(data.currency) ||
      data.items.length < 1 ||
      data.items.length > 60 ||
      !Number.isSafeInteger(data.total_fee) ||
      data.total_fee < 0 ||
      data.items.some(
        (i: Row) =>
          typeof i.description !== "string" ||
          !i.description.trim() ||
          !Number.isSafeInteger(i.quantity) ||
          i.quantity < 1 ||
          !Number.isSafeInteger(i.unit_price) ||
          i.unit_price < 0 ||
          !Number.isSafeInteger(i.amount) ||
          BigInt(i.quantity) * BigInt(i.unit_price) !== BigInt(i.amount),
      ) ||
      data.items.reduce((sum: bigint, i: Row) => sum + BigInt(i.amount), 0n) !==
        BigInt(data.total_fee)
    )
      fail(409, "Sunulmuş teklif snapshot biçimi/toplamı geçersiz.");
  }
  if (["work_order", "operation", "report"].includes(kind)) {
    let w: Row;
    if (kind === "work_order") w = order(id, s);
    else {
      const parent =
        row(
          kind === "operation"
            ? "SELECT work_order_id FROM inspection_operations WHERE id=?"
            : "SELECT work_order_id FROM inspection_reports WHERE id=? AND deleted_at IS NULL",
          id,
        ) || fail(404, "Kaynak bulunamadı.");
      w = order(parent.work_order_id, s);
    }
    companyId = w.company_id;
    workOrderId = w.id;
    requestId = w.request_id;
    testOnly = String(w.commodity_name).startsWith("[TEST ONLY / DEMO]");
    if (kind === "work_order")
      data = {
        ...pick(w, [
          "id",
          "wo_no",
          "request_id",
          "company_id",
          "status",
          "edit_version",
          "report_due_date",
          "sample_required",
        ]),
        scope: parse(w.scope),
      };
    if (kind === "operation") {
      const op = row("SELECT * FROM inspection_operations WHERE id=?", id)!;
      data = {
        ...pick(op, [
          "id",
          "work_order_id",
          "op_no",
          "status",
          "starts_at",
          "ends_at",
          "actual_started_at",
          "actual_ended_at",
          "location_name",
          "updated_at",
        ]),
        work_order_edit_version: w.edit_version,
      };
    }
    if (kind === "report") {
      const r = row(
        "SELECT * FROM inspection_reports WHERE id=? AND deleted_at IS NULL",
        id,
      )!;
      if (!r.managed_v7) fail(409, "Legacy rapor otomatik aktarılamaz.");
      const v =
        row(
          "SELECT * FROM inspection_report_versions WHERE report_id=? AND managed_v7=1 ORDER BY version DESC LIMIT 1",
          id,
        ) ||
        fail(
          409,
          "Özel rapor taslağı aktarılamaz; değişmez sunum sürümü gerekli.",
        );
      const snapshot = parse(v.snapshot);
      if (
        !snapshot?.content ||
        typeof snapshot.content !== "object" ||
        Array.isArray(snapshot.content)
      )
        fail(409, "Rapor snapshot içeriği geçersiz.");
      if (
        createHash("sha256").update(v.snapshot).digest("hex") !==
        v.content_sha256
      )
        fail(409, "Rapor snapshot bütünlüğü doğrulanamadı.");
      const docs = rows(
        "SELECT id,kind,sha256,file_size,invalidated_at FROM inspection_report_documents WHERE version_id=? ORDER BY kind",
        v.id,
      ).filter((d) => !d.invalidated_at);
      data = {
        ...pick(r, ["id", "report_no", "work_order_id", "company_id"]),
        version: v.version,
        current_status: r.status,
        submitted_content: Object.fromEntries(
          [...Object.keys(REPORT_FIELDS), "result", "report_language"].map(
            (k) => [k, snapshot.content[k] ?? ""],
          ),
        ),
        content_sha256: v.content_sha256,
        source_sha256: v.source_sha256,
        approval_claim:
          r.status === "approved"
            ? "recorded_eximera_decision"
            : "not_approved",
        documents: docs.map((d) => ({
          ...pick(d, ["id", "kind", "sha256", "file_size"]),
          download_path: `/api/inspection/integration/v1/reports/${r.id}/documents/${d.id}`,
        })),
      };
      testOnly = !!r.test_only;
      if (r.status !== "approved")
        data.documents = data.documents.filter(
          (d: Row) => d.kind !== "approved",
        );
    }
  }
  const result = {
    kind,
    entityId: id,
    companyId,
    requestId,
    workOrderId,
    testOnly,
    data,
  };
  if (Buffer.byteLength(canonical(data)) > MAX_EXCHANGE_BYTES - 2048)
    fail(413, "Aktarım içeriği sınırı aşıyor.");
  return result;
}
function assertExport(s: Session, kind: string) {
  if (s.internal) return;
  if (!manager(s)) fail(403, "Firma aktarımı için yönetici yetkisi gerekli.");
  if (!["quote", "report"].includes(kind))
    fail(
      403,
      "Firma yalnız kendi sunulmuş teklif/raporunu aktarım kuyruğuna alabilir.",
    );
}
export function enqueueIntegration(b: Row, s: Session) {
  const kind = required(b.kind, 20),
    entity = required(b.entity_id),
    key = required(b.idempotency_key, 100),
    note = required(b.reason, 1000),
    scenario = text(b.scenario || "success", 30);
  assertExport(s, kind);
  if (!["success", "retry_once", "reject", "ack_lost_once"].includes(scenario))
    fail(400, "Mock senaryosu geçersiz.");
  if (!s.internal && scenario !== "success")
    fail(403, "Hata simülasyonu yalnız EXIMERA içindir.");
  return tx(() => {
    const snap = integrationSnapshot(kind, entity, s),
      hash = exchangeHash(snap.data);
    let sourceId: string | null = null;
    if (b.source_event_id) {
      const source = row(
        "SELECT * FROM inspection_outbox_events WHERE id=?",
        required(b.source_event_id),
      );
      const expected =
        kind === "operation" ? "inspection_work_order" : "inspection_" + kind;
      if (
        !source ||
        source.entity_type !== expected ||
        source.entity_id !== (kind === "operation" ? snap.workOrderId : entity)
      )
        fail(409, "Kaynak outbox olayı bu aktarım kaydına bağlı değil.");
      sourceId = source.id;
    }
    const requestHash = exchangeHash({
      kind,
      entity,
      hash,
      scenario,
      sourceId,
    });
    const claimKey = (outboxId: string) => {
      if (
        Number(
          row(
            "SELECT COUNT(*) n FROM inspection_integration_keys WHERE outbox_id=?",
            outboxId,
          )?.n || 0,
        ) >= 1000
      )
        fail(413, "Aktarım başına 1000 istemci anahtarı sınırı.");
      store()
        .db.prepare(
          "INSERT INTO inspection_integration_keys(idempotency_key,outbox_id,request_sha256,created_at) VALUES(?,?,?,?)",
        )
        .run(key, outboxId, requestHash, now());
    };
    const alias = row(
      "SELECT * FROM inspection_integration_keys WHERE idempotency_key=?",
      key,
    );
    if (alias) {
      integrationEntry(alias.outbox_id, s);
      if (alias.request_sha256 !== requestHash)
        fail(409, "Idempotency anahtarı farklı içerikle kullanıldı.");
      return { id: alias.outbox_id, duplicate: true };
    }
    const existing = row(
      "SELECT * FROM inspection_integration_outbox WHERE idempotency_key=?",
      key,
    );
    if (existing) {
      integrationEntry(existing.id, s);
      if (
        existing.kind !== kind ||
        existing.entity_id !== entity ||
        existing.content_sha256 !== hash ||
        existing.scenario !== scenario ||
        existing.source_event_id !== sourceId
      )
        fail(409, "Idempotency anahtarı farklı içerikle kullanıldı.");
      claimKey(existing.id);
      return { id: existing.id, duplicate: true };
    }
    const same = row(
      "SELECT * FROM inspection_integration_outbox WHERE kind=? AND entity_id=? AND content_sha256=?",
      kind,
      entity,
      hash,
    );
    if (same) {
      integrationEntry(same.id, s);
      claimKey(same.id);
      return { id: same.id, duplicate: true };
    }
    const id = randomUUID(),
      at = now(),
      env: IntegrationEnvelope = {
        schema_version: "1.0",
        event_id: id,
        idempotency_key: key,
        event_type: `inspection.${kind}.snapshot.v1`,
        aggregate_type: kind,
        aggregate_id: entity,
        sequence: 1,
        occurred_at: at,
        correlation_id: randomUUID(),
        test_only: snap.testOnly,
        data: snap.data,
      };
    const previous = row(
      "SELECT COUNT(*) n FROM inspection_integration_outbox WHERE kind=? AND entity_id=?",
      kind,
      entity,
    );
    env.sequence = Number(previous?.n || 0) + 1;
    store()
      .db.prepare(
        "INSERT INTO inspection_integration_outbox(id,kind,entity_id,company_id,request_id,work_order_id,source_event_id,envelope,content_sha256,idempotency_key,next_attempt_at,scenario,test_only,created_by,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
      )
      .run(
        id,
        kind,
        entity,
        snap.companyId,
        snap.requestId,
        snap.workOrderId,
        sourceId,
        canonical(env),
        hash,
        key,
        at,
        scenario,
        snap.testOnly ? 1 : 0,
        s.username,
        at,
        at,
      );
    claimKey(id);
    journal("outbox_queued", s.username, note, { outboxId: id });
    return { id, duplicate: false };
  });
}
/** Recheck latest authority before any retry/delivery. Exporting an old approval
 * after revocation must be blocked even though the queued envelope is immutable. */
export function checkDelivery(e: Row) {
  if (
    e.envelope &&
    exchangeHash(JSON.parse(e.envelope).data) !== e.content_sha256
  )
    fail(409, "envelope_integrity_failed");
  if (!e.test_only) fail(409, "Mock kanal gerçek kayıt teslim etmez.");
  const s: Session = {
    id: "integration-worker",
    username: "integration-worker",
    role: "admin",
    internal: true,
    companyId: null,
  };
  let current;
  try {
    current = integrationSnapshot(e.kind, e.entity_id, s);
  } catch {
    fail(409, "source_unavailable");
  }
  if (exchangeHash(current.data) !== e.content_sha256)
    fail(409, "source_changed_requeue_required");
  if (
    current.companyId &&
    !row(
      "SELECT id FROM inspection_companies WHERE id=? AND active=1 AND status='approved' AND deleted_at IS NULL",
      current.companyId,
    )
  )
    fail(409, "company_not_active");
  if (e.kind === "report") {
    const env = JSON.parse(e.envelope),
      r = row("SELECT * FROM inspection_reports WHERE id=?", e.entity_id)!;
    if (env.data.approval_claim === "recorded_eximera_decision") {
      const v = row(
        "SELECT * FROM inspection_report_versions WHERE report_id=? AND version=?",
        r.id,
        env.data.version,
      );
      const w = order(r.work_order_id, s);
      const d = row(
        "SELECT id FROM inspection_report_documents WHERE report_id=? AND version_id=? AND kind='approved' AND invalidated_at IS NULL",
        r.id,
        v?.id || "",
      );
      if (
        r.status !== "approved" ||
        !d ||
        createHash("sha256")
          .update(JSON.stringify(reportSources(w)))
          .digest("hex") !== v?.source_sha256
      )
        fail(409, "approval_not_current");
    }
  }
}
export function commandIntegration(id: string, b: Row, s: Session) {
  if (!s.internal)
    fail(403, "Yeniden deneme/iptal yalnız EXIMERA yetkisindedir.");
  const note = required(b.reason, 1000);
  if (!["retry", "cancel"].includes(b.action))
    fail(400, "retry/cancel gerekli.");
  return tx(() => {
    const e = integrationEntry(id, s);
    if (
      !Number.isSafeInteger(b.edit_version) ||
      b.edit_version !== e.edit_version
    )
      fail(409, "Aktarım değişti; yenileyin.");
    if (!["queued", "retry", "dead_letter"].includes(e.status))
      fail(409, "Bu aktarımda işlem yapılamaz.");
    if (b.action === "retry" && e.status === "queued")
      fail(409, "Zaten kuyrukta.");
    if (b.action === "retry") checkDelivery(e);
    store()
      .db.prepare(
        "UPDATE inspection_integration_outbox SET status=?,cycle_attempts=0,next_attempt_at=?,last_error=NULL,edit_version=edit_version+1,updated_at=? WHERE id=?",
      )
      .run(b.action === "retry" ? "queued" : "cancelled", now(), now(), id);
    journal("outbox_" + b.action, s.username, note, { outboxId: id });
    return { ok: true };
  });
}
/** One bounded manual batch. Leases survive restart; attempts never get erased.
 * Mock receiver stores event ID/hash before ack to simulate lost ack safely. */
export async function processIntegrationBatch(
  s: Session,
  limit = 10,
  clock = Date.now(),
) {
  if (!s.internal) fail(403, "EXIMERA yetkisi gerekli.");
  requireMock();
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 10)
    fail(400, "Batch 1–10 olmalı.");
  const at = new Date(clock).toISOString(),
    results: Row[] = [];
  for (let i = 0; i < limit; i++) {
    const e = tx<Row | null>(() => {
      const expired = rows(
        "SELECT * FROM inspection_integration_outbox WHERE status='in_flight' AND lease_until<=? ORDER BY lease_until LIMIT 10",
        at,
      );
      for (const old of expired) {
        store()
          .db.prepare(
            "UPDATE inspection_integration_attempts SET finished_at=?,outcome='lease_expired',error_code='lease_expired' WHERE outbox_id=? AND attempt=? AND finished_at IS NULL",
          )
          .run(at, old.id, old.attempts);
        store()
          .db.prepare(
            "UPDATE inspection_integration_outbox SET status=?,lease_token=NULL,lease_until=NULL,next_attempt_at=?,last_error='lease_expired',edit_version=edit_version+1 WHERE id=?",
          )
          .run(old.cycle_attempts >= 5 ? "dead_letter" : "retry", at, old.id);
        journal(
          "lease_recovered",
          s.username,
          "Süresi dolan aktarım kilidi kurtarıldı.",
          { outboxId: old.id },
        );
      }
      const candidate = row(
        "SELECT * FROM inspection_integration_outbox WHERE status IN ('queued','retry') AND next_attempt_at<=? ORDER BY created_at,id LIMIT 1",
        at,
      );
      if (!candidate) return null;
      const token = randomUUID();
      store()
        .db.prepare(
          "UPDATE inspection_integration_outbox SET status='in_flight',attempts=attempts+1,cycle_attempts=cycle_attempts+1,lease_until=?,lease_token=?,edit_version=edit_version+1,updated_at=? WHERE id=?",
        )
        .run(new Date(clock + 60000).toISOString(), token, at, candidate.id);
      store()
        .db.prepare(
          "INSERT INTO inspection_integration_attempts(id,outbox_id,attempt,lease_token,started_at) VALUES(?,?,?,?,?)",
        )
        .run(randomUUID(), candidate.id, candidate.attempts + 1, token, at);
      return {
        ...candidate,
        attempts: candidate.attempts + 1,
        cycle_attempts: candidate.cycle_attempts + 1,
        lease_token: token,
      };
    });
    if (!e) break;
    let outcome = "delivered_mock",
      code: string | null = null,
      receiptId: string | null = null;
    try {
      checkDelivery(e);
      if (e.scenario === "reject") {
        outcome = "dead_letter";
        code = "mock_contract_rejected";
      } else if (e.scenario === "retry_once" && e.attempts === 1) {
        outcome = "retry";
        code = "mock_temporarily_unavailable";
      } else {
        receiptId = tx(() => {
          const old = row(
            "SELECT * FROM inspection_integration_mock_receipts WHERE outbox_id=?",
            e.id,
          );
          if (old) {
            if (old.content_sha256 !== e.content_sha256)
              fail(409, "mock_receipt_conflict");
            return old.id;
          }
          const id = randomUUID();
          store()
            .db.prepare(
              "INSERT INTO inspection_integration_mock_receipts(id,outbox_id,content_sha256,received_at,test_only) VALUES(?,?,?,?,1)",
            )
            .run(id, e.id, e.content_sha256, at);
          return id;
        });
        if (e.scenario === "ack_lost_once" && e.attempts === 1) {
          outcome = "retry";
          code = "mock_ack_lost";
          receiptId = null;
        }
      }
    } catch {
      outcome = "dead_letter";
      code = "source_changed_or_not_exportable";
    }
    await Promise.resolve();
    const result = tx(() => {
      const current = row(
        "SELECT * FROM inspection_integration_outbox WHERE id=?",
        e.id,
      );
      if (
        !current ||
        current.status !== "in_flight" ||
        current.lease_token !== e.lease_token
      )
        return { id: e.id, status: "lease_lost" };
      if (outcome === "delivered_mock") {
        try {
          checkDelivery(e);
        } catch {
          outcome = "dead_letter";
          code = "source_changed_during_delivery";
          receiptId = null;
        }
      }
      if (outcome === "retry" && e.cycle_attempts >= 5) outcome = "dead_letter";
      const next = new Date(
        clock +
          Math.min(3600000, 30000 * 2 ** Math.min(e.cycle_attempts - 1, 7)),
      ).toISOString();
      store()
        .db.prepare(
          "UPDATE inspection_integration_outbox SET status=?,next_attempt_at=?,lease_until=NULL,lease_token=NULL,last_error=?,receipt_id=?,edit_version=edit_version+1,updated_at=? WHERE id=?",
        )
        .run(outcome, next, code, receiptId, at, e.id);
      store()
        .db.prepare(
          "UPDATE inspection_integration_attempts SET finished_at=?,outcome=?,error_code=? WHERE outbox_id=? AND attempt=? AND lease_token=?",
        )
        .run(at, outcome, code, e.id, e.attempts, e.lease_token);
      journal(
        outcome,
        s.username,
        code ||
          "TEST ONLY mock alındısı; gerçek EXIMERA teslimi/onayı değildir.",
        { outboxId: e.id },
      );
      return { id: e.id, status: outcome, error: code };
    });
    results.push(result);
  }
  return { results, mode: "mock", liveConnected: false };
}
export function integrationDocument(reportId: string, documentId: string) {
  const r =
    row(
      "SELECT * FROM inspection_reports WHERE id=? AND deleted_at IS NULL",
      reportId,
    ) || fail(404, "Belge bulunamadı.");
  const d = row(
    "SELECT d.*,v.version FROM inspection_report_documents d JOIN inspection_report_versions v ON v.id=d.version_id WHERE d.report_id=? AND d.id=? AND d.invalidated_at IS NULL",
    reportId,
    documentId,
  );
  if (!d || !r.test_only || d.version !== r.version)
    fail(404, "Güncel test belgesi bulunamadı.");
  if (d.kind === "approved" && r.status !== "approved")
    fail(409, "Onay artık güncel değil.");
  const s: Session = {
    id: "integration-document",
    username: "integration-document",
    role: "admin",
    companyId: null,
    internal: true,
  };
  const snap = integrationSnapshot("report", r.id, s);
  checkDelivery({
    kind: "report",
    entity_id: r.id,
    test_only: 1,
    envelope: JSON.stringify({ data: snap.data }),
    content_sha256: exchangeHash(snap.data),
  });
  const buf = Buffer.from(d.content);
  if (
    buf.length !== d.file_size ||
    createHash("sha256").update(buf).digest("hex") !== d.sha256
  )
    fail(409, "Belge bütünlüğü doğrulanamadı.");
  return { content: buf, sha256: d.sha256 };
}
