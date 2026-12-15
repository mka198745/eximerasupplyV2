/**
 * M6 — Portal AI Asistanları: 6 rol + ortak motor (LLM'siz, kural tabanlı).
 *
 * Mimari karar #3 (master prompt): tek chatbot DEĞİL; 6 rol-odaklı asistan,
 * ortak Rule Engine / Knowledge Base. Bu modül portal verisine ŞİRKET İZOLASYONU
 * ile bağlanır ve "uydurma yok" prensibiyle çalışır: her yanıt gerçek kayıtlardan
 * üretilir; veri yoksa bunu açıkça söyler, genel bilgi soruları site geneli
 * bilgi havuzuna (ruleEngine.matchKnowledge) düşer.
 */

import { getPortalStore } from './database';
import { matchKnowledge } from './ruleEngine';

// ---------------------------------------------------------------------------
// 6 asistan tanımı
// ---------------------------------------------------------------------------

export interface PortalAssistantDef {
  id: string;
  name: string;
  description: string;
  greeting: string;
  suggestions: string[];
}

export const PORTAL_ASSISTANTS: PortalAssistantDef[] = [
  {
    id: 'orders',
    name: 'Sipariş Asistanı',
    description: 'Sipariş durumu, listesi ve operasyon geçmişi',
    greeting: 'Merhaba! Siparişleriniz hakkında sorularınızı yanıtlıyorum. Sipariş numarası yazabilirsiniz (örn. ORD-2026-0001) veya "siparişlerim" diye sorabilirsiniz.',
    suggestions: ['Siparişlerimin durumunu göster', 'Aktif siparişlerim neler?', 'Transitteki siparişlerim'],
  },
  {
    id: 'shipping',
    name: 'Sevkiyat Asistanı',
    description: 'Transit takibi, taşıma bilgileri ve varış tahmini',
    greeting: 'Sevkiyat asistanındayım. "Transitteki sevkiyatlarım" diye sorabilir veya belirli bir siparişin taşıma bilgilerini sorabilirsiniz.',
    suggestions: ['Transitteki sevkiyatlarım', 'Yaklaşan varışlarım', 'ORD-2026-0001 ne zaman varacak?'],
  },
  {
    id: 'payments',
    name: 'Ödeme & Finans Asistanı',
    description: 'Bakiye, taksit durumları ve faturalar',
    greeting: 'Ödeme & finans asistanındayım. "Bakiyem ne kadar?" diye sorabilir, belirli bir siparişin ödeme planını inceleyebilirsiniz.',
    suggestions: ['Bakiyem ne kadar?', 'Ödemelerimin durumu', 'Faturalarım'],
  },
  {
    id: 'documents',
    name: 'Belge Asistanı',
    description: 'Belge arşivi, eksik ticari belgeler ve geçerlilik takibi',
    greeting: 'Belge asistanındayım. "Hangi belgelerim var?" veya "Eksik belgelerim neler?" diye sorabilirsiniz.',
    suggestions: ['Son belgelerim', 'Eksik belgelerim neler?', 'Yaklaşan belge geçerlilikleri'],
  },
  {
    id: 'support',
    name: 'Destek Asistanı',
    description: 'Destek taleplerinin durumu ve talep açma rehberi',
    greeting: 'Destek asistanındayım. Talep numaranızla (örn. TKT-2026-0001) durum sorabilir veya "nasıl talep açarım" diye sorabilirsiniz.',
    suggestions: ['Açık taleplerim', 'Nasıl talep açarım?', 'TKT-2026-0001 durumu nedir?'],
  },
  {
    id: 'general',
    name: 'Bilgi Asistanı',
    description: 'Portal kullanımı ve genel sorular (ortak bilgi havuzu)',
    greeting: 'Bilgi asistanındayım. Portalın nasıl kullanılacağına dair sorularınızı yanıtlayabilirim.',
    suggestions: ['Portaldan sipariş durumumu nasıl takip ederim?', 'Belgeler nereden indirilir?', 'Bildirimler nasıl çalışır?'],
  },
  {
    id: 'quality',
    name: 'Kalite Kontrol Asistanı',
    description: 'Kalite kontrol durumları, kalite notları ve parti bilgileri (raporda olmayan sonuç üretilmez)',
    greeting: 'Kalite kontrol asistanındayım. Sipariş numaranızla kalite durumunu sorabilir (örn. ORD-2026-0001 kalite kontrol) veya \"kalite durumlarım\" diye sorabilirsiniz. Laboratuvar/gözetim raporunda olmayan sonuç üretmem.',
    suggestions: ['Kalite durumlarım', 'ORD-2026-0001 kalite kontrolünden geçti mi?', 'Kalite notlarım neler?'],
  },
  {
    id: 'trade',
    name: 'Dış Ticaret Operasyon Asistanı',
    description: 'Incoterms 2020, ödeme yöntemleri, akreditif ve gümrük belgeleri (doğrulanmış bilgi havuzundan; güncellik + uzman onayı notuyla)',
    greeting: 'Dış ticaret asistanındayım. Incoterms, ödeme yöntemleri, akreditif ve gümrük belgeleri hakkında doğrulanmış bilgi havuzumdan yanıt veririm. Mevzuat güncellik bilgisi ve uzman onayı gerektiren konularda sizi EXIMERA uzmanına yönlendiririm.',
    suggestions: ['FOB teslimatta hangi operasyonlar takip edilmeli?', 'CIF tesliminde risk ne zaman alıcıya geçer?', 'Akreditifte hangi belgeler kritik?', 'Menşe belgesi nedir?'],
  },
];

