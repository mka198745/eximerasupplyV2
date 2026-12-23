import { databaseState } from '../../utils/databaseState';
import type { SectionInstance } from '../../wxm/types';
/**
 * Eximera Trade Why — standalone section placed directly above
 * the "Neden EXIMERA?" (WhyEximera) section on the homepage.
 *
 * Visual redesign: instead of a flat list of paragraphs, the section now
 * renders an end-to-end supply-chain flow diagram (sourcing → quality →
 * customs → delivery), icon benefit cards, and a prominent gradient
 * "Tek Tedarikçi / Tek Fatura / Tek Muhatap / Tek Sorumluluk" tagline.
 * All original copy is preserved.
 */

import { useState, useEffect } from 'react';
import {
  Handshake,
  BadgeCheck,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { AnimatedSection } from '../ui/AnimatedSection';
import { Badge } from '../ui/Badge';
import { cn } from '../../utils/cn';
import { useLanguage } from '../../utils/LanguageContext';

const DEFAULT_HEADING = 'EXİMERA TEDARİK ZİNCİRİ NE İŞ YAPAR';
const DEFAULT_TAGLINE = 'EXIMERA TEDARİK ZİNCİRİ';
/* v61 revize: ana sayfadaki uzun açılış paragrafları kullanıcı talebiyle kaldırıldı
 * ("…tek muhatabız." ve "İhtiyacınız olan ürünleri güvenle satın alın…").
 * Kaldırılanlar eski DB/seed içeriğinden gelse bile render edilmez (aşağıdaki filtre);
 * kapanış blokları konum değil METİN çapasıyla bağlanır — paragraf eksilse kaymaz. */
const REMOVED_PARAGRAPHS = [
  'Bizden tedarik etmek istediğiniz ürünler için; Uluslararası geçerli olan bağımsız kalite kontrol raporları, güvenli yükleme gözetimi, gümrükleme, nakliye ve depo teslimatına kadar uzanan tüm süreçte tek muhatabız.',
  'İhtiyacınız olan ürünleri güvenle satın alın. Farklı üreticiler, karmaşık operasyonlar ve çok sayıda tedarikçiyle tek tek uğraşmadan, siparişlerinizin; satın alımından başlayarak tüm süreçleri tedarikçiniz Eximera Tedarik Zinciri üzerinden yönetin.',
];
const DEFAULT_PARAGRAPHS = [
  'Her siparişte kalite, rekabetçi fiyat ve zamanında teslimatı bir arada sunuyoruz. Siparişinizin hazırlanmasından depo teslimatına kadar tüm süreç, tek sorumluluk anlayışıyla Eximera Trade güvencesi altında yürütülür.',
  'Uluslararası ürün tedarikinde karşılaşabileceğiniz belirsizlikleri ortadan kaldırıyor, satın alma sürecinizi güvenilir, öngörülebilir ve sürdürülebilir hale getiriyoruz. Siz yalnızca ihtiyacınız olan ürünleri seçin; ürünleriniz, Eximera Trade kalitesi ve güvencesiyle adresinize ulaşsın.',
  'Eximera Tedarik Zinciri, yalnızca ürün satın aldığınız bir firma değil; uzun vadeli tedarik güveninizi inşa eden çözüm ortağınızdır.',
  'Tek Tedarikçi. Tek Fatura. Tek Muhatap. Tek Sorumluluk.',
  'Uluslararası arenada iş yapmak, bir fili dans ettirmek gibidir; her adımda gümrük, lojistik, mevzuat ve kültürel farklılıklar gibi devasa engeller çıkar. Biz, bu engelleri birer basamak haline getiren global tedarik zinciri mimarlarıyız. Tek yüklenici olarak, sizin adınıza tüm süreci uçtan uca yönetiyor; karmaşayı ortadan kaldırarak size TEK FATURA, TEK MUHATAP ve TEK SORUMLULUK sunuyoruz.',
];

// Benefit cards derived from the original copy.
const BENEFITS = [
  {
    icon: Handshake,
    accent: 'blue',
    title: 'Tek Muhatap',
    text: 'Farklı üreticiler, karmaşık operasyonlar ve çok sayıda tedarikçiyle tek tek uğraşmadan, siparişlerinizin; satın alımından başlayarak tüm süreçleri tedarikçiniz Eximera Tedarik Zinciri üzerinden yönetin.',
  },
  {
    icon: BadgeCheck,
    accent: 'emerald',
    title: 'Kalite · Fiyat · Teslimat',
    text: 'Her siparişte kalite, rekabetçi fiyat ve zamanında teslimatı bir arada sunuyoruz; hazırlıktan depo teslimatına tek sorumlulukla yürütüyoruz.',
  },
  {
    icon: Sparkles,
    accent: 'orange',
    title: 'Güven & Öngörü',
    text: 'Uluslararası tedarikte karşılaşabileceğiniz belirsizlikleri ortadan kaldırıp satın alma sürecinizi güvenilir, öngörülebilir ve sürdürülebilir hale getiriyoruz.',
  },
];

const accentMap: Record<string, {
  iconBg: string; iconText: string; ring: string; glow: string; bar: string;
}> = {
  blue:    { iconBg: 'bg-blue-500/10',     iconText: 'text-blue-400', ring: 'ring-blue-500/20',   glow: 'bg-blue-500/5',  bar: 'bg-blue-500' },
  emerald: { iconBg: 'bg-emerald-500/10', iconText: 'text-emerald-400', ring: 'ring-emerald-500/20', glow: 'bg-emerald-500/5', bar: 'bg-emerald-500' },
  orange:  { iconBg: 'bg-orange-500/10',  iconText: 'text-orange-400', ring: 'ring-orange-500/20',  glow: 'bg-orange-500/5', bar: 'bg-orange-500' },
};

export function EximeraTradeWhy({ mode = 'turnkey', cms }: { mode?: 'default' | 'turnkey'; cms?: Partial<SectionInstance> } = {}) {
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
  const heading = cms?.title || DEFAULT_HEADING;
  const tagline = cms?.content?.tagline || DEFAULT_TAGLINE;
  const paragraphsRaw = Array.isArray(cms?.content?.paragraphs) && cms!.content!.paragraphs!.length > 0
    ? cms!.content!.paragraphs!
    : DEFAULT_PARAGRAPHS;
  // Kaldırılan paragraflar (eski DB/seed içeriğinden gelse bile) her kaynaktan süzülür.
  const paragraphs = paragraphsRaw.filter((p: string) => !REMOVED_PARAGRAPHS.includes(p));

  // Kapanış blokları metin çapasıyla bağlanır (konum kaymasından bağımsız).
  const partner = paragraphs.find((p: string) => p.startsWith('Eximera Tedarik Zinciri, yalnızca'))
    || 'Eximera Tedarik Zinciri, yalnızca ürün satın aldığınız bir firma değil; uzun vadeli tedarik güveninizi inşa eden çözüm ortağınızdır.';
  const singleResponsibility = paragraphs.find((p: string) => p.startsWith('Tek Tedarikçi. Tek Fatura'))
    || 'Tek Tedarikçi. Tek Fatura. Tek Muhatap. Tek Sorumluluk.';
  const globalVision = paragraphs.find((p: string) => p.startsWith('Uluslararası arenada iş yapmak')) || '';

  return (
    <section className={cn('py-24 md:py-28 relative overflow-hidden', isLight ? 'bg-slate-50' : 'bg-slate-950')}>
      {/* Decorative glows */}
      <div className="absolute left-1/2 -translate-x-1/2 top-0 w-[800px] h-[400px] rounded-full blur-[120px] pointer-events-none" aria-hidden
        style={{ background: isLight ? 'rgba(37,99,235,0.06)' : 'rgba(37,99,235,0.10)' }} />
      <div className="absolute right-0 top-1/3 w-[400px] h-[400px] rounded-full blur-[120px] pointer-events-none" aria-hidden
        style={{ background: isLight ? 'rgba(16,185,129,0.05)' : 'rgba(16,185,129,0.08)' }} />

      <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16">
        {/* Header */}
        <AnimatedSection direction="up" className="max-w-4xl">
          <Badge variant="blue" className="mb-5 font-bold uppercase text-xs tracking-[0.18em]">
            {t(tagline)}
          </Badge>

          <h2 className={cn(
            'text-3xl md:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight',
            isLight ? 'text-slate-900' : 'text-white'
          )}>
            {t(heading)}
          </h2>

          {cms?.subtitle && (
            <p className={cn(
              'mt-4 text-base md:text-lg leading-relaxed max-w-3xl',
              isLight ? 'text-slate-600' : 'text-slate-400'
            )}>
              {t(cms.subtitle)}
            </p>
          )}
        </AnimatedSection>

        {/* (v61) Öne çıkan uzun açılış paragrafı kaldırıldı — bölüm başlık + kartlar + bant + kapanışla akar */}

        {/* Benefit cards */}
        <div className="mt-16 lg:mt-20 grid grid-cols-1 md:grid-cols-3 gap-6">
          {BENEFITS.map((benefit, idx) => {
            const Icon = benefit.icon;
            const accent = accentMap[benefit.accent];
            return (
              <AnimatedSection key={benefit.title} direction="up" delay={200 + idx * 100} className="h-full">
                <div className={cn(
                  'group relative rounded-2xl border p-7 h-full flex flex-col justify-between transition-all duration-300 overflow-hidden',
                  'hover:-translate-y-2 hover:shadow-2xl',
                  isLight
                    ? 'bg-white border-slate-200/80 hover:border-blue-200 hover:shadow-blue-900/5'
                    : 'bg-white/[0.03] border-white/[0.08] hover:border-white/15 hover:shadow-blue-500/5'
                )}>
                  {/* Decorative glow */}
                  <div className={cn('absolute top-0 right-0 w-32 h-32 rounded-full blur-2xl pointer-events-none transition-opacity group-hover:opacity-100', accent.glow)} />

                  <div>
                    <div className={cn(
                      'w-12 h-12 rounded-xl flex items-center justify-center ring-1',
                      accent.iconBg, accent.iconText, accent.ring
                    )}>
                      <Icon size={24} />
                    </div>
                    <h3 className={cn(
                      'mt-5 text-lg font-bold tracking-tight',
                      isLight ? 'text-slate-900' : 'text-white'
                    )}>
                      {t(benefit.title)}
                    </h3>
                  </div>

                  {/* Emphasized benefit text — larger, bolder, accent-tinted highlight box */}
                  <div className={cn(
                    'mt-5 relative rounded-xl border px-4 py-4 overflow-hidden',
                    isLight ? 'bg-slate-50/70 border-slate-200' : 'bg-white/[0.025] border-white/[0.07]'
                  )}>
                    <div className={cn('absolute left-0 top-0 bottom-0 w-1', accent.bar)} />
                    <p className={cn(
                      'relative pl-2 text-base md:text-lg font-bold leading-relaxed',
                      accent.iconText
                    )}>
                      {t(benefit.text)}
                    </p>
                  </div>
                </div>
              </AnimatedSection>
            );
          })}
        </div>

        {/* Prominent tagline band */}
        <AnimatedSection direction="up" delay={500} className="mt-16 lg:mt-20">
          <div className={cn(
            'relative rounded-3xl overflow-hidden border p-8 md:p-12 text-center',
            isLight
              ? 'bg-gradient-to-br from-blue-50 to-slate-50 border-blue-200/60'
              : 'bg-gradient-to-br from-blue-500/10 to-emerald-500/5 border-white/10'
          )}>
            {/* glow */}
            <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-[500px] h-[250px] rounded-full blur-[100px] pointer-events-none" aria-hidden
              style={{ background: isLight ? 'rgba(37,99,235,0.08)' : 'rgba(59,130,246,0.18)' }} />
            <p className="relative text-2xl md:text-3xl lg:text-4xl font-black tracking-tight leading-tight">
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-500">
                {t(singleResponsibility)}
              </span>
            </p>
          </div>
        </AnimatedSection>

        {/* Closing statement — prominent, attention-grabbing partner statement */}
        <AnimatedSection direction="up" delay={650} className="mt-14 max-w-4xl">
          <div className={cn(
            'relative rounded-3xl overflow-hidden border p-7 md:p-10 flex gap-5 md:gap-6',
            isLight
              ? 'bg-white border-blue-200/70 shadow-xl shadow-blue-900/5'
              : 'bg-gradient-to-br from-blue-500/[0.08] to-emerald-500/[0.04] border-white/10'
          )}>
            {/* Accent gradient side bar */}
            <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b from-blue-500 via-indigo-500 to-emerald-500" />
            {/* Decorative glow */}
            <div className="absolute -top-24 right-0 w-56 h-56 rounded-full blur-[100px] pointer-events-none" aria-hidden
              style={{ background: isLight ? 'rgba(37,99,235,0.08)' : 'rgba(59,130,246,0.20)' }} />

            <div className={cn(
              'flex-shrink-0 w-14 h-14 rounded-2xl flex items-center justify-center ring-1',
              isLight ? 'bg-blue-50 text-blue-600 ring-blue-200' : 'bg-blue-500/10 text-blue-400 ring-blue-500/20'
            )}>
              <Handshake size={28} />
            </div>

            <div className="flex-1 min-w-0">
              <div className={cn(
                'inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] mb-4',
                isLight ? 'text-blue-600' : 'text-blue-400'
              )}>
                <ArrowRight size={15} className="animate-pulse" />
                {t('Tek Sorumlu Tedarik Ortağınız')}
              </div>

              <p className="text-xl md:text-2xl lg:text-3xl font-black tracking-tight leading-snug">
                <span className="text-transparent bg-clip-text text-gradient-sheen"
                  style={{ backgroundImage: 'linear-gradient(110deg,#3b82f6 0%,#6366f1 30%,#10b981 55%,rgba(255,255,255,0.9) 70%,#3b82f6 85%,#6366f1 100%)' }}>
                  {t(partner)}
                </span>
              </p>

              <p className={cn(
                'mt-5 text-base leading-relaxed',
                isLight ? 'text-slate-600' : 'text-slate-400'
              )}>
                {t(globalVision)}
              </p>
            </div>
          </div>
        </AnimatedSection>
      </div>
    </section>
  );
}
