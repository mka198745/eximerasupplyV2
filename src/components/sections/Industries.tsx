import { INDUSTRY_LINES, headingLines } from '../../wxm/data/homepageContent';
import type { SectionInstance } from '../../wxm/types';
/**
 * Industries — Architectural 12-Sector Showcase ("Tedarik Sağladığımız Sektörler")
 * Redesigned with bespoke duotone geometric SVG emblems, layered glassmorphic medallions,
 * compliance tags, and full Dark / Light theme responsiveness.
 */

import React, { useState, useEffect } from 'react';
import { ArrowUpRight, ArrowRight, ShieldCheck, Globe2, Sparkles } from 'lucide-react';
import { AnimatedSection } from '../ui/AnimatedSection';
import { cn } from '../../utils/cn';
import { useLanguage } from '../../utils/LanguageContext';

/* ── Bespoke Precision Duotone Sector Emblems (32×32 Geometric SVGs) ─────── */

const TextileEmblem = () => (
  <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7">
    {/* Duotone woven diamond core */}
    <path
      d="M16 4.5L27.5 16L16 27.5L4.5 16L16 4.5Z"
      fill="currentColor"
      fillOpacity="0.14"
    />
    {/* Outer precision loom frame */}
    <path
      d="M16 4.5L27.5 16L16 27.5L4.5 16L16 4.5Z"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    {/* Interlocking warp & weft threads */}
    <path
      d="M10.25 10.25L21.75 21.75M21.75 10.25L10.25 21.75M13.1 7.4L24.6 18.9M7.4 13.1L18.9 24.6"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <circle cx="16" cy="16" r="2.2" fill="currentColor" />
  </svg>
);

const SteelEmblem = () => (
  <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7">
    {/* Duotone structural I-beam web & isometric depth */}
    <path
      d="M8 7H24V11H18.5V21H24V25H8V21H13.5V11H8V7Z"
      fill="currentColor"
      fillOpacity="0.16"
    />
    {/* Precision I-Beam cross-section */}
    <path
      d="M7.5 7H24.5V11H18.75V21H24.5V25H7.5V21H13.25V11H7.5V7Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    {/* Metallurgical stress/axis lines */}
    <path
      d="M11 9H21M11 23H21M16 12.5V19.5"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
  </svg>
);

const MachineryEmblem = () => (
  <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7">
    {/* Duotone planetary chamber */}
    <circle cx="16" cy="16" r="7.5" fill="currentColor" fillOpacity="0.16" />
    {/* Precision 8-node engineered gear contour */}
    <path
      d="M14.2 4.5H17.8L18.5 7.2C19.5 7.5 20.4 8 21.2 8.7L23.8 7.7L26.3 10.2L25.3 12.8C26 13.6 26.5 14.5 26.8 15.5L29.5 16.2V17.8L26.8 18.5C26.5 19.5 26 20.4 25.3 21.2L26.3 23.8L23.8 26.3L21.2 25.3C20.4 26 19.5 26.5 18.5 26.8L17.8 29.5H14.2L13.5 26.8C12.5 26.5 11.6 26 10.8 25.3L8.2 26.3L5.7 23.8L6.7 21.2C6 20.4 5.5 19.5 5.2 18.5L2.5 17.8V16.2L5.2 15.5C5.5 14.5 6 13.6 6.7 12.8L5.7 10.2L8.2 7.7L10.8 8.7C11.6 8 12.5 7.5 13.5 7.2L14.2 4.5Z"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinejoin="round"
      transform="translate(0 -1)"
    />
    <circle cx="16" cy="16" r="4.5" stroke="currentColor" strokeWidth="1.7" />
    <circle cx="16" cy="16" r="1.6" fill="currentColor" />
  </svg>
);

