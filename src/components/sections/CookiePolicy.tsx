/**
 * Çerez Politikası — Footer "Çerez Politikası" bağlantısının hedef sayfası.
 * Sistemin GERÇEK çerez ve yerel depolama kullanımına göre yazıldı:
 * - wxm_session çerezi (oturum jetonu; HTTPS'te CHIPS Partitioned, HTTP'de Lax)
 * - localStorage: eximera_auth_token, eximera_theme, eximera_lang, eximera_db_meta
 * - Üçüncü taraf reklam/takip çerezi KULLANILMAZ.
 */
import { useLanguage } from '../../utils/LanguageContext';
import { cn } from '../../utils/cn';
import { useEffect, useState } from 'react';

const LAST_UPDATED = '07.12.2026';

export function CookiePolicy() {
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

  const Table = ({ head, rows }: { head: string[]; rows: string[][] }) => (
    <div className="overflow-x-auto">
      <table className={cn('w-full text-xs border rounded-lg overflow-hidden', isLight ? 'border-slate-200' : 'border-white/10')}>
        <thead>
          <tr className={isLight ? 'bg-slate-50' : 'bg-white/[0.04]'}>
            {head.map((h) => (
              <th key={h} className={cn('text-left font-bold px-3 py-2', isLight ? 'text-slate-700' : 'text-slate-300')}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className={cn('border-t', isLight ? 'border-slate-100' : 'border-white/[0.06]')}>
              {r.map((c, j) => (
                <td key={j} className={cn('px-3 py-2 align-top', j === 0 ? 'font-mono font-semibold' : '', isLight ? 'text-slate-600' : 'text-slate-400')}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className={cn('min-h-screen pt-32 pb-20 transition-colors duration-300', isLight ? 'bg-slate-50' : 'bg-[#070C1A]')}>
      <div className="max-w-4xl mx-auto px-6 md:px-10">
        <p className={cn('text-xs font-bold uppercase tracking-[0.18em] mb-3', isLight ? 'text-blue-600' : 'text-blue-400')}>
          {tr ? 'Yasal' : 'Legal'}
        </p>
        <h1 className={cn('text-3xl md:text-4xl font-black tracking-tight mb-2', isLight ? 'text-slate-900' : 'text-white')}>
          {tr ? 'Çerez Politikası' : 'Cookie Policy'}
        </h1>
        <p className={cn('text-xs mb-10', isLight ? 'text-slate-500' : 'text-slate-500')}>
          {tr ? `Son güncelleme: ${LAST_UPDATED}` : `Last updated: ${LAST_UPDATED}`}
        </p>

        <div className={cn('rounded-2xl border p-6 md:p-10', isLight ? 'bg-white border-slate-200' : 'bg-white/[0.02] border-white/[0.08]')}>
          <Section title={tr ? '1. Çerez Nedir?' : '1. What Are Cookies?'}>
            <p>
              {tr
                ? 'Çerezler, web sitelerinin tarayıcınıza yerleştirdiği küçük metin dosyalarıdır; oturum yönetimi ve tercih hafızası gibi temel işlevleri sağlarlar. Yerel depolama (localStorage), çerezlere benzer şekilde yalnızca tarayıcınızda duran anahtar-değer verileridir. Bu politikada ikisini de "çerez" başlığında açıklıyoruz.'
                : 'Cookies are small text files that websites place in your browser; they enable essential functions such as session management and preference memory. Local storage (localStorage) holds key-value data similarly stored only in your browser. This policy covers both under the term "cookies".'}
            </p>
          </Section>

          <Section title={tr ? '2. Kullandığımız Çerezler ve Depolama Anahtarları' : '2. Cookies and Storage Keys We Use'}>
            <p>
              {tr
                ? 'Sitemizde YALNIZCA zorunlu (işlevsel) çerezler ve birinci taraf yerel depolama kullanılır. Reklam, profilleme veya çapraz site takibi amaçlı çerez yoktur; analitik veriler üçüncü taraflara gönderilmeden, kendi altyapımızda toplanır.'
                : 'Our site uses ONLY strictly necessary (functional) cookies and first-party local storage. There are no advertising, profiling, or cross-site tracking cookies; analytics data is collected on our own infrastructure without being sent to third parties.'}
            </p>
            <div className="my-4">
              <Table
                head={tr ? ['Anahtar', 'Tür', 'Amaç', 'Süre'] : ['Key', 'Type', 'Purpose', 'Duration']}
                rows={tr ? [
                  ['wxm_session', 'Çerez', 'Oturum jetonu — giriş yapıldıktan sonra kimlik doğrulama (HTTPOnly; HTTPS bağlantıda CHIPS Partitioned)', 'Oturum süresi (~24 saat)'],
                  ['eximera_auth_token', 'localStorage', 'Giriş jetonunun istemci kopyası — her istekte Authorization: Bearer + X-Auth-Token başlıklarıyla taşınır (iframe ortamları için yedek kanal)', 'Çıkış yapana / jeton süresi dolana kadar'],
                  ['eximera_theme', 'localStorage', 'Tema tercihinin hatırlanması (koyu/açık)', 'Kalıcı'],
                  ['eximera_lang', 'localStorage', 'Dil tercihinin hatırlanması (TR/EN)', 'Kalıcı'],
                  ['eximera_db_meta', 'localStorage', 'İstemci tarafı çevrimdışı önbellek üst verisi', 'Kalıcı'],
                ] : [
                  ['wxm_session', 'Cookie', 'Session token — authentication after login (HTTPOnly; CHIPS Partitioned on HTTPS)', 'Session lifetime (~24 h)'],
                  ['eximera_auth_token', 'localStorage', 'Client copy of the login token — sent on every request via Authorization: Bearer + X-Auth-Token headers (fallback channel for iframe environments)', 'Until logout / token expiry'],
                  ['eximera_theme', 'localStorage', 'Remembering theme preference (dark/light)', 'Persistent'],
                  ['eximera_lang', 'localStorage', 'Remembering language preference (TR/EN)', 'Persistent'],
                  ['eximera_db_meta', 'localStorage', 'Client-side offline cache metadata', 'Persistent'],
                ]}
              />
            </div>
            <p className={cn('text-xs', isLight ? 'text-slate-500' : 'text-slate-500')}>
              {tr
                ? 'Not: Oturum jetonları sunucu tarafında yalnızca kriptografik özet (sha256) olarak saklanır; çerez/localStorage içindeki ham jeton, veritabanında düz metin halinde bulunmaz.'
                : 'Note: Session tokens are stored server-side only as cryptographic hashes (sha256); the raw token in the cookie/localStorage never exists in plain text in the database.'}
            </p>
          </Section>

          <Section title={tr ? '3. Üçüncü Taraf Çerezleri' : '3. Third-Party Cookies'}>
            <p>
              {tr
                ? 'Sitemiz Google Ads, Meta Pixel veya benzeri üçüncü taraf takip çerezleri içermez. Harici görseller (ör. blog kapak görselleri) yalnızca görüntüleme amaçlı yüklenir; bu kaynakların kendi sunucuları teknik olarak IP adresinizi görebilir ancak bu, çerez yerleştirme anlamına gelmez.'
                : 'Our site contains no third-party tracking cookies such as Google Ads, Meta Pixel, or similar. External images (e.g., blog cover images) are loaded for display purposes only; their origin servers may technically see your IP address but this does not involve cookie placement.'}
            </p>
          </Section>

          <Section title={tr ? '4. Çerezleri Yönetme ve Silme' : '4. Managing and Deleting Cookies'}>
            <p>
              {tr
                ? 'Tarayıcı ayarlarınızdan çerezleri silebilir, engelleyebilir veya site bazında izin verebilirsiniz. Zorunlu çerezleri engellerseniz portal girişi ve oturum sürekliliği çalışmaz; tercih anahtarlarını silerseniz tema ve dil sıfırlanır. localStorage anahtarlarını temizlemek için tarayıcınızın "Site verilerini temizle" seçeneğini kullanabilirsiniz.'
                : 'You can delete, block, or allow cookies per site in your browser settings. If you block necessary cookies, portal login and session continuity will not work; if you delete preference keys, theme and language reset. To clear localStorage keys, use the "Clear site data" option of your browser.'}
            </p>
          </Section>

          <Section title={tr ? '5. Yasal Dayanak' : '5. Legal Basis'}>
            <p>
              {tr
                ? 'Zorunlu çerezler, hizmetin sunulması için teknik olarak elzemdir ve eTakip/GDPR çerçevesinde meşru menfaat + sözleşmenin ifası dayanağıyla, onay alınmaksızın işlenir. Tercih verileri (tema/dil), açık talebiniz üzerine (Siteyi bu tercihle kullanmanız) işlenir. Ayrıntılı bilgi için Gizlilik Politikası sayfamıza bakınız.'
                : 'Necessary cookies are technically essential for providing the service and are processed without consent under legitimate interest + contract performance within ePrivacy/GDPR. Preference data (theme/language) is processed upon your explicit request (by using the site with that preference). See our Privacy Policy page for details.'}
            </p>
          </Section>

          <Section title={tr ? '6. Politikadaki Değişiklikler' : '6. Changes to This Policy'}>
            <p>
              {tr
                ? 'İşbu politika, çerez/depolama kullanımımız değiştiğinde güncellenir; güncel sürüm her zaman bu sayfada yayınlanır.'
                : 'This policy is updated whenever our cookie/storage usage changes; the current version is always published on this page.'}
            </p>
          </Section>
        </div>
      </div>
    </div>
  );
}
