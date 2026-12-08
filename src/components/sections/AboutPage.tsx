/**
 * Hakkımızda sayfası — Footer "Hakkımızda" bağlantısının hedef sayfası.
 * Hero istatistikleri (500+ fabrika, 50+ ülke, 10.000+ parti, %98 zamanında teslim)
 * ve platform değerleriyle çift-dilli kurumsal tanıtım. Tema-duyarlı.
 */
import { ShieldCheck, Globe2, Truck, TrendingUp, FileText, Handshake, BadgeCheck, Anchor, ArrowRight } from 'lucide-react';
import { useLanguage } from '../../utils/LanguageContext';
import { cn } from '../../utils/cn';
import { useEffect, useState } from 'react';

const STATS = [
  { value: '500+', labelTr: 'Doğrulanmış Partner Fabrika', labelEn: 'Verified Partner Factories', icon: ShieldCheck },
  { value: '50+', labelTr: 'Kapı Teslimi Tedarik Ülkesi', labelEn: 'Door-to-Door Supply Countries', icon: Globe2 },
  { value: '10.000+', labelTr: 'Denetlenmiş ve Teslim Edilen Parti', labelEn: 'Inspected & Delivered Batches', icon: Truck },
  { value: '%98', labelEn: 'On-Time Doorstep Delivery', labelTr: 'Zamanında Kapı Teslimatı', icon: TrendingUp },
];

const VALUES = [
  { icon: FileText, titleTr: 'Tek Fatura', titleEn: 'One Invoice', textTr: 'Farklı üreticiler, nakliyeciler ve denetçilerle ayrı ayrı uğraşmazsınız; tüm süreç tek fatura altında netleşir.', textEn: 'No need to deal with separate manufacturers, carriers, and inspectors — the entire process is consolidated under a single invoice.' },
  { icon: Handshake, titleTr: 'Tek Muhatap', titleEn: 'One Point of Contact', textTr: 'Satın almadan depo teslimatına kadar tüm sorumluluk tek tedarikçide: Eximera. Sorunlar çözüm aramaz, cevap bulur.', textEn: 'From purchase to warehouse delivery, all responsibility sits with a single supplier: Eximera. Problems find answers, not dead ends.' },
  { icon: BadgeCheck, titleTr: 'Tek Sorumluluk', titleEn: 'One Responsibility', textTr: 'Bağımsız kalite kontrol, güvenli yükleme gözetimi, gümrük ve nakliye — her adım Eximera güvencesiyle yürütülür.', textEn: 'Independent quality inspection, safe loading supervision, customs, and freight — every step is executed under the Eximera guarantee.' },
  { icon: Anchor, titleTr: 'Öngörülebilirlik', titleEn: 'Predictability', textTr: 'Uluslararası tedarikin belirsizliklerini süreç tasarımıyla ortadan kaldırır; her sipariş izlenebilir, her tarih savunulabilir olur.', textEn: 'We remove the uncertainties of international sourcing through process design — every order is trackable, every date defensible.' },
];