const AutomotiveEmblem = () => (
  <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7">
    {/* Duotone aerodynamic body shell */}
    <path
      d="M4.5 18.5L7.2 13.2C8.1 11.5 9.8 10.5 11.7 10.5H19.6C21.7 10.5 23.6 11.7 24.6 13.5L27.5 16.2C28.1 16.8 28.5 17.6 28.5 18.5V20.5H4.5V18.5Z"
      fill="currentColor"
      fillOpacity="0.16"
    />
    {/* Precision chassis & aerodynamic roofline */}
    <path
      d="M6.5 20.5H4.5V18C4.5 16.9 5.1 15.9 6.1 15.4L9.2 11.7C10.1 10.7 11.4 10.2 12.7 10.2H19.4C21.1 10.2 22.7 11 23.7 12.4L25.6 15H26.8C27.7 15 28.5 15.8 28.5 16.7V20.5H25.5"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M12.5 20.5H19.5M9 15H23.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    {/* Dual precision alloy hubs */}
    <circle cx="9.5" cy="20.5" r="3" stroke="currentColor" strokeWidth="1.75" />
    <circle cx="22.5" cy="20.5" r="3" stroke="currentColor" strokeWidth="1.75" />
    <circle cx="9.5" cy="20.5" r="1" fill="currentColor" />
    <circle cx="22.5" cy="20.5" r="1" fill="currentColor" />
  </svg>
);

const FurnitureEmblem = () => (
  <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7">
    {/* Duotone sculpted backrest cushion */}
    <path
      d="M9 8.5C9 6.8 10.3 5.5 12 5.5H20C21.7 5.5 23 6.8 23 8.5V16.5H9V8.5Z"
      fill="currentColor"
      fillOpacity="0.16"
    />
    {/* Modernist lounge armchair elevation */}
    <path
      d="M9 15V8.5C9 6.8 10.3 5.5 12 5.5H20C21.7 5.5 23 6.8 23 8.5V15"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
    {/* Sculpted armrests & plinth seat */}
    <path
      d="M5.5 13.5C5.5 12.4 6.4 11.5 7.5 11.5H9V17.5H23V11.5H24.5C25.6 11.5 26.5 12.4 26.5 13.5V19.5C26.5 20.6 25.6 21.5 24.5 21.5H7.5C6.4 21.5 5.5 20.6 5.5 19.5V13.5Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    {/* Tapered architectural legs */}
    <path
      d="M8.5 21.5L7 26.5M23.5 21.5L25 26.5M12 11.5H20"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
    />
  </svg>
);

const ConstructionEmblem = () => (
  <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7">
    {/* Duotone primary tower monolith */}
    <path d="M7.5 7.5L17.5 4.5V26.5H7.5V7.5Z" fill="currentColor" fillOpacity="0.16" />
    {/* Architectural high-rise twin frame */}
    <path
      d="M4.5 26.5H27.5M7.5 26.5V7.5L17.5 4.5V26.5M17.5 12.5H24.5V26.5"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Curtain-wall glazing bars */}
    <path
      d="M11 10.5H14M11 14.5H14M11 18.5H14M11 22.5H14M20.5 16.5H21.5M20.5 20.5H21.5"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

const ChemicalsEmblem = () => (
  <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7">
    {/* Duotone chemical solution meniscus */}
    <path
      d="M8.3 19.5H19.7L22.2 24.2C22.8 25.4 21.9 26.8 20.6 26.8H7.4C6.1 26.8 5.2 25.4 5.8 24.2L8.3 19.5Z"
      fill="currentColor"
      fillOpacity="0.18"
    />
    {/* Volumetric Erlenmeyer laboratory vessel */}
    <path
      d="M11 6.5H17M12.2 6.5V12.2L6 23.8C5.3 25.1 6.2 26.7 7.7 26.7H20.3C21.8 26.7 22.7 25.1 22 23.8L15.8 12.2V6.5"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M8.5 19.5H19.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    {/* Hexagonal molecular ring accent */}
    <path
      d="M23.5 5.5L27 7.5V11.5L23.5 13.5L20 11.5V7.5L23.5 5.5Z"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinejoin="round"
    />
  </svg>
);

