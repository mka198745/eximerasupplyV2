/** TEST ONLY localhost admin/agency RFQ chat fixtures. Ship APIs intercepted;
 * real local admin login only for /wxm shell. No real message/RFQ/operation writes. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const base = process.env.SMOKE_BASE_URL || "http://localhost:3000";
assert(
  ["localhost", "127.0.0.1"].includes(new URL(base).hostname),
  "Local test only",
);
assert(process.env.SMOKE_ADMIN_PASSWORD, "Set local admin test password");
const require = createRequire(
  process.env.SMOKE_BROWSER_PACKAGE_JSON ||
    "/tmp/inspection-browser/package.json",
);
const pw = await import(require.resolve("playwright-core"));
const { default: chromium } = await import(
  require.resolve("@sparticuz/chromium")
);
const browser = await (pw.default || pw).chromium.launch({
  executablePath: await chromium.executablePath(),
  args: chromium.args,
  headless: true,
});
try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
  });
  const loginResponse = await context.request.post(
    base + "/api/storage/login",
    {
      headers: { "X-WXM-Request": "1" },
      data: { username: "admin", password: process.env.SMOKE_ADMIN_PASSWORD },
    },
  );
  assert.equal(loginResponse.status(), 200);
  const login = await loginResponse.json();
  await context.addInitScript((token) => {
    localStorage.setItem("eximera_auth_token", token);
    window.__TEST_ONLY_TONES = 0;
    window.AudioContext = class {
      state = "suspended";
      currentTime = 0;
      destination = {};
      async resume() {
        this.state = "running";
      }
      async close() {
        this.state = "closed";
      }
      createOscillator() {
        return {
          frequency: { setValueAtTime() {} },
          connect() {},
          disconnect() {},
          start() {
            window.__TEST_ONLY_TONES++;
          },
          stop() {
            this.onended?.();
          },
        };
      }
      createGain() {
        return {
          gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
          connect() {},
          disconnect() {},
        };
      }
    };
  }, login.token);
  const admin = await context.newPage(),
    agency = await context.newPage(),
    errors = [],
    writes = [],
    unexpected = [];
  for (const page of [admin, agency]) {
    page.on("pageerror", (error) => errors.push(error.message));
    await page.clock.install();
  }
  const rfq = "TEST_ONLY_SHARED_RFQ";
  const targets = [
    {
      contextId: rfq,
      refNo: "TEST_ONLY_RFQ_1",
      title: "TEST ONLY shared request",
      agencyId: "TEST_ONLY_A",
      agencyName: "TEST ONLY Agency A",
    },
    {
      contextId: rfq,
      refNo: "TEST_ONLY_RFQ_1",
      title: "TEST ONLY shared request",
      agencyId: "TEST_ONLY_B",
      agencyName: "TEST ONLY Agency B",
    },
  ];
  const histories = {
    TEST_ONLY_A: [
      {
        id: "TEST_ONLY_INITIAL_A",
        fromSide: "agency",
        author: "TEST ONLY A",
        body: "TEST ONLY initial A <img src=x onerror=alert(1)>",
        createdAt: "2028-01-01T00:00:00.000Z",
        read: false,
      },
    ],
    TEST_ONLY_B: [
      {
        id: "TEST_ONLY_INITIAL_B",
        fromSide: "agency",
        author: "TEST ONLY B",
        body: "TEST ONLY private B",
        createdAt: "2028-01-01T00:01:00.000Z",
        read: false,
      },
    ],
  };
  let failSend = false,
    deny = false,
    inboxError = false,
    sequence = 0;
  const json = (route, data, status = 200) =>
    route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(data),
    });
  await context.route("**/api/shipagency/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname.replace("/api/shipagency", ""),
      internal = req.frame().page() === admin;
    const ownSide = internal ? "internal" : "agency";
    if (path === "/me")
      return json(route, {
        internal,
        user: {
          id: "TEST_ONLY_USER",
          username: "TEST_ONLY_USER",
          role: internal ? "admin" : "ship_agency_admin",
          roleLabel: "TEST ONLY",
        },
        agencyId: internal ? null : "TEST_ONLY_A",
        agencyName: "TEST ONLY Agency A",
      });
    if (path === "/dashboard")
      return json(route, {
        stats: {},
        upcoming: [],
        recentRfqs: [],
        recentOps: [],
      });
    if (path === "/notifications")
      return json(route, { notifications: [], unread: 0 });
    if (
      path === "/messages/internal-rfq-threads" ||
      path === "/messages/rfq-threads"
    ) {
      if (internal && inboxError)
        return json(route, { error: "TEST ONLY inbox unavailable" }, 503);
      const visible = internal ? targets : targets.slice(0, 1),
        q = url.searchParams.get("q") || "";
      const incoming = visible
        .flatMap((t) =>
          histories[t.agencyId].filter((m) => m.fromSide !== ownSide),
        )
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      return json(route, {
        threads: visible
          .filter((t) => (t.agencyName + " " + t.refNo).includes(q))
          .map((t) => ({
            contextId: t.contextId,
            refNo: t.refNo,
            title: t.title,
            ...(internal
              ? { agencyId: t.agencyId, agencyName: t.agencyName }
              : {}),
            unread: histories[t.agencyId].filter(
              (m) => m.fromSide !== ownSide && !m.read,
            ).length,
          })),
        unread: incoming.filter((m) => !m.read).length,
        latestIncoming: incoming[0]
          ? { id: incoming[0].id, createdAt: incoming[0].createdAt }
          : null,
        totalPages: 1,
      });
    }
    if (path === "/messages") {
      if (req.method() === "POST") {
        const data = req.postDataJSON();
        writes.push({ internal, ...data });
        if (failSend && internal)
          return json(route, { error: "TEST ONLY send failed" }, 400);
        assert.equal(data.contextId, rfq);
        assert.equal(data.context, "rfq");
        if (internal)
          assert(["TEST_ONLY_A", "TEST_ONLY_B"].includes(data.agencyId));
        else assert.equal(data.agencyId, undefined);
        const id = internal ? data.agencyId : "TEST_ONLY_A";
        const message = {
          id: "TEST_ONLY_SENT_" + ++sequence,
          fromSide: ownSide,
          author: internal ? "TEST ONLY ADMIN" : "TEST ONLY A",
          body: data.body,
          createdAt: `2028-02-${String(sequence).padStart(2, "0")}T00:00:00.000Z`,
          read: false,
        };
        histories[id].push(message);
        return json(route, { id: message.id, ok: true }, 201);
      }
      const id = internal ? url.searchParams.get("agencyId") : "TEST_ONLY_A";
      if (internal) assert(id, "Admin requests must explicitly select agency");
      assert.equal(url.searchParams.get("view"), "chat");
      if (deny && internal)
        return json(route, { error: "TEST ONLY assignment revoked" }, 403);
      assert.equal(url.searchParams.get("contextId"), rfq);
      histories[id]
        .filter((m) => m.fromSide !== ownSide)
        .forEach((m) => (m.read = true));
      return json(route, { messages: histories[id], hasMore: false });
    }
    if (path === "/rfqs")
      return json(route, { rfqs: [], total: 0, totalPages: 1 });
    unexpected.push(req.method() + " " + path);
    return json(route, { error: "TEST ONLY unexpected API" }, 403);
  });
  await admin.goto(base + "/wxm");
  await admin
    .getByRole("button", { name: "Gemi Acentesi", exact: false })
    .click();
  await admin
    .getByRole("heading", {
      name: "Acente Ağı · RFQ · Operasyonlar",
      exact: true,
    })
    .waitFor();
  const headerButton = admin.getByRole("button", {
    name: "Mesajlar",
    exact: true,
  });
  const notificationButton = admin.getByTitle("Bildirimler", { exact: true });
  const boxes = await Promise.all([
    headerButton.boundingBox(),
    notificationButton.boundingBox(),
  ]);
  assert(
    boxes[0].x + boxes[0].width <= boxes[1].x,
    "Message button left of Notifications",
  );
  await headerButton.locator('span[aria-label="2 okunmamış mesaj"]').waitFor();
  await headerButton.click();
  const inbox = admin.getByRole("dialog", {
    name: "RFQ mesaj kutusu",
    exact: true,
  });
  const choose = (name) =>
    inbox.getByRole("button", { name: new RegExp(name) });
  await choose("TEST ONLY Agency A").waitFor();
  await choose("TEST ONLY Agency B").waitFor();
  await inbox.getByRole("button", { name: "Sesi aç", exact: true }).click();
  assert.equal(await admin.evaluate(() => window.__TEST_ONLY_TONES), 0);
  await choose("TEST ONLY Agency A").click();
  const chat = admin.getByRole("dialog", {
    name: "RFQ sohbeti: TEST ONLY Agency A · TEST_ONLY_RFQ_1",
    exact: true,
  });
  const text = chat.getByRole("textbox", { name: "Mesajınız", exact: true });
  await chat
    .getByRole("log")
    .getByText(histories.TEST_ONLY_A[0].body, { exact: true })
    .waitFor();
  await headerButton.locator('span[aria-label="1 okunmamış mesaj"]').waitFor();
  assert.equal(
    await chat.getByText("TEST ONLY private B", { exact: true }).count(),
    0,
  );
  assert.equal(await chat.locator("img,script").count(), 0);
  assert.equal(
    await chat.evaluate((el) => el.parentElement === document.body),
    true,
    "Portal escapes clipped admin hero",
  );
  await text.fill("TEST ONLY draft A");
  await chat
    .getByRole("button", { name: "Sohbet listesine dön", exact: true })
    .click();
  await choose("TEST ONLY Agency B").click();
  const chatB = admin.getByRole("dialog", {
    name: "RFQ sohbeti: TEST ONLY Agency B · TEST_ONLY_RFQ_1",
    exact: true,
  });
  await chatB.getByText("TEST ONLY private B", { exact: true }).waitFor();
  assert.equal(
    await chatB.getByRole("textbox").inputValue(),
    "",
    "Same RFQ, different agency draft remains empty",
  );
  await chatB.getByRole("textbox").fill("TEST ONLY draft B");
  await chatB
    .getByRole("button", { name: "Sohbet listesine dön", exact: true })
    .click();
  await choose("TEST ONLY Agency A").click();
  await text.waitFor();
  assert.equal(await text.inputValue(), "TEST ONLY draft A");
  failSend = true;
  await chat
    .getByRole("button", { name: "Mesajı gönder", exact: true })
    .click();
  await chat.getByText("TEST ONLY send failed", { exact: true }).waitFor();
  assert.equal(await text.inputValue(), "TEST ONLY draft A");
  failSend = false;
  await text.press("Enter");
  await chat
    .getByRole("log")
    .getByText("TEST ONLY draft A", { exact: true })
    .waitFor();
  assert.equal(writes.at(-1).agencyId, "TEST_ONLY_A");
  await agency.goto(base + "/gemiacentesi");
  await agency
    .getByRole("heading", { name: "Acente Dashboard", exact: true })
    .waitFor();
  await agency
    .locator("header")
    .getByRole("button", { name: "Mesajlar", exact: true })
    .click();
  const agencyInbox = agency.getByRole("dialog", {
    name: "RFQ mesaj kutusu",
    exact: true,
  });
  await agencyInbox.getByRole("button", { name: /TEST_ONLY_RFQ_1/ }).click();
  const agencyChat = agency.getByRole("dialog", {
    name: "RFQ sohbeti: TEST_ONLY_RFQ_1",
    exact: true,
  });
  await agencyChat
    .getByRole("log")
    .getByText("TEST ONLY draft A", { exact: true })
    .waitFor();
  assert.equal(
    await agencyChat.getByText("TEST ONLY private B", { exact: true }).count(),
    0,
  );
  await agencyChat
    .getByRole("textbox", { name: "Mesajınız", exact: true })
    .fill("TEST ONLY agency reply");
  await agencyChat
    .getByRole("button", { name: "Mesajı gönder", exact: true })
    .click();
  await agencyChat
    .getByRole("log")
    .getByText("TEST ONLY agency reply", { exact: true })
    .waitFor();
  await admin.clock.fastForward(11000);
  await chat
    .getByRole("log")
    .getByText("TEST ONLY agency reply", { exact: true })
    .waitFor();
  await admin.waitForFunction(() => window.__TEST_ONLY_TONES === 1);
  await admin.clock.fastForward(11000);
  assert.equal(
    await admin.evaluate(() => window.__TEST_ONLY_TONES),
    1,
    "Incoming reply sounds once; own outgoing message does not sound",
  );
  await chat
    .getByRole("button", { name: "Sohbeti küçült", exact: true })
    .click();
  await admin
    .getByRole("button", {
      name: "Sohbeti aç: TEST ONLY Agency A · TEST_ONLY_RFQ_1",
      exact: true,
    })
    .click();
  await text.waitFor();
  await text.press("Escape");
  assert.equal(
    await headerButton.evaluate((el) => el === document.activeElement),
    true,
  );
  for (const width of [1440, 768, 390]) {
    await admin.setViewportSize({ width, height: 800 });
    await headerButton.scrollIntoViewIfNeeded();
    const b = await headerButton.boundingBox(),
      n = await notificationButton.boundingBox();
    assert(
      b && n && b.x >= 0 && b.x + b.width <= width && b.x + b.width <= n.x,
      "Header fit/order " + width,
    );
    await headerButton.click();
    await inbox.waitFor();
    let bounds = await inbox.boundingBox();
    assert(
      bounds && bounds.x >= 0 && bounds.x + bounds.width <= width,
      "Inbox fit " + width,
    );
    await choose("TEST ONLY Agency A").click();
    await text.waitFor();
    bounds = await chat.boundingBox();
    assert(
      bounds &&
        bounds.x >= 0 &&
        bounds.x + bounds.width <= width &&
        bounds.height <= 800,
      "Chat fit " + width,
    );
    assert.equal(
      await chat.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return el.contains(
          document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2),
        );
      }),
      true,
      "Chat not clipped/covered " + width,
    );
    await text.press("Escape");
  }
  await headerButton.click();
  await inbox
    .getByRole("textbox", { name: "Sohbet ara", exact: true })
    .fill("Agency B");
  await admin.clock.fastForward(300);
  await choose("TEST ONLY Agency B").waitFor();
  assert.equal(await choose("TEST ONLY Agency A").count(), 0);
  await inbox
    .getByRole("textbox", { name: "Sohbet ara", exact: true })
    .fill("");
  await admin.clock.fastForward(300);
  await choose("TEST ONLY Agency A").click();
  await text.waitFor();
  deny = true;
  await admin.clock.fastForward(11000);
  await chat
    .getByText("TEST ONLY assignment revoked", { exact: false })
    .waitFor();
  assert.equal(await text.isDisabled(), true);
  assert.equal(
    await chat.getByText("TEST ONLY agency reply", { exact: true }).count(),
    0,
  );
  await chat
    .getByRole("button", { name: "Sohbeti kapat", exact: true })
    .click();
  inboxError = true;
  await headerButton.click();
  await inbox
    .getByText("TEST ONLY inbox unavailable", { exact: false })
    .waitFor();
  inboxError = false;
  await inbox
    .getByRole("button", { name: "Yeniden dene", exact: true })
    .click();
  await choose("TEST ONLY Agency A").waitFor();
  assert.deepEqual(errors, []);
  assert.deepEqual(unexpected, []);
  assert.equal(
    writes.length,
    3,
    "Only explicit admin failed/successful send and agency reply",
  );
  console.log(
    "PASS TEST ONLY admin/agency integrated messenger: left-of-Notifications placement, shared RFQ/agency threads, per-agency histories/drafts on same RFQ, explicit agencyId on admin reads/writes, two-way send/poll/reply, own/initial sound suppressed and incoming sound once, XSS-safe text, retry/draft retention, minimize/Escape focus, body portal not clipped by hero, 1440/768/390 fit/order/hit-test, search and revoked/failed access fail closed. 0 JS errors or unexpected ship APIs/writes. WebAudio mocked; no real ship data changed.",
  );
  await context.close();
} finally {
  await browser.close();
}
