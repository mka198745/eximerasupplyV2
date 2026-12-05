import Image from "../NextImage";
import {
  documentGroups,
  foodSafetyCards,
  foodSafetyWarnings,
  packagingCards,
  qcCards,
  qualityCards,
  sensoryCards,
} from "../../lib/coffee-data";
import {
  Card,
  CtaLink,
  Grid,
  Icon,
  InfoCard,
  Notice,
  Section,
  SectionHeading,
  StatusBadge,
} from "../ui";

export function QualityClassificationSection() {
  return (
    <Section id="kalite-siniflandirmasi">
      <SectionHeading
        eyebrow="Kalite"
        title="Kalite Standartlarımız"
        description="Tedarik ettiğimiz kahveleri; ürün formu, menşe, kullanılan sınıflandırma sistemi ve sözleşmede belirlenen kabul kriterlerine göre değerlendiririz. Specialty coffee puanlama sistemi kullanılacaksa uygulanabilirliği ve güncelliği doğrulanır."
      />
      <div className="mt-8">
        <Grid cols={4}>
          {qualityCards.map((c) => (
            <Card key={c.title} className="h-full">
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
          AA, AB, Grade 1, Grade 2, Premium veya specialty gibi kalite sınıfları, ürünün gerçek
          sınıflandırma sistemiyle uyumlu olduğu doğrulanmadan kullanılmaz.
        </Notice>
      </div>
    </Section>
  );
}

export function QualityControlSection() {
  return (
    <Section id="kalite-kontrol" tone="muted">
      <SectionHeading
        eyebrow="Kalite kontrol"
        title="Kalite Kontrol Sürecimiz"
        description="Tedarik sürecimizin her aşamasında ürün formuna uygun kontrol kriterleri uygulanır. Analizler yetkin laboratuvarlar üzerinden değerlendirilir ve raporlar talebinize göre sunulur."
      />
      <div className="mt-8 grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <Image
            src="/images/coffee-quality-lab.jpg"
            alt="Kahve kalite kontrol ortamı: numune kâseleri, nem ölçer, elek setleri ve spesifikasyon formu"
            width={1000}
            height={750}
            className="h-full w-full object-cover"
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {qcCards.map((c) => (
            <InfoCard key={c.title} icon={c.icon} title={c.title}>
              {c.text}
            </InfoCard>
          ))}
        </div>
      </div>
    </Section>
  );
}

export function SensoryEvaluationSection() {
  return (
    <Section id="duyusal-degerlendirme">
      <SectionHeading
        eyebrow="Duyusal"
        title="Duyusal Profil ve Numune Değerlendirme"
        description="Hedeflediğiniz duyusal profili numune üzerinden birlikte değerlendiririz. Aroma, asidite, gövde, denge ve bitiş özellikleri; kavurma ve hazırlama koşullarıyla birlikte ele alınır."
      />
      <div className="mt-8">
        <Grid cols={4}>
          {sensoryCards.map((c) => (
            <Card key={c.title} className="h-full">
              <h3 className="text-base font-semibold text-[#0B1F3A]">{c.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#172033]/80">{c.text}</p>
            </Card>
          ))}
        </Grid>
      </div>
      <div className="mt-8">
        <CtaLink href="#numune-talebi">Duyusal Profil Talep Et</CtaLink>
      </div>
    </Section>
  );
}

export function FoodSafetySection() {
  return (
    <Section id="gida-guvenligi" tone="muted">
      <SectionHeading
        eyebrow="Gıda güvenliği"
        title="Gıda Güvenliği ve Analiz Desteği"
        description="Tedarik ettiğimiz kahveler için; ürün formu, menşe, hasat ve işleme koşulları, depolama, hedef pazar ve şartnamenize göre analiz gereksinimleri belirlenir. Analiz raporları talebinize göre sunulur."
      />
      <div className="mt-8">
        <Grid cols={2}>
          {foodSafetyCards.map((c) => (
            <Card key={c.title} className="h-full">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-[#0B1F3A]">{c.title}</h3>
                <StatusBadge tone="warning">{c.badge}</StatusBadge>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[#172033]/80">{c.text}</p>
            </Card>
          ))}
        </Grid>
      </div>
      <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-6">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-900">
          <Icon name="AlertTriangle" className="h-4 w-4" />
          Analiz sonucu olmadan kullanılmayan ifadeler
        </h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {foodSafetyWarnings.map((w) => (
            <li
              key={w}
              className="rounded-full bg-white px-3 py-1 text-xs font-medium text-amber-900 ring-1 ring-amber-200"
            >
              {w}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs leading-relaxed text-amber-900/80">
          Organik veya başka bir sertifikalı ürün iddiası ancak geçerli belge ve ilgili ürün kapsamı
          doğrulandığında kullanılabilir. Hedef pazardaki geçerli limitler resmî kaynaklardan
          doğrulanır.
        </p>
      </div>
    </Section>
  );
}

export function DocumentsSection() {
  return (
    <Section id="belgeler-sertifikalar">
      <SectionHeading
        eyebrow="Dokümantasyon"
        title="Sunduğumuz Belgeler"
        description="Teknik spesifikasyon, analiz raporları ve ticari sevkiyat belgelerini ürün formu, menşe ve hedef ülkenize göre sunarız. İhtiyacınız olan belgeleri teklif formunda belirtebilirsiniz."
      />
      <div className="mt-8">
        <Grid cols={3}>
          {documentGroups.map((g) => (
            <Card key={g.title} className="flex h-full flex-col">
              <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#1F5EFF]/8 text-[#1F5EFF] ring-1 ring-[#1F5EFF]/15">
                <Icon name={g.icon} />
              </span>
              <h3 className="text-base font-semibold text-[#0B1F3A]">{g.title}</h3>
              <ul className="mt-4 flex-1 space-y-2 text-sm text-[#172033]/80">
                {g.items.map((item) => (
                  <li key={item} className="flex gap-2">
                    <Icon name="Check" className="mt-0.5 h-4 w-4 shrink-0 text-[#00A86B]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-5">
                <StatusBadge tone="info">{g.note}</StatusBadge>
              </p>
            </Card>
          ))}
        </Grid>
      </div>
      <div className="mt-8">
        <Notice tone="warning">
          Bu sayfada gerçek olmayan sertifika logoları, kalite rozetleri veya doğrulanmamış
          laboratuvar raporları gösterilmez.
        </Notice>
      </div>
    </Section>
  );
}

export function PackagingSection() {
  return (
    <Section id="ambalaj-depolama" tone="muted">
      <SectionHeading
        eyebrow="Ambalaj"
        title="Ambalaj ve Depolama Seçeneklerimiz"
        description="Yeşil kahve, kavrulmuş kahve ve öğütülmüş kahve için ürün formuna uygun ambalaj seçenekleri sunarız. Ambalaj, depolama ve yükleme koşulları sevkiyatınıza göre planlanır."
      />
      <div className="mt-8">
        <Grid cols={3}>
          {packagingCards.map((c) => (
            <InfoCard key={c.title} icon={c.icon} title={c.title}>
              {c.text}
            </InfoCard>
          ))}
        </Grid>
      </div>
      <div className="mt-8">
        <CtaLink href="#teklif-formu">Ambalaj ve Depolama Gereksinimlerimi İlet</CtaLink>
      </div>
    </Section>
  );
}