export function assistantById(id: string): PortalAssistantDef | undefined {
  return PORTAL_ASSISTANTS.find(a => a.id === id);
}

// ---------------------------------------------------------------------------
// Motor altyapısı — TÜM sorgular parametreli ve şirket izolasyonlu
// ---------------------------------------------------------------------------

export interface PortalEngineContext {
  isAdmin: boolean;
  companyId: string | null;
  username: string;
}

export interface PortalEngineResult {
  intent: string;
  reply: string;
  data?: Record<string, unknown>;
  suggestions?: string[];
}

async function qAll(sql: string, ...params: any[]): Promise<any[]> {
  return await getPortalStore().db.prepare(sql).all(...params) as any[];
}

async function qGet(sql: string, ...params: any[]): Promise<any | undefined> {
  return await getPortalStore().db.prepare(sql).get(...params) as any;
}

const ORDER_NO_RE = /ORD-\d{4}-\d{2,6}/i;
const TICKET_NO_RE = /TKT-\d{4}-\d{2,6}/i;

function norm(text: string): string {
  return text.toLocaleLowerCase('tr-TR');
}

const STATUS_KEYWORDS: [string, string[]][] = [
  ['in_transit', ['transit', 'yolda']],
  ['delivered', ['teslim edilen', 'teslim edildi', 'teslimat yapıldı']],
  ['in_production', ['üretimde', 'üretim aşamasında']],
  ['quality_check', ['kalite kontrol', 'kalite aşamasında']],
  ['ready_to_ship', ['sevkiyata hazır', 'sevk edilmeyi']],
  ['confirmed', ['onaylandı', 'onaylanmış']],
  ['prepayment_pending', ['ön ödeme bekleyen', 'ön ödemesi beklenen']],
  ['cancelled', ['iptal edilen', 'iptal olmuş']],
];

function extractStatusFilter(text: string): string | null {
  const t = norm(text);
  for (const [status, keys] of STATUS_KEYWORDS) {
    if (keys.some(k => t.includes(k))) return status;
  }
  return null;
}

// Şirket izolasyonlu sipariş çekme (no → kayıt ya da undefined)
async function findOrder(orderNumber: string, ctx: PortalEngineContext): Promise<Record<string, any> | undefined> {
  if (ctx.isAdmin) {
    return await qGet('SELECT id,order_number,product_name,status,quantity,currency,total_price,estimated_delivery FROM orders WHERE upper(order_number)=? AND deleted_at IS NULL', orderNumber.toUpperCase());
  }
  return await qGet('SELECT id,order_number,product_name,status,quantity,currency,total_price,estimated_delivery FROM orders WHERE upper(order_number)=? AND company_id=? AND deleted_at IS NULL', orderNumber.toUpperCase(), ctx.companyId);
}

const STATUS_LABELS: Record<string, string> = {
  confirmed: 'Onaylandı', prepayment_pending: 'Ön Ödeme Bekleniyor', in_production: 'Üretimde', quality_check: 'Kalite Kontrolde',
  ready_to_ship: 'Sevkiyata Hazır', in_transit: 'Transitte', delivered: 'Teslim Edildi', closed: 'Kapatıldı', cancelled: 'İptal Edildi',
};

function noOrderFound(orderNo: string): PortalEngineResult {
  return {
    intent: 'ORDER_NOT_FOUND',
    reply: `${orderNo} numaralı bir sipariş kaydı bulamadım. Uydurma bilgi vermem — kayıtlı olmayan bir numara için tahmin üretmem. Sipariş numaranızı kontrol edin (format: ORD-YIL-0001) veya "siparişlerim" diye sorun.`,
    suggestions: ['Siparişlerimin durumunu göster'],
  };
}

// ---------------------------------------------------------------------------
// orders — Sipariş Asistanı
// ---------------------------------------------------------------------------

