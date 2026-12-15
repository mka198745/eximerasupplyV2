/**
 * P1.8 — Üretici Portalı AI Asistanları: 8 rol-odaklı asistan (LLM'siz, kural
 * tabanlı). Alıcı portalındaki portalAssistant.ts ile aynı mimari:
 *   • Şirket izolasyonu — her sorgu company_id ile parametreli
 *   • "Uydurma yok" prensibi — veri yoksa açıkça söyler, tahmin üretmez
 *   • DB-backed kurallar — admin yönetimli ai_rules tablosu önce denenir
 *   • Onay kapılı aksiyonlar — engine mutasyon YAPMAZ; yalnız öneri döner,
 *     aksiyon kullanıcı onayıyla gerçek uçlara/forms'a yönlenir
 */

import { getWorkStore } from './database';

// ---------------------------------------------------------------------------
// 8 asistan tanımı
// ---------------------------------------------------------------------------

export interface ManufacturerAssistantAction {
  label: string;
  action: 'nav' | 'api';
  target?: string;            // nav: panel bölümü id | api: uç yolu (apiBase)
  method?: string;            // api: HTTP metodu
  body?: Record<string, unknown>;
  confirm?: string;           // api: onay sorusu (onay kapısı)
}

export interface ManufacturerAssistantDef {
  id: string;
  moduleId: string | null;    // RBAC modülü (null = tüm üretici kullanıcıları)
  name: string;
  description: string;
  greeting: string;
  suggestions: string[];
}

export const MANUFACTURER_ASSISTANTS: ManufacturerAssistantDef[] = [
  {
    id: 'orders', moduleId: 'orders',
    name: 'Sipariş & Üretim Asistanı',
    description: 'EXM-PO siparişleri, üretim aşamaları ve gecikmeler',
    greeting: 'Sipariş & Üretim asistanındayım. Sipariş numarası yazabilirsiniz (örn. EXM-PO-2026-0001) veya "siparişlerim" diye sorabilirsiniz.',
    suggestions: ['Siparişlerim', 'Geciken siparişlerim', 'EXM-PO-2026-0001 aşamaları'],
  },
  {
    id: 'quality', moduleId: 'quality',
    name: 'Kalite Asistanı',
    description: 'QC kayıtları, NCR/uygunsuzluklar, paketleme ve çıkış onayı',
    greeting: 'Kalite asistanındayım. "açık NCR" diye sorabilir, kalite kayıtları ve paketleme durumunu öğrenebilirsiniz.',
    suggestions: ['Açık NCR var mı?', 'Kalite kayıtlarım', 'Paketleme bekleyen siparişler'],
  },
  {
    id: 'finance', moduleId: 'finance',
    name: 'Finans Asistanı',
    description: 'EXM-INV faturalar, ödemeler ve açık bakiye',
    greeting: 'Finans asistanındayım. "Bakiyem ne kadar?" diye sorabilir veya fatura numarası yazabilirsiniz (örn. EXM-INV-2026-0001).',
    suggestions: ['Bakiyem ne kadar?', 'Faturalarım', 'Son ödemelerim'],
  },
  {
    id: 'rfq', moduleId: 'rfq',
    name: 'Teklif Asistanı',
    description: 'Atanan RFQ talepleri ve teklif durumları',
    greeting: 'Teklif asistanındayım. "Tekliflerim" diye sorabilir veya RFQ numarası yazabilirsiniz (örn. EXM-RFQ-2026-0001).',
    suggestions: ['Tekliflerim', 'Açık RFQ taleplerim', 'EXM-RFQ-2026-0001 durumu'],
  },
  {
    id: 'capacity', moduleId: 'capacity',
    name: 'Kapasite & Sevkiyat Asistanı',
    description: 'Kapasite planları, paketleme kayıtları ve sevkiyat hazırlığı',
    greeting: 'Kapasite & Sevkiyat asistanındayım. "Kapasite planlarım" veya "sevkiyata hazırlananlar" diye sorabilirsiniz.',
    suggestions: ['Kapasite planlarım', 'Sevkiyata hazırlanan siparişler', 'Etiket kesilecek siparişler'],
  },
  {
    id: 'documents', moduleId: 'documents',
    name: 'Belge & Sertifika Asistanı',
    description: 'Belge arşivi ve sertifika geçerlilik uyarıları',
    greeting: 'Belge & Sertifika asistanındayım. "Sertifikalarımın durumu" veya "belgelerim" diye sorabilirsiniz.',
    suggestions: ['Sertifikalarımın durumu', 'Belgelerim kaç adet?', 'Yaklaşan sertifika bitişleri'],
  },
  {
    id: 'onboarding', moduleId: 'profile',
    name: 'Kurulum & Denetim Asistanı',
    description: '10 adımlı onboarding durumu ve fabrika denetimi',
    greeting: 'Kurulum & Denetim asistanındayım. "Onboarding durumum" veya "denetim puanım" diye sorabilirsiniz.',
    suggestions: ['Onboarding durumum', 'Eksik adımlarım', 'Denetim puanım'],
  },
  {
    id: 'general', moduleId: null,
    name: 'Portal Bilgi Asistanı',
    description: 'Portal kullanımı ve genel sorular (ortak bilgi havuzu)',
    greeting: 'Portal Bilgi asistanındayım. Portal kullanımıyla ilgili sorularınızı yanıtlarım.',
    suggestions: ['Siparişi nasıl takip ederim?', 'NCR süreci nasıl işler?', 'Etiket PDF nasıl indirilir?'],
  },
];

