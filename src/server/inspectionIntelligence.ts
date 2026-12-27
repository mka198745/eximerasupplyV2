/** FAZ11: read-only SQL-scoped intelligence. No AI network calls, mutable score,
 * cross-portal data, lifecycle decisions or silent sample truncation. */
import express, {
  type RequestHandler,
  type Request,
  type Response,
  type NextFunction,
} from "express";
import { trackingScope, alertSql } from "./inspectionTracking";
import {
  store,
  session,
  order,
  now,
  fail,
  WorkOrderError,
  type Session,
} from "./inspectionWorkOrders";
import {
  reportProblems,
  reportSources,
  digest,
} from "./inspectionReportSources";
import { REPORT_FIELDS, REPORT_RESULTS } from "../shared/inspectionReports";
import {
  INTELLIGENCE_RULE_VERSION,
  type IntelligenceFilters,
  type AssistantCheck,
  type Metric,
} from "../shared/inspectionIntelligence";
type Row = Record<string, any>;
const wrap =
  (fn: (req: Request, res: Response) => unknown): RequestHandler =>
  (req, res, next) => {
    try {
      fn(req, res);
    } catch (e) {
      next(e);
    }
  };
function day(v: unknown, fallback: string) {
  if (v === undefined) return fallback;
  if (
    typeof v !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(v) ||
    !Number.isFinite(Date.parse(v)) ||
    new Date(v).toISOString().slice(0, 10) !== v
  )
    fail(400, "Geçerli UTC YYYY-MM-DD tarihi gerekli.");
  return v;
}
function scalar(v: unknown, max = 100) {
  if (v === undefined) return "";
  if (typeof v !== "string" || v.length > max) fail(400, "Geçersiz filtre.");
  return v;
}
export function intelligenceFilters(
  q: Row,
  s: Session,
  at = now(),
): IntelligenceFilters {
  for (const k of Object.keys(q))
    if (!["from", "to", "data_mode", "company_id", "page", "kind"].includes(k))
      fail(400, "Bilinmeyen analiz filtresi.");
  const from = day(
      q.from,
      new Date(Date.parse(at) - 89 * 86400000).toISOString().slice(0, 10),
    ),
    to = day(q.to, at.slice(0, 10)),
    mode = q.data_mode === undefined ? "real" : q.data_mode,
    company = scalar(q.company_id);
  if (
    !["real", "test"].includes(mode) ||
    from > to ||
    Date.parse(to) - Date.parse(from) > 365 * 86400000
  )
    fail(400, "Dönem en çok 366 UTC günü; veri türü real veya test olmalı.");
  if (!s.internal && company && company !== s.companyId)
    fail(403, "Başka firma filtresi kullanılamaz.");
  return { from, to, data_mode: mode, company_id: company };
}
export function intelligenceScope(s: Session, f: IntelligenceFilters) {
  const scoped = trackingScope(s),
    sql = scoped.sql.replace("WITH visible AS", "WITH authorized AS");
  // Fail-safe separation: any explicit domain demo marker excludes a WO from real KPIs.
  const isTest = `(a.test_only=1 OR COALESCE(a.wo_no,'') LIKE 'DEMO-%' OR EXISTS(SELECT 1 FROM inspection_reports rt WHERE rt.work_order_id=a.id AND rt.test_only=1) OR EXISTS(SELECT 1 FROM inspection_tracking_tasks tt WHERE tt.work_order_id=a.id AND tt.test_only=1))`;
  return {
    sql:
      sql +
      `,visible AS (SELECT a.* FROM authorized a JOIN inspection_requests rr ON rr.id=a.request_id JOIN inspection_companies cc ON cc.id=a.company_id WHERE rr.deleted_at IS NULL AND cc.deleted_at IS NULL AND a.status<>'draft' AND julianday(a.created_at)>=julianday(?) AND julianday(a.created_at)<julianday(?) AND ${isTest}=${f.data_mode === "test" ? 1 : 0}${f.company_id ? " AND a.company_id=?" : ""})`,
    args: [
      ...scoped.args,
      f.from + "T00:00:00.000Z",
      new Date(Date.parse(f.to) + 86400000).toISOString(),
      ...(f.company_id ? [f.company_id] : []),
    ],
  };
}
const metric = (n: number, d: number): Metric => ({
  numerator: n,
  denominator: d,
  percent: d ? Math.round((n / d) * 1000) / 10 : null,
});
const active = `status NOT IN ('draft','cancelled','declined','field_completed')`;
// Only ISO UTC, nonfuture and chronologically valid source timestamps are samples.
const validTime = (col: string, past = true) =>
  `(${col} IS NOT NULL AND strftime('%Y-%m-%dT%H:%M:%fZ',${col})=${col}${past ? " AND " + col + "<=?" : ""})`;