async function handleOrders(text: string, ctx: PortalEngineContext): Promise<PortalEngineResult> {
  const t = norm(text);
  const orderNo = ORDER_NO_RE.exec(text)?.[0];
  const scopeWhere = ctx.isAdmin ? '' : 'AND company_id=?';
  const scopeParams = ctx.isAdmin ? [] : [ctx.companyId];

  // OPERASYON GEÇMİŞİ (append-only kayıtlardan)
  if (orderNo && (t.includes('geçmiş') || t.includes('kronoloji') || t.includes('takvim'))) {
    const order = await findOrder(orderNo, ctx);
    if (!order) return noOrderFound(orderNo);
    const history = await qAll('SELECT status,note,created_by,created_at FROM order_status_history WHERE order_id=? ORDER BY created_at DESC LIMIT 5', order.id);
    const lines = history.map(h => `• ${h.created_at.slice(0, 10)} — ${STATUS_LABELS[h.status] || h.status}${h.note ? `: ${h.note}` : ''}${h.created_by ? ` (${h.created_by})` : ''}`);
    return {
      intent: 'ORDER_TIMELINE',
      reply: `${orderNo} numaralı siparişin operasyon geçmişi (en yeni 5 kayıt):\n${lines.join('\n') || 'Henüz durum kaydı yok.'}`,
      data: { orderNumber: orderNo, history },
    };
  }

  // DURUM SORGUSU (sipariş numarası verilmişse)
  if (orderNo) {
    const order = await findOrder(orderNo, ctx);
    if (!order) return noOrderFound(orderNo);
    const last = await qGet('SELECT status,note,created_at FROM order_status_history WHERE order_id=? ORDER BY created_at DESC LIMIT 1', order.id);
    return {
      intent: 'ORDER_STATUS',
      reply: `${orderNo} (${order.product_name}) durumu: **${STATUS_LABELS[order.status] || order.status}**.${last?.note ? `\nSon güncelleme notu: ${last.note}` : ''}\nTahmini teslim: ${order.estimated_delivery || 'belirtilmedi'}.`,
      data: { orderNumber: orderNo, status: order.status, estimatedDelivery: order.estimated_delivery },
      suggestions: ['Operasyon geçmişini göster', 'Sevkiyat bilgileri nerede?', 'Ödeme durumu nedir?'],
    };
  }

  // LİSTE (durum filtreli ya da genel)
  const statusFilter = extractStatusFilter(t);
  const rows = await qAll(`SELECT order_number,product_name,status,estimated_delivery,currency,total_price FROM orders WHERE deleted_at IS NULL ${statusFilter ? 'AND status=?' : ''} ${scopeWhere} ORDER BY created_at DESC LIMIT 5`, ...(statusFilter ? [statusFilter] : []), ...scopeParams);
  const counts = await qAll(`SELECT status, COUNT(*) c FROM orders WHERE deleted_at IS NULL ${statusFilter ? 'AND status=?' : ''} ${scopeWhere} GROUP BY status`, ...(statusFilter ? [statusFilter] : []), ...scopeParams);
  const countLine = counts.map(c => `${STATUS_LABELS[c.status] || c.status}: ${c.c}`).join(' · ');
  const activeCount = counts.filter(c => !['delivered', 'closed', 'cancelled'].includes(c.status)).reduce((a, c) => a + Number(c.c), 0);
  const listLines = rows.map(o => `• ${o.order_number} — ${o.product_name} (${STATUS_LABELS[o.status] || o.status})`);
  const scope = ctx.isAdmin ? 'tüm firmalar' : 'sizin firmanız';
  return {
    intent: 'ORDER_LIST',
    reply: `${statusFilter ? `${STATUS_LABELS[statusFilter]} durumundaki ` : ''}Siparişler (${scope}): toplam ${activeCount} aktif${countLine ? ` · ${countLine}` : ''}\n${listLines.join('\n') || 'Bu ölçüte uyan sipariş kaydı bulunamadı.'}`,
    data: { counts, orders: rows },
    suggestions: ['Transitteki siparişlerim', 'Teslim edilen siparişlerim', 'Bakiyem ne kadar?'],
  };
}

// ---------------------------------------------------------------------------
// shipping — Sevkiyat Asistanı
// ---------------------------------------------------------------------------

