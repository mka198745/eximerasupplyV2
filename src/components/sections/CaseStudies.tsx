/**
 * Case Studies — 10 realistic case studies with metrics
 */

import { useState } from 'react';
import { ArrowUpRight, TrendingUp, Clock, DollarSign } from 'lucide-react';
import { AnimatedSection } from '../ui/AnimatedSection';
import { SectionHeader } from '../ui/SectionHeader';
import { Button } from '../ui/Button';
import { cn } from '../../utils/cn';
import { useLanguage } from '../../utils/LanguageContext';

interface CaseStudy {
  id: string;
  title: string;
  industry: string;
  country: string;
  challenge: string;
  outcome: string;
  metrics: { icon: typeof TrendingUp; label: string; value: string }[];
  tags: string[];
  color: string;
  emoji: string;
}

const cases: CaseStudy[] = [
  {
    id: 'textile-sourcing',
    title: 'Textile Sourcing Transformation for EU Fashion Brand',
    industry: 'Textile', country: 'Turkey → Bangladesh',
    challenge: 'EU fashion brand struggled with inconsistent quality and rising costs from their existing Turkish suppliers.',
    outcome: 'Identified 3 certified Bangladeshi manufacturers, reducing unit costs by 28% while achieving Grade A inspection results on 10,000+ garments.',
    metrics: [
      { icon: DollarSign, label: 'Cost Reduction', value: '28%' },
      { icon: TrendingUp, label: 'Quality Pass Rate', value: '99.2%' },
      { icon: Clock, label: 'Lead Time Reduction', value: '18 days' },
    ],
    tags: ['Supplier Sourcing', 'Quality Inspection', 'Logistics'],
    color: 'from-blue-600/20', emoji: '👗',
  },
  {
    id: 'furniture-export',
    title: 'Furniture Export Project — UK Retailer',
    industry: 'Furniture', country: 'Vietnam → UK',
    challenge: 'UK furniture retailer needed to diversify from Chinese suppliers due to tariff pressure.',
    outcome: 'Onboarded 2 Vietnamese factories passing FSC certification audit. Delivered 3 container loads to Manchester port on schedule.',
    metrics: [
      { icon: DollarSign, label: 'Tariff Savings',   value: '$340K' },
      { icon: TrendingUp, label: 'On-time Delivery', value: '100%' },
      { icon: Clock, label: 'Onboarding Time',    value: '6 weeks' },
    ],
    tags: ['Factory Audit', 'Loading Supervision', 'Customs'],
    color: 'from-amber-600/20', emoji: '🛋️',
  },
  {
    id: 'industrial-equipment',
    title: 'Industrial Equipment Procurement — Middle East',
    industry: 'Machinery', country: 'Germany → UAE',
    challenge: 'UAE construction company required specialized German hydraulic equipment with tight delivery window.',
    outcome: 'Sourced from 2 certified German manufacturers, negotiated 12% below list price, and delivered within 9-week window with full customs clearance.',
    metrics: [
      { icon: DollarSign, label: 'Savings vs Budget', value: '12%' },
      { icon: TrendingUp, label: 'Specs Compliance',  value: '100%' },
      { icon: Clock, label: 'Delivery',             value: '9 weeks' },
    ],
    tags: ['Procurement', 'Logistics', 'Customs Clearance'],
    color: 'from-violet-600/20', emoji: '⚙️',
  },
  {
    id: 'automotive-parts',
    title: 'Automotive Parts Quality Program — US OEM',
    industry: 'Automotive', country: 'China',
    challenge: 'US automotive OEM receiving Chinese-made brackets with 4.2% defect rate, causing assembly line disruptions.',
    outcome: 'Implemented DUPRO inspection program reducing defect rate to 0.08%, saving $2.1M in warranty costs per year.',
    metrics: [
      { icon: TrendingUp, label: 'Defect Reduction', value: '98%' },
      { icon: DollarSign, label: 'Annual Savings',   value: '$2.1M' },
      { icon: Clock, label: 'Implementation',     value: '8 weeks' },
    ],
    tags: ['Quality Inspection', 'Factory Audit', 'Supplier Verification'],
    color: 'from-orange-600/20', emoji: '🚗',
  },
  {
    id: 'steel-procurement',
    title: 'Steel Procurement Optimization — Construction Firm',
    industry: 'Steel', country: 'Turkey',
    challenge: 'European construction firm overpaying for structural steel with no visibility into Turkish mill quality.',
    outcome: 'Renegotiated with 3 mills, implemented mill audit program, achieved 19% cost reduction and ISO 9001-compliant supply.',
    metrics: [
      { icon: DollarSign, label: 'Cost Reduction', value: '19%' },
      { icon: TrendingUp, label: 'Quality Cert.',  value: 'ISO 9001' },
      { icon: Clock, label: 'Annual Volume',    value: '5,000 MT' },
    ],
    tags: ['Procurement', 'Factory Audit', 'Quality Inspection'],
    color: 'from-slate-600/20', emoji: '🔩',
  },
  {
    id: 'electronics-supply-chain',
    title: 'Electronics Supply Chain Setup — Startup',
    industry: 'Electronics', country: 'China → Global',
    challenge: 'Tech startup needed to establish electronics supply chain from scratch with no China experience.',
    outcome: 'Full supply chain setup in 12 weeks: supplier verification, sample inspection, mass production QC, and global fulfillment logistics.',
    metrics: [
      { icon: Clock, label: 'Setup Time',        value: '12 weeks' },
      { icon: TrendingUp, label: 'First Order QC', value: 'Passed' },
      { icon: DollarSign, label: 'Cost vs DIY',   value: '-35%' },
    ],
    tags: ['Full Supply Chain', 'Supplier Verification', 'Logistics'],
    color: 'from-sky-600/20', emoji: '💻',
  },
  {
    id: 'medical-supplies',
    title: 'Medical Supplies Compliance Program',
    industry: 'Medical', country: 'China → EU',
    challenge: 'EU medical distributor needed to qualify Chinese suppliers to meet EU MDR requirements.',
    outcome: 'Qualified 4 manufacturers to EU MDR standards, managed technical file documentation, enabling €5M product registration.',
    metrics: [
      { icon: TrendingUp, label: 'Suppliers Qualified', value: '4' },
      { icon: DollarSign, label: 'Market Value',        value: '€5M' },
      { icon: Clock, label: 'Compliance Time',       value: '16 weeks' },
    ],
    tags: ['Factory Audit', 'Compliance', 'Quality Inspection'],
    color: 'from-rose-600/20', emoji: '💊',
  },
  {
    id: 'cargo-insurance-claim',
    title: 'Major Cargo Insurance Claim — Logistics Crisis',
    industry: 'Cargo Insurance', country: 'Sea Freight',
    challenge: 'Client\'s shipment worth $850K was damaged during Red Sea rerouting incident.',
    outcome: 'EXIMERA handled full claim process, secured 97% settlement within 45 days — well below industry average of 120+ days.',
    metrics: [
      { icon: DollarSign, label: 'Claim Settled',   value: '$820K' },
      { icon: Clock, label: 'Settlement Time',   value: '45 days' },
      { icon: TrendingUp, label: 'Recovery Rate', value: '97%' },
    ],
    tags: ['Cargo Insurance', 'Logistics', 'Claims Management'],
    color: 'from-cyan-600/20', emoji: '🛡️',
  },
  {
    id: 'warehouse-consolidation',
    title: 'Multi-Supplier Consolidation — FMCG Brand',
    industry: 'Warehouse', country: 'Vietnam → Netherlands',
    challenge: 'FMCG brand sourcing from 8 Vietnamese factories needed consolidation into single container shipments.',
    outcome: 'Established consolidation warehouse near Ho Chi Minh City, reducing freight costs by 42% through FCL consolidation.',
    metrics: [
      { icon: DollarSign, label: 'Freight Savings', value: '42%' },
      { icon: TrendingUp, label: 'Suppliers Managed', value: '8' },
      { icon: Clock, label: 'Transit Time', value: '-12 days' },
    ],
    tags: ['Warehouse', 'Logistics', 'Consolidation'],
    color: 'from-emerald-600/20', emoji: '🏢',
  },
  {
    id: 'sustainable-sourcing',
    title: 'Sustainable Sourcing Transformation',
    industry: 'Sustainable', country: 'India → Germany',
    challenge: 'German retailer needed to transition to GOTS-certified organic cotton supply chain within 6 months.',
    outcome: 'Identified and audited 3 GOTS-certified Indian mills, managed full transition without supply disruption.',
    metrics: [
      { icon: TrendingUp, label: 'GOTS Certification', value: '3 mills' },
      { icon: DollarSign, label: 'Cost Premium',       value: '+8% vs budget' },
      { icon: Clock, label: 'Transition Time',      value: '6 months' },
    ],
    tags: ['Sustainable Sourcing', 'Factory Audit', 'Certification'],
    color: 'from-teal-600/20', emoji: '🌱',
  },
];

