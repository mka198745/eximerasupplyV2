/** TEST ONLY localhost intercepted RFQ chat. No real sessions/messages or external audio. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const base = process.env.SMOKE_BASE_URL || "http://localhost:3000";
assert(
  ["localhost", "127.0.0.1"].includes(new URL(base).hostname),
  "Local test only",
);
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
  await context.addInitScript(() => {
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
  });
  const page = await context.newPage(),
    errors = [],
    writes = [],
    unexpected = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.install();
  const rfq = {
    id: "TEST_ONLY_RFQ_A",
    rfqNo: "TEST_ONLY_RFQ_A",
    title: "TEST ONLY RFQ A",
    priority: "normal",
    opType: "export_port_agency",
    direction: "export",
    currency: "USD",
    deadline: null,
    description: null,
    status: "sent",
    vessel: {},
    port: {},
    cargo: {},
    routing: {},
    services: [],
    attachmentsNote: null,
    documents: [],
    myQuote: null,
  };
  const targetB = {
    contextId: "TEST_ONLY_RFQ_B",
    refNo: "TEST_ONLY_RFQ_B",
    title: "TEST ONLY RFQ B",
    unread: 0,
  };
  const threads = [
    { contextId: rfq.id, refNo: rfq.rfqNo, title: rfq.title, unread: 1 },
    targetB,
  ];
  const history = {
    [rfq.id]: [
      {
        id: "TEST_ONLY_1",
        fromSide: "internal",
        author: "TEST ONLY EXIMERA",
        body: "TEST ONLY initial <img src=x onerror=alert(1)>",
        createdAt: "2028-01-01T00:00:00.000Z",
      },
    ],
    [targetB.contextId]: [],
  };
  let latest = { id: "TEST_ONLY_1", createdAt: "2028-01-01T00:00:00.000Z" },
    failSend = false,
    denied = false,
    inboxError = false,
    olderLoaded = false;
  const json = (route, data, status = 200) =>
    route.fulfill({
      status,
      contentType: "application/json",
      body: JSON.stringify(data),
    });
  await page.route("**/api/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname;
    if (path === "/api/shipagency/me")
      return json(route, {
        user: {
          id: "TEST_ONLY_USER",
          username: "TEST_ONLY_USER",
          role: "ship_agency_admin",
          roleLabel: "TEST ONLY",
        },
        internal: false,
        agencyId: "TEST_ONLY_AGENCY",
        agencyName: "TEST ONLY Agency",
      });
    if (path === "/api/shipagency/dashboard")
      return json(route, { stats: {}, upcoming: [], recentRfqs: [] });
    if (path === "/api/shipagency/notifications")
      return json(route, { notifications: [], unread: 0 });
    if (path === "/api/shipagency/rfqs")
      return json(route, { rfqs: [rfq], total: 1, totalPages: 1 });
    if (path === "/api/shipagency/rfqs/" + rfq.id) return json(route, rfq);
    if (path === "/api/shipagency/messages/rfq-threads") {
      if (inboxError)
        return json(route, { error: "TEST ONLY inbox unavailable" }, 503);
      const q = url.searchParams.get("q") || "";
      return json(route, {
        threads: threads.filter((t) => !q || t.refNo.includes(q)),
        unread: threads.reduce((n, t) => n + t.unread, 0),
        latestIncoming: latest,
        totalPages: 1,
      });
    }
    if (path === "/api/shipagency/messages") {
      if (req.method() === "POST") {
        const data = req.postDataJSON();
        writes.push(data);
        if (failSend)
          return json(route, { error: "TEST ONLY send failed" }, 400);
        history[data.contextId].push({
          id: "TEST_ONLY_SENT_" + writes.length,
          fromSide: "agency",
          author: "TEST ONLY USER",
          body: data.body,
          createdAt: "2028-01-02T00:00:00.000Z",
        });
        return json(
          route,
          { ok: true, id: "TEST_ONLY_SENT_" + writes.length },
          201,
        );
      }
      assert.equal(url.searchParams.get("view"), "chat");
      const id = url.searchParams.get("contextId");
      if (denied)
        return json(route, { error: "TEST ONLY assignment revoked" }, 403);
      threads.find((t) => t.contextId === id).unread = 0;
      if (url.searchParams.has("beforeId")) {
        olderLoaded = true;
        return json(route, {
          messages: [
            {
              id: "TEST_ONLY_OLD",
              fromSide: "internal",
              author: "TEST ONLY",
              body: "TEST ONLY older message",
              createdAt: "2027-01-01T00:00:00.000Z",
            },
          ],
          hasMore: false,
        });
      }
      return json(route, {
        messages: history[id],
        hasMore: id === rfq.id && !olderLoaded,
      });
    }
    unexpected.push(req.method() + " " + path);
    return json(route, { error: "TEST ONLY unexpected API" }, 403);
  });
  await page.goto(base + "/gemiacentesi");
  await page
    .getByRole("heading", { name: "Acente Dashboard", exact: true })
    .waitFor();
  const header = page.locator("header"),
    button = header.getByRole("button", { name: "Mesajlar", exact: true });
  await page
    .getByRole("button", { name: "RFQ Talepleri", exact: true })
    .click();
  await page.getByText(rfq.rfqNo, { exact: true }).click();
  await page
    .getByRole("region", { name: "EXIMERA Talep Bilgileri", exact: true })
    .waitFor();
  assert.equal(
    await page.getByRole("main").getByText("Mesajlar", { exact: true }).count(),
    0,
    "RFQ inline card removed",
  );
  assert.equal(
    await page
      .getByRole("main")
      .locator('input[placeholder="mesaj yazın…"]')
      .count(),
    0,
  );
  await button.click();
  const inbox = page.getByRole("dialog", {
    name: "RFQ mesaj kutusu",
    exact: true,
  });
  await inbox.waitFor();
  await inbox.getByRole("button", { name: "Sesi aç", exact: true }).click();
  await inbox
    .getByRole("button", { name: "Sesi kapat", exact: true })
    .waitFor();
  assert.equal(
    await page.evaluate(() => window.__TEST_ONLY_TONES),
    0,
    "No initial/historical sound",
  );
  await inbox
    .getByRole("button", { name: "Bu RFQ için yaz: " + rfq.rfqNo, exact: true })
    .click();
  const chat = page.getByRole("dialog", {
    name: "RFQ sohbeti: " + rfq.rfqNo,
    exact: true,
  });
  const input = chat.getByRole("textbox", { name: "Mesajınız", exact: true });
  await chat.getByText(history[rfq.id][0].body, { exact: true }).waitFor();
  assert.equal(
    await chat.locator("img,script").count(),
    0,
    "Messages render as safe text",
  );
  await chat
    .getByRole("button", { name: "Önceki mesajları yükle", exact: true })
    .click();
  await chat.getByText("TEST ONLY older message", { exact: true }).waitFor();
  assert.equal(await input.getAttribute("maxlength"), "3000");
  await input.fill("TEST ONLY draft A");
  await chat
    .getByRole("button", { name: "Sohbeti küçült", exact: true })
    .click();
  assert.equal(await chat.count(), 0);
  await page
    .getByRole("button", { name: "Sohbeti aç: " + rfq.rfqNo, exact: true })
    .click();
  await input.waitFor();
  assert.equal(await input.inputValue(), "TEST ONLY draft A");
  await chat
    .getByRole("button", { name: "Sohbet listesine dön", exact: true })
    .click();
  await inbox.getByRole("button", { name: new RegExp(targetB.refNo) }).click();
  const chatB = page.getByRole("dialog", {
    name: "RFQ sohbeti: " + targetB.refNo,
    exact: true,
  });
  await chatB
    .getByText("Henüz mesaj yok. EXIMERA'ya yazabilirsiniz.", { exact: true })
    .waitFor();
  assert.equal(
    await chatB.getByRole("textbox").inputValue(),
    "",
    "Drafts stay per RFQ",
  );
  await chatB.getByRole("textbox").fill("TEST ONLY draft B");
  await chatB
    .getByRole("button", { name: "Sohbet listesine dön", exact: true })
    .click();
  await inbox
    .getByRole("button", { name: "Bu RFQ için yaz: " + rfq.rfqNo, exact: true })
    .click();
  await input.waitFor();
  assert.equal(await input.inputValue(), "TEST ONLY draft A");
  failSend = true;
  await chat
    .getByRole("button", { name: "Mesajı gönder", exact: true })
    .click();
  await chat.getByText("TEST ONLY send failed", { exact: true }).waitFor();
  assert.equal(
    await input.inputValue(),
    "TEST ONLY draft A",
    "Failed send preserves draft",
  );
  failSend = false;
  await input.press("Enter");
  await chat
    .getByRole("log")
    .getByText("TEST ONLY draft A", { exact: true })
    .waitFor();
  assert.equal(writes.at(-1).contextId, rfq.id);
  assert.equal(writes.at(-1).context, "rfq");
  assert.equal(await input.inputValue(), "");
  const count = writes.length;
  await input.fill("TEST ONLY line");
  await input.press("Shift+Enter");
  assert.equal(writes.length, count, "Shift+Enter does not send");
  assert((await input.inputValue()).includes("\n"));
  latest = { id: "TEST_ONLY_NEW", createdAt: "2028-01-03T00:00:00.000Z" };
  history[rfq.id].push({
    id: latest.id,
    fromSide: "internal",
    author: "TEST ONLY EXIMERA",
    body: "TEST ONLY live reply",
    createdAt: latest.createdAt,
  });
  threads[0].unread = 1;
  await page.clock.fastForward(11000);
  await chat.getByText("TEST ONLY live reply", { exact: true }).waitFor();
  await page.waitForFunction(() => window.__TEST_ONLY_TONES === 1);
  assert.equal(
    await page.evaluate(() => window.__TEST_ONLY_TONES),
    1,
    "One incoming sound",
  );
  await page.clock.fastForward(11000);
  assert.equal(
    await page.evaluate(() => window.__TEST_ONLY_TONES),
    1,
    "Repeated polling does not replay sound",
  );
  await button.click();
  await inbox.getByRole("button", { name: "Sesi kapat", exact: true }).click();
  await inbox
    .getByRole("button", { name: "Mesaj kutusunu kapat", exact: true })
    .click();
  latest = { id: "TEST_ONLY_MUTED", createdAt: "2028-01-04T00:00:00.000Z" };
  await page.clock.fastForward(11000);
  assert.equal(
    await page.evaluate(() => window.__TEST_ONLY_TONES),
    1,
    "Mute stops new sound",
  );
  await chat
    .getByRole("button", { name: "Sohbeti kapat", exact: true })
    .click();
  assert.equal(
    await button.evaluate((el) => el === document.activeElement),
    true,
    "Close restores header focus",
  );
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 800 });
    await button.click();
    await inbox.waitFor();
    let b = await inbox.boundingBox();
    assert(b && b.x >= 0 && b.x + b.width <= width, "Inbox fits " + width);
    await inbox
      .getByRole("button", {
        name: "Bu RFQ için yaz: " + rfq.rfqNo,
        exact: true,
      })
      .click();
    await input.waitFor();
    b = await chat.boundingBox();
    assert(
      b && b.x >= 0 && b.x + b.width <= width && b.height <= 800,
      "Chat fits " + width,
    );
    await input.press("Escape");
    assert.equal(await chat.count(), 0);
  }
  await button.click();
  await inbox
    .getByRole("textbox", { name: "Sohbet ara", exact: true })
    .fill("NOT_FOUND");
  await page.clock.fastForward(300);
  await inbox
    .getByText("Atanmış RFQ sohbeti bulunamadı.", { exact: true })
    .waitFor();
  await inbox
    .getByRole("textbox", { name: "Sohbet ara", exact: true })
    .fill("");
  await page.clock.fastForward(300);
  await inbox
    .getByRole("button", { name: "Bu RFQ için yaz: " + rfq.rfqNo, exact: true })
    .click();
  await input.waitFor();
  denied = true;
  await page.clock.fastForward(11000);
  await chat
    .getByText("TEST ONLY assignment revoked", { exact: false })
    .waitFor();
  assert.equal(await input.isDisabled(), true);
  assert.equal(
    await chat.getByText("TEST ONLY live reply", { exact: true }).count(),
    0,
    "Denied thread clears prior content",
  );
  await chat
    .getByRole("button", { name: "Sohbeti kapat", exact: true })
    .click();
  inboxError = true;
  await button.click();
  await inbox
    .getByText("TEST ONLY inbox unavailable", { exact: false })
    .waitFor();
  inboxError = false;
  await inbox
    .getByRole("button", { name: "Yeniden dene", exact: true })
    .click();
  await inbox
    .getByRole("button", { name: new RegExp(targetB.refNo) })
    .waitFor();
  assert.deepEqual(errors, []);
  assert.deepEqual(unexpected, []);
  assert.equal(writes.length, 2, "Only explicit send retry writes messages");
  await context.close();
  console.log(
    "PASS TEST ONLY header RFQ messenger: inline card removed, current RFQ shortcut, inbox/search/empty/error/retry, floating bubbles and safe text, per-RFQ drafts, minimize/restore/close/Escape focus, pagination, send/retry/Enter/Shift+Enter, newest reply polling and no duplicate/initial/own sound, mute, 1440/768/390 containment, revoked access clears/disables conversation; no JS errors or unexpected writes/APIs. WebAudio mocked; physical audio/manual browser permission remains manual QA.",
  );
} finally {
  await browser.close();
}
