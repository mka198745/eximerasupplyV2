/**
 * Ürünlerimiz sayfası — sektör odaklı revizyon (M12).
 * Ürün listesi yerine 12 endüstriyel sektör gösterilir; her kart, o sektörün
 * özel landing sayfasına veya kategori filtreli ürün kataloğuna gider.
 * Hero istatistikleri + akreditasyon şeridi korunur; tema-duyarlı, çift dilli.
 */
import { motion } from 'framer-motion';
import { Sparkles, ShieldCheck, ArrowRight, Boxes, Sprout, Flame, FlaskConical, Layers, Wheat, Database, Trees, Mountain, Scissors } from 'lucide-react';
import { useLanguage } from '../../utils/LanguageContext';
import { cn } from '../../utils/cn';
import { useEffect, useState } from 'react';

interface Sector {
  id: string;
  name: string;
  nameTr: string;
  desc: string;
  descTr: string;
  standard: string;
  href: string;
  products: string;
  productsTr: string;
  icon: React.ComponentType<{ size?: number | string; className?: string }>;
  accent: string;
  glow: string;
}

const SECTORS: Sector[] = [
  {
    id: 'tarim',
    name: 'Industrial Agriculture',
    nameTr: 'Endüstriyel Tarım',
    desc: 'Medicinal aromatic herbs and industrial botanicals — SGS audited, phytosanitary cleared',
    descTr: 'Tıbbi aromatik bitkiler ve endüstriyel bitkisel ürünler — SGS denetimli, fitosaniter temiz',
    standard: 'ISO 22000 · SGS',
    href: '/endustriyel-tarim-urunleri',
    products: 'Herbs, seeds, fibers',
    productsTr: 'Bitki, tohum, lif',
    icon: Sprout,
    accent: '#10B981',
    glow: 'rgba(16,185,129,0.18)',
  },
  {
    id: 'metal',
    name: 'Steel & Metal',
    nameTr: 'Çelik & Metal',
    desc: 'LME-indexed trading assurance with tonnage management and multimodal logistics',
    descTr: 'LME endeksli ticaret güvencesiyle tonaj yönetimi ve multimodal lojistik',
    standard: 'EN 10204 · ASTM',
    href: '/metal-ve-metalurji',
    products: 'Coils, pipes, wires',
    productsTr: 'Rulo, boru, tel',
    icon: Flame,
    accent: '#F97316',
    glow: 'rgba(249,115,22,0.16)',
  },
  {
    id: 'chemical',
    name: 'Chemicals',
    nameTr: 'Kimya',
    desc: 'REACH compliant, MSDS certified industrial raw materials and custom formulations',
    descTr: 'REACH uyumlu, MSDS tescilli endüstriyel hammaddeler ve özel formülasyonlar',
    standard: 'REACH · GHS · CoA',
    href: '/kimya-urunleri',
    products: 'Solvents, polymers, acids',
    productsTr: 'Çözücü, polimer, asit',
    icon: FlaskConical,
    accent: '#8B5CF6',
    glow: 'rgba(139,92,246,0.16)',
  },
  {
    id: 'plastic',
    name: 'Packaging & Plastics',
    nameTr: 'Ambalaj & Plastik',
    desc: 'Paper, plastic, glass and metal packaging with BRCGS-certified converter network',
    descTr: 'BRCGS sertifikalı üretici ağıyla kağıt, plastik, cam ve metal ambalaj',
    standard: 'BRCGS · ISO 22000',
    href: '/plastik',
    products: 'Films, containers, paper',
    productsTr: 'Film, kap, kağıt',
    icon: Layers,
    accent: '#0EA5E9',
    glow: 'rgba(14,165,233,0.16)',
  },
  {
    id: 'gubre',
    name: 'Fertilizers',
    nameTr: 'Gübre',
    desc: 'Nitrogen, phosphate and potash fertilizers with full traceability documentation',
    descTr: 'Azot, fosfor ve potas gübreleri — tam izlenebilirlik dokümantasyonuyla',
    standard: 'EC FERTILIZER · SGS',
    href: '/gubre',
    products: 'Urea, NPK, DAP',
    productsTr: 'Üre, NPK, DAP',
    icon: Wheat,
    accent: '#84CC16',
    glow: 'rgba(132,204,22,0.16)',
  },
  {
    id: 'rubber',
    name: 'Rubber & Elastomers',
    nameTr: 'Kauçuk & Elastomerler',
    desc: 'Natural and synthetic rubber compounds for industrial and automotive applications',
    descTr: 'Endüstriyel ve otomotiv uygulamaları için doğal ve sentetik kauçuk bileşikleri',
    standard: 'ISO 9001 · REACH',
    href: '/kaucuk',
    products: 'NR, SBR, EPDM',
    productsTr: 'NR, SBR, EPDM',
    icon: Database,
    accent: '#64748B',
    glow: 'rgba(100,116,139,0.18)',
  },
  {
    id: 'yapi',
    name: 'Construction Materials',
    nameTr: 'Yapı Malzemeleri',
    desc: 'Ceramics, fixtures, hardware and insulation — CE/EN certified European standards',
    descTr: 'Seramik, armatür, donanım ve yalıtım — CE/EN sertifikalı Avrupa standartları',
    standard: 'CE · EN · ASTM',
    href: '/yapi-malzemeleri',
    products: 'Ceramics, cement, insulation',
    productsTr: 'Seramik, çimento, yalıtım',
    icon: Trees,
    accent: '#D97706',
    glow: 'rgba(217,119,6,0.16)',
  },
  {
    id: 'cimento',
    name: 'Cement',
    nameTr: 'Çimento',
    desc: 'CEM I–II bulk and bagged cement with mill test certificates and silo logistics',
    descTr: 'CEM I–II dökme ve torlu çimento — fabrika test sertifikalı, silo lojistikli',
    standard: 'EN 197-1 · CE',
    href: '/cimento',
    products: 'CEM I, CEM II, clinker',
    productsTr: 'CEM I, CEM II, klinker',
    icon: Mountain,
    accent: '#78716C',
    glow: 'rgba(120,113,108,0.2)',
  },
  {
    id: 'mermer',
    name: 'Marble & Natural Stone',
    nameTr: 'Mermer & Doğal Taş',
    desc: 'Blocks, slabs and cut-to-size natural stone from quarries in Türkiye and beyond',
    descTr: 'Türkiye ve dünya ocaklarından blok, plaka ve ebat taşları',
    standard: 'EN 12058 · CE',
    href: '/mermer',
    products: 'Blocks, slabs, tiles',
    productsTr: 'Blok, plaka, karo',
    icon: Mountain,
    accent: '#F59E0B',
    glow: 'rgba(245,158,11,0.16)',
  },
  {
    id: 'klinker',
    name: 'Clinker',
    nameTr: 'Klinker',
    desc: 'High-grade cement clinker for grinding plants with bulk vessel logistics',
    descTr: 'Öğütme tesisleri için yüksek kaliteli çimento klinkeri — dökme gemi lojistiği',
    standard: 'EN 197 · ASTM C150',
    href: '/klinker',
    products: 'Bulk clinker',
    productsTr: 'Dökme klinker',
    icon: Layers,
    accent: '#A8A29E',
    glow: 'rgba(168,162,158,0.2)',
  },
  {
    id: 'kahve',
    name: 'Green Coffee',
    nameTr: 'Yeşil Kahve',
    desc: 'Screen-graded green coffee beans with cup-quality reports and warehouse storage',
    descTr: 'Ebat ayarlı yeşil kahve çekirdekleri — cup kalite raporlu, depolamalı',
    standard: 'ISO 22000 · SCA',
    href: '/kahve',
    products: 'Arabica, Robusta',
    productsTr: 'Arabica, Robusta',
    icon: Boxes,
    accent: '#92400E',
    glow: 'rgba(146,64,14,0.18)',
  },
  {
    id: 'aktif-karbon',
    name: 'Activated Carbon',
    nameTr: 'Aktif Karbon',
    desc: 'Coconut-shell and coal-based activated carbon — ESG aligned sourcing programs',
    descTr: 'Hindistan cevizi ve kömür bazlı aktif karbon — ESG uyumlu tedarik programları',
    standard: 'ESG · CBAM · ISO',
    href: '/aktif-karbon',
    products: 'Granular, powder, pellet',
    productsTr: 'Granül, toz, pelet',
    icon: Boxes,
    accent: '#0D9488',
    glow: 'rgba(13,148,136,0.18)',
  },
];

