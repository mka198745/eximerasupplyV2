/** Phase 9: SQL-scoped, read-time alerts, per-user receipts and human tasks.
 * No background emails, no synthetic measurements and no lifecycle approvals. */
import express, {
  type Request,
  type Response,
  type NextFunction,
  type RequestHandler,
} from "express";
import { randomUUID } from "node:crypto";
import { getMainStore } from "./database";
import {
  store,
  order,
  session,
  manager,
  requestLive,
  fail,
  text,
  reason,
  instant,
  now,
  WorkOrderError,
  type Session,
} from "./inspectionWorkOrders";
import { TASK_PRIORITIES, TASK_STATUSES } from "../shared/inspectionTracking";
type Row = Record<string, any>;
type DB = ReturnType<typeof store>["db"];
const wrap =
  (fn: (req: Request, res: Response) => unknown): RequestHandler =>
  (req, res, next) => {
    try {
      Promise.resolve(fn(req, res)).catch(next);
    } catch (e) {
      next(e);
    }
  };
/** Scope is SQL, not a limited array subsequently filtered in memory. */
export function trackingScope(s: Session, workOrderId = "") {
  const args: any[] = [];
  let where = "w.deleted_at IS NULL";
  if (!s.internal) {
    where += " AND w.company_id=? AND w.status<>'draft'";
    args.push(s.companyId || "");
  }
  if (!s.internal && s.role === "insp_surveyor") {
    where +=
      " AND EXISTS(SELECT 1 FROM inspection_work_order_personnel p WHERE p.work_order_id=w.id AND p.user_id=? AND p.removed_at IS NULL)";
    args.push(s.id);
  }
  if (workOrderId) {
    where += " AND w.id=?";
    args.push(workOrderId);
  }
  return {
    sql: `WITH visible AS (SELECT w.*,c.name company_name,r.commodity_name,CASE WHEN r.commodity_name LIKE '[TEST ONLY / DEMO]%' THEN 1 ELSE 0 END test_only FROM inspection_work_orders w JOIN inspection_companies c ON c.id=w.company_id JOIN inspection_requests r ON r.id=w.request_id WHERE ${where})`,
    args,
  };
}
function taskSide(s: Session, alias = "t") {
  return s.internal ? "1=1" : `${alias}.owner_side='company'`;
}
/** All date-only report deadlines expire at end of their UTC day. */
export function alertSql(s: Session) {
  return `
 SELECT 'report-due:'||w.id id,w.id work_order_id,w.wo_no,w.company_name,'delay' kind,'high' severity,'Rapor teslim tarihi geçti' title,w.report_due_date||'T23:59:59.999Z' due_at,w.test_only,'raporlar' target FROM visible w
 WHERE w.status NOT IN ('draft','cancelled','declined') AND w.report_due_date < substr(:asOf,1,10)
 AND NOT EXISTS(SELECT 1 FROM inspection_reports r WHERE r.work_order_id=w.id AND r.deleted_at IS NULL AND r.managed_v7=1 AND r.status='approved' AND EXISTS(SELECT 1 FROM inspection_report_documents d WHERE d.report_id=r.id AND d.kind='approved' AND d.invalidated_at IS NULL))
 UNION ALL SELECT 'op-due:'||o.id,w.id,w.wo_no,w.company_name,'delay','high','Planlanan saha bitişi geçti',o.ends_at,w.test_only,'saha' FROM visible w JOIN inspection_operations o ON o.work_order_id=w.id WHERE w.status NOT IN ('draft','cancelled','declined') AND o.status IN ('planned','in_progress') AND o.ends_at<:asOf
 UNION ALL SELECT 'task-due:'||t.id,w.id,w.wo_no,w.company_name,'delay',CASE WHEN t.priority='urgent' THEN 'critical' ELSE 'high' END,'Görev gecikti: '||t.title,t.due_at,w.test_only,'gorevler' FROM visible w JOIN inspection_tracking_tasks t ON t.work_order_id=w.id WHERE ${taskSide(s)} AND t.status IN ('open','in_progress') AND t.due_at<:asOf AND w.status NOT IN ('cancelled','declined')
 UNION ALL SELECT 'revision-due:'||r.id,w.id,w.wo_no,w.company_name,'delay','high','Rapor revizyon tarihi geçti',r.revision_due_date||'T23:59:59.999Z',w.test_only,'raporlar' FROM visible w JOIN inspection_reports r ON r.work_order_id=w.id WHERE r.deleted_at IS NULL AND r.status IN ('revision_requested','revising') AND r.revision_due_date<substr(:asOf,1,10) AND w.status NOT IN ('cancelled','declined')
 UNION ALL SELECT 'missing-report:'||w.id,w.id,w.wo_no,w.company_name,'document','high','Saha tamamlandı; sunulmuş rapor eksik',NULL,w.test_only,'raporlar' FROM visible w WHERE w.status='field_completed' AND NOT EXISTS(SELECT 1 FROM inspection_reports r WHERE r.work_order_id=w.id AND r.deleted_at IS NULL AND r.status IN ('submitted','under_review','approved'))
 UNION ALL SELECT 'missing-photo:'||w.id,w.id,w.wo_no,w.company_name,'document','normal','Zorunlu saha fotoğrafı kaydı eksik',NULL,w.test_only,'saha' FROM visible w WHERE w.status IN ('in_progress','field_completed') AND json_valid(w.request_snapshot) AND json_extract(CASE WHEN json_valid(w.request_snapshot) THEN w.request_snapshot ELSE '{}' END,'$.request.photo_required')=1 AND NOT EXISTS(SELECT 1 FROM inspection_media m WHERE m.work_order_id=w.id AND m.kind='photo' AND m.voided_at IS NULL)
 UNION ALL SELECT 'missing-video:'||w.id,w.id,w.wo_no,w.company_name,'document','normal','Zorunlu saha videosu kaydı eksik',NULL,w.test_only,'saha' FROM visible w WHERE w.status IN ('in_progress','field_completed') AND json_valid(w.request_snapshot) AND json_extract(CASE WHEN json_valid(w.request_snapshot) THEN w.request_snapshot ELSE '{}' END,'$.request.video_required')=1 AND NOT EXISTS(SELECT 1 FROM inspection_media m WHERE m.work_order_id=w.id AND m.kind='video' AND m.voided_at IS NULL)
 UNION ALL SELECT 'missing-lab:'||lt.id,w.id,w.wo_no,w.company_name,'document','high','Laboratuvar PDF kaydı eksik: '||lt.test_name,NULL,w.test_only,'kalite' FROM visible w JOIN inspection_samples sa ON sa.work_order_id=w.id JOIN inspection_laboratory_tests lt ON lt.sample_id=sa.id WHERE w.status IN ('in_progress','field_completed') AND sa.status<>'void' AND lt.status<>'cancelled' AND NOT EXISTS(SELECT 1 FROM inspection_quality_files f WHERE f.work_order_id=w.id AND f.entity_type='test' AND f.entity_id=lt.id AND f.mime_type='application/pdf' AND f.voided_at IS NULL)
 `;
}
export function timelineSql(s: Session) {
  return `
 SELECT 'wo:'||h.id id,w.id work_order_id,w.wo_no,COALESCE(h.action,'work_order.'||h.new_status) action,COALESCE(h.note,'') note,COALESCE(h.actor,'—') actor,h.created_at,'work_order' source,w.test_only FROM visible w JOIN inspection_work_order_status_history h ON h.work_order_id=w.id
 UNION ALL SELECT 'op:'||e.id,w.id,w.wo_no,e.event,COALESCE(e.note,''),COALESCE(e.actor,'—'),e.event_at,'operation',w.test_only FROM visible w JOIN inspection_operations o ON o.work_order_id=w.id JOIN inspection_operation_events e ON e.operation_id=o.id
 UNION ALL SELECT 'quality:'||h.id,w.id,w.wo_no,'quality.'||h.action,h.reason,h.actor,h.created_at,'quality',w.test_only FROM visible w JOIN inspection_quality_history h ON h.work_order_id=w.id
 UNION ALL SELECT 'report:'||a.id,w.id,w.wo_no,'report.'||a.action,COALESCE(a.note,''),COALESCE(a.actor,'—'),a.acted_at,'report',w.test_only FROM visible w JOIN inspection_reports r ON r.work_order_id=w.id JOIN inspection_report_approvals a ON a.report_id=r.id WHERE r.deleted_at IS NULL
 UNION ALL SELECT 'task:'||e.id,w.id,w.wo_no,'task.'||e.action,e.note,e.actor,e.created_at,'task',w.test_only FROM visible w JOIN inspection_tracking_events e ON e.work_order_id=w.id WHERE ${taskSide(s, "e")}
 `;
}
/** Unknown/non-WO notification types are manager/admin only. Explicitly mapped
 * WO/report/task notifications always recheck current scope, including removal. */
