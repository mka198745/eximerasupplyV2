import { databaseState } from '../../utils/databaseState';
/**
 * Footer — Full enterprise footer with navigation,
 * newsletter, social links, legal, and certifications.
 */

import { useState, useEffect } from 'react';
import { Send, Mail, Phone, MapPin } from 'lucide-react';
import { AnimatedSection } from '../ui/AnimatedSection';
import { cn } from '../../utils/cn';
import { Logo } from './Logo';
import { useLanguage } from '../../utils/LanguageContext';

// Custom original social media brand icons
interface SocialIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
}

const Linkedin = ({ size = 16, ...props }: SocialIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect x="2" y="9" width="4" height="12" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

const Youtube = ({ size = 16, ...props }: SocialIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
    <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" />
  </svg>
);

const Facebook = ({ size = 16, ...props }: SocialIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
);

const Instagram = ({ size = 16, ...props }: SocialIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
);

const Twitter = ({ size = 16, ...props }: SocialIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 4l11.733 16h4.267l-11.733 -16z" />
    <path d="M20 4L4 20" />
  </svg>
);

const serviceLinks = [
  'Supplier Verification', 'Factory Audit', 'Procurement Management',
  'Quality Inspection', 'Loading Supervision', 'Cargo Insurance',
  'Logistics Management', 'Customs Clearance', 'Warehouse Management', 'Full Supply Chain',
];

const serviceLinksTr = [
  'Tedarikçi Doğrulama', 'Fabrika Denetimi', 'Satınalma Yönetimi',
  'Kalite Kontrolü', 'Yükleme Gözetimi', 'Kargo Sigortası',
  'Lojistik Yönetimi', 'Gümrük İşlemleri', 'Depo Yönetimi', 'Tüm Tedarik Zinciri',
];

const countryLinks = ['Turkey', 'Vietnam', 'Poland', 'Indonesia', 'Malaysia', 'Thailand', 'Egypt'];
const countryLinksTr = ['Türkiye', 'Vietnam', 'Polonya', 'Endonezya', 'Malezya', 'Tayland', 'Mısır'];

const industryLinks = ['Textile', 'Automotive', 'Steel', 'Machinery', 'Furniture', 'Electronics', 'Food', 'Medical'];
const industryLinksTr = ['Tekstil', 'Otomotiv', 'Çelik', 'Makine', 'Mobilya', 'Elektronik', 'Gıda', 'Medikal'];

const companyLinks = [
  { label: 'About Us',         href: '#about' },
  { label: 'Contact',          href: '#contact' },
  { label: 'Privacy Policy',   href: '#' },
  { label: 'Terms of Service', href: '#' },
  { label: 'Cookie Policy',    href: '#' },
];

const companyLinksTr = [
  { label: 'Hakkımızda',          href: '#about' },
  { label: 'İletişim',           href: '#contact' },
  { label: 'Gizlilik Politikası',  href: '#' },
  { label: 'Kullanım Koşulları', href: '#' },
  { label: 'Çerez Politikası',    href: '#' },
];

export function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const { language } = useLanguage();

  const services = language === 'tr' ? serviceLinksTr : serviceLinks;
  const countries = language === 'tr' ? countryLinksTr : countryLinks;
  const industries = language === 'tr' ? industryLinksTr : industryLinks;
  const companies = language === 'tr' ? companyLinksTr : companyLinks;

  const [footerConfig, setFooterConfig] = useState<any>(() => {
    if (typeof window === 'undefined') return null;
    const saved = databaseState.getItem('wxm_footer');
    return saved ? JSON.parse(saved) : null;
  });

  const [headerConfig, setHeaderConfig] = useState<any>(() => {
    if (typeof window === 'undefined') return null;
    const saved = databaseState.getItem('wxm_header');
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    const handleStorage = () => {
      const saved = databaseState.getItem('wxm_footer');
      if (saved) setFooterConfig(JSON.parse(saved));
      const savedHeader = databaseState.getItem('wxm_header');
      if (savedHeader) setHeaderConfig(JSON.parse(savedHeader));
    };
    window.addEventListener('storage', handleStorage);
    const interval = setInterval(handleStorage, 1000);
    return () => {
      window.removeEventListener('storage', handleStorage);
      clearInterval(interval);
    };
  }, []);

  const handleNewsletter = (e: React.FormEvent) => {
    e.preventDefault();
    if (email && email.includes('@')) {
      setSubscribed(true);
      setEmail('');
    }
  };

  return (
    <footer className="bg-[#040810] border-t border-white/[0.05]" role="contentinfo">
      {/* Main footer */}
      <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16 py-16 md:py-20">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-10">

          {/* Brand column */}
          <div className="col-span-2">
            <AnimatedSection>
              {/* Logo */}
              <div className="flex items-center mb-6">
                <Logo theme="dark" logoUrl={headerConfig?.logoUrl} />
              </div>

              <p className="text-sm text-slate-500 leading-relaxed mb-6 max-w-[260px]">
                {language === 'tr'
                  ? "Doğrulanmış küresel üreticilerden fabrika denetimi, nakliye, sigorta ve gümrükleme dahil deponuzun kapısına kadar tek fatura ile anahtar teslim ürün tedariği."
                  : "Turnkey door-to-door product sourcing from verified global manufacturers—including inspection, freight, insurance, and customs under a single invoice."}
              </p>

              {/* Contact info */}
              <div className="space-y-2.5 mb-6">
                {[
                  { icon: Mail, text: 'info@eximeratrade.com' },
                  { icon: Phone, text: '+90 212 555 0000' },
                  { icon: MapPin, text: language === 'tr' ? 'Levent, İstanbul, Türkiye' : 'Levent, Istanbul, Turkey' },
                ].map((item) => (
                  <div key={item.text} className="flex items-center gap-2 text-xs text-slate-500">
                    <item.icon size={12} className="flex-shrink-0 text-slate-600" aria-hidden />
                    {item.text}
                  </div>
                ))}
              </div>

              {/* Social */}
              {footerConfig?.showSocialIcons !== false && (
                <div className="flex gap-2">
                  {(footerConfig?.socials || [
                    { provider: 'linkedin', url: '#', active: true },
                    { provider: 'twitter', url: '#', active: true },
                    { provider: 'youtube', url: '#', active: true },
                    { provider: 'instagram', url: '#', active: true },
                  ]).filter((s: any) => s.active).map(({ provider, url }: any) => {
                    const IconComponent = (() => {
                      switch (provider) {
                        case 'linkedin': return Linkedin;
                        case 'youtube': return Youtube;
                        case 'twitter': return Twitter;
                        case 'facebook': return Facebook;
                        case 'instagram': return Instagram;
                        default: return null;
                      }
                    })();

                    return (
                      <a
                        key={provider}
                        href={url || '#'}
                        aria-label={provider}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-9 h-9 rounded-lg bg-white/[0.04] border border-white/[0.07] flex items-center justify-center text-slate-500 hover:text-white hover:bg-white/[0.08] hover:border-white/[0.12] transition-all duration-150"
                      >
                        {IconComponent ? <IconComponent size={14} /> : provider.slice(0, 2).toUpperCase()}
                      </a>
                    );
                  })}
                </div>
              )}
            </AnimatedSection>
          </div>

          {/* Services */}
          <div>
            <AnimatedSection delay={100}>
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">
                {language === 'tr' ? 'Hizmetler' : 'Services'}
              </h4>
              <ul className="space-y-2">
                {services.map((s) => (
                  <li key={s}>
                    <a href="#process" className="text-xs text-slate-600 hover:text-slate-300 transition-colors">{s}</a>
                  </li>
                ))}
              </ul>
            </AnimatedSection>
          </div>

          {/* Countries */}
          <div>
            <AnimatedSection delay={150}>
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">
                {language === 'tr' ? 'Ülkeler' : 'Countries'}
              </h4>
              <ul className="space-y-2">
                {countries.map((c) => (
                  <li key={c}>
                    <a href="#countries" className="text-xs text-slate-600 hover:text-slate-300 transition-colors">{c}</a>
                  </li>
                ))}
              </ul>
            </AnimatedSection>
          </div>

          {/* Industries */}
          <div>
            <AnimatedSection delay={200}>
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">
                {language === 'tr' ? 'Sektörler' : 'Industries'}
              </h4>
              <ul className="space-y-2">
                {industries.map((i) => (
                  <li key={i}>
                    <a href="#industries" className="text-xs text-slate-600 hover:text-slate-300 transition-colors">{i}</a>
                  </li>
                ))}
              </ul>
            </AnimatedSection>
          </div>

          {/* Company + Newsletter */}
          <div>
            <AnimatedSection delay={250}>
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">
                {language === 'tr' ? 'Kurumsal' : 'Company'}
              </h4>
              <ul className="space-y-2 mb-8">
                {companies.map((link) => (
                  <li key={link.label}>
                    <a href={link.href} className="text-xs text-slate-600 hover:text-slate-300 transition-colors">{link.label}</a>
                  </li>
                ))}
              </ul>

              {/* Newsletter */}
              {footerConfig?.showNewsletter !== false && (
                <>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">
                    {language === 'tr' ? 'E-Bülten' : 'Newsletter'}
                  </h4>
                  {subscribed ? (
                    <p className="text-xs text-emerald-400">
                      {language === 'tr' ? "✓ Abone oldunuz!" : "✓ You're subscribed!"}
                    </p>
                  ) : (
                    <form onSubmit={handleNewsletter} className="space-y-2">
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={
                          footerConfig?.newsletterPlaceholder || 
                          (language === 'tr' ? "e-posta@adresiniz.com" : "your@email.com")
                        }
                        className={cn(
                          'w-full px-3 py-2.5 rounded-lg text-xs text-white placeholder-slate-600',
                          'bg-white/[0.04] border border-white/[0.07]',
                          'focus:outline-none focus:border-blue-500/40 transition-all'
                        )}
                      />
                      <button
                        type="submit"
                        className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-500 transition-colors"
                      >
                        <Send size={12} aria-hidden />
                        {language === 'tr' ? 'Abone Ol' : 'Subscribe'}
                      </button>
                    </form>
                  )}
                </>
              )}
            </AnimatedSection>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/[0.04]">
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-700">
            {footerConfig?.copyrightText || 
              (language === 'tr' 
                ? `© ${new Date().getFullYear()} EXIMERA TRADE. Tüm hakları saklıdır.`
                : `© ${new Date().getFullYear()} EXIMERA TRADE. All rights reserved.`)}
          </p>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
            {(language === 'tr'
              ? ['ISO Sertifikalı', 'KVKK Uyumlu', 'Güvenli Platform']
              : ['ISO Certified', 'GDPR Compliant', 'Secure Platform']
            ).map((cert) => (
              <span key={cert} className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                {cert}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
