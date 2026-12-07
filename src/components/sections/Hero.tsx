import { databaseState } from '../../utils/databaseState';
import { HERO_LINES, HERO_HEADLINE_LINES } from '../../wxm/data/homepageContent';
import type { SectionInstance } from '../../wxm/types';
/**
 * Hero Section — Dark cinematic hero with animated nodes,
 * gradient mesh background, staggered headline, and stats bar.
 */

import { useRef, useState, useEffect } from 'react';
import { Play, TrendingUp, ShieldCheck, Globe2, Truck } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Button } from '../ui/Button';
import { Logo } from '../layout/Logo';
import { useInView } from '../../hooks/useInView';
import { useCounter } from '../../hooks/useCounter';
import { useLanguage } from '../../utils/LanguageContext';

/* ────────── Animated network node ────────── */
interface NetworkNodeProps {
  x: string;
  y: string;
  size?: number;
  delay?: number;
  pulse?: boolean;
  theme?: 'dark' | 'light';
}

function NetworkNode({
  x, y, size = 6, delay = 0, pulse = false, theme = 'dark',
}: NetworkNodeProps) {
  const glowColor = theme === 'light' ? 'rgba(37, 99, 235, 0.2)' : 'rgba(59, 130, 246, 0.4)';
  const pulseColor = theme === 'light' ? '#3B82F6' : '#60A5FA';
  const strokeColor = theme === 'light' ? '#2563EB' : '#3B82F6';
  const fillColor = theme === 'light' ? '#EFF6FF' : '#1E40AF';
  const centerColor = theme === 'light' ? '#2563EB' : '#60A5FA';

  return (
    <g transform={`translate(${x},${y})`}>
      {pulse && (
        <>
          <circle r={size * 3} fill="none" stroke={glowColor} strokeWidth="1" opacity={theme === 'light' ? '0.4' : '0.15'}>
            <animate attributeName="r" from={size} to={size * 4} dur="2.5s" repeatCount="indefinite" begin={`${delay}s`} />
            <animate attributeName="opacity" from="0.4" to="0" dur="2.5s" repeatCount="indefinite" begin={`${delay}s`} />
          </circle>
          <circle r={size * 2} fill="none" stroke={pulseColor} strokeWidth="1" opacity={theme === 'light' ? '0.3' : '0.1'}>
            <animate attributeName="r" from={size} to={size * 3} dur="2.5s" repeatCount="indefinite" begin={`${delay + 0.4}s`} />
            <animate attributeName="opacity" from="0.3" to="0" dur="2.5s" repeatCount="indefinite" begin={`${delay + 0.4}s`} />
          </circle>
        </>
      )}
      <circle r={size} fill={fillColor} stroke={strokeColor} strokeWidth="1.5" />
      <circle r={size * 0.4} fill={centerColor} />
    </g>
  );
}

/* ────────── Floating particle ────────── */
function Particle({ x, y, dur, theme = 'dark' }: { x: number; y: number; dur: number; theme?: 'dark' | 'light' }) {
  return (
    <circle cx={x} cy={y} r="1.5" fill={theme === 'light' ? '#2563EB' : '#3B82F6'} opacity={theme === 'light' ? '0.6' : '0.4'}>
      <animateTransform attributeName="transform" type="translate" values={`0,0;${Math.random() * 20 - 10},${-20 - Math.random() * 30};0,0`} dur={`${dur}s`} repeatCount="indefinite" calcMode="spline" keySplines="0.4 0 0.6 1; 0.4 0 0.6 1"/>
      <animate attributeName="opacity" values="0;0.5;0" dur={`${dur}s`} repeatCount="indefinite"/>
    </circle>
  );
}

/* ────────── Stat counter ────────── */
interface StatItemProps {
  value: number;
  suffix: string;
  label: string;
  icon: React.ElementType;
  active: boolean;
  theme?: 'dark' | 'light';
}

function StatItem({ value, suffix, label, icon: Icon, active, theme = 'dark' }: StatItemProps) {
  const count = useCounter(value, 2000, active);
  const { t } = useLanguage();
  return (
    <div className={cn(
      "flex items-center gap-3 px-6 py-4 border-b last:border-0 md:border-b-0 md:border-r md:last:border-r-0 transition-all",
      theme === 'light' ? "border-slate-200/80" : "border-white/5"
    )}>
      <div className={cn(
        "w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-all",
        theme === 'light' 
          ? "bg-blue-50 text-blue-600 border border-blue-100/50 shadow-sm shadow-blue-50/50" 
          : "bg-blue-600/20 text-blue-400"
      )}>
        <Icon size={18} aria-hidden />
      </div>
      <div>
        <div className={cn(
          "text-2xl font-bold tabular-nums leading-none transition-colors",
          theme === 'light' ? "text-slate-950" : "text-white"
        )}>
          {count}{suffix}
        </div>
        <div className={cn(
          "text-xs mt-0.5 transition-colors",
          theme === 'light' ? "text-slate-500 font-medium" : "text-slate-500"
        )}>{t(label)}</div>
      </div>
    </div>
  );
}