async function handleShipping(text: string, ctx: PortalEngineContext): Promise<PortalEngineResult> {
  const t = norm(text);
  const orderNo = ORDER_NO_RE.exec(text)?.[0];
  const scopeWhere = ctx.isAdmin ? '' : 'AND o.company_id=?';
  const scopeParams = ctx.isAdmin ? [] : [ctx.companyId];

  if (orderNo) {
    const order = await findOrder(orderNo, ctx);
    if (!order) return noOrderFound(orderNo);
    const v = await qGet(`SELECT o.transport_mode,o.carrier,o.forwarder,o.container_number,o.vessel_name,o.bl_number,o.loading_port,o.destination_port,o.etd,o.eta,o.actual_departure,o.actual_arrival FROM orders o WHERE o.id=?`, order.id);
    const parts = [
      v?.transport_mode ? `Taşıma: ${v.transport_mode}` : null,
      v?.carrier ? `Taşıyıcı: ${v.carrier}` : null,
      v?.container_number ? `Konteyner: ${v.container_number}` : null,
      v?.vessel_name ? `Gemi: ${v.vessel_name}` : null,
      v?.bl_number ? `BL: ${v.bl_number}` : null,
      v?.loading_port ? `Yükleme: ${v.loading_port}` : null,
      v?.destination_port ? `Varış: ${v.destination_port}` : null,
      v?.etd ? `ETD: ${v.etd}` : null,
      v?.eta ? `ETA: ${v.eta}` : null,
      v?.actual_departure ? `Fiili hareket: ${v.actual_departure}` : null,
      v?.actual_arrival ? `Fiili varış: ${v.actual_arrival}` : null,
    ].filter(Boolean);
    return {
      intent: 'SHIPMENT_TRACK',
      reply: `${orderNo} sevkiyat bilgileri:\n${parts.join(' · ') || 'Bu sipariş için henüz sevkiyat bilgisi girilmemiş.'}`,
      data: { orderNumber: orderNo, shipping: v },
    };
  }

  // Transitteki / yaklaşan varışlar
  const rows = await qAll(`SELECT o.order_number,o.carrier,o.destination_port,o.eta,o.actual_arrival,o.status FROM orders o WHERE o.deleted_at IS NULL ${scopeWhere} AND o.status IN ('ready_to_ship','in_transit') ORDER BY o.updated_at DESC LIMIT 5`, ...scopeParams);
  const lines = rows.map(o => `• ${o.order_number} — ${o.carrier || 'taşıyıcı yok'} → ${o.destination_port || 'varış limanı yok'}${o.eta ? ` (ETA: ${o.eta})` : ''}`);
  if (t.includes('varacak') || t.includes('varış')) {
    return {
      intent: 'DELIVERY_ETA',
      reply: `Aktif sevkiyatların varış durumu:\n${lines.join('\n') || 'Şu anda transitte veya sevkiyata hazır sevkiyatınız yok.'}`,
      data: { shipments: rows },
    };
  }
  return {
    intent: 'SHIPMENT_TRACK',
    reply: `Aktif sevkiyatlar:\n${lines.join('\n') || 'Şu anda transitte sevkiyat yok.'}\n\nDetay için sipariş numarasıyla sorabilirsiniz (örn. "ORD-2026-0001 sevkiyatı").`,
    data: { shipments: rows },
    suggestions: ['Yaklaşan varışlarım'],
  };
}

// ---------------------------------------------------------------------------
// payments — Ödeme & Finans Asistanı
// ---------------------------------------------------------------------------

async function handlePayments(text: string, ctx: PortalEngineContext): Promise<PortalEngineResult> {
  const t = norm(text);
  const orderNo = ORDER_NO_RE.exec(text)?.[0];
  const scopeWhere = ctx.isAdmin ? '' : 'AND o.company_id=?';
  const scopeParams = ctx.isAdmin ? [] : [ctx.companyId];

  // Faturalar
  if (t.includes('fatura')) {
    const rows = await qAll(`SELECT i.invoice_number,i.amount,i.currency,i.status,i.due_date FROM invoices i JOIN orders o ON o.id=i.order_id WHERE 1=1 ${scopeWhere} ORDER BY i.created_at DESC LIMIT 5`, ...scopeParams);
    const lines = rows.map(i => `• ${i.invoice_number} — ${i.amount} ${i.currency} (${i.status === 'paid' ? 'Ödendi' : i.status === 'cancelled' ? 'İptal' : 'Kesildi'})`);
    return {
      intent: 'INVOICE_LIST',
      reply: `Son faturalar:\n${lines.join('\n') || 'Kayıtlı fatura bulunmuyor.'}`,
      data: { invoices: rows },
    };
  }

  if (orderNo) {
    const order = await findOrder(orderNo, ctx);
    if (!order) return noOrderFound(orderNo);
    const rows = await qAll('SELECT installment_no,amount,currency,status,due_date FROM payments WHERE order_id=? ORDER BY installment_no', order.id);
    const paid = rows.filter(p => p.status === 'completed').reduce((a, p) => a + Number(p.amount), 0);
    const total = Number(order.total_price) || 0;
    const lines = rows.map(p => `• ${p.installment_no ? p.installment_no + '. taksit' : 'Ödeme'} — ${p.amount} ${p.currency}: ${p.status}`);
    return {
      intent: 'PAYMENT_STATUS',
      reply: `${orderNo} ödeme planı (toplam ${total} ${order.currency}, ödenen ${paid}, kalan ${Math.max(0, total - paid)}):\n${lines.join('\n') || 'Bu sipariş için ödeme kaydı oluşturulmamış.'}`,
      data: { orderNumber: orderNo, payments: rows, paid, total },
    };
  }

  // Bakiye özeti
  const agg = await qGet(`SELECT COALESCE(SUM(o.total_price),0) total, COUNT(*) c FROM orders o WHERE o.deleted_at IS NULL AND o.status != 'cancelled' ${scopeWhere}`, ...scopeParams);
  const paidAgg = await qGet(`SELECT COALESCE(SUM(p.amount),0) paid FROM payments p JOIN orders o ON o.id=p.order_id WHERE p.status='completed' ${scopeWhere}`, ...scopeParams);
  const pendingAgg = await qGet(`SELECT COUNT(*) c FROM payments p JOIN orders o ON o.id=p.order_id WHERE p.status IN ('declared','in_verification') ${scopeWhere}`, ...scopeParams);
  const total = Number(agg?.total) || 0;
  const paid = Number(paidAgg?.paid) || 0;
  const scope = ctx.isAdmin ? 'tüm firmalar' : 'firmanız';
  return {
    intent: 'PAYMENT_BALANCE',
    reply: `Finans özeti (${scope}) — ${agg?.c || 0} sipariş:\n• Toplam hacim: ${total}\n• Ödenen (tamamlanan ödemeler): ${paid}\n• Kalan bakiye: ${Math.max(0, total - paid)}\n• Doğrulama bekleyen ödeme bildirimi: ${pendingAgg?.c || 0}\n\nNot: Ödeme bildirimleri EXIMERA doğrulamasından geçmeden bakiyeye işlenmez.`,
    data: { total, paid, outstanding: Math.max(0, total - paid), pendingDeclarations: Number(pendingAgg?.c) || 0 },
    suggestions: ['Ödemelerimin durumu', 'Faturalarım'],
  };
}

