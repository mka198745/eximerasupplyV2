/**
 * Gizlilik Politikası — Footer "Gizlilik Politikası" bağlantısının hedef sayfası.
 * KVKK (6698 sayılı kanun) ve GDPR uyumlu standart metin; EXIMERA platform veri
 * işleme practices'ine göre uyarlandı (contact form, RFQ, portal hesapları,
 * çerezler/localStorage, log kayıtları).
 */
import { useLanguage } from '../../utils/LanguageContext';
import { cn } from '../../utils/cn';
import { useEffect, useState } from 'react';

const LAST_UPDATED = '07.12.2026';

export function PrivacyPolicy() {
  const { language } = useLanguage();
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
  const tr = language === 'tr';

  const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <section className="mb-8">
      <h2 className={cn('text-lg font-bold mb-3', isLight ? 'text-slate-900' : 'text-white')}>{title}</h2>
      <div className={cn('space-y-3 text-sm leading-relaxed', isLight ? 'text-slate-600' : 'text-slate-400')}>
        {children}
      </div>
    </section>
  );

  return (
    <div className={cn('min-h-screen pt-32 pb-20 transition-colors duration-300', isLight ? 'bg-slate-50' : 'bg-[#070C1A]')}>
      <div className="max-w-4xl mx-auto px-6 md:px-10">
        <p className={cn('text-xs font-bold uppercase tracking-[0.18em] mb-3', isLight ? 'text-blue-600' : 'text-blue-400')}>
          {tr ? 'Yasal' : 'Legal'}
        </p>
        <h1 className={cn('text-3xl md:text-4xl font-black tracking-tight mb-2', isLight ? 'text-slate-900' : 'text-white')}>
          {tr ? 'Gizlilik Politikası' : 'Privacy Policy'}
        </h1>
        <p className={cn('text-xs mb-10', isLight ? 'text-slate-500' : 'text-slate-500')}>
          {tr ? `Son güncelleme: ${LAST_UPDATED}` : `Last updated: ${LAST_UPDATED}`}
        </p>

        <div className={cn('rounded-2xl border p-6 md:p-10', isLight ? 'bg-white border-slate-200' : 'bg-white/[0.02] border-white/[0.08]')}>
          <Section title={tr ? '1. Giriş ve Veri Sorumlusu' : '1. Introduction and Data Controller'}>
            <p>
              {tr
                ? 'İşbu Gizlilik Politikası, EXIMERA Supply Chain (bundan sonra "Eximera" veya "Şirket") tarafından işletilen eximerasupply.com web sitesi ve Alıcı Portalı kullanımına ilişkin olarak, 6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) ve GDPR kapsamında işlenen kişisel verilerinizi nasıl topladığımızı, kullandığımızı, koruduğumuzı ve paylaştığımızı açıklar.'
                : 'This Privacy Policy explains how EXIMERA Supply Chain ("Eximera" or the "Company") collects, uses, protects, and shares your personal data under KVKK (Turkish Law No. 6698) and the GDPR in connection with the eximerasupply.com website and the Buyer Portal.'}
            </p>
            <p>
              {tr
                ? 'Veri sorumlusu: EXIMERA Supply Chain. Sorularınız için: iletişim sayfasındaki kanallardan bize ulaşabilirsiniz.'
                : 'Data controller: EXIMERA Supply Chain. For questions, reach us through the contact channels on our website.'}
            </p>
          </Section>

          <Section title={tr ? '2. Topladığımız Kişisel Veriler' : '2. Personal Data We Collect'}>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>{tr ? 'Kimlik ve iletişim verileri: ad-soyad, e-posta, telefon, firma adı, ülke (teklif/iletişim formları ve Alıcı Portalı kayıtları).' : 'Identity and contact data: name, e-mail, phone, company name, country (quote/contact forms and Buyer Portal accounts).'}</li>
              <li>{tr ? 'Kullanıcı hesabı verileri: kullanıcı adı, güvenli şekilde özetlenmiş (hashed) parola, rol, şirket ilişkisi, oturum kayıtları.' : 'Account data: username, securely hashed password, role, company association, session records.'}</li>
              <li>{tr ? 'İşlem verileri: tedarik talepleri, teklifler, siparişler, belgeler, fatura ve ödeme kayıtları (yalnızca portal kullanıcıları için).' : 'Transaction data: sourcing requests, quotations, orders, documents, invoice and payment records (portal users only).'}</li>
              <li>{tr ? 'Teknik veriler: IP adresi, tarayıcı türü, sayfa etkileşimleri ve güvenlik günlükleri (sistemin güvenliği ve kötüye kullanım tespiti için).' : 'Technical data: IP address, browser type, page interactions, and security logs (for system security and abuse detection).'}</li>
            </ul>
          </Section>

          <Section title={tr ? '3. Verilerin İşlenme Amacı ve Hukuki Sebepleri' : '3. Purposes and Legal Bases of Processing'}>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>{tr ? 'Talep ve teklif süreçlerinin yürütülmesi (sözleşme öncesi işlemler — KVKK m.5/2-c, GDPR Art. 6(1)(b)).' : 'Managing requests and quotations (pre-contractual measures — GDPR Art. 6(1)(b)).'}</li>
              <li>{tr ? 'Alıcı Portalı hesaplarının açılması ve yönetimi; sipariş, belge ve ödeme akışlarının sağlanması (sözleşmenin ifası).' : 'Creating and managing Buyer Portal accounts; enabling order, document, and payment workflows (contract performance).'}</li>
              <li>{tr ? 'Sistemin güvenliği, kötüye kullanım ve saldırı tespiti (meşru menfaat — GDPR Art. 6(1)(f)).' : 'System security, abuse and attack detection (legitimate interest — GDPR Art. 6(1)(f)).'}</li>
              <li>{tr ? 'Yasal yükümlülüklerin yerine getirilmesi (ticari ve vergi mevzuatı — KVKK m.5/2-ç, GDPR Art. 6(1)(c)).' : 'Compliance with legal obligations (commercial and tax law — GDPR Art. 6(1)(c)).'}</li>
            </ul>
          </Section>

          <Section title={tr ? '4. Çerezler ve Yerel Depolama' : '4. Cookies and Local Storage'}>
            <p>
              {tr
                ? 'Sitemizde oturum yönetimi için zorunlu çerezler ve tercih hafızası için tarayıcı yerel depolaması (localStorage) kullanılır: tema tercihi, dil tercihi ve oturum jetonu (token) gibi veriler yalnızca sizin cihazınızda saklanır. Pazarlama/takip amaçlı üçüncü taraf izleme çerezleri kullanılmaz. Tarayıcı ayarlarınızdan çerezleri silebilir veya engelleyebilirsiniz; ancak bu durumda portal oturumu ve bazı tercihler çalışmayabilir.'
                : 'We use strictly necessary cookies for session management and browser local storage (localStorage) for preference memory: theme, language, and session token are stored only on your device. We do not use third-party advertising or tracking cookies. You may delete or block cookies in your browser settings; however, this may break the portal session and some preferences.'}
            </p>
          </Section>

          <Section title={tr ? '5. Verilerin Aktarılması' : '5. Data Sharing'}>
            <p>
              {tr
                ? 'Kişisel verileriniz yalnızca hizmetlerin sağlanması için gerekli ölçüde, gizlilik yükümlülüğü altındaki altyapı ve e-posta hizmet sağlayıcılarıyla sınırlı olarak paylaşılır; lisanslı kargo ve gümrük danışmanları ise yalnızca sipariş teslimat süreçleri için ilgili veriye erişir. Verileriniz izininiz olmadan pazarlama amaçlı üçüncü taraflara satılmaz veya devredilmez.'
                : 'Your personal data is shared only to the extent necessary to provide our services, with infrastructure and e-mail providers bound by confidentiality obligations; licensed carriers and customs consultants access relevant data solely for order delivery processes. Your data is never sold or transferred for marketing purposes without your consent.'}
            </p>
          </Section>

          <Section title={tr ? '6. Veri Güvenliği ve Saklama Süresi' : '6. Data Security and Retention'}>
            <p>
              {tr
                ? 'Verileriniz şifreli bağlantı (HTTPS/TLS) üzerinden iletilir; parolalar düz metin olarak saklanmaz, yalnızca kriptografik özetleri tutulur; portal oturumları süreli jetonlarla (token) yönetilir. Veriler, işlem amaçları için gerekli süre ve yasal saklama yükümlülükleri boyunca korunur; süre sonunda silinir veya anonimleştirilir.'
                : 'Your data is transmitted over encrypted connections (HTTPS/TLS); passwords are never stored in plain text, only cryptographic hashes are retained; portal sessions use expiring tokens. Data is kept for as long as necessary for the processing purposes and statutory retention periods, then deleted or anonymized.'}
            </p>
          </Section>

          <Section title={tr ? '7. Haklarınız' : '7. Your Rights'}>
            <p>
              {tr
                ? 'KVKK m.11 ve GDPR kapsamında kişisel verileriniz hakkında bilgilendirme, erişim, düzeltme, silinme, işlemeye itiraz etme ve veri taşınabilirliği haklarına sahipsiniz. Taleplerinizi web sitesindeki iletişim kanallarından iletin; en geç 30 gün içinde yanıtlanır.'
                : 'Under KVKK Art. 11 and the GDPR you have rights of information, access, rectification, erasure, objection to processing, and data portability regarding your personal data. Submit requests via the contact channels on our website; we respond within 30 days at the latest.'}
            </p>
          </Section>

          <Section title={tr ? '8. Politikadaki Değişiklikler' : '8. Changes to This Policy'}>
            <p>
              {tr
                ? 'İşbu politika gerektiğinde güncellenebilir; güncel sürüm her zaman bu sayfada yayınlanır. Önemli değişikliklerde sitede duyuru yapılır.'
                : 'This policy may be updated when necessary; the current version is always published on this page. Significant changes will be announced on the site.'}
            </p>
          </Section>
        </div>
      </div>
    </div>
  );
}