/* ────────── Main Hero ────────── */
const STATS = [
  { value: 500,   suffix: '+',  label: 'Verified Partner Factories',    icon: ShieldCheck },
  { value: 50,    suffix: '+',  label: 'Door-to-Door Supply Countries', icon: Globe2      },
  { value: 10000, suffix: '+',  label: 'Inspected & Delivered Batches', icon: Truck       },
  { value: 98,    suffix: '%',  label: 'On-Time Doorstep Delivery',     icon: TrendingUp  },
];

// Revised hero copy — Turkish hero headline split into separate lines.
const HERO_HEADLINE = HERO_LINES[0];
const HERO_SUBLINE = HERO_LINES[1];

function headlineLines(value: string | undefined, defaults: string[]): string[] {
  if (value === undefined || value === defaults.join(' ')) return defaults;
  return value.split('\n');
}

export function Hero({ mode = 'default', cms }: { mode?: 'default' | 'turnkey'; cms?: Partial<SectionInstance> }) {
  const [statsRef, statsInView] = useInView<HTMLDivElement>({ threshold: 0.3 });
  const [headlineRef, headlineInView] = useInView<HTMLDivElement>({ threshold: 0.1 });
  const { t } = useLanguage();

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const saved = databaseState.getItem('eximera_theme');
      return (saved === 'light' || saved === 'dark') ? saved : 'dark';
    }
    return 'dark';
  });

  useEffect(() => {
    // Check initial state
    const currentTheme = document.documentElement.getAttribute('data-theme') as 'dark' | 'light' || 'dark';
    setTheme(currentTheme);

    // Watch attribute changes
    const observer = new MutationObserver(() => {
      const val = document.documentElement.getAttribute('data-theme') as 'dark' | 'light' || 'dark';
      setTheme(val);
    });

    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  const particles = useRef(
    Array.from({ length: 20 }, (_, i) => ({
      x: Math.random() * 1400,
      y: Math.random() * 600,
      dur: 4 + Math.random() * 6,
      key: i,
    }))
  );

  return (
    <section
      className={cn(
        "relative min-h-screen flex flex-col justify-between overflow-hidden transition-all duration-300",
        theme === 'light' ? "bg-slate-50" : "bg-[#070C1A]"
      )}
      aria-label="Hero"
    >
      <style>{`
        @keyframes eximera-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          .eximera-spin-anim { animation: none !important; }
        }
      `}</style>
      {/* ── Gradient mesh background ── */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden>
        {/* Deep radial gradient */}
        <div className={cn(
          "absolute inset-0 transition-all duration-300",
          theme === 'light'
            ? "bg-gradient-to-br from-blue-50/50 via-slate-50 to-slate-50 opacity-100"
            : "bg-gradient-to-br from-blue-950/60 via-[#070C1A] to-[#070C1A] opacity-100"
        )} />
        {/* Top-left glow */}
        <div className={cn(
          "absolute -top-40 -left-40 w-[700px] h-[700px] rounded-full blur-[120px] transition-all duration-300",
          theme === 'light' ? "bg-blue-200/30" : "bg-blue-700/10"
        )} />
        {/* Bottom-right glow */}
        <div className={cn(
          "absolute -bottom-20 -right-20 w-[500px] h-[500px] rounded-full blur-[100px] transition-all duration-300",
          theme === 'light' ? "bg-slate-200/40" : "bg-blue-900/15"
        )} />
        {/* Grid overlay */}
        <div
          className={cn(
            "absolute inset-0 transition-opacity duration-300",
            theme === 'light' ? "opacity-[0.05]" : "opacity-[0.03]"
          )}
          style={{
            backgroundImage: `
              linear-gradient(rgba(148,163,184,1) 1px, transparent 1px),
              linear-gradient(90deg, rgba(148,163,184,1) 1px, transparent 1px)
            `,
            backgroundSize: '60px 60px',
          }}
        />
        {/* Vignette */}
        <div className={cn(
          "absolute inset-0 bg-gradient-to-t via-transparent to-transparent opacity-70 transition-all duration-300",
          theme === 'light' ? "from-slate-100/30" : "from-[#070C1A]"
        )} />
      </div>

      {/* ── SVG Network Animation ── */}
      <svg
        className="absolute inset-0 w-full h-full opacity-30 pointer-events-none"
        viewBox="0 0 1400 800"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden
      >
        {/* Connection lines */}
        <g stroke={theme === 'light' ? '#93C5FD' : '#1E40AF'} strokeWidth={theme === 'light' ? '1' : '0.8'} opacity={theme === 'light' ? '0.4' : '0.6'}>
          <line x1="200" y1="150" x2="400" y2="250"><animate attributeName="opacity" values="0.4;0.8;0.4" dur="4s" repeatCount="indefinite"/></line>
          <line x1="400" y1="250" x2="700" y2="200"><animate attributeName="opacity" values="0.3;0.7;0.3" dur="5s" repeatCount="indefinite" begin="1s"/></line>
          <line x1="700" y1="200" x2="900" y2="350"><animate attributeName="opacity" values="0.4;0.8;0.4" dur="3.5s" repeatCount="indefinite" begin="0.5s"/></line>
          <line x1="900" y1="350" x2="1100" y2="280"><animate attributeName="opacity" values="0.3;0.7;0.3" dur="4.5s" repeatCount="indefinite" begin="1.5s"/></line>
          <line x1="1100" y1="280" x2="1300" y2="400"><animate attributeName="opacity" values="0.4;0.8;0.4" dur="3s" repeatCount="indefinite" begin="2s"/></line>
          <line x1="400" y1="250" x2="350" y2="500"><animate attributeName="opacity" values="0.2;0.6;0.2" dur="6s" repeatCount="indefinite"/></line>
          <line x1="700" y1="200" x2="750" y2="450"><animate attributeName="opacity" values="0.3;0.7;0.3" dur="4s" repeatCount="indefinite" begin="2s"/></line>
          <line x1="900" y1="350" x2="1050" y2="580"><animate attributeName="opacity" values="0.2;0.6;0.2" dur="5s" repeatCount="indefinite" begin="1s"/></line>
        </g>
        {/* Data packets traveling along lines */}
        <circle r="3.5" fill={theme === 'light' ? '#3B82F6' : '#60A5FA'}>
          <animateMotion path="M200,150 L400,250" dur="4s" repeatCount="indefinite" begin="0.2s"/>
        </circle>
        <circle r="3" fill={theme === 'light' ? '#60A5FA' : '#93C5FD'}>
          <animateMotion path="M700,200 L900,350" dur="3.5s" repeatCount="indefinite" begin="1.2s"/>
        </circle>
        <circle r="3" fill={theme === 'light' ? '#3B82F6' : '#60A5FA'}>
          <animateMotion path="M1100,280 L1300,400" dur="3s" repeatCount="indefinite" begin="2.2s"/>
        </circle>
        {/* Network nodes */}
        {[
          { x: '200', y: '150', size: 7, pulse: true, delay: 0 },
          { x: '400', y: '250', size: 8, pulse: true, delay: 0.5 },
          { x: '700', y: '200', size: 6, pulse: true, delay: 1 },
          { x: '900', y: '350', size: 7, pulse: true, delay: 1.5 },
          { x: '1100', y: '280', size: 6, pulse: true, delay: 2 },
          { x: '1300', y: '400', size: 5, pulse: true, delay: 2.5 },
          { x: '350', y: '500', size: 5, pulse: false },
          { x: '750', y: '450', size: 5, pulse: false },
          { x: '1050', y: '580', size: 5, pulse: false },
        ].map((node, i) => (
          <NetworkNode key={i} {...node} theme={theme} />
        ))}
      </svg>

      {/* ── Floating particles ── */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 1400 800" preserveAspectRatio="xMidYMid slice" aria-hidden>
        {particles.current.map((p) => (
          <Particle key={p.key} x={p.x} y={p.y} dur={p.dur} theme={theme} />
        ))}
      </svg>

      {/* ── Main content ── */}
      <div className="relative z-10 flex-1 flex items-center">
        <div className="max-w-[1400px] w-full mx-auto px-6 md:px-10 lg:px-16 py-20 md:py-28">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between lg:gap-12" ref={headlineRef}>
            <div className="max-w-3xl lg:max-w-4xl w-full">
            {/* Eyebrow */}
            <div
              style={{
                opacity: headlineInView ? 1 : 0,
                transform: headlineInView ? 'none' : 'translateY(20px)',
                transition: 'opacity 0.6s ease-out 100ms, transform 0.6s ease-out 100ms',
              }}
            >
              <span className={cn(
                "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold uppercase tracking-[0.18em] transition-colors duration-300",
                theme === 'light' ? "bg-blue-50 text-blue-700 border border-blue-100" : "bg-blue-500/10 text-blue-300 border border-blue-500/20"
              )}>
                <span className={cn("w-1.5 h-1.5 rounded-full", theme === 'light' ? "bg-blue-600" : "bg-blue-400")} aria-hidden />
                {mode === 'turnkey' ? t(cms?.content?.tagline ?? 'Turnkey Product Sourcing') : t('Door-to-Door Turnkey Product Sourcing')}
              </span>
            </div>

            {/* Headline — main lines, large and eye-catching */}
            <h1
              className={cn(
                "font-black tracking-[-0.03em] leading-[1.04] transition-colors duration-300",
                theme === 'light' ? "text-slate-900" : "text-white"
              )}
              style={{ fontSize: 'clamp(2.25rem, 5vw, 5rem)', lineHeight: 1.04 }}
            >
              {headlineLines(cms?.title, HERO_HEADLINE_LINES).map((line, i) => (
                <span key={i} className="block overflow-hidden">
                  <span
                    className={cn(
                      'block',
                      theme === 'light'
                        ? 'text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700'
                        : 'text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-blue-300 to-blue-500'
                    )}
                    style={{
                      opacity: headlineInView ? 1 : 0,
                      transform: headlineInView ? 'none' : 'translateY(110%)',
                      transition: 'opacity 0.8s cubic-bezier(0.05, 0.7, 0.1, 1) 200ms, transform 0.8s cubic-bezier(0.05, 0.7, 0.1, 1) 200ms',
                      transitionDelay: `${i * 120}ms`,
                      textShadow: theme === 'light' ? '0 4px 30px rgba(37,99,235,0.25)' : '0 0 40px rgba(59,130,246,0.45)',
                    }}
                  >
                    {t(line)}
                  </span>
                </span>
              ))}
            </h1>

            {/* Sub-line — separate line directly below the headline */}
            <div
              className={cn(
                "mt-4 md:mt-5 max-w-4xl",
                theme === 'light' ? "text-blue-700" : "text-blue-300"
              )}
              style={{
                opacity: headlineInView ? 1 : 0,
                transform: headlineInView ? 'none' : 'translateY(20px)',
                transition: 'opacity 0.7s ease-out 350ms, transform 0.7s ease-out 350ms',
              }}
            >
              <span
                className={cn(
                  "inline-flex items-center gap-2 text-lg sm:text-xl md:text-2xl lg:text-3xl font-bold tracking-tight",
                  theme === 'light' ? "bg-blue-50 border border-blue-200/60" : "bg-blue-500/10 border border-blue-500/25"
                )}
                style={{
                  padding: '0.35rem 0.9rem',
                  borderRadius: '0.75rem',
                  textShadow: theme === 'light' ? '0 2px 16px rgba(37,99,235,0.18)' : '0 0 24px rgba(59,130,246,0.35)',
                }}
              >
                <span className={cn("w-1.5 h-1.5 rounded-full", theme === 'light' ? "bg-blue-600" : "bg-blue-400 animate-pulse")} aria-hidden />
                {t(cms?.subtitle || HERO_SUBLINE)}
              </span>
            </div>

            {/* CTAs */}
            <div
              className="mt-10 flex flex-wrap items-center gap-4"
              style={{
                opacity: headlineInView ? 1 : 0,
                transform: headlineInView ? 'none' : 'translateY(20px)',
                transition: 'opacity 0.7s ease-out 780ms, transform 0.7s ease-out 780ms',
              }}
            >
              <Button
                size="xl"
                showArrow
                href="#contact"
              >
                {mode === 'turnkey' ? t(cms?.content?.primaryBtnText ?? 'Get a Free Quote') : t('Get a Doorstep Quote')}
              </Button>
              <Button
                variant="secondary"
                size="xl"
                href={mode === 'turnkey' ? '#process' : '/urunlerimiz'}
              >
                {mode === 'turnkey' ? t(cms?.content?.secondaryBtnText ?? 'Explore Process') : t('Products We Supply')}
              </Button>
              <a
                href="#process"
                className={cn(
                  "flex items-center gap-3 transition-colors duration-300 group cursor-pointer",
                  theme === 'light' ? "text-slate-700 hover:text-blue-600" : "text-slate-300 hover:text-white"
                )}
                aria-label={t('How Doorstep Delivery Works')}
              >
                <div className={cn(
                  "w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300",
                  theme === 'light'
                    ? "bg-slate-100 border border-slate-200 group-hover:bg-blue-50 group-hover:border-blue-200"
                    : "bg-white/10 border border-white/20 group-hover:bg-white/15"
                )}>
                  <Play size={14} className={cn("ml-0.5 transition-colors", theme === 'light' ? "text-blue-600" : "text-white")} fill="currentColor" aria-hidden />
                </div>
                <span className="text-sm font-semibold">{t('How Doorstep Delivery Works')}</span>
              </a>
            </div>

            {/* Trust indicators */}
            <div
              className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-3"
              style={{
                opacity: headlineInView ? 1 : 0,
                transition: 'opacity 0.7s ease-out 950ms',
              }}
            >
              {[
                'Single Invoice & Single Contact',
                'Independent Pre-Shipment Inspection',
                'Insured & Customs-Cleared Delivery',
              ].map((trust) => (
                <div key={trust} className={cn(
                  "flex items-center gap-2 text-sm transition-colors duration-300",
                  theme === 'light' ? "text-slate-600 font-medium" : "text-slate-500"
                )}>
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
                    <circle cx="8" cy="8" r="7" stroke={theme === 'light' ? '#BFDBFE' : '#1E40AF'} strokeWidth="1.5"/>
                    <path d="M5 8l2 2 4-4" stroke={theme === 'light' ? '#2563EB' : '#60A5FA'} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  {t(trust)}
                </div>
              ))}
            </div>
            </div>
            {/* Logo — right side: static emblem symbol, prominent and larger */}
            <div
              className="hidden lg:flex lg:flex-col lg:items-end lg:justify-center lg:w-1/2"
              style={{
                opacity: headlineInView ? 1 : 0,
                transform: headlineInView ? 'none' : 'translateY(20px)',
                transition: 'opacity 0.7s ease-out 600ms, transform 0.7s ease-out 600ms',
              }}
            >
              <img
                src="/eximera-hero-emblem.png"
                alt="EXIMERA emblem"
                className="block"
                style={{
                  height: 'clamp(200px, 28vw, 380px)',
                  width: 'auto',
                  maxWidth: 'none',
                  objectFit: 'contain',
                }}
                aria-hidden="true"
                decoding="async"
              />
              <img
                src="/eximera-hero-text.png"
                alt="EXIMERA SUPPLY CHAIN, ONE PARTNER, FULL CONTROL"
                className="block mt-6 max-w-full"
                style={{
                  height: 'auto',
                  width: 'auto',
                  maxWidth: 'min(600px, 100%)',
                  objectFit: 'contain',
                }}
                decoding="async"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Stats Bar ── */}
      <div
        ref={statsRef}
        className={cn(
          "relative z-10 w-full border-t transition-all duration-300",
          theme === 'light'
            ? "border-slate-200/80 bg-white/80 shadow-lg shadow-slate-100/40 backdrop-blur-md"
            : "border-white/5 bg-white/[0.02] backdrop-blur-sm"
        )}
      >
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16">
          <div className={cn(
            "grid grid-cols-1 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x transition-colors duration-300",
            theme === 'light' ? "divide-slate-200/80" : "divide-white/5"
          )}>
            {STATS.map((stat, i) => (
              <div
                key={stat.label}
                style={{
                  opacity: statsInView ? 1 : 0,
                  transform: statsInView ? 'none' : 'translateY(16px)',
                  transition: `opacity 0.6s ease-out ${i * 100 + 200}ms, transform 0.6s ease-out ${i * 100 + 200}ms`,
                }}
              >
                <StatItem {...stat} active={statsInView} theme={theme} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Scroll indicator ── */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 opacity-50" aria-hidden>
        <span className={cn(
          "text-xs uppercase tracking-widest transition-colors duration-300",
          theme === 'light' ? "text-slate-500 font-bold" : "text-slate-500"
        )}>{t('Scroll')}</span>
        <div className={cn(
          "w-px h-12 bg-gradient-to-b transition-colors duration-300",
          theme === 'light' ? "from-slate-400 to-transparent" : "from-slate-500 to-transparent"
        )}>
          <div className={cn("w-px h-4 animate-bounce", theme === 'light' ? "bg-blue-600" : "bg-blue-400")} />
        </div>
      </div>
    </section>
  );
}