// ---------------------------------------------------------------------------
// documents — Belge Asistanı
// ---------------------------------------------------------------------------

// Tipik ticari set — DOCUMENT_MISSING karşılaştırma tabanı
const CORE_DOC_CATEGORIES = ['proforma_invoice', 'commercial_invoice', 'packing_list', 'bill_of_lading', 'certificate_of_origin', 'customs_declaration'];

async function handleDocuments(text: string, ctx: PortalEngineContext): Promise<PortalEngineResult> {
  const t = norm(text);
  const orderNo = ORDER_NO_RE.exec(text)?.[0];
  const scopeWhere = ctx.isAdmin ? '' : 'AND d.company_id=?';
  const scopeParams = ctx.isAdmin ? [] : [ctx.companyId];

  // Eksik belge analizi
  if (t.includes('eksik') || t.includes('olmayan') || t.includes('hangi belgeler yok')) {
    if (orderNo) {
      const order = await findOrder(orderNo, ctx);
      if (!order) return noOrderFound(orderNo);
      const rows = await qAll('SELECT category FROM documents d WHERE d.order_id=? AND d.deleted_at IS NULL', order.id);
      const have = new Set(rows.map(r => r.category));
      const missing = CORE_DOC_CATEGORIES.filter(c => !have.has(c));
      return {
        intent: 'DOCUMENT_MISSING',
        reply: missing.length
          ? `${orderNo} için tipik ticari sete göre eksik belgeler: ${missing.join(', ')}. (Mevcut: ${rows.length} belge.)`
          : `${orderNo} için tipik ticari setin tamamı mevcut (${rows.length} belge).`,
        data: { orderNumber: orderNo, missing, existingCount: rows.length },
      };
    }
    // Sipariş numarası yok: eksik belgesi olan siparişleri say
    const orders = await qAll(`SELECT o.id,o.order_number FROM orders o WHERE o.deleted_at IS NULL ${ctx.isAdmin ? '' : 'AND o.company_id=?'} ORDER BY o.created_at DESC LIMIT 20`, ...scopeParams);
    const withMissing: string[] = [];
    for (const o of orders) {
      const rows = await qAll('SELECT category FROM documents d WHERE d.order_id=? AND d.deleted_at IS NULL', o.id);
      const have = new Set(rows.map(r => r.category));
      if (CORE_DOC_CATEGORIES.some(c => !have.has(c))) withMissing.push(o.order_number);
    }
    return {
      intent: 'DOCUMENT_MISSING',
      reply: withMissing.length
        ? `Tipik ticari setten eksik belgesi olan siparişler: ${withMissing.slice(0, 5).join(', ')}${withMissing.length > 5 ? ` (+${withMissing.length - 5} diğer)` : ''}. Belge eklemesi EXIMERA iç birimi tarafından yapılır.`
        : `Son ${orders.length} siparişte eksik ticari belge bulunmuyor.`,
      data: { ordersWithMissing: withMissing },
    };
  }

  // Geçerlilik takibi
  if (t.includes('geçerlilik') || t.includes('son gün') || t.includes('süresi')) {
    const rows = await qAll(`SELECT d.title,d.validity_date,o.order_number FROM documents d JOIN orders o ON o.id=d.order_id WHERE d.deleted_at IS NULL AND d.validity_date IS NOT NULL ${scopeWhere} ORDER BY d.validity_date ASC LIMIT 5`, ...scopeParams);
    const lines = rows.map(d => `• ${d.title} (${d.order_number}) — geçerlilik: ${d.validity_date}`);
    return {
      intent: 'DOCUMENT_VALIDITY',
      reply: `Yaklaşan belge geçerlilikleri:\n${lines.join('\n') || 'Geçerlilik tarihi girilmiş belge bulunmuyor.'}`,
      data: { documents: rows },
    };
  }

  // Belge listesi
  const rows = await qAll(`SELECT d.title,d.category,d.current_version,o.order_number,d.created_at FROM documents d JOIN orders o ON o.id=d.order_id WHERE d.deleted_at IS NULL ${scopeWhere} ORDER BY d.created_at DESC LIMIT 5`, ...scopeParams);
  const lines = rows.map(d => `• ${d.title} — ${d.order_number} (v${d.current_version})`);
  return {
    intent: 'DOCUMENT_LIST',
    reply: `Son belgeler:\n${lines.join('\n') || 'Henüz belge yüklenmemiş. Belgeler sipariş detayındaki "Belgeler" sekmesinden EXIMERA tarafından yüklenir.'}`,
    data: { documents: rows },
    suggestions: ['Eksik belgelerim neler?', 'Yaklaşan belge geçerlilikleri'],
  };
}

