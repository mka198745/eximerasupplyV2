import { databaseState } from '../../utils/databaseState';
import type { SectionInstance } from '../../wxm/types';
/**
 * Why EXIMERA — Split-layout section with feature highlights
 * Left: large statement. Right: feature cards with icons.
 */

import { useState, useEffect } from 'react';
import { CheckCircle2, Zap, Globe2, BarChart3, Users, Lock } from 'lucide-react';
import { AnimatedSection } from '../ui/AnimatedSection';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { cn } from '../../utils/cn';
import { useLanguage } from '../../utils/LanguageContext';

const TRUSTED_COUNTRIES = ['USA', 'Germany', 'UK', 'UAE', 'France', 'Australia', 'Canada', 'Netherlands', 'Italy', 'Spain', 'Portugal', 'Brazil', 'Japan', 'South Korea', 'Saudi Arabia', 'Qatar'];

const TRUSTED_COUNTRIES_ROTATED = [...TRUSTED_COUNTRIES.slice(8), ...TRUSTED_COUNTRIES.slice(0, 8)];

const COUNTRY_FLAGS: Record<string, string> = {
  USA: '\u{1F1FA}\u{1F1F8}', Germany: '\u{1F1E9}\u{1F1EA}', UK: '\u{1F1EC}\u{1F1E7}', UAE: '\u{1F1E6}\u{1F1EA}', France: '\u{1F1EB}\u{1F1F7}',
  Australia: '\u{1F1E6}\u{1F1FA}', Canada: '\u{1F1E8}\u{1F1E6}', Netherlands: '\u{1F1F3}\u{1F1F1}', Italy: '\u{1F1EE}\u{1F1F9}',
  Spain: '\u{1F1EA}\u{1F1F8}', Portugal: '\u{1F1F5}\u{1F1F9}', Brazil: '\u{1F1E7}\u{1F1F7}', Japan: '\u{1F1EF}\u{1F1F5}',
  'South Korea': '\u{1F1F0}\u{1F1F7}', 'Saudi Arabia': '\u{1F1F8}\u{1F1E6}', Qatar: '\u{1F1F6}\u{1F1E6}'
};

type MarqueeT = (s: string) => string;

function CountryPill({ name, isLight, t }: { name: string; isLight: boolean; t: MarqueeT }) {
  return (
    <span className={cn(
      'inline-flex items-center gap-3 px-4 sm:px-5 py-2.5 sm:py-3 rounded-2xl transition-all duration-300 cursor-default select-none',
      isLight
        ? 'bg-white border border-slate-200/90 text-slate-900 shadow-sm shadow-slate-200/60 hover:border-orange-500/60 hover:shadow-md hover:-translate-y-0.5'
        : 'bg-white/[0.05] border border-white/[0.1] text-slate-100 hover:bg-white/[0.09] hover:border-orange-500/50 hover:-translate-y-0.5'
    )}>
      <span
        role="img"
        aria-label={name}
        className={cn(
          'w-9 h-9 rounded-xl flex items-center justify-center text-xl shrink-0',
          isLight
            ? 'bg-gradient-to-br from-orange-50 to-amber-100/70 border border-orange-200/60'
            : 'bg-gradient-to-br from-orange-500/15 to-amber-500/[0.06] border border-orange-500/25'
        )}
      >
        {COUNTRY_FLAGS[name] || '\u{1F310}'}
      </span>
      <span className="text-sm md:text-base font-bold whitespace-nowrap">{t(name)}</span>
    </span>
  );
}