export function AboutPage() {
  const { language } = useLanguage();
  const tr = language === 'tr';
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

  return (
    <div className={cn('min-h-screen pt-32 pb-20 transition-colors duration-300', isLight ? 'bg-slate-50' : 'bg-[#070C1A]')}>
      <div className="max-w-5xl mx-auto px-6 md:px-10">
        <p className={cn('text-xs font-bold uppercase tracking-[0.18em] mb-3', isLight ? 'text-blue-600' : 'text-blue-400')}>
          {tr ? 'Kurumsal' : 'Corporate'}
        </p>
        <h1 className={cn('text-3xl md:text-4xl font-black tracking-tight mb-3', isLight ? 'text-slate-900' : 'text-white')}>
          {tr ? 'Hakkımızda' : 'About Us'}
        </h1>
        <p className={cn('text-base leading-relaxed max-w-3xl mb-10', isLight ? 'text-slate-600' : 'text-slate-400')}>
          {tr
            ? 'EXIMERA Supply Chain; üretici firmaları, kalite kontrol, uluslararası nakliye, sigorta ve gümrükleme süreçlerini tek çatı altında birleştiren anahtar teslim tedarik ortağınızdır. Siz ürünü ve hedef ülkeyi belirlersiniz; üretimden deponuzun kapısına kadar tüm süreçleri tek muhatap olarak biz yönetiriz.'
            : 'EXIMERA Supply Chain is your turnkey sourcing partner, uniting manufacturers, quality control, international freight, insurance, and customs under a single roof. You specify the product and destination; we manage everything from production to your warehouse door as your single point of contact.'}
        </p>

        {/* ── İstatistik şeridi ── */}
        <div className={cn(
          'grid grid-cols-2 md:grid-cols-4 rounded-2xl border overflow-hidden mb-12',
          isLight ? 'bg-white border-slate-200' : 'bg-white/[0.02] border-white/[0.08]'
        )}>
          {STATS.map((s) => (
            <div key={s.labelEn} className={cn('p-5 flex flex-col items-center text-center gap-2 border-r last:border-r-0 border-b md:border-b-0', isLight ? 'border-slate-100' : 'border-white/[0.06]')}>
              <s.icon size={20} className={isLight ? 'text-blue-600' : 'text-blue-400'} aria-hidden />
              <span className={cn('text-2xl font-black', isLight ? 'text-slate-900' : 'text-white')}>{s.value}</span>
              <span className={cn('text-[11px] leading-tight', isLight ? 'text-slate-500' : 'text-slate-400')}>{tr ? s.labelTr : s.labelEn}</span>
            </div>
          ))}
        </div>

        {/* ── Misyon / Vizyon ── */}
        <div className="grid md:grid-cols-2 gap-6 mb-12">
          <div className={cn('rounded-2xl border p-6', isLight ? 'bg-white border-slate-200' : 'bg-white/[0.02] border-white/[0.08]')}>
            <h2 className={cn('text-lg font-bold mb-3', isLight ? 'text-slate-900' : 'text-white')}>{tr ? 'Misyonumuz' : 'Our Mission'}</h2>
            <p className={cn('text-sm leading-relaxed', isLight ? 'text-slate-600' : 'text-slate-400')}>
              {tr
                ? 'Uluslararası ürün tedarikinde karşılaşılan belirsizlikleri ortadan kaldırmak; satın alma süreçlerini güvenilir, öngörülebilir ve sürdürülebilir hale getirmek. Alıcılarımız yalnızca ihtiyaçlarına odaklanır; operasyon karmaşası bize aittir.'
                : 'To eliminate the uncertainties of international product sourcing and make procurement reliable, predictable, and sustainable. Our buyers focus only on their needs; operational complexity is on us.'}
            </p>
          </div>
          <div className={cn('rounded-2xl border p-6', isLight ? 'bg-white border-slate-200' : 'bg-white/[0.02] border-white/[0.08]')}>
            <h2 className={cn('text-lg font-bold mb-3', isLight ? 'text-slate-900' : 'text-white')}>{tr ? 'Vizyonumuz' : 'Our Vision'}</h2>
            <p className={cn('text-sm leading-relaxed', isLight ? 'text-slate-600' : 'text-slate-400')}>
              {tr
                ? 'Ülkemizin üretim gücünü küresel alıcıların güvenilir tedarik adresi haline getirmek; üreticiler için ihracatın risklerini azaltan, alıcılar için kapı teslimi garantili tedarikin referans platformu olmak.'
                : 'To make the manufacturing strength of Türkiye the trusted sourcing address for global buyers — reducing export risks for manufacturers and serving buyers as the reference platform for guaranteed doorstep delivery.'}
            </p>
          </div>
        </div>

        {/* ── Değerler ── */}
        <h2 className={cn('text-xl font-bold mb-5', isLight ? 'text-slate-900' : 'text-white')}>
          {tr ? 'Bizi Bizi Yapan Değerler' : 'The Values That Define Us'}
        </h2>
        <div className="grid sm:grid-cols-2 gap-5 mb-12">
          {VALUES.map((v) => (
            <div key={v.titleEn} className={cn('rounded-2xl border p-5 flex gap-4', isLight ? 'bg-white border-slate-200' : 'bg-white/[0.02] border-white/[0.08]')}>
              <span className={cn('w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0', isLight ? 'bg-blue-50 text-blue-600' : 'bg-blue-500/10 text-blue-400')}>
                <v.icon size={20} aria-hidden />
              </span>
              <div>
                <h3 className={cn('font-bold mb-1.5', isLight ? 'text-slate-900' : 'text-white')}>{tr ? v.titleTr : v.titleEn}</h3>
                <p className={cn('text-sm leading-relaxed', isLight ? 'text-slate-600' : 'text-slate-400')}>{tr ? v.textTr : v.textEn}</p>
              </div>
            </div>
          ))}
        </div>

        {/* ── CTA ── */}
        <div className={cn('rounded-2xl border p-6 md:p-8 flex flex-col sm:flex-row items-center justify-between gap-4', isLight ? 'bg-gradient-to-r from-blue-50 to-white border-blue-100' : 'bg-gradient-to-r from-blue-950/40 to-white/[0.02] border-blue-500/20')}>
          <p className={cn('text-sm font-semibold text-center sm:text-left', isLight ? 'text-slate-800' : 'text-slate-200')}>
            {tr
              ? 'Tedarik hikâyenizi birlikte yazalım — ürün talebinizi bugün iletin.'
              : 'Let\\'s write your sourcing story together — send us your product request today.'}
          </p>
          <div className="flex gap-3 flex-shrink-0">
            <a
              href="/iletisim"
              className={cn(
                'flex items-center gap-2 px-5 py-2.5 rounded-full font-bold text-sm text-white transition-all hover:scale-[1.03] hover:brightness-110',
                isLight ? 'bg-gradient-to-r from-[#0B1F3A] to-blue-800 shadow-lg shadow-[#0B1F3A]/25' : 'bg-gradient-to-r from-blue-600 to-blue-500 shadow-lg shadow-blue-600/25'
              )}
            >
              {tr ? 'İletişime Geç' : 'Contact Us'}
              <ArrowRight size={15} aria-hidden />
            </a>
            <a
              href="/urunlerimiz"
              className={cn(
                'flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm border transition-all hover:scale-[1.03]',
                isLight ? 'border-slate-300 text-slate-700 hover:border-blue-400 hover:text-blue-700' : 'border-white/20 text-slate-300 hover:border-blue-400/50 hover:text-white'
              )}
            >
              {tr ? 'Ürünlerimiz' : 'Our Products'}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
