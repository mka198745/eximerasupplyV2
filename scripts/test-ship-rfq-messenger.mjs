/** TEST ONLY: isolated SQLite + real ship router. No live data or external calls.
 * Run: node --import tsx scripts/test-ship-rfq-messenger.mjs */
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import express from "express";
const root = fs.mkdtempSync(path.join(os.tmpdir(), "ship-rfq-messenger-test-"));
process.env.DB_ENGINE = "sqlite";
process.env.ADMIN_MODE = "false";
process.env.SQLITE_MAIN_PATH = path.join(root, "main.sqlite");
process.env.SQLITE_SHIP_PATH = path.join(root, "ship.sqlite");
let server, main, ship;
try {
  const stores = await import("../src/server/database.ts");
  ship = stores.getShipStore();
  main = stores.getMainStore();
  const now = new Date().toISOString();
  ship.db
    .prepare("INSERT INTO ship_agencies(id,name,created_at) VALUES(?,?,?)")
    .run("agency-test", "TEST ONLY agency", now);
  ship.db
    .prepare("INSERT INTO ship_agencies(id,name,created_at) VALUES(?,?,?)")
    .run("agency-b", "TEST ONLY agency B", now);
  const tokens = {};
  for (const [name, role, company] of [
    ["admin", "admin", null],
    ["agency", "ship_agency_admin", "agency-test"],
    ["agencyB", "ship_agency_admin", "agency-b"],
    ["docs", "ship_agency_docs", "agency-test"],
  ]) {
    main.db
      .prepare(
        "INSERT INTO users(id,username,password_hash,role,company_id,created_at) VALUES(?,?,?,?,?,?)",
      )
      .run(name, `TEST_ONLY_${name}`, "NO PASSWORD LOGIN", role, company, now);
    tokens[name] = randomBytes(32).toString("hex");
    main.db
      .prepare(
        "INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)",
      )
      .run(stores.tokenHash(tokens[name]), name, Date.now() + 60000);
  }
  const { shipRouter } = await import("../src/server/shipRouter.ts");
  const app = express();
  app.use(express.json());
  app.use("/api/shipagency", shipRouter);
  // Intentionally triggered rollback errors must not leak paths into test responses.
  app.use((_error, _req, res, _next) =>
    res.status(500).json({ error: "TEST ONLY transaction failure" }),
  );
  server = app.listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  const base = `http://127.0.0.1:${server.address().port}/api/shipagency`;
  async function request(
    route,
    method = "GET",
    data,
    role = "admin",
    status = 200,
  ) {
    const res = await fetch(base + route, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(tokens[role] ? { Authorization: `Bearer ${tokens[role]}` } : {}),
      },
      ...(data ? { body: JSON.stringify(data) } : {}),
    });
    const body = await res.json();
    assert.equal(res.status, status, JSON.stringify(body));
    return body;
  }

  const rfqs = [];
  for (let i = 0; i < 13; i++) {
    const r = await request(
      "/rfqs",
      "POST",
      { title: i === 0 ? "TEST ONLY 100%_ literal" : "TEST ONLY THREAD " + i },
      "admin",
      201,
    );
    rfqs.push(r);
    ship.db
      .prepare(
        "INSERT INTO ship_rfq_agencies(id,rfq_id,agency_id,created_at) VALUES(?,?,?,?)",
      )
      .run(
        "TEST_ONLY_ASSIGN_" + i,
        r.id,
        i === 12 ? "agency-b" : "agency-test",
        now,
      );
  }
  ship.db
    .prepare(
      "INSERT INTO ship_rfq_agencies(id,rfq_id,agency_id,created_at) VALUES(?,?,?,?)",
    )
    .run("TEST_ONLY_SHARED", rfqs[0].id, "agency-b", now);
  const insert = (id, rfq, agency, side, at, deleted = null) =>
    ship.db
      .prepare(
        "INSERT INTO ship_messages(id,context,context_id,agency_id,from_side,author,author_role,body,created_at,deleted_at) VALUES(?,?,?,?,?,?,?,?,?,?)",
      )
      .run(
        id,
        "rfq",
        rfq,
        agency,
        side,
        "TEST ONLY AUTHOR",
        "TEST ONLY ROLE",
        "TEST ONLY BODY " + id,
        at,
        deleted,
      );
  insert(
    "TEST_ONLY_A",
    rfqs[0].id,
    "agency-test",
    "internal",
    "2028-01-01T01:00:00.000Z",
  );
  insert(
    "TEST_ONLY_SELF",
    rfqs[0].id,
    "agency-test",
    "agency",
    "2028-01-01T02:00:00.000Z",
  );
  insert(
    "TEST_ONLY_RIVAL",
    rfqs[0].id,
    "agency-b",
    "internal",
    "2028-01-01T03:00:00.000Z",
  );
  insert(
    "TEST_ONLY_DELETED",
    rfqs[0].id,
    "agency-test",
    "internal",
    "2028-01-01T04:00:00.000Z",
    now,
  );
  insert(
    "TEST_ONLY_OTHER",
    rfqs[12].id,
    "agency-b",
    "internal",
    "2028-01-01T05:00:00.000Z",
  );
  // Existing messages on a deleted/unassigned RFQ must not enter inbox/unread/sound.
  insert(
    "TEST_ONLY_UNASSIGNED",
    rfqs[12].id,
    "agency-test",
    "internal",
    "2028-01-01T06:00:00.000Z",
  );
  insert(
    "TEST_ONLY_B_SELF",
    rfqs[0].id,
    "agency-b",
    "agency",
    "2028-01-01T02:30:00.000Z",
  );
  insert(
    "TEST_ONLY_UNASSIGNED_OUTGOING",
    rfqs[12].id,
    "agency-test",
    "agency",
    "2028-01-01T08:00:00.000Z",
  );
  insert(
    "TEST_ONLY_DELETED_OUTGOING",
    rfqs[0].id,
    "agency-test",
    "agency",
    "2028-01-01T09:00:00.000Z",
    now,
  );
  await request(
    "/messages/internal-rfq-threads",
    "GET",
    undefined,
    "anonymous",
    401,
  );
  for (const role of ["agency", "agencyB", "docs"])
    await request(
      "/messages/internal-rfq-threads",
      "GET",
      undefined,
      role,
      403,
    );
  await request("/messages/rfq-threads", "GET", undefined, "anonymous", 401);
  await request("/messages/rfq-threads", "GET", undefined, "admin", 403);
  const fingerprint = () =>
    JSON.stringify(
      ship.db.prepare("SELECT * FROM ship_messages ORDER BY id").all(),
    );
  const before = fingerprint();
  let internalInbox = await request(
    "/messages/internal-rfq-threads?pageSize=50",
  );
  assert.equal(internalInbox.total, 14);
  assert.equal(internalInbox.unread, 2);
  assert.equal(internalInbox.latestIncoming.id, "TEST_ONLY_B_SELF");
  const pairs = internalInbox.threads.filter(
    (row) => row.contextId === rfqs[0].id,
  );
  assert.equal(pairs.length, 2);
  assert.equal(new Set(pairs.map((row) => row.agencyId)).size, 2);
  assert(pairs.every((row) => row.agencyName && row.unread === 1));
  assert(!JSON.stringify(internalInbox).includes("TEST ONLY BODY"));
  assert.equal(
    (
      await request(
        "/messages/internal-rfq-threads?q=" + encodeURIComponent("%_"),
      )
    ).total,
    2,
  );
  assert.equal(
    (
      await request(
        "/messages/internal-rfq-threads?q=" + encodeURIComponent("agency B"),
      )
    ).total,
    2,
  );
  assert.equal(
    (await request("/messages/internal-rfq-threads?pageSize=5&page=3")).threads
      .length,
    4,
  );
  assert.equal(
    (await request("/messages/internal-rfq-threads?page=Infinity&pageSize=2.5"))
      .page,
    1,
  );
  assert.equal(
    fingerprint(),
    before,
    "Admin listing does not mark any agency as read",
  );
  const adminChat =
    "/messages?context=rfq&contextId=" +
    rfqs[0].id +
    "&view=chat&agencyId=agency-test";
  const adminHistory = await request(adminChat);
  assert.equal(adminHistory.messages.length, 2);
  assert(!JSON.stringify(adminHistory).includes("TEST_ONLY_B_SELF"));
  internalInbox = await request("/messages/internal-rfq-threads");
  assert.equal(
    internalInbox.unread,
    1,
    "Only selected agency conversation is read",
  );
  assert.equal(
    ship.db
      .prepare("SELECT read_at FROM ship_messages WHERE id=?")
      .get("TEST_ONLY_B_SELF").read_at,
    null,
  );
  await request(
    adminChat + "&beforeId=TEST_ONLY_B_SELF",
    "GET",
    undefined,
    "admin",
    404,
  );
  await request(
    "/messages?context=rfq&contextId=" + rfqs[0].id + "&view=chat",
    "GET",
    undefined,
    "admin",
    404,
  );
  await request(
    "/messages",
    "POST",
    {
      context: "rfq",
      contextId: rfqs[1].id,
      agencyId: "agency-b",
      body: "TEST ONLY invalid pair",
    },
    "admin",
    403,
  );
  const afterAdminRead = fingerprint();

  let inbox = await request(
    "/messages/rfq-threads?pageSize=5",
    "GET",
    undefined,
    "agency",
  );
  assert.equal(inbox.total, 12);
  assert.equal(inbox.totalPages, 3);
  assert.equal(inbox.threads.length, 5);
  assert.equal(inbox.unread, 1);
  assert.equal(inbox.latestIncoming.id, "TEST_ONLY_A");
  assert.equal(inbox.threads[0].contextId, rfqs[0].id);
  assert.equal(inbox.threads[0].unread, 1);
  assert(!JSON.stringify(inbox).includes("TEST_ONLY_RIVAL"));
  assert(!JSON.stringify(inbox).includes("TEST ONLY BODY"));
  assert(!Object.hasOwn(inbox.threads[0], "customer"));
  assert.equal(
    (
      await request(
        "/messages/rfq-threads?q=" + encodeURIComponent("%_"),
        "GET",
        undefined,
        "agency",
      )
    ).total,
    1,
    "Search wildcards are literal",
  );
  assert.equal(
    (
      await request(
        "/messages/rfq-threads?page=Infinity&pageSize=2.5",
        "GET",
        undefined,
        "agency",
      )
    ).page,
    1,
  );
  assert.equal(
    (
      await request(
        "/messages/rfq-threads?page=3&pageSize=5",
        "GET",
        undefined,
        "agency",
      )
    ).threads.length,
    2,
  );
  assert.equal(
    fingerprint(),
    afterAdminRead,
    "Listing/search/poll must not mark read",
  );
  const docsInbox = await request(
    "/messages/rfq-threads",
    "GET",
    undefined,
    "docs",
  );
  assert.equal(docsInbox.unread, 1);
  const own = "/messages?context=rfq&contextId=" + rfqs[0].id + "&view=chat";
  let chat = await request(own, "GET", undefined, "agency");
  assert.equal(chat.messages.length, 2);
  assert.equal(chat.hasMore, false);
  assert(!JSON.stringify(chat).includes("RIVAL"));
  assert(!JSON.stringify(chat).includes("DELETED"));
  inbox = await request("/messages/rfq-threads", "GET", undefined, "agency");
  assert.equal(inbox.unread, 0);
  assert.equal(
    inbox.latestIncoming.id,
    "TEST_ONLY_A",
    "Reading does not fake a new incoming event",
  );
  assert.equal(
    ship.db
      .prepare("SELECT read_at FROM ship_messages WHERE id=?")
      .get("TEST_ONLY_RIVAL").read_at,
    null,
  );
  assert.equal(
    ship.db
      .prepare("SELECT read_at FROM ship_messages WHERE id=?")
      .get("TEST_ONLY_DELETED").read_at,
    null,
  );
  await request(
    own + "&beforeId=TEST_ONLY_RIVAL",
    "GET",
    undefined,
    "agency",
    404,
  );
  await request(
    "/messages?context=rfq&contextId=" + rfqs[12].id + "&view=chat",
    "GET",
    undefined,
    "agency",
    403,
  );
  await request(
    "/messages",
    "POST",
    { context: "rfq", contextId: rfqs[12].id, body: "TEST ONLY no access" },
    "agency",
    403,
  );
  for (let i = 0; i < 205; i++)
    insert(
      "TEST_ONLY_PAGE_" + String(i).padStart(3, "0"),
      rfqs[1].id,
      "agency-test",
      "internal",
      "2028-02-01T00:00:00.000Z",
    );
  const paged = "/messages?context=rfq&contextId=" + rfqs[1].id + "&view=chat";
  const first = await request(paged, "GET", undefined, "agency");
  assert.equal(first.messages.length, 100);
  assert.equal(first.hasMore, true);
  assert.equal(first.messages[0].id, "TEST_ONLY_PAGE_105");
  assert.equal(
    (await request("/messages/rfq-threads", "GET", undefined, "agency")).unread,
    105,
    "Only displayed page is read",
  );
  const second = await request(
    paged + "&beforeId=" + first.messages[0].id,
    "GET",
    undefined,
    "agency",
  );
  const third = await request(
    paged + "&beforeId=" + second.messages[0].id,
    "GET",
    undefined,
    "agency",
  );
  assert.equal(third.messages.length, 5);
  assert.equal(third.hasMore, false);
  assert.equal(
    new Set(
      [...first.messages, ...second.messages, ...third.messages].map(
        (m) => m.id,
      ),
    ).size,
    205,
    "Stable same-timestamp pagination",
  );
  assert.equal(
    (await request("/messages/rfq-threads", "GET", undefined, "agency")).unread,
    0,
  );
  await request(
    "/messages",
    "POST",
    {
      context: "rfq",
      contextId: rfqs[0].id,
      body: "TEST ONLY outgoing <script>text</script>",
    },
    "agency",
    201,
  );
  const readInternal = await request(
    "/messages?context=rfq&contextId=" + rfqs[0].id + "&agencyId=agency-test",
    "GET",
    undefined,
    "admin",
  );
  assert(
    readInternal.messages.some(
      (m) => m.body === "TEST ONLY outgoing <script>text</script>",
    ),
  );
  await request(
    "/messages",
    "POST",
    {
      context: "rfq",
      contextId: rfqs[0].id,
      agencyId: "agency-test",
      body: "TEST ONLY incoming reply",
    },
    "admin",
    201,
  );
  assert.equal(
    (await request("/messages/rfq-threads", "GET", undefined, "agency")).unread,
    1,
  );
  const internalBeforeRevoke = (await request("/messages/internal-rfq-threads"))
    .total;
  // Assignment revocation immediately removes all associated data and access.
  ship.db
    .prepare("DELETE FROM ship_rfq_agencies WHERE rfq_id=? AND agency_id=?")
    .run(rfqs[0].id, "agency-test");
  inbox = await request("/messages/rfq-threads", "GET", undefined, "agency");
  assert.equal(inbox.total, 11);
  assert.equal(inbox.unread, 0);
  await request(own, "GET", undefined, "agency", 403);
  assert.equal(
    (await request("/messages/internal-rfq-threads")).total,
    internalBeforeRevoke - 1,
  );
  await request(adminChat, "GET", undefined, "admin", 403);
  const rival = await request(
    "/messages/rfq-threads",
    "GET",
    undefined,
    "agencyB",
  );
  assert.equal(rival.total, 2);
  assert.equal(rival.unread, 2);
  ship.db
    .prepare("UPDATE ship_rfqs SET deleted_at=? WHERE id=?")
    .run(now, rfqs[12].id);
  assert.equal(
    (await request("/messages/rfq-threads", "GET", undefined, "agencyB"))
      .unread,
    1,
  );
  console.log(
    "PASS TEST ONLY isolated RFQ messenger: auth/agency isolation, assigned empty threads, literal search/pagination, read-only inbox/unread/latestIncoming, own/deleted/rival/unassigned exclusion, newest100/backwards cursor205 unique messages and only-visible read receipts, admin-only inbox, per-agency + RFQ pair identity/read isolation, admin/agency thread interoperability, send/reply, revoked/deleted RFQ fail closed. No real records, external calls or SMTP. MySQL runtime not tested.",
  );
} finally {
  if (server) await new Promise((r) => server.close(r));
  for (const store of [main, ship]) store?.db.close();
  fs.rmSync(root, { recursive: true, force: true });
}
