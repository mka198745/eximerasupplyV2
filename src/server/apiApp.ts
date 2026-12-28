/**
 * EXIMERA — Express API uygulaması (Next.js için ortak).
 *
 * Tüm /api/* ve /php/* route'ları burada tanımlanır. Next.js App Router,
 * `app/api/[...path]/route.ts` catch-all handler ile bu uygulamayı
 * bridge ederek tüm Express API'lerini Next.js üzerinden servis eder.
 *
 * Standalone çalışma için `server.ts` bu modülden import eder.
 */

import express, { type Express, type Request, type Response, type NextFunction } from "express";
import path from "path";
import fs from "fs";
import { randomUUID } from "node:crypto";
import { getMainStore, getWxmStore, getPortalStore, getShipStore, getInsuranceStore, getInspectionStore } from "./database";
import { storageRouter, requireAdmin, adminSession, cookie } from "./storageRouter";
import { portalRouter } from "./portalRouter";
import { shipRouter } from "./shipRouter";
import { insuranceRouter } from "./insuranceRouter";
import { inspectionRouter } from "./inspectionRouter";
import { createWorkPortalRouter } from "./workPortalRouter";
import { apiV1Router } from "../api/v1/router";
import {
  analyzeTheme,
  generateCode,
  applySecurityFix,
  chatReply,
  ensureKnowledgeSeeded,
} from "./ruleEngine";
import { nextQuestion } from "../kahve/lib/assistant-flow";
import { smtpStatus } from "./mailer";
import {
  EMAIL_RE,
  buildReference,
  str,
  strArray,
  strOrNull,
  strRecord,
  type FieldErrors,
} from "../kahve/lib/validation";