const PackagingEmblem = () => (
  <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7">
    {/* Duotone isometric top lid */}
    <path d="M16 4.5L26.5 10.5L16 16.5L5.5 10.5L16 4.5Z" fill="currentColor" fillOpacity="0.18" />
    {/* Isometric 3D export container cube */}
    <path
      d="M16 4.5L26.5 10.5V21.5L16 27.5L5.5 21.5V10.5L16 4.5Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    {/* Precision center seam & seal tape */}
    <path
      d="M5.5 10.5L16 16.5L26.5 10.5M16 16.5V27.5M10.75 7.5L21.25 13.5V17.5"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const ElectronicsEmblem = () => (
  <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7">
    {/* Duotone silicon wafer package */}
    <rect x="8.5" y="8.5" width="15" height="15" rx="3" fill="currentColor" fillOpacity="0.16" />
    {/* Precision IC package & inner processor die */}
    <rect x="8.5" y="8.5" width="15" height="15" rx="3" stroke="currentColor" strokeWidth="1.75" />
    <rect x="12.5" y="12.5" width="7" height="7" rx="1.2" stroke="currentColor" strokeWidth="1.55" />
    {/* Symmetrical gold contact pins */}
    <path
      d="M12 4.5V8.5M16 4.5V8.5M20 4.5V8.5M12 23.5V27.5M16 23.5V27.5M20 23.5V27.5M4.5 12H8.5M4.5 16H8.5M4.5 20H8.5M23.5 12H27.5M23.5 16H27.5M23.5 20H27.5"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
    />
  </svg>
);

const AgricultureEmblem = () => (
  <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7">
    {/* Duotone botanical grain petals */}
    <path
      d="M16 11C16 8.5 18.2 6.5 21 6.5C21 9.3 18.8 11 16 11ZM16 11C16 8.5 13.8 6.5 11 6.5C11 9.3 13.2 11 16 11ZM16 17.5C16 15 18.5 13 21.5 13C21.5 15.8 19 17.5 16 17.5ZM16 17.5C16 15 13.5 13 10.5 13C10.5 15.8 13 17.5 16 17.5Z"
      fill="currentColor"
      fillOpacity="0.18"
    />
    {/* Symmetrical wheat / botanical spire */}
    <path
      d="M16 27.5V5.5M16 11.5C19 11.5 21.5 9.2 21.5 6.5C18.5 6.5 16 8.8 16 11.5ZM16 11.5C13 11.5 10.5 9.2 10.5 6.5C13.5 6.5 16 8.8 16 11.5ZM16 17.5C19.2 17.5 22 15.2 22 12.5C18.8 12.5 16 14.8 16 17.5ZM16 17.5C12.8 17.5 10 15.2 10 12.5C13.2 12.5 16 14.8 16 17.5ZM16 23.5C19.2 23.5 22 21.2 22 18.5C18.8 18.5 16 20.8 16 23.5ZM16 23.5C12.8 23.5 10 21.2 10 18.5C13.2 18.5 16 20.8 16 23.5Z"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const MedicalEmblem = () => (
  <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7">
    {/* Duotone ISO clinical crest */}
    <path
      d="M16 4.5L25.5 8.2V15.8C25.5 21.4 21.5 25.8 16 27.5C10.5 25.8 6.5 21.4 6.5 15.8V8.2L16 4.5Z"
      fill="currentColor"
      fillOpacity="0.15"
    />
    {/* Shield contour */}
    <path
      d="M16 4.5L25.5 8.2V15.8C25.5 21.4 21.5 25.8 16 27.5C10.5 25.8 6.5 21.4 6.5 15.8V8.2L16 4.5Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    {/* Precision medical cross */}
    <path
      d="M16 11.5V19.5M12 15.5H20"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

const SustainableEmblem = () => (
  <svg viewBox="0 0 32 32" fill="none" className="w-7 h-7">
    {/* Duotone ESG leaf blade */}
    <path
      d="M23.5 8.5C15.5 8.5 10 13.5 10 20.5C17 20.5 23.5 16 23.5 8.5Z"
      fill="currentColor"
      fillOpacity="0.18"
    />
    {/* Organic geometric leaf & vein */}
    <path
      d="M23.5 8.5C15.2 8.5 10 13.4 10 20.5C17.1 20.5 23.5 15.8 23.5 8.5Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinejoin="round"
    />
    <path
      d="M9 22.5L17.5 14"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
    />
    {/* Circular ESG supply orbit */}
    <path
      d="M26.5 16C26.5 21.8 21.8 26.5 16 26.5C11.9 26.5 8.4 24.2 6.6 20.8M5.5 16C5.5 10.2 10.2 5.5 16 5.5"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
    />
  </svg>
);

/* ── Sector Configuration ────────────────────────────────────────────────── */

interface SectorItem {
  code: string;
  name: string;
  description: string;
  standard: string;
  href: string;
  Emblem: React.FC;
  accentHex: string;
  accentGlow: string;
  darkText: string;
  lightText: string;
  darkBadgeBg: string;
  lightBadgeBg: string;
}

const industries: SectorItem[] = [
  {
    code: '01',
    name: 'Textile & Garment',
    description: 'Yarn to garment — Turkey, Bangladesh, Vietnam, China',
    standard: 'OEKO-TEX · GOTS',
    href: '/urunlerimiz?category=textile',
    Emblem: TextileEmblem,
    accentHex: '#3B82F6',
    accentGlow: 'rgba(59, 130, 246, 0.22)',
    darkText: 'text-blue-400',
    lightText: 'text-blue-600',
    darkBadgeBg: 'bg-blue-500/10 border-blue-400/25',
    lightBadgeBg: 'bg-blue-50 border-blue-200/90',
  },
  {
    code: '02',
    name: 'Steel & Metal',
    description: 'Mill sourcing across Turkey, India, China',
    standard: 'EN 10204 · ASTM',
    href: '/metal-ve-metalurji',
    Emblem: SteelEmblem,
    accentHex: '#38BDF8',
    accentGlow: 'rgba(56, 189, 248, 0.22)',
    darkText: 'text-sky-400',
    lightText: 'text-sky-600',
    darkBadgeBg: 'bg-sky-500/10 border-sky-400/25',
    lightBadgeBg: 'bg-sky-50 border-sky-200/90',
  },
  {
    code: '03',
    name: 'Machinery',
    description: 'Industrial equipment from Germany, Italy, China',
    standard: 'CE · ISO 9001',
    href: '/tum-sektorler',
    Emblem: MachineryEmblem,
    accentHex: '#8B5CF6',
    accentGlow: 'rgba(139, 92, 246, 0.22)',
    darkText: 'text-violet-400',
    lightText: 'text-violet-600',
    darkBadgeBg: 'bg-violet-500/10 border-violet-400/25',
    lightBadgeBg: 'bg-violet-50 border-violet-200/90',
  },
  {
    code: '04',
    name: 'Automotive',
    description: 'Parts & components — IATF 16949 certified suppliers',
    standard: 'IATF 16949',
    href: '/tum-sektorler',
    Emblem: AutomotiveEmblem,
    accentHex: '#F97316',
    accentGlow: 'rgba(249, 115, 22, 0.22)',
    darkText: 'text-orange-400',
    lightText: 'text-orange-600',
    darkBadgeBg: 'bg-orange-500/10 border-orange-400/25',
    lightBadgeBg: 'bg-orange-50 border-orange-200/90',
  },
  {
    code: '05',
    name: 'Furniture',
    description: 'From Poland, Vietnam, Turkey, and China',
    standard: 'FSC · EN 12520',
    href: '/tum-sektorler',
    Emblem: FurnitureEmblem,
    accentHex: '#F59E0B',
    accentGlow: 'rgba(245, 158, 11, 0.22)',
    darkText: 'text-amber-400',
    lightText: 'text-amber-600',
    darkBadgeBg: 'bg-amber-500/10 border-amber-400/25',
    lightBadgeBg: 'bg-amber-50 border-amber-200/90',
  },
  {
    code: '06',
    name: 'Construction',
    description: 'Ceramics, fixtures, hardware, insulation',
    standard: 'CE · EN · ASTM',
    href: '/yapi-malzemeleri',
    Emblem: ConstructionEmblem,
    accentHex: '#6366F1',
    accentGlow: 'rgba(99, 102, 241, 0.22)',
    darkText: 'text-indigo-400',
    lightText: 'text-indigo-600',
    darkBadgeBg: 'bg-indigo-500/10 border-indigo-400/25',
    lightBadgeBg: 'bg-indigo-50 border-indigo-200/90',
  },
  {
    code: '07',
    name: 'Chemicals',
    description: 'Full regulatory compliance & safety management',
    standard: 'REACH · GHS · CoA',
    href: '/kimya-urunleri',
    Emblem: ChemicalsEmblem,
    accentHex: '#06B6D4',
    accentGlow: 'rgba(6, 182, 212, 0.22)',
    darkText: 'text-cyan-400',
    lightText: 'text-cyan-600',
    darkBadgeBg: 'bg-cyan-500/10 border-cyan-400/25',
    lightBadgeBg: 'bg-cyan-50 border-cyan-200/90',
  },
  {
    code: '08',
    name: 'Packaging',
    description: 'Paper, plastic, glass, metal packaging',
    standard: 'BRCGS · ISO 22000',
    href: '/plastik',
    Emblem: PackagingEmblem,
    accentHex: '#10B981',
    accentGlow: 'rgba(16, 185, 129, 0.22)',
    darkText: 'text-emerald-400',
    lightText: 'text-emerald-600',
    darkBadgeBg: 'bg-emerald-500/10 border-emerald-400/25',
    lightBadgeBg: 'bg-emerald-50 border-emerald-200/90',
  },
  {
    code: '09',
    name: 'Electronics',
    description: 'Components & products from China, Vietnam, Taiwan',
    standard: 'RoHS · CE · FCC',
    href: '/tum-sektorler',
    Emblem: ElectronicsEmblem,
    accentHex: '#0EA5E9',
    accentGlow: 'rgba(14, 165, 233, 0.22)',
    darkText: 'text-sky-400',
    lightText: 'text-sky-600',
    darkBadgeBg: 'bg-sky-500/10 border-sky-400/25',
    lightBadgeBg: 'bg-sky-50 border-sky-200/90',
  },
  {
    code: '10',
    name: 'Food & Agriculture',
    description: 'Full traceability, cold-chain logistics',
    standard: 'ISO 22000 · SGS',
    href: '/endustriyel-tarim-urunleri',
    Emblem: AgricultureEmblem,
    accentHex: '#84CC16',
    accentGlow: 'rgba(132, 204, 22, 0.22)',
    darkText: 'text-lime-400',
    lightText: 'text-lime-600',
    darkBadgeBg: 'bg-lime-500/10 border-lime-400/25',
    lightBadgeBg: 'bg-lime-50 border-lime-200/90',
  },
  {
    code: '11',
    name: 'Medical & Pharma',
    description: 'ISO 13485 compliance, regulatory documentation',
    standard: 'ISO 13485 · GMP',
    href: '/tum-sektorler',
    Emblem: MedicalEmblem,
    accentHex: '#F43F5E',
    accentGlow: 'rgba(244, 63, 94, 0.22)',
    darkText: 'text-rose-400',
    lightText: 'text-rose-600',
    darkBadgeBg: 'bg-rose-500/10 border-rose-400/25',
    lightBadgeBg: 'bg-rose-50 border-rose-200/90',
  },
  {
    code: '12',
    name: 'Sustainable Products',
    description: 'ESG-aligned sourcing with ethical audit programs',
    standard: 'ESG · CBAM · ISO',
    href: '/aktif-karbon',
    Emblem: SustainableEmblem,
    accentHex: '#14B8A6',
    accentGlow: 'rgba(20, 184, 166, 0.22)',
    darkText: 'text-teal-400',
    lightText: 'text-teal-600',
    darkBadgeBg: 'bg-teal-500/10 border-teal-400/25',
    lightBadgeBg: 'bg-teal-50 border-teal-200/90',
  },
];

interface IndustriesProps {
  className?: string;
  cms?: Partial<SectionInstance>;
}

export function Industries({ className, cms }: IndustriesProps = {}) {
  const { t } = useLanguage();
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    const current = (document.documentElement.getAttribute('data-theme') as 'dark' | 'light') || 'dark';
    setTheme(current);

    const observer = new MutationObserver(() => {
      const val = (document.documentElement.getAttribute('data-theme') as 'dark' | 'light') || 'dark';
      setTheme(val);
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  const isLight = theme === 'light';
  const lines = headingLines(cms?.title, INDUSTRY_LINES);
  const sectorNames: string[] | undefined = cms?.content?.sectors;
  const visibleIndustries = Array.isArray(sectorNames)
    ? sectorNames.map((name, i) => ({
        ...(industries.find((item) => item.name === name) ?? industries[i % industries.length]),
        name
      }))
    : industries;

  return (
    <section
      id="industries"
      className={cn(
        'py-20 md:py-28 relative overflow-hidden transition-colors duration-300',
        isLight ? 'bg-[#F8FAFC]' : 'bg-[#060B18]',
        className
      )}
    >
      {/* Top & Bottom Specular Dividers */}
      <div
        className="absolute inset-x-0 top-0 h-px"
        style={{
          background: isLight
            ? 'linear-gradient(90deg, transparent, rgba(15,23,42,0.10), transparent)'
            : 'linear-gradient(90deg, transparent, rgba(96,165,250,0.22), transparent)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-px"
        style={{
          background: isLight
            ? 'linear-gradient(90deg, transparent, rgba(15,23,42,0.08), transparent)'
            : 'linear-gradient(90deg, transparent, rgba(255,255,255,0.08), transparent)',
        }}
      />

      {/* Subtle Architectural Radial Spotlight & Blueprint Grid */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: isLight
            ? 'radial-gradient(ellipse 65% 40% at 50% 0%, rgba(37, 99, 235, 0.06), transparent 70%)'
            : 'radial-gradient(ellipse 65% 42% at 50% 0%, rgba(37, 99, 235, 0.14), transparent 72%)',
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: isLight
            ? 'radial-gradient(rgba(15, 23, 42, 0.055) 1px, transparent 1px)'
            : 'radial-gradient(rgba(148, 163, 184, 0.07) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
          maskImage: 'radial-gradient(ellipse 80% 70% at 50% 35%, #000 30%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 80% 70% at 50% 35%, #000 30%, transparent 100%)',
        }}
      />

      <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16 relative z-10">
        {/* Section Header + Executive Trust Metrics */}
        <AnimatedSection className="mb-14 md:mb-16">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-8">
            <div className="max-w-2xl">
              {/* Eyebrow Pill */}
              <div
                className={cn(
                  'inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-[0.16em] mb-5 border',
                  isLight
                    ? 'bg-blue-50/90 text-blue-700 border-blue-200/80 shadow-xs'
                    : 'bg-blue-500/10 text-blue-300 border-blue-400/20'
                )}
              >
                <span className="relative flex h-2 w-2">
                  <span
                    className={cn(
                      'animate-ping absolute inline-flex h-full w-full rounded-full',
                      isLight ? 'bg-blue-500/60' : 'bg-blue-400/75'
                    )}
                  />
                  <span
                    className={cn(
                      'relative inline-flex rounded-full h-2 w-2',
                      isLight ? 'bg-blue-600' : 'bg-blue-400'
                    )}
                  />
                </span>
                <span>{t(cms?.content?.tagline ?? 'Sectors We Serve')}</span>
              </div>

              {/* Display Heading */}
              <h2
                className={cn(
                  'text-3xl sm:text-4xl md:text-[42px] font-extrabold tracking-tight leading-[1.12]',
                  isLight ? 'text-slate-900' : 'text-white'
                )}
              >
                {t(lines[0])}{' '}
                <span
                  className={cn(
                    'text-transparent bg-clip-text bg-gradient-to-r',
                    isLight
                      ? 'from-blue-600 via-indigo-600 to-cyan-600'
                      : 'from-blue-400 via-cyan-300 to-blue-500'
                  )}
                >
                  {lines.slice(1).map(t).join(' ')}
                </span>
              </h2>

              <p
                className={cn(
                  'mt-4 text-base md:text-lg leading-relaxed',
                  isLight ? 'text-slate-600' : 'text-slate-300/90'
                )}
              >
                {t(
                  cms?.subtitle ?? 'Specialized sourcing, quality control, and logistics protocols for every major manufacturing sector.'
                )}
              </p>
            </div>

            {/* Trust Metric Pills */}
            <div className="flex flex-wrap items-center gap-2.5 md:justify-end">
              {[
                { icon: Sparkles, label: t('12 Core Industrial Verticals') },
                { icon: Globe2, label: t('500+ Audited Factories') },
                { icon: ShieldCheck, label: t('Single Invoice · Doorstep Delivery') },
              ].map(({ icon: Icon, label }) => (
                <div
                  key={label}
                  className={cn(
                    'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors',
                    isLight
                      ? 'bg-white text-slate-700 border-slate-200/90 shadow-xs'
                      : 'bg-white/[0.03] text-slate-200 border-white/[0.08]'
                  )}
                >
                  <Icon
                    size={14}
                    className={isLight ? 'text-blue-600 shrink-0' : 'text-cyan-400 shrink-0'}
                  />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </div>
        </AnimatedSection>

        {/* 4×3 Architectural Sector Grid (Identical 4-col structure on Tablet >=768px & Desktop) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 lg:gap-5">
          {visibleIndustries.map((ind, i) => {
            const { Emblem } = ind;
            return (
              <AnimatedSection key={i} delay={i * 40} className="h-full">
                <a
                  href={ind.href}
                  className={cn(
                    'group relative h-full flex flex-col rounded-2xl p-6 lg:p-7 overflow-hidden border transition-all duration-300 cursor-pointer',
                    'hover:-translate-y-1.5',
                    isLight
                      ? 'bg-white border-slate-200/85 shadow-[0_2px_12px_rgba(15,23,42,0.04)] hover:border-blue-300/90 hover:shadow-[0_18px_38px_-12px_rgba(37,99,235,0.14)]'
                      : 'bg-[#0B1224]/90 border-white/[0.07] hover:border-white/[0.18] shadow-[0_8px_30px_rgba(0,0,0,0.28)] hover:shadow-[0_20px_44px_-12px_rgba(15,23,42,0.85)]'
                  )}
                >
                  {/* Top Signature Accent Line */}
                  <div
                    aria-hidden
                    className="absolute inset-x-0 top-0 h-[2px] transition-opacity duration-300 opacity-50 group-hover:opacity-100"
                    style={{
                      background: `linear-gradient(90deg, transparent, ${ind.accentHex}, transparent)`,
                    }}
                  />

                  {/* Subtle Corner Radial Aura on Hover */}
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -top-12 -left-12 w-40 h-40 rounded-full transition-transform duration-500 group-hover:scale-125"
                    style={{
                      background: `radial-gradient(circle, ${ind.accentGlow} 0%, transparent 70%)`,
                    }}
                  />

                  {/* Top Row: Bespoke Emblem Medallion + Compliance Badge */}
                  <div className="relative z-10 flex items-start justify-between gap-3 mb-5">
                    {/* Layered Medallion */}
                    <div
                      className={cn(
                        'relative w-14 h-14 rounded-2xl flex items-center justify-center border transition-all duration-300 group-hover:scale-105',
                        isLight ? ind.lightBadgeBg : ind.darkBadgeBg,
                        isLight ? ind.lightText : ind.darkText
                      )}
                      style={{
                        boxShadow: isLight
                          ? 'inset 0 1px 0 rgba(255,255,255,0.9)'
                          : `inset 0 1px 0 rgba(255,255,255,0.12), 0 8px 20px -6px ${ind.accentGlow}`,
                      }}
                    >
                      <Emblem />
                    </div>

                    {/* Sector Code + Compliance Micro-Pill */}
                    <div className="flex flex-col items-end gap-1">
                      <span
                        className={cn(
                          'font-mono text-[11px] font-bold tracking-widest',
                          isLight ? 'text-slate-400' : 'text-slate-500'
                        )}
                      >
                        /{ind.code}
                      </span>
                      <span
                        className={cn(
                          'px-2 py-0.5 rounded-md text-[10px] font-semibold tracking-wide border',
                          isLight
                            ? 'bg-slate-50 text-slate-600 border-slate-200/80'
                            : 'bg-white/[0.03] text-slate-300 border-white/[0.07]'
                        )}
                      >
                        {ind.standard}
                      </span>
                    </div>
                  </div>

                  {/* Title & Description */}
                  <div className="relative z-10 flex-1">
                    <h3
                      className={cn(
                        'text-[17px] font-bold tracking-tight mb-2 transition-colors duration-200',
                        isLight
                          ? 'text-slate-900 group-hover:text-blue-600'
                          : 'text-white group-hover:text-blue-300'
                      )}
                    >
                      {t(ind.name)}
                    </h3>

                    <p
                      className={cn(
                        'text-[13px] leading-relaxed',
                        isLight ? 'text-slate-600' : 'text-slate-400'
                      )}
                    >
                      {t(ind.description)}
                    </p>
                  </div>

                  {/* Interactive Card Footer */}
                  <div
                    className={cn(
                      'relative z-10 mt-5 pt-3.5 border-t flex items-center justify-between',
                      isLight ? 'border-slate-100' : 'border-white/[0.06]'
                    )}
                  >
                    <span
                      className={cn(
                        'text-xs font-semibold transition-colors duration-200',
                        isLight
                          ? 'text-slate-500 group-hover:text-blue-600'
                          : 'text-slate-400 group-hover:text-white'
                      )}
                    >
                      {t('Explore Sector')}
                    </span>

                    <span
                      className={cn(
                        'w-7 h-7 rounded-lg flex items-center justify-center border transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5',
                        isLight
                          ? 'bg-slate-50 border-slate-200/80 text-slate-600 group-hover:bg-blue-600 group-hover:border-blue-600 group-hover:text-white'
                          : 'bg-white/[0.04] border-white/[0.08] text-slate-300 group-hover:bg-blue-600 group-hover:border-blue-500 group-hover:text-white'
                      )}
                    >
                      <ArrowUpRight size={14} />
                    </span>
                  </div>
                </a>
              </AnimatedSection>
            );
          })}
        </div>

        {/* Bottom Custom Sourcing & All Sectors Bar */}
        <AnimatedSection delay={250} className="mt-10 md:mt-12">
          <div
            className={cn(
              'rounded-2xl p-6 md:px-8 md:py-6 border flex flex-col md:flex-row md:items-center md:justify-between gap-6',
              isLight
                ? 'bg-white border-slate-200/90 shadow-[0_4px_20px_rgba(15,23,42,0.04)]'
                : 'bg-gradient-to-r from-[#0C152B] via-[#0E1A36] to-[#0B1326] border-blue-400/15'
            )}
          >
            <div className="max-w-2xl">
              <div
                className={cn(
                  'text-xs font-bold uppercase tracking-wider mb-1',
                  isLight ? 'text-blue-600' : 'text-cyan-400'
                )}
              >
                {t('Custom Product & OEM/ODM Sourcing')}
              </div>
              <p
                className={cn(
                  'text-sm md:text-[15px] leading-relaxed',
                  isLight ? 'text-slate-600' : 'text-slate-300'
                )}
              >
                {t(
                  'Need custom specifications or OEM/ODM products beyond these sectors? Our global sourcing engineers match verified factories to your exact technical datasheet.'
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href="/tum-sektorler"
                className={cn(
                  'inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs md:text-sm font-bold border transition-all duration-200',
                  isLight
                    ? 'bg-slate-50 hover:bg-slate-100 text-slate-800 border-slate-200'
                    : 'bg-white/[0.05] hover:bg-white/[0.10] text-white border-white/10'
                )}
              >
                <span>{t('Explore All Sectors')}</span>
                <ArrowUpRight size={15} />
              </a>

              <a
                href="#contact"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs md:text-sm font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-600/25 transition-all duration-200"
              >
                <span>{t('Request Custom Quote')}</span>
                <ArrowRight size={15} />
              </a>
            </div>
          </div>
        </AnimatedSection>
      </div>
    </section>
  );
}