// ---------------------------------------------------------------------------
// support — Destek Asistanı
// ---------------------------------------------------------------------------

async function handleSupport(text: string, ctx: PortalEngineContext): Promise<PortalEngineResult> {
  const t = norm(text);
  const ticketNo = TICKET_NO_RE.exec(text)?.[0];
  const scopeWhere = ctx.isAdmin ? '' : 'AND company_id=?';
  const scopeParams = ctx.isAdmin ? [] : [ctx.companyId];

  // Talep açma rehberi (kural tabanlı sabit bilgi — veri uydurmaz)
  if (t.includes('nasıl') && (t.includes('açar') || t.includes('açılır') || t.includes('talep'))) {
    return {
      intent: 'TICKET_GUIDE',
      reply: 'Destek talebi açmak için: portal menüsünden "Destek Talepleri" ekranını açın → "Yeni Talep" → konu, kategori (Sipariş/Sevkiyat/Ödeme/Belge/Kalite/Diğer), öncelik ve isteğe bağlı ilgili siparişi seçip açıklamanızı yazın. Talebiniz TKT-YYYY-NNNN numarasıyla kaydedilir; EXIMERA yanıtı bildirim + e-posta ile gelir.',
      suggestions: ['Açık taleplerim'],
    };
  }

  if (ticketNo) {
    const ticket = await qAll(`SELECT id,ticket_number,subject,status,priority FROM support_tickets WHERE upper(ticket_number)=? ${scopeWhere}`, ticketNo.toUpperCase(), ...scopeParams);
    if (!ticket.length) {
      return {
        intent: 'TICKET_NOT_FOUND',
        reply: `${ticketNo} numaralı destek talebini bulamadım. Uydurma bilgi vermem — numarayı kontrol edin veya "taleplerim" diye sorun.`,
        suggestions: ['Açık taleplerim'],
      };
    }
    const lastMsg = await qGet('SELECT message,created_at FROM ticket_messages WHERE ticket_id=? ORDER BY created_at DESC LIMIT 1', ticket[0].id);
    return {
      intent: 'TICKET_STATUS',
      reply: `${ticketNo} "${ticket[0].subject}" — durum: ${ticket[0].status}, öncelik: ${ticket[0].priority}.${lastMsg ? `\nSon mesaj: ${String(lastMsg.message).slice(0, 140)}` : ''}`,
      data: { ticket: ticket[0] },
    };
  }

  const rows = await qAll(`SELECT ticket_number,subject,status,priority,updated_at FROM support_tickets WHERE status NOT IN ('closed','cancelled') ${scopeWhere} ORDER BY updated_at DESC LIMIT 5`, ...scopeParams);
  const lines = rows.map(tk => `• ${tk.ticket_number} — ${tk.subject} (${tk.status})`);
  return {
    intent: 'TICKET_LIST',
    reply: `Açık destek talepleri:\n${lines.join('\n') || 'Açık destek talebi yok.'}`,
    data: { tickets: rows },
    suggestions: ['Nasıl talep açarım?'],
  };
}

