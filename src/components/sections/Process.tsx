import { PROCESS_LINES, headingLines } from '../../wxm/data/homepageContent';
import type { SectionInstance } from '../../wxm/types';
/**
 * Supply Chain Process — Horizontal scrollable timeline steps
 * with connector lines, animated on scroll.
 */

import { AnimatedSection } from '../ui/AnimatedSection';
import { SectionHeader } from '../ui/SectionHeader';
import { cn } from '../../utils/cn';
import { useLanguage } from '../../utils/LanguageContext';

const steps = [
  {
    step: '01',
    title: 'Inquiry Intake',
    description: 'We understand your requested product, volume, quality standards, timeline, and budget.',
    icon: '💬',
    color: 'from-blue-500 to-blue-700',
    shadow: 'shadow-blue-500/20',
  },
  {
    step: '02',
    title: 'Manufacturer Selection',
    description: 'We identify and shortlist the most suitable verified manufacturers in our network.',
    icon: '🔎',
    color: 'from-violet-500 to-violet-700',
    shadow: 'shadow-violet-500/20',
  },
  {
    step: '03',
    title: 'Negotiation & Order',
    description: 'Together with you, we negotiate pricing, payment terms, and timelines — then place and manage orders.',
    icon: '📝',
    color: 'from-cyan-500 to-cyan-700',
    shadow: 'shadow-cyan-500/20',
  },
  {
    step: '04',
    title: 'Quality Control & Supervision',
    description: 'Before loading, we ensure quality control checks are performed according to the approved order and loading supervision is conducted via contracted international survey agencies, providing you with globally recognized reports.',
    icon: '✅',
    color: 'from-emerald-500 to-emerald-700',
    shadow: 'shadow-emerald-500/20',
  },
  {
    step: '05',
    title: 'Logistics & Customs',
    description: 'We manage freight, cargo insurance, documentation, and customs clearance.',
    icon: '🚢',
    color: 'from-orange-500 to-orange-700',
    shadow: 'shadow-orange-500/20',
  },
  {
    step: '06',
    title: 'Delivery & Support',
    description: 'Your goods arrive on time, on spec. We continue supporting with ongoing analytics.',
    icon: '🎯',
    color: 'from-rose-500 to-rose-700',
    shadow: 'shadow-rose-500/20',
  },
];

interface ProcessProps {
  className?: string;
  cms?: Partial<SectionInstance>;
}

// Merge CMS step content (title/desc) over the bespoke icon/color defaults, by index.
// CMS values are the original English t()-keys, so translation keeps working.
function mergeCmsSteps(cmsSteps?: Array<{ phase?: string; title?: string; desc?: string }>) {
  if (!Array.isArray(cmsSteps)) return steps;
  return cmsSteps.map((c, i) => {
    const s = steps[i % steps.length];
    return {
      ...s,
      step: c.phase ?? String(i + 1).padStart(2, '0'),
      title: c.title ?? s.title,
      description: c.desc ?? s.description,
    };
  });
}

export function Process({ className, cms }: ProcessProps = {}) {
  const { t } = useLanguage();
  const mergedSteps = mergeCmsSteps(cms?.content?.steps);
  const lines = headingLines(cms?.title, PROCESS_LINES);

  return (
    <section id="process" className={cn("pt-20 md:pt-28 pb-8 md:pb-12 bg-[#070C1A] overflow-hidden relative", className)}>
      {/* Gradient divider */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/10 to-transparent" />

      <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16">
        <SectionHeader
          eyebrow={t(cms?.content?.tagline ?? 'How We Work')}
          title={t(lines[0])}
          titleHighlight={lines.slice(1).map(t).join(' ')}
          description={t(cms?.subtitle ?? 'A proven, repeatable process designed to eliminate uncertainty and deliver results — every time.')}
          dark
        />

        {/* Responsive Grid to fit all 6 steps on screen */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6 xl:gap-4 mt-12 md:mt-16">
          {mergedSteps.map((step, i) => (
            <AnimatedSection
              key={i}
              delay={i * 80}
              className="w-full h-full"
            >
              <div className={cn(
                'relative h-full flex flex-col p-6 xl:p-5 rounded-2xl',
                'bg-white/[0.03] border border-white/[0.07]',
                'hover:bg-white/[0.06] hover:border-white/[0.12]',
                'hover:-translate-y-2 transition-all duration-300',
                'hover:shadow-2xl', step.shadow
              )}>
                {/* Step number container */}
                <div className={cn(
                  'w-14 h-14 xl:w-12 xl:h-12 rounded-xl flex items-center justify-center text-2xl xl:text-xl mb-5 xl:mb-4',
                  `bg-gradient-to-br ${step.color}`,
                  'shadow-lg', step.shadow
                )}>
                  <span role="img" aria-label={t(step.title)}>{step.icon}</span>
                </div>

                {/* Step badge */}
                <div className="absolute top-5 right-5 text-xs font-bold text-slate-600 tabular-nums">
                  {step.step}
                </div>

                <h3 className="text-[17px] md:text-lg font-bold text-white mb-2.5 leading-snug">{t(step.title)}</h3>
                <p className="text-[13.5px] md:text-sm text-slate-400 leading-relaxed flex-1">{t(step.description)}</p>

                {/* Connector arrow (not on last, only on large wide screens xl) */}
                {i < mergedSteps.length - 1 && (
                  <div className="absolute -right-3.5 xl:-right-[10px] top-1/2 -translate-y-1/2 w-5 h-5 hidden xl:flex items-center justify-center z-10 pointer-events-none">
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
                      <path d="M4 10h12M12 6l4 4-4 4" stroke="#334155" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </div>
                )}
              </div>
            </AnimatedSection>
          ))}
        </div>
      </div>
    </section>
  );
}