export function manufacturerAssistantById(id: string): ManufacturerAssistantDef | undefined {
  return MANUFACTURER_ASSISTANTS.find(a => a.id === id);
}

// ---------------------------------------------------------------------------
// Motor altyapısı — tüm sorgular parametrik + şirket izolasyonlu
// ---------------------------------------------------------------------------

export interface ManufacturerEngineContext {
  isAdmin: boolean;
  companyId: string | null;   // admin ?companyId= ile şirket seçebilir
  username: string;
}

export interface ManufacturerEngineResult {
  intent: string;
  reply: string;
  data?: Record<string, unknown>;
  suggestions?: string[];
  actions?: ManufacturerAssistantAction[];
}

type Q = (sql: string, ...params: (string | number | null)[]) => Promise<unknown[]>;
type G = (sql: string, ...params: (string | number | null)[]) => Promise<unknown>;

function engineDb(): { all: Q; get: G } {
  const db = getWorkStore('uretici').db;
  return {
    all: (sql, ...params) => db.prepare(sql).all(...params) as Promise<unknown[]>,
    get: (sql, ...params) => db.prepare(sql).get(...params) as Promise<unknown>,
  };
}

function norm(text: string): string {
  return text.toLocaleLowerCase('tr-TR');
}

const PO_NO_RE = /EXM-PO-\d{4}-\d{2,6}/i;
const INV_NO_RE = /EXM-INV-\d{4}-\d{2,6}/i;
const RFQ_NO_RE = /EXM-RFQ-\d{4}-\d{2,6}/i;
const NCR_NO_RE = /EXM-NCR-\d{4}-\d{2,6}/i;

const PO_STATUS_LABELS: Record<string, string> = {
  gonderildi: 'Onay Bekliyor', kabul: 'Kabul Edildi', reddedildi: 'Reddedildi',
  uretimde: 'Üretimde', hazir: 'Sevkiyata Hazır', sevk: 'Sevk Edildi',
  tamamlandi: 'Tamamlandı', iptal: 'İptal',
};
const NCR_OPEN_SQL = "status IN ('acik','kok_neden','capa_planlandi','capa_uygulaniyor')";

// Şirket filtresi — admin ?companyId= seçmişse o, üretici kullanıcıda kendi şirketi
function companyWhere(ctx: ManufacturerEngineContext, col = 'company_id'): { clause: string; val: string | null } {
  if (!ctx.isAdmin) return { clause: `${col}=?`, val: ctx.companyId };
  if (ctx.companyId) return { clause: `${col}=?`, val: ctx.companyId };
  return { clause: '1=1', val: null };
}

// ---------------------------------------------------------------------------
// DB-backed kurallar (ai_rules) — admin yönetimli, önce bunlar denenir
// ---------------------------------------------------------------------------

async function tryDbRules(assistantId: string, text: string): Promise<ManufacturerEngineResult | null> {
  const { all } = engineDb();
  let rows: { id: string; rule_key: string; pattern: string; reply: string }[] = [];
  try {
    rows = await all('SELECT id,rule_key,pattern,reply FROM ai_rules WHERE assistant_id=? AND enabled=1 ORDER BY priority ASC, created_at ASC LIMIT 100', assistantId) as typeof rows;
  } catch { return null; }
  const t = norm(text);
  for (const r of rows) {
    if (!r.pattern || r.pattern.length > 200) continue;
    let re: RegExp;
    try { re = new RegExp(r.pattern, 'i'); } catch { continue; }  // bozuk desen yok sayılır
    if (re.test(t)) return { intent: `DB_RULE:${r.rule_key || r.id}`, reply: r.reply };
  }
  return null;
}

// ---------------------------------------------------------------------------
// orders — Sipariş & Üretim
// ---------------------------------------------------------------------------

async function findPo(poNo: string, ctx: ManufacturerEngineContext): Promise<Record<string, unknown> | undefined> {
  const { get } = engineDb();
  const { clause, val } = companyWhere(ctx);
  if (val === null) return await get('SELECT p.id,p.po_no,p.title,p.status,p.planned_delivery_date,p.revised_delivery_date,p.accepted_by, (SELECT COUNT(*) FROM po_stages s WHERE s.po_id=p.id AND s.status=\'tamamlandi\') AS stages_done, (SELECT i.status FROM po_invoices i WHERE i.po_id=p.id AND i.deleted_at IS NULL AND i.status!=\'iptal\' ORDER BY i.created_at DESC LIMIT 1) AS invoice_status, (SELECT COUNT(*) FROM ncrs n WHERE n.po_id=p.id AND n.deleted_at IS NULL AND ' + NCR_OPEN_SQL + ') AS open_ncr, (SELECT d.status FROM dispatch_approvals d WHERE d.po_id=p.id) AS dispatch_status FROM purchase_orders p WHERE upper(p.po_no)=? AND p.deleted_at IS NULL AND ' + clause, poNo.toUpperCase(), val) as Record<string, unknown> | undefined;
  return await get('SELECT p.id,p.po_no,p.title,p.status,p.planned_delivery_date,p.revised_delivery_date,p.accepted_by, (SELECT COUNT(*) FROM po_stages s WHERE s.po_id=p.id AND s.status=\'tamamlandi\') AS stages_done, (SELECT i.status FROM po_invoices i WHERE i.po_id=p.id AND i.deleted_at IS NULL AND i.status!=\'iptal\' ORDER BY i.created_at DESC LIMIT 1) AS invoice_status, (SELECT COUNT(*) FROM ncrs n WHERE n.po_id=p.id AND n.deleted_at IS NULL AND ' + NCR_OPEN_SQL + ') AS open_ncr, (SELECT d.status FROM dispatch_approvals d WHERE d.po_id=p.id) AS dispatch_status FROM purchase_orders p WHERE upper(p.po_no)=? AND p.deleted_at IS NULL AND ' + clause, poNo.toUpperCase(), val) as Record<string, unknown> | undefined;
}