export function noticeSql(s: Session) {
  return `
 SELECT n.id,n.title,n.body,n.event,n.created_at,rr.read_at,
 CASE n.entity_type WHEN 'inspection_work_order' THEN n.entity_id WHEN 'inspection_report' THEN (SELECT work_order_id FROM inspection_reports WHERE id=n.entity_id AND deleted_at IS NULL) WHEN 'inspection_tracking_task' THEN (SELECT work_order_id FROM inspection_tracking_tasks WHERE id=n.entity_id) END work_order_id,n.email_status
 FROM inspection_notifications n LEFT JOIN inspection_notification_reads rr ON rr.notification_id=n.id AND rr.user_id=:userId
 WHERE n.audience='${s.internal ? "internal" : "company"}' ${s.internal ? "" : "AND n.company_id=:companyId"} AND (n.user_id IS NULL OR n.user_id=:userId)
 AND ( (n.entity_type='inspection_work_order' AND EXISTS(SELECT 1 FROM visible w WHERE w.id=n.entity_id))
 OR (n.entity_type='inspection_report' AND EXISTS(SELECT 1 FROM inspection_reports r JOIN visible w ON w.id=r.work_order_id WHERE r.id=n.entity_id AND r.deleted_at IS NULL))
 OR (n.entity_type='inspection_tracking_task' AND EXISTS(SELECT 1 FROM inspection_tracking_tasks t JOIN visible w ON w.id=t.work_order_id WHERE t.id=n.entity_id AND ${taskSide(s)}))
 ${s.role === "insp_surveyor" ? "" : `OR (COALESCE(n.entity_type,'') NOT IN ('inspection_work_order','inspection_report','inspection_tracking_task') ${s.internal ? "" : "AND n.event NOT LIKE 'internal.%'"})`} )`;
}
function bindings(s: Session) {
  return { userId: s.id, companyId: s.companyId || "", asOf: now() };
}
// SQLite supports mixed numbered/anonymous/named args; only supply named keys a query uses.
function query(db: DB, sql: string, args: any[], named: Row = {}) {
  const used: any = Object.fromEntries(
    Object.entries(named).filter(([k]) => sql.includes(":" + k)),
  );
  return {
    all: () =>
      (db.prepare(sql) as any).all(
        ...(Object.keys(used).length ? [used] : []),
        ...args,
      ),
    get: () =>
      (db.prepare(sql) as any).get(
        ...(Object.keys(used).length ? [used] : []),
        ...args,
      ),
  };
}
function page(req: Request) {
  const p = Number(req.query.page || 1),
    size = Number(req.query.pageSize || 20);
  if (
    !Number.isSafeInteger(p) ||
    p < 1 ||
    p > 100000 ||
    !Number.isSafeInteger(size) ||
    size < 1 ||
    size > 50
  )
    fail(400, "Sayfa 1–100000, sayfa boyutu 1–50 olmalı.");
  return { page: p, pageSize: size, offset: (p - 1) * size };
}
function list(
  db: DB,
  scope: ReturnType<typeof trackingScope>,
  body: string,
  req: Request,
  named: Row = {},
  where = "1=1",
  params: any[] = [],
) {
  const p = page(req),
    sql = scope.sql + ", items AS (" + body + ") ";
  return {
    entries: query(
      db,
      sql +
        `SELECT * FROM items WHERE ${where} ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?`,
      [...scope.args, ...params, p.pageSize, p.offset],
      named,
    ).all(),
    total: Number(
      (
        query(
          db,
          sql + `SELECT COUNT(*) total FROM items WHERE ${where}`,
          [...scope.args, ...params],
          named,
        ).get() as Row
      ).total,
    ),
    ...p,
  };
}
async function assignees(w: Row, side: string) {
  if (side === "internal")
    return (await getMainStore()
      .db.prepare(
        "SELECT id,username FROM users WHERE role='admin' AND active=1 ORDER BY username LIMIT 200",
      )
      .all()) as Row[];
  return (await getMainStore()
    .db.prepare(
      "SELECT id,username,role FROM users WHERE company_id=? AND active=1 AND role IN ('insp_owner','insp_admin','insp_surveyor') ORDER BY username LIMIT 200",
    )
    .all(w.company_id)) as Row[];
}
function authorizedTask(id: string, s: Session) {
  const t = store()
    .db.prepare("SELECT * FROM inspection_tracking_tasks WHERE id=?")
    .get(id) as Row | undefined;
  if (!t) fail(404, "Görev bulunamadı.");
  const w = order(t.work_order_id, s);
  if (!s.internal && t.owner_side !== "company") fail(404, "Görev bulunamadı.");
  return { t, w };
}
function taskWriter(s: Session, t?: Row) {
  if (manager(s)) return;
  if (s.role === "insp_surveyor" && t?.assignee_id === s.id) return;
  fail(
    403,
    "Görev yönetimi için yönetici veya atanmış sorumlu yetkisi gerekli.",
  );
}
function journal(
  db: DB,
  t: Row,
  w: Row,
  s: Session,
  action: string,
  note: string,
) {
  const at = now(),
    id = randomUUID(),
    key = `tracking.task.${action}:${t.id}:${t.edit_version}`;
  db.prepare(
    "INSERT INTO inspection_tracking_events(id,work_order_id,task_id,owner_side,action,note,actor,created_at) VALUES(?,?,?,?,?,?,?,?)",
  ).run(id, w.id, t.id, t.owner_side, action, note, s.username, at);
  db.prepare(
    "INSERT INTO inspection_audit_logs(id,action,company_id,actor,payload,created_at) VALUES(?,?,?,?,?,?)",
  ).run(
    randomUUID(),
    "tracking.task." + action,
    t.owner_side === "internal" ? null : w.company_id,
    s.username,
    JSON.stringify({
      workOrderId: w.id,
      taskId: t.id,
      version: t.edit_version,
      ownerSide: t.owner_side,
      title: t.title,
      description: t.description,
      priority: t.priority,
      status: t.status,
      dueAt: t.due_at,
      assigneeId: t.assignee_id,
      note,
    }),
    at,
  );
  db.prepare(
    "INSERT INTO inspection_outbox_events(id,event,entity_type,entity_id,payload,idempotency_key,created_at) VALUES(?,?,?,?,?,?,?)",
  ).run(
    randomUUID(),
    "tracking.task." + action,
    "inspection_tracking_task",
    t.id,
    JSON.stringify({
      workOrderId: w.id,
      companyId: w.company_id,
      taskId: t.id,
      ownerSide: t.owner_side,
      status: t.status,
    }),
    key,
    at,
  );
  db.prepare(
    "INSERT INTO inspection_notifications(id,audience,company_id,user_id,event,entity_type,entity_id,title,body,email_status,dedupe_key,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
  ).run(
    randomUUID(),
    t.owner_side,
    t.owner_side === "company" ? w.company_id : null,
    t.assignee_id,
    "tracking.task." + action,
    "inspection_tracking_task",
    t.id,
    (t.test_only ? "TEST ONLY / DEMO · " : "") + "Görev güncellendi",
    `${w.wo_no} · ${t.title} · ${TASK_STATUSES[t.status]}`,
    "not_scheduled",
    key,
    at,
  );
}
export function trackingUnreadCount(s: Session) {
  const sc = trackingScope(s);
  return Number(
    (
      query(
        store().db,
        sc.sql +
          ` SELECT COUNT(*) n FROM (${noticeSql(s)}) WHERE read_at IS NULL`,
        sc.args,
        bindings(s),
      ).get() as Row
    ).n,
  );
}
export function trackingNotificationPreview(s: Session) {
  const sc = trackingScope(s);
  return query(
    store().db,
    sc.sql +
      ` SELECT * FROM (${noticeSql(s)}) ORDER BY created_at DESC,id DESC LIMIT 20`,
    sc.args,
    bindings(s),
  ).all();
}
export function createInspectionTrackingRouter(
  auth: RequestHandler,
  admin: RequestHandler,
) {
  const router = express.Router();
  const paths = ["/admin/tracking", "/company/tracking"];
  router.use(paths, (_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
  });
  router.use(paths, auth);
  router.use("/admin/tracking", admin);
  router.use("/company/tracking", (_req, res, next) => {
    if (session(res).internal) fail(403, "Firma oturumu gerekli.");
    next();
  });
  router.use(paths, (req, _res, next) => {
    if (
      !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      (req.headers["x-wxm-request"] !== "1" || !req.is("application/json"))
    )
      fail(403, "JSON ve X-WXM-Request başlığı gerekli.");
    next();
  });
  for (const side of ["admin", "company"]) {
    const prefix = `/${side}/tracking`;
    const scopeFor = (req: Request, res: Response) => {
      const wid = text(req.query.workOrderId, 100);
      if (wid) order(wid, session(res));
      return trackingScope(session(res), wid);
    };
    router.get(
      prefix + "/work-orders",
      wrap((req, res) => {
        const sc = scopeFor(req, res);
        res.json(
          list(
            store().db,
            sc,
            "SELECT id,wo_no,company_name,commodity_name,status,report_due_date,test_only,created_at FROM visible",
            req,
          ),
        );
      }),
    );
    router.get(
      prefix + "/dashboard",
      wrap((req, res) => {
        const s = session(res),
          sc = scopeFor(req, res),
          db = store().db,
          b = bindings(s);
        const count = (body: string) =>
          Number(
            (
              query(
                db,
                sc.sql + " SELECT COUNT(*) total FROM (" + body + ")",
                sc.args,
                b,
              ).get() as Row
            ).total,
          );
        const alerts = query(
          db,
          sc.sql +
            "," +
            ` alerts AS (${alertSql(s)}) SELECT * FROM alerts ORDER BY CASE severity WHEN 'critical' THEN 0 WHEN 'high' THEN 1 ELSE 2 END,id LIMIT 6`,
          sc.args,
          b,
        ).all();
        res.json({
          asOf: b.asOf,
          counts: {
            workOrders: count("SELECT id FROM visible"),
            active: count(
              "SELECT id FROM visible WHERE status IN ('assigned','accepted','planned','in_progress','field_completed')",
            ),
            overdue: count(
              `SELECT id FROM (${alertSql(s)}) WHERE kind='delay'`,
            ),
            missingDocuments: count(
              `SELECT id FROM (${alertSql(s)}) WHERE kind='document'`,
            ),
            openTasks: count(
              `SELECT t.id FROM visible w JOIN inspection_tracking_tasks t ON t.work_order_id=w.id WHERE ${taskSide(s)} AND t.status IN ('open','in_progress')`,
            ),
            unread: count(
              `SELECT id FROM (${noticeSql(s)}) WHERE read_at IS NULL${req.query.workOrderId ? " AND work_order_id IN (SELECT id FROM visible)" : ""}`,
            ),
            reviewPending: count(
              "SELECT r.id FROM visible w JOIN inspection_reports r ON r.work_order_id=w.id WHERE r.deleted_at IS NULL AND r.status IN ('submitted','under_review')",
            ),
          },
          byStatus: query(
            db,
            sc.sql +
              " SELECT status,COUNT(*) total FROM visible GROUP BY status",
            sc.args,
          ).all(),
          alerts,
          tasks: query(
            db,
            sc.sql +
              ` SELECT t.*,w.wo_no FROM visible w JOIN inspection_tracking_tasks t ON t.work_order_id=w.id WHERE ${taskSide(s)} AND t.status IN ('open','in_progress') ORDER BY t.due_at,t.id LIMIT 6`,
            sc.args,
          ).all(),
        });
      }),
    );
    router.get(
      prefix + "/alerts",
      wrap((req, res) => {
        const sc = scopeFor(req, res),
          kind = text(req.query.kind, 20);
        if (kind && !["delay", "document"].includes(kind))
          fail(400, "Uyarı filtresi geçersiz.");
        res.json(
          list(
            store().db,
            sc,
            `SELECT a.*,COALESCE(due_at,'') created_at FROM (${alertSql(session(res))}) a`,
            req,
            bindings(session(res)),
            kind ? "kind=?" : "1=1",
            kind ? [kind] : [],
          ),
        );
      }),
    );
    router.get(
      prefix + "/timeline",
      wrap((req, res) => {
        const source = text(req.query.source, 20);
        if (
          source &&
          !["work_order", "operation", "quality", "report", "task"].includes(
            source,
          )
        )
          fail(400, "Zaman çizelgesi filtresi geçersiz.");
        res.json(
          list(
            store().db,
            scopeFor(req, res),
            timelineSql(session(res)),
            req,
            {},
            source ? "source=?" : "1=1",
            source ? [source] : [],
          ),
        );
      }),
    );
    router.get(
      prefix + "/notifications",
      wrap((req, res) => {
        const unread = req.query.unread === "1";
        res.json(
          list(
            store().db,
            scopeFor(req, res),
            noticeSql(session(res)),
            req,
            bindings(session(res)),
            (unread ? "read_at IS NULL" : "1=1") +
              (req.query.workOrderId
                ? " AND work_order_id IN (SELECT id FROM visible)"
                : ""),
          ),
        );
      }),
    );
    router.post(
      prefix + "/notifications/:id/read",
      wrap((req, res) => {
        const s = session(res),
          db = store().db,
          sc = trackingScope(s),
          b = bindings(s);
        store().transaction(() => {
          const found = query(
            db,
            sc.sql + ` SELECT id FROM (${noticeSql(s)}) WHERE id=?`,
            [...sc.args, String(req.params.id)],
            b,
          ).get();
          if (!found) fail(404, "Bildirim bulunamadı.");
          db.prepare(
            "INSERT OR IGNORE INTO inspection_notification_reads(notification_id,user_id,read_at) VALUES(?,?,?)",
          ).run(String(req.params.id), s.id, now());
        });
        res.json({ ok: true });
      }),
    );
    router.get(
      prefix + "/tasks",
      wrap((req, res) => {
        const status = text(req.query.status, 20),
          mine = req.query.mine === "1";
        if (status && !Object.hasOwn(TASK_STATUSES, status))
          fail(400, "Görev durumu geçersiz.");
        const filters = [taskSide(session(res))],
          args: any[] = [];
        if (status) {
          filters.push("t.status=?");
          args.push(status);
        }
        if (mine) {
          filters.push("t.assignee_id=?");
          args.push(session(res).id);
        }
        res.json(
          list(
            store().db,
            scopeFor(req, res),
            `SELECT t.*,w.wo_no FROM visible w JOIN inspection_tracking_tasks t ON t.work_order_id=w.id WHERE ${filters.join(" AND ")}`,
            req,
            {},
            "1=1",
            args,
          ),
        );
      }),
    );
    router.get(
      prefix + "/work-orders/:id/assignees",
      wrap(async (req, res) => {
        const s = session(res);
        if (!manager(s)) fail(403, "Yönetici yetkisi gerekli.");
        const w = order(String(req.params.id), s),
          ownerSide = text(req.query.ownerSide || "company", 10);
        if (
          !["company", "internal"].includes(ownerSide) ||
          (!s.internal && ownerSide === "internal")
        )
          fail(403, "Görev tarafı geçersiz.");
        res.json({ entries: await assignees(w, ownerSide) });
      }),
    );
    router.post(
      prefix + "/tasks",
      wrap(async (req, res) => {
        const s = session(res);
        taskWriter(s);
        const b = req.body || {},
          w = order(text(b.work_order_id, 100), s),
          ownerSide = text(b.owner_side || "company", 10);
        if (
          !["internal", "company"].includes(ownerSide) ||
          (!s.internal && ownerSide !== "company")
        )
          fail(403, "İç görev oluşturamazsınız.");
        const title = text(b.title, 200),
          description = text(b.description, 2000),
          due = instant(b.due_at),
          priority = text(b.priority || "normal", 20),
          assigneeId = text(b.assignee_id, 100),
          note = reason(b);
        if (!title || !Object.hasOwn(TASK_PRIORITIES, priority))
          fail(400, "Başlık ve geçerli öncelik gerekli.");
        const users = await assignees(w, ownerSide),
          user = users.find((u) => u.id === assigneeId);
        if (assigneeId && !user)
          fail(400, "Aktif ve doğru tarafa bağlı sorumlu seçin.");
        if (
          user?.role === "insp_surveyor" &&
          !store()
            .db.prepare(
              "SELECT id FROM inspection_work_order_personnel WHERE work_order_id=? AND user_id=? AND removed_at IS NULL",
            )
            .get(w.id, user.id)
        )
          fail(400, "Sörveyör bu iş emrine atanmış olmalı.");
        const id = randomUUID();
        store().transaction(() => {
          const current = order(w.id, s);
          requestLive(current);
          if (["draft", "cancelled", "declined"].includes(current.status))
            fail(409, "İş emri görev takibine açık değil.");
          if (
            Number(
              (
                store()
                  .db.prepare(
                    "SELECT COUNT(*) n FROM inspection_tracking_tasks WHERE work_order_id=?",
                  )
                  .get(w.id) as Row
              ).n,
            ) >= 1000
          )
            fail(413, "İş emri başına 1000 takip görevi sınırı.");
          const sc = trackingScope(s, w.id);
          const isDemo = (
            query(
              store().db,
              sc.sql + " SELECT test_only FROM visible",
              sc.args,
            ).get() as Row
          ).test_only;
          const at = now();
          store()
            .db.prepare(
              "INSERT INTO inspection_tracking_tasks(id,work_order_id,owner_side,title,description,priority,due_at,assignee_id,assignee_name,created_by,created_at,updated_at,test_only) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)",
            )
            .run(
              id,
              w.id,
              ownerSide,
              title,
              description,
              priority,
              due,
              assigneeId || null,
              user?.username || null,
              s.username,
              at,
              at,
              isDemo,
            );
          journal(
            store().db,
            store()
              .db.prepare("SELECT * FROM inspection_tracking_tasks WHERE id=?")
              .get(id) as Row,
            current,
            s,
            "created",
            note,
          );
        });
        res.status(201).json({ id });
      }),
    );
    router.patch(
      prefix + "/tasks/:id",
      wrap(async (req, res) => {
        const s = session(res),
          b = req.body || {},
          note = reason(b),
          newStatus = text(b.status, 20);
        if (!Object.hasOwn(TASK_STATUSES, newStatus))
          fail(400, "Geçerli görev durumu gerekli.");
        let assigned: Row | null | undefined;
        if (b.assignee_id !== undefined) {
          const current = authorizedTask(String(req.params.id), s);
          if (!manager(s))
            fail(403, "Görev sorumlusunu yalnız yönetici değiştirir.");
          const aid = text(b.assignee_id, 100),
            users = await assignees(current.w, current.t.owner_side);
          assigned = aid ? users.find((u) => u.id === aid) : null;
          if (aid && !assigned)
            fail(400, "Aktif ve doğru tarafa bağlı sorumlu seçin.");
        }
        store().transaction(() => {
          const { t, w } = authorizedTask(String(req.params.id), s);
          taskWriter(s, t);
          requestLive(w);
          if (["draft", "cancelled", "declined"].includes(w.status))
            fail(409, "İş emri görev yazımına kapalı.");
          if (
            !Number.isSafeInteger(b.edit_version) ||
            b.edit_version !== t.edit_version
          )
            fail(409, "Görev değişti; yenileyin.");
          const allowed: Record<string, string[]> = {
            open: ["in_progress", "done", "cancelled"],
            in_progress: ["open", "done", "cancelled"],
            done: ["open"],
            cancelled: ["open"],
          };
          if (newStatus !== t.status && !allowed[t.status]?.includes(newStatus))
            fail(409, "Geçersiz görev geçişi.");
          if (
            !manager(s) &&
            (newStatus === t.status || ["cancelled"].includes(newStatus))
          )
            fail(403, "İptal için yönetici gerekli.");
          const title = b.title === undefined ? t.title : text(b.title, 200),
            description =
              b.description === undefined
                ? t.description
                : text(b.description, 2000),
            due = b.due_at === undefined ? t.due_at : instant(b.due_at),
            priority =
              b.priority === undefined ? t.priority : text(b.priority, 20);
          if (!title || !Object.hasOwn(TASK_PRIORITIES, priority))
            fail(400, "Başlık/öncelik geçersiz.");
          if (
            !manager(s) &&
            (title !== t.title ||
              description !== t.description ||
              due !== t.due_at ||
              priority !== t.priority)
          )
            fail(403, "Görev koşullarını yalnız yönetici değiştirir.");
          if (
            assigned?.role === "insp_surveyor" &&
            !store()
              .db.prepare(
                "SELECT id FROM inspection_work_order_personnel WHERE work_order_id=? AND user_id=? AND removed_at IS NULL",
              )
              .get(w.id, assigned.id)
          )
            fail(400, "Sörveyör bu iş emrine atanmış olmalı.");
          const assigneeId =
              assigned === undefined ? t.assignee_id : assigned?.id || null,
            assigneeName =
              assigned === undefined
                ? t.assignee_name
                : assigned?.username || null;
          const at = now();
          store()
            .db.prepare(
              "UPDATE inspection_tracking_tasks SET status=?,title=?,description=?,due_at=?,priority=?,edit_version=edit_version+1,updated_at=?,completed_at=?,assignee_id=?,assignee_name=? WHERE id=?",
            )
            .run(
              newStatus,
              title,
              description,
              due,
              priority,
              at,
              newStatus === "done" ? t.completed_at || at : null,
              assigneeId,
              assigneeName,
              t.id,
            );
          journal(
            store().db,
            {
              ...t,
              title,
              description,
              priority,
              due_at: due,
              status: newStatus,
              assignee_id: assigneeId,
              assignee_name: assigneeName,
              edit_version: t.edit_version + 1,
            },
            w,
            s,
            newStatus === t.status ? "updated" : "status_changed",
            note,
          );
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
        "[inspection tracking]",
        error instanceof Error ? error.message : "unknown",
      );
      res.status(500).json({ error: "Operasyon takibi tamamlanamadı." });
    },
  );
  return router;
}
