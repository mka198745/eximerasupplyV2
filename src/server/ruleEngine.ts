/**
 * Kural tabanlı yapay zeka motoru — LLM\'siz.
 *
 * Bu modül hiçbir üretken model bağlantısı kullanmaz. Tüm yanıtlar:
 *   1. SQLite bilgi havuzundan (ai:knowledge koleksiyonu) intent/entity eşleşmesi,
 *   2. Dosya içeriğine dayalı deterministik analiz (kural setleri),
 *   3. Anahtar kelime ile seçilen kod iskeleti (template) benzeriyle üretilir.
 *
 * Uydurma veya çelişkili içerik üretmez; bir kural eşleşmezse bunu açıkça belirtir.
 */

import { randomUUID } from 'node:crypto';
import { getPortalStore } from './database';

// ---------------------------------------------------------------------------
// Bilgi havuzu (SQLite)
// ---------------------------------------------------------------------------

export interface KnowledgeEntry {
  id: string;
  intent: string;
  keywords: string[];
  answer: string;
  category: string;
  priority: number;
  /** Kod tarafı düzeltme sürümü: artırılırsa DB'deki eski girdi yeniden yazılır (seedKnowledgeBase). */
  rev?: number;
}

const DEFAULT_KNOWLEDGE: KnowledgeEntry[] = [
  {
    id: 'k-intro',
    intent: 'system-intro',
    keywords: ['eximera', 'supply chain', 'eximera supply chain', 'tedarik', 'sistem', 'nedir', 'ne iş yapıyor'],
    answer:
      'EXIMERA Supply Chain, B2B tedarik zinciri yönetim sistemimizdir. Tek fatura, tek muhatap, tek sorumluluk yaklaşımıyla siparişlerinizi tek merkezden yönetebilirsiniz. Alıcı portalı sayesinde teklif talepleri, siparişler, üretim ve teslimat operasyonları, belgeler ve bildirimler aynı konudan takip edilir.',
    category: 'system',
    priority: 9,
  },
  {
    id: 'k-portal',
    intent: 'portal-login',
    keywords: ['portal', 'giriş', 'alıcı portalı', 'login', 'oturum', 'şifresiz'],
    answer:
      'Alıcı portalına headerdaki PORTAL butonu veya /portal adresinden giriş yapılır. Giriş için yalnızca kullanıcı adı yeterlidir — şifre opsiyoneldir. Demo için "demo" kullanıcı adını kullanabilir veya giriş ekranındaki "Demo Alıcı Hesabıyla Giriş" butonuna tıklayabilirsiniz. Yönetici girişi için ise parola zorunludur.',
    category: 'system',
    priority: 9,
  },
  {
    id: 'k-order-ops',
    intent: 'order-operations',
    keywords: ['sipariş', 'operation', 'operasyon', 'aşama', 'teslimat', 'sevkiyat', 'ürüm başlangıcı', 'lojistik'],
    answer:
      'Her sipariş için operasyon aşamaları mevcuttur: üretim başlangıcı, sevkiyat, transit, teslimat ve teslimat onayı. Alıcı portalından siparişinzi açıp "Operasyon Aşamaları" bölümünde sürecin ilerlemesini takip edebilir; teslimat aşamasında "Kargoyu Teslim Al" butonu ile teslimatınızı onaylaabilirsiniz. Aşama güncellemeleri yönetici tarafından yapılır.',
    category: 'system',
    priority: 8,
  },
  {
    id: 'k-documents',
    intent: 'documents',
    keywords: ['belge', 'fatura', 'paket listesi', 'b-l', 'teslimat belge', 'document'],
    answer:
      'Siparişe ait teslimat belgeleri (fatura, paket listesi, B-L gibi) sipariş detail sayfasının "Teslimat Belgeleri" bölümünde görüntülenir. Belge ekleme yetkisi yönetici/EXIMERA birimindedir; alıcı olarak belgeleri indirebilir ve takip edebilirsiniz.',
    category: 'system',
    priority: 7,
  },
  {
    id: 'k-notifications',
    intent: 'notifications',
    keywords: ['bildirim', 'notification', 'uyarı', 'haber'],
    answer:
      'Alıcı portalının üst kısmında bildirim kutusu bulunur. Sipariş aşamaları, belge eklemeleri ve teslimat onayları hakkında güncel bildirimler burada görünür. Bildirimleri okuyarak adım adım takip edebilirsiniz.',
    category: 'system',
    priority: 6,
  },
  {
    id: 'k-company-users',
    intent: 'company-users',
    keywords: ['kullanıcı yönetimi', 'firm kullanıcı', 'rol', 'rbac', 'personel'],
    answer:
      'Firma hesabınızın altında rol bazlı kullanıcı yönetimi bulunur. Firma Yöneticisi, Satın Alma Müdürü, Finans Sorumlusu, Lojistik Sorumlusu, Kalite Kontrol Sorumlusu ve İzleyici rolleri ile herkesin sadece kendi görev alanını gördüğü bir yapı kurulur. Kullanıcı yönetimi menüsünden yeni kullanıcı ekleyebilir, rollarını ayarlayabilir veya erişimi kaldırabilirsiniz.',
    category: 'system',
    priority: 7,
  },
  {
    id: 'k-quote',
    intent: 'quotation',
    keywords: ['teklif', 'quotation', 'fiyat', 'fiyat teklifi', 'offer'],
    answer:
      'Teklif süreci şöyle çalışır: Alıcı portalı üzerinden teklif talebi oluşturur, sistem talebi kaydeder. EXIMERA birimi talebi değerlendirerek QT- ile başlayan numaralı teklif çıkarır. Teklif onayından sonra sipariş (ORD- numaralı) oluşturulur ve sipariş takibi başlar.',
    category: 'system',
    priority: 7,
  },
  {
    id: 'k-currency',
    intent: 'currency',
    keywords: ['para birimi', 'currency', 'usd', 'eur', 'try', 'döviz'],
    answer:
      'Sistem varsayılan olarak USD kullanır. Firma kayıtlı para birimi özelliklerinizde EUR ve TRY de desteklenir; teklif ve siparişler ilgili firmanın para biriminde izlenir.',
    category: 'system',
    priority: 5,
  },
  {
    id: 'k-security',
    intent: 'security',
    keywords: ['security', 'güvenlik', 'escape', 'esc_html', 'esc_attr', 'nonce', 'xss', 'soaklama', 'filtreleme'],
    answer:
      'WordPress güvenliği için temel kurallar: (1) Çıktıların hepsi escape ile yapılır — esc_html, esc_attr, esc_url ve wp_kses kullanın. (2) Form gönderimlerinde nonce doğrulaması (wp_verify_nonce / check_admin_referer) ekleyin. (3) Verilerinizi wp_nonce_field ile koruyun. (4) SQL sorgularında parametreleştirilmiş işlemler kullanın. (5) Yetki kontrolünde current_user_can kullanın. Bu kurallar deterministik ve test edilebilirdir.',
    category: 'wordpress',
    priority: 9,
  },
  {
    id: 'k-wp-enqueue',
    intent: 'wp-enqueue',
    keywords: ['enqueue', 'wp_enqueue', 'script', 'style', 'katman', 'asset'],
    answer:
      'Tema ve eklenti assetsleri için wp_enqueue_script ve wp_enqueue_style kullanın. Hook üzerinden工作: register edilmiş script/style bilgilerini functions.php içinde wp_enqueue_scripts action\'u ile bırakın, tema dosyalarında doğrudan etiket kullanmayın.',
    category: 'wordpress',
    priority: 8,
  },
  {
    id: 'k-wp-localization',
    intent: 'wp-localization',
    keywords: ['localization', 'translate', 'translation', 'i18n', '__', '_e', 'tercüme'],
    answer:
      'Tüm görünür metinler yerelleştirme hook\'ları ile çünkü tarafınıza bağımlı olmalıdır: metinleri __() ile çevirin, dinamik değerler _e() ile çıktılayın. Text domainınızı functions.php içindeki load_theme_textdomain ile kaydedin ve temanın style.css header\'ına Text Domain ekleyin.',
    category: 'wordpress',
    priority: 7,
  },
  {
    id: 'k-wp-structure',
    intent: 'wp-structure',
    keywords: ['structure', 'tema yapısı', 'dosya yapısı', 'header.php', 'footer.php', 'functions.php'],
    answer:
      'Tema yapısı: style.css (header ile), functions.php (tema yapılandırması), index.php, header.php, footer.php, single.php, page.php, sidebar.php ve neededir. Tema header\'ı style.css içinde Theme Name, Theme URI, Version, Author gibi alanlarla tanımlanır.',
    category: 'wordpress',
    priority: 8,
  },
  {
    id: 'k-wp-hooks',
    intent: 'wp-hooks',
    keywords: ['hook', 'action', 'filter', 'hook', 'bağlantı'],
    answer:
      'WordPress hook sistemi iki tür içerir: action ve filter. Action ile bir olayı dinlersiniz (örn. wp_enqueue_scripts, init, save_post); filter ile bir değeri dönüştürürsünüz (örn. the_content, excerpt_length). add_action ve add_filter kullanarak modüllerinizi konulara bağlayabilirsiniz.',
    category: 'wordpress',
    priority: 8,
  },
  {
    id: 'k-wp-post-type',
    intent: 'wp-post-type',
    keywords: ['post type', 'custom post type', 'cpt', 'ileti tipi', 'özel ileti tipi'],
    answer:
      'Özel ileti tipleri register_post_type ile kurulur. functions.php içinde register_post_type("özel_tip", [...]) çağrısı ile tanımlayın; supported görünümleri, rewrite ve labels ayarlarını verin. Sonra listelenmesi gereken yerlerde query\'yi WP_Query ile özelleştirebilirsiniz.',
    category: 'wordpress',
    priority: 7,
  },
  {
    id: 'k-wp-rest',
    intent: 'wp-rest',
    keywords: ['rest', 'rest api', 'api endpoint', 'tümleğe'],
    answer:
      'REST API endpoint\'leri register_rest_route ile tanımlanır. functions.php veya bir eklenti dosyasında register_rest_route("/eximera/v1", "/data", [ "methods" => "GET", "callback" => ... ]) gibi bir kurulum yapılır; callback içinde get_posts, get_post_meta gibi veritabanı işlemleriyle gerçek veriyi döndürün.',
    category: 'wordpress',
    priority: 6,
  },
  {
    id: 'k-wp-ajax',
    intent: 'wp-ajax',
    keywords: ['ajax', 'admin-ajax', 'dinamik', 'geri dönüm'],
    answer:
      'AJAX istekleri için wp_ajax_ ve wp_ajax_nopriv_ action\'larını kaydedin. functions.php içinde add_action("wp_ajax_veri_getir", "callback_fonksiyonu") ile dinleyin ve callback içinde echo ile JSON çıktısı bırakın. Önbellekteki veri için wp_localize_script kullanın.',
    category: 'wordpress',
    priority: 6,
  },
  {
    id: 'k-help',
    intent: 'help',
    keywords: ['yardım', 'help', 'nasıl', 'how', 'nere', 'rehber'],
    answer:
      'Bu yardımcı kural tabanlı bir asistandır; Sistem, Portal, Sipariş Operasyonları, Teklif, Belge, Bildirim, Güvenlik ve WordPress geliştirme konularında bilgi havuzundan yanıt verir. Sorunu şimdiki dilde yazın — eşleşen bilgi havuzu girişi yoksa, destek ekibine yönlendirileceğini lütfen unutmayın.',
    category: 'system',
    priority: 8,
  },
  {
    id: 'k-greeting',
    intent: 'greeting',
    keywords: ['merhaba', 'hello', 'hi', 'selâm', 'günaydın'],
    answer:
      'Merhaba! EXIMERA Supply Chain kural tabanlı asistanınıza hoş geldiniz. Sipariş operasyonları, portal girişi, teklif süreci, belgeler veya WordPress güvenliği ile ilgili sorularınızı sorabilirsiniz — bilgi havuzundan doğrudan yanıt alacaksınız.',
    category: 'system',
    priority: 5,
  },
  {
    id: 'k-incoterms-fob',
    intent: 'incoterms-fob',
    keywords: ['fob', 'incoterms fob', 'fob ne demek', 'free on board'],
    answer:
      'FOB (Free On Board — Incoterms 2020): Satıcı malları yükleme limanında gemiye teslim eder; Risk tam olarak geminin bordasında alıcıya geçer. Navlun, sigorta, varış limanı masrafları ve ithalat gümrük işlemleri ALICIYA aittir. Bu projede FOB siparişlerde EXIMERA yükleme, gözetim ve belge akışını yönetir; navlun ve sigorta planlaması müşteriyle koordine edilir. ⓘ Bilgiler genel bilgilendirmedir; ticari geçerlilik tarihi işlem bazlıdır ve gümrük/hukuki konularda EXIMERA dış ticaret uzmanının onaylı görüşü esas alınır.',
    category: 'trade',
    priority: 8,
  },
  {
    id: 'k-incoterms-cif',
    intent: 'incoterms-cif',
    keywords: ['cif', 'incoterms cif', 'cost insurance freight', 'cif ne demek'],
    answer:
      'CIF (Cost, Insurance and Freight — Incoterms 2020): Satıcı navlunu ve varış limanına kadar sigortayı öder; ANCAK risk yükleme limanında gemiye teslimde alıcıya geçer (CIF teslimde risk-navlun ayrımı en çok karıştırılan konudur). İthalat gümrük vergileri ve varış sonrası masraflar alıcıdadır. Bu projede CIF siparişlerde sigorta poliçesi ve konşimento EXIMERA tarafından belge merkezine yüklenir. ⓘ Bilgiler genel bilgilendirmedir; güncellik işlem bazlıdır ve hukuki konularda EXIMERA uzman onayı esas alınır.',
    category: 'trade',
    priority: 8,
  },
  {
    id: 'k-incoterms-exw',
    intent: 'incoterms-exw',
    keywords: ['exw', 'incoterms exw', 'ex works', 'exw ne demek'],
    answer:
      'EXW (Ex Works — Incoterms 2020): Satıcı malını kendi tesisinde paketlenmiş şekilde hazır bırakır; yükleme, taşıma, ihracat gümrüğü dahil tüm masraflar ve risk ALICIYA aittir (en düşük satıcı yükümlülüğü). Bu projede EXW siparişlerde alıcı veya alıcının forwarder\'ı fabrika çıkışını planlar; EXIMERA yükleme öncesi kalite kontrol ve belge desteği sunar. ⓘ Genel bilgilendirme; işlem bazlı geçerlilik ve uzman onayı notu geçerlidir.',
    category: 'trade',
    priority: 8,
  },
  {
    id: 'k-incoterms-ddp',
    intent: 'incoterms-ddp',
    keywords: ['ddp', 'incoterms ddp', 'delivered duty paid', 'ddp ne demek'],
    answer:
      'DDP (Delivered Duty Paid — Incoterms 2020): Satıcı malları ithalat gümrüğü tamamlanmış ve vergileri ödenmiş şekilde varış noktasında teslim eder (en yüksek satıcı yükümlülüğü). İthalat vergisi, KDV ve gümrük masrafları satıcıdadır. Bu projede DDP siparişlerde EXIMERA gümrük süreçlerini yönetir; teslimat bildirimi panel üzerinden yapılır. ⓘ Genel bilgilendirme; gümrük mevzuatı ülke bazlı değişebilir — EXIMERA uzman onayı esastır.',
    category: 'trade',
    priority: 8,
  },
  {
    id: 'k-akreditif-ucp600',
    intent: 'akreditif-ucp600',
    keywords: ['akreditif', 'lc', 'l/c', 'ucp 600', 'ucp600', 'letter of credit', 'isbp'],
    answer:
      'Akreditif (L/C — UCP 600): Bankalar arası taahhüttür; ödeme, akreditif şartlarına UYGUN görülen belgelerin sunulması halinde yapılır (malın fiziksel durumu değil, belge uyumu esasdır — UCP 600 md. 5). ISBP 821 belge inceleme pratiklerini düzenler. Kritik noktalar: son nakliye tarihi, ibraz süresi (UCP 600 md. 14c), uygunsuz belge (discrepancy) riski ve şartlı ödeme türleri (görüşünde/kabulli vadeli). Bu projede akreditifli siparişlerde belge seti EXIMERA tarafından hazırlanır ve belge merkezinden paylaşılır. ⓘ Bilgiler genel bilgilendirmedir; güncellik bilgisi işlem bazlıdır — akreditif metni ve banka onayı esastır, kesin hukuki değerlendirme EXIMERA uzman personeline aittir.',
    category: 'trade',
    priority: 8,
  },
  {
    id: 'k-odeme-yontemleri',
    intent: 'odeme-yontemleri',
    rev: 2,
    keywords: ['ödeme yöntem', 'ödeme şekli', 'ödeme koşul', 'payment terms', 'havale', 'swift', 'cad', 'd/p', 'd/a', 'mal mukabili', 'vadeli', 'peşin'],
    answer:
      'Uluslararası ödeme yöntemleri (risk sırasıyla): Peşin Havale/SWIFT (alıcı riski en düşük), Akreditif L/C (banka taahhüdü), CAD (Belge Karşılığı Ödeme), D/P (Mal Mukabili Belge — mallar ödeme yapmadan teslim edilmez), D/A (Vadeli Mal Mukabili — mal teslim edilir, alıcı vade sonunda öder; satıcı için yüksek risk), Açık Hesap. Portalda ödeme planınız taksitler halinde görüntülenir; ödeme bildirimi yapabilirsiniz ancak ödeme EXIMERA doğrulaması ile kesinleşir. ⓘ Genel bilgilendirme; işlem bazlı şartlar teklif/sipariş metninde esas alınır.',
    category: 'trade',
    priority: 7,
  },
  {
    id: 'k-gumruk-belgeleri',
    intent: 'gumruk-belgeleri',
    keywords: ['gümrük', 'ithalat belgeleri', 'ihracat belgeleri', 'gümrük beyannamesi', 'menşe', 'atr', 'eur1', 'eur.1'],
    answer:
      'Temel dış ticaret belgeleri: Ticari Fatura, Çeki Listesi, Konşimento (B/L) / AWB / CMR, Menşe Şahadetnamesi (gümrük indirimi için EUR.1 / ATR / Form A ayrımı anlaşma bazlıdır), Sigorta Poliçesi, Gümrük Beyannamesi, sektöre özel sertifikalar (fitosaniter, sağlık, analiz — CoA). Portalın Belge Merkezi\'nde kategorilere ayrılmış olarak bulunur; eksik belge uyarısı alırsınız. ⓘ Genel bilgilendirme; ülke/ürün bazlı güncel mevzuat için EXIMERA gümrük uzmanının onaylı görüşü esastır (güncellik tarihi işlem bazlıdır).',
    category: 'trade',
    priority: 7,
  },
  {
    id: 'k-sigorta-yukumluluk',
    intent: 'sigorta-yukumluluk',
    keywords: ['sigorta', 'nakliyat sigortası', 'cargo insurance', 'poliçe', 'ticari risk'],
    answer:
      'Nakliyat sigortası Incoterms 2020 ile bağlantılıdır: CIF/CIP\'te satıcı minimum teminat sağlar (CIP için Incoterms 2020\'de artırılmış kapsam — Clauses A); FOB/EXW\'de sigorta alıcı sorumluluğundadır. Poliçe, hasar anında ihbar yükümlülüğü ve survey raporu talep hakkı içerir. Bu projede sigorta poliçesi belge merkezine yüklenir ve sigorta ile ilgili talepler destek bölümünden iletilebilir. ⓘ Genel bilgilendirme; poliçe şartları ve ülke mevzuatı işlem bazlıdır — EXIMERA uzman onayı esastır.',
    category: 'trade',
    priority: 7,
  }
];