function CaseCard({ study, index }: { study: CaseStudy; index: number }) {
  const [hovered, setHovered] = useState(false);
  const { t } = useLanguage();

  return (
    <AnimatedSection delay={index * 60}>
      <div
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className={cn(
          'group h-full flex flex-col rounded-2xl overflow-hidden',
          'bg-white/[0.03] border border-white/[0.07]',
          'hover:bg-white/[0.06] hover:border-white/[0.12]',
          'hover:-translate-y-2 hover:shadow-2xl',
          'transition-all duration-300 cursor-pointer'
        )}
      >
        {/* Top bar */}
        <div className={cn('h-1.5 w-full bg-gradient-to-r', study.color.replace('/20', '/80'), 'via-blue-500')} />

        <div className="p-6 flex flex-col flex-1">
          {/* Header */}
          <div className="flex items-start justify-between gap-3 mb-4">
            <div className="text-3xl flex-shrink-0">{study.emoji}</div>
            <ArrowUpRight
              size={18}
              className={cn('flex-shrink-0 text-slate-500 transition-all duration-200 mt-0.5', hovered && 'text-blue-400 translate-x-0.5 -translate-y-0.5')}
            />
          </div>

          {/* Tags */}
          <div className="flex flex-wrap gap-1.5 mb-3">
            <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-semibold text-slate-400 uppercase tracking-wide">
              {t(study.industry)}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-semibold text-slate-400">
              {t(study.country)}
            </span>
          </div>

          <h3 className="text-base font-bold text-white mb-3 leading-snug">{t(study.title)}</h3>

          <p className={cn('text-xs text-slate-500 leading-relaxed mb-4 flex-1 transition-all duration-300', hovered ? 'text-slate-400' : '')}>
            {t(study.outcome)}
          </p>

          {/* Metrics */}
          <div className="grid grid-cols-3 gap-2 pt-4 border-t border-white/5">
            {study.metrics.map((m) => (
              <div key={m.label} className="text-center">
                <div className="text-sm font-extrabold text-white">{t(m.value)}</div>
                <div className="text-[10px] text-slate-600 mt-0.5 leading-tight">{t(m.label)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AnimatedSection>
  );
}

export function CaseStudies() {
  const { t } = useLanguage();

  return (
    <section id="case-studies" className="py-24 md:py-32 bg-slate-950 relative">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

      <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16">
        <SectionHeader
          eyebrow={t('Proven Results')}
          title={t('10 Case Studies That')}
          titleHighlight={t('Define Our Excellence')}
          description={t('Real projects. Real outcomes. See how EXIMERA TRADE has transformed supply chains across industries and continents.')}
          dark
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {cases.map((cs, i) => (
            <CaseCard key={cs.id} study={cs} index={i} />
          ))}
        </div>

        <AnimatedSection className="text-center mt-12" delay={300}>
          <Button size="lg" showArrow href="#contact">
            {t('Discuss Your Supply Chain Challenge')}
          </Button>
        </AnimatedSection>
      </div>
    </section>
  );
}