const CERTS = [
  { title: 'ISO 9001:2015', desc: 'Sertifikalı Kalite Yönetim Standartları', descEn: 'Quality Management Standards Compliant' },
  { title: 'IATF 16949', desc: 'Otomotiv OEM Sınıfı Parça Tedariği Güvencesi', descEn: 'Automotive Sourcing Assembly Standards' },
  { title: 'CE Certificate', desc: 'Avrupa Birliği Güvenlik ve Çevre Akreditasyonu', descEn: 'European Health & Safety Conformance' },
  { title: 'ESG Compliant', desc: 'Doğa Dostu ve Etik Üretim Tedarik Değerleri', descEn: 'Ethical Sourcing & Carbon Offset Tracked' },
];

export default function ProductsPage() {
  const { language, t } = useLanguage();
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      return (document.documentElement.getAttribute('data-theme') as 'light' | 'dark') || 'dark';
    }
    return 'dark';
  });

  useEffect(() => {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.attributeName === 'data-theme') {
          const currentTheme = document.documentElement.getAttribute('data-theme') as 'light' | 'dark';
          setTheme(currentTheme || 'dark');
        }
      });
    });
    observer.observe(document.documentElement, { attributes: true });
    return () => observer.disconnect();
  }, []);

  const isLight = theme === 'light';
  const tr = language === 'tr';

  return (
    <div className={cn(
      'py-20 md:py-28 relative overflow-hidden transition-colors duration-300 min-h-screen',
      isLight ? 'bg-[#F8FAFC]' : 'bg-[#060B18]'
    )}>
      {/* Ambient glows */}
      <div className={cn(
        'absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full filter blur-[120px] pointer-events-none transition-all duration-300',
        isLight ? 'bg-emerald-500/10' : 'bg-emerald-500/5'
      )} />
      <div className={cn(
        'absolute bottom-1/3 right-1/4 w-[600px] h-[600px] rounded-full filter blur-[150px] pointer-events-none transition-all duration-300',
        isLight ? 'bg-blue-500/10' : 'bg-blue-500/5'
      )} />

      <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16 relative z-10 space-y-14">

        {/* ── Header ── */}
        <div className="text-center space-y-6 max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className={cn(
              'inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-bold uppercase tracking-widest transition-all duration-300',
              isLight ? 'bg-emerald-50 border-emerald-200 text-emerald-600' : 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
            )}
          >
            <Sparkles size={13} className="animate-pulse" />
            <span>EXIMERA GLOBAL CATALOG — 2026</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1 }}
            className={cn(
              'text-4xl md:text-6xl font-black tracking-tight font-sans transition-all duration-300',
              isLight ? 'text-slate-900' : 'text-white'
            )}
          >
            {tr ? 'Tedarik Ettiğimiz' : 'Sectors We'}{' '}
            <span className={cn(
              'text-transparent bg-clip-text bg-gradient-to-r transition-all duration-300',
              isLight ? 'from-emerald-600 via-teal-600 to-blue-600' : 'from-emerald-400 via-cyan-400 to-blue-500'
            )}>
              {tr ? 'Sektörler' : 'Source From'}
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className={cn(
              'text-sm md:text-base leading-relaxed font-sans transition-all duration-300',
              isLight ? 'text-slate-600' : 'text-slate-400'
            )}
          >
            {tr
              ? '12 endüstriyel sektörde teknik şartname uzmanlığı, doğrulanmış üretici ağı ve kapı teslimi tedarik modeli. Bir sektöre tıklayın — ürün portföyünü ve tedarik çözümlerini görün.'
              : 'Technical spec-sheet expertise, a verified manufacturer network, and doorstep delivery across 12 industrial sectors. Click a sector to explore its portfolio and sourcing solutions.'}
          </motion.p>
        </div>

        {/* ── Akreditasyon şeridi ── */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="space-y-6 pt-2"
        >
          <div className="text-center space-y-2">
            <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest font-mono">SUPPLY CHAIN COMPLIANCE RATINGS</span>
            <h2 className={cn(
              'text-xl md:text-2xl font-black font-sans transition-colors duration-300',
              isLight ? 'text-slate-900' : 'text-white'
            )}>{tr ? 'Küresel Tedarik Zinciri Akreditasyonları' : 'Certified Global Traceability'}</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {CERTS.map((cert, index) => (
              <div key={index} className={cn(
                'p-5 rounded-2xl border transition-all duration-300 shadow-lg',
                isLight ? 'bg-white border-slate-200 shadow-slate-100/40' : 'bg-slate-950/40 border-white/5'
              )}>
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400 mb-4">
                  <ShieldCheck size={18} />
                </div>
                <h4 className={cn('text-sm font-bold mb-1', isLight ? 'text-slate-900' : 'text-white')}>{cert.title}</h4>
                <p className={cn('text-[10px] leading-normal', isLight ? 'text-slate-500' : 'text-slate-400')}>{tr ? cert.desc : cert.descEn}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* ── Sektör grid (4×3) ── */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {SECTORS.map((s, i) => {
            const Icon = s.icon;
            return (
              <motion.a
                key={s.id}
                href={s.href}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.15 + i * 0.05 }}
                className={cn(
                  'group relative h-full flex flex-col rounded-2xl p-6 overflow-hidden border transition-all duration-300 cursor-pointer hover:-translate-y-1.5',
                  isLight
                    ? 'bg-white border-slate-200/85 shadow-[0_2px_12px_rgba(15,23,42,0.04)] hover:shadow-[0_18px_38px_-12px_rgba(37,99,235,0.14)]'
                    : 'bg-[#0B1224]/90 border-white/[0.07] shadow-[0_8px_30px_rgba(0,0,0,0.28)] hover:border-white/[0.18]'
                )}
              >
                {/* Üst vurgu çizgisi */}
                <div
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-[2px] opacity-50 group-hover:opacity-100 transition-opacity duration-300"
                  style={{ background: `linear-gradient(90deg, transparent, ${s.accent}, transparent)` }}
                />
                {/* Köşe aura */}
                <div
                  aria-hidden
                  className="pointer-events-none absolute -top-12 -left-12 w-40 h-40 rounded-full transition-transform duration-500 group-hover:scale-125"
                  style={{ background: `radial-gradient(circle, ${s.glow} 0%, transparent 70%)` }}
                />

                <div className="relative z-10 flex items-start justify-between gap-3 mb-5">
                  <span
                    className="w-11 h-11 rounded-xl flex items-center justify-center border"
                    style={{ background: `${s.accent}14`, borderColor: `${s.accent}40`, color: s.accent }}
                  >
                    <Icon size={20} />
                  </span>
                  <span
                    className="text-[9px] font-black uppercase tracking-wide px-2 py-1 rounded-full border"
                    style={{ color: s.accent, borderColor: `${s.accent}45`, background: `${s.accent}0D` }}
                  >
                    {s.standard}
                  </span>
                </div>

                <div className="relative z-10 flex-1">
                  <h3 className={cn('text-[17px] font-bold tracking-tight mb-2 transition-colors duration-200', isLight ? 'text-slate-900 group-hover:text-blue-600' : 'text-white group-hover:text-blue-300')}>
                    {tr ? s.nameTr : s.name}
                  </h3>
                  <p className={cn('text-[13px] leading-relaxed mb-3', isLight ? 'text-slate-600' : 'text-slate-400')}>
                    {tr ? s.descTr : s.desc}
                  </p>
                  <p className={cn('text-[11px] font-semibold uppercase tracking-wide', isLight ? 'text-slate-400' : 'text-slate-500')}>
                    {tr ? s.productsTr : s.products}
                  </p>
                </div>

                <div className={cn('relative z-10 mt-5 pt-3.5 border-t flex items-center justify-between', isLight ? 'border-slate-100' : 'border-white/[0.06]')}>
                  <span className={cn('text-xs font-semibold transition-colors duration-200', isLight ? 'text-slate-500 group-hover:text-blue-600' : 'text-slate-400 group-hover:text-white')}>
                    {tr ? 'Portföyü gör' : 'View portfolio'}
                  </span>
                  <ArrowRight
                    size={15}
                    className={cn('transition-all duration-300 group-hover:translate-x-1', isLight ? 'text-slate-400 group-hover:text-blue-600' : 'text-slate-500 group-hover:text-blue-300')}
                  />
                </div>
              </motion.a>
            );
          })}
        </div>

        {/* ── Alt CTA ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className={cn(
            'rounded-2xl border p-6 md:p-8 flex flex-col sm:flex-row items-center justify-between gap-4',
            isLight ? 'bg-gradient-to-r from-emerald-50 to-white border-emerald-100' : 'bg-gradient-to-r from-emerald-950/30 to-white/[0.02] border-emerald-500/20'
          )}
        >
          <p className={cn('text-sm font-semibold text-center sm:text-left', isLight ? 'text-slate-800' : 'text-slate-200')}>
            {tr
              ? 'Aradığınız sektör listede yok mu? Özel talepler için ekibimizle görüşün.'
              : "Can't find your sector? Talk to our team for custom sourcing requests."}
          </p>
          <a
            href="/iletisim"
            className={cn(
              'flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-sm text-white transition-all hover:scale-[1.03] hover:brightness-110 flex-shrink-0',
              isLight ? 'bg-gradient-to-r from-[#0B1F3A] to-blue-800 shadow-lg shadow-[#0B1F3A]/25' : 'bg-gradient-to-r from-blue-600 to-blue-500 shadow-lg shadow-blue-600/25'
            )}
          >
            {t('Teklif Al')}
            <ArrowRight size={15} aria-hidden />
          </a>
        </motion.div>
      </div>
    </div>
  );
}