// ---------------------------------------------------------------------------
// general — Bilgi Asistanı (ortak Knowledge Base)
// ---------------------------------------------------------------------------

async function handleGeneral(text: string, _ctx: PortalEngineContext): Promise<PortalEngineResult> {
  const match = await matchKnowledge(text);
  if (match && match.score > 0) {
    return {
      intent: 'KNOWLEDGE',
      reply: match.entry.answer,
      data: { knowledgeIntent: match.entry.intent, score: match.score },
    };
  }
  return {
    intent: 'NOT_FOUND',
    reply: 'Bu soruya kayıtlı bilgi bulamadım — uydurma yanıt üretmem. Portal kullanımı: siparişler "Siparişlerim" ekranında, belgeler sipariş detayındaki "Belgeler" sekmesinde, ödemeler "Ödemeler" sekmesinde ve destek talepleri "Destek Talepleri" ekranında yönetilir. Modül asistanlarından birini seçerek veri sorularınızı sorabilirsiniz.',
    suggestions: ['Portaldan sipariş durumumu nasıl takip ederim?', 'Siparişlerimin durumunu göster'],
  };
}

// ---------------------------------------------------------------------------
// Ortak motor: asistan seçimi + intent yönlendirme
// ---------------------------------------------------------------------------

// ── P3.2: Kalite Kontrol Asistanı (raporda olmayan sonuç ÜRETİLMEZ) ──
async function handleQuality(text: string, ctx: PortalEngineContext): Promise<PortalEngineResult> {
  const t = norm(text);
  const orderNo = ORDER_NO_RE.exec(text)?.[0];
  const scopeWhere = ctx.isAdmin ? '' : 'AND company_id=?';
  const scopeParams = ctx.isAdmin ? [] : [ctx.companyId];

  // Sipariş bazlı kalite durumu
  if (orderNo) {
    const order = await qGet(`SELECT order_number, product_name, quality_status, quality_note, lot_number, specification FROM orders WHERE order_number=? AND deleted_at IS NULL ${scopeWhere}`, orderNo, ...scopeParams);
    if (!order) return noOrderFound(orderNo);
    const qs = String(order.quality_status || 'pending');
    const qsLabel: Record<string, string> = { pending: 'Beklemede', approved: 'Onaylandı', partial: 'Şartlı onaylandı', rejected: 'Uygunsuz', recheck: 'Yeniden kontrol gerekiyor' };
    const hasNote = !!order.quality_note;
    return {
      intent: 'QUALITY_STATUS',
      reply: `${orderNo} (${order.product_name}) kalite durumu: **${qsLabel[qs] || qs}**.${order.lot_number ? `\nParti/Lot: ${order.lot_number}` : ''}${hasNote ? `\nKalite notu: ${order.quality_note}` : '\nSistemde bu sipariş için kayıtlı bir kalite notu veya gözetim raporu YOK — uydurma sonuç üretmem; resmi rapor EXIMERA tarafından belge merkezine yüklendiğinde burada görünür.'}${order.specification ? `\nSpesifikasyon: ${String(order.specification).slice(0, 200)}` : ''}`,
      data: { orderNumber: orderNo, qualityStatus: qs, qualityNote: order.quality_note || null, lot: order.lot_number || null },
      suggestions: ['Kalite durumlarım', 'Belgelerimde analiz raporu var mı?', 'Bu siparişin sevkiyatı ne zaman?'],
    };
  }

  // Liste: kalite durum dağılımı
  const rows = await qAll(`SELECT order_number, product_name, quality_status, quality_note FROM orders WHERE deleted_at IS NULL ${scopeWhere} ORDER BY updated_at DESC LIMIT 5`, ...scopeParams);
  if (!rows.length) return { intent: 'QUALITY_LIST', reply: 'Sizin firmanıza ait kalite kaydı olan sipariş bulunmuyor — resmi kalite/gözetim sonuçları EXIMERA onayından sonra burada görünür.' };
  const qsLabel: Record<string, string> = { pending: 'Beklemede', approved: 'Onaylandı', partial: 'Şartlı', rejected: 'Uygunsuz', recheck: 'Yeniden kontrol' };
  const lines = rows.map(o => `• ${o.order_number} — ${o.product_name}: ${qsLabel[String(o.quality_status || 'pending')] || o.quality_status}${o.quality_note ? ' (not var)' : ''}`);
  return {
    intent: 'QUALITY_LIST',
    reply: `Son siparişlerinizin kalite durumları:\n${lines.join('\n')}\n\nNot: Laboratuvar analizleri ve gözetim raporları EXIMERA belge merkezine resmi belge olarak yüklenir; sistemde kaydı olmayan sonuç üretmem.`,
    suggestions: ['ORD-2026-0001 kalite kontrolünden geçti mi?', 'Eksik belgelerim neler?'],
  };
}

