import Image from "../NextImage";
import {
  applications,
  coffeeTypes,
  comparisonRows,
  heroCards,
  heroTrustPoints,
  originCards,
  originCountries,
  processingMethods,
  productForms,
  technicalCards,
  technicalTable,
  whatIsCoffeeCards,
  type CoffeeProduct,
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

function ProductCard({ product }: { product: CoffeeProduct }) {
  return (
    <Card className="flex h-full flex-col overflow-hidden p-0">
      {product.image ? (
        <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
          <Image
            src={product.image}
            alt={product.imageAlt ?? product.name}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover transition duration-500 hover:scale-[1.04] motion-reduce:transform-none motion-reduce:transition-none"
          />
        </div>
      ) : null}
      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge tone="info">{product.group}</StatusBadge>
          <span className="text-xs font-medium text-slate-500">{product.englishName}</span>
        </div>
        <h3 className="mt-3 text-lg font-semibold text-[#0B1F3A]">{product.name}</h3>
        <p className="mt-2 text-sm leading-relaxed text-[#172033]/80">{product.description}</p>

        <dl className="mt-5 divide-y divide-slate-100 border-y border-slate-100">
          {product.fields.map((f) => (
            <div key={f.label} className="grid gap-1 py-2.5 sm:grid-cols-[42%_58%]">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {f.label}
              </dt>
              <dd className="text-sm text-[#172033]">
                {f.value}
                {f.status ? (
                  <span className="mt-1 block">
                    <StatusBadge>{f.status}</StatusBadge>
                  </span>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>

        <div className="mt-auto pt-5">
          <CtaLink href="#teklif-formu" variant="secondary" className="w-full">
            {product.cta}
          </CtaLink>
        </div>
      </div>
    </Card>
  );
}

export function HeroSection() {
  return (
    <section
      id="genel-bakis"
      className="scroll-mt-24 border-b border-white/10 bg-[#0B1F3A] text-white"
    >
      <div className="mx-auto w-full max-w-[1320px] px-5 py-14 sm:px-8 desk:py-20">
        <div className="grid items-center gap-10 desk:grid-cols-[1.05fr_0.95fr]">
          <div>
            <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-[#1F5EFF]/25 px-3.5 py-1.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-white ring-1 ring-[#60A5FA]/45">
              <Icon name="Coffee" className="h-4 w-4 text-[#93C5FD]" />
              <span>EXIMERA TRADE · Kahve Tedarikçisi</span>
            </p>
            <h1 className="text-balance text-[2rem] font-bold leading-[1.15] tracking-tight text-white sm:text-[2.5rem] desk:text-[2.85rem]">
              Kahve ve Kahve Ürünleri Tedarikçisi
            </h1>
            <p className="mt-5 max-w-2xl text-[16px] leading-[1.7] font-normal text-[#F1F5F9] sm:text-[17px]">
              EXIMERA TRADE; kahve kavurucuları, ithalatçılar, distribütörler ve endüstriyel gıda
              üreticileri için yeşil kahve çekirdeği, kavrulmuş kahve ve öğütülmüş kahve tedarik
              eder. Tür, menşe, işleme yöntemi ve teknik şartnamenize göre uygun ürünü
              eşleştiriyoruz; satın alma gereksinimlerinizi paylaşarak güncel teklif alabilirsiniz.
            </p>
            <div className="mt-8 flex flex-wrap gap-3.5">
              <CtaLink href="#teklif-formu">Kahve İçin Teklif Talep Et</CtaLink>
              <CtaLink
                href="#urun-formlari"
                variant="secondary"
                className="!bg-white !text-[#0B1F3A] !ring-white hover:!bg-slate-100 hover:!text-[#1F5EFF]"
              >
                Ürün Kataloğunu İncele
              </CtaLink>
            </div>
            <ul className="mt-8 flex flex-wrap gap-2.5">
              {heroTrustPoints.map((p) => (
                <li
                  key={p}
                  className="inline-flex items-center gap-2 rounded-full bg-[#132C4E] px-3.5 py-2 text-[13px] font-medium text-white ring-1 ring-white/25"
                >
                  <Icon name="Check" className="h-4 w-4 text-[#34D399]" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative overflow-hidden rounded-3xl shadow-2xl ring-1 ring-white/20">
            <Image
              src="/images/hero-coffee-trade.jpg"
              alt="Kahve ticareti deposu: jüt çuvallarda kavrulmamış yeşil kahve çekirdekleri ve kalite kontrol numune tepsileri"
              width={1200}
              height={900}
              priority
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-3">
          {heroCards.map((c) => (
            <div
              key={c.title}
              className="rounded-2xl border border-white/20 bg-[#132C4E] p-6 shadow-md transition hover:border-[#60A5FA]/50 hover:bg-[#17355D] motion-reduce:transition-none"
            >
              <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#1F5EFF] text-white shadow-sm ring-1 ring-white/20">
                <Icon name={c.icon} />
              </span>
              <h2 className="text-[17px] font-bold text-white">{c.title}</h2>
              <p className="mt-2.5 text-[14.5px] leading-relaxed text-[#F1F5F9]">{c.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function WhatIsCoffeeSection() {
  return (
    <Section id="kahve-nedir">
      <SectionHeading
        eyebrow="Tedarik kapsamı"
        title="Tedarik Ettiğimiz Kahve Ürünleri"
        description="EXIMERA TRADE, kahve kavurma tesisleri, ithalatçılar, distribütörler, kahve markaları ve endüstriyel gıda üreticileri için kahve ürünleri tedarik eder. Ürünlerimiz; yeşil kahve çekirdeği, kavrulmuş çekirdek, öğütülmüş kahve, specialty coffee ve harman kahve kategorilerinde değerlendirilir."
      />
      <div className="mt-8">
        <Grid cols={4}>
          {whatIsCoffeeCards.map((c) => (
            <InfoCard key={c.title} icon={c.icon} title={c.title}>
              {c.text}
            </InfoCard>
          ))}
        </Grid>
      </div>
      <div className="mt-8">
        <Notice title="Tedarik yaklaşımımız">
          Ürünlerimizi stok listesiyle değil, talebinize göre tedarik ederiz. Tür, menşe, işleme
          yöntemi ve teknik şartnamenizi iletmeniz halinde uygun tedarik seçeneklerini, güncel
          fiyat teklifini ve numune imkânını birlikte değerlendiririz.
        </Notice>
      </div>
    </Section>
  );
}

export function CoffeeTypeSection() {
  return (
    <Section id="kahve-turleri" tone="muted">
      <SectionHeading
        eyebrow="Ürün kataloğu"
        title="Tedarik Ettiğimiz Kahve Türleri"
        description="Arabica, Robusta, harman ve specialty coffee ürünlerimizi teknik şartnamenize göre tedarik ediyoruz. Ürün kimliği tedarikçi belgeleri ve parti bilgileriyle doğrulanır."
      />
      <div className="mt-8">
        <Grid cols={3}>
          {coffeeTypes.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </Grid>
      </div>
    </Section>
  );
}

export function ArabicaRobustaComparison() {
  return (
    <Section id="arabica-robusta">
      <SectionHeading
        eyebrow="Ürün karşılaştırması"
        title="Arabica ve Robusta Ürünlerimiz"
        description="Her iki ürün grubunu da tedarik ediyoruz. Hangi türün işletmeniz için uygun olduğuna; kavurma profiliniz, harman formülasyonunuz ve duyusal hedefinize göre birlikte karar verebiliriz."
      />

      <div className="mt-8 hidden overflow-x-auto rounded-2xl border border-slate-200 desk:block">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">Arabica ve Robusta karşılaştırma tablosu</caption>
          <thead>
            <tr className="bg-[#0B1F3A] text-white">
              <th scope="col" className="px-5 py-3.5 font-semibold">Karşılaştırma kriteri</th>
              <th scope="col" className="px-5 py-3.5 font-semibold">Arabica</th>
              <th scope="col" className="px-5 py-3.5 font-semibold">Robusta</th>
            </tr>
          </thead>
          <tbody>
            {comparisonRows.map((row, i) => (
              <tr key={row.criterion} className={i % 2 ? "bg-[#F5F7FA]" : "bg-white"}>
                <th scope="row" className="px-5 py-3.5 font-medium text-[#0B1F3A]">
                  {row.criterion}
                </th>
                <td className="px-5 py-3.5 text-[#172033]/85">{row.arabica}</td>
                <td className="px-5 py-3.5 text-[#172033]/85">{row.robusta}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-8 space-y-4 desk:hidden">
        {comparisonRows.map((row) => (
          <Card key={row.criterion} hover={false}>
            <p className="text-sm font-semibold text-[#0B1F3A]">{row.criterion}</p>
            <dl className="mt-3 space-y-2 text-sm">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Arabica</dt>
                <dd className="text-[#172033]/85">{row.arabica}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Robusta</dt>
                <dd className="text-[#172033]/85">{row.robusta}</dd>
              </div>
            </dl>
          </Card>
        ))}
      </div>

      <div className="mt-8">
        <CtaLink href="#teklif-formu">Kahve Türü ve Spesifikasyonunu Belirt</CtaLink>
      </div>
    </Section>
  );
}

export function ProductFormSection() {
  return (
    <Section id="urun-formlari" tone="muted">
      <SectionHeading
        eyebrow="Ürün kataloğu"
        title="Ürün Kataloğumuz"
        description="Yeşil kahve, kavrulmuş kahve ve öğütülmüş kahve ürünlerimizi kullanım amacınıza göre tedarik ediyoruz. Her ürün formunun teknik parametreleri farklıdır; şartnamenize göre uygun ürünü eşleştiririz."
      />
      <div className="mt-8">
        <Grid cols={3}>
          {productForms.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </Grid>
      </div>
      <div className="mt-8">
        <Notice title="Fiyat ve tedarik koşulları">
          Fiyat, minimum sipariş miktarı ve tedarik durumu ürüne ve talebinize göre belirlenir.
          Teklif formunu doldurmanız halinde güncel fiyat teklifini ve uygun tedarik seçeneklerini
          paylaşırız.
        </Notice>
      </div>
    </Section>
  );
}

export function OriginSection() {
  return (
    <Section id="mense-yetistirme">
      <SectionHeading
        eyebrow="Menşe"
        title="Menşe Seçeneklerimiz"
        description="Tercih ettiğiniz menşeyi belirtin; o bölgeden uygun tedarik seçeneklerini araştıralım. Aynı ülke içinde farklı bölgeler ve çiftlikler arasında ürün farklılıkları bulunabilir; menşe bilgisi tedarikçi kaydıyla sunulur."
      />
      <div className="mt-8">
        <Grid cols={3}>
          {originCards.map((c) => (
            <InfoCard key={c.title} icon={c.icon} title={c.title}>
              {c.text}
            </InfoCard>
          ))}
        </Grid>
      </div>
      <Card className="mt-6" hover={false}>
        <h3 className="text-sm font-semibold text-[#0B1F3A]">Tedarik edebileceğimiz örnek menşeler</h3>
        <ul className="mt-3 flex flex-wrap gap-2">
          {originCountries.map((c) => (
            <li key={c}>
              <StatusBadge tone="neutral">{c}</StatusBadge>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs leading-relaxed text-slate-500">
          Liste, tedarik edebileceğimiz örnek menşe seçeneklerinden oluşur. Menşe bilgisi parti
          bazında tedarikçi kaydıyla doğrulanarak sunulur.
        </p>
      </Card>
    </Section>
  );
}

export function ProcessingMethodSection() {
  return (
    <Section id="isleme-yontemleri" tone="muted">
      <SectionHeading
        eyebrow="İşleme"
        title="İşleme Yöntemi Seçeneklerimiz"
        description="Yıkanmış, doğal ve honey işleme yöntemleriyle üretilen kahveleri tedarik ediyoruz. İşleme yöntemi ürünün fiziksel ve duyusal özelliklerini etkiler; her partinin profili numune ile değerlendirilir."
      />
      <div className="mt-8">
        <Grid cols={3}>
          {processingMethods.map((m) => (
            <InfoCard key={m.title} icon={m.icon} title={m.title} subtitle={m.english}>
              {m.text}
            </InfoCard>
          ))}
        </Grid>
      </div>
    </Section>
  );
}

export function TechnicalSpecifications() {
  return (
    <Section id="teknik-ozellikler">
      <SectionHeading
        eyebrow="Teknik veri"
        title="Teknik Spesifikasyonlarımız"
        description="Tedarik ettiğimiz kahvelerin teknik parametreleri; ürün formu, menşe, işleme yöntemi ve şartnamenize göre belirlenir. Yeşil kahvede çekirdek boyutu, nem ve kusur kriterleri; kavrulmuş kahvede kavurma seviyesi ve duyusal profil; öğütülmüş kahvede öğütme inceliği öne çıkar."
      />
      <div className="mt-8">
        <Grid cols={3}>
          {technicalCards.map((c, i) => (
            <Card key={c.title} className="h-full">
              <span className="text-xs font-semibold text-[#1F5EFF]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-2 text-base font-semibold text-[#0B1F3A]">{c.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#172033]/80">{c.text}</p>
            </Card>
          ))}
        </Grid>
      </div>

      <h3 className="mt-12 text-lg font-semibold text-[#0B1F3A]">
        Teknik spesifikasyon tablosu
      </h3>
      <div className="mt-4 hidden overflow-x-auto rounded-2xl border border-slate-200 desk:block">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">Kahve teknik parametreleri ve veri doğrulama durumu</caption>
          <thead>
            <tr className="bg-[#0B1F3A] text-white">
              <th scope="col" className="px-5 py-3.5 font-semibold">Teknik parametre</th>
              <th scope="col" className="px-5 py-3.5 font-semibold">Açıklama</th>
              <th scope="col" className="px-5 py-3.5 font-semibold">Veri durumu</th>
            </tr>
          </thead>
          <tbody>
            {technicalTable.map((row, i) => (
              <tr key={row.parameter} className={i % 2 ? "bg-[#F5F7FA]" : "bg-white"}>
                <th scope="row" className="px-5 py-3.5 font-medium text-[#0B1F3A]">
                  {row.parameter}
                </th>
                <td className="px-5 py-3.5 text-[#172033]/85">{row.description}</td>
                <td className="px-5 py-3.5">
                  <StatusBadge tone="info">{row.status}</StatusBadge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 space-y-4 desk:hidden">
        {technicalTable.map((row) => (
          <Card key={row.parameter} hover={false}>
            <p className="text-sm font-semibold text-[#0B1F3A]">{row.parameter}</p>
            <p className="mt-1 text-sm text-[#172033]/85">{row.description}</p>
            <p className="mt-3">
              <StatusBadge tone="info">{row.status}</StatusBadge>
            </p>
          </Card>
        ))}
      </div>
    </Section>
  );
}

export function ApplicationsSection() {
  return (
    <Section id="kullanim-alanlari" tone="muted">
      <SectionHeading
        eyebrow="Sektörler"
        title="Hizmet Verdiğimiz Sektörler"
        description="Kahve kavurma tesislerinden endüstriyel gıda üreticilerine, kafe zincirlerinden perakende markalarına kadar profesyonel alıcılara tedarik yapıyoruz."
      />
      <div className="mt-8">
        <Grid cols={3}>
          {applications.map((a) => (
            <Card key={a.title} className="flex h-full flex-col">
              <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#00A86B]/10 text-[#047857] ring-1 ring-[#00A86B]/20">
                <Icon name={a.icon} />
              </span>
              <h3 className="text-base font-semibold text-[#0B1F3A]">{a.title}</h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-[#172033]/80">{a.text}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <a
                  href={a.target}
                  className="text-xs font-semibold text-[#1F5EFF] underline-offset-4 hover:underline"
                >
                  İlgili bölüm
                </a>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <a
                  href="#teklif-formu"
                  className="text-xs font-semibold text-[#1F5EFF] underline-offset-4 hover:underline"
                >
                  Teklif talep et
                </a>
              </div>
            </Card>
          ))}
        </Grid>
      </div>
    </Section>
  );
}