function operationalCte() {
  return `,op_data AS(SELECT o.*,w.company_id,CASE WHEN o.status='completed' AND ${validTime("o.actual_ended_at")} AND ${validTime("o.ends_at", false)} THEN 1 ELSE 0 END timed,CASE WHEN o.status='completed' AND ${validTime("o.actual_ended_at")} AND ${validTime("o.actual_started_at")} AND o.actual_ended_at>=o.actual_started_at THEN (julianday(o.actual_ended_at)-julianday(o.actual_started_at))*24 ELSE NULL END hours FROM inspection_operations o JOIN visible w ON w.id=o.work_order_id)`;
}
function queryContext(s: Session, f: IntelligenceFilters, at: string) {
  const scope = intelligenceScope(s, f);
  return {
    scope,
    ops: scope.sql + operationalCte(),
    args: [...scope.args, at, at, at],
  };
}
function alertQuery(s: Session) {
  return (
    alertSql(s).replace(
      "d.report_id=r.id AND d.kind='approved' AND d.invalidated_at IS NULL",
      "d.report_id=r.id AND d.kind='approved' AND d.invalidated_at IS NULL AND EXISTS(SELECT 1 FROM inspection_report_versions v WHERE v.id=d.version_id AND v.report_id=r.id AND v.version=r.version AND v.managed_v7=1)",
    ) +
    `
 UNION ALL SELECT 'op-photo:'||o.id,w.id,w.wo_no,w.company_name,'document','high','Operasyona bağlı zorunlu fotoğraf eksik',NULL,w.test_only,'saha' FROM visible w JOIN inspection_operations o ON o.work_order_id=w.id WHERE w.status IN ('in_progress','field_completed') AND o.status<>'cancelled' AND json_extract(CASE WHEN json_valid(w.request_snapshot) THEN w.request_snapshot ELSE '{}' END,'$.request.photo_required')=1 AND NOT EXISTS(SELECT 1 FROM inspection_media m WHERE m.operation_id=o.id AND m.kind='photo' AND m.voided_at IS NULL) AND EXISTS(SELECT 1 FROM inspection_media m WHERE m.work_order_id=w.id AND m.kind='photo' AND m.voided_at IS NULL)
 UNION ALL SELECT 'op-video:'||o.id,w.id,w.wo_no,w.company_name,'document','high','Operasyona bağlı zorunlu video eksik',NULL,w.test_only,'saha' FROM visible w JOIN inspection_operations o ON o.work_order_id=w.id WHERE w.status IN ('in_progress','field_completed') AND o.status<>'cancelled' AND json_extract(CASE WHEN json_valid(w.request_snapshot) THEN w.request_snapshot ELSE '{}' END,'$.request.video_required')=1 AND NOT EXISTS(SELECT 1 FROM inspection_media m WHERE m.operation_id=o.id AND m.kind='video' AND m.voided_at IS NULL) AND EXISTS(SELECT 1 FROM inspection_media m WHERE m.work_order_id=w.id AND m.kind='video' AND m.voided_at IS NULL)
 UNION ALL SELECT 'missing-submitted-pdf:'||r.id,w.id,w.wo_no,w.company_name,'document','high','Sunulmuş raporun geçerli PDF kaydı eksik',NULL,w.test_only,'raporlar' FROM visible w JOIN inspection_reports r ON r.work_order_id=w.id WHERE r.deleted_at IS NULL AND r.managed_v7=1 AND r.status IN ('submitted','under_review','revision_requested','revising','approved') AND NOT EXISTS(SELECT 1 FROM inspection_report_documents d JOIN inspection_report_versions v ON v.id=d.version_id WHERE d.report_id=r.id AND v.version=r.version AND d.kind='submitted' AND d.invalidated_at IS NULL)
 UNION ALL SELECT 'missing-approval-pdf:'||r.id,w.id,w.wo_no,w.company_name,'document','high','Onay durumu kayıtlı; geçerli onay PDF kaydı eksik',NULL,w.test_only,'raporlar' FROM visible w JOIN inspection_reports r ON r.work_order_id=w.id WHERE r.deleted_at IS NULL AND r.managed_v7=1 AND r.status='approved' AND NOT EXISTS(SELECT 1 FROM inspection_report_documents d JOIN inspection_report_versions v ON v.id=d.version_id WHERE d.report_id=r.id AND v.version=r.version AND d.kind='approved' AND d.invalidated_at IS NULL)
 UNION ALL SELECT 'missing-sample:'||w.id,w.id,w.wo_no,w.company_name,'document','high','Zorunlu izlenebilir numune / CoC kaydı eksik',NULL,w.test_only,'kalite' FROM visible w WHERE w.sample_required=1 AND w.status IN ('in_progress','field_completed') AND NOT EXISTS(SELECT 1 FROM inspection_samples s WHERE s.work_order_id=w.id AND s.managed_v6=1 AND s.integrity_hold=0 AND s.status NOT IN ('void','lost','disposed'))
 UNION ALL SELECT 'invalid-snapshot:'||w.id,w.id,w.wo_no,w.company_name,'document','high','İş emri zorunluluk snapshot kaydı okunamıyor; manuel kontrol gerekli',NULL,w.test_only,'isemirleri' FROM visible w WHERE NOT json_valid(w.request_snapshot) OR json_type(CASE WHEN json_valid(w.request_snapshot) THEN w.request_snapshot ELSE '{}' END,'$.request') IS NOT 'object'
 `
  );
}
function alertsCte(s: Session, f: IntelligenceFilters, at: string) {
  const scope = intelligenceScope(s, f); // SQLite disallows mixing named/positional spread; use positional for captured asOf.
  return {
    sql:
      scope.sql + ",alerts AS(" + alertQuery(s).replaceAll(":asOf", "?") + ")",
    args: [
      ...scope.args,
      ...Array.from(
        { length: alertQuery(s).split(":asOf").length - 1 },
        () => at,
      ),
    ],
  };
}
export function intelligenceOverview(
  s: Session,
  f: IntelligenceFilters,
  at = now(),
) {
  const db = store().db,
    { scope, ops, args } = queryContext(s, f, at),
    a = alertsCte(s, f, at);
  const w = db
    .prepare(
      scope.sql +
        ` SELECT COUNT(*) workOrders,COALESCE(SUM(${active}),0) active FROM visible`,
    )
    .get(...scope.args) as Row;
  const o = db
    .prepare(
      ops +
        ` SELECT COUNT(*) operations,COALESCE(SUM(status='completed'),0) completed,COALESCE(SUM(status='cancelled'),0) cancelled,COALESCE(SUM(timed),0) timedCompleted,COALESCE(SUM(timed=1 AND actual_ended_at<=ends_at),0) onTime,COALESCE(SUM(status='completed' AND timed=0),0) unknownCompleted FROM op_data`,
    )
    .get(...args) as Row;
  const ac = db
    .prepare(
      a.sql +
        ` SELECT COALESCE(SUM(kind='delay'),0) delays,COALESCE(SUM(kind='document'),0) documents FROM alerts`,
    )
    .get(...a.args) as Row;
  return {
    asOf: at,
    ruleVersion: INTELLIGENCE_RULE_VERSION,
    filters: f,
    scope: s.internal
      ? "Yetkili firmalar"
      : s.role === "insp_surveyor"
        ? "Yalnız güncel atandığınız iş emirleri"
        : "Yalnız kendi firmanız",
    counts: { ...w, ...o, ...ac },
    onTime: metric(o.onTime, o.timedCompleted),
    byStatus: db
      .prepare(
        scope.sql +
          " SELECT status,COUNT(*) total FROM visible GROUP BY status ORDER BY status",
      )
      .all(...scope.args),
    months: db
      .prepare(
        scope.sql +
          " SELECT substr(created_at,1,7) month,COUNT(*) workOrders FROM visible GROUP BY month ORDER BY month",
      )
      .all(...scope.args),
  };
}
function pageNumber(q: Row) {
  const v = q.page ?? "1";
  if (typeof v !== "string" || !/^\d{1,6}$/.test(v) || Number(v) < 1)
    fail(400, "Geçersiz sayfa.");
  return Number(v);
}
export function intelligencePerformance(
  s: Session,
  f: IntelligenceFilters,
  page = 1,
  at = now(),
) {
  const db = store().db,
    { scope, ops, args } = queryContext(s, f, at);
  const sql =
    ops +
    `,companies AS(SELECT company_id,company_name,COUNT(*) work_orders,SUM(${active}) active FROM visible GROUP BY company_id,company_name),os AS(SELECT company_id,COUNT(*) operations,SUM(status='completed') completed,SUM(status='cancelled') cancelled,SUM(timed) timed_completed,SUM(timed=1 AND actual_ended_at<=ends_at) on_time,SUM(status='completed' AND timed=0) unknown_completed,ROUND(AVG(hours),2) average_hours,COUNT(hours) duration_count FROM op_data GROUP BY company_id),rs AS(SELECT w.company_id,COUNT(*) submitted_reports,SUM(EXISTS(SELECT 1 FROM inspection_report_approvals a WHERE a.report_id=r.id AND a.action='report.revision_requested')) revised_reports,SUM(r.status='approved' AND EXISTS(SELECT 1 FROM inspection_report_approvals ap WHERE ap.report_id=r.id AND ap.action='report.approved' AND ap.report_version=r.version)) recorded_approvals FROM inspection_reports r JOIN visible w ON w.id=r.work_order_id WHERE r.deleted_at IS NULL AND r.company_id=w.company_id AND r.managed_v7=1 AND EXISTS(SELECT 1 FROM inspection_report_versions v WHERE v.report_id=r.id AND v.managed_v7=1) GROUP BY w.company_id) SELECT c.*,COALESCE(o.operations,0) operations,COALESCE(o.completed,0) completed,COALESCE(o.cancelled,0) cancelled,COALESCE(o.timed_completed,0) timed_completed,COALESCE(o.on_time,0) on_time,COALESCE(o.unknown_completed,0) unknown_completed,o.average_hours,COALESCE(o.duration_count,0) duration_count,COALESCE(r.submitted_reports,0) submitted_reports,COALESCE(r.revised_reports,0) revised_reports,COALESCE(r.recorded_approvals,0) recorded_approvals FROM companies c LEFT JOIN os o ON o.company_id=c.company_id LEFT JOIN rs r ON r.company_id=c.company_id ORDER BY c.company_name,c.company_id LIMIT 20 OFFSET ?`;
  const entries = (db.prepare(sql).all(...args, (page - 1) * 20) as Row[]).map(
    (r) => ({
      ...r,
      onTime: metric(r.on_time, r.timed_completed),
      revision: metric(r.revised_reports, r.submitted_reports),
    }),
  );
  const total = (
    db
      .prepare(scope.sql + " SELECT COUNT(DISTINCT company_id) n FROM visible")
      .get(...scope.args) as Row
  ).n;
  return { entries, total, page, pageSize: 20 };
}
export function intelligenceAlerts(
  s: Session,
  f: IntelligenceFilters,
  kind: string,
  page = 1,
  at = now(),
  wid = "",
) {
  if (!["delay", "document"].includes(kind))
    fail(400, "Uyarı türü delay/document olmalı.");
  const db = store().db,
    a = alertsCte(s, f, at),
    where = " WHERE kind=?" + (wid ? " AND work_order_id=?" : ""),
    args = [...a.args, kind, ...(wid ? [wid] : [])];
  return {
    entries: (
      db
        .prepare(
          a.sql +
            " SELECT * FROM alerts" +
            where +
            " ORDER BY CASE severity WHEN 'critical' THEN 0 WHEN 'high' THEN 1 ELSE 2 END,COALESCE(due_at,''),id LIMIT 20 OFFSET ?",
        )
        .all(...args, (page - 1) * 20) as Row[]
    ).map((r): Row => ({ ...r, test_only: f.data_mode === "test" ? 1 : 0 })),
    total: (
      db
        .prepare(a.sql + " SELECT COUNT(*) n FROM alerts" + where)
        .get(...args) as Row
    ).n,
    page,
    pageSize: 20,
  };
}
export function intelligenceOrders(
  s: Session,
  f: IntelligenceFilters,
  page = 1,
) {
  const a = intelligenceScope(s, f),
    db = store().db;
  return {
    entries: (
      db
        .prepare(
          a.sql +
            " SELECT id,wo_no,company_name,status FROM visible ORDER BY created_at DESC,id LIMIT 20 OFFSET ?",
        )
        .all(...a.args, (page - 1) * 20) as Row[]
    ).map((r): Row => ({ ...r, test_only: f.data_mode === "test" ? 1 : 0 })),
    total: (
      db
        .prepare(a.sql + " SELECT COUNT(*) n FROM visible")
        .get(...a.args) as Row
    ).n,
    page,
    pageSize: 20,
  };
}
export function intelligenceAssistant(
  id: string,
  s: Session,
  f: IntelligenceFilters,
  at = now(),
) {
  const db = store().db,
    scope = intelligenceScope(s, f);
  if (
    !db
      .prepare(scope.sql + " SELECT id FROM visible WHERE id=?")
      .get(...scope.args, id)
  )
    fail(404, "İş emri bu analiz kapsamında bulunamadı.");
  const w = order(id, s),
    checks: AssistantCheck[] = [],
    add = (
      code: string,
      level: AssistantCheck["level"],
      message: string,
      target = "raporlar",
    ) => checks.push({ code, level, message, target });
  // Validate container shape before delegating to the existing workflow rules.
  let readable = true;
  try {
    const snap = JSON.parse(w.request_snapshot);
    if (
      !snap ||
      typeof snap !== "object" ||
      Array.isArray(snap) ||
      !snap.request ||
      typeof snap.request !== "object" ||
      Array.isArray(snap.request) ||
      !Array.isArray(JSON.parse(w.scope))
    )
      readable = false;
  } catch {
    readable = false;
  }
  if (!readable)
    add(
      "source-unreadable",
      "block",
      "Kaynak zorunluluk/scope kaydı okunamıyor; kontrol tamamlanamadı.",
    );
  // Existing business validators are reused, not a new permissive approval path.
  try {
    if (readable) {
      for (const [i, p] of reportProblems(w).entries())
        add("workflow-" + i, "block", p);
    }
  } catch (e) {
    if (!(e instanceof SyntaxError) && !(e instanceof WorkOrderError)) throw e;
    add(
      "source-unreadable",
      "block",
      "Kaynak kuralları değerlendirilemedi; kayıt yapısını kontrol edin.",
    );
  }
  const r = db
    .prepare(
      "SELECT * FROM inspection_reports WHERE work_order_id=? AND company_id=? AND deleted_at IS NULL ORDER BY managed_v7 DESC,created_at DESC,id LIMIT 1",
    )
    .get(id, w.company_id) as Row | undefined;
  let report = null,
    sourceMatches: boolean | null = null;
  if (!r)
    add(
      "no-report",
      "block",
      "Rapor kaydı yok. Gerçek gözlem ve insan değerlendirmesiyle rapor hazırlayın.",
    );
  else if (!r.managed_v7) {
    report = {
      id: r.id,
      report_no: r.report_no,
      status: r.status,
      version: r.version,
      basis: "legacy",
    };
    add(
      "legacy",
      "review",
      "Legacy rapor otomatik doğrulanmaz; kontrollü insan incelemesi gerekli.",
    );
  } else {
    let content: Row | null = null,
      basis = "firma taslağı";
    if (!s.internal && ["draft", "revising"].includes(r.status)) content = r;
    else if (r.version > 0) {
      basis = "son sunulmuş değişmez sürüm";
      const v = db
        .prepare(
          "SELECT * FROM inspection_report_versions WHERE report_id=? AND version=? AND managed_v7=1",
        )
        .get(r.id, r.version) as Row | undefined;
      if (!v || digest(v.snapshot) !== v.content_sha256)
        add(
          "snapshot-integrity",
          "block",
          "Sunulmuş sürüm yok veya içerik bütünlüğü doğrulanamıyor.",
        );
      else
        try {
          const snap = JSON.parse(v.snapshot);
          if (
            !snap ||
            !snap.content ||
            typeof snap.content !== "object" ||
            Array.isArray(snap.content)
          )
            throw new SyntaxError();
          content = snap.content;
          sourceMatches = readable
            ? digest(JSON.stringify(reportSources(w))) === v.source_sha256
            : null;
          if (sourceMatches === false)
            add(
              "source-drift",
              "block",
              "Sunumdan sonra kaynak kayıtları değişmiş; güncel kaynak ve sürüm insan tarafından incelenmeli.",
            );
        } catch (e) {
          if (!(e instanceof SyntaxError) && !(e instanceof WorkOrderError))
            throw e;
          add(
            "snapshot-unreadable",
            "block",
            "Rapor sürümü/kaynakları okunamadı; kontrol tamamlanamadı.",
          );
        }
    } else {
      basis = "firma taslağı analiz edilmedi";
      add(
        "private-draft",
        "info",
        "Henüz sunulmuş sürüm yok; firma taslak alanları admin analizine dahil edilmedi.",
      );
    }
    report = {
      id: r.id,
      report_no: r.report_no,
      status: r.status,
      version: r.version,
      basis,
    };
    if (content) {
      for (const [key, label] of Object.entries(REPORT_FIELDS))
        if (typeof content[key] !== "string" || !content[key].trim())
          add("field-" + key, "block", label + " alanı eksik.");
      if (
        !Object.hasOwn(REPORT_RESULTS, content.result) ||
        content.result === "pending"
      )
        add(
          "human-result",
          "block",
          "Açık insan sonuç değerlendirmesi gerekli; asistan sonuç belirlemez.",
        );
      const d = content.inspection_date;
      if (
        typeof d !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(d) ||
        !Number.isFinite(Date.parse(d)) ||
        new Date(d).toISOString().slice(0, 10) !== d ||
        d > at.slice(0, 10)
      )
        add(
          "inspection-date",
          "block",
          "Gerçek gözetim tarihi geçersiz/gelecekte.",
        );
      if (!["tr", "en"].includes(content.report_language))
        add("language", "block", "Rapor dili tr/en olmalı.");
    }
    if (["revision_requested", "revising"].includes(r.status))
      add(
        "revision",
        "review",
        "Açık revizyon süreci var; önceki sürüm veya taslak nihai onay değildir.",
      );
    if (r.status === "approved")
      add(
        "recorded-approval",
        "review",
        "Kayıtlı EXIMERA kararı var; bu analiz onayı yenilemez veya geçerli olarak tasdik etmez.",
      );
  }
  for (const kind of ["delay", "document"]) {
    const alerts = intelligenceAlerts(s, f, kind, 1, at, id);
    for (const a of alerts.entries)
      add(a.id, kind === "delay" ? "review" : "block", a.title, a.target);
    if (alerts.total > alerts.entries.length)
      add(
        kind + "-more",
        "review",
        `${alerts.total} uyarı var; tamamını ilgili uyarı sekmesinden inceleyin.`,
      );
  }
  const pending = db
    .prepare(
      "SELECT COUNT(*) n FROM inspection_operation_checklists c JOIN inspection_operations o ON o.id=c.operation_id WHERE o.work_order_id=? AND o.status<>'cancelled' AND c.result='pending'",
    )
    .get(id) as Row;
  if (pending.n)
    add(
      "pending-checklists",
      "block",
      `${pending.n} checklist maddesi henüz değerlendirilmedi.`,
      "saha",
    );
  add(
    "evidence-scope",
    "info",
    "Belge kontrolleri kayıt metadata varlığını inceler. Fiziksel dosya erişimi, hash/içerik, imza, akreditasyon ve teknik doğruluk burada doğrulanmaz.",
  );
  add(
    "human-review",
    "review",
    "Kontrol listesi tamlık veya uygunluk garantisi değildir. Nihai değerlendirme ve onay yalnız yetkili EXIMERA insan sürecindedir.",
  );
  return {
    asOf: at,
    ruleVersion: INTELLIGENCE_RULE_VERSION,
    workOrder: {
      id: w.id,
      wo_no: w.wo_no,
      company_name: w.company_name,
      status: w.status,
      test_only: f.data_mode === "test" ? 1 : 0,
    },
    report,
    checks,
    sourceMatches,
    evidenceCheck: "not_verified",
    humanDecisionRequired: true,
  };
}
function readSnapshot<T>(fn: () => T): T {
  const db = store().db;
  if (db.isTransaction) return fn();
  db.exec("BEGIN");
  try {
    const result = fn();
    db.exec("COMMIT");
    return result;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
}
export function createInspectionIntelligenceRouter(
  auth: RequestHandler,
  admin: RequestHandler,
) {
  const router = express.Router();
  for (const side of ["admin", "company"]) {
    const prefix = "/" + side + "/intelligence";
    router.use(
      prefix,
      auth,
      side === "admin"
        ? admin
        : (_req, res, next) => {
            if (session(res).internal || !session(res).companyId)
              return res.status(403).json({ error: "Firma oturumu gerekli." });
            next();
          },
    );
    router.use(prefix, (_req, res, next) => {
      res.setHeader("Cache-Control", "private, no-store");
      res.setHeader("X-Content-Type-Options", "nosniff");
      next();
    });
    for (const path of [
      "overview",
      "performance",
      "orders",
      "alerts",
      "assistant/:id",
    ])
      router.get(
        prefix + "/" + path,
        wrap((req, res) => {
          const at = now(),
            s = session(res),
            f = intelligenceFilters(req.query, s, at),
            page = pageNumber(req.query);
          const result = readSnapshot(() =>
            path === "overview"
              ? intelligenceOverview(s, f, at)
              : path === "performance"
                ? intelligencePerformance(s, f, page, at)
                : path === "orders"
                  ? intelligenceOrders(s, f, page)
                  : path === "alerts"
                    ? intelligenceAlerts(
                        s,
                        f,
                        scalar(req.query.kind) || "delay",
                        page,
                        at,
                      )
                    : intelligenceAssistant(String(req.params.id), s, f, at),
          );
          res.json(result);
        }),
      );
    router.all([prefix, prefix + "/{*rest}"], (_req, res) =>
      res.status(405).json({ error: "Karar desteği salt okunurdur." }),
    );
  }
  router.use((e: Error, _req: Request, res: Response, next: NextFunction) => {
    if (e instanceof WorkOrderError)
      return res.status(e.status).json({ error: e.message });
    next(e);
  });
  return router;
}