const ORDERS_ACTIONS: ManufacturerAssistantAction[] = [
  { label: 'Siparişler (EXM-PO) ekranını aç', action: 'nav', target: 'orders' },
];

async function ordersHandler(text: string, ctx: ManufacturerEngineContext): Promise<ManufacturerEngineResult> {
  const { all } = engineDb();
  const t = norm(text);
  const poNo = text.match(PO_NO_RE)?.[0];
  if (poNo) {
    const po = await findPo(poNo, ctx);
    if (!po) {
      return {
        intent: 'PO_NOT_FOUND',
        reply: `${poNo} numaralı bir sipariş kaydı bulamadım. Uydurma bilgi vermem — kayıtlı olmayan bir numara için tahmin üretmem. Numarayı kontrol edin veya "siparişlerim" diye sorun.`,
        suggestions: ['Siparişlerim'],
      };
    }
    const parts = [
      `${po.po_no} — ${po.title}`,
      `Durum: ${PO_STATUS_LABELS[String(po.status)] || po.status}`,
      `Üretim aşamaları: ${po.stages_done}/12 tamamlandı`,
      po.revised_delivery_date || po.planned_delivery_date ? `Planlanan teslim: ${po.revised_delivery_date || po.planned_delivery_date}` : '',
      Number(po.open_ncr) > 0 ? `⚠ ${po.open_ncr} açık NCR var` : '',
      po.invoice_status ? `Fatura durumu: ${po.invoice_status}` : '',
    ].filter(Boolean);
    return {
      intent: 'PO_DETAIL',
      reply: parts.join(' · ') + '. Detay ve aşama güncelleme için siparişler ekranını kullanın.',
      data: { po },
      actions: ORDERS_ACTIONS,
    };
  }
  if (t.includes('gecik')) {
    const { clause, val } = companyWhere(ctx);
    const rows = val === null
      ? await all(`SELECT po_no,title,planned_delivery_date,revised_delivery_date FROM purchase_orders WHERE deleted_at IS NULL AND status IN ('uretimde','kabul','hazir') AND COALESCE(revised_delivery_date, planned_delivery_date, '9999-99-99') < date('now') ORDER BY COALESCE(revised_delivery_date, planned_delivery_date) ASC LIMIT 10`)
      : await all(`SELECT po_no,title,planned_delivery_date,revised_delivery_date FROM purchase_orders WHERE deleted_at IS NULL AND status IN ('uretimde','kabul','hazir') AND COALESCE(revised_delivery_date, planned_delivery_date, '9999-99-99') < date('now') AND ${clause} ORDER BY COALESCE(revised_delivery_date, planned_delivery_date) ASC LIMIT 10`, val) as unknown[];
    if (!rows.length) {
      return { intent: 'NO_DELAYED', reply: 'Geciken sipariş kaydı bulamadım — planlanan teslim tarihi geçmiş aktif sipariş yok.', actions: ORDERS_ACTIONS };
    }
    return {
      intent: 'DELAYED_LIST',
      reply: `${rows.length} geciken sipariş: ` + rows.map(r => `${(r as Record<string, unknown>).po_no} (${(r as Record<string, unknown>).revised_delivery_date || (r as Record<string, unknown>).planned_delivery_date})`).join(', ') + '. Gecikme bildirimi ve revizyon için siparişler ekranını kullanın.',
      data: { delayed: rows },
      actions: ORDERS_ACTIONS,
    };
  }
  if (t.includes('aşama') || t.includes('asama') || t.includes('wip')) {
    const poNo2 = text.match(PO_NO_RE)?.[0];
    if (!poNo2) return { intent: 'HELP', reply: 'Aşama bilgisini sipariş numarasıyla sorabilirsiniz — örn. "EXM-PO-2026-0001 aşamaları". Uydurma bilgi vermem.', suggestions: ['Siparişlerim'] };
    return ordersHandler(poNo2 + ' aşamaları', ctx);
  }
  const { clause, val } = companyWhere(ctx);
  const rows = val === null
    ? await all(`SELECT po_no,title,status,planned_delivery_date,revised_delivery_date, (SELECT COUNT(*) FROM po_stages s WHERE s.po_id=purchase_orders.id AND s.status='tamamlandi') AS stages_done FROM purchase_orders WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 8`)
    : await all(`SELECT po_no,title,status,planned_delivery_date,revised_delivery_date, (SELECT COUNT(*) FROM po_stages s WHERE s.po_id=purchase_orders.id AND s.status='tamamlandi') AS stages_done FROM purchase_orders WHERE deleted_at IS NULL AND ${clause} ORDER BY created_at DESC LIMIT 8`, val) as unknown[];
  if (!rows.length) {
    return { intent: 'NO_ORDERS', reply: 'Sipariş kaydı bulamadım. EXIMERA kabul edilmiş tekliften sipariş açtığında burada listelenir.', actions: ORDERS_ACTIONS };
  }
  const list = rows.map(r => { const x = r as Record<string, unknown>; return `${x.po_no} (${PO_STATUS_LABELS[String(x.status)] || x.status}, ${x.stages_done}/12)`; }).join(', ');
  return {
    intent: 'ORDERS_LIST',
    reply: `${rows.length} sipariş (en yeni): ${list}. Sipariş numarası yazarak detay sorabilirsiniz.`,
    data: { orders: rows },
    actions: ORDERS_ACTIONS,
  };
}

