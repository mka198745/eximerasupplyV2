import { useEffect } from "react";
import PageShell from "./components/PageShell";
import {
  ApplicationsSection,
  ArabicaRobustaComparison,
  CoffeeTypeSection,
  HeroSection,
  OriginSection,
  ProcessingMethodSection,
  ProductFormSection,
  TechnicalSpecifications,
  WhatIsCoffeeSection,
} from "./components/sections/IntroSections";
import {
  DocumentsSection,
  FoodSafetySection,
  PackagingSection,
  QualityClassificationSection,
  QualityControlSection,
  SensoryEvaluationSection,
} from "./components/sections/QualitySections";
import {
  Footer,
  FinalCTA,
  ImportRequirementsSection,
  IncotermsSection,
  LogisticsSection,
  RelatedProducts,
  SupplyProcessSection,
} from "./components/sections/TradeSections";
import FAQSection from "./components/FAQSection";
import AISalesAssistant from "./components/AISalesAssistant";
import ContactSection from "./components/ContactSection";
import RfqForm from "./components/forms/RfqForm";
import SampleRequestForm from "./components/forms/SampleRequestForm";
import { Notice, Section, SectionHeading } from "./components/ui";

const PAGE_TITLE =
  "Kahve Tedarikçisi | Yeşil Çekirdek, Kavrulmuş ve Öğütülmüş Kahve | EXIMERA TRADE";
const PAGE_DESCRIPTION =
  "EXIMERA TRADE — kahve ve kahve ürünleri tedarikçisi. Yeşil kahve çekirdeği, Arabica, Robusta, kavrulmuş ve öğütülmüş kahve ürünlerini teknik şartnamenize göre tedarik ediyoruz. Teklif formunu doldurun, güncel fiyat teklifi alın.";

export default function CoffeeLandingPage() {
  useEffect(() => {
    document.title = PAGE_TITLE;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute("content", PAGE_DESCRIPTION);
    }
  }, []);

  return (
    <div id="kahve-page-root" className="bg-[#F5F7FA] text-[#172033] antialiased">
      <PageShell>
        <HeroSection />
        <WhatIsCoffeeSection />
        <CoffeeTypeSection />
        <ArabicaRobustaComparison />
        <ProductFormSection />
        <OriginSection />
        <ProcessingMethodSection />
        <TechnicalSpecifications />
        <ApplicationsSection />
        <QualityClassificationSection />
        <QualityControlSection />
        <SensoryEvaluationSection />
        <FoodSafetySection />
        <DocumentsSection />
        <PackagingSection />
        <SupplyProcessSection />
        <LogisticsSection />
        <IncotermsSection />
        <ImportRequirementsSection />

        <Section id="teklif-formu">
          <SectionHeading
            eyebrow="RFQ"
            title="Kahve İçin Teklif Talep Edin"
            description="Formu ürün formunuza göre doldurun. Teknik alanlar seçtiğiniz ürüne göre dinamik olarak gösterilir; zorunlu olmayan alanları boş bırakabilirsiniz."
          />
          <div className="mt-6 max-w-4xl">
            <Notice title="Gönderim ve veri işleme">
              Form, bu uygulamanın kendi API uç noktasına (<code>/api/rfq</code>) bağlıdır ve talebiniz
              PostgreSQL veritabanına kaydedilir. Harici CRM veya e-posta entegrasyonu
              bulunmamaktadır. Başarı mesajı yalnızca kayıt gerçekten oluşturulduğunda gösterilir.
              Dosya yükleme bu sürümde etkin değildir; teknik şartname dokümanlarını talep sonrası
              e-posta yazışmasıyla iletebilirsiniz.
            </Notice>
          </div>
          <div className="mt-8 max-w-4xl">
            <RfqForm />
          </div>
        </Section>

        <Section id="numune-talebi" tone="muted">
          <SectionHeading
            eyebrow="Numune"
            title="Kahve Numunesi Talep Edin"
            description="Ürünü fiziksel, duyusal veya teknik açıdan değerlendirmek isteyen profesyonel alıcılar numune taleplerini iletebilir. Numune sunulması gerçek tedarik koşullarına, ürün formuna ve tedarikçi onayına bağlıdır."
          />
          <div className="mt-8 max-w-4xl">
            <SampleRequestForm />
          </div>
        </Section>

        <AISalesAssistant />
        <FAQSection />
        <RelatedProducts />
        <FinalCTA />
        <ContactSection />
        <Footer />
      </PageShell>
    </div>
  );
}
