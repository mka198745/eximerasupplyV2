/**
 * GatewayCards — A gorgeous 4-card section on the homepage.
 * Card 1: Logo Illustration (2.png) resized perfectly to fit.
 * Card 2: Buyers (Alıcılar)
 * Card 3: Manufacturers (Üreticiler)
 * Card 4: Sales Partners (Satış Partnerleri)
 */

import { useState, useEffect } from 'react';
import { Users, Factory, Handshake, ArrowUpRight } from 'lucide-react';
import { useLanguage } from '../../utils/LanguageContext';
import { cn } from '../../utils/cn';
import { AnimatedSection } from '../ui/AnimatedSection';

export function GatewayCards() {
  const { language, t } = useLanguage();
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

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

  const cardData = [
    {
      id: 'buyers',
      title: 'Ürün Talep Eden Alıcılar',
      titleEn: 'Product Buyers',
      description: 'Siz yalnızca ihtiyacınız olan ürünü ve miktarı belirleyin. Doğrulanmış fabrikalardan üretim, bağımsız kalite kontrol, uluslararası nakliye ve gümrükleme dahil deponuzun kapısına kadar tek fatura ile teslim edelim.',
      descriptionEn: 'Simply specify the product and volume you need. We handle factory sourcing, independent quality inspection, international shipping, and customs clearance right to your warehouse door under a single invoice.',
      icon: Users,
      color: 'blue',
      badge: 'Kapı Teslimi Tedarik',
      badgeEn: 'Doorstep Delivery',
      cta: 'Kapı Teslim Çözümleri İncele',
      ctaEn: 'Explore Buyer Solutions',
      href: '/',
    },
    {
      id: 'manufacturers',
      title: 'Üretici Firmalar',
      titleEn: 'Manufacturers',
      description: 'İhracat prosedürleri, gümrükleme, uluslararası lojistik ve tahsilat riskleriyle uğraşmadan yalnızca üretime odaklanın; ürünlerinizi küresel alıcıların kapısına Eximera güvencesiyle biz ulaştıralım.',
      descriptionEn: 'Focus purely on manufacturing without export, freight, customs, or collection risks—we purchase your goods and deliver them to global buyers door-to-door.',
      icon: Factory,
      color: 'emerald',
      badge: 'Üretici Tedarik Ağı',
      badgeEn: 'Verified Manufacturer',
      cta: 'Tedarikçi Ağımıza Katılın',
      ctaEn: 'Join Our Supplier Network',
      href: '/tedarikci.html',
    },
    {
      id: 'partners',
      title: 'Satış Partnerleri',
      titleEn: 'Sales Partners',
      description: 'Ürün ihtiyacı olan firmaları bizimle buluşturun; fabrikadan satın alma, kalite kontrol, nakliye ve kapı teslimata kadar tüm operasyonu biz üstlenelim, tamamlanan her teslimattan kâr payı kazanın.',
      descriptionEn: 'Connect product buyers with us; we execute every step from factory procurement to doorstep delivery while you earn profit share on every completed order.',
      icon: Handshake,
      color: 'orange',
      badge: 'Sıfır Risk & Kâr Payı',
      badgeEn: 'Profit-Sharing Partner',
      cta: 'Partnerlik Modelini Keşfet',
      ctaEn: 'Explore Partnership Model',
      href: '/satis-partnerimiz-ol',
    },
  ];

  return (
    <section 
      className={cn(
        "py-16 md:py-24 relative overflow-hidden transition-colors duration-300",
        theme === 'light' ? "bg-white border-t border-slate-100" : "bg-[#070c1a] border-t border-white/5"
      )}
    >
      {/* Decorative glow background */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden>
        <div className={cn(
          "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[350px] rounded-full blur-[130px] opacity-20",
          theme === 'light' ? "bg-blue-300/30" : "bg-blue-500/10"
        )} />
      </div>

      <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16 relative z-10">
        
        {/* Section title */}
        <AnimatedSection direction="up" className="text-center max-w-3xl mx-auto mb-16">
          <span className={cn(
            "text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full border mb-4 inline-block",
            theme === 'light' 
              ? "bg-blue-50 border-blue-200 text-blue-600" 
              : "bg-blue-500/5 border-blue-500/20 text-blue-400"
          )}>
            {language === 'tr' ? 'Uçtan Uca Kapı Teslimi Tedarik Modeli' : 'End-to-End Doorstep Supply Model'}
          </span>
          <h2 className={cn(
            "text-3xl md:text-4xl font-extrabold tracking-tight mt-3",
            theme === 'light' ? "text-slate-900" : "text-white"
          )}>
            {language === 'tr'
              ? 'Üreticiden Deponuza Tek Sorumlu Tedarik Ortağınız'
              : 'Your Single-Source Partner From Factory Floor to Warehouse Door'}
          </h2>
          <p className={cn(
            "text-base mt-4 font-medium",
            theme === 'light' ? "text-slate-600" : "text-slate-400"
          )}>
            {language === 'tr' 
              ? 'Ürün araştırması, numune onayı, bağımsız üretim denetimi, uluslararası nakliye, sigorta ve gümrükleme süreçlerinin tamamını üstlenerek siparişlerinizi kapınıza teslim ediyoruz.'
              : 'We handle product sourcing, sample approval, independent factory inspection, international freight, insurance, and customs clearance—delivering ready-to-use goods straight to your door.'}
          </p>
        </AnimatedSection>

        {/* 4 Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          
          {/* Card 1: Logo Image Card (2.png) */}
          <AnimatedSection direction="up" delay={50} className="h-full">
            <div className={cn(
              "group relative rounded-2xl border overflow-hidden h-full flex flex-col justify-between transition-all duration-300",
              "hover:-translate-y-2 hover:shadow-xl",
              theme === 'light' 
                ? "bg-slate-50/50 border-slate-200/80 hover:bg-slate-50 hover:shadow-blue-900/5" 
                : "bg-white/[0.02] border-white/[0.08] hover:bg-white/[0.04] hover:shadow-blue-500/5"
            )}>
              {/* Background accent decor */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-full blur-2xl pointer-events-none" />
              
              {/* Image Container scaled and designed elegantly to fit card */}
              <div className="p-6 flex flex-col items-center justify-center flex-1 min-h-[15rem]">
                <div className="relative w-full h-full flex items-center justify-center overflow-hidden rounded-xl bg-slate-950/20 p-4 border border-white/5 bg-[radial-gradient(#ffffff0a_1px,transparent_1px)] [background-size:16px_16px]">
                  <img 
                    src="/2.png" 
                    alt="Eximera Illustration" 
                    className="max-h-[11.25rem] max-w-full object-contain transition-transform duration-500 group-hover:scale-110"
                  />
                </div>
              </div>

              {/* Text content */}
              <div className="p-6 pt-0 border-t border-transparent">
                <span className={cn(
                  "text-[10px] font-bold uppercase tracking-widest block mb-2",
                  theme === 'light' ? "text-blue-600" : "text-blue-400"
                )}>
                  EXIMERA TRADE
                </span>
                <h3 className={cn(
                  "text-lg font-bold transition-colors",
                  theme === 'light' ? "text-slate-900" : "text-white"
                )}>
                  {language === 'tr' ? 'Fabrikadan Kapınıza Teslim' : 'Factory-to-Door Delivery'}
                </h3>
                <p className={cn(
                  "text-xs mt-2 leading-relaxed",
                  theme === 'light' ? "text-slate-600" : "text-slate-400"
                )}>
                  {language === 'tr' 
                    ? 'Gümrük, nakliye, sigorta ve kalite kontrol yükünü tamamen üstleniyor; siparişlerinizi tek fatura ile deponuza teslim ediyoruz.' 
                    : 'We shoulder customs, freight, insurance, and quality inspection—delivering your orders to your warehouse under a single invoice.'}
                </p>
              </div>
            </div>
          </AnimatedSection>

          {/* Cards 2, 3, 4: Dynamic Interactive Cards */}
          {cardData.map((card, idx) => {
            const Icon = card.icon;
            const delay = (idx + 2) * 50;
            
            // Border color on hover
            const hoverBorderClass = {
              blue: 'hover:border-blue-500/30 hover:shadow-blue-500/5',
              emerald: 'hover:border-emerald-500/30 hover:shadow-emerald-500/5',
              orange: 'hover:border-orange-500/30 hover:shadow-orange-500/5',
            }[card.color];

            const iconBgClass = {
              blue: theme === 'light' ? 'bg-blue-50 text-blue-600' : 'bg-blue-500/10 text-blue-400',
              emerald: theme === 'light' ? 'bg-emerald-50 text-emerald-600' : 'bg-emerald-500/10 text-emerald-400',
              orange: theme === 'light' ? 'bg-orange-50 text-orange-600' : 'bg-orange-500/10 text-orange-400',
            }[card.color];

            const textAccentClass = {
              blue: 'text-blue-500',
              emerald: 'text-emerald-500',
              orange: 'text-orange-500',
            }[card.color];

            return (
              <AnimatedSection key={card.id} direction="up" delay={delay} className="h-full">
                <a 
                  href={card.href}
                  className={cn(
                    "group relative rounded-2xl border p-6 h-full flex flex-col justify-between transition-all duration-300",
                    "hover:-translate-y-2 hover:shadow-xl",
                    theme === 'light' 
                      ? "bg-white border-slate-200/80 hover:bg-slate-50" 
                      : "bg-white/[0.02] border-white/[0.08] hover:bg-white/[0.04]",
                    hoverBorderClass
                  )}
                >
                  <div>
                    {/* Header: Icon + Badge */}
                    <div className="flex items-center justify-between mb-6">
                      <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center transition-all", iconBgClass)}>
                        <Icon size={22} />
                      </div>
                      <span className={cn(
                        "text-[10px] font-bold px-2 py-0.5 rounded-full border",
                        theme === 'light' 
                          ? "bg-slate-50 border-slate-200 text-slate-600" 
                          : "bg-white/5 border-white/10 text-slate-400"
                      )}>
                        {language === 'tr' ? card.badge : card.badgeEn}
                      </span>
                    </div>

                    {/* Title */}
                    <h3 className={cn(
                      "text-xl font-bold transition-colors",
                      theme === 'light' ? "text-slate-900" : "text-white"
                    )}>
                      {language === 'tr' ? card.title : card.titleEn}
                    </h3>

                    {/* Description */}
                    <p className={cn(
                      "text-sm mt-3 leading-relaxed",
                      theme === 'light' ? "text-slate-600" : "text-slate-400"
                    )}>
                      {language === 'tr' ? card.description : card.descriptionEn}
                    </p>
                  </div>

                  {/* Footer/Link Action */}
                  <div className="mt-8 pt-4 border-t border-dashed border-slate-200 dark:border-white/5 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 dark:text-slate-400 group-hover:text-blue-500 dark:group-hover:text-blue-400 transition-colors">
                      {language === 'tr' ? card.cta : card.ctaEn}
                    </span>
                    <div className={cn(
                      "w-6 h-6 rounded-full flex items-center justify-center transition-transform group-hover:translate-x-1 group-hover:-translate-y-1",
                      theme === 'light' ? "bg-slate-100 text-slate-700" : "bg-white/5 text-slate-300"
                    )}>
                      <ArrowUpRight size={14} />
                    </div>
                  </div>
                </a>
              </AnimatedSection>
            );
          })}

        </div>

      </div>
    </section>
  );
}