// ---------------------------------------------------------------------------
// quality — Kalite
// ---------------------------------------------------------------------------

async function qualityHandler(text: string, ctx: ManufacturerEngineContext): Promise<ManufacturerEngineResult> {
  const { all, get } = engineDb();
  const t = norm(text);
  const { clause, val } = companyWhere(ctx);
  const withVal = (sql: string) => val === null ? all(sql) : all(sql, val);
  if (t.includes('ncr') || t.includes('uygunsuzluk') || t.includes('kusur')) {
    const rows = await withVal(`SELECT ncr_no,title,severity,status FROM ncrs WHERE deleted_at IS NULL AND ${NCR_OPEN_SQL} AND ${clause} ORDER BY created_at DESC LIMIT 10`) as unknown[];
    if (!rows.length) {
      return { intent: 'NO_OPEN_NCR', reply: 'Açık NCR kaydı bulamadım — uygunsuzluk süreci temiz görünüyor. Kapalı NCR geçmişini Kalite & Paketleme ekranında görebilirsiniz.', actions: [{ label: 'Kalite & Paketleme ekranını aç', action: 'nav', target: 'quality' }] };
    }
    const list = rows.map(r => { const x = r as Record<string, unknown>; return `${x.ncr_no} (${x.severity}, ${x.status})`; }).join(', ');
    return {
      intent: 'OPEN_NCR_LIST',
      reply: `${rows.length} açık NCR: ${list}. Unutmayın: açık NCR varken fabrika çıkış onayı verilmez — CAPA girip EXIMERA kapatmasını bekleyin.`,
      data: { ncrs: rows },
      actions: [{ label: 'Kalite & Paketleme ekranını aç', action: 'nav', target: 'quality' }],
    };
  }
  if (t.includes('paketleme') || t.includes('koli')) {
    const rows = await withVal(`SELECT po_no,title,status FROM purchase_orders p WHERE deleted_at IS NULL AND status='uretimde' AND ${clause} AND NOT EXISTS(SELECT 1 FROM packaging_records pk WHERE pk.po_id=p.id) LIMIT 10`) as unknown[];
    if (!rows.length) return { intent: 'PACKAGING_OK', reply: 'Paketleme kaydı bekleyen aktif sipariş yok — üretimdeki tüm siparişlerde paketleme girilmiş görünüyor.', actions: [{ label: 'Kalite & Paketleme ekranını aç', action: 'nav', target: 'quality' }] };
    return { intent: 'PACKAGING_PENDING', reply: 'Paketleme kaydı girilmeyen siparişler: ' + rows.map(r => (r as Record<string, unknown>).po_no).join(', ') + '. Aşama 10 için paketleme kaydı zorunludur.', data: { missing: rows }, actions: [{ label: 'Kalite & Paketleme ekranını aç', action: 'nav', target: 'quality' }] };
  }
  if (t.includes('çıkış') || t.includes('cikis') || t.includes('sevk izni') || t.includes('dispatch')) {
    const row = (val === null ? await get(`SELECT (SELECT COUNT(*) FROM dispatch_approvals d JOIN purchase_orders p ON p.id=d.po_id WHERE d.status='onaylandi') AS onayli, (SELECT COUNT(*) FROM dispatch_approvals d JOIN purchase_orders p ON p.id=d.po_id WHERE d.status='beklemede') AS bekleyen`) : await get(`SELECT (SELECT COUNT(*) FROM dispatch_approvals d JOIN purchase_orders p ON p.id=d.po_id WHERE d.status='onaylandi' AND ${clause}) AS onayli, (SELECT COUNT(*) FROM dispatch_approvals d JOIN purchase_orders p ON p.id=d.po_id WHERE d.status='beklemede' AND ${clause}) AS bekleyen`, val)) as Record<string, number> | undefined;
    const onayli = Number(row?.onayli || 0); const bekleyen = Number(row?.bekleyen || 0);
    return { intent: 'DISPATCH_STATUS', reply: `Çıkış onaylı sipariş: ${onayli}, çıkışı bekleyen: ${bekleyen}. Master kuralı: açık NCR / uygun final QC / paketleme olmadan çıkış verilmez.`, actions: [{ label: 'Kalite & Paketleme ekranını aç', action: 'nav', target: 'quality' }] };
  }
  const stats = (val === null ? await get(`SELECT COUNT(*) AS toplam, SUM(CASE WHEN result='uygun' THEN 1 ELSE 0 END) AS uygun, SUM(CASE WHEN result='kismen' THEN 1 ELSE 0 END) AS kismen, SUM(CASE WHEN result='uygunsuz' THEN 1 ELSE 0 END) AS uygunsuz FROM qc_records WHERE deleted_at IS NULL`) : await get(`SELECT COUNT(*) AS toplam, SUM(CASE WHEN result='uygun' THEN 1 ELSE 0 END) AS uygun, SUM(CASE WHEN result='kismen' THEN 1 ELSE 0 END) AS kismen, SUM(CASE WHEN result='uygunsuz' THEN 1 ELSE 0 END) AS uygunsuz FROM qc_records WHERE deleted_at IS NULL AND ${clause}`, val)) as Record<string, number> | undefined;
  const toplam = Number(stats?.toplam || 0);
  if (!toplam) return { intent: 'NO_QC', reply: 'Kalite kontrol kaydı bulamadım. İlk QC kaydını Kalite & Paketleme ekranından girebilirsiniz.', actions: [{ label: 'Kalite & Paketleme ekranını aç', action: 'nav', target: 'quality' }] };
  return { intent: 'QC_STATS', reply: `Kalite kayıtları: ${toplam} adet — ${stats?.uygun || 0} uygun, ${stats?.kismen || 0} kısmen, ${stats?.uygunsuz || 0} uygunsuz. Uygunsuz sonuçlarda NCR açmanız önerilir.`, data: { stats }, actions: [{ label: 'Kalite & Paketleme ekranını aç', action: 'nav', target: 'quality' }] };
}