function MarqueeRow({ items, isLight, t, reverse = false }: { items: string[]; isLight: boolean; t: MarqueeT; reverse?: boolean }) {
  return (
    <div className="relative w-full overflow-hidden py-0.5 [mask-image:linear-gradient(to_right,transparent,white_6%,white_94%,transparent)] md:[mask-image:linear-gradient(to_right,transparent,white_10%,white_90%,transparent)]">
      <div className={cn('flex whitespace-nowrap', reverse ? 'animate-marquee-reverse' : 'animate-marquee')}>
        {[0, 1].map((dup) => (
          <div key={dup} className="flex items-center gap-3 sm:gap-4 pr-3 sm:pr-4 shrink-0" aria-hidden={dup === 1}>
            {items.map((c) => (
              <CountryPill key={dup === 1 ? `${c}-clone` : c} name={c} isLight={isLight} t={t} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

const reasons = [
  {
    icon: Globe2,
    title: 'Global Sourcing, EXIMERA Supply Chain Assurance',
    description: 'With our network of agents in Turkey, Vietnam, Indonesia, Thailand, Malaysia, and new representatives joining us every day, we eliminate language, cultural, and regulatory barriers in manufacturing countries.',
    color: 'text-blue-400',
    bg: 'bg-blue-500/10',
  },
  {
    icon: CheckCircle2,
    title: '500+ Verified Manufacturers',
    description: 'Secure quality products for different sectors through our solution partnerships — supplied by your sourcing partner with the EXIMERA Supply Chain assurance.',
    color: 'text-emerald-400',
    bg: 'bg-emerald-500/10',
  },
  {
    icon: Zap,
    title: 'Speed & Efficiency',
    description: 'Optimized workflows that reduce lead times by up to 30% versus managing supply chains in-house.',
    color: 'text-orange-400',
    bg: 'bg-orange-500/10',
  },
  {
    icon: BarChart3,
    title: 'International Independent Audit Guarantee & Transparent Reporting',
    description: 'Real-time dashboard with full cost breakdown, inspection reports, and shipment tracking.',
    color: 'text-purple-400',
    bg: 'bg-purple-500/10',
  },
  {
    icon: Lock,
    title: 'Risk Management',
    description: 'Manufacturer verification, cargo insurance, quality control, compliance screening, and logistics management at every stage.',
    color: 'text-rose-400',
    bg: 'bg-rose-500/10',
  },
  {
    icon: Users,
    title: 'Dedicated Team',
    description: 'A named account manager and specialist team — not a ticket system — for every client.',
    color: 'text-cyan-400',
    bg: 'bg-cyan-500/10',
  },
];

// Merge CMS card content (title/desc) over the bespoke icon/color defaults, by index.
// CMS values are the original English t()-keys, so translation keeps working.
function mergeCmsCards(cmsCards?: Array<{ title?: string; desc?: string }>) {
  if (!Array.isArray(cmsCards)) return reasons;
  return cmsCards.map((c, i) => {
    const r = reasons[i % reasons.length];
    return {
      ...r,
      title: c.title ?? r.title,
      description: c.desc ?? r.description,
    };
  });
}

const achievements = [
  { value: '12+', label: 'Years Experience' },
  { value: '$2B+', label: 'Trade Facilitated' },
  { value: '200+', label: 'Active Clients' },
  { value: '4.9★', label: 'Client Rating' },
];

export function WhyEximera({ cms }: { cms?: Partial<SectionInstance> } = {}) {
  const { t } = useLanguage();
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const saved = databaseState.getItem('eximera_theme');
      return (saved === 'light' || saved === 'dark') ? saved : 'dark';
    }
    return 'dark';
  });

  useEffect(() => {
    const currentTheme = document.documentElement.getAttribute('data-theme') as 'dark' | 'light' || 'dark';
    setTheme(currentTheme);

    const observer = new MutationObserver(() => {
      const val = document.documentElement.getAttribute('data-theme') as 'dark' | 'light' || 'dark';
      setTheme(val);
    });

    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  const isLight = theme === 'light';

  return (
    <section id="about" className="py-24 md:py-32 bg-slate-950 relative overflow-hidden">
      {/* Decorative glow */}
      <div className="absolute right-0 top-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-blue-900/10 blur-[120px] pointer-events-none" aria-hidden />

      <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16">
        <div className="grid lg:grid-cols-2 gap-16 lg:gap-24 items-start">

          {/* LEFT — Statement */}
          <div className="lg:sticky lg:top-20 lg:pt-6">
            <AnimatedSection direction="left">
              <Badge variant="blue" className="mb-2 font-bold uppercase text-xs">{t(cms?.content?.tagline ?? 'Why EXIMERA TRADE')}</Badge>
            </AnimatedSection>

            <AnimatedSection direction="left" delay={100}>
              <style dangerouslySetInnerHTML={{ __html: `
                @keyframes attention-scale {
                  0%, 100% {
                    transform: scale(1);
                    text-shadow: 0 0 12px rgba(220, 38, 38, 0.2);
                  }
                  50% {
                    transform: scale(1.02);
                    text-shadow: 0 0 24px rgba(185, 28, 28, 0.5);
                  }
                }
                .attention-animation {
                  animation: attention-scale 2.5s infinite ease-in-out;
                  display: inline-block;
                }
                @keyframes pulse-glow {
                  0%, 100% { transform: scale(1); opacity: 0.25; }
                  50% { transform: scale(1.15); opacity: 0.6; }
                }
                @keyframes rotate-radar {
                  0% { transform: rotate(0deg); }
                  100% { transform: rotate(360deg); }
                }
                .pulse-slow {
                  animation: pulse-glow 4s infinite ease-in-out;
                }
                .pulse-fast {
                  animation: pulse-glow 2.5s infinite ease-in-out;
                }
                .rotate-slow {
                  animation: rotate-radar 14s infinite linear;
                }
                @keyframes attention-orange-scale {
                  0%, 100% {
                    transform: scale(1);
                    text-shadow: 0 0 10px rgba(234, 88, 12, 0.2);
                  }
                  50% {
                    transform: scale(1.02);
                    text-shadow: 0 0 20px rgba(234, 88, 12, 0.6);
                  }
                }
                .attention-orange {
                  animation: attention-orange-scale 3s infinite ease-in-out;
                  display: inline-block;
                }
              `}} />
              <h2 className="text-3xl md:text-4xl font-extrabold text-white tracking-tight leading-snug mb-4 mt-1">
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400 font-extrabold uppercase text-2xl md:text-3xl lg:text-4xl block mb-2">
                  {t(cms?.title ?? 'SINGLE CONTACT, FULL CONTROL.')}
                </span>{' '}
                <span className="text-slate-350 text-base md:text-lg font-normal leading-relaxed block mb-4">
                  {t(cms?.subtitle ?? "Don't get lost dealing with manufacturers, logistics providers, insurers, and inspectors;")}
                </span>{' '}
                <span className="text-slate-400 text-sm md:text-base font-normal leading-relaxed block mb-4 italic pl-4 border-l border-slate-500/30">
                  {t("Don't lose time with logistics, quality control, insurance, supervision, and customs processes. Purchase the products you need directly from the EXIMERA Supply Chain. From your order to delivery, the entire process is managed by us together with our solution partners, under a single-point responsibility principle.")}
                </span>{' '}
                <span className="attention-animation text-transparent bg-clip-text bg-gradient-to-r from-amber-500 via-rose-500 to-red-600 font-black text-2xl md:text-3xl lg:text-3.5xl uppercase tracking-tight">
                  {t('LET US BE THE SINGLE CONTACT FOR THE ENTIRE PROCESS AS YOUR SUPPLIER.')}
                </span>
              </h2>
            </AnimatedSection>

            <AnimatedSection direction="left" delay={200}>
              <p className="text-sm text-slate-400 leading-relaxed mb-4 whitespace-pre-line">
                {t('What matters to us is not merely selling products; it is delivering quality, consistency, and trust with every order. That is why we select our products meticulously, source them in line with our quality standards, and deliver them on time.\nEXIMERA SUPPLY CHAIN is your strategic supply chain partner, combining on-the-ground expertise, proprietary technology, and deep manufacturer relationships to give you a sourcing advantage in purchasing and raw material procurement.')}
              </p>
              <div className="mb-6">
                <span className="attention-orange font-extrabold text-orange-600 dark:text-orange-500 text-lg md:text-xl uppercase tracking-wider">
                  {t('Single contractor, single solution, single address.')}
                </span>
              </div>
            </AnimatedSection>

            {/* Premium Interactive Motion Graphic Animation (Frameless light solid canvas & larger) */}
            <AnimatedSection direction="left" delay={300}>
              <div className="bg-slate-50 rounded-3xl p-6 md:p-8 overflow-hidden mb-8 relative w-full">
                <svg viewBox="0 0 840 420" className="w-full h-auto" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <linearGradient id="center-glow" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#2dd4bf" />
                      <stop offset="100%" stopColor="#0f766e" />
                    </linearGradient>
                    
                    {/* Path definitions for motion */}
                    <path id="flow-factory" d="M 600 100 Q 500 110 400 225" />
                    <path id="flow-truck" d="M 630 180 Q 515 180 410 225" />
                    <path id="flow-shield" d="M 630 270 Q 515 270 410 225" />
                    <path id="flow-checklist" d="M 600 350 Q 500 340 400 225" />
                    <path id="flow-buyer" d="M 380 225 Q 260 210 140 225" />
                  </defs>

                  {/* Flow lines (underneath elements, subtle dashed connectors) */}
                  <path d="M 600 100 Q 500 110 400 225" stroke="#334155" strokeWidth="1.5" strokeDasharray="4 4" />
                  <path d="M 630 180 Q 515 180 410 225" stroke="#334155" strokeWidth="1.5" strokeDasharray="4 4" />
                  <path d="M 630 270 Q 515 270 410 225" stroke="#334155" strokeWidth="1.5" strokeDasharray="4 4" />
                  <path d="M 600 350 Q 500 340 400 225" stroke="#334155" strokeWidth="1.5" strokeDasharray="4 4" />
                  <path d="M 380 225 Q 260 210 140 225" stroke="#475569" strokeWidth="2" strokeDasharray="6 4" />

                  {/* Animated Particles along paths */}
                  {/* Particles from Factory */}
                  <circle r="4.5" fill="#2dd4bf" opacity="0.95">
                    <animateMotion dur="3.5s" repeatCount="indefinite" begin="0s">
                      <mpath href="#flow-factory" />
                    </animateMotion>
                  </circle>
                  <circle r="4.5" fill="#2dd4bf" opacity="0.95">
                    <animateMotion dur="3.5s" repeatCount="indefinite" begin="1.1s">
                      <mpath href="#flow-factory" />
                    </animateMotion>
                  </circle>
                  <circle r="4.5" fill="#2dd4bf" opacity="0.95">
                    <animateMotion dur="3.5s" repeatCount="indefinite" begin="2.3s">
                      <mpath href="#flow-factory" />
                    </animateMotion>
                  </circle>

                  {/* Particles from Truck */}
                  <circle r="4.5" fill="#2dd4bf" opacity="0.95">
                    <animateMotion dur="3.5s" repeatCount="indefinite" begin="0.4s">
                      <mpath href="#flow-truck" />
                    </animateMotion>
                  </circle>
                  <circle r="4.5" fill="#2dd4bf" opacity="0.95">
                    <animateMotion dur="3.5s" repeatCount="indefinite" begin="1.5s">
                      <mpath href="#flow-truck" />
                    </animateMotion>
                  </circle>
                  <circle r="4.5" fill="#2dd4bf" opacity="0.95">
                    <animateMotion dur="3.5s" repeatCount="indefinite" begin="2.7s">
                      <mpath href="#flow-truck" />
                    </animateMotion>
                  </circle>

                  {/* Particles from Shield */}
                  <circle r="4.5" fill="#2dd4bf" opacity="0.95">
                    <animateMotion dur="3.5s" repeatCount="indefinite" begin="0.8s">
                      <mpath href="#flow-shield" />
                    </animateMotion>
                  </circle>
                  <circle r="4.5" fill="#2dd4bf" opacity="0.95">
                    <animateMotion dur="3.5s" repeatCount="indefinite" begin="1.9s">
                      <mpath href="#flow-shield" />
                    </animateMotion>
                  </circle>
                  <circle r="4.5" fill="#2dd4bf" opacity="0.95">
                    <animateMotion dur="3.5s" repeatCount="indefinite" begin="3.0s">
                      <mpath href="#flow-shield" />
                    </animateMotion>
                  </circle>

                  {/* Particles from Checklist */}
                  <circle r="4.5" fill="#2dd4bf" opacity="0.95">
                    <animateMotion dur="3.5s" repeatCount="indefinite" begin="1.2s">
                      <mpath href="#flow-checklist" />
                    </animateMotion>
                  </circle>
                  <circle r="4.5" fill="#2dd4bf" opacity="0.95">
                    <animateMotion dur="3.5s" repeatCount="indefinite" begin="2.4s">
                      <mpath href="#flow-checklist" />
                    </animateMotion>
                  </circle>

                  {/* Single Consolidated Particle from Center to Buyer */}
                  <circle r="7.5" fill="#a78bfa" opacity="0.95">
                    <animateMotion dur="2.4s" repeatCount="indefinite" begin="0s">
                      <mpath href="#flow-buyer" />
                    </animateMotion>
                  </circle>
                  <circle r="7.5" fill="#a78bfa" opacity="0.95">
                    <animateMotion dur="2.4s" repeatCount="indefinite" begin="1.2s">
                      <mpath href="#flow-buyer" />
                    </animateMotion>
                  </circle>

                  {/* Pulsing rings in Center */}
                  <circle cx="400" cy="225" r="40" stroke="#2dd4bf" strokeWidth="1.2" strokeOpacity="0.5" className="pulse-slow" style={{ transformOrigin: '400px 225px' }} />
                  <circle cx="400" cy="225" r="62" stroke="#2dd4bf" strokeWidth="1.2" strokeOpacity="0.3" className="pulse-fast" style={{ transformOrigin: '400px 225px' }} />
                  
                  {/* Radar line revolving round center */}
                  <circle cx="400" cy="225" r="90" stroke="#475569" strokeWidth="1" strokeDasharray="4 6" className="rotate-slow" style={{ transformOrigin: '400px 225px' }} />

                  {/* CENTRAL SPHERE ("Eximera Trade") */}
                  <circle cx="400" cy="225" r="28" fill="url(#center-glow)" stroke="#ffffff" strokeWidth="2.5" />
                  <text x="400" y="278" textAnchor="middle" fontSize="16" fontWeight="900" fill="#0f172a" fontFamily="Inter, sans-serif">EXIMERA TRADE</text>

                  {/* LEFT SIDE — Buyer / "Siz / Alıcı" */}
                  <g transform="translate(140, 225)">
                    <circle cx="0" cy="0" r="38" fill="#8b5cf6" fillOpacity="0.15" stroke="#a78bfa" strokeWidth="2.5" strokeOpacity="0.8" className="pulse-slow" style={{ transformOrigin: '0px 0px' }} />
                    <circle cx="0" cy="0" r="28" fill="#ffffff" stroke="#a78bfa" strokeWidth="2.5" />
                    <g transform="translate(-16, -16) scale(1.35)">
                      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" stroke="#7c3aed" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                      <circle cx="12" cy="7" r="4" stroke="#7c3aed" strokeWidth="2" fill="none" />
                    </g>
                    {/* Label */}
                    <text x="0" y="56" textAnchor="middle" fontSize="16" fontWeight="900" fill="#0f172a" fontFamily="Inter, sans-serif">{t('You / Buyer')}</text>
                  </g>

                  {/* RIGHT SIDE — 4 Providers */}
                  {/* 1. Factory / "Üretici" */}
                  <g transform="translate(600, 100)">
                    <circle cx="0" cy="0" r="26" fill="#ffffff" stroke="#475569" strokeWidth="2.5" />
                    <g transform="translate(-15, -15) scale(1.25)">
                      <path d="M2 20V9l7 3 7-3 6 3v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                      <path d="M12 13V20" stroke="#1e293b" strokeWidth="1.5" />
                      <path d="M17 13V20" stroke="#1e293b" strokeWidth="1.5" />
                    </g>
                    <text x="36" y="6" textAnchor="start" fontSize="15" fontWeight="800" fill="#0f172a" fontFamily="Inter, sans-serif">{t('Manufacturer')}</text>
                  </g>

                  {/* 2. Truck / "Lojistik" */}
                  <g transform="translate(630, 180)">
                    <circle cx="0" cy="0" r="26" fill="#ffffff" stroke="#475569" strokeWidth="2.5" />
                    <g transform="translate(-15, -14) scale(1.25)">
                      <path d="M14 18H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                      <path d="M14 18h6a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-6v12Z" stroke="#1e293b" strokeWidth="1.5" fill="none" />
                      <circle cx="7.5" cy="18.5" r="2.5" stroke="#1e293b" strokeWidth="1.5" fill="none" />
                      <circle cx="16.5" cy="18.5" r="2.5" stroke="#1e293b" strokeWidth="1.5" fill="none" />
                    </g>
                    <text x="36" y="6" textAnchor="start" fontSize="15" fontWeight="800" fill="#0f172a" fontFamily="Inter, sans-serif">{t('Logistics')}</text>
                  </g>

                  {/* 3. Shield / "Sigorta" */}
                  <g transform="translate(630, 270)">
                    <circle cx="0" cy="0" r="26" fill="#ffffff" stroke="#475569" strokeWidth="2.5" />
                    <g transform="translate(-15, -15) scale(1.25)">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                    </g>
                    <text x="36" y="6" textAnchor="start" fontSize="15" fontWeight="800" fill="#0f172a" fontFamily="Inter, sans-serif">{t('Insurance')}</text>
                  </g>

                  {/* 4. Checklist / "Denetim" */}
                  <g transform="translate(600, 350)">
                    <circle cx="0" cy="0" r="26" fill="#ffffff" stroke="#475569" strokeWidth="2.5" />
                    <g transform="translate(-15, -15) scale(1.25)">
                      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                      <rect x="8" y="2" width="8" height="4" rx="1" ry="1" stroke="#1e293b" strokeWidth="1.5" fill="none" />
                      <path d="M9 12h6" stroke="#1e293b" strokeWidth="1.5" />
                      <path d="M9 16h6" stroke="#1e293b" strokeWidth="1.5" />
                    </g>
                    <text x="36" y="6" textAnchor="start" fontSize="15" fontWeight="800" fill="#0f172a" fontFamily="Inter, sans-serif">{t('Inspection')}</text>
                  </g>
                </svg>
              </div>
            </AnimatedSection>

            <AnimatedSection direction="left" delay={400}>
              <Button size="lg" showArrow href="#contact">
                {t('Book a Discovery Call')}
              </Button>
            </AnimatedSection>
          </div>

          {/* RIGHT — Feature cards */}
          <div className="space-y-2.5">
            {mergeCmsCards(cms?.content?.cards).map((r, i) => (
              <AnimatedSection key={r.title + '-' + i} direction="right" delay={i * 80}>
                <div className={cn(
                  'group flex gap-4 p-4.5 rounded-2xl',
                  'bg-white/[0.03] border border-white/[0.07]',
                  'hover:bg-white/[0.06] hover:border-white/[0.12]',
                  'transition-all duration-300 hover:-translate-x-1'
                )}>
                  <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', r.bg)}>
                    <r.icon size={20} className={r.color} aria-hidden />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white mb-1">{t(r.title)}</h3>
                    <p className="text-sm text-slate-400 leading-relaxed">{t(r.description)}</p>
                  </div>
                </div>
              </AnimatedSection>
            ))}
          </div>
        </div>

        {/* FULL WIDTH — Countries that trust us (dual counter-scrolling marquee) */}
        <AnimatedSection direction="up" delay={500}>
          <div className={cn(
            "relative mt-14 md:mt-20 pt-10 md:pt-12 border-t w-full overflow-hidden transition-colors duration-300 marquee-zone",
            isLight ? "border-slate-200" : "border-white/10"
          )}>
            {/* Ambient glow */}
            <div aria-hidden className={cn(
              "pointer-events-none absolute -top-28 -left-28 w-[26rem] h-[26rem] rounded-full blur-3xl",
              isLight ? "bg-orange-300/20" : "bg-orange-500/[0.07]"
            )} />
            <div aria-hidden className={cn(
              "pointer-events-none absolute -bottom-32 -right-24 w-[24rem] h-[24rem] rounded-full blur-3xl",
              isLight ? "bg-sky-300/20" : "bg-sky-500/[0.06]"
            )} />

            {/* Header */}
            <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-5 lg:gap-8 mb-7 md:mb-9 px-0.5">
              <div>
                <div className={cn(
                  "inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border transition-colors duration-300",
                  isLight ? "bg-white border-slate-200 shadow-sm" : "bg-white/[0.05] border-white/[0.1]"
                )}>
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                  <Globe2 size={13} className={isLight ? "text-orange-600" : "text-orange-400"} aria-hidden />
                  <span className={cn(
                    "text-[11px] font-bold uppercase tracking-[0.18em]",
                    isLight ? "text-slate-700" : "text-slate-300"
                  )}>
                    {t('Global Sourcing Network')}
                  </span>
                </div>
                <h3 className={cn(
                  "mt-4 text-xl sm:text-2xl font-extrabold tracking-tight flex items-start gap-3 transition-colors duration-300",
                  isLight ? "text-slate-950" : "text-white"
                )}>
                  <span aria-hidden className="hidden sm:block mt-1 h-7 w-1.5 rounded-full bg-gradient-to-b from-orange-500 to-amber-500 shrink-0" />
                  {t('Countries that trust us in product procurement:')}
                </h3>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {[['16', 'Countries'], ['5', 'Continents']].map(([num, label]) => (
                  <div key={label} className={cn(
                    "px-4 py-2.5 rounded-2xl border flex items-baseline gap-2 transition-colors duration-300",
                    isLight ? "bg-white border-slate-200 shadow-sm" : "bg-white/[0.05] border-white/[0.1]"
                  )}>
                    <span className="text-2xl font-extrabold bg-gradient-to-r from-orange-500 to-amber-400 bg-clip-text text-transparent leading-none">{num}</span>
                    <span className={cn("text-xs font-semibold", isLight ? "text-slate-500" : "text-slate-400")}>{t(label)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Counter-scrolling rows */}
            <div className="relative flex flex-col gap-3 sm:gap-4">
              <MarqueeRow items={TRUSTED_COUNTRIES} isLight={isLight} t={t} />
              <MarqueeRow items={TRUSTED_COUNTRIES_ROTATED} isLight={isLight} t={t} reverse />
            </div>
          </div>
        </AnimatedSection>
      </div>
    </section>
  );
}
