import { ApiError } from "./inspectionRequests";
import express, {
  type Request,
  type Response,
  type NextFunction,
  type RequestHandler,
} from "express";
import { timingSafeEqual } from "node:crypto";
import {
  store,
  session,
  fail,
  text,
  reason,
  WorkOrderError,
  type Session,
} from "./inspectionWorkOrders";
import {
  INTEGRATION_KINDS,
  INTEGRATION_STATUSES,
} from "../shared/inspectionIntegration";
import {
  integrationMode,
  requireMock,
  receiveIntegration,
  decideInbox,
  integrationVisibility,
  integrationEntry,
  integrationSnapshot,
  enqueueIntegration,
  commandIntegration,
  processIntegrationBatch,
  integrationDocument,
  MAX_EXCHANGE_BYTES,
} from "./inspectionIntegration";
import { inspectionIntegrationContract } from "./inspectionIntegrationContract";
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
const publicColumns =
  "e.id,e.kind,e.entity_id,e.status,e.test_only,e.edit_version,e.attempts,e.cycle_attempts,e.next_attempt_at,e.last_error,e.receipt_id,e.content_sha256,e.created_at,e.request_id,e.work_order_id";
function pagination(req: Request) {
  const page = Number(req.query.page || 1),
    size = Number(req.query.pageSize || 20);
  if (
    !Number.isSafeInteger(page) ||
    page < 1 ||
    page > 100000 ||
    !Number.isSafeInteger(size) ||
    size < 1 ||
    size > 50
  )
    fail(400, "Sayfa/sayfa boyutu geçersiz (1–50).");
  return { page, size, offset: (page - 1) * size };
}
function list(
  req: Request,
  select: string,
  from: string,
  where: string,
  args: any[] = [],
) {
  const p = pagination(req),
    db = store().db;
  return {
    entries: db
      .prepare(
        `SELECT * FROM (SELECT ${select} ${from} WHERE ${where}) items ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?`,
      )
      .all(...args, p.size, p.offset),
    total: Number(
      (
        db
          .prepare(`SELECT COUNT(*) n ${from} WHERE ${where}`)
          .get(...args) as Row
      ).n,
    ),
    page: p.page,
    pageSize: p.size,
  };
}
/** Machine auth accepts neither portal cookies nor portal admin tokens. Secret
 * is supplied only through environment, never returned by configuration APIs. */