// ---------------------------------------------------------------------------
// finance — Finans
// ---------------------------------------------------------------------------

async function financeHandler(text: string, ctx: ManufacturerEngineContext): Promise<ManufacturerEngineResult> {
  const { all, get } = engineDb();
  const t = norm(text);
  const { clause, val } = companyWhere(ctx);
  const withVal = (sql: string) => val === null ? all(sql) : all(sql, val);
  const invNo = text.match(INV_NO_RE)?.[0];
  if (invNo) {
    const inv = val === null
      ? await get('SELECT invoice_no,po_id,status,currency,total_amount,paid_amount,due_date FROM po_invoices WHERE upper(invoice_no)=? AND deleted_at IS NULL', invNo.toUpperCase()) as Record<string, unknown> | undefined
      : await get('SELECT invoice_no,po_id,status,currency,total_amount,paid_amount,due_date FROM po_invoices WHERE upper(invoice_no)=? AND deleted_at IS NULL AND ' + clause, invNo.toUpperCase(), val) as Record<string, unknown> | undefined;
    if (!inv) return { intent: 'INVOICE_NOT_FOUND', reply: `${invNo} numaralı fatura kaydı bulamadım. Uydurma bilgi vermem — numarayı kontrol edin veya "faturalarım" diye sorun.` };
    const kalan = Math.max(0, Number(inv.total_amount) - Number(inv.paid_amount));
    return { intent: 'INVOICE_DETAIL', reply: `${inv.invoice_no}: ${Number(inv.total_amount).toLocaleString('tr-TR')} ${inv.currency} — ödenen ${Number(inv.paid_amount).toLocaleString('tr-TR')}, kalan ${kalan.toLocaleString('tr-TR')}. Durum: ${inv.status}.`, data: { invoice: inv }, actions: [{ label: 'Fatura & Ödemeler ekranını aç', action: 'nav', target: 'finance' }] };
  }
  if (t.includes('bakiye') || t.includes('kalan') || t.includes('borç') || t.includes('borc')) {
    const row = (val === null ? await get(`SELECT COALESCE(SUM(total_amount - paid_amount),0) AS kalan, COUNT(*) AS adet FROM po_invoices WHERE deleted_at IS NULL AND status NOT IN ('iptal','odendi')`) : await get(`SELECT COALESCE(SUM(total_amount - paid_amount),0) AS kalan, COUNT(*) AS adet FROM po_invoices WHERE deleted_at IS NULL AND status NOT IN ('iptal','odendi') AND ${clause}`, val)) as Record<string, number> | undefined;
    const kalan = Number(row?.kalan || 0);
    if (!kalan) return { intent: 'NO_BALANCE', reply: 'Açık bakiye bulamadım — bekleyen/kısmi ödenmiş fatura görünmüyor.', actions: [{ label: 'Fatura & Ödemeler ekranını aç', action: 'nav', target: 'finance' }] };
    return { intent: 'BALANCE', reply: `Açık bakiye: ${kalan.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} (${row?.adet || 0} fatura). Ödeme kayıtları EXIMERA iç birımı tarafından yapılır; durumlar burada görünür.`, data: { kalan }, actions: [{ label: 'Fatura & Ödemeler ekranını aç', action: 'nav', target: 'finance' }] };
  }
  if (t.includes('ödeme') || t.includes('odeme')) {
    const row = (val === null ? await get(`SELECT COUNT(*) AS adet, COALESCE(SUM(amount),0) AS toplam FROM po_payments`) : await get(`SELECT COUNT(*) AS adet, COALESCE(SUM(amount),0) AS toplam FROM po_payments WHERE ${clause}`, val)) as Record<string, number> | undefined;
    const adet = Number(row?.adet || 0);
    if (!adet) return { intent: 'NO_PAYMENTS', reply: 'Ödeme kaydı bulamadım.', actions: [{ label: 'Fatura & Ödemeler ekranını aç', action: 'nav', target: 'finance' }] };
    return { intent: 'PAYMENTS_SUM', reply: `${adet} ödeme kaydı buldum — toplam ${Number(row?.toplam || 0).toLocaleString('tr-TR')}. Detaylar fatura kartlarında listelenir.`, actions: [{ label: 'Fatura & Ödemeler ekranını aç', action: 'nav', target: 'finance' }] };
  }
  const rows = await withVal(`SELECT invoice_no,status,currency,total_amount,paid_amount FROM po_invoices WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 8`) as unknown[];
  if (!rows.length) return { intent: 'NO_INVOICES', reply: 'Fatura kaydı bulamadım. Fatura yalnız üretici kabulü yapılmış siparişte, EXIMERA iç birımı tarafından kesilir.', actions: [{ label: 'Fatura & Ödemeler ekranını aç', action: 'nav', target: 'finance' }] };
  const list = rows.map(r => { const x = r as Record<string, unknown>; return `${x.invoice_no} (${x.status})`; }).join(', ');
  return { intent: 'INVOICES_LIST', reply: `${rows.length} fatura: ${list}. Fatura numarası yazarak detay sorabilirsiniz.`, data: { invoices: rows }, actions: [{ label: 'Fatura & Ödemeler ekranını aç', action: 'nav', target: 'finance' }] };
}