// ── P3.2: Dış Ticaret Operasyon Asistanı (doğrulanmış KB; güncellik + uzman onayı notu) ──
async function handleTrade(text: string, ctx: PortalEngineContext): Promise<PortalEngineResult> {
  const t = norm(text);
  // Siparişe bağlı belge soruları → orders asistanına yönlendir
  if (ORDER_NO_RE.test(text)) {
    return {
      intent: 'TRADE_ORDER_REDIRECT',
      reply: 'Siparişe özel belge/operasyon sorularınızı Sipariş veya Belge Asistanına sorabilirsiniz — ben genel dış ticaret bilgilerini (Incoterms, ödeme yöntemleri, akreditif, gümrük belgeleri) yanıtlıyorum.',
      suggestions: ['FOB teslimatta hangi operasyonlar takip edilmeli?', 'Akreditifte hangi belgeler kritik?'],
    };
  }
  // Doğrulanmış bilgi havuzu — ÖNCE dış ticaret kategorisi, sonra genel KB
  const tradeMatch = await matchKnowledge(text, { category: 'trade' });
  if (tradeMatch) {
    return {
      intent: `TRADE:${tradeMatch.entry.intent}`,
      reply: tradeMatch.entry.answer,
      data: { knowledgeIntent: tradeMatch.entry.intent, score: tradeMatch.score },
      suggestions: ['Ödeme yöntemleri nelerdir?', 'Gümrük belgeleri nelerdir?', 'Nakliyat sigortası kimin sorumluluğunda?'],
    };
  }
  const match = await matchKnowledge(text);
  if (match && t.length > 6) {
    return {
      intent: 'TRADE_KNOWLEDGE',
      reply: match.entry.answer,
      data: { knowledgeIntent: match.entry.intent, score: match.score },
      suggestions: ['FOB teslimatta hangi operasyonlar takip edilmeli?', 'Akreditifte hangi belgeler kritik?', 'CIF\'te risk ne zaman alıcıya geçer?'],
    };
  }
  return {
    intent: 'TRADE_NOT_FOUND',
    reply: 'Bu soruyu bilgi havuzumda doğrulanmış bir kayıtla yanıtlayamıyorum — uydurma yapmam. Siparişe özel işlemler için destek talebi açın veya EXIMERA dış ticaret uzmanına yönlendirilmem görüşü isteyin. Şu konularda yardımcı olabilirim: Incoterms 2020 (FOB/CIF/EXW/DDP), ödeme yöntemleri (L/C, CAD, D/P, D/A), akreditif-UCP 600, gümrük belgeleri, nakliyat sigortası.',
    suggestions: ['FOB ne demek?', 'CIF tesliminde risk ne zaman geçer?', 'Akreditifte hangi belgeler kritik?'],
  };
}

const HANDLERS: Record<string, (text: string, ctx: PortalEngineContext) => Promise<PortalEngineResult>> = {
  orders: handleOrders,
  shipping: handleShipping,
  payments: handlePayments,
  documents: handleDocuments,
  support: handleSupport,
  general: handleGeneral,
  quality: handleQuality,
  trade: handleTrade,
};

export const PORTAL_ASSISTANT_IDS = PORTAL_ASSISTANTS.map(a => a.id);

// ── P3.3: DB-backed kurallar (ai_rules) — admin yönetimli; intent'lerden ÖNCE denenir ──
async function checkDbRules(assistantId: string, text: string): Promise<PortalEngineResult | null> {
  try {
    const rows = await qAll('SELECT id,rule_key,pattern,reply FROM ai_rules WHERE assistant_id=? AND enabled=1 ORDER BY priority ASC, created_at ASC LIMIT 100', assistantId) as Array<{ id: string; rule_key: string | null; pattern: string; reply: string }>;
    for (const r of rows) {
      let re: RegExp;
      try { re = new RegExp(r.pattern, 'i'); } catch { continue; }
      if (re.test(text)) return { intent: `DB_RULE:${r.rule_key || r.id}`, reply: r.reply };
    }
  } catch { /* ai_rules tablosu yoksa (göç öncesi) sessizce geç */ }
  return null;
}

export async function portalAssistantReply(assistantId: string, text: string, ctx: PortalEngineContext): Promise<PortalEngineResult> {
  const dbRule = await checkDbRules(assistantId, text);
  if (dbRule) return dbRule;
  const handler = HANDLERS[assistantId];
  if (!handler) {
    return { intent: 'INVALID_ASSISTANT', reply: 'Bilinmeyen asistan.' };
  }
  try {
    return await handler(text, ctx);
  } catch {
    return { intent: 'ENGINE_ERROR', reply: 'Yanıt üretilirken bir sorun oluştu. Lütfen sorunuzu farklı bir biçimde yazın veya destek talebi açın.' };
  }
}
