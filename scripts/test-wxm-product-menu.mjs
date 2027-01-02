/** TEST ONLY: isolated real WXM editor; in-memory callbacks, no API or database access. */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createServer } from "node:http";
import { readdir, readFile } from "node:fs/promises";
import { build } from "esbuild";
import { visibleProductNavigationItems } from "../src/shared/productNavigation.ts";
import { DEFAULT_PRODUCT_SUBMENU_ITEMS } from "../src/wxm/data/defaultConfig.ts";
const normalized = visibleProductNavigationItems([
  ...DEFAULT_PRODUCT_SUBMENU_ITEMS,
  { ...DEFAULT_PRODUCT_SUBMENU_ITEMS[1] },
]);
assert.equal(normalized.length, DEFAULT_PRODUCT_SUBMENU_ITEMS.length);
assert(
  !visibleProductNavigationItems(
    DEFAULT_PRODUCT_SUBMENU_ITEMS.map((item) => ({ ...item, active: false })),
  ).length,
);
assert(
  visibleProductNavigationItems(
    DEFAULT_PRODUCT_SUBMENU_ITEMS.filter((item) => item.id !== "sec-kahve"),
  ).some((item) => item.href === "/kahve"),
);
const bundle = await build({
  stdin: {
    contents: `
import React,{useState} from 'react';import {createRoot} from 'react-dom/client';
import {HeaderFooterBuilderView} from './src/wxm/views/HeaderFooterBuilderView';
import {DEFAULT_HEADER,DEFAULT_FOOTER} from './src/wxm/data/defaultConfig';
function Test(){const [header,setHeader]=useState({...DEFAULT_HEADER,showOurProducts:true,showPortalButtons:true});return <HeaderFooterBuilderView initialTab="productSubmenu" header={header} footer={DEFAULT_FOOTER} media={[]} onUpdateHeader={update=>{window.testWrites=(window.testWrites||0)+1;setHeader(old=>({...old,...update}));}} onUpdateFooter={()=>{}} onNavigateToIconLibrary={()=>{window.iconLibraryOpened=true}}/>}
createRoot(document.getElementById('root')).render(<Test/>);`,
    resolveDir: process.cwd(),
    loader: "tsx",
  },
  bundle: true,
  write: false,
  format: "iife",
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
});
const cssFiles = (await readdir(".next/static/chunks")).filter((name) =>
  name.endsWith(".css"),
);
const css = (
  await Promise.all(
    cssFiles.map((name) => readFile(".next/static/chunks/" + name, "utf8")),
  )
).join("\n");
const server = createServer((req, res) => {
  if (req.url === "/bundle.js") {
    res.setHeader("Content-Type", "text/javascript");
    res.end(bundle.outputFiles[0].contents);
  } else if (req.url === "/style.css") {
    res.setHeader("Content-Type", "text/css");
    res.end(css);
  } else {
    res.setHeader("Content-Type", "text/html");
    res.end(
      '<!doctype html><html data-theme="light"><head><link rel="stylesheet" href="/style.css"></head><body><div id="root"></div><script src="/bundle.js"></script></body></html>',
    );
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const require = createRequire(
  process.env.SMOKE_BROWSER_PACKAGE_JSON ||
    "/tmp/inspection-browser/package.json",
);
const { chromium: pw } = require("playwright-core");
const { default: chromium } = await import(
  require.resolve("@sparticuz/chromium")
);
const browser = await pw.launch({
  executablePath: await chromium.executablePath(),
  args: chromium.args,
  headless: true,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1100 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/api/**", (route) => {
    throw new Error(
      "Isolated editor must never call APIs: " + route.request().url(),
    );
  });
  await page.goto(`http://127.0.0.1:${server.address().port}`);
  await page.locator("[data-product-submenu-editor]").waitFor();
  const preview = page.frameLocator(
    'iframe[title="Ürünlerimiz mega menü önizlemesi"]',
  );
  await preview.locator('[data-product-navigation="desktop"]').waitFor();
  const rows = page.locator("[data-submenu-item]");
  assert.equal(await rows.count(), DEFAULT_PRODUCT_SUBMENU_ITEMS.length);
  for (const item of DEFAULT_PRODUCT_SUBMENU_ITEMS.slice(-5)) {
    const addedRow = page.locator(`[data-submenu-item="${item.id}"]`);
    assert.equal(
      await addedRow.getByLabel("Türkçe Başlık", { exact: true }).inputValue(),
      item.labelTr,
    );
    assert.equal(await preview.locator(`a[href="${item.href}"]`).count(), 1);
    await addedRow.getByTitle("Sekmeyi Pasife Al").click();
    assert.equal(await preview.locator(`a[href="${item.href}"]`).count(), 0);
    await addedRow.getByTitle("Sekmeyi Aktife Al").click();
    await preview.locator(`a[href="${item.href}"]`).waitFor();
  }
  const id = await rows.nth(1).getAttribute("data-submenu-item");
  const row = page.locator(`[data-submenu-item="${id}"]`);
  const href = await row.getByLabel("Bağlantı", { exact: true }).inputValue();
  const card = () => preview.locator(`a[href="${href}"]`);
  await card().waitFor();
  await row.getByTitle("Sekmeyi Pasife Al").click();
  assert.equal(await card().count(), 0);
  await row.getByTitle("Sekmeyi Aktife Al").click();
  await card().waitFor();
  await row
    .getByLabel("Türkçe Başlık", { exact: true })
    .fill("TEST ONLY sektör");
  await row
    .getByLabel("Türkçe Açıklama", { exact: true })
    .fill("TEST ONLY Türkçe açıklama");
  await row
    .getByLabel("İngilizce Açıklama", { exact: true })
    .fill("TEST ONLY English description");
  await row
    .getByLabel("İngilizce Başlık", { exact: true })
    .fill("TEST ONLY sector");
  await row.getByLabel("Rozet", { exact: true }).fill("TEST ONLY");
  await card()
    .getByText("TEST ONLY Türkçe açıklama", { exact: true })
    .waitFor();
  const before = await page.evaluate(() => window.testWrites);
  await card().click();
  assert.equal(await page.evaluate(() => window.testWrites), before);
  assert(page.url().endsWith("/"));
  await row
    .getByLabel("Mega Menü İkonu", { exact: true })
    .selectOption("custom");
  await card().locator('[data-product-icon="custom"]').waitFor();
  await row.getByLabel("Mega Menü İkonu", { exact: true }).selectOption("auto");
  await card().locator('[data-product-icon="auto"]').waitFor();
  await page.getByLabel("Önizleme dilini değiştir", { exact: true }).click();
  await card()
    .getByText("TEST ONLY English description", { exact: true })
    .waitFor();
  await page.getByLabel("Önizleme temasını değiştir", { exact: true }).click();
  assert.equal(
    await preview.locator("html").getAttribute("data-theme"),
    "light",
  );
  await page.getByRole("button", { name: "Mobil", exact: true }).click();
  await preview.locator('[data-product-navigation="mobile"]').waitFor();
  await row.getByTitle("Aşağı Taşı", { exact: true }).click();
  assert.equal(await rows.nth(2).getAttribute("data-submenu-item"), id);
  await row.getByTitle("Yukarı Taşı", { exact: true }).click();
  assert.equal(await rows.nth(1).getAttribute("data-submenu-item"), id);
  await page
    .getByLabel("Yeni Türkçe Başlık", { exact: true })
    .fill("TEST ONLY yeni");
  await page.getByLabel("Yeni Bağlantı", { exact: true }).fill("/test-only");
  await page
    .getByLabel("Yeni İngilizce Açıklama", { exact: true })
    .fill("TEST ONLY new English");
  await page
    .getByRole("button", { name: "Alt Sekmeyi Ekle", exact: true })
    .click();
  assert.equal(await rows.count(), DEFAULT_PRODUCT_SUBMENU_ITEMS.length + 1);
  await preview.locator('a[href="/test-only"]').waitFor();
  await rows.last().getByTitle("Bu Alt Sekmeyi Sil").click();
  assert.equal(await rows.count(), DEFAULT_PRODUCT_SUBMENU_ITEMS.length);
  await page.getByRole("button", { name: "Sıfırla", exact: true }).click();
  await page
    .getByRole("button", { name: "Evet, Sıfırla", exact: true })
    .click();
  await preview
    .getByText("TEST ONLY sector", { exact: true })
    .waitFor({ state: "detached" });
  assert.equal(await rows.count(), DEFAULT_PRODUCT_SUBMENU_ITEMS.length);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: "/tmp/wxm-product-menu-mobile.png",
    fullPage: true,
  });
  assert(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
    "Editor must not overflow the page",
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS WXM editor: active/passive, bilingual fields, icons, ordering, add/delete/reset, safe preview, themes, mobile, no APIs.",
  );
} finally {
  await browser.close();
  await new Promise((resolve) => server.close(resolve));
}
