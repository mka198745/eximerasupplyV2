/**
 * İletişim sayfası — Footer "İletişim" bağlantısının hedef sayfası.
 * LeadCTA ile aynı veri akışını kullanır: form-contact submissions
 * (WXM wxm_submissions) + ANA audit log. Çift dilli, tema-duyarlı.
 */
import { useState } from 'react';
import { Mail, Phone, MapPin, Clock, Send, CheckCircle2 } from 'lucide-react';
import { useLanguage } from '../../utils/LanguageContext';
import { submitToDatabase } from '../../utils/databaseState';
import { cn } from '../../utils/cn';
import { useEffect } from 'react';

export function ContactPage() {
  const { language, t } = useLanguage();
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const tr = language === 'tr';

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

  const [form, setForm] = useState({ name: '', email: '', company: '', subject: 'general', message: '' });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      setError(tr ? 'Lütfen zorunlu alanları doldurun (ad, e-posta, mesaj).' : 'Please fill in the required fields (name, e-mail, message).');
      return;
    }
    setLoading(true);
    try {
      await submitToDatabase({
        formId: 'form-contact',
        formName: tr ? 'İletişim formu' : 'Contact form',
        data: {
          'Ad Soyad': form.name,
          'E-posta': form.email,
          'Firma': form.company || '-',
          'Konu': form.subject,
          'Mesaj': form.message,
        },
      });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : (tr ? 'Mesaj gönderilemedi. Lütfen tekrar deneyin.' : 'The message could not be sent. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const inputCls = cn(
    'w-full px-4 py-2.5 rounded-lg border text-sm outline-none transition-colors',
    isLight
      ? 'bg-white border-slate-200 text-slate-900 focus:border-blue-500'
      : 'bg-white/[0.04] border-white/10 text-white focus:border-blue-500'
  );
  const labelCls = cn('block text-xs font-bold mb-1.5', isLight ? 'text-slate-700' : 'text-slate-300');

  const channels = [
    { icon: Mail, label: tr ? 'E-posta' : 'E-mail', value: 'info@eximeratrade.com', href: 'mailto:info@eximeratrade.com' },
    { icon: Phone, label: tr ? 'Telefon' : 'Phone', value: '+90 212 555 0000', href: 'tel:+902125550000' },
    { icon: MapPin, label: tr ? 'Adres' : 'Address', value: tr ? 'Levent, İstanbul, Türkiye' : 'Levent, Istanbul, Turkey' },
    { icon: Clock, label: tr ? 'Çalışma Saatleri' : 'Business Hours', value: tr ? 'Pzt–Cum, 09:00–18:00 (TRT)' : 'Mon–Fri, 09:00–18:00 (TRT)' },
  ];

  return (
    <div className={cn('min-h-screen pt-32 pb-20 transition-colors duration-300', isLight ? 'bg-slate-50' : 'bg-[#070C1A]')}>
      <div className="max-w-6xl mx-auto px-6 md:px-10">
        <p className={cn('text-xs font-bold uppercase tracking-[0.18em] mb-3', isLight ? 'text-blue-600' : 'text-blue-400')}>
          {tr ? 'İletişim' : 'Get in Touch'}
        </p>
        <h1 className={cn('text-3xl md:text-4xl font-black tracking-tight mb-3', isLight ? 'text-slate-900' : 'text-white')}>
          {tr ? 'Bize Ulaşın' : 'Contact Us'}
        </h1>
        <p className={cn('text-sm max-w-2xl mb-10', isLight ? 'text-slate-600' : 'text-slate-400')}>
          {tr
            ? 'Ürün tedarik talepleriniz, teklif sorularınız ve iş birliği görüşmeleri için ekibimiz hazır. Formu doldurun, en kısa sürede dönüş yapalım.'
            : 'Our team is ready for your sourcing requests, quotation questions, and partnership talks. Fill in the form and we will get back to you shortly.'}
        </p>

        <div className="grid lg:grid-cols-5 gap-8">
          {/* ── İletişim kanalları ── */}
          <div className="lg:col-span-2 space-y-4">
            {channels.map((c) => (
              <div
                key={c.label}
                className={cn('flex items-start gap-3 rounded-xl border p-4', isLight ? 'bg-white border-slate-200' : 'bg-white/[0.02] border-white/[0.08]')}
              >
                <span className={cn('w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0', isLight ? 'bg-blue-50 text-blue-600' : 'bg-blue-500/10 text-blue-400')}>
                  <c.icon size={18} aria-hidden />
                </span>
                <div>
                  <div className={cn('text-xs font-bold uppercase tracking-wide', isLight ? 'text-slate-500' : 'text-slate-500')}>{c.label}</div>
                  {c.href ? (
                    <a href={c.href} className={cn('text-sm font-semibold hover:text-blue-500 transition-colors', isLight ? 'text-slate-900' : 'text-white')}>
                      {c.value}
                    </a>
                  ) : (
                    <div className={cn('text-sm font-semibold', isLight ? 'text-slate-900' : 'text-white')}>{c.value}</div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* ── Form ── */}
          <div className="lg:col-span-3">
            <div className={cn('rounded-2xl border p-6 md:p-8', isLight ? 'bg-white border-slate-200' : 'bg-white/[0.02] border-white/[0.08]')}>
              {done ? (
                <div className="text-center py-10">
                  <CheckCircle2 size={48} className="mx-auto text-emerald-500 mb-4" aria-hidden />
                  <h2 className={cn('text-xl font-bold mb-2', isLight ? 'text-slate-900' : 'text-white')}>
                    {tr ? 'Mesajınız alındı!' : 'Your message has been received!'}
                  </h2>
                  <p className={cn('text-sm mb-6', isLight ? 'text-slate-600' : 'text-slate-400')}>
                    {tr
                      ? 'Ekibimiz en kısa sürede e-posta yoluyla size dönüş yapacak. Teşekkür ederiz.'
                      : 'Our team will get back to you via e-mail shortly. Thank you.'}
                  </p>
                  <button
                    onClick={() => { setDone(false); setForm({ name: '', email: '', company: '', subject: 'general', message: '' }); }}
                    className={cn('px-5 py-2 rounded-lg text-sm font-bold transition-colors', isLight ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-blue-500 text-white hover:bg-blue-400')}
                  >
                    {tr ? 'Yeni mesaj gönder' : 'Send another message'}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls} htmlFor="ct-name">{tr ? 'Ad Soyad *' : 'Full Name *'}</label>
                      <input id="ct-name" className={inputCls} value={form.name} onChange={set('name')} placeholder={tr ? 'Adınız ve soyadınız' : 'Your full name'} />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="ct-email">{tr ? 'E-posta *' : 'E-mail *'}</label>
                      <input id="ct-email" type="email" className={inputCls} value={form.email} onChange={set('email')} placeholder="you@company.com" />
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className={labelCls} htmlFor="ct-company">{tr ? 'Firma' : 'Company'}</label>
                      <input id="ct-company" className={inputCls} value={form.company} onChange={set('company')} placeholder={tr ? 'Firma adı (opsiyonel)' : 'Company name (optional)'} />
                    </div>
                    <div>
                      <label className={labelCls} htmlFor="ct-subject">{tr ? 'Konu' : 'Subject'}</label>
                      <select id="ct-subject" className={inputCls} value={form.subject} onChange={set('subject')}>
                        <option value="general">{tr ? 'Genel bilgi talebi' : 'General inquiry'}</option>
                        <option value="quotation">{tr ? 'Ürün tedariki / teklif' : 'Product sourcing / quotation'}</option>
                        <option value="supplier">{tr ? 'Tedarikçi olmak istiyorum' : 'Become a supplier'}</option>
                        <option value="partner">{tr ? 'Satış partnerliği' : 'Sales partnership'}</option>
                        <option value="support">{tr ? 'Portal desteği' : 'Portal support'}</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className={labelCls} htmlFor="ct-message">{tr ? 'Mesajınız *' : 'Your Message *'}</label>
                    <textarea id="ct-message" rows={6} className={inputCls} value={form.message} onChange={set('message')} placeholder={tr ? 'Talebinizi kısaca açıklayın: ürün, miktar, hedef ülke vb.' : 'Briefly describe your request: product, volume, destination country, etc.'} />
                  </div>

                  {error && (
                    <p className="text-xs font-semibold text-red-500" role="alert">{error}</p>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className={cn(
                      'w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 rounded-lg font-bold text-sm text-white transition-all disabled:opacity-60',
                      isLight ? 'bg-gradient-to-r from-[#0B1F3A] to-blue-800 shadow-lg shadow-[#0B1F3A]/25 hover:brightness-110' : 'bg-gradient-to-r from-blue-600 to-blue-500 shadow-lg shadow-blue-600/25 hover:brightness-110'
                    )}
                  >
                    <Send size={15} aria-hidden />
                    {loading ? (tr ? 'Gönderiliyor…' : 'Sending…') : (tr ? 'Mesajı Gönder' : 'Send Message')}
                  </button>
                  <p className={cn('text-[11px]', isLight ? 'text-slate-500' : 'text-slate-500')}>
                    {tr
                      ? 'Gönderdiğiniz veriler, Gizlilik Politikası çerçevesinde yalnızca talebinizin yanıtlaması için işlenir.'
                      : 'The data you submit is processed solely to respond to your request, in line with our Privacy Policy.'}
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