// ---------------------------------------------------------------------------
// rfq — Teklif
// ---------------------------------------------------------------------------

async function rfqHandler(text: string, ctx: ManufacturerEngineContext): Promise<ManufacturerEngineResult> {
  const { all, get } = engineDb();
  const t = norm(text);
  const { clause, val } = companyWhere(ctx);
  const rfqNo = text.match(RFQ_NO_RE)?.[0];
  if (rfqNo) {
    const row = val === null
      ? await get('SELECT rfq_no,title,status,deadline FROM rfqs WHERE upper(rfq_no)=? AND deleted_at IS NULL', rfqNo.toUpperCase()) as Record<string, unknown> | undefined
      : await get('SELECT r.rfq_no,r.title,r.status,r.deadline FROM rfqs r JOIN rfq_assignments a ON a.rfq_id=r.id WHERE upper(r.rfq_no)=? AND r.deleted_at IS NULL AND a.' + clause.replace('company_id', 'company_id'), rfqNo.toUpperCase(), val) as Record<string, unknown> | undefined;
    if (!row) return { intent: 'RFQ_NOT_FOUND', reply: `${rfqNo} numaralı RFQ kaydı bulamadım ya da firmanıza atanmamış olabilir.` };
    return { intent: 'RFQ_DETAIL', reply: `${row.rfq_no} — ${row.title} · RFQ durumu: ${row.status} · teklif son tarihi: ${row.deadline || '—'}.`, data: { rfq: row }, actions: [{ label: 'Teklifler (EXM-RFQ) ekranını aç', action: 'nav', target: 'rfq' }] };
  }
  const rows = val === null
    ? await all(`SELECT rfq_no,title,status,deadline FROM rfqs WHERE deleted_at IS NULL AND status IN ('atanmis','teklif_alindi') ORDER BY created_at DESC LIMIT 8`)
    : await all(`SELECT r.rfq_no,r.title,r.status,r.deadline FROM rfqs r JOIN rfq_assignments a ON a.rfq_id=r.id WHERE r.deleted_at IS NULL AND r.status IN ('atanmis','teklif_alindi') AND a.${clause} ORDER BY r.created_at DESC LIMIT 8`, val) as unknown[];
  if (!rows.length) return { intent: 'NO_RFQ', reply: 'Açık RFQ talebi bulamadım — firmanıza atanmış bekleyen talep görünmüyor.', actions: [{ label: 'Teklifler (EXM-RFQ) ekranını aç', action: 'nav', target: 'rfq' }] };
  const list = rows.map(r => { const x = r as Record<string, unknown>; return `${x.rfq_no} (${x.status})`; }).join(', ');
  return { intent: 'RFQ_LIST', reply: `${rows.length} açık RFQ: ${list}. Teklif vermek veya revize etmek için teklifler ekranını kullanın.`, data: { rfqs: rows }, actions: [{ label: 'Teklifler (EXM-RFQ) ekranını aç', action: 'nav', target: 'rfq' }] };
}

// ---------------------------------------------------------------------------
// capacity — Kapasite & Sevkiyat
// ---------------------------------------------------------------------------

