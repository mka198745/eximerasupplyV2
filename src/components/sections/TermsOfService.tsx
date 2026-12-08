/**
 * Kullanım Koşulları — Footer "Kullanım Koşulları" bağlantısının hedef sayfası.
 * EXIMERA web sitesi + Alıcı Portalı kullanımına ilişkin çift-dilli standart metin.
 */
import { useLanguage } from '../../utils/LanguageContext';
import { cn } from '../../utils/cn';
import { useEffect, useState } from 'react';

const LAST_UPDATED = '07.12.2026';

export function TermsOfService() {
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
          {tr ? 'Kullanım Koşulları' : 'Terms of Service'}
        </h1>
        <p className={cn('text-xs mb-10', isLight ? 'text-slate-500' : 'text-slate-500')}>
          {tr ? `Son güncelleme: ${LAST_UPDATED}` : `Last updated: ${LAST_UPDATED}`}
        </p>

        <div className={cn('rounded-2xl border p-6 md:p-10', isLight ? 'bg-white border-slate-200' : 'bg-white/[0.02] border-white/[0.08]')}>
          <Section title={tr ? '1. Kapsam ve Kabul' : '1. Scope and Acceptance'}>
            <p>
              {tr
                ? 'İşbu Kullanım Koşulları, EXIMERA Supply Chain tarafından işletilen eximerasupply.com web sitesinin ve Alıcı Portalının kullanımını düzenler. Siteyi ziyaret eden her kullanıcı, portal hesabı oluşturan her alıcı/firma bu koşulları kabul etmiş sayılır. Koşulları kabul etmiyorsanız siteyi ve portalı kullanmayınız.'
                : 'These Terms of Service govern the use of the eximerasupply.com website and the Buyer Portal operated by EXIMERA Supply Chain. Every visitor of the site and every buyer/company creating a portal account is deemed to have accepted these terms. If you do not accept them, please do not use the site or the portal.'}
            </p>
          </Section>

          <Section title={tr ? '2. Hizmetlerin Tanımı' : '2. Description of Services'}>
            <p>
              {tr
                ? 'Eximera; ürün tedarik taleplerinin toplanması, tedarikçi/üretici eşleştirmesi, bağımsız kalite kontrol organizasyonu, uluslararası nakliye ve gümrük süreçlerinin koordinasyonu ve Alıcı Portalı üzerinden sipariş/belge/ödeme takibi hizmetlerini sunar. Portal içindeki teklif ve sipariş bilgileri, taraflar arasında akdedilen satış sözleşmelerinin eki niteliğindedir; münferit siparişlerin hükümleri o siparişe özel sözleşme ve teklif metinleriyle belirlenir.'
                : 'Eximera provides product sourcing request collection, supplier/manufacturer matching, independent quality-inspection organization, international freight and customs coordination, and order/document/payment tracking via the Buyer Portal. Quotation and order information within the portal forms an annex to the sales agreements executed between the parties; the terms of individual orders are set out in the order-specific contracts and quotation documents.'}
            </p>
          </Section>

          <Section title={tr ? '3. Hesap ve Güvenlik' : '3. Account and Security'}>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>{tr ? 'Portal hesap bilgilerinizi (parola ve oturum jetonu) üçüncü kişilerle paylaşmayınız; hesabınız üzerinden yapılan işlemler sizin sorumluluğunuzdadır.' : 'Do not share your portal credentials (password, session token) with third parties; actions taken through your account are your responsibility.'}</li>
              <li>{tr ? 'Hesabınızda yetkisiz kullanım tespit ederseniz derhal bizimle iletişime geçiniz. Girişte art arda hatalı denemeler hesabı geçici olarak kilitlenebilir (güvenlik önlemi).' : 'If you detect unauthorized use of your account, contact us immediately. Repeated failed login attempts may temporarily lock the account (security measure).'}</li>
              <li>{tr ? 'Firma yöneticileri, firmalarına ait alıcı kullanıcılarının hesaplarını yönetmekten sorumludur.' : 'Company administrators are responsible for managing buyer accounts belonging to their company.'}</li>
            </ul>
          </Section>

          <Section title={tr ? '4. Kullanım Kuralları' : '4. Acceptable Use'}>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>{tr ? 'Siteyi ve portalı yalnızca yasal amaçlarla ve işbu koşullara uygun şekilde kullanınız.' : 'Use the site and portal only for lawful purposes and in accordance with these terms.'}</li>
              <li>{tr ? 'Sisteme yetkisiz erişim girişimi, veri kazıma (scraping), hizmetin erişilebilirliğini bozma, yanıltıcı/ hileli talep oluşturma ve başkalarının hesaplarına müdahale yasaktır.' : 'Unauthorized access attempts, data scraping, disrupting service availability, submitting misleading or fraudulent requests, and interfering with the accounts of other users are prohibited.'}</li>
              <li>{tr ? 'Portal üzerinden yüklenen belgelerin (fatura, gümrük evrakı vb.) doğru ve genuine olduğu; telif ve marka hakları ihlal eden içerik yüklenmemesi gerekir.' : 'Documents uploaded via the portal (invoices, customs paperwork, etc.) must be accurate and genuine; content infringing copyright or trademark rights must not be uploaded.'}</li>
            </ul>
          </Section>

          <Section title={tr ? '5. Fiyatlar, Teklifler ve Ödemeler' : '5. Prices, Quotations and Payments'}>
            <p>
              {tr
                ? 'Portalda görüntülenen teklif fiyatları, ilgili teklif belgesinde belirtilen geçerlilik süresi ve Incoterms koşullarıyla sınırlıdır. Ödeme planları (avans/ara ödeme/bakiye), para birimi ve vade bilgileri sipariş bazında mutabık kalınan sözleşme hükümlerine tabidir. Vergi, gümrük ve varış ülkesine özgü harçlar, seçilen teslim şartına (Incoterms) göre alıcı veya satıcı sorumluluğundadır.'
                : 'Quotation prices displayed in the portal are limited to the validity period and Incoterms conditions stated in the relevant quotation document. Payment schedules (advance/installment/balance), currency, and maturity are subject to the mutually agreed contract terms per order. Taxes, customs duties, and destination-country charges are borne by the buyer or seller according to the chosen Incoterms delivery term.'}
            </p>
          </Section>

          <Section title={tr ? '6. Fikri Mülkiyet' : '6. Intellectual Property'}>
            <p>
              {tr
                ? 'Sitedeki tüm marka, logo, metin, görsel ve yazılım EXIMERA Supply Chain\'e aittir veya lisanslı kullanılmaktadır. Portal üzerinden yüklenen belgelerin mülkiyeti ilgili taraflarda kalır; Eximera, hizmet ifası amacı dışında bu belgeleri kullanmaz.'
                : 'All trademarks, logos, texts, images, and software on the site belong to EXIMERA Supply Chain or are used under license. Documents uploaded via the portal remain the property of the respective parties; Eximera does not use them beyond service performance.'}
            </p>
          </Section>

          <Section title={tr ? '7. Sorumluluğun Sınırlanması' : '7. Limitation of Liability'}>
            <p>
              {tr
                ? 'Site "olduğu gibi" sunulur; teknik kesintiler, üçüncü taraf taşıyıcı/gümrük gecikmeleri ve force majeure hallerinden doğan dolaylı zararlarda Eximera\'nın sorumluluğu, ilgili sipariş sözleşmesinde aksi kararlaştırılmadıkça yasal sınırlar içinde sınırlıdır. Ürün kalitesi, miktar ve teslim taahhütleri münferit satış sözleşmeleriyle düzenlenir.'
                : 'The site is provided "as is"; Eximera\'s liability for indirect damages arising from technical interruptions, third-party carrier/customs delays, and force majeure is limited within legal bounds unless otherwise agreed in the relevant order contract. Product quality, quantity, and delivery commitments are governed by individual sales contracts.'}
            </p>
          </Section>

          <Section title={tr ? '8. Uygulanacak Hukuk ve Uyuşmazlıklar' : '8. Governing Law and Disputes'}>
            <p>
              {tr
                ? 'İşbu koşullardan doğan uyuşmazlıklarda Türk hukuku uygulanır; Eximera\'nın merkezinin bulunduğu mahkemeler ve icra daireleri yetkilidir. Portal kullanıcıları arasındaki ticari uyuşmazlıklarda sipariş sözleşmesindeki yetkili mahkeme hükmü tercih edilen düzenlemedir.'
                : 'Turkish law applies to disputes arising from these terms; the courts and enforcement offices where Eximera is headquartered have jurisdiction. For commercial disputes between portal users, the competent-court clause in the order contract is the preferred provision.'}
            </p>
          </Section>

          <Section title={tr ? '9. Koşullardaki Değişiklikler' : '9. Changes to These Terms'}>
            <p>
              {tr
                ? 'Eximera, işbu koşulları güncelleme hakkını saklı tutar. Güncel sürüm her zaman bu sayfada yayınlanır; devam eden kullanım, güncellenen koşulların kabulü anlamına gelir.'
                : 'Eximera reserves the right to update these terms. The current version is always published on this page; continued use constitutes acceptance of the updated terms.'}
            </p>
          </Section>
        </div>
      </div>
    </div>
  );
}