/** Bilgi havuzu seed\'lenir; mevcut kayıtlar korunur. */
// P3.6 dersi: seed hem server.ts hem apiApp'ten çağrılıyordu — eşzamanlı çift çalışma
// KB'de yinelenen satırlar bırakıyordu. Tek uçuşlu guard ile yalnız BİR kez çalışır.
let seedOnce: Promise<void> | null = null;
export function ensureKnowledgeSeeded(): Promise<void> {
  seedOnce ??= seedKnowledgeBase().catch(e => { seedOnce = null; throw e; });
  return seedOnce;
}

export async function seedKnowledgeBase(): Promise<void> {
  const db = getPortalStore();
  // KAYIT ID DERSİ: addRecord payload'daki statik 'k-*' id'yi üretilen uuid'in ÜZERİNE yazar;
  // bu yüzden silme/uyarlama kayıt KOLON id'si üzerinden yapılır (payload id'si değil).
  const rows = db.db.prepare("SELECT id, payload FROM records WHERE collection='ai:knowledge'").all() as Array<{ id: string; payload: string }>;
  const parsed = rows.map(r => { try { return { rid: r.id, ...(JSON.parse(r.payload) as KnowledgeEntry & { rev?: number }) }; } catch { return null; } }).filter((x): x is { rid: string } & KnowledgeEntry & { rev?: number } => !!x && !!x.intent);
  const byIntent = new Map<string, Array<{ rid: string } & KnowledgeEntry & { rev?: number }>>();
  for (const e of parsed) { const list = byIntent.get(e.intent) || []; list.push(e); byIntent.set(e.intent, list); }
  for (const entry of DEFAULT_KNOWLEDGE) {
    const list = byIntent.get(entry.intent) || [];
    const cur = list[0];
    // Aynı intent'ten çok satır veya rev farkı → hepsi silinip tek güncel satır yazılır.
    const needsUpsert = !cur || list.length > 1 || (typeof entry.rev === 'number' && entry.rev !== cur.rev);
    if (!needsUpsert) continue;
    for (const row of list) db.db.prepare('DELETE FROM records WHERE id=? AND collection=?').run(row.rid, 'ai:knowledge');
    const { id: _staticId, ...entryBody } = entry;
    await db.addRecord('ai:knowledge', entryBody);
  }
}