export function createApiApp(): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req,res,next)=>{res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive');next();});
  app.use('/api/inspection',(_req,res,next)=>{res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive');next();},express.json({limit:'1mb'}));
  app.use(express.json({ limit: "20mb" }));

  // ── Veritabanı & bilgi havuzu başlat ──────────────────────────────
  getMainStore(); getWxmStore(); getPortalStore(); getShipStore(); getInsuranceStore(); getInspectionStore();
  void ensureKnowledgeSeeded();

  // ── Router mount'lar ───────────────────────────────────────────────
  app.use("/api/storage", storageRouter);
  app.use("/api/producer", createWorkPortalRouter("uretici"));
  app.use("/api/service", createWorkPortalRouter("hizmet"));
  app.use("/api/shipagency", shipRouter);
  app.use("/api/insurance", insuranceRouter);
  app.use("/api/inspection", inspectionRouter);
  app.use("/api/portal", portalRouter);
  app.use("/api/v1", apiV1Router);

  // ── Workspace dosya okuma/yazma (admin) ──────────────────────────
  function readDirRecursive(dirPath: string): { [key: string]: string } {
    const result: { [key: string]: string } = {};
    function scan(currentPath: string, relativePath: string = "") {
      if (!fs.existsSync(currentPath)) return;
      const stats = fs.statSync(currentPath);
      if (stats.isDirectory()) {
        const files = fs.readdirSync(currentPath);
        for (const file of files) {
          if (["node_modules", ".git", "dist", "data", ".cache", ".env"].includes(file) || (file.startsWith(".env.") && file !== ".env.example")) continue;
          scan(path.join(currentPath, file), relativePath ? `${relativePath}/${file}` : file);
        }
      } else {
        const ext = path.extname(currentPath).toLowerCase();
        const binaryExtensions = [".png", ".jpg", ".jpeg", ".gif", ".ico", ".zip", ".mo", ".pdf", ".woff", ".woff2", ".ttf", ".sqlite", ".sqlite-wal", ".sqlite-shm", ".db"];
        if (binaryExtensions.includes(ext)) return;
        try { result[relativePath] = fs.readFileSync(currentPath, "utf-8"); } catch (err) { /* ignore */ }
      }
    }
    scan(dirPath);
    return result;
  }

  app.get("/api/workspace-files", requireAdmin, async (req: Request, res: Response) => {
    try {
      const themeDir = path.join(process.cwd(), "eximera-nexus");
      const pluginsDir = path.join(process.cwd(), "plugins");
      res.json({ themeFiles: readDirRecursive(themeDir), pluginFiles: readDirRecursive(pluginsDir) });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to load workspace files." });
    }
  });

  app.post("/api/save-file", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { filepath, fileType, content } = req.body;
      if (!filepath || content === undefined) { res.status(400).json({ error: "filepath and content are required." }); return; }
      const rootDir = fileType === "plugin" ? "plugins" : "eximera-nexus";
      const fullPath = path.join(process.cwd(), rootDir, filepath);
      const parentDir = path.dirname(fullPath);
      if (!fs.existsSync(parentDir)) fs.mkdirSync(parentDir, { recursive: true });
      fs.writeFileSync(fullPath, content, "utf-8");
      res.json({ success: true, message: `File saved successfully at ${filepath}` });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to save file." });
    }
  });

  // ── Blog store yardımcı ───────────────────────────────────────────
  async function readBlogStore(): Promise<{ posts: any[]; categories: any[]; tags: any[]; comments: any[] }> {
    const db = getWxmStore();
    return {
      posts: await db.json("wxm_blog_posts", []),
      categories: await db.json("wxm_blog_categories", []),
      tags: await db.json("wxm_blog_tags", []),
      comments: await db.json("wxm_blog_comments", []),
    };
  }
  async function writeBlogStore(store: { posts: any[]; categories: any[]; tags: any[]; comments: any[] }) {
    const db = getWxmStore();
    await db.transaction(async () => {
      for (const [key, value] of Object.entries(store)) db.put("wxm_blog_" + key, JSON.stringify(value));
    });
  }

  // ── PHP Blog REST uyumluluk adresi (tam CRUD) ───────────────────
  app.all("/php/api.php", async (req: Request, res: Response) => {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    const action = (req.query.action || req.body?.action || "get_posts") as string;
    const administrator = adminSession(req);
    const readActions = ["get_posts", "get_post_by_slug", "get_categories", "get_tags", "get_comments"];
    if (!readActions.includes(action)) {
      if (!administrator) { res.status(401).json({ error: "Yönetici oturumu gerekli." }); return; }
      if (req.method !== "POST" || req.headers['x-wxm-request'] !== '1') { res.status(403).json({ error: "Yazma isteği doğrulanamadı." }); return; }
    }
    const store = await readBlogStore();
    if (!administrator) {
      store.posts = store.posts.filter((p: any) => p.status === 'published');
      store.comments = store.comments.filter((c: any) => c.status === 'approved').map(({ authorEmail, ...c }: any) => c);
    }

    // 1. Get Posts
    if (action === "get_posts") {
      const statusFilter = (req.query.status as string) || "published";
      const categoryFilter = req.query.category as string;
      const searchFilter = ((req.query.search as string) || "").toLowerCase().trim();
      let filtered = [...store.posts];
      if (statusFilter !== "all") filtered = filtered.filter((p: any) => (p.status || "published") === statusFilter);
      if (categoryFilter && categoryFilter !== "all") filtered = filtered.filter((p: any) => (p.category && p.category.toLowerCase() === categoryFilter.toLowerCase()) || (p.category_name && p.category_name.toLowerCase() === categoryFilter.toLowerCase()));
      if (searchFilter) filtered = filtered.filter((p: any) => (p.title && p.title.toLowerCase().includes(searchFilter)) || (p.excerpt && p.excerpt.toLowerCase().includes(searchFilter)) || (p.content && p.content.toLowerCase().includes(searchFilter)) || (Array.isArray(p.tags) && p.tags.some((t: string) => t.toLowerCase().includes(searchFilter))));
      const mapped = filtered.map((p: any) => {
        const matchedCat = store.categories.find((c: any) => c.name.toLowerCase() === (p.category || "").toLowerCase());
        return {
          id: p.id, title: p.title, slug: p.slug, excerpt: p.excerpt || "", content: p.content || "",
          category_id: matchedCat?.id || p.category_id || 1,
          category_name: p.category || matchedCat?.name || "Quality Control",
          category: p.category || matchedCat?.name || "Quality Control",
          category_color: matchedCat?.color || p.category_color || "bg-blue-500/10 text-blue-400 border-blue-500/20",
          author: p.author || "Selim Arslan",
          author_role: p.authorRole || p.author_role || "Chief Quality Officer",
          authorRole: p.authorRole || p.author_role || "Chief Quality Officer",
          author_avatar: p.authorAvatar || p.author_avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=200",
          featured_image: p.featuredImage || p.featured_image || "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=1200",
          featuredImage: p.featuredImage || p.featured_image || "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?auto=format&fit=crop&q=80&w=1200",
          status: p.status || "published", featured: Boolean(p.featured),
          views: Number(p.views) || 0, likes: Number(p.likes) || 0,
          read_time: p.readTime || p.read_time || "5 min", readTime: p.readTime || p.read_time || "5 min",
          tags: Array.isArray(p.tags) ? p.tags : [],
          created_at: p.publishedAt ? `${p.publishedAt} 10:00:00` : (p.created_at || "2026-01-15 10:00:00"),
          publishedAt: p.publishedAt || "2026-01-15", updatedAt: p.updatedAt || p.publishedAt || "2026-01-15",
          seoTitle: p.seoTitle || p.title, seoDescription: p.seoDescription || p.excerpt,
          seoKeywords: p.seoKeywords || "", emoji: p.emoji || "📝"
        };
      });
      return res.json({ success: true, count: mapped.length, data: mapped });
    }

    // 2. Get Single Post By Slug
    if (action === "get_post_by_slug") {
      const slug = (req.query.slug || req.body?.slug || "") as string;
      const post = store.posts.find((p: any) => p.slug === slug || String(p.id) === slug);
      if (!post) { return res.status(404).json({ success: false, message: "Yazı bulunamadı." }); }
      const postComments = store.comments.filter((c: any) => c.postId === post.id && c.status === "approved");
      const matchedCat = store.categories.find((c: any) => c.name.toLowerCase() === (post.category || "").toLowerCase());
      return res.json({ success: true, data: { ...post, category_name: post.category || matchedCat?.name || "Quality Control", category_color: matchedCat?.color || "bg-blue-500/10 text-blue-400", comments: postComments } });
    }

    // 3. Get Categories
    if (action === "get_categories") {
      const mappedCategories = store.categories.map((c: any) => {
        const count = store.posts.filter((p: any) => (p.category || "").toLowerCase() === c.name.toLowerCase() && p.status !== "trash").length;
        return { ...c, post_count: count, postCount: count };
      });
      return res.json({ success: true, data: mappedCategories });
    }

    // 4. Get Tags
    if (action === "get_tags") {
      const mappedTags = store.tags.map((t: any) => {
        const count = store.posts.filter((p: any) => Array.isArray(p.tags) && p.tags.some((tag: string) => tag.toLowerCase() === t.name.toLowerCase())).length;
        return { ...t, post_count: count, postCount: count };
      });
      return res.json({ success: true, data: mappedTags });
    }

    // 5. Get Comments
    if (action === "get_comments") {
      const postId = req.query.post_id as string;
      let list = [...store.comments];
      if (postId) list = list.filter((c: any) => c.postId === postId);
      return res.json({ success: true, data: list });
    }

    // 6. Save or Update Post
    if (action === "save_post") {
      const postData = req.body?.post || req.body;
      if (!postData || !postData.title) return res.status(400).json({ success: false, message: "Geçersiz yazı verisi." });
      const postId = postData.id || `post-${Date.now()}`;
      const existingIndex = store.posts.findIndex((p: any) => p.id === postId || (postData.slug && p.slug === postData.slug));
      const updatedPost = { ...postData, id: postId, title: postData.title, slug: postData.slug || postData.title.toLowerCase().replace(/[^a-z0-9]+/g, "-"), updatedAt: new Date().toISOString().split("T")[0] };
      if (existingIndex >= 0) store.posts[existingIndex] = { ...store.posts[existingIndex], ...updatedPost };
      else store.posts.unshift(updatedPost);
      await writeBlogStore(store);
      return res.json({ success: true, message: "Yazı başarıyla kaydedildi.", data: updatedPost });
    }

    // 7. Delete Post
    if (action === "delete_post") {
      const postId = req.query.id || req.body?.id;
      const permanent = req.query.permanent === "true" || req.body?.permanent === true;
      if (!postId) return res.status(400).json({ success: false, message: "Yazı ID belirtilmedi." });
      if (permanent) store.posts = store.posts.filter((p: any) => p.id !== postId && String(p.id) !== String(postId));
      else store.posts = store.posts.map((p: any) => p.id === postId || String(p.id) === String(postId) ? { ...p, status: "trash" } : p);
      await writeBlogStore(store);
      return res.json({ success: true, message: permanent ? "Yazı kalıcı olarak silindi." : "Yazı çöpe taşındı." });
    }

    // 8. Save Category
    if (action === "save_category") {
      const catData = req.body?.category || req.body;
      if (!catData || !catData.name) return res.status(400).json({ success: false, message: "Kategori adı gerekli." });
      const catId = catData.id || `cat-${Date.now()}`;
      const idx = store.categories.findIndex((c: any) => c.id === catId || c.slug === catData.slug);
      const newCat = { id: catId, name: catData.name, slug: catData.slug || catData.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), description: catData.description || "", color: catData.color || "bg-blue-500/10 text-blue-400 border-blue-500/20", icon: catData.icon || "📁", postCount: Number(catData.postCount) || 0 };
      if (idx >= 0) store.categories[idx] = newCat; else store.categories.push(newCat);
      await writeBlogStore(store);
      return res.json({ success: true, message: "Kategori kaydedildi.", data: newCat });
    }

    // 9. Delete Category
    if (action === "delete_category") {
      const catId = req.query.id || req.body?.id;
      store.categories = store.categories.filter((c: any) => c.id !== catId && String(c.id) !== String(catId));
      await writeBlogStore(store);
      return res.json({ success: true, message: "Kategori silindi." });
    }

    // 10. Save / Delete Tag
    if (action === "save_tag") {
      const tagData = req.body?.tag || req.body;
      if (!tagData || !tagData.name) return res.status(400).json({ success: false, message: "Etiket adı gerekli." });
      const tagId = tagData.id || `tag-${Date.now()}`;
      const idx = store.tags.findIndex((t: any) => t.id === tagId || t.name.toLowerCase() === tagData.name.toLowerCase());
      const newTag = { id: tagId, name: tagData.name, slug: tagData.slug || tagData.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), postCount: Number(tagData.postCount) || 0 };
      if (idx >= 0) store.tags[idx] = newTag; else store.tags.push(newTag);
      await writeBlogStore(store);
      return res.json({ success: true, message: "Etiket kaydedildi.", data: newTag });
    }
    if (action === "delete_tag") {
      const tagId = req.query.id || req.body?.id;
      store.tags = store.tags.filter((t: any) => t.id !== tagId && String(t.id) !== String(tagId));
      await writeBlogStore(store);
      return res.json({ success: true, message: "Etiket silindi." });
    }

    // 11. Add / Moderate Comment
    if (action === "add_comment" || action === "save_comment") {
      const commData = req.body?.comment || req.body;
      if (!commData) return res.status(400).json({ success: false, message: "Yorum verisi eksik." });
      const commId = commData.id || `comm-${Date.now()}`;
      const idx = store.comments.findIndex((c: any) => c.id === commId);
      if (idx >= 0) store.comments[idx] = { ...store.comments[idx], ...commData };
      else store.comments.unshift({ id: commId, postId: commData.postId || commData.post_id || "post-1", postTitle: commData.postTitle || commData.post_title || "Genel", authorName: commData.authorName || commData.author_name || "Ziyaretçi", authorEmail: commData.authorEmail || commData.author_email || "", content: commData.content || "", createdAt: new Date().toISOString().replace("T", " ").substring(0, 16), status: commData.status || "pending", likes: 0 });
      await writeBlogStore(store);
      return res.json({ success: true, message: "Yorum kaydedildi." });
    }

    // 12. Sync All Blog State
    if (action === "sync_all") {
      const payload = req.body;
      if (Array.isArray(payload.posts)) store.posts = payload.posts;
      if (Array.isArray(payload.categories)) store.categories = payload.categories;
      if (Array.isArray(payload.tags)) store.tags = payload.tags;
      if (Array.isArray(payload.comments)) store.comments = payload.comments;
      await writeBlogStore(store);
      return res.json({ success: true, message: "Tüm blog verisi başarıyla senkronize edildi." });
    }

    return res.json({ success: true, action, message: "WXM Persistent PHP REST API Endpoint Aktif ve Çalışıyor", timestamp: new Date().toISOString() });
  });

  app.get('/php/WXM_PHP_Blog_CMS_Paketi.zip', (_req: Request, res: Response) => res.status(410).json({ error: 'MySQL/PHP paketi kaldırıldı. Sistem Node.js ve SQLite kullanıyor.' }));
  app.get('/php/blog.php', (_req: Request, res: Response) => res.redirect(308, '/blog'));
  app.all('/php/install_blog.php', (_req: Request, res: Response) => res.status(410).json({ error: 'Kurulum sihirbazı kaldırıldı. SQLite sunucu başlangıcında hazırlanır.' }));

  // ── Kahve store yardımcı ──────────────────────────────────────────
  interface CoffeeStore { rfqRequests: any[]; sampleRequests: any[]; assistantBriefs: any[]; contactMessages: any[] }
  async function readCoffeeStore(): Promise<CoffeeStore> {
    const db = getMainStore();
    return {
      rfqRequests: await db.records('coffee:rfqRequests'),
      sampleRequests: await db.records('coffee:sampleRequests'),
      assistantBriefs: await db.records('coffee:assistantBriefs'),
      contactMessages: await db.records('coffee:contactMessages'),
    };
  }
  async function writeCoffeeStore(store: CoffeeStore) {
    const db = getMainStore();
    await db.transaction(async () => {
      for (const [collection, items] of Object.entries(store)) {
        const existing = new Set((await db.records('coffee:' + collection)).map((r: any) => r.reference));
        for (const item of items) if (!existing.has(item.reference)) await db.addRecord('coffee:' + collection, item);
      }
    });
  }

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true, service: "EXIMERA Supply Chain", database: process.env.DB_ENGINE === "mysql" ? "MySQL" : "SQLite", smtp: smtpStatus(), timestamp: new Date().toISOString() });
  });

  app.post("/api/rfq", async (req: Request, res: Response) => {
    try {
      const data = (req.body ?? {}) as Record<string, unknown>;
      const errors: FieldErrors = {};
      const companyName = str(data.companyName, 200)!;
      const companyType = str(data.companyType, 120)!;
      const contactName = str(data.contactName, 120)!;
      const email = str(data.email, 200)!;
      if (!EMAIL_RE.test(email)) errors.email = "Geçerli bir e-posta adresi girin.";
      const country = strOrNull(data.country, 120);
      const productName = str(data.productName, 200)!;
      const productForm = str(data.productForm, 120)!;
      const quantity = Number(data.quantity);
      if (!Number.isFinite(quantity) || quantity <= 0) errors.quantity = "Quantity geçerli bir sayı olmalı.";
      const unit = strOrNull(data.unit, 60) || "kg";
      const targetPrice = strOrNull(data.targetPrice, 60);
      const originPreference = strOrNull(data.originPreference, 200);
      const application = strOrNull(data.application, 200);
      const certification = strOrNull(data.certification, 200);
      const deliveryCountry = strOrNull(data.deliveryCountry, 120);
      const deliveryPoint = strOrNull(data.deliveryPoint, 200);
      const incoterms = strOrNull(data.incoterms, 60);
      const timeframe = strOrNull(data.timeframe, 120);
      const notes = strOrNull(data.notes, 5000);

      if (Object.keys(errors).length) { res.status(400).json({ ok: false, errors }); return; }

      const reference = buildReference("RFQ");
      const entry = {
        reference, companyName, companyType, contactName, email, country,
        productName, productForm, quantity, unit, targetPrice,
        originPreference, application, certification,
        deliveryCountry, deliveryPoint, incoterms, timeframe, notes,
        status: "new", submittedAt: new Date().toISOString(),
      };
      await writeCoffeeStore({ ...await readCoffeeStore(), rfqRequests: [entry, ...(await readCoffeeStore()).rfqRequests] });
      res.json({ ok: true, reference, message: "Talebiniz kaydedildi. Tedarikçi onayı sonrası değerlendirilecektir." });
    } catch (err: any) {
      res.status(500).json({ ok: false, message: err.message || "Kayıt başarısız." });
    }
  });

  app.post("/api/sample-request", async (req: Request, res: Response) => {
    try {
      const data = (req.body ?? {}) as Record<string, unknown>;
      const errors: FieldErrors = {};
      const companyName = str(data.companyName, 200)!;
      const contactName = str(data.contactName, 120)!;
      const email = str(data.email, 200)!;
      if (!EMAIL_RE.test(email)) errors.email = "Geçerli bir e-posta adresi girin.";
      const productName = str(data.productName, 200)!;
      const notes = strOrNull(data.notes, 5000);
      if (Object.keys(errors).length) { res.status(400).json({ ok: false, errors }); return; }
      const reference = buildReference("SAMPLE");
      await writeCoffeeStore({ ...await readCoffeeStore(), sampleRequests: [{ reference, companyName, contactName, email, productName, notes, status: "new", submittedAt: new Date().toISOString() }, ...(await readCoffeeStore()).sampleRequests] });
      res.json({ ok: true, reference, message: "Numune talebiniz kaydedildi." });
    } catch (err: any) {
      res.status(500).json({ ok: false, message: err.message || "Kayıt başarısız." });
    }
  });

  app.post("/api/assistant", async (req: Request, res: Response) => {
    const data = (req.body ?? {}) as Record<string, unknown>;
    const answers = strRecord(data.answers);
    const finalize = data.finalize === true;
    if (!finalize) {
      const q = nextQuestion(answers);
      res.json({ ok: true, mode: "rule-based", aiIntegration: false, question: q ? { key: q.key, question: q.question, options: q.options ?? null, free: !!q.free, placeholder: q.placeholder ?? null } : null, completed: q === null });
      return;
    }
    const reference = buildReference("RFQ");
    const brief = { reference, answers, submittedAt: new Date().toISOString() };
    await writeCoffeeStore({ ...await readCoffeeStore(), assistantBriefs: [brief, ...(await readCoffeeStore()).assistantBriefs] });
    res.json({ ok: true, reference, message: "Görüşmeniz kaydedildi. Tedarikçi onayı sonrası değerlendirilecektir." });
  });

  app.post("/api/contact", async (req: Request, res: Response) => {
    try {
      const data = (req.body ?? {}) as Record<string, unknown>;
      const name = str(data.name, 120)!;
      const email = str(data.email, 200)!;
      const subject = str(data.subject, 200)!;
      const message = str(data.message, 5000)!;
      if (!EMAIL_RE.test(email)) { res.status(400).json({ ok: false, errors: { email: "Geçerli bir e-posta adresi girin." } }); return; }
      const reference = buildReference("MSG");
      await writeCoffeeStore({ ...await readCoffeeStore(), contactMessages: [{ reference, name, email, subject, message, status: "new", submittedAt: new Date().toISOString() }, ...(await readCoffeeStore()).contactMessages] });
      res.json({ ok: true, reference, message: "İletişim mesajınız kaydedildi." });
    } catch (err: any) {
      res.status(500).json({ ok: false, message: err.message || "Kayıt başarısız." });
    }
  });

  app.get("/api/download-system-pdf", (_req: Request, res: Response) => {
    const pdfPath = path.join(process.cwd(), "dist", "Sistem_Teknoloji_ve_Mimali_Raporu.pdf");
    if (fs.existsSync(pdfPath)) {
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", "attachment; filename=eximera-system-report.pdf");
      fs.createReadStream(pdfPath).pipe(res);
    } else {
      res.status(404).json({ error: "PDF rehber dosyası bulunamadı." });
    }
  });

  app.get("/api/download-setup-guide-pdf", (_req: Request, res: Response) => {
    const pdfPath = path.join(process.cwd(), "dist", "WXM_Veritabani_ve_Hosting_Kurulum_Rehberi.pdf");
    if (fs.existsSync(pdfPath)) {
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", "attachment; filename=eximera-setup-guide.pdf");
      fs.createReadStream(pdfPath).pipe(res);
    } else {
      res.status(404).json({ error: "PDF rehber dosyası bulunamadı." });
    }
  });

  app.all(['/api/db/test-connection', '/api/db/create-database', '/api/db/execute-query'], requireAdmin, (_req: Request, res: Response) => res.status(410).json({ error: 'Sistem SQLite kullanıyor. /api/storage/database endpointini kullanın.' }));

  // ── Kural tabanlı yapay zekâ endpoint'leri (LLM'siz) ───────────────
  app.post("/api/gemini/analyze-theme", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { files } = req.body;
      if (!files || typeof files !== "object") { res.status(400).json({ error: "Dosya listesi sağlanmadı." }); return; }
      res.json(analyzeTheme(files));
    } catch (error: any) {
      console.error("Error in analyze-theme:", error);
      res.status(500).json({ error: error.message || "Tema analizi başarısız." });
    }
  });

  app.post("/api/gemini/generate-code", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { prompt, currentFile, files, plugins, type } = req.body;
      if (!prompt || typeof prompt !== "string") { res.status(400).json({ error: "İstek (prompt) zorunlu." }); return; }
      res.json(generateCode(prompt, currentFile, files, plugins));
    } catch (error: any) {
      console.error("Error in generate-code:", error);
      res.status(500).json({ error: error.message || "Kod üretilemedi." });
    }
  });

  app.post("/api/gemini/apply-security-fix", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { finding, files, plugins } = req.body;
      if (!finding || typeof finding !== "object") { res.status(400).json({ error: "Bulgu (finding) zorunlu." }); return; }
      res.json(applySecurityFix(finding, files || {}, plugins || {}));
    } catch (error: any) {
      console.error("Error in apply-security-fix:", error);
      res.status(500).json({ error: error.message || "Güvenlik düzeltisi uygulanamadı." });
    }
  });

  app.post("/api/gemini/chat", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { messages } = req.body;
      if (!messages || !Array.isArray(messages)) { res.status(400).json({ error: "Geçersiz mesaj listesi." }); return; }
      res.json({ reply: chatReply(messages) });
    } catch (error: any) {
      console.error("Error in chat:", error);
      res.status(500).json({ error: error.message || "Sohbet yanıtı üretilemedi." });
    }
  });

  // ── ZIP dışa aktarma ─────────────────────────────────────────────
  app.post("/api/export-zip", requireAdmin, async (req: Request, res: Response) => {
    try {
      const { files, plugins, themeName } = req.body;
      if (!files || typeof files !== "object") { res.status(400).json({ error: "Invalid files map." }); return; }
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      const themeFolderSlug = (themeName || "my-wp-theme").toLowerCase().trim().replace(/[^a-z0-9_-]/g, "-");
      const hasPlugins = plugins && Object.keys(plugins).length > 0;
      if (hasPlugins) {
        const wpContent = zip.folder("wp-content");
        const themeFolder = wpContent?.folder("themes")?.folder(themeFolderSlug);
        const pluginsFolder = wpContent?.folder("plugins");
        if (!themeFolder) throw new Error("Could not create theme directory inside ZIP.");
        for (const [filename, content] of Object.entries(files)) themeFolder.file(filename, content as string);
        for (const [filepath, content] of Object.entries(plugins || {})) pluginsFolder?.file(filepath, content as string);
      } else {
        const themeFolder = zip.folder(themeFolderSlug);
        if (!themeFolder) throw new Error("Could not create theme directory inside ZIP.");
        for (const [filename, content] of Object.entries(files)) themeFolder.file(filename, content as string);
      }
      const contentBuffer = await zip.generateAsync({ type: "nodebuffer" });
      const zipName = hasPlugins ? `${themeFolderSlug}-with-plugins.zip` : `${themeFolderSlug}.zip`;
      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", `attachment; filename=${zipName}`);
      res.send(contentBuffer);
    } catch (error: any) {
      console.error("Error exporting zip:", error);
      res.status(500).json({ error: error.message || "Failed to generate zip download." });
    }
  });

  app.use((error:any,req:Request,res:Response,next:import('express').NextFunction)=>{
    if(!req.path.startsWith('/api/inspection'))return next(error);
    const status=error?.type==='entity.too.large'?413:error?.type==='entity.parse.failed'?400:500;
    if(status===500)console.error('[inspection] Beklenmeyen API hatası');
    if(!res.headersSent)res.status(status).json({error:status===413?'JSON gövde sınırı 1 MiB.':status===400?'Geçersiz JSON.':'İşlem tamamlanamadı.'});
  });
  return app;
}