async function capacityHandler(text: string, ctx: ManufacturerEngineContext): Promise<ManufacturerEngineResult> {
  const { all, get } = engineDb();
  const t = norm(text);
  const { clause, val } = companyWhere(ctx);
  const withVal = (sql: string) => val === null ? all(sql) : all(sql, val);
  if (t.includes('sevkiyat') || t.includes('hazırlanan') || t.includes('hazirlanan') || t.includes('etiket')) {
    const rows = await withVal(`SELECT po_no,title,status, (SELECT d.status FROM dispatch_approvals d WHERE d.po_id=purchase_orders.id) AS dispatch_status, (SELECT pk.box_count FROM packaging_records pk WHERE pk.po_id=purchase_orders.id) AS boxes FROM purchase_orders WHERE deleted_at IS NULL AND status IN ('uretimde','hazir') AND ${clause} ORDER BY created_at DESC LIMIT 10`) as unknown[];
    if (!rows.length) return { intent: 'NO_SHIPPING', reply: 'Sevkiyata hazırlanan aktif sipariş bulunamadı.', actions: [{ label: 'Kapasite ekranını aç', action: 'nav', target: 'capacity' }] };
    const list = rows.map(r => { const x = r as Record<string, unknown>; return `${x.po_no} (${x.dispatch_status === 'onaylandi' ? 'çıkış onaylı' : x.dispatch_status === 'beklemede' ? 'çıkış bekliyor' : 'çıkış onayı yok'}${x.boxes ? `, ${x.boxes} koli` : ', paketleme yok'})`; }).join(', ');
    return { intent: 'SHIPPING_LIST', reply: `Sevkiyat hazırlığındaki siparişler: ${list}.`, data: { shipping: rows }, actions: [{ label: 'Kalite & Paketleme ekranını aç', action: 'nav', target: 'quality' }] };
  }
  const rows = await withVal(`SELECT period,planned_monthly,actual_monthly,note FROM capacity_plans WHERE ${clause} ORDER BY created_at DESC LIMIT 5`) as unknown[];
  if (!rows.length) return { intent: 'NO_CAPACITY', reply: 'Kapasite planı kaydı bulamadım. Kapasite ekranından plan ekleyebilirsiniz.', actions: [{ label: 'Kapasite ekranını aç', action: 'nav', target: 'capacity' }] };
  const list = rows.map(r => { const x = r as Record<string, unknown>; const plan = Number(x.planned_monthly) || 0; const act = Number(x.actual_monthly) || 0; const pct = plan ? Math.round((act / plan) * 100) : 0; return `${x.title || x.period}: ${act}/${plan} (%${pct})`; }).join(', ');
  return { intent: 'CAPACITY_LIST', reply: `Kapasite planları: ${list}.`, data: { plans: rows }, actions: [{ label: 'Kapasite ekranını aç', action: 'nav', target: 'capacity' }] };
}

// ---------------------------------------------------------------------------
// documents — Belge & Sertifika
// ---------------------------------------------------------------------------

async function documentsHandler(text: string, ctx: ManufacturerEngineContext): Promise<ManufacturerEngineResult> {
  const { all, get } = engineDb();
  const t = norm(text);
  const { clause, val } = companyWhere(ctx);
  const withVal = (sql: string) => val === null ? all(sql) : all(sql, val);
  if (t.includes('sertifika')) {
    const rows = await withVal(`SELECT title,category,expiry_date FROM manufacturer_documents WHERE expiry_date IS NOT NULL AND expiry_date != '' AND ${clause} ORDER BY expiry_date ASC LIMIT 10`) as unknown[];
    const today = new Date().toISOString().slice(0, 10);
    const soon = rows.filter(r => String((r as Record<string, unknown>).expiry_date) <= new Date(Date.now() + 60 * 864e5).toISOString().slice(0, 10));
    if (!rows.length) return { intent: 'NO_CERTS', reply: 'Bitiş tarihi girilmiş sertifika kaydı bulamadım. Belgelerim ekranından sertifika eklerken bitiş tarihi girebilirsiniz — 60/30 gün kala uyarı üretir.', actions: [{ label: 'Belgelerim ekranını aç', action: 'nav', target: 'documents' }] };
    const list = soon.length
      ? 'Yaklaşan/uyarı: ' + soon.map(r => { const x = r as Record<string, unknown>; return `${x.title} (${x.expiry_date})`; }).join(', ')
      : 'Tüm sertifikalar 60 günden uzun süre geçerli görünüyor. En yakın bitiş: ' + String((rows[0] as Record<string, unknown>).expiry_date);
    return { intent: 'CERT_STATUS', reply: `${list} (bugün: ${today}).`, data: { certs: rows }, actions: [{ label: 'Belgelerim ekranını aç', action: 'nav', target: 'documents' }] };
  }
  const stats = (val === null ? await get(`SELECT COUNT(*) AS toplam FROM manufacturer_documents`) : await get(`SELECT COUNT(*) AS toplam FROM manufacturer_documents WHERE ${clause}`, val)) as Record<string, number> | undefined;
  const toplam = Number(stats?.toplam || 0);
  if (!toplam) return { intent: 'NO_DOCS', reply: 'Belge kaydı bulamadım — onboarding için yasal/ruhsat ve sertifika belgelerini yüklemeniz gerekir.', actions: [{ label: 'Belgelerim ekranını aç', action: 'nav', target: 'documents' }] };
  return { intent: 'DOC_COUNT', reply: `Arşivde ${toplam} belge var. Kategorilere göre Belgelerim ekranında listelenir.`, actions: [{ label: 'Belgelerim ekranını aç', action: 'nav', target: 'documents' }] };
}

// ---------------------------------------------------------------------------
// onboarding — Kurulum & Denetim
// ---------------------------------------------------------------------------