export async function getKnowledgeBase(): Promise<KnowledgeEntry[]> {
  const db = getPortalStore();
  const stored = await db.records<KnowledgeEntry>('ai:knowledge');
  const base = stored.length ? stored : DEFAULT_KNOWLEDGE;
  // P3.6: admin onaylı eş anlamlar (ai:knowledge_syn) KB anahtar kelimelerine katılır —
  // ayrı koleksiyonda tutulur; rev senkronu eş anlamları silmez.
  const syn = await db.records<{ intent?: string; keyword?: string }>('ai:knowledge_syn');
  if (!syn.length) return base;
  return base.map(e => {
    const extra = syn.filter(s0 => s0.intent === e.intent && s0.keyword).map(s0 => String(s0.keyword).toLowerCase().trim()).filter(k0 => k0 && !e.keywords.some(k => k.toLowerCase() === k0));
    return extra.length ? { ...e, keywords: [...e.keywords, ...extra] } : e;
  });
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/[^a-zçğıöşü0-9\s]/g, ' ');
}

function scoreEntry(text: string, entry: KnowledgeEntry): number {
  const t = normalize(text);
  let score = 0;
  for (const kw of entry.keywords) {
    const k = normalize(kw);
    if (!k) continue;
    if (t.includes(k)) score += k.split(/\s+/).length + 1;
  }
  return score * (entry.priority / 10);
}