export function integrationMachineAuth(): RequestHandler {
  const buckets = new Map<string, { at: number; n: number }>();
  return (req, _res, next) => {
    try {
      const at = Date.now(),
        ip = req.ip || "unknown";
      if (buckets.size > 1000)
        for (const [key, b] of buckets)
          if (at - b.at > 60000) buckets.delete(key);
      if (buckets.size > 1000) fail(429, "İstek sınırı.");
      const b = buckets.get(ip);
      if (!b || at - b.at > 60000) buckets.set(ip, { at, n: 1 });
      else if (++b.n > 120) fail(429, "İstek sınırı.");
      const secret = process.env.INSPECTION_INTEGRATION_TOKEN || "";
      if (Buffer.byteLength(secret) < 32 || Buffer.byteLength(secret) > 512)
        fail(503, "Servis kimlik doğrulaması yapılandırılmadı.");
      const auth = req.headers.authorization,
        provided =
          typeof auth === "string" && auth.startsWith("Bearer ")
            ? auth.slice(7)
            : "";
      const left = Buffer.from(secret),
        right = Buffer.from(provided);
      if (left.length !== right.length || !timingSafeEqual(left, right))
        fail(401, "Geçerli entegrasyon servis anahtarı gerekli.");
      requireMock();
      next();
    } catch (e) {
      next(e);
    }
  };
}
export function createInspectionIntegrationRouter(
  auth: RequestHandler,
  admin: RequestHandler,
  services: [string, string][],
) {
  const router = express.Router(),
    catalog = new Set(services.map(([k]) => k)),
    paths = ["/admin/integration", "/company/integration", "/integration/v1"];
  router.use(paths, (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
    next();
  });
  router.use("/integration/v1", integrationMachineAuth());
  router.post(
    "/integration/v1/events",
    wrap((req, res) => {
      if (!req.is("application/json")) fail(415, "JSON gerekli.");
      const key = req.headers["idempotency-key"];
      if (typeof key !== "string" || key !== req.body?.idempotency_key)
        fail(400, "Idempotency-Key başlığı zarfla eşleşmeli.");
      const result = receiveIntegration(req.body, "eximera-admin", catalog);
      res.status(result.duplicate ? 200 : 202).json({
        ...result,
        business_applied: result.status === "applied",
        test_only: true,
      });
    }),
  );
  router.get(
    "/integration/v1/events/:id",
    wrap((req, res) => {
      const e = store()
        .db.prepare(
          "SELECT id,status,test_only,received_at,decided_at FROM inspection_integration_inbox WHERE id=? AND source='eximera-admin'",
        )
        .get(String(req.params.id)) as Row | undefined;
      if (!e) fail(404, "Olay bulunamadı.");
      res.json(e);
    }),
  );
  router.get(
    "/integration/v1/reports/:reportId/documents/:documentId",
    wrap((req, res) => {
      const d = integrationDocument(
        String(req.params.reportId),
        String(req.params.documentId),
      );
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="TEST-ONLY-inspection-report.pdf"',
      );
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("X-Content-SHA256", d.sha256);
      res.type("application/pdf").send(d.content);
    }),
  );
  router.use(["/admin/integration", "/company/integration"], auth);
  router.use("/admin/integration", admin);
  router.use("/company/integration", (_req, res, next) => {
    if (session(res).internal) fail(403, "Firma oturumu gerekli.");
    next();
  });
  router.use(
    ["/admin/integration", "/company/integration"],
    (req, _res, next) => {
      if (
        !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
        (req.headers["x-wxm-request"] !== "1" || !req.is("application/json"))
      )
        fail(403, "JSON ve X-WXM-Request gerekli.");
      if (
        req.body &&
        Buffer.byteLength(JSON.stringify(req.body)) > MAX_EXCHANGE_BYTES
      )
        fail(413, "256 KiB aktarım sınırı.");
      next();
    },
  );
  for (const side of ["admin", "company"]) {
    const prefix = `/${side}/integration`;
    router.get(
      prefix + "/contract",
      wrap((_req, res) => res.json(inspectionIntegrationContract)),
    );
    router.get(
      prefix + "/overview",
      wrap((_req, res) => {
        const s = session(res),
          v = integrationVisibility(s),
          counts = store()
            .db.prepare(
              `SELECT e.status,COUNT(*) total FROM inspection_integration_outbox e WHERE ${v.where} GROUP BY e.status`,
            )
            .all(...v.args) as Row[];
        res.json({
          mode: integrationMode(),
          liveConnected: false,
          contractVersion: "1.0",
          machineAuthConfigured: s.internal
            ? Buffer.byteLength(
                process.env.INSPECTION_INTEGRATION_TOKEN || "",
              ) >= 32 &&
              Buffer.byteLength(
                process.env.INSPECTION_INTEGRATION_TOKEN || "",
              ) <= 512
            : false,
          counts: Object.fromEntries(counts.map((r) => [r.status, r.total])),
          inboxCounts: s.internal
            ? Object.fromEntries(
                (
                  store()
                    .db.prepare(
                      "SELECT status,COUNT(*) total FROM inspection_integration_inbox GROUP BY status",
                    )
                    .all() as Row[]
                ).map((r) => [r.status, r.total]),
              )
            : {},
          note: "Canlı EXIMERA bağlantısı yapılandırılmadı. Yalnız açıkça etkinleştirilen TEST ONLY mock adaptörü; alındı iş onayı değildir.",
        });
      }),
    );
    router.get(
      prefix + "/outbox",
      wrap((req, res) => {
        const v = integrationVisibility(session(res)),
          args = v.args,
          parts = [v.where],
          kind = text(req.query.kind, 20),
          status = text(req.query.status, 30);
        if (kind) {
          if (!Object.hasOwn(INTEGRATION_KINDS, kind))
            fail(400, "Tür geçersiz.");
          parts.push("e.kind=?");
          args.push(kind);
        }
        if (status) {
          if (!Object.hasOwn(INTEGRATION_STATUSES, status))
            fail(400, "Durum geçersiz.");
          parts.push("e.status=?");
          args.push(status);
        }
        res.json(
          list(
            req,
            publicColumns,
            "FROM inspection_integration_outbox e",
            parts.map((p) => "(" + p + ")").join(" AND "),
            args,
          ),
        );
      }),
    );
    router.get(
      prefix + "/outbox/:id",
      wrap((req, res) => {
        const s = session(res),
          e = integrationEntry(String(req.params.id), s),
          entry = Object.fromEntries(
            publicColumns
              .replaceAll("e.", "")
              .split(",")
              .map((k) => [k, e[k]]),
          );
        const envelope = JSON.parse(e.envelope);
        res.json({
          entry,
          envelope,
          attempts: store()
            .db.prepare(
              "SELECT id,attempt,started_at,finished_at,outcome,error_code FROM inspection_integration_attempts WHERE outbox_id=? ORDER BY attempt DESC LIMIT 100",
            )
            .all(e.id),
          history: s.internal
            ? store()
                .db.prepare(
                  "SELECT id,action,actor,note,created_at FROM inspection_integration_history WHERE outbox_id=? ORDER BY created_at DESC,id DESC LIMIT 100",
                )
                .all(e.id)
            : store()
                .db.prepare(
                  "SELECT id,action,'EXIMERA Entegrasyon' actor,CASE WHEN action='delivered_mock' THEN 'TEST ONLY mock alındısı; gerçek teslim değildir.' ELSE 'Aktarım durumu güncellendi.' END note,created_at FROM inspection_integration_history WHERE outbox_id=? ORDER BY created_at DESC,id DESC LIMIT 100",
                )
                .all(e.id),
        });
      }),
    );
    router.post(
      prefix + "/outbox",
      wrap((req, res) =>
        res.status(201).json(enqueueIntegration(req.body || {}, session(res))),
      ),
    );
    router.get(
      prefix + "/sources",
      wrap((req, res) => {
        const s = session(res),
          kind = text(req.query.kind || "report", 20),
          db = store().db;
        if (!Object.hasOwn(INTEGRATION_KINDS, kind)) fail(400, "Tür geçersiz.");
        let from = "",
          where = "1=1",
          args: any[] = [],
          select = "";
        if (kind === "request") {
          if (!s.internal)
            fail(403, "Talep aktarımı EXIMERA tarafından yönetilir.");
          from = "FROM inspection_requests r";
          where = "r.deleted_at IS NULL";
          select =
            "r.id,r.request_no label,r.status,r.created_at,CASE WHEN r.commodity_name LIKE '[TEST ONLY / DEMO]%' THEN 1 ELSE 0 END test_only";
        }
        if (kind === "quote") {
          if (!s.internal && s.role === "insp_surveyor")
            fail(403, "Sörveyör teklif görüntüleyemez.");
          from =
            "FROM inspection_quotes q JOIN inspection_requests r ON r.id=q.request_id";
          where =
            "r.deleted_at IS NULL AND EXISTS(SELECT 1 FROM inspection_quote_versions v WHERE v.quote_id=q.id)";
          if (!s.internal) {
            where += " AND q.company_id=?";
            args.push(s.companyId || "");
          }
          select =
            "q.id,q.quote_no label,q.status,q.created_at,CASE WHEN r.commodity_name LIKE '[TEST ONLY / DEMO]%' THEN 1 ELSE 0 END test_only";
        }
        if (["work_order", "operation", "report"].includes(kind)) {
          from =
            "FROM inspection_work_orders w JOIN inspection_requests r ON r.id=w.request_id" +
            (kind === "operation"
              ? " JOIN inspection_operations o ON o.work_order_id=w.id"
              : kind === "report"
                ? " JOIN inspection_reports rp ON rp.work_order_id=w.id"
                : "");
          where = "w.deleted_at IS NULL";
          if (!s.internal) {
            where += " AND w.company_id=? AND w.status<>'draft'";
            args.push(s.companyId || "");
            if (s.role === "insp_surveyor") {
              where +=
                " AND EXISTS(SELECT 1 FROM inspection_work_order_personnel p WHERE p.work_order_id=w.id AND p.user_id=? AND p.removed_at IS NULL)";
              args.push(s.id);
            }
          }
          if (kind === "report")
            where +=
              " AND rp.deleted_at IS NULL AND rp.managed_v7=1 AND EXISTS(SELECT 1 FROM inspection_report_versions v WHERE v.report_id=rp.id AND v.managed_v7=1)";
          select =
            kind === "work_order"
              ? "w.id,w.wo_no label,w.status,w.created_at"
              : kind === "operation"
                ? "o.id,COALESCE(o.op_no,w.wo_no||' · Operasyon') label,o.status,o.created_at"
                : "rp.id,rp.report_no label,rp.status,rp.created_at";
          select +=
            ",CASE WHEN r.commodity_name LIKE '[TEST ONLY / DEMO]%' THEN 1 ELSE 0 END test_only";
        }
        const p = list(req, select, from, where, args);
        res.json({
          ...p,
          entries: (p.entries as Row[]).map((r) => ({ ...r, kind })),
        });
      }),
    );
    router.get(
      prefix + "/sources/:kind/:id",
      wrap((req, res) => {
        const snap = integrationSnapshot(
          String(req.params.kind),
          String(req.params.id),
          session(res),
        );
        res.json({
          kind: snap.kind,
          entity_id: snap.entityId,
          test_only: snap.testOnly,
          data: snap.data,
        });
      }),
    );
  }
  router.get(
    "/admin/integration/inbox",
    wrap((req, res) => {
      const status = text(req.query.status, 20);
      if (status && !["received", "applied", "rejected"].includes(status))
        fail(400, "Gelen olay durumu geçersiz.");
      res.json(
        list(
          req,
          "id,source,aggregate_id,status,test_only,edit_version,content_sha256,request_id,received_at,received_at created_at",
          "FROM inspection_integration_inbox",
          status ? "status=?" : "1=1",
          status ? [status] : [],
        ),
      );
    }),
  );
  router.get(
    "/admin/integration/inbox/:id",
    wrap((req, res) => {
      const e = store()
        .db.prepare("SELECT * FROM inspection_integration_inbox WHERE id=?")
        .get(String(req.params.id)) as Row | undefined;
      if (!e) fail(404, "Gelen olay bulunamadı.");
      res.json({
        entry: { ...e, envelope: undefined },
        envelope: JSON.parse(e.envelope),
        attempts: [],
        history: store()
          .db.prepare(
            "SELECT id,action,actor,note,created_at FROM inspection_integration_history WHERE inbox_id=? ORDER BY created_at DESC,id DESC LIMIT 100",
          )
          .all(e.id),
      });
    }),
  );
  router.post(
    "/admin/integration/inbox/:id/decision",
    wrap((req, res) =>
      res.json(
        decideInbox(
          String(req.params.id),
          req.body || {},
          session(res),
          catalog,
        ),
      ),
    ),
  );
  router.post(
    "/admin/integration/mock-receive",
    wrap((req, res) => {
      reason(req.body || {});
      const result = receiveIntegration(
        req.body.envelope,
        "mock-eximera-admin",
        catalog,
      );
      res.status(result.duplicate ? 200 : 202).json(result);
    }),
  );
  router.post(
    "/admin/integration/outbox/:id/command",
    wrap((req, res) =>
      res.json(
        commandIntegration(String(req.params.id), req.body || {}, session(res)),
      ),
    ),
  );
  router.post(
    "/admin/integration/process",
    wrap(async (req, res) => {
      const note = reason(req.body || {});
      const result = await processIntegrationBatch(
        session(res),
        req.body?.limit ?? 10,
      );
      store()
        .db.prepare(
          "INSERT INTO inspection_audit_logs(id,action,actor,payload,created_at) VALUES(lower(hex(randomblob(16))),?,?,?,?)",
        )
        .run(
          "integration.batch_requested",
          session(res).username,
          JSON.stringify({ reason: note, count: result.results.length }),
          new Date().toISOString(),
        );
      res.json(result);
    }),
  );
  router.get(
    "/admin/integration/domain-events",
    wrap((req, res) =>
      res.json(
        list(
          req,
          "id,event,entity_type,entity_id,delivered,attempts,created_at",
          "FROM inspection_outbox_events",
          "entity_type IN ('inspection_request','inspection_quote','inspection_work_order','inspection_report')",
        ),
      ),
    ),
  );
  router.use(
    (err: unknown, _req: Request, res: Response, next: NextFunction) => {
      if (res.headersSent) {
        next(err);
        return;
      }
      if (err instanceof WorkOrderError || err instanceof ApiError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      console.error(
        "[inspection integration]",
        err instanceof Error ? err.message : "unknown",
      );
      res.status(500).json({ error: "Entegrasyon işlemi tamamlanamadı." });
    },
  );
  return router;
}
