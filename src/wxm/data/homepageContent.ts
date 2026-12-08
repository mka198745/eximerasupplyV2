/** Shared homepage copy: defaults, editor and bespoke renderers use the same keys. */
export const HERO_HEADLINE_LINES = [
  'Tedarik Zincirinde',
  'Tüm Süreçlerinizde',
  'TEK FATURA, TEK MUHATAP,',
  'TEK SORUMLULUK'
];
export const HERO_LINES = [
  HERO_HEADLINE_LINES.join(' '),
  'Ürün Alımında Tedarik Adresiniz: EXIMERA TEDARİK ZİNCİRİ'
];
export const PROCESS_LINES = ['Your Supply Chain in', '6 Clear Steps'];
export const INDUSTRY_LINES = ['Industry-Specific', 'Supply Chain Solutions'];
export const WHY_SUBTITLE = "Don't get lost dealing with manufacturers, logistics providers, insurers, and inspectors;";
export const BLOG_LINES = ['Door-to-Door Sourcing, Quality &', 'Delivery Guide'];
export const BLOG_SUBTITLE = 'Field guides on DDP/DAP doorstep delivery terms, independent AQL quality inspections, customs clearance costs, and risk-free product sourcing.';

// Undefined means use defaults; an explicit empty string/array is a deliberate edit.
export function headingLines(value: string | undefined, defaults: string[]): string[] {
  return value === undefined || value === defaults.join(' ') ? defaults : value.split('\n');
}

export const HOME_SECTOR_NAMES = ['Textile & Garment', 'Steel & Metal', 'Machinery', 'Automotive', 'Furniture', 'Construction', 'Chemicals', 'Packaging', 'Electronics', 'Food & Agriculture', 'Medical & Pharma', 'Sustainable Products'];

// Only replace known factory copy from the previous editor revision. Never reset
// a saved page wholesale: custom text, order, visibility and empty lists survive.
const LEGACY_HOME_COPY: Record<string, { title?: string; subtitle?: string; tagline?: string; sectors?: string[]; cards?: Array<{ id?: string; title?: string; desc?: string }> }> = {
  'sec-why-turnkey': {
    subtitle: "Don't get lost dealing with manufacturers, logistics providers, insurers, and inspectors — Focus on your products; leave the supply chain to us. LET US BE THE SINGLE CONTACT FOR THE ENTIRE PROCESS AS YOUR SUPPLIER.",
    tagline: 'WHY PARTNER WITH EXIMERA',
    cards: [
      { id: 'c-1', title: 'Local Expert, Global Network' },
      { id: 'c-2', desc: 'Pre-audited manufacturers across Asia & Europe, ready to match your product requirements.' }
    ]
  },
  'sec-process-turnkey': { tagline: 'İŞ AKIŞI PROTOKOLÜ' },
  'sec-industries-turnkey': {
    title: 'Hizmet Verdiğimiz 12 Endüstriyel Sektör',
    subtitle: 'Her sektörde teknik şartname uzmanlığı ve global tedarikçi ağı.',
    tagline: 'SEKTÖREL DERİNLİK',
    sectors: ['Kimya & Hammaddeler', 'Metal & Metalurji', 'Plastik & Polimerler', 'Endüstriyel Tarım', 'Gübre Çözümleri', 'Kauçuk & Elastomerler', 'Yapı Malzemeleri', 'Çimento', 'Mermer & Doğal Taş', 'Klinker', 'Yeşil Kahve', 'Aktif Karbon']
  },
  'sec-cta-turnkey': { tagline: 'HEMEN BAŞLAYIN' },
  'sec-blog': {
    title: 'Kapı Teslimi İthalat, Kalite & Tedarik Rehberi',
    subtitle: 'Fabrika çıkışından deponuzun kapısına kadar DDP/DAP teslim modelleri, bağımsız AQL kalite denetimleri ve gümrükleme rehberleri.',
    tagline: 'EXIMERA TEDARİK & TESLİMAT REHBERİ'
  }
};

export function upgradeHomepageCopy(
  section: import('../types').SectionInstance,
  defaults: import('../types').SectionInstance | undefined
): import('../types').SectionInstance {
  const legacy = LEGACY_HOME_COPY[section.id];
  if (!legacy || !defaults) return section;
  const updated = { ...section, content: { ...section.content } };
  for (const field of ['title', 'subtitle'] as const) {
    if (legacy[field] !== undefined && section[field] === legacy[field]) updated[field] = defaults[field];
  }
  for (const field of ['tagline', 'sectors'] as const) {
    if (legacy[field] !== undefined && JSON.stringify(section.content?.[field]) === JSON.stringify(legacy[field])) {
      updated.content[field] = defaults.content[field];
    }
  }
  // Kart başlıkları: eski (bayat) başlıklı kartlar varsayılan içeriğinkilerle güncellenir;
  // kullanıcı tarafından düzenlenmiş başlıklar dokunulmaz.
  if (Array.isArray(legacy.cards) && Array.isArray(section.content?.cards) && Array.isArray(defaults.content?.cards)) {
    updated.content.cards = section.content.cards.map((card: { id?: string; title?: string; desc?: string }, i: number) => {
      // Bayat alan: başlık VEYA açıklama eski kalıpla birebir eşleşiyorsa (kullanıcı
      // düzenlemesi değil) varsayılanın güncel değeriyle değiştirilir.
      const stale = legacy.cards?.find((lc) =>
        (lc.title !== undefined && lc.title === card.title) ||
        (lc.desc !== undefined && lc.desc === card.desc)
      );
      if (!stale) return card;
      const fresh = defaults.content.cards[i % defaults.content.cards.length];
      if (!fresh) return card;
      return {
        ...card,
        title: stale.title !== undefined && stale.title === card.title ? (fresh.title ?? card.title) : card.title,
        desc: stale.desc !== undefined && stale.desc === card.desc ? (fresh.desc ?? card.desc) : card.desc,
      };
    });
  }
  return updated;
}