async function onboardingHandler(text: string, ctx: ManufacturerEngineContext): Promise<ManufacturerEngineResult> {
  const { get } = engineDb();
  const t = norm(text);
  const { clause, val } = companyWhere(ctx);
  if (t.includes('denetim') || t.includes('puan')) {
    const audit = val === null
      ? await get(`SELECT total_score,max_score,status,audit_date FROM factory_audits ORDER BY created_at DESC LIMIT 1`) as Record<string, unknown> | undefined
      : await get(`SELECT total_score,max_score,status,audit_date FROM factory_audits WHERE ${clause} ORDER BY created_at DESC LIMIT 1`, val) as Record<string, unknown> | undefined;
    if (!audit) return { intent: 'NO_AUDIT', reply: 'Fabrika denetimi kaydı bulamadım — 25 kriterli denetim onboarding 9. adımıdır ve EXIMERA ile birlikte yürütülür.', actions: [{ label: 'Firma Profilim ekranını aç', action: 'nav', target: 'profile' }] };
    return { intent: 'AUDIT_SCORE', reply: `Son fabrika denetimi: ${audit.total_score}/${audit.max_score} puan (${audit.status}, ${audit.audit_date || '—'}).`, data: { audit }, actions: [{ label: 'Firma Profilim ekranını aç', action: 'nav', target: 'profile' }] };
  }
  const prof = val === null
    ? await get(`SELECT status FROM manufacturer_profiles LIMIT 1`) as Record<string, unknown> | undefined
    : await get(`SELECT status FROM manufacturer_profiles WHERE ${clause}`, val) as Record<string, unknown> | undefined;
  const status = String(prof?.status || 'taslak');
  return { intent: 'ONBOARDING_STATUS', reply: `Başvuru durumu: ${status}. 10 adımlı onboarding ilerlemenizi ve eksik adımları "Firma Profilim" ekranındaki onboarding kartında görebilirsiniz. Onay yalnız EXIMERA iç birımı tarafından verilir.`, actions: [{ label: 'Firma Profilim ekranını aç', action: 'nav', target: 'profile' }] };
}

// ---------------------------------------------------------------------------
// general — Portal Bilgi (ortak kullanım rehberi; uydurma yok)
// ---------------------------------------------------------------------------

const GENERAL_TOPICS: [string[], string][] = [
  [['sipariş takip', 'siparis takip', 'siparişi nasıl'], 'Siparişler "Siparişler (EXM-PO)" ekranında listelenir; üretim aşamaları sipariş detayında 1→12 ilerler. Aşama 2 teknik onayı EXIMERA verir; aşama 9/10/12 için kalite kapıları zorunludur.'],
  [['ncr', 'uygunsuzluk süreci'], 'Uygunsuzluk tespitinde Kalite & Paketleme ekranından NCR açılır; kök neden ve düzeltici faaliyet (CAPA) girilir. NCR kapatma kararı yalnız EXIMERA iç birımındadır — açık NCR varken fabrika çıkış onayı verilmez.'],
  [['etiket', 'pdf'], 'Paketleme kaydı girilen siparişte "EXIMERA Etiketi İndir (PDF)" bağlantısı çıkar; her koli için bir etiket sayfası üretilir.'],
  [['fatura', 'ödeme süreci'], 'Fatura yalnız üretici kabulü yapılmış siparişte EXIMERA tarafından kesilir (EXM-INV). Ödeme kaydedildikçe fatura durumu güncellenir; siz yalnız izleyebilirsiniz.'],
  [['mesaj', 'sohbet'], 'Mesajlar bölümünde sipariş bazlı sohbet açılır; EXIMERA ile yazışmalarınız iki taraf için de kayıtlıdır.'],
  [['onboarding', 'başvuru'], 'Firma Profilim ekranındaki onboarding kartı 10 adımı izler; 1-9 adımı siz tamamlarsınız, 10. adım EXIMERA onayıdır.'],
  [['kapasite'], 'Kapasite ekranında plan/gerçekleşen girdiğinizde kullanım yüzdesi otomatik hesaplanır.'],
];

async function generalHandler(text: string, ctx: ManufacturerEngineContext): Promise<ManufacturerEngineResult> {
  const t = norm(text);
  for (const [keys, answer] of GENERAL_TOPICS) {
    if (keys.some(k => t.includes(k))) {
      return { intent: 'GENERAL_HELP', reply: answer };
    }
  }
  const poNo = text.match(PO_NO_RE)?.[0];
  if (poNo) return ordersHandler(poNo, ctx);
  const invNo = text.match(INV_NO_RE)?.[0];
  if (invNo) return financeHandler(invNo, ctx);
  return {
    intent: 'NO_MATCH',
    reply: 'Bu soruya kayıtlı bilgi bulamadım — uydurma yanıt üretmem. Veri sorularınız için modül asistanlarından birini seçin (Sipariş, Kalite, Finans, Teklif, Kapasite, Belge, Kurulum); portal kullanımı için buradaki örnek soruları deneyin.',
    suggestions: ['Siparişi nasıl takip ederim?', 'NCR süreci nasıl işler?', 'Etiket PDF nasıl indirilir?'],
  };
}

const HANDLERS: Record<string, (text: string, ctx: ManufacturerEngineContext) => Promise<ManufacturerEngineResult>> = {
  orders: ordersHandler,
  quality: qualityHandler,
  finance: financeHandler,
  rfq: rfqHandler,
  capacity: capacityHandler,
  documents: documentsHandler,
  onboarding: onboardingHandler,
  general: generalHandler,
};

export async function manufacturerAssistantReply(assistantId: string, text: string, ctx: ManufacturerEngineContext): Promise<ManufacturerEngineResult> {
  const handler = HANDLERS[assistantId];
  if (!handler) return { intent: 'INVALID_ASSISTANT', reply: 'Bilinmeyen asistan.' };
  try {
    const ruleHit = await tryDbRules(assistantId, text);
    if (ruleHit) return ruleHit;
    return await handler(text, ctx);
  } catch {
    return { intent: 'ENGINE_ERROR', reply: 'Yanıt üretilirken bir sorun oluştu. Lütfen sorunuzu farklı bir biçimde yazın veya Mesajlar bölümünden EXIMERA iç birımına yazın.' };
  }
}
