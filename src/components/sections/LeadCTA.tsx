import { databaseState, submitToDatabase } from '../../utils/databaseState';
import type { SectionInstance } from '../../wxm/types';
/**
 * Lead Generation CTA — Full-width dark section with animated gradient,
 * key conversion metrics, and lead capture form.
 */

import { useState, useEffect } from 'react';
import { Send, CheckCircle2 } from 'lucide-react';
import { AnimatedSection } from '../ui/AnimatedSection';
import { Button } from '../ui/Button';
import { cn } from '../../utils/cn';
import { useLanguage } from '../../utils/LanguageContext';
import { DEFAULT_SUBMISSIONS, DEFAULT_FORMS } from '../../wxm/data/defaultConfig';

const services = [
  'Supplier Verification', 'Factory Audit', 'Procurement Management',
  'Quality Inspection', 'Loading Supervision', 'Cargo Insurance',
  'Logistics Management', 'Customs Clearance', 'Warehouse Management',
  'Full Supply Chain',
];

export function LeadCTA({ cms }: { cms?: Partial<SectionInstance> } = {}) {
  const { t } = useLanguage();
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', company: '', service: '', quantity: '', deliveryTerm: 'CIF', message: '' });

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email) return;
    setLoading(true);
    void (async () => {
      // 1. Create new submission
      const newSub = {
        id: `sub-${Date.now()}`,
        formId: 'form-contact',
        formName: 'Corporate General Sourcing Request',
        data: {
          'Company Legal Name': form.company || 'Bireysel Başvuru / Bireysel Sourcing',
          'Corporate Email': form.email,
          'Sourcing Sector': form.service || 'General Consulting / Genel Danışmanlık',
          'Requested Quantity': form.quantity || 'Belirtilmedi',
          'Teslim Şekli': form.deliveryTerm || 'CIF',
          'Product Specifications & Quantities': `İsim: ${form.name}\nMiktar: ${form.quantity || 'Belirtilmedi'}\nTeslim Şekli: ${form.deliveryTerm || 'CIF'}\nTalepler/Mesaj: ${form.message || 'Belirtilmedi'}`
        },
        submittedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
        status: 'pending' as const
      };

      // 2. Save submission to databaseState
      try { await submitToDatabase(newSub); } catch (error) { setLoading(false); alert(error instanceof Error ? error.message : 'Başvuru veritabanına kaydedilemedi.'); return; }

      setLoading(false);
      setSent(true);
    })();
  };

  const isLight = theme === 'light';

  return (
    <section 
      id="contact" 
      className={cn(
        "py-24 md:py-32 relative overflow-hidden transition-colors duration-300",
        isLight ? "bg-[#f8fafc]" : "bg-[#030712]"
      )}
    >
      {/* Premium animated gradient background with floating spheres */}
      <style>{`
        @keyframes float-cta-1 {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(60px, -50px) scale(1.2); }
        }
        @keyframes float-cta-2 {
          0%, 100% { transform: translate(0, 0) scale(1.1); }
          50% { transform: translate(-50px, 50px) scale(0.9); }
        }
        @keyframes premium-glow {
          0%, 100% { opacity: 0.15; transform: scale(1); }
          50% { opacity: 0.35; transform: scale(1.05); }
        }
        @keyframes premium-glow-light {
          0%, 100% { opacity: 0.25; transform: scale(1); }
          50% { opacity: 0.45; transform: scale(1.04); }
        }
        @keyframes pulse-ring {
          0% { transform: scale(0.95); opacity: 0.5; }
          50% { transform: scale(1.1); opacity: 0.8; }
          100% { transform: scale(0.95); opacity: 0.5; }
        }
        .animate-float-1 {
          animation: float-cta-1 14s ease-in-out infinite;
        }
        .animate-float-2 {
          animation: float-cta-2 18s ease-in-out infinite;
        }
        .pulse-card-glow {
          animation: ${isLight ? 'premium-glow-light 7s' : 'premium-glow 6s'} ease-in-out infinite;
        }
        .hover-lift {
          transition: transform 0.4s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.4s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .hover-lift:hover {
          transform: translateY(-6px);
        }
      `}</style>
      <div className="absolute inset-0 pointer-events-none" aria-hidden>
        <div 
          className={cn(
            "absolute inset-0 transition-opacity duration-300", 
            isLight 
              ? "bg-gradient-to-br from-blue-50/50 via-slate-50 to-white" 
              : "bg-gradient-to-br from-blue-950/40 via-[#030712] to-[#030712]"
          )} 
        />
        <div 
          className={cn(
            "absolute top-0 left-1/3 w-[800px] h-[500px] rounded-full blur-[130px] animate-float-1 transition-colors duration-300",
            isLight ? "bg-blue-200/30" : "bg-blue-600/5"
          )} 
        />
        <div 
          className={cn(
            "absolute bottom-10 right-10 w-[600px] h-[600px] rounded-full blur-[130px] animate-float-2 transition-colors duration-300",
            isLight ? "bg-orange-100/35" : "bg-orange-600/5"
          )} 
        />
        <div
          className={cn(
            "absolute inset-0 transition-opacity duration-300",
            isLight ? "opacity-[0.04]" : "opacity-[0.03]"
          )}
          style={{
            backgroundImage: isLight 
              ? 'linear-gradient(rgba(37,99,235,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(37,99,235,0.1) 1px, transparent 1px)' 
              : 'linear-gradient(rgba(148,163,184,1) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,1) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      <div className="relative max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16">
        <div className="grid lg:grid-cols-2 gap-16 items-center">

          {/* LEFT — Value proposition */}
          <div>
            <AnimatedSection direction="left">
              <div className="inline-flex flex-wrap items-center gap-3 mb-8">
                <div 
                  className={cn(
                    "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border shadow-sm transition-all duration-300",
                    isLight 
                      ? "bg-orange-50 border-orange-200/80 shadow-orange-100/20 text-orange-600 font-bold" 
                      : "bg-orange-500/10 border-orange-500/20 shadow-orange-500/5 text-orange-400"
                  )}
                >
                  <span className="text-xs font-bold uppercase tracking-widest">{t(cms?.content?.tagline ?? 'Free Consultation')}</span>
                </div>
                <div 
                  className={cn(
                    "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border shadow-sm transition-all duration-300",
                    isLight 
                      ? "bg-emerald-50 border-emerald-200/80 shadow-emerald-100/20 text-emerald-600 font-bold" 
                      : "bg-emerald-500/10 border-emerald-500/20 shadow-emerald-500/5 text-emerald-400"
                  )}
                >
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <span className="text-xs font-bold uppercase tracking-widest">{t('● Experts Online')}</span>
                </div>
              </div>
            </AnimatedSection>

            <AnimatedSection direction="left" delay={100}>
              <div className="relative inline-block mb-6">
                <h2 
                  className={cn(
                    "text-3xl sm:text-4xl md:text-5xl font-black tracking-tight leading-[1.15] transition-all duration-300 animate-dark-orange-attention",
                    isLight 
                      ? "text-[#c2410c] drop-shadow-[0_4px_12px_rgba(194,65,12,0.25)]" 
                      : "text-[#f97316] drop-shadow-[0_4px_16px_rgba(249,115,22,0.4)]"
                  )}
                >
                  {t(cms?.title ?? 'Ready to Work with a Reliable Supplier?')}
                </h2>
              </div>
            </AnimatedSection>

            <AnimatedSection direction="left" delay={200}>
              <p 
                className={cn(
                  "text-base md:text-lg leading-relaxed mb-8 max-w-xl transition-colors duration-300",
                  isLight ? "text-slate-600" : "text-slate-300"
                )}
              >
                {t(cms?.subtitle ?? 'Source the products you need from a single point with quality and delivery assurance. Instead of meeting with multiple manufacturers, collecting quotes, and managing operations, we take over your entire procurement process as your single supplier.')}
              </p>
            </AnimatedSection>

            {/* What you get */}
            <AnimatedSection direction="left" delay={300}>
              <div className="mb-4">
                <h3 className={cn("text-xs font-bold uppercase tracking-widest mb-4", isLight ? "text-orange-600" : "text-orange-400")}>
                  {t('What We Offer')}
                </h3>
              </div>
              <div className="space-y-5 mb-8">
                {[
                  { 
                    title: t('Free Procurement Evaluation'), 
                    desc: t('We jointly evaluate the products you need, your technical requirements, and your supply expectations.') 
                  },
                  { 
                    title: t('Custom Product & Price Quote'), 
                    desc: t('We provide products matching your demand with competitive prices and a transparent quotation structure.') 
                  },
                  { 
                    title: t('Secure Supply & On-Time Delivery'), 
                    desc: t('We manage quality control, production tracking, logistics, customs clearance, and delivery processes under our own responsibility, delivering your products to your door.') 
                  },
                ].map((item) => (
                  <div key={item.title} className="flex items-start gap-3.5">
                    <div className={cn(
                      "flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center mt-0.5 text-xs font-bold",
                      isLight ? "bg-emerald-100 text-emerald-700" : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                    )}>
                      ✓
                    </div>
                    <div>
                      <div 
                        className={cn(
                          "text-base font-bold transition-colors duration-300 mb-0.5",
                          isLight ? "text-slate-900" : "text-white"
                        )}
                      >
                        {item.title}
                      </div>
                      <div 
                        className={cn(
                          "text-xs leading-relaxed transition-colors duration-300",
                          isLight ? "text-slate-600" : "text-slate-400"
                        )}
                      >
                        {item.desc}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </AnimatedSection>

            {/* Highlight box — Tek Muhatap */}
            <AnimatedSection direction="left" delay={400}>
              <div 
                className={cn(
                  "p-5 rounded-2xl border transition-all duration-300 relative overflow-hidden",
                  isLight 
                    ? "bg-amber-50/80 border-amber-200/90 shadow-sm text-slate-800" 
                    : "bg-amber-500/10 border-amber-500/20 text-amber-200"
                )}
              >
                <div className={cn("text-sm font-extrabold mb-1.5", isLight ? "text-amber-900" : "text-amber-300")}>
                  {t('Single Point of Contact. Single Invoice. Single Responsibility.')}
                </div>
                <div className={cn("text-xs leading-relaxed", isLight ? "text-amber-800" : "text-slate-300")}>
                  {t('Purchase the products you need with confidence. Let us take full responsibility for the supply process so you can focus on growing your business.')}
                </div>
              </div>
            </AnimatedSection>
          </div>

          {/* RIGHT — Lead form */}
          <AnimatedSection direction="right" delay={200}>
            <div className="relative group hover-lift">
              {/* Card glow with breathing pulsation */}
              <div 
                className={cn(
                  "absolute -inset-1.5 rounded-3xl blur-2xl pulse-card-glow transition-all duration-500",
                  isLight 
                    ? "bg-gradient-to-br from-blue-500/20 via-orange-400/20 to-blue-600/10 opacity-70 group-hover:opacity-90" 
                    : "bg-gradient-to-br from-blue-600/30 via-orange-500/10 to-orange-600/30 opacity-80 group-hover:opacity-100"
                )}
                aria-hidden 
              />

              <div 
                className={cn(
                  "relative border rounded-3xl p-8 shadow-2xl transition-all duration-300",
                  isLight 
                    ? "bg-white border-slate-200/90 shadow-slate-200/50" 
                    : "bg-slate-950/80 backdrop-blur-2xl border-white/10"
                )}
              >
                {sent ? (
                  <div className="text-center py-12">
                    <div 
                      className={cn(
                        "w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5 border",
                        isLight 
                          ? "bg-emerald-50 border-emerald-200" 
                          : "bg-emerald-500/15 border-emerald-500/30"
                      )}
                    >
                      <CheckCircle2 size={30} className={isLight ? "text-emerald-500" : "text-emerald-400"} />
                    </div>
                    <h3 
                      className={cn(
                        "text-2xl font-bold mb-3 transition-colors duration-300",
                        isLight ? "text-slate-900" : "text-white"
                      )}
                    >
                      {t('Message Received!')}
                    </h3>
                    <p className={isLight ? "text-slate-600" : "text-slate-400"}>
                      {t('Our team will contact you within 24 business hours to schedule your free consultation.')}
                    </p>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate>
                    <div className="mb-6">
                      <h3 
                        className={cn(
                          "text-2xl font-bold mb-1 transition-colors duration-300",
                          isLight ? "text-slate-900" : "text-white"
                        )}
                      >
                        {t('Get Your Free Quote')}
                      </h3>
                      <p 
                        className={cn(
                          "text-sm transition-colors duration-300",
                          isLight ? "text-slate-500" : "text-slate-400"
                        )}
                      >
                        {t('Response within 24 hours. No spam, ever.')}
                      </p>
                    </div>

                    <div className="space-y-4">
                      {/* Name + Email row */}
                      <div className="grid grid-cols-2 gap-4">
                        {[
                          { id: 'name', label: t('Full Name *'), placeholder: t('Your full name'), type: 'text', key: 'name' as const },
                          { id: 'email', label: t('Email *'), placeholder: t('your@email.com'), type: 'email', key: 'email' as const },
                        ].map((field) => (
                          <div key={field.id}>
                            <label 
                              htmlFor={field.id} 
                              className={cn(
                                "block text-xs font-semibold mb-1.5 transition-colors duration-300",
                                isLight ? "text-slate-600" : "text-slate-400"
                              )}
                            >
                              {field.label}
                            </label>
                            <input
                              id={field.id}
                              type={field.type}
                              required
                              placeholder={field.placeholder}
                              value={form[field.key]}
                              onChange={(e) => setForm((p) => ({ ...p, [field.key]: e.target.value }))}
                              className={cn(
                                'w-full px-4 py-3 rounded-xl text-sm transition-all duration-150',
                                isLight 
                                  ? 'text-slate-900 placeholder-slate-400 bg-slate-50 border border-slate-200/90 focus:outline-none focus:border-blue-500 focus:bg-white'
                                  : 'text-white placeholder-slate-600 bg-white/[0.05] border border-white/[0.09] focus:outline-none focus:border-blue-500/50 focus:bg-white/[0.08]'
                              )}
                            />
                          </div>
                        ))}
                      </div>

                      {/* Company */}
                      <div>
                        <label 
                          htmlFor="company" 
                          className={cn(
                            "block text-xs font-semibold mb-1.5 transition-colors duration-300",
                            isLight ? "text-slate-600" : "text-slate-400"
                          )}
                        >
                          {t('Company')}
                        </label>
                        <input
                          id="company"
                          type="text"
                          placeholder={t('Your company name')}
                          value={form.company}
                          onChange={(e) => setForm((p) => ({ ...p, company: e.target.value }))}
                          className={cn(
                            'w-full px-4 py-3 rounded-xl text-sm transition-all duration-150',
                            isLight 
                              ? 'text-slate-900 placeholder-slate-400 bg-slate-50 border border-slate-200/90 focus:outline-none focus:border-blue-500 focus:bg-white'
                              : 'text-white placeholder-slate-600 bg-white/[0.05] border border-white/[0.09] focus:outline-none focus:border-blue-500/50 focus:bg-white/[0.08]'
                          )}
                        />
                      </div>

                      {/* Requested Product (text input instead of select) */}
                      <div>
                        <label 
                          htmlFor="service" 
                          className={cn(
                            "block text-xs font-semibold mb-1.5 transition-colors duration-300",
                            isLight ? "text-slate-600" : "text-slate-400"
                          )}
                        >
                          {t('Requested Product')}
                        </label>
                        <input
                          id="service"
                          type="text"
                          placeholder={t('E.g., Textile, Machinery, Electronics...')}
                          value={form.service}
                          onChange={(e) => setForm((p) => ({ ...p, service: e.target.value }))}
                          className={cn(
                            'w-full px-4 py-3 rounded-xl text-sm transition-all duration-150',
                            isLight 
                              ? 'text-slate-900 placeholder-slate-400 bg-slate-50 border border-slate-200/90 focus:outline-none focus:border-blue-500 focus:bg-white'
                              : 'text-white placeholder-slate-600 bg-white/[0.05] border border-white/[0.09] focus:outline-none focus:border-blue-500/50 focus:bg-white/[0.08]'
                          )}
                        />
                      </div>

                      {/* Requested Quantity */}
                      <div>
                        <label 
                          htmlFor="quantity" 
                          className={cn(
                            "block text-xs font-semibold mb-1.5 transition-colors duration-300",
                            isLight ? "text-slate-600" : "text-slate-400"
                          )}
                        >
                          {t('Requested Quantity')}
                        </label>
                        <input
                          id="quantity"
                          type="text"
                          placeholder={t('E.g., 5000 units, 10 tons...')}
                          value={form.quantity}
                          onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))}
                          className={cn(
                            'w-full px-4 py-3 rounded-xl text-sm transition-all duration-150',
                            isLight 
                              ? 'text-slate-900 placeholder-slate-400 bg-slate-50 border border-slate-200/90 focus:outline-none focus:border-blue-500 focus:bg-white'
                              : 'text-white placeholder-slate-600 bg-white/[0.05] border border-white/[0.09] focus:outline-none focus:border-blue-500/50 focus:bg-white/[0.08]'
                          )}
                        />
                      </div>

                      {/* Teslim Şekli */}
                      <div>
                        <label 
                          htmlFor="deliveryTerm" 
                          className={cn(
                            "block text-xs font-semibold mb-1.5 transition-colors duration-300",
                            isLight ? "text-slate-600" : "text-slate-400"
                          )}
                        >
                          {t('Delivery Terms')}
                        </label>
                        <select
                          id="deliveryTerm"
                          value={form.deliveryTerm}
                          onChange={(e) => setForm((p) => ({ ...p, deliveryTerm: e.target.value }))}
                          className={cn(
                            'w-full px-4 py-3 rounded-xl text-sm transition-all duration-150 cursor-pointer font-medium',
                            isLight 
                              ? 'text-slate-900 bg-slate-50 border border-slate-200/90 focus:outline-none focus:border-blue-500 focus:bg-white'
                              : 'text-white bg-[#0B132B] border border-white/[0.09] focus:outline-none focus:border-blue-500/50 focus:bg-[#0B132B]'
                          )}
                        >
                          <option value="CIF">CIF</option>
                          <option value="DAP">DAP</option>
                          <option value="FOB">FOB</option>
                        </select>
                      </div>

                      {/* Message */}
                      <div>
                        <label 
                          htmlFor="message" 
                          className={cn(
                            "block text-xs font-semibold mb-1.5 transition-colors duration-300",
                            isLight ? "text-slate-600" : "text-slate-400"
                          )}
                        >
                          {t('Tell us about your needs')}
                        </label>
                        <textarea
                          id="message"
                          rows={3}
                          placeholder={t('Briefly describe your products, sourcing countries, volumes, and challenges...')}
                          value={form.message}
                          onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                          className={cn(
                            'w-full px-4 py-3 rounded-xl text-sm transition-all duration-150 resize-none',
                            isLight 
                              ? 'text-slate-900 placeholder-slate-400 bg-slate-50 border border-slate-200/90 focus:outline-none focus:border-blue-500 focus:bg-white'
                              : 'text-white placeholder-slate-600 bg-white/[0.05] border border-white/[0.09] focus:outline-none focus:border-blue-500/50 focus:bg-white/[0.08]'
                          )}
                        />
                      </div>

                      <Button
                        type="submit"
                        size="lg"
                        showArrow
                        className="w-full"
                        disabled={loading}
                      >
                        {loading ? (
                          <span className="flex items-center gap-2">
                            <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none" aria-hidden><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                            {t('Sending...')}
                          </span>
                        ) : (
                          <span className="flex items-center gap-2"><Send size={16} aria-hidden />{t(cms?.content?.buttonLabel ?? 'Get Free Consultation')}</span>
                        )}
                      </Button>

                      <p className="text-[11px] text-slate-600 text-center">
                        {t('By submitting, you agree to our Privacy Policy. We never share your data.')}
                      </p>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </AnimatedSection>
        </div>
      </div>
    </section>
  );
}