export async function matchKnowledge(text: string, opts?: { category?: string }): Promise<{ entry: KnowledgeEntry; score: number } | null> {
  let best: KnowledgeEntry | null = null;
  let bestScore = 0;
  for (const entry of await getKnowledgeBase()) {
    if (opts?.category && entry.category !== opts.category) continue;
    const s = scoreEntry(text, entry);
    if (s > bestScore) { bestScore = s; best = entry; }
  }
  return best && bestScore > 0 ? { entry: best, score: bestScore } : null;
}

// ---------------------------------------------------------------------------
// Theme analizi — deterministik dosya içi kural seti
// ---------------------------------------------------------------------------

export interface ThemeCheck { item: string; status: 'success' | 'warning' | 'error'; message: string; }
export interface SecurityFinding { severity: 'low' | 'medium' | 'high'; description: string; recommendation: string; }

const ESSENTIAL_FILES = ['style.css', 'index.php', 'functions.php', 'header.php', 'footer.php'];
const RECOMMENDED_FILES = ['single.php', 'page.php', 'sidebar.php'];

export function analyzeTheme(files: Record<string, string>): {
  score: number;
  checklist: ThemeCheck[];
  securityFindings: SecurityFinding[];
  feedbackMarkdown: string;
} {
  const names = Object.keys(files);
  const has = (n: string) => names.includes(n);
  const all = Object.values(files).join('\n');
  const count = (re: RegExp) => (all.match(re) || []).length;

  const checklist: ThemeCheck[] = [];
  const securityFindings: SecurityFinding[] = [];

  // 1. Yapı bütünlüğü
  for (const f of ESSENTIAL_FILES) {
    if (has(f)) checklist.push({ item: `${f} mevcut`, status: 'success', message: 'Tema için zorunlu dosya bulunadı.' });
    else checklist.push({ item: `${f} mevcut`, status: 'error', message: `Zorunlu dosya "${f}" eksik.` });
  }
  for (const f of RECOMMENDED_FILES) {
    if (has(f)) checklist.push({ item: `${f} mevcut`, status: 'success', message: 'Tema dosyası eklendi.' });
    else checklist.push({ item: `${f} mevcut`, status: 'warning', message: `"${f}" dosyası eklenmemiş — isteğe bağlı ama faydalı.` });
  }

  // 2. style.css header kontrolü
  const styleCss = files['style.css'] || '';
  if (styleCss) {
    const themeNameOk = /Theme Name\s*:/i.test(styleCss);
    const versionOk = /Version\s*:/i.test(styleCss);
    checklist.push({
      item: 'style.css header tanımlı',
      status: themeNameOk && versionOk ? 'success' : 'warning',
      message: themeNameOk && versionOk ? 'Theme Name ve Version tanımlı.' : 'Theme Name / Version eksik. Tema header formatına uygun değil.',
    });
    if (!themeNameOk) securityFindings.push({
      severity: 'medium',
      description: 'style.css içinde Theme Name tanımı yok; WordPress temayı tanımayabilir.',
      recommendation: 'style.css en üstte "Theme Name: ..." ve "Version: ..." satırları ekleyin.',
    });
  }

  // 3. Güvenlik ve en iyi pratikler
  const escapeCount = count(/esc_html|esc_attr|esc_url|wp_kses/);
  if (escapeCount > 0) {
    checklist.push({ item: 'Escape/filtreleme kullanımı', status: 'success', message: `${escapeCount} adet escape/filtreleme çağrısı bulunadı.` });
  } else {
    checklist.push({ item: 'Escape/filtreleme kullanımı', status: 'error', message: 'Hiç escape fonksiyonu (esc_html, esc_attr, esc_url, wp_kses) kullanılmadı.' });
    securityFindings.push({
      severity: 'high',
      description: 'Çıktılarda escape/filtreleme yok; XSS riski var.',
      recommendation: 'Tüm kullanıcı veri çıktılarını esc_html(), esc_attr(), esc_url() veya wp_kses ile koruyun.',
    });
  }

  const enqueueCount = count(/wp_enqueue_script|wp_enqueue_style/);
  if (enqueueCount > 0) {
    checklist.push({ item: 'wp_enqueue kullanımı', status: 'success', message: `wp_enqueue_script/style ${enqueueCount} çağrısı bulundu.` });
  } else {
    checklist.push({ item: 'wp_enqueue kullanımı', status: 'warning', message: 'wp_enqueue_script/style kullanılmadı; assets doğrudan etiketle yüklenmiş olabilir.' });
    securityFindings.push({
      severity: 'medium',
      description: 'Asset yükleme wp_enqueue_* üzerinden değil.',
      recommendation: 'functions.php içinde wp_enqueue_scripts action\'u ile script/style kaydedin.',
    });
  }

  const i18nCount = count(/__(\s*[\s\S]{0,2}[\'"][^\'"]+[\'"])|_e\(/);
  if (i18nCount > 0) {
    checklist.push({ item: 'Yerelleştirme hook\'ları', status: 'success', message: `${i18nCount} adet __()/_e() çağrısı bulundu.` });
  } else {
    checklist.push({ item: 'Yerelleştirme hook\'ları', status: 'warning', message: 'Yerelleştirme hook\'ları (__)/_e()) kullanılmadı.' });
  }

  const nonceCount = count(/wp_verify_nonce|check_admin_referer|wp_nonce_field|wp_nonce_verify/);
  if (nonceCount > 0) {
    checklist.push({ item: 'Nonce doğrulaması', status: 'success', message: `${nonceCount} adet nonce çağrısı bulundu.` });
  } else {
    checklist.push({ item: 'Nonce doğrulaması', status: 'warning', message: 'Nonce doğrulaması kullanılmadı — form提交lerinde CSRF koruması yok.' });
    securityFindings.push({
      severity: 'medium',
      description: 'Form提交lerinde nonce doğrulaması yok; CSRF riski var.',
      recommendation: 'Formlarda wp_nonce_field kullanın, işlemlerde wp_verify_nonce ile doğrulayın.',
    });
  }

  // 4. Hata desteği — PHP tag dengesizliği
  const openTags = count(/<\?php/g);
  const closeTags = count(/<\?\s*$/gm);
  if (closeTags > openTags) {
    checklist.push({ item: 'PHP etiket dengesi', status: 'error', message: `${closeTags} adet kapanış etiketi, ${openTags} açılış etiketinden fazla —标签 hatası olabilir.` });
  } else {
    checklist.push({ item: 'PHP etiket dengesi', status: 'success', message: 'PHP açılış/kapanış etiketleri dengeli görünüyor.' });
  }

  // Skor hesaplama (0-100)
  let score = 0;
  for (const c of checklist) {
    if (c.status === 'success') score += 100 / checklist.length;
    else if (c.status === 'warning') score += 40 / checklist.length;
  }
  score = Math.max(0, Math.min(100, Math.round(score)));

  const passed = checklist.filter((c) => c.status === 'success').length;
  const warnings = checklist.filter((c) => c.status === 'warning').length;
  const errors = checklist.filter((c) => c.status === 'error').length;

  const feedbackMarkdown = [
    `## Tematik Analiz Raporu`,
    ``,
    `**Genel Puan: ${score}/100**`,
    ``,
    `| Durum | Adet |`,
    `|---|---|`,
    `| Başarılı | ${passed} |`,
    `| Uyarı | ${warnings} |`,
    `| Hata | ${errors} |`,
    ``,
    `### Özet`,
    `- Yapı bütünlüğü: ${ESSENTIAL_FILES.every(has) ? 'tüm zorunlu dosyalar mevcut' : 'eksiği bulunan dosya(lar) var'}.`,
    `- Güvenlik: ${securityFindings.length === 0 ? 'temelde bir risk ünlüsü yog' : `${securityFindings.length} adet güvenlik bulgusu`}.`,
    errors === 0 ? '- Sorunsuz görünen alanlar arasında error seviyesi bulunmuyor.' : '- Hata seviyesinde bulgulara öncelik verilmeli.',
    ``,
    securityFindings.length
      ? `### Güvenlik Bulguları`
      : `### Güvenlik Bulguları`,
    securityFindings.map((f) => `- **${f.severity.toUpperCase()}:** ${f.description} → Öneri: ${f.recommendation}`).join('\n'),
    ``,
    `### Önerilen Sonraki Adımlar`,
    `1. ${errors > 0 ? 'Hata seviyesinde bulguları önce düzeltin.' : 'Uyarıları gözden geçirin.'}`,
    `2. Escape/filtreleme olmayan çıkış noktalarını ekleyin.`,
    `3. Form提交lerinde nonce doğrulaması ekleyin.`,
    `4. Tema yapısını tamamlayarak test edin.`,
  ].join('\n');

  return { score, checklist, securityFindings, feedbackMarkdown };
}

// ---------------------------------------------------------------------------
// Kod üretici — anahtar kelime ile seçilen kural tabanlı iskeletler
// ---------------------------------------------------------------------------

interface CodeTemplate {
  id: string;
  keywords: string[];
  detectedFile: string;
  fileType: 'theme' | 'plugin';
  code: string;
  explanation: string;
  integrationSnippet?: string;
}

function tplPlugin(): CodeTemplate {
  return {
    id: 'plugin-skeleton',
    keywords: ['plugin', 'eklenti', 'plugin dosya', 'wp plugin'],
    detectedFile: 'eximera-plugin/eximera-plugin.php',
    fileType: 'plugin',
    code: `<?php
/**
 * Plugin Name: Eximera Yardımcı Eklenti
 * Description: Kural tabanlı yardımcı eklenti iskeleti.
 * Version: 1.0.0
 * Author: EXIMERA
 * License: GPL-2.0+
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit; // Direkt erişim kapalı.
}

define( 'EXIMERA_PLUGIN_VERSION', '1.0.0' );

/** Giriş esnemensi. */
function eximera_plugin_init() {
    add_action( 'init', 'eximera_plugin_boot' );
}

function eximera_plugin_boot() {
    // Tema/eklenti özel başlangıç mantığı burada.
}

eximera_plugin_init();
`,
    explanation:
      'WordPress eklenti iskeleti oluşturuldu. Plugin Header ile standart alanlar dolduruldu, giriş kontrolü (ABSPATH) ve version tanımlantı eklendi. Eklenti dosyasını wp-content/plugins/ altında kurulumdan sonra etkinleştirebilirsiniz.',
  };
}

function tplCustomizer(): CodeTemplate {
  return {
    id: 'customizer',
    keywords: ['customizer', 'kültür', 'ayar paneli', 'theme options', 'tema ayar'],
    detectedFile: 'functions.php',
    fileType: 'theme',
    code: `<?php
/** Tema ayar paneli — WordPress Customizer iskeleti. */
if ( ! function_exists( 'eximera_customize_register' ) ) {
    add_action( 'customize_register', 'eximera_customize_register' );
}

function eximera_customize_register( $wp_customize ) {
    $wp_customize->add_section( 'eximera_theme_options', [
        'title'    => __('Tema Seçenekleri', 'eximera'),
        'priority' => 30,
    ] );

    $wp_customize->add_setting( 'eximera_footer_text', [
        'default'           => '',
        'sanitize_callback' => 'sanitize_text_field',
    ] );
    $wp_customize->add_control( 'eximera_footer_text', [
        'label'   => __('Ayak Altı Yazısı', 'eximera'),
        'section' => 'eximera_theme_options',
        'type'    => 'text',
    ] );
}
`,
    explanation:
      'Customizer üzerinden temala ayar paneli eklendi. sanitize_callback ile kullanıcı girdileri filtrelenir; outputta esc_html ile kullanılır. Ayar değerini footer.php içinde get_theme_mod( "eximera_footer_text" ) ile okursanız güvenli çıkış yapabilirsiniz.',
  };
}

function tplShortcode(): CodeTemplate {
  return {
    id: 'shortcode',
    keywords: ['shortcode', 'kod parçacığı', 'özel shortcode'],
    detectedFile: 'functions.php',
    fileType: 'theme',
    code: `<?php
/** Shortcode iskeleti — [eximera_veri] ileKullanılır. */
add_shortcode( 'eximera_veri', 'eximera_shortcode_render' );

function eximera_shortcode_render( $atts ) {
    $atts = shortcode_atts( [
        'tip' => 'tüm',
    ], $atts, 'eximera_veri' );

    // Kural tabanlı veri işleme mantığı burada.
    $html = '<div class="eximera-shortcode" data-tip="' . esc_attr( $atts['tip'] ) . '">';
    $html .= '<p>' . esc_html__( 'Verilen tip için içerik burada görünür.', 'eximera' ) . '</p>';
    $html .= '</div>';

    return $html;
}
`,
    explanation:
      'Shortcode iskeleti oluşturuldu. shortcode_atts ile rota parametreleri güvenli şekilde处理 edilir, çıktı esc_html/esc_attr ile koru olmuştur. Tema herhangi bir yerinde [eximera_veri tip="..."] ile kullanılabilir.',
  };
}

function tplMetaBox(): CodeTemplate {
  return {
    id: 'metabox',
    keywords: ['meta box', 'metabox', 'yan panel', 'özel alan'],
    detectedFile: 'functions.php',
    fileType: 'theme',
    code: `<?php
/** Meta Box iskeleti — gönderi ve sayfalarda özel alan paneli. */
add_action( 'add_meta_boxes', 'eximera_add_meta_boxes' );

function eximera_add_meta_boxes() {
    add_meta_box(
        'eximera_special_field',
        __('Eximera Özel Alan', 'eximera'),
        'eximera_meta_box_render',
        ['post', 'page'],
        'side',
        'default'
    );
}

function eximera_meta_box_render( $post ) {
    wp_nonce_field( 'eximera_meta_box', 'eximera_meta_box_nonce' );
    $value = get_post_meta( $post->ID, '_eximera_special_field', true );
    echo '<label for="eximera_special_field">' . esc_html__('Özel Alan', 'eximera') . '</label>';
    echo '<input type="text" id="eximera_special_field" name="eximera_special_field" value="' . esc_attr( $value ) . '" />';
}

add_action( 'save_post', 'eximera_save_meta_box' );
function eximera_save_meta_box( $post_id ) {
    if ( ! wp_verify_nonce( $_POST['eximera_meta_box_nonce'] ?? '', 'eximera_meta_box' ) ) return;
    if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) return;
    if ( ! current_user_can( 'edit_post', $post_id ) ) return;
    if ( isset( $_POST['eximera_special_field'] ) ) {
        update_post_meta( $post_id, '_eximera_special_field', sanitize_text_field( $_POST['eximera_special_field'] ) );
    }
}
`,
    explanation:
      'Meta Box iskeleti kuruldu. Alan gösterimi wp_nonce_field ile korunur, kaydı wp_verify_nonce ve current_user_can ile doğrulanır, değer sanitize_text_field ile filtrelenir. Gönderi/sayfa düzeyinde özel alan ekleyebilirsiniz.',
  };
}

function tplPostType(): CodeTemplate {
  return {
    id: 'custom-post-type',
    keywords: ['post type', 'cpt', 'custom post type', 'özel ileti tipi'],
    detectedFile: 'functions.php',
    fileType: 'theme',
    code: `<?php
/** Özel ileti tip tanımı. */
add_action( 'init', 'eximera_register_post_types' );

function eximera_register_post_types() {
    register_post_type( 'eximera_item', [
        'labels' => [
            'name'          => __('Eximera Kayıtları', 'eximera'),
            'singular_name' => __('Kayıt', 'eximera'),
        ],
        'public'        => true,
        'has_archive'   => true,
        'supports'      => ['title', 'editor', 'thumbnail'],
        'menu_icon'     => 'dashicons-store',
        'rewrite'       => ['slug' => 'eximera-items'],
    ] );
}
`,
    explanation:
      'Özel ileti tipi register_post_type ile tanımlandı. Labels yerelleştirme için __() ile verildi, public ile erişilebilir yapıldı. WP_Query ile liste ve detay sayfalarında kullanılabilir.',
  };
}

function tplTaxonomy(): CodeTemplate {
  return {
    id: 'custom-taxonomy',
    keywords: ['taxonomy', 'kategori', 'özel sınıf', 'custom taxonomy'],
    detectedFile: 'functions.php',
    fileType: 'theme',
    code: `<?php
/** Özel sınıf (taxonomy) tanımı. */
add_action( 'init', 'eximera_register_taxonomies' );

function eximera_register_taxonomies() {
    register_taxonomy( 'eximera_category', ['post', 'eximera_item'], [
        'labels' => [
            'name'          => __('Eximera Kategorileri', 'eximera'),
            'singular_name' => __('Kategori', 'eximera'),
        ],
        'public'        => true,
        'hierarchical'  => true,
        'show_in_rest'  => true,
    ] );
}
`,
    explanation:
      'Özel sınıf register_taxonomy ile tanımlandı. show_in_rest ile REST API üzerinden de erişilebilir, hierarchical ile katmanlı kategori yapısını destekler.',
  };
}

function tplRestApi(): CodeTemplate {
  return {
    id: 'rest-api',
    keywords: ['rest', 'rest api', 'api endpoint', 'rest endpoint'],
    detectedFile: 'functions.php',
    fileType: 'theme',
    code: `<?php
/** REST API endpoint iskeleti. */
add_action( 'rest_api_init', 'eximera_rest_routes' );

function eximera_rest_routes() {
    register_rest_route( 'eximera/v1', '/items', [
        'methods'             => 'GET',
        'callback'            => 'eximera_rest_items_get',
        'permission_callback' => '__return_true',
    ] );
}

function eximera_rest_items_get( WP_REST_Request $request ) {
    $items = get_posts([
        'post_type'      => 'eximera_item',
        'post_status'    => 'publish',
        'posts_per_page' => 10,
    ]);
    $data = array_map(function ( $post ) {
        return [
            'id'    => $post->ID,
            'title' => get_the_title( $post ),
        ];
    }, $items);
    return rest_ensure_response( $data );
}
`,
    explanation:
      'REST API endpoint tanımı oluşturuldu. register_rest_route ile /eximera/v1/items yolu kaydedildi, callback gerçek veritabanı verisini WP_Query ile döndürür. permission_callback ile erişim kontrolü yapılandırılabilir.',
  };
}

function tplAjax(): CodeTemplate {
  return {
    id: 'ajax',
    keywords: ['ajax', 'admin-ajax', 'dinamik istek'],
    detectedFile: 'functions.php',
    fileType: 'theme',
    code: `<?php
/** AJAX iskeleti — wp_ajax_/wp_ajax_nopriv_ action\'ları. */
add_action( 'wp_ajax_eximera_fetch_data', 'eximera_ajax_fetch' );
add_action( 'wp_ajax_nopriv_eximera_fetch_data', 'eximera_ajax_fetch' );

function eximera_ajax_fetch() {
    // Kural tabanlı veri işleme mantığı burada.
    $result = [
        'status' => 'ok',
        'data'   => 'İstenen veri burada.',
    ];
    wp_send_json( $result );
}
`,
    explanation:
      'AJAX iskeleti kuruldu. wp_ajax_ ile kayıtlı kullanıcı, wp_ajax_nopriv_ ile kayıtlı olmayan kullanıcılar için action\'lar eklendi. Callback içinde wp_send_json ile JSON çıktısı bırakılır; frontend fetch ile çağrılabilir.',
  };
}

function tplWidget(): CodeTemplate {
  return {
    id: 'widget',
    keywords: ['widget', 'görünüm ünite', 'sidebar ünite'],
    detectedFile: 'functions.php',
    fileType: 'theme',
    code: `<?php
/** Widget iskeleti. */
add_action( 'widgets_init', 'eximera_register_widgets' );

function eximera_register_widgets() {
    register_widget( 'Eximera_Widget' );
}

class Eximera_Widget extends WP_Widget {
    public function __construct() {
        parent::__construct(
            'eximera_widget',
            __('Eximera Görünüm Ünite', 'eximera'),
            ['description' => __('Kural tabanlı görünüm ünitesi', 'eximera')]
        );
    }

    public function widget( $args, $instance ) {
        echo $args['before_widget'];
        echo $args['before_title'] . esc_html( $instance['title'] ?? '' ) . $args['after_title'];
        echo '<div class="eximera-widget-body">' . esc_html__( 'Ünite içeriği burada.', 'eximera' ) . '</div>';
        echo $args['after_widget'];
    }

    public function form( $instance ) {
        $title = $instance['title'] ?? '';
        ?>
        <p>
            <label for="<?php echo esc_attr( $this->get_field_id('title') ); ?>"><?php esc_html_e('Başlık', 'eximera'); ?></label>
            <input class="widefat" id="<?php echo esc_attr( $this->get_field_id('title') ); ?>" type="text" value="<?php echo esc_attr( $title ); ?>" name="<?php echo esc_attr( $this->get_field_name('title') ); ?>" />
        </p>
        <?php
    }
}
`,
    explanation:
      'WP_Widget tabanlı görünüm ünitesi tanımı. form metodu nonce/escape ile koru olmuştur, widget çıktısı esc_html ile escape edilir. Tema sidebar\'ında aktif edilebilir.',
  };
}

function tplEnqueue(): CodeTemplate {
  return {
    id: 'enqueue',
    keywords: ['enqueue', 'wp_enqueue', 'script yükle', 'style yükle', 'asset'],
    detectedFile: 'functions.php',
    fileType: 'theme',
    code: `<?php
/** Asset yükleme — wp_enqueue_scripts action\'ı. */
function eximera_assets() {
    wp_enqueue_style(
        'eximera-style',
        get_stylesheet_uri(),
        [],
        '1.0.0'
    );

    wp_enqueue_script(
        'eximera-script',
        get_template_directory_uri() . '/assets/js/eximera.js',
        [],
        '1.0.0',
        true
    );
}
add_action( 'wp_enqueue_scripts', 'eximera_assets' );
`,
    explanation:
      'Asset yükleme iskeleti: stil ve script wp_enqueue_* üzerinden wp_enqueue_scripts action\'undan yüklendi. Tema dosyalarında doğrudan <script>/<link> etiketi kullanılmaz, WordPress versiyon ve dependent yönetimi devreye girer.',
  };
}

function tplSecurityHelper(): CodeTemplate {
  return {
    id: 'security-helper',
    keywords: ['security', 'güvenlik', 'escape', 'esc_html', 'helper', 'helper functions'],
    detectedFile: 'functions.php',
    fileType: 'theme',
    code: `<?php
/** Güvenlik yardımcı fonksiyonları — escape ve filtreleme. */
if ( ! function_exists( 'eximera_safe_text' ) ) {
    function eximera_safe_text( string $value ): string {
        return esc_html( sanitize_text_field( $value ) );
    }
}

if ( ! function_exists( 'eximera_safe_attr' ) ) {
    function eximera_safe_attr( string $value ): string {
        return esc_attr( sanitize_text_field( $value ) );
    }
}

if ( ! function_exists( 'eximera_safe_url' ) ) {
    function eximera_safe_url( string $value ): string {
        return esc_url_raw( sanitize_text_field( $value ) );
    }
}

if ( ! function_exists( 'eximera_safe_html' ) ) {
    function eximera_safe_html( string $value, string $allowed = 'p,br,strong,em,a[href]' ): string {
        return wp_kses_post( wp_kses_post( $value ), $allowed );
    }
}

if ( ! function_exists( 'eximera_form_nonce' ) ) {
    function eximera_form_nonce( string $action = 'eximera_form' ): void {
        wp_nonce_field( $action );
    }
}

if ( ! function_exists( 'eximera_verify_nonce' ) ) {
    function eximera_verify_nonce( string $token, string $action = 'eximera_form' ): bool {
        return is_string( $token ) && wp_verify_nonce( $token, $action );
    }
}
`,
    explanation:
      'Tema geneli security helper seti eklendi. Çıktılar esc_html/esc_attr/esc_url/wp_kses ile korunur, nonce doğrulama için yardımcı fonksiyonlar sağlanır. Tüm çıktı noktalarında bu fonksiyonları kullanarak XSS ve CSRF riskleri azaltılır.',
  };
}

function tplSettingsPage(): CodeTemplate {
  return {
    id: 'settings-page',
    keywords: ['settings', 'ayarlar sayfası', 'options page', 'menü ayar'],
    detectedFile: 'functions.php',
    fileType: 'theme',
    code: `<?php
/** Ayarlar sayfası — options.php üzerinden. */
add_action( 'admin_menu', 'eximera_admin_menu' );

function eximera_admin_menu() {
    add_menu_page(
        __('Eximera Ayarları', 'eximera'),
        __('Ayarlar', 'eximera'),
        'manage_options',
        'eximera-settings',
        'eximera_settings_page',
        'dashicons-admin-generic',
        80
    );
}

function eximera_settings_page() {
    if ( ! current_user_can( 'manage_options' ) ) {
        wp_die( esc_html__( 'Yetkiniz yok.', 'eximera' ) );
    }
    ?>
    <div class="wrap">
        <h1><?php esc_html_e( 'Eximera Ayarları', 'eximera' ); ?></h1>
        <form method="post" action="options.php">
            <?php settings_fields( 'eximera_options_group' ); ?>
            <p>
                <label for="eximera_setting"><?php esc_html_e( 'Ayar', 'eximera' ); ?></label>
                <input type="text" id="eximera_setting" name="eximera_setting" value="<?php echo esc_attr( get_option( 'eximera_setting', '' ) ); ?>" />
            </p>
            <?php submit_button(); ?>
        </form>
    </div>
    <?php
}

add_action( 'admin_init', 'eximera_register_settings' );
function eximera_register_settings() {
    register_setting( 'eximera_options_group', 'eximera_setting', [ 'sanitize_callback' => 'sanitize_text_field' ] );
}
`,
    explanation:
      'Ayarlar sayfası iskeleti: admin menü, options.php提交i, settings_fields nonce ve register_setting ile sanitize_callback kullanımı eklendi. Tüm çıktılar escape edilmiş, nonce koruması var.',
  };
}

function tplCron(): CodeTemplate {
  return {
    id: 'cron',
    keywords: ['cron', 'schedule', 'periodik', 'zamanlanmış'],
    detectedFile: 'functions.php',
    fileType: 'theme',
    code: `<?php
/** Zamanlanmış görev (cron) iskeleti. */
if ( ! function_exists( 'eximera_cron_schedule' ) ) {
    function eximera_cron_schedule() {
        if ( ! wp_next_scheduled( 'eximera_daily_task' ) ) {
            wp_schedule_event( time() + 3600, 'daily', 'eximera_daily_task' );
        }
    }
    add_action( 'init', 'eximera_cron_schedule' );
    add_action( 'eximera_daily_task', 'eximera_cron_callback' );
}

function eximera_cron_callback() {
    // Kural tabanlı periyodik işlem mantığı burada.
}
`,
    explanation:
      'wp_schedule_event ile günlük zamanlanmış görev kaydı eklendi. Tema aktif edildiğinde schedule oluşturulur, callback fonksiyonu periyodik olarak çalışır. wp_clear_scheduled_hook ile kaldırılabilir.',
  };
}

function tplBreadcrumb(): CodeTemplate {
  return {
    id: 'breadcrumb',
    keywords: ['breadcrumb', 'yol gösterici', 'izleme'],
    detectedFile: 'functions.php',
    fileType: 'theme',
    code: `<?php
/** Yol gösterici (breadcrumb) iskeleti. */
if ( ! function_exists( 'eximera_breadcrumb' ) ) {
    function eximera_breadcrumb() {
        echo '<nav class="eximera-breadcrumb" aria-label="' . esc_attr__( 'Yol Gösterici', 'eximera' ) . '">';
        echo '<a href="' . esc_url( home_url( '/' ) ) . '">' . esc_html__( 'Anasayfa', 'eximera' ) . '</a>';

        if ( is_singular() ) {
            echo '<span aria-hidden="true">/</span>';
            echo '<span>' . esc_html( get_the_title() ) . '</span>';
        }
        echo '</nav>';
    }
}
`,
    explanation:
      'Breadcrumb iskeleti oluşturuldu. Tüm çıktılar escape ile korunur; is_singular kontrolü ile detay sayfalarında başlık gösterilir. header.php veya bir şablonda eximera_breadcrumb() çağrılabilir.',
  };
}

function tplExcerpt(): CodeTemplate {
  return {
    id: 'excerpt',
    keywords: ['excerpt', 'özet', 'özet uzunluğu', 'excerpt length'],
    detectedFile: 'functions.php',
    fileType: 'theme',
    code: `<?php
/** Özet uzunluğu filtresi. */
add_filter( 'excerpt_length', 'eximera_excerpt_length' );
function eximera_excerpt_length(): int {
    return 25; // kelime sayısı
}

add_filter( 'excerpt_more', 'eximera_excerpt_more' );
function eximera_excerpt_more( string $more ): string {
    return '&hellip;';
}
`,
    explanation:
      'Özet (excerpt) uzunluğu ve "daha fazla" etiketi filter hook\'ları ile değiştirildi. excerpt_length ile kelime sayısı, excerpt_more ile bitiş işareti ayarlandı — hem geri uyumlu hem de yerelleştirilebilir.',
  };
}

function tplThemeSupport(): CodeTemplate {
  return {
    id: 'theme-support',
    keywords: ['theme support', 'tema destek', 'supports', 'theme features'],
    detectedFile: 'functions.php',
    fileType: 'theme',
    code: `<?php
/** Tema destek özellikleri. */
function eximera_theme_setup() {
    add_theme_support( 'title-tag' );
    add_theme_support( 'post-thumbnails' );
    add_theme_support( 'automatic-feed-links' );
    add_theme_support( 'custom-logo' );
    add_theme_support( 'html5', [ 'search-form', 'comment-form', 'comment-list' ] );
    add_theme_support( 'responsive-embeds' );
    add_theme_support( 'align-wide' );
    add_theme_support( 'editor-styles' );
    add_theme_support( 'wp-block-styles' );
}
add_action( 'after_setup_theme', 'eximera_theme_setup' );
`,
    explanation:
      'Tema destek özellikleri after_setup_theme hook\'unda kaydedildi: title-tag, post-thumbnails, custom-logo, HTML5 destekleri ve blok estiloları. WordPress bu özellikleri tema mode\'unu belirlerken kullanır.',
  };
}

function tplTranslation(): CodeTemplate {
  return {
    id: 'translation',
    keywords: ['translate', 'translation', 'i18n', 'locale', 'yerelleştirme'],
    detectedFile: 'functions.php',
    fileType: 'theme',
    code: `<?php
/** Yerelleştirme kurulumu. */
function eximera_load_theme_textdomain() {
    load_theme_textdomain( 'eximera', get_template_directory() . '/languages' );
}
add_action( 'after_setup_theme', 'eximera_load_theme_textdomain' );
`,
    explanation:
      'load_theme_textdomain ile "eximera" text domain\'ı kayıtlı. Tema metinlerini __()/_e() ile geçiş yapılırsa, /languages altındaki .po/.mo dosyalarıyla çeviri uygulanabilir. style.css header\'ına da Text Domain: eximera ekleyin.',
  };
}

function tplFallback(): CodeTemplate {
  return {
    id: 'fallback',
    keywords: [],
    detectedFile: 'functions.php',
    fileType: 'theme',
    code: `<?php
/**
 * EXIMERA — Kural tabanlı iskelet.
 * Bu iskelet, isteğe bağlı özel bir kod türünü eşleştiğinde
 * kullanılır. İstenilen işlevi下面的callback altında geliştirin:
 */
function eximera_custom_hook_example() {
    // Kural tabanlı işlem mantığı buraya eklenir.
}
add_action( 'init', 'eximera_custom_hook_example' );
`,
    explanation:
      'Seçilebilen özel bir iskelet esnek bir başlangıç noktası sağlar. İstekteki anahtar kelimeleri (örn. "customizer", "shortcode", "plugin") daha spesifik iskeletlere yönlendirir; eşleşmezse bu genel iskelet döner.',
  };
}

const TEMPLATES: CodeTemplate[] = [
  tplPlugin(), tplCustomizer(), tplShortcode(), tplMetaBox(), tplPostType(),
  tplTaxonomy(), tplRestApi(), tplAjax(), tplWidget(), tplEnqueue(),
  tplSecurityHelper(), tplSettingsPage(), tplCron(), tplBreadcrumb(),
  tplExcerpt(), tplThemeSupport(), tplTranslation(),
];

export interface GeneratedCode {
  detectedFile: string;
  code: string;
  explanation: string;
  fileType: 'theme' | 'plugin';
  integrationSnippet?: string;
}

export function generateCode(
  prompt: string,
  currentFile?: string,
  files?: Record<string, string>,
  plugins?: Record<string, string>
): GeneratedCode {
  const p = normalize(prompt);
  let best: CodeTemplate | null = null;
  let bestScore = 0;
  for (const tpl of TEMPLATES) {
    let score = 0;
    for (const kw of tpl.keywords) {
      const k = normalize(kw);
      if (k && p.includes(k)) score += k.split(/\s+/).length + 1;
    }
    if (score > bestScore) { bestScore = score; best = tpl; }
  }
  const chosen = best ?? tplFallback();

  // Belirtilen dosya varsa ve template\'in dosyası farklıysa uyumlu seçim
  let detectedFile = chosen.detectedFile;
  let fileType = chosen.fileType;
  if (currentFile && files && files[currentFile]) {
    detectedFile = currentFile;
    fileType = currentFile.includes('plugin') || currentFile.endsWith('.php') && currentFile.includes('/') ? 'plugin' : 'theme';
  } else if (plugins && Object.keys(plugins).length && (p.includes('plugin') || p.includes('eklenti'))) {
    const firstPlugin = Object.keys(plugins)[0];
    if (firstPlugin) { detectedFile = firstPlugin; fileType = 'plugin'; }
  }

  return {
    detectedFile,
    code: chosen.code,
    explanation: chosen.explanation,
    fileType,
    integrationSnippet: chosen.fileType === 'plugin' ? 'require_once( plugin_dir_path( __FILE__ ) . "eximera-plugin/eximera-plugin.php" );' : undefined,
  };
}

// ---------------------------------------------------------------------------
// Security fix — deterministik düzenleme kuralları
// ---------------------------------------------------------------------------

export interface SecurityFixResult {
  detectedFile: string;
  code: string;
  fileType: 'theme' | 'plugin';
  explanation: string;
  applied: boolean;
}

/** Belirtilen bulgu için deterministik düzenlemeler uygular. */
export function applySecurityFix(
  finding: { severity?: string; description?: string; recommendation?: string },
  files: Record<string, string>,
  plugins: Record<string, string>
): SecurityFixResult {
  const desc = normalize(`${finding.description || ''} ${finding.recommendation || ''}`);
  const sources = Object.entries({ ...files, ...plugins });
  if (!sources.length) {
    return { detectedFile: '', code: '', fileType: 'theme', explanation: 'Düzenlenecek dosya bulunamadı.', applied: false };
  }

  // İlk uygun dosyayı seç — escape ilgiliyse echo $var desenini yakala
  let targetEntry: [string, string] | null = null;
  const echoRe = /echo\s+([a-zA-Z_$][a-zA-Z0-9_$]*(?:\s*\.\s*[a-zA-Z_$][a-zA-Z0-9_$]*)*)\s*;/;

  if (/escape|esc_|xss|çıkış|output|echo/.test(desc)) {
    for (const [name, content] of sources) {
      if (echoRe.test(content) && !/\bwp_kses|\besc_html|\besc_attr|\besc_url/.test(content)) {
        targetEntry = [name, content];
        break;
      }
    }
  } else if (/nonce|csrf|form/.test(desc)) {
    for (const [name, content] of sources) {
      if (/\$_POST|\$_GET|\$_REQUEST/.test(content) && !/wp_verify_nonce|check_admin_referer/.test(content)) {
        targetEntry = [name, content];
        break;
      }
    }
  } else {
    targetEntry = sources[0];
  }

  if (!targetEntry) {
    return {
      detectedFile: sources[0][0],
      code: sources[0][1],
      fileType: sources[0][0].includes('plugin') || sources[0][0].includes('/') ? 'plugin' : 'theme',
      explanation:
        'Belirlenen güvenlik bulgusuna uyan bilinen deterministik düzenleme kuralı yok. Doğrudan dosya düzenlemenin güvenli olmayacağı için dosya değiştirilmedi. Öneri metnini inceleyerek ilgili çıkma noktalarına escape/nonce ekleyin.',
      applied: false,
    };
  }

  const [name, content] = targetEntry;
  const fileType = name.includes('plugin') || name.includes('/') ? 'plugin' : 'theme';
  let code = content;
  let applied = false;
  let rule = '';

  if (/escape|esc_|xss|çıkış|output|echo/.test(desc) && echoRe.test(content) && !/\bwp_kses|\besc_html|\besc_attr|\besc_url/.test(content)) {
    // echo $var; → echo esc_html( $var );
    code = code.replace(echoRe, (_m, expr: string) => `echo esc_html( ${expr} );`);
    applied = true;
    rule = 'echo çıktıları esc_html ile korundu.';
  } else if (/nonce|csrf|form/.test(desc) && /\$_POST|\$_GET|\$_REQUEST/.test(content) && !/wp_verify_nonce|check_admin_referer/.test(content)) {
    // Birincil <?php sonrası nonce doğrulama bloğu ekle
    const nonceCheck = `if ( ! wp_verify_nonce( \$_POST['eximera_nonce'] ?? '', 'eximera_form' ) ) {\n    wp_die( esc_html__( 'Güvenlik doğrulaması başarısız.', 'eximera' ) );\n}`;
    code = code.replace(/<\\?php/, '<?php\\n' + nonceCheck);
    applied = true;
    rule = 'Form işleme noktası önünde nonce doğrulaması eklendi.';
  } else {
    return {
      detectedFile: name,
      code: content,
      fileType,
      explanation:
        'Bulgu tipine uyan bilinen deterministik düzenleme kuralı yok; dosya değiştirilmedi. Öneri metnini inceleyin ve ilgili çıkış noktalarına escape, form işleme noktalarına nonce doğrulaması ekleyin.',
      applied: false,
    };
  }

  return {
    detectedFile: name,
    code,
    fileType,
    explanation: rule + ' Düzenleme "' + name + '" dosyasına deterministik kural ile uygulandı. Değişikliği kontrol edip yineleyin.',
    applied,
  };
}

// ---------------------------------------------------------------------------
// Kural tabanlı sohbet
// ---------------------------------------------------------------------------

export const FALLBACK_REPLY =
  'Bu soru için bilgi havuzundan eşleşen bir kural bulunamadı. Sistem LLM\'den bağımsız, kural tabanlı çalışır; ödeme onayı, sipariş onayı veya resmi belge düzenleme yetkisi yoktur. Bilgi havuzu katmanlarına katkıda bulunmak veya sorunun netleşmesi için daha özel bir ifade kullanabilirsiniz.';

export async function chatReply(messages: { role: string; content: string }[]): Promise<string> {
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  if (!lastUser) return FALLBACK_REPLY;
  const match = await matchKnowledge(lastUser.content);
  if (match) return match.entry.answer;
  return FALLBACK_REPLY;
}

export async function knowledgeStats() {
  const entries = await getKnowledgeBase();
  return {
    entries: entries.length,
    categories: [...new Set(entries.map((e) => e.category))],
    engine: 'rule-based',
    llm: false,
    knowledgeId: randomUUID(),
  };
}
