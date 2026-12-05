import {
  importTopics,
  incoterms,
  logisticsCards,
  navGroups,
  relatedCategories,
  supplySteps,
} from "../../lib/coffee-data";
import {
  Card,
  CtaLink,
  Grid,
  Icon,
  Notice,
  Section,
  SectionHeading,
  StatusBadge,
} from "../ui";

export function SupplyProcessSection() {
  return (
    <Section id="tedarik-sureci">
      <SectionHeading
        eyebrow="Süreç"
        title="Tedarik Sürecimiz"
        description="Talebinizden düzenli tedariğe kadar tüm süreç tek noktadan yürütülür. Her adımın sonucu işlem bazında değerlendirilir."
      />
      <ol className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {supplySteps.map((s) => (
          <li key={s.step}>
            <Card className="h-full">
              <span className="inline-flex h-9 items-center rounded-lg bg-[#0B1F3A] px-3 text-sm font-semibold text-white">
                {s.step}
              </span>
              <h3 className="mt-4 text-base font-semibold text-[#0B1F3A]">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#172033]/80">{s.text}</p>
            </Card>
          </li>
        ))}
      </ol>
    </Section>
  );
}

export function LogisticsSection() {
  return (
    <Section id="lojistik" tone="muted">
      <SectionHeading
        eyebrow="Lojistik"
        title="Lojistik ve Sevkiyat"
        description="Yeşil kahve, kavrulmuş kahve ve öğütülmüş kahve için ürünün fiziksel formuna, ambalajına ve taşıma koşullarına uygun lojistik planlaması yapıyoruz."
      />
      <div className="mt-8">
        <Grid cols={3}>
          {logisticsCards.map((c) => (
            <Card key={c.title} className="h-full">
              <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#1F5EFF]/8 text-[#1F5EFF] ring-1 ring-[#1F5EFF]/15">
                <Icon name={c.icon} />
              </span>
              <h3 className="text-base font-semibold text-[#0B1F3A]">{c.title}</h3>
              <ul className="mt-3 space-y-2 text-sm text-[#172033]/80">
                {c.items.map((item) => (
                  <li key={item} className="flex gap-2">
                    <Icon name="Check" className="mt-0.5 h-4 w-4 shrink-0 text-[#00A86B]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </Card>
          ))}
        </Grid>
      </div>
      <div className="mt-8">
        <Notice tone="warning">
          Konteyner kapasiteleri ve transit süreleri; gerçek ambalaj ölçüleri, ürün özellikleri ve
          lojistik teklifine göre belirlenir.
        </Notice>
      </div>
    </Section>
  );
}

export function IncotermsSection() {
  return (
    <Section id="lojistik-teslim">
      <SectionHeading
        eyebrow="Teslim şekilleri"
        title="Teslim Şekilleri ve Ticari Koşullar"
        description="Incoterms® 2020 çerçevesinde taşıma yönteminize ve işlem yapınıza uygun teslim şekliyle çalışıyoruz. Tercihinizi teklif formunda belirtmeniz yeterlidir."
      />
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
        {incoterms.map((t) => (
          <Card key={t.code} className="h-full">
            <p className="text-lg font-semibold tracking-wide text-[#0B1F3A]">{t.code}</p>
            <p className="mt-2 text-xs leading-relaxed text-[#172033]/75">{t.note}</p>
          </Card>
        ))}
      </div>
      <Card className="mt-6" hover={false}>
        <h3 className="text-sm font-semibold text-[#0B1F3A]">
          Teklif formunda iletebileceğiniz teslimat bilgileri
        </h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {[
            "Menşe ülkesi",
            "Yükleme noktası",
            "Varış ülkesi",
            "Varış şehri veya limanı",
            "Tercih edilen Incoterm",
            "İstenen teslim tarihi",
            "Taşıma tercihi",
            "Sigorta gereksinimi",
            "Ödeme tercihi",
          ].map((i) => (
            <li key={i}>
              <StatusBadge tone="neutral">{i}</StatusBadge>
            </li>
          ))}
        </ul>
      </Card>
      <div className="mt-8">
        <CtaLink href="#teklif-formu">Teslimat Gereksinimlerimi İlet</CtaLink>
      </div>
    </Section>
  );
}

export function ImportRequirementsSection() {
  return (
    <Section id="ithalat-gereklilikleri" tone="muted">
      <SectionHeading
        eyebrow="Mevzuat"
        title="İthalat Sürecinde Destek"
        description="Kahve ithalatında gümrük, gıda güvenliği ve mevzuat konularını işlem ve hedef pazar bazında birlikte değerlendiririz. Aşağıdaki başlıklar resmî kaynaklar ve gümrük müşaviri üzerinden doğrulanır."
      />
      <div className="mt-8 hidden overflow-x-auto rounded-2xl border border-slate-200 desk:block">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">İthalat gereklilikleri ve doğrulama durumu</caption>
          <thead>
            <tr className="bg-[#0B1F3A] text-white">
              <th scope="col" className="px-5 py-3.5 font-semibold">Değerlendirilecek konu</th>
              <th scope="col" className="px-5 py-3.5 font-semibold">Bilgi durumu</th>
            </tr>
          </thead>
          <tbody>
            {importTopics.map((t, i) => (
              <tr key={t.topic} className={i % 2 ? "bg-[#F5F7FA]" : "bg-white"}>
                <th scope="row" className="px-5 py-3.5 font-medium text-[#0B1F3A]">
                  {t.topic}
                </th>
                <td className="px-5 py-3.5">
                  <StatusBadge tone="warning">{t.status}</StatusBadge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-8 space-y-4 desk:hidden">
        {importTopics.map((t) => (
          <Card key={t.topic} hover={false}>
            <p className="text-sm font-semibold text-[#0B1F3A]">{t.topic}</p>
            <p className="mt-3">
              <StatusBadge tone="warning">{t.status}</StatusBadge>
            </p>
          </Card>
        ))}
      </div>
      <div className="mt-8">
        <Notice tone="warning" title="HS/GTİP kodu">
          Kahvenin gümrük tarife kodu ürün formuna (yeşil, kavrulmuş, öğütülmüş, kafeinsiz,
          işlenmiş) ve hedef ülke sınıflandırmasına göre değişir. Kod, gümrük müşaviri ve resmî
          tarife kaynakları üzerinden doğrulanmadan sabitlenmez.
        </Notice>
      </div>
      <div className="mt-8">
        <CtaLink href="#teklif-formu">İthalat Gereksinimlerimi Değerlendir</CtaLink>
      </div>
    </Section>
  );
}

export function RelatedProducts() {
  return (
    <Section id="ilgili-urunler">
      <SectionHeading
        eyebrow="İlgili ürün grupları"
        title="Diğer Ürün Gruplarımız"
        description="EXIMERA TRADE ürün mimarisinde planlanan diğer kategoriler aşağıda listelenmiştir. Bu kategoriler için ayrı ürün sayfaları henüz yayımlanmadığından kırık bağlantı oluşturulmamıştır; talepler kahve teklif formu üzerinden iletilebilir."
      />
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
        {relatedCategories.map((c) => (
          <Card key={c} className="h-full">
            <h3 className="text-sm font-semibold text-[#0B1F3A]">{c}</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#172033]/70">
              Ürün sayfası yayımlanmadı. Talepler teklif formu üzerinden değerlendirilir.
            </p>
            <p className="mt-3">
              <StatusBadge>Sayfa oluşturulacak</StatusBadge>
            </p>
          </Card>
        ))}
      </div>
    </Section>
  );
}

export function FinalCTA() {
  return (
    <section id="final-cta" className="scroll-mt-24 bg-[#0B1F3A] text-white">
      <div className="mx-auto w-full max-w-[1320px] px-5 py-16 sm:px-8 desk:py-20">
        <SectionHeading
          invert
          eyebrow="Ticari görüşme"
          title="Kahve Tedarik Gereksinimlerinizi Birlikte Değerlendirelim"
          description="İhtiyaç duyduğunuz kahve türünü, ürün formunu, menşe tercihini, teknik şartnameyi, miktarı ve teslimat hedefinizi paylaşın. Güncel fiyat teklifini ve uygun tedarik seçeneklerini birlikte planlayalım."
        />
        <div className="mt-8 flex flex-wrap gap-3">
          <CtaLink href="#teklif-formu">Kahve İçin Teklif Talep Et</CtaLink>
          <CtaLink href="#numune-talebi" variant="ghost">
            Numune Talebi Oluştur
          </CtaLink>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="bg-[#07152a] text-[#E2E8F0]">
      <div className="mx-auto w-full max-w-[1320px] px-5 py-14 sm:px-8">
        <div className="grid gap-10 desk:grid-cols-[1.1fr_2fr]">
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1F5EFF] text-[14px] font-bold text-white">
                EX
              </span>
              <span className="text-[14px] font-bold tracking-[0.16em] text-white">
                EXIMERA TRADE
              </span>
            </div>
            <p className="mt-4 max-w-sm text-[14px] leading-relaxed text-[#E2E8F0]">
              Kahve ve kahve ürünlerinde profesyonel alıcılara yönelik B2B tedarik ve uluslararası
              ticaret. Yeşil kahve çekirdeği, kavrulmuş kahve ve öğütülmüş kahve ürünlerini
              teknik şartnamenize göre tedarik ediyoruz.
            </p>
          </div>
          <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-4">
            {navGroups.map((g) => (
              <div key={g.title}>
                <h3 className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#93C5FD]">
                  {g.title}
                </h3>
                <ul className="mt-3 space-y-2 text-[14px]">
                  {g.items.slice(0, 6).map((i) => (
                    <li key={i.href}>
                      <a
                        href={i.href}
                        className="text-[#F1F5F9] transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5EFF]"
                      >
                        {i.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className="mt-10 border-t border-white/15 pt-6 text-[12.5px] leading-relaxed text-[#CBD5E1]">
          <p>
            Gizlilik politikası ve KVKK aydınlatma metni sayfaları henüz yayımlanmadığı için bağlantı
            oluşturulmamıştır; ilgili yasal sayfaların hazırlanması gerekmektedir.
          </p>
          <p className="mt-3">
            © {new Date().getFullYear()} EXIMERA TRADE. Tüm hakları saklıdır. Bu sayfadaki teknik
            içerik genel bilgilendirme amaçlıdır; ürün, kalite ve mevzuat bilgileri işlem bazında
            doğrulanmalıdır.
          </p>
        </div>
      </div>
    </footer>
  );
}
