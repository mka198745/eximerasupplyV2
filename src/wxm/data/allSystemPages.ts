import { HERO_LINES, HERO_HEADLINE_LINES, PROCESS_LINES, INDUSTRY_LINES, WHY_SUBTITLE, BLOG_LINES, BLOG_SUBTITLE, HOME_SECTOR_NAMES, upgradeHomepageCopy } from './homepageContent';
import { PageConfig, SectionInstance } from '../types';

export const ALL_SYSTEM_PAGES: PageConfig[] = [
  // 1. ANASAYFA
  {
    id: 'page-home',
    title: 'Anasayfa (Masaüstü/Mobil)',
    slug: '/',
    active: true,
    seo: {
      metaTitle: 'EXIMERA TRADE — Fabrikadan Kapınıza Anahtar Teslim Ürün Tedariği',
      metaDescription: 'Doğrulanmış küresel üreticilerden kalite denetimi, uluslararası nakliye, sigorta ve gümrükleme dahil deponuzun kapısına kadar tek fatura ile anahtar teslim ürün tedariği.',
      metaKeywords: 'kapı teslimi ürün tedariği, anahtar teslim ithalat, DDP tedarik, doğrulanmış üretici, tek fatura ürün tedariği, Eximera Trade',
      canonicalUrl: 'https://eximeratrade.com/',
      ogTitle: 'EXIMERA TRADE — Fabrikadan Kapınıza Anahtar Teslim Ürün Tedariği',
      ogDescription: 'Tek fatura, tek muhatap ve sıfır operasyonel risk ile doğrulanmış fabrikalardan deponuzun kapısına ürün tedariği.',
      ogImage: '/images/og-home.jpg',
      twitterCard: 'summary_large_image',
      robotsTxt: 'User-agent: *\nAllow: /',
      sitemapEnabled: true
    },
    updatedAt: '2026-11-27 14:00',
    sections: [
      {
        id: 'sec-hero-turnkey',
        type: 'hero',
        name: 'Ana Görsel (Hero) Alanı - Anasayfa',
        title: HERO_HEADLINE_LINES.join('\n'),
        subtitle: HERO_LINES[1],
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'xl',
          paddingBottom: 'xl',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'Turnkey Product Sourcing',
          primaryBtnText: 'Get a Free Quote',
          secondaryBtnText: 'Explore Process'
        }
      },
      {
        id: 'sec-why-eximera-trade',
        type: 'why',
        name: 'EXİMERA TEDARİK ZİNCİRİ NE İŞ YAPAR Alanı',
        title: 'EXİMERA TEDARİK ZİNCİRİ NE İŞ YAPAR',
        subtitle: "",
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'EXIMERA TEDARİK ZİNCİRİ',
          paragraphs: [
            'Bizden tedarik etmek istediğiniz ürünler için; Uluslararası geçerli olan bağımsız kalite kontrol raporları, güvenli yükleme gözetimi, gümrükleme, nakliye ve depo teslimatına kadar uzanan tüm süreçte tek muhatabız.',
            'İhtiyacınız olan ürünleri güvenle satın alın. Farklı üreticiler, karmaşık operasyonlar ve çok sayıda tedarikçiyle tek tek uğraşmadan, siparişlerinizin; satın alımından başlayarak tüm süreçleri tedarikçiniz Eximera Tedarik Zinciri üzerinden yönetin.',
            'Her siparişte kalite, rekabetçi fiyat ve zamanında teslimatı bir arada sunuyoruz. Siparişinizin hazırlanmasından depo teslimatına kadar tüm süreç, tek sorumluluk anlayışıyla Eximera Trade güvencesi altında yürütülür.',
            'Uluslararası ürün tedarikinde karşılaşabileceğiniz belirsizlikleri ortadan kaldırıyor, satın alma sürecinizi güvenilir, öngörülebilir ve sürdürülebilir hale getiriyoruz. Siz yalnızca ihtiyacınız olan ürünleri seçin; ürünleriniz, Eximera Trade kalitesi ve güvencesiyle adresinize ulaşsın.',
            'Eximera Tedarik Zinciri, yalnızca ürün satın aldığınız bir firma değil; uzun vadeli tedarik güveninizi inşa eden çözüm ortağınızdır.',
            'Tek Tedarikçi. Tek Fatura. Tek Muhatap. Tek Sorumluluk.',
            'Uluslararası arenada iş yapmak, bir fili dans ettirmek gibidir; her adımda gümrük, lojistik, mevzuat ve kültürel farklılıklar gibi devasa engeller çıkar. Biz, bu engelleri birer basamak haline getiren global tedarik zinciri mimarlarıyız. Tek yüklenici olarak, sizin adınıza tüm süreci uçtan uca yönetiyor; karmaşayı ortadan kaldırarak size TEK FATURA, TEK MUHATAP ve TEK SORUMLULUK sunuyoruz.'
          ]
        }
      },
      {
        id: 'sec-why-turnkey',
        type: 'features',
        name: 'Neden EXIMERA? Alanı',
        title: 'SINGLE CONTACT, FULL CONTROL.',
        subtitle: WHY_SUBTITLE,
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'Why EXIMERA SUPPLY CHAIN',
          cards: [
            { id: 'c-1', title: 'Global Sourcing, EXIMERA Supply Chain Assurance', desc: 'With our network of agents in Turkey, Vietnam, Indonesia, Thailand, Malaysia, and new representatives joining us every day, we eliminate language, cultural, and regulatory barriers in manufacturing countries.' },
            { id: 'c-2', title: '500+ Verified Manufacturers', desc: 'Secure quality products for different sectors through our solution partnerships — supplied by your sourcing partner with the EXIMERA Supply Chain assurance.' },
            { id: 'c-3', title: 'Speed & Efficiency', desc: 'Optimized workflows that reduce lead times by up to 30% versus managing supply chains in-house.' },
            { id: 'c-4', title: 'International Independent Audit Guarantee & Transparent Reporting', desc: 'Real-time dashboard with full cost breakdown, inspection reports, and shipment tracking.' },
            { id: 'c-5', title: 'Risk Management', desc: 'Manufacturer verification, cargo insurance, quality control, compliance screening, and logistics management at every stage.' },
            { id: 'c-6', title: 'Dedicated Team', desc: 'A named account manager and specialist team — not a ticket system — for every client.' }
          ]
        }
      },
      {
        id: 'sec-process-turnkey',
        type: 'timeline',
        name: 'İş Akış Süreci Yol Haritası',
        title: PROCESS_LINES.join(' '),
        subtitle: 'A proven, repeatable process designed to eliminate uncertainty and deliver results — every time.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'How We Work',
          steps: [
            { phase: '01', title: 'Inquiry Intake', desc: 'We understand your requested product, volume, quality standards, timeline, and budget.' },
            { phase: '02', title: 'Manufacturer Selection', desc: 'We identify and shortlist the most suitable verified manufacturers in our network.' },
            { phase: '03', title: 'Negotiation & Order', desc: 'Together with you, we negotiate pricing, payment terms, and timelines — then place and manage orders.' },
            { phase: '04', title: 'Quality Control & Supervision', desc: 'Before loading, we ensure quality control checks are performed according to the approved order and loading supervision is conducted via contracted international survey agencies, providing you with globally recognized reports.' },
            { phase: '05', title: 'Logistics & Customs', desc: 'We manage freight, cargo insurance, documentation, and customs clearance.' },
            { phase: '06', title: 'Delivery & Support', desc: 'Your goods arrive on time, on spec. We continue supporting with ongoing analytics.' }
          ]
        }
      },
      {
        id: 'sec-industries-turnkey',
        type: 'partners',
        name: '12 Stratejik Sektör Alanı',
        title: INDUSTRY_LINES.join(' '),
        subtitle: 'Specialized sourcing, quality control, and logistics protocols for every major manufacturing sector.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'xl',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'scale'
        },
        content: {
          tagline: 'Sectors We Serve',
          sectorsCount: 12,
          sectors: HOME_SECTOR_NAMES
        }
      },
      {
        id: 'sec-cta-turnkey',
        type: 'cta',
        name: 'Eylem Çağrısı (CTA) Teklif Formu',
        title: 'Ready to Work with a Reliable Supplier?',
        subtitle: 'Source the products you need from a single point with quality and delivery assurance. Instead of meeting with multiple manufacturers, collecting quotes, and managing operations, we take over your entire procurement process as your single supplier.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'Free Consultation',
          buttonLabel: 'Get Free Consultation'
        }
      },
      {
        id: 'sec-blog',
        type: 'blog',
        name: 'EXIMERA Tedarik & Teslimat Rehberi (Blog Kartları)',
        title: BLOG_LINES.join(' '),
        subtitle: BLOG_SUBTITLE,
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'EXIMERA Sourcing & Delivery Hub'
        }
      }
    ]
  },

  // 2. ÜRÜNLERİMİZ
  {
    id: 'page-products',
    title: 'Ürünlerimiz',
    slug: '/urunlerimiz',
    active: true,
    seo: {
      metaTitle: 'Ürün Portföyümüz — EXIMERA TRADE',
      metaDescription: 'Yüksek kaliteli endüstriyel kimyasal, tarımsal, metalurjik ve polimer hammadde ürün yelpazemiz.',
      metaKeywords: 'endüstriyel ürünler, hammadde kataloğu, ihracat ürünleri, Eximera Trade',
      canonicalUrl: 'https://eximeratrade.com/urunlerimiz',
      ogTitle: 'EXIMERA TRADE Ürün Portföyü',
      ogDescription: 'Endüstriyel hammadde ve emtia ürün kataloğumuzu inceleyin.',
      ogImage: '/images/og-products.jpg',
      twitterCard: 'summary_large_image',
      robotsTxt: 'User-agent: *\nAllow: /urunlerimiz',
      sitemapEnabled: true
    },
    updatedAt: '2026-07-28 14:05',
    sections: [
      {
        id: 'sec-products-header',
        type: 'hero',
        name: 'Ürünler Başlık Alanı',
        title: 'Küresel Standartlarda Endüstriyel Ürün Portföyü',
        subtitle: 'Uluslararası standartlara uygun sertifikalı, analiz raporlu ve düzenli tedarik garantili ürünlerimiz.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'md',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'ENDÜSTRİYEL PORTFÖY',
          primaryBtnText: 'Kataloğu İndir',
          secondaryBtnText: 'Teklif İste'
        }
      },
      {
        id: 'sec-products-grid',
        type: 'features',
        name: 'Ürün Kataloğu Grid Alanı',
        title: 'Öne Çıkan Hammadde ve Emtia Grupları',
        subtitle: 'Uluslararası analiz sertifikalarıyla sevk edilen temel ürün kategorileri.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'md',
          paddingBottom: 'xl',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'ÜRÜN GRUPLARI',
          cards: [
            { id: 'p-1', title: 'Tıbbi Aromatik & Tarım Ürünleri', desc: 'Defne yaprağı, kekik, adaçayı, biberiye ve endüstriyel baharatlar.' },
            { id: 'p-2', title: 'Metal & Çelik Hammaddeleri', desc: 'Filmaşin, sıcak/soğuk sac bobin, inşaat demiri ve boru profiller.' },
            { id: 'p-3', title: 'Endüstriyel Kimyasallar', desc: 'Sülfürik asit, kostik soda, solventler ve gıda katkıları.' },
            { id: 'p-4', title: 'Polimer & Plastik Granülleri', desc: 'HDPE, LDPE, PP, PVC, PET ve mühendislik termoplastikleri.' }
          ]
        }
      }
    ]
  },

  // 4. TÜM SEKTÖRLER
  {
    id: 'page-tum-sektorler',
    title: 'Tüm Sektörler',
    slug: '/tum-sektorler',
    active: true,
    seo: {
      metaTitle: 'Tüm Sektörler — EXIMERA TRADE',
      metaDescription: 'Küresel ölçekte 12 endüstriyel sektörde hammadde, çelik, kimyasal ve emtia tedarik zinciri yönetimi.',
      metaKeywords: 'tüm sektörler, endüstriyel sektörler, hammadde tedariği, Eximera Trade',
      canonicalUrl: 'https://eximeratrade.com/tum-sektorler',
      ogTitle: '12 Stratejik Sektörde Tedarik Zinciri | EXIMERA',
      ogDescription: 'Tarım, kimya, metal, plastik, gübre, çimento, kauçuk ve aktif karbon tedarik altyapısı.',
      ogImage: '/images/og-products.jpg',
      twitterCard: 'summary_large_image',
      robotsTxt: 'User-agent: *\nAllow: /tum-sektorler',
      sitemapEnabled: true
    },
    updatedAt: '2026-07-28 14:00',
    sections: [
      {
        id: 'sec-allsectors-hero',
        type: 'hero',
        name: 'Tüm Sektörler Giriş Hero Alanı',
        title: '12 Stratejik Endüstriyel Sektörde Küresel Tedarik Gücü',
        subtitle: 'Kimyadan metalurjiye, tarımdan aktif karbona kadar her sektörde teknik uzmanlık, üretici ağı ve multimodal lojistik operasyonu.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'xl',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'SEKTÖREL ALTYAPI',
          primaryBtnText: 'Sektörleri Keşfedin',
          secondaryBtnText: 'Genel RFQ Başlat'
        }
      },
      {
        id: 'sec-allsectors-grid',
        type: 'features',
        name: '12 Sektör Kartları Izgarası',
        title: 'Hizmet Verdiğimiz Endüstriyel Tedarik Alanları',
        subtitle: 'Doğrudan üretici sözleşmeleri ve yerinde denetim güvencesiyle sunduğumuz ana sektörler.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'SEKTÖRLER LİSTESİ',
          cards: [
            { id: 's-1', title: 'Endüstriyel Tarım Ürünleri', desc: 'Defne yaprağı, kekik, adaçayı, çörek otu ve fitosaniter denetimli baharatlar.' },
            { id: 's-2', title: 'Metal ve Metalurji', desc: 'LME hedgingli demir, çelik filmaşin, sac bobin ve profil ürünleri.' },
            { id: 's-3', title: 'Kimya Sektörü', desc: 'REACH uyumlu sülfürik asit, kostik soda ve endüstriyel solventler.' },
            { id: 's-4', title: 'Plastik & Polimerler', desc: 'HDPE, LDPE, PP, PVC, PET ve mühendislik termoplastikleri.' },
            { id: 's-5', title: 'Gübre Sektörü', desc: 'Granül Üre %46, DAP, MAP, MOP ve NPK tarımsal gübreler.' },
            { id: 's-6', title: 'Kauçuk Sektörü', desc: 'Doğal kauçuk (RSS/TSR) ve sentetik elastomerler (SBR/EPDM).' },
            { id: 's-7', title: 'Yapı Malzemeleri', desc: 'İnşaat çeliği, sandviç panel, taş yünü, alçıpan ve seramik.' },
            { id: 's-8', title: 'Çimento Sektörü', desc: 'CEM I 42.5/52.5, CEM II, beyaz çimento ve silobas lojistiği.' },
            { id: 's-9', title: 'Mermer Sektörü', desc: 'Ham blok, plaka ve ebatlı Türk mermeri seleksiyonu.' },
            { id: 's-10', title: 'Klinker Sektörü', desc: 'Portland gri klinker, low alkali klinker ve dökme gemi yüklemesi.' },
            { id: 's-11', title: 'Kahve Sektörü', desc: 'SCA 84-89+ specialty ve ticari yeşil kahve çekirdeği.' },
            { id: 's-12', title: 'Aktif Karbon Sektörü', desc: 'Hindistan cevizi kabuğu, kömür ve odun bazlı granül/pelet karbon.' }
          ]
        }
      },
      {
        id: 'sec-allsectors-rfq',
        type: 'cta',
        name: 'Sektörel Teklif Çağrısı (CTA)',
        title: 'Özel Sektörel Spesifikasyonunuzu Bize İletin',
        subtitle: 'Hangi sektörde hammaddeye ihtiyacınız varsa, teknik şartnamenizi iletin; 24-48 saat içinde onaylı üretici tekliflerini sunalım.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'HIZLI SEKTÖREL TEKLİF',
          buttonLabel: 'Sektörel RFQ Talebi Gönderin'
        }
      }
    ]
  },

  {
    id: 'page-supplier',
    title: 'Tedarikçimiz Ol',
    slug: '/tedarikcimiz-ol',
    active: true,
    seo: {
      metaTitle: 'Tedarikçimiz Olun — EXIMERA TRADE',
      metaDescription: 'Ürünlerinizi EXIMERA global tedarik ağına katın, 40+ ülkeden kurumsal alıcı portföyümüze doğrudan satış yapın.',
      metaKeywords: 'tedarikçi ol, ihracat ortağı, üretici ağı, B2B tedarikçi başvurusu, Eximera Trade',
      canonicalUrl: 'https://eximeratrade.com/tedarikcimiz-ol',
      ogTitle: 'EXIMERA Global Tedarikçi Ağına Katılın',
      ogDescription: 'Üretim kapasitenizi uluslararası alıcılarımızla buluşturun.',
      ogImage: '/images/og-supplier.jpg',
      twitterCard: 'summary_large_image',
      robotsTxt: 'User-agent: *\nAllow: /tedarikcimiz-ol',
      sitemapEnabled: true
    },
    updatedAt: '2026-07-28 13:40',
    sections: [
      {
        id: 'sec-supplier-hero-page',
        type: 'hero',
        name: 'Tedarikçi Giriş Alanı',
        title: 'Global Tedarikçi Ağımıza Katılın, Ürünlerinizi Dünyaya Açın',
        subtitle: 'Üretici misiniz? Fabrikanızı onaylı tedarikçi havuzumuza ekleyin, uluslararası ölçekte düzenli ve yüksek tonajlı siparişler alın.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'xl',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'ÜRETİCİ ORTAKLIKLARI',
          primaryBtnText: 'Hemen Başvurun',
          secondaryBtnText: 'Kriterleri İncele'
        }
      },
      {
        id: 'sec-supplier-form-page',
        type: 'contact',
        name: 'Tedarikçi Başvuru Formu',
        title: 'Onaylı Tedarikçi Başvuru ve Kayıt Formu',
        subtitle: 'Firma ve üretim kapasitesi bilgilerinizi iletin; tedarik uzmanlarımız 48 saat içinde değerlendirsin.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'xl',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'BAŞVURU PORTALI',
          buttonText: 'Tedarikçi Başvurusunu Gönder'
        }
      }
    ]
  },

  // 7. SATIŞ PARTNERİMİZ OL
  {
    id: 'page-become-sales-partner',
    title: 'Satış Partnerimiz Ol',
    slug: '/satis-partnerimiz-ol',
    active: true,
    seo: {
      metaTitle: 'Satış Partnerimiz Olun — EXIMERA TRADE',
      metaDescription: 'Bölgesel acentelik, komisyonlu temsilcilik ve uluslararası iş ortaklığı fırsatlarıyla portföyünüzü büyütün.',
      metaKeywords: 'satış partneri, bölge temsilcisi, dış ticaret acentesi, Eximera Trade',
      canonicalUrl: 'https://eximeratrade.com/satis-partnerimiz-ol',
      ogTitle: 'EXIMERA Satış Partneri & Temsilcilik Programı',
      ogDescription: 'Uluslararası emtia ve hammadde ticaretinde cazip komisyon oranlarıyla iş ortağımız olun.',
      ogImage: '/images/og-sales.jpg',
      twitterCard: 'summary_large_image',
      robotsTxt: 'User-agent: *\nAllow: /satis-partnerimiz-ol',
      sitemapEnabled: true
    },
    updatedAt: '2026-07-28 13:30',
    sections: [
      {
        id: 'sec-sales-hero-page',
        type: 'hero',
        name: 'Satış Ortağı Giriş Alanı',
        title: 'Uluslararası Satış Acentesi & Temsilcilik Ortaklığı',
        subtitle: 'Geniş alıcı ağınızı EXIMERA endüstriyel hammadde portföyü ile birleştirin; yüksek hacimli işlemlerde şeffaf ve güvenilir gelir ortaklığı kurun.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'xl',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'GELİR VE İŞ ORTAKLIĞI',
          primaryBtnText: 'Partner Başvurusu Yapın',
          secondaryBtnText: 'Ortaklık Koşulları'
        }
      },
      {
        id: 'sec-sales-form-page',
        type: 'contact',
        name: 'Satış Temsilciliği Başvuru Formu',
        title: 'Satış Partnerliği Başvuru Formu',
        subtitle: 'Çalıştığınız sektörler ve müşteri ağınız hakkında bilgi verin; iş ortaklığı yöneticimiz aynı gün sizinle iletişime geçsin.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'xl',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'PARTNER BAŞVURUSU',
          buttonText: 'Başvuruyu Tamamla'
        }
      }
    ]
  },

  // 8. BLOG & İÇERİK MERKEZİ
  {
    id: 'page-blog',
    title: 'Blog & İçerik Merkezi',
    slug: '/blog',
    active: true,
    seo: {
      metaTitle: 'EXIMERA Blog — Dış Ticaret, Lojistik ve Tedarik Zinciri Rehberi',
      metaDescription: 'Dış ticaret sektörü, pazar analizleri, AQL kalite kontrolü ve küresel tedarik rehberleri.',
      metaKeywords: 'blog, dış ticaret blog, lojistik rehberi, AQL denetimi, emtia analizleri, Eximera Trade',
      canonicalUrl: 'https://eximeratrade.com/blog',
      ogTitle: 'EXIMERA Blog & Küresel Ticaret Rehberi',
      ogDescription: 'Tedarik zinciri uzmanlarından güncel pazar analizleri ve rehber makaleler.',
      ogImage: '/images/og-blog.jpg',
      twitterCard: 'summary_large_image',
      robotsTxt: 'User-agent: *\nAllow: /blog',
      sitemapEnabled: true
    },
    updatedAt: '2026-07-31 12:00',
    sections: [
      {
        id: 'sec-blog-hero',
        type: 'hero',
        name: 'Blog Başlık & Arama Alanı',
        title: 'Küresel Ticaret, Emtia ve Lojistik Bilgi Merkezi',
        subtitle: 'Sektör liderlerinden analizler, emtia fiyat trendleri, uluslararası regülasyonlar ve tedarik zinciri stratejileri.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'md',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'BİLGİ MERKEZİ & REHBERLER'
        }
      },
      {
        id: 'sec-blog',
        type: 'blog',
        name: 'Blog Listesi & Makaleler',
        title: 'Yayınlanan Güncel Makaleler',
        subtitle: 'Küresel tedarik zinciri ve dış ticaret uzmanlığı',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'md',
          paddingBottom: 'xl',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {}
      }
    ]
  },

  // 9. ENDÜSTRİYEL TARIM ÜRÜNLERİ
  {
    id: 'page-tarim-landing',
    title: 'Endüstriyel Tarım Ürünleri',
    slug: '/endustriyel-tarim-urunleri',
    active: true,
    seo: {
      metaTitle: 'Endüstriyel Tarım Ürünleri — EXIMERA TRADE',
      metaDescription: 'Küresel ölçekte Tıbbi ve Aromatik Bitkisel Ürünler ile Diğer Bitkisel ve Baharat Ürünlerinin tedarik zinciri ve lojistik yönetimi.',
      metaKeywords: 'endüstriyel tarım, tarım ürünleri, defne yaprağı, kekik, adaçayı, baharat tedariği, Eximera Trade',
      canonicalUrl: 'https://eximeratrade.com/endustriyel-tarim-urunleri',
      ogTitle: 'Endüstriyel Tarım Sourcing Çözümleri | EXIMERA',
      ogDescription: 'Fitosaniter ve nem kontrollü, SGS denetimli premium tıbbi aromatik bitki ve endüstriyel baharat tedariği.',
      ogImage: '/images/og-tarim.jpg',
      twitterCard: 'summary_large_image',
      robotsTxt: 'User-agent: *\nAllow: /endustriyel-tarim-urunleri',
      sitemapEnabled: true
    },
    updatedAt: '2026-07-28 12:00',
    sections: [
      {
        id: 'sec-tarim-hero',
        type: 'hero',
        name: 'Endüstriyel Tarım Hero Alanı',
        title: 'Endüstriyel Tarım & Tıbbi Aromatik Bitkiler Tedariği',
        subtitle: 'Fitosaniter tescilli, mikrobiyolojik test garantili ve partiye özel uçucu yağ analizli defne yaprağı, kekik, adaçayı ve endüstriyel baharatlar.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'xl',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'ENDÜSTRİYEL BİTKİSEL HAMMADDE',
          primaryBtnText: 'Teklif & Numune Alın',
          secondaryBtnText: 'Şartnameleri İncele'
        }
      },
      {
        id: 'sec-tarim-features',
        type: 'features',
        name: 'Tarımsal Ürün Grupları & Çeşitler',
        title: 'İhracat Standardında Bitkisel Hammaddeler',
        subtitle: 'Menşeinden doğrudan çiftçi kooperatifleri ve işleme tesislerinden temin edilen birinci sınıf ürünler.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'ÜRÜN GRUPLARI',
          cards: [
            { id: 't1', title: 'Defne Yaprağı (Laurus Nobilis)', desc: 'Elde seçilmiş, %2+ uçucu yağ oranına sahip, kırık oranı düşük bütün ve öğütülmüş yapraklar.' },
            { id: 't2', title: 'Kekik & Dağ Kekiği (Thymus / Origanum)', desc: 'Carvacrol oranı yüksek, nem kontrolü yapılmış yaprak ve oval formlar.' },
            { id: 't3', title: 'Adaçayı (Salvia Officinalis)', desc: 'Yüksek antioksidan kapasiteli, gölgede kurutulmuş ve elekten geçirilmiş sap-yaprak dengesi.' },
            { id: 't4', title: 'Çörek Otu & Endüstriyel Baharatlar', desc: '%99.5 saflıkta elenmiş, fümigasyon onaylı tohum ve baharat hammaddeleri.' }
          ]
        }
      },
      {
        id: 'sec-tarim-specs',
        type: 'timeline',
        name: 'Fitosaniter & Kalite Denetim Sistemi',
        title: 'Uluslararası Kalite & Güvenlik Protokolü',
        subtitle: 'Tarladan konteynere kadar her partide uygulanan 4 aşamalı gözetim süreci.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'KALİTE GÜVENCESİ',
          steps: [
            { phase: '01', title: 'Pestisit & Ağır Metal Taraması', desc: 'AB ve FDA MRL limitlerine tam uyumlu GC-MS laboratuvar analizi.' },
            { phase: '02', title: 'Uçucu Yağ & Nem Tayini', desc: 'Clevenger metoduyla partinin aromatik aktif bileşen konsantrasyonu doğrulanır.' },
            { phase: '03', title: 'Fitosaniter & Fümigasyon Onayı', desc: 'Böcek ve mikrobiyolojik kontaminasyona karşı resmi sertifikalandırma.' },
            { phase: '04', title: 'Konteyner Nem Kurutucuları & Yükleme', desc: 'Okyanus aşırı sevkiyatta terlemeyi önleyici özel adsorban yerleşimi.' }
          ]
        }
      },
      {
        id: 'sec-tarim-cta',
        type: 'cta',
        name: 'Tarımsal Hammadde RFQ & Hızlı Teklif',
        title: 'Tarımsal Hammadde Spesifikasyonunuzu Gönderin',
        subtitle: 'İhtiyacınız olan ürün grubu, tonaj ve ambalaj tipini belirtin; 24 saat içinde doğrudan üretici fiyat teklifimizi hazırlayalım.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'HIZLI TARIM RFQ',
          buttonLabel: 'Tarımsal Hammadde Teklifi Alın'
        }
      }
    ]
  },

  // 10. METAL VE METALURJİ
  {
    id: 'page-metal-landing',
    title: 'Metal ve Metalurji',
    slug: '/metal-ve-metalurji',
    active: true,
    seo: {
      metaTitle: 'Metal ve Metalurji Çözümleri — EXIMERA TRADE',
      metaDescription: 'LME endeksli hedging, EN 10204 3.1 tescilli kalite standartları ve multimodal lojistik ile demir, çelik ve metalurji tedarik zinciri yönetimi.',
      metaKeywords: 'metal, metalurji, demir çelik, LME hedging, EN 10204 3.1, filmaşin, sac bobini, Eximera Trade',
      canonicalUrl: 'https://eximeratrade.com/metal-ve-metalurji',
      ogTitle: 'Metal ve Metalurji Tedarik Çözümleri | EXIMERA',
      ogDescription: 'LME endeksli fiyat güvencesiyle tonaj yönetimi ve çelik, boru, tel ürünleri tedarik süreçleri.',
      ogImage: '/images/og-metal.jpg',
      twitterCard: 'summary_large_image',
      robotsTxt: 'User-agent: *\nAllow: /metal-ve-metalurji',
      sitemapEnabled: true
    },
    updatedAt: '2026-07-28 12:00',
    sections: [
      {
        id: 'sec-metal-hero',
        type: 'hero',
        name: 'Metalurji & Çelik Hero Alanı',
        title: 'Demir-Çelik & Metalurji Ürünlerinde Doğrudan Fabrika Tedariği',
        subtitle: 'EN 10204 3.1 mill test sertifikalı filmaşin, sıcak/soğuk sac bobin, nervürlü inşaat demiri ve boru profillerinde LME endeksli fiyat güvencesi.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'xl',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'ENDÜSTRİYEL ÇELİK VE METAL',
          primaryBtnText: 'Tonajlı Teklif İsteyin',
          secondaryBtnText: 'Ürün Yelpazesi'
        }
      },
      {
        id: 'sec-metal-features',
        type: 'features',
        name: 'Çelik & Metal Ürün Yelpazesi',
        title: 'Yüksek Mukavemetli Endüstriyel Çelik Portföyü',
        subtitle: 'Otomotiv, inşaat, makine imalatı ve boru hatları için uluslararası standartlarda üretim.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'METAL ÜRÜNLERİ',
          cards: [
            { id: 'm1', title: 'Filmaşin & Tel Çubuk (Wire Rod)', desc: 'SAE 1006, 1008, 1010 kalitelerinde tel çekme ve kaynak elektrodu imalatına uygun çubuklar.' },
            { id: 'm2', title: 'Sıcak & Soğuk Sac Bobin (HRC / CRC)', desc: 'S235JR, S355JR yapısal kaliteler ve derin çekme sac bobinleri.' },
            { id: 'm3', title: 'İnşaat Demiri (Rebar B500B / ASTM A615)', desc: 'Büyük ölçekli altyapı projeleri için doğrudan haddehane döküm nervürlü çelik.' },
            { id: 'm4', title: 'ERW & Dikişsiz Çelik Borular (Seamless)', desc: 'API 5L ve EN 10219 petrol, gaz ve yapısal boru tedariği.' }
          ]
        }
      },
      {
        id: 'sec-metal-cta',
        type: 'cta',
        name: 'Tonajlı Metal Siparişi & Fiyat Teklifi',
        title: 'Çelik Siparişiniz İçin Güncel Taban Fiyat Alın',
        subtitle: 'Haddehane bazlı tonaj gereksinimlerinizi iletin; LME ve hurda piyasasına göre optimize edilmiş teklifinizi sunalım.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'HACİMLİ ÇELİK ALIMI',
          buttonLabel: 'Metal RFQ Formunu Açın'
        }
      }
    ]
  },

  // 11. KİMYA SEKTÖRÜ
  {
    id: 'page-kimya-landing',
    title: 'Kimya Sektörü',
    slug: '/kimya-urunleri',
    active: true,
    seo: {
      metaTitle: 'Endüstriyel Kimya Tedarik Çözümleri — EXIMERA TRADE',
      metaDescription: 'REACH ve KKDİK tescilli inorganik ve organik kimyasal hammaddelerin IMO/ADR tehlikeli madde lojistiği, ISO Tank filosuyla tedarik yönetimi.',
      metaKeywords: 'kimya, inorganik kimyasallar, organik kimyasallar, sülfürik asit, kostik soda, REACH, ISO Tank, Eximera Trade',
      canonicalUrl: 'https://eximeratrade.com/kimya-urunleri',
      ogTitle: 'Kimya Tedarik Zinciri & Tehlikeli Madde Lojistiği | EXIMERA',
      ogDescription: 'Sıfır regülasyon riski, REACH uyumu ve ISO Tank güvencesiyle endüstriyel asit, alkali ve solvent tedariği.',
      ogImage: '/images/og-chemical.jpg',
      twitterCard: 'summary_large_image',
      robotsTxt: 'User-agent: *\nAllow: /kimya-urunleri',
      sitemapEnabled: true
    },
    updatedAt: '2026-07-28 12:00',
    sections: [
      {
        id: 'sec-kimya-hero',
        type: 'hero',
        name: 'Endüstriyel Kimya Hero Alanı',
        title: 'Sıfır Regülasyon Riski ile Endüstriyel Kimyasal Hammadde Tedariği',
        subtitle: 'REACH ve KKDİK tam uyumlu inorganik asitler, bazlar, solventler ve gıda katkılarında ISO Tank ve Flexitank lojistiği.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'xl',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'ENDÜSTRİYEL KİMYA ÇÖZÜMLERİ',
          primaryBtnText: 'Kimyasal RFQ Gönder',
          secondaryBtnText: 'MSDS & CoA Talep Et'
        }
      },
      {
        id: 'sec-kimya-features',
        type: 'features',
        name: 'Temel & İnce Kimyasallar Portföyü',
        title: 'Geniş Spektrumlu Endüstriyel Kimyasal Yelpazesi',
        subtitle: 'Maden, tekstil, su arıtma, gübre ve deterjan sektörleri için güvenilir hammadde kaynağı.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'KİMYASAL ÜRÜNLER',
          cards: [
            { id: 'k1', title: 'Sülfürik Asit (%98 Teknik / Saflık)', desc: 'Maden liçi, gübre ve kimya sanayii için dökme gemi ve ISO tank sevkiyatı.' },
            { id: 'k2', title: 'Kostik Soda (Payet & Sıvı %48-%50)', desc: 'Sabun, deterjan, alüminyum ve su şartlandırma için yüksek saflıkta sodyum hidroksit.' },
            { id: 'k3', title: 'Endüstriyel Solventler & Alkoller', desc: 'Metanol, etanol, izopropanol ve aseton tedarik yönetimi.' },
            { id: 'k4', title: 'Sitrik Asit & Fosforik Asit', desc: 'Gıda ve tarım sanayii için monohidrat / anhidroz ve teknik asitler.' }
          ]
        }
      },
      {
        id: 'sec-kimya-cta',
        type: 'cta',
        name: 'Kimyasal Hammadde Sipariş & RFQ',
        title: 'Kimyasal Hammadde İhtiyacınız İçin Fiyat Alın',
        subtitle: 'İstediğiniz konsantrasyon, teslimat şekli (FOB/CIF) ve varış limanını belirtin; teknik satış mühendislerimiz anında dönüş sağlasın.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'KİMYA TEKLİFİ',
          buttonLabel: 'Kimyasal Teklif Formunu Başlat'
        }
      }
    ]
  },

  // 12. PLASTİK SEKTÖRÜ
  {
    id: 'page-plastik-landing',
    title: 'Plastik Sektörü',
    slug: '/plastik',
    active: true,
    seo: {
      metaTitle: 'Plastik ve Polimer Hammadde Tedarik Çözümleri — EXIMERA TRADE',
      metaDescription: 'Küresel ölçekte standart polimerler (PE, PP, PVC, PET) ve mühendislik termoplastiklerinin doğrudan petrokimya tesislerinden tonajlı tedarik zinciri yönetimi.',
      metaKeywords: 'plastik hammadde, polimer tedariği, HDPE, LDPE, PP, PVC, PET, masterbatch, petrokimya, Eximera Trade',
      canonicalUrl: 'https://eximeratrade.com/plastik',
      ogTitle: 'Plastik & Polimer Tedarik Çözümleri | EXIMERA',
      ogDescription: 'Petrokimya tesislerinden doğrudan orijinal (virgin) ve geri dönüştürülmüş polimer hammadde tedariği.',
      ogImage: '/images/og-plastic.jpg',
      twitterCard: 'summary_large_image',
      robotsTxt: 'User-agent: *\nAllow: /plastik',
      sitemapEnabled: true
    },
    updatedAt: '2026-07-28 12:00',
    sections: [
      {
        id: 'sec-plastik-hero',
        type: 'hero',
        name: 'Polimer ve Plastik Hero Alanı',
        title: 'Orijinal Petrokimya Polimerleri & Mühendislik Termoplastikleri',
        subtitle: 'MFI ve Density değerleri analiz raporlu HDPE, LDPE, PP, PVC, PET polimerlerinde doğrudan petrokimya üreticisi fiyat avantajı.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'xl',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'KÜRESEL POLİMER TEDARİK AĞI',
          primaryBtnText: 'Polimer Teklifi İsteyin',
          secondaryBtnText: 'TDS & Kalite Tablosu'
        }
      },
      {
        id: 'sec-plastik-features',
        type: 'features',
        name: 'Polimer Grupları & Çeşitler',
        title: 'Enjeksiyon, Şişirme ve Ekstrüzyon Kaliteleri',
        subtitle: 'Otomotivden ambalaja, inşaattan tarımsal sulamaya her endüstri için sertifikalı hammadde.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'POLİMER PORTFÖYÜ',
          cards: [
            { id: 'pl1', title: 'HDPE & LDPE Polietilen', desc: 'Boru, film, şişirme ve enjeksiyon kalitelerinde yüksek çevresel gerilme çatlağı (ESCR) direnci.' },
            { id: 'pl2', title: 'Polipropilen (PP Homopolimer & Kopolimer)', desc: 'Raffia, dokuma çuval, beyaz eşya ve otomotiv parça üretimine uygun granüller.' },
            { id: 'pl3', title: 'PVC Reçine (K-67 / K-70)', desc: 'Pencere profili, boru ve kablo izolasyonu için süspansiyon PVC reçineleri.' },
            { id: 'pl4', title: 'PET Reçine & Mühendislik Plastikleri (ABS, POM)', desc: 'Şişe preform ve yüksek mekanik aşınma dayanımlı teknik polimerler.' }
          ]
        }
      },
      {
        id: 'sec-plastik-cta',
        type: 'cta',
        name: 'Tonajlı Polimer Siparişi & Fiyat Teklifi',
        title: 'Plastik Hammadde Siparişiniz İçin Fiyat Teklifi Alın',
        subtitle: 'Aylık/parti bazlı konteyner veya dökme silobas gereksiniminizi bildirin; petrokimya kotalarımızdan avantajlı fiyat sağlayalım.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'HACİMLİ POLİMER ALIMI',
          buttonLabel: 'Plastik RFQ Başlat'
        }
      }
    ]
  },

  // 13. GÜBRE SEKTÖRÜ
  {
    id: 'page-gubre-landing',
    title: 'Gübre Sektörü',
    slug: '/gubre',
    active: true,
    seo: {
      metaTitle: 'Gübre ve Tarımsal Girdi Tedarik Çözümleri — EXIMERA TRADE',
      metaDescription: 'Küresel ölçekte granül üre %46, DAP, MAP, MOP, NPK ve suda çözünür damla sulama gübrelerinin dökme gemi ve konteyner bazlı tedarik zinciri yönetimi.',
      metaKeywords: 'gübre, granül üre, DAP 18-46-0, MAP, MOP, NPK, kimyevi gübre, dökme gübre ihracatı, Eximera Trade',
      canonicalUrl: 'https://eximeratrade.com/gubre',
      ogTitle: 'Gübre & Tarımsal Girdi Tedarik Çözümleri | EXIMERA',
      ogDescription: 'SGS/Saybolt tescilli dökme ve torbalı kimyevi gübre tedarik yönetimi.',
      ogImage: '/images/og-fertilizer.jpg',
      twitterCard: 'summary_large_image',
      robotsTxt: 'User-agent: *\nAllow: /gubre',
      sitemapEnabled: true
    },
    updatedAt: '2026-07-28 12:00',
    sections: [
      {
        id: 'sec-gubre-hero',
        type: 'hero',
        name: 'B2B Gübre & Tarımsal Girdi Hero Alanı',
        title: 'Küresel B2B Kimyevi Gübre & Tarımsal Hammadde Tedariği',
        subtitle: 'Granül Üre %46, DAP 18-46-0, MOP ve NPK formülasyonlarında dökme gemi (bulk) ve 50kg/big-bag güvenli sevkiyat.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'xl',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'KİMYEVİ GÜBRE TEDARİK AĞI',
          primaryBtnText: 'Dökme Gübre Teklifi Alın',
          secondaryBtnText: 'Analiz Raporları'
        }
      },
      {
        id: 'sec-gubre-features',
        type: 'features',
        name: 'Azotlu, Fosfatlı & Potaslı Gübre Grupları',
        title: 'Temel ve Özel Bitki Besleme Ürünleri',
        subtitle: 'Uluslararası gözetim kuruluşları onaylı besin elementi yüzdeleri.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'GÜBRE GRUPLARI',
          cards: [
            { id: 'g1', title: 'Granül Üre %46 Azot (Urea 46%)', desc: 'Anti-caking işlem görmüş, biüre oranı <%1, dökme gemi ve 1000kg big-bag paketleme.' },
            { id: 'g2', title: 'DAP (Diamonyum Fosfat 18-46-0)', desc: 'Yüksek çözünürlüklü kök gelişim gübresi, homojen dane boyutu ve neme dayanıklı.' },
            { id: 'g3', title: 'Potasyum Klorür (MOP) & Potasyum Sülfat (SOP)', desc: 'Toprak ve damla sulamaya uygun klor içermeyen / standart potas kaynakları.' },
            { id: 'g4', title: 'Kompoze NPK Formülleri', desc: '20-20-20, 15-15-15 ve partiye özel mikro element katkılı fertigasyon ürünleri.' }
          ]
        }
      },
      {
        id: 'sec-gubre-cta',
        type: 'cta',
        name: 'Dökme Gübre İthalat / İhracat Teklif Formu',
        title: 'Tarımsal Gübre Siparişiniz İçin Fiyat Alın',
        subtitle: 'Liman teslimi (CFR/CIF) veya fabrika teslimi (FOB) dökme tonaj talebinizi iletin; küresel üretici kotalarımızdan en uygun teklifi sunalım.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'GÜBRE RFQ',
          buttonLabel: 'Dökme Gübre Teklifi İsteyin'
        }
      }
    ]
  },

  // 14. KAUÇUK SEKTÖRÜ
  {
    id: 'page-kaucuk-landing',
    title: 'Kauçuk Sektörü',
    slug: '/kaucuk',
    active: true,
    seo: {
      metaTitle: 'Doğal ve Sentetik Kauçuk Tedarik Çözümleri — EXIMERA TRADE',
      metaDescription: 'Küresel ölçekte TSR, RSS doğal kauçukları, SBR, EPDM, NBR sentetik elastomerleri ve karbon siyahı katkılarının multimodal tedarik zinciri yönetimi.',
      metaKeywords: 'kauçuk, doğal kauçuk, sentetik kauçuk, RSS3, TSR20, SBR, EPDM, NBR, karbon siyahı, elastomer, Eximera Trade',
      canonicalUrl: 'https://eximeratrade.com/kaucuk',
      ogTitle: 'Kauçuk & Elastomer Tedarik Çözümleri | EXIMERA',
      ogDescription: 'Mooney viskozite tescilli doğal ve sentetik kauçuk hammadde tedariği.',
      ogImage: '/images/og-rubber.jpg',
      twitterCard: 'summary_large_image',
      robotsTxt: 'User-agent: *\nAllow: /kaucuk',
      sitemapEnabled: true
    },
    updatedAt: '2026-07-28 12:00',
    sections: [
      {
        id: 'sec-kaucuk-hero',
        type: 'hero',
        name: 'Doğal & Sentetik Elastomer Hero Alanı',
        title: 'Doğal ve Sentetik Kauçuk Hammaddelerinde Uçtan Uca Tedarik',
        subtitle: 'Lastik, conta, hortum, konveyör bant ve taban sanayii için Mooney viskozitesi onaylı TSR20, RSS3, SBR ve EPDM kauçukları.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'xl',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'ELASTOMER VE KAUÇUK ALTYAPISI',
          primaryBtnText: 'Kauçuk Teklifi Alın',
          secondaryBtnText: 'Teknik Özellikler'
        }
      },
      {
        id: 'sec-kaucuk-features',
        type: 'features',
        name: 'Doğal & Sentetik Polimer Yelpazesi',
        title: 'Otomotiv ve Endüstriyel Sınıf Kauçuklar',
        subtitle: 'Güneydoğu Asya plantasyonlarından ve petrokimya tesislerinden doğrudan konteyner bazlı tedarik.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'KAUÇUK PORTFÖYÜ',
          cards: [
            { id: 'r1', title: 'Doğal Kauçuk (RSS1, RSS3, TSR20 / SMR)', desc: 'Yüksek elastikiyet, çekme mukavemeti ve düşük kül oranıyla lastik ve mekanik kauçuk standardı.' },
            { id: 'r2', title: 'Stiren Bütadien Kauçuk (SBR 1502 / 1712)', desc: 'Aşınma direnci yüksek lastik sırtı ve konveyör bant hamuru elastomeri.' },
            { id: 'r3', title: 'EPDM & Nitril Kauçuk (NBR)', desc: 'Ozon, ısı, kimyasal ve yağ direnci gerektiren sızdırmazlık profilleri.' },
            { id: 'r4', title: 'Karbon Siyahı (N220, N330, N550, N660)', desc: 'Kauçuk hamurunun mekanik takviyesi için standart ve yüksek dispersiyonlu dolgular.' }
          ]
        }
      },
      {
        id: 'sec-kaucuk-cta',
        type: 'cta',
        name: 'Kauçuk Hammadde RFQ & Hacimli Alım',
        title: 'Kauçuk Spesifikasyonunuz İçin Teklif İsteyin',
        subtitle: 'İhtiyacınız olan kauçuk sınıfı ve aylık konteyner adedini iletin; doğrudan plantasyon/fabrika çıkışlı teklifimizi iletelim.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'KAUÇUK TEKLİFİ',
          buttonLabel: 'Kauçuk RFQ Gönder'
        }
      }
    ]
  },

  // 15. YAPI MALZEMELERİ SEKTÖRÜ
  {
    id: 'page-yapi-malzemeleri-landing',
    title: 'Yapı Malzemeleri Sektörü',
    slug: '/yapi-malzemeleri',
    active: true,
    seo: {
      metaTitle: 'Yapı Malzemeleri İhracat ve Tedarik Çözümleri — EXIMERA TRADE',
      metaDescription: 'Küresel ölçekte kaba ve ince yapı malzemeleri, çelik konstrüksiyon, sandviç panel, alçıpan, seramik ve yalıtım ürünlerinin proje bazlı tedarik yönetimi.',
      metaKeywords: 'yapı malzemeleri, inşaat malzemeleri ihracatı, sandviç panel, taş yünü, alçı levha, seramik, Eximera Trade',
      canonicalUrl: 'https://eximeratrade.com/yapi-malzemeleri',
      ogTitle: 'Yapı & İnşaat Malzemeleri Tedarik Çözümleri | EXIMERA',
      ogDescription: 'CE ve DoP performans beyanlı kaba ve ince yapı malzemesi tedariği.',
      ogImage: '/images/og-construction.jpg',
      twitterCard: 'summary_large_image',
      robotsTxt: 'User-agent: *\nAllow: /yapi-malzemeleri',
      sitemapEnabled: true
    },
    updatedAt: '2026-07-28 12:00',
    sections: [
      {
        id: 'sec-yapi-hero',
        type: 'hero',
        name: 'Yapı Malzemeleri & İnşaat Hero Alanı',
        title: 'Uluslararası Projeler İçin Anahtar Teslim Yapı Malzemesi Tedariği',
        subtitle: 'CE ve EN sertifikalı sandviç panel, taş yünü yalıtım, alçı levha, inşaat çeliği ve mimari seramiklerde proje bazlı esnek lojistik.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'xl',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'İNŞAAT VE YAPI MALZEMELERİ',
          primaryBtnText: 'Proje Teklifi İsteyin',
          secondaryBtnText: 'Ürün Grupları'
        }
      },
      {
        id: 'sec-yapi-features',
        type: 'features',
        name: 'Kaba & İnce Yapı Malzemeleri Portföyü',
        title: 'Kapsamlı Şantiye ve Proje Tedarik Yelpazesi',
        subtitle: 'Büyük ölçekli konut, endüstriyel tesis ve altyapı projelerine doğrudan sevkiyat.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'YAPI ÜRÜNLERİ',
          cards: [
            { id: 'y1', title: 'Sandviç Paneller (PIR / PUR / Taş Yünü)', desc: 'Çatı ve cephe kaplamalarında yüksek yangın dayanımı ve ısı yalıtımı sağlayan paneller.' },
            { id: 'y2', title: 'Taş Yünü & Cam Yünü Yalıtım', desc: 'A1 sınıfı yanmazlık, ses ve ısı izolasyon levhaları ve şilteleri.' },
            { id: 'y3', title: 'Alçıpan & Yapı Kimyasalları', desc: 'Standart, neme ve yangına dayanıklı alçı levhalar ile seramik yapıştırıcıları.' },
            { id: 'y4', title: 'Porselen & Granit Seramik', desc: 'İç ve dış mekan zemin/duvar kaplamaları için yüksek aşınma dayanımlı karolar.' }
          ]
        }
      },
      {
        id: 'sec-yapi-cta',
        type: 'cta',
        name: 'Şantiye & Proje Tedarik Teklifi',
        title: 'İnşaat Projenizin Malzeme Listesi (BOQ) İçin Fiyat Alın',
        subtitle: 'Metraj listenizi ve şartnamenizi yükleyin; proje tedarik mühendislerimiz multimodal navlun dahil maliyet teklifinizi hazırlasın.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'PROJE BAZLI TEKLİF',
          buttonLabel: 'Yapı Malzemesi RFQ Gönder'
        }
      }
    ]
  },

  // 16. ÇİMENTO SEKTÖRÜ
  {
    id: 'page-cimento-landing',
    title: 'Çimento Sektörü',
    slug: '/cimento',
    active: true,
    seo: {
      metaTitle: 'Dökme ve Torbalı Çimento İhracat Çözümleri — EXIMERA TRADE',
      metaDescription: 'Küresel ölçekte CEM I 42.5R/52.5N, CEM II, Beyaz Çimento ve Sülfata Dayanıklı Çimento (SRC) ürünlerinin dökme gemi ve konteyner bazlı tedarik zinciri yönetimi.',
      metaKeywords: 'çimento, dökme çimento, torbalı çimento, CEM I 42.5R, CEM I 52.5N, beyaz çimento, SRC çimento, çimento ihracatı, Eximera Trade',
      canonicalUrl: 'https://eximeratrade.com/cimento',
      ogTitle: 'Çimento Tedarik & İhracat Çözümleri | EXIMERA',
      ogDescription: 'EN 197-1 tescilli yüksek mukavemetli gri ve beyaz çimento tedariği.',
      ogImage: '/images/og-cement.jpg',
      twitterCard: 'summary_large_image',
      robotsTxt: 'User-agent: *\nAllow: /cimento',
      sitemapEnabled: true
    },
    updatedAt: '2026-07-28 12:00',
    sections: [
      {
        id: 'sec-cimento-hero',
        type: 'hero',
        name: 'Dökme & Torbalı Çimento Hero Alanı',
        title: 'EN 197-1 Tescilli Dökme ve Torbalı Çimento Tedariği',
        subtitle: 'CEM I 42.5R, CEM I 52.5N, CEM II, Beyaz Çimento ve Sülfata Dayanıklı Çimento (SRC) ürünlerinde Handysize gemi ve 1.5 ton big-bag lojistiği.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'xl',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'ENDÜSTRİYEL ÇİMENTO İHRACATI',
          primaryBtnText: 'Gemi Bazlı Teklif İsteyin',
          secondaryBtnText: 'Teknik Sertifikalar'
        }
      },
      {
        id: 'sec-cimento-features',
        type: 'features',
        name: 'Çimento Sınıfları & Tipleri',
        title: 'Yüksek Basınç Dayanımlı Çimento Çeşitleri',
        subtitle: 'Köprü, baraj, yüksek katlı yapılar ve prefabrik beton sanayii için EN ve ASTM normlarında üretim.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'ÇİMENTO ÇEŞİTLERİ',
          cards: [
            { id: 'ci1', title: 'Portland Çimento (CEM I 42.5 R / N)', desc: 'Yüksek erken mukavemet, erken kalıp alma ve hazır beton santralleri için standart gri çimento.' },
            { id: 'ci2', title: 'Yüksek Mukavemetli Çimento (CEM I 52.5 N / R)', desc: 'Öngerilmeli beton, tünel, viyadük ve prefabrik yapı elemanları için ultra mukavemet.' },
            { id: 'ci3', title: 'Beyaz Portland Çimento (CEM I 52.5 R)', desc: 'Min. %85 beyazlık derecesiyle mimari beton ve prekast elemanlar için estetik çözüm.' },
            { id: 'ci4', title: 'Sülfata Dayanıklı Çimento (SRC)', desc: 'Deniz yapıları, kıyı limanları ve sülfatlı zemin temelleri için korozyon dirençli çimento.' }
          ]
        }
      },
      {
        id: 'sec-cimento-cta',
        type: 'cta',
        name: 'Çimento İhracat Teklif Formu',
        title: 'Çimento Sevkiyatınız İçin Fiyat Teklifi Alın',
        subtitle: 'Dökme gemi (bulk carrier), 1.5 ton big-bag veya 50kg kraft torba paletli sevkiyat talebinizi bildirin; liman teslimi teklifinizi sunalım.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'DÖKME ÇİMENTO ALIMI',
          buttonLabel: 'Çimento Teklifi Talep Edin'
        }
      }
    ]
  },

  // 17. MERMER SEKTÖRÜ
  {
    id: 'page-mermer-landing',
    title: 'Mermer Sektörü',
    slug: '/mermer',
    active: true,
    seo: {
      metaTitle: 'Doğal Taş ve Mermer İhracat Çözümleri — EXIMERA TRADE',
      metaDescription: 'Küresel ölçekte ham blok mermer, gangsaw plaka ve ebatlı Türk mermeri (Muğla Beyazı, Tundra Gri, Burdur Bej, Toros Siyahı) tedarik zinciri yönetimi.',
      metaKeywords: 'mermer, doğal taş, blok mermer, mermer plaka, Muğla beyazı, Tundra gri, Burdur bej, mermer ihracatı, Eximera Trade',
      canonicalUrl: 'https://eximeratrade.com/mermer',
      ogTitle: 'Doğal Taş & Mermer Tedarik Çözümleri | EXIMERA',
      ogDescription: 'Ocak çıkışlı doğrudan ham blok ve ebatlı mermer seleksiyon tedariği.',
      ogImage: '/images/og-marble.jpg',
      twitterCard: 'summary_large_image',
      robotsTxt: 'User-agent: *\nAllow: /mermer',
      sitemapEnabled: true
    },
    updatedAt: '2026-07-28 12:00',
    sections: [
      {
        id: 'sec-mermer-hero',
        type: 'hero',
        name: 'Ham Blok & Ebatlı Mermer Hero Alanı',
        title: 'Ocak Çıkışlı Ham Blok, Plaka ve Ebatlı Doğal Taş Tedariği',
        subtitle: 'Muğla Beyazı, Tundra Gri, Burdur Bej ve Toros Siyahı mermerlerinde dry-lay kuru döşeme denetimi ve ISPM-15 kasalı güvenli sevkiyat.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'xl',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'TÜRK MERMERİ VE DOĞAL TAŞ',
          primaryBtnText: 'Blok & Plaka Kataloğu',
          secondaryBtnText: 'Seleksiyon İncele'
        }
      },
      {
        id: 'sec-mermer-features',
        type: 'features',
        name: 'Öne Çıkan Mermer Çeşitleri',
        title: 'Uluslararası Mimari Projelerin Tercihi',
        subtitle: 'Kendi ocaklarımız ve sözleşmeli maden sahalarımızdan doğrudan seçilen birinci sınıf taşlar.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'MERMER KOLEKSİYONU',
          cards: [
            { id: 'mb1', title: 'Muğla Beyazı (Bianco İbiza)', desc: 'Kristalize yapısı, homojen gri damar dağılımı ve yüksek cila alma kabiliyeti.' },
            { id: 'mb2', title: 'Tundra Gri (Tundra Grey)', desc: 'Modern mimarinin vazgeçilmezi; açık ve koyu gümüş tonlarında lüks zemin kaplaması.' },
            { id: 'mb3', title: 'Burdur Bej (Crema Bella / Burdur Beige)', desc: 'Sıcak tonları, kılcal damarsız yapısı ve yüksek basınç dayanımı.' },
            { id: 'mb4', title: 'Toros Siyahı & Traverten', desc: 'Derin siyah arka plan üzerinde beyaz kalsit damarlar ve noce/klasik traverten blokları.' }
          ]
        }
      },
      {
        id: 'sec-mermer-cta',
        type: 'cta',
        name: 'Mermer Blok & Plaka Sipariş Talebi',
        title: 'Mermer Talebiniz İçin Ocak Fiyatı Alın',
        subtitle: 'Blok tonajı, plaka kalınlığı (2cm/3cm) veya özel ebatlı proje listenizi iletin; fabrika çıkışlı konteyner teklifinizi hazırlayalım.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'MERMER RFQ',
          buttonLabel: 'Mermer Teklifi İsteyin'
        }
      }
    ]
  },

  // 18. KLİNKER SEKTÖRÜ
  {
    id: 'page-klinker-landing',
    title: 'Klinker Sektörü',
    slug: '/klinker',
    active: true,
    seo: {
      metaTitle: 'Portland Çimento Klinkeri İhracat Çözümleri — EXIMERA TRADE',
      metaDescription: 'Küresel ölçekte gri Ordinary Portland Klinkeri (OPC) ve Düşük Alkali Klinker ürünlerinin Handysize/Supramax dökme gemi bazlı tedarik zinciri yönetimi.',
      metaKeywords: 'klinker, çimento klinkeri, dökme klinker, OPC klinker, düşük alkali klinker, klinker ihracatı, Eximera Trade',
      canonicalUrl: 'https://eximeratrade.com/klinker',
      ogTitle: 'Klinker Tedarik & İhracat Çözümleri | EXIMERA',
      ogDescription: 'EN 197-1 ve ASTM C150 standartlarında yüksek hidrolik modüllü çimento klinkeri tedariği.',
      ogImage: '/images/og-clinker.jpg',
      twitterCard: 'summary_large_image',
      robotsTxt: 'User-agent: *\nAllow: /klinker',
      sitemapEnabled: true
    },
    updatedAt: '2026-07-28 12:00',
    sections: [
      {
        id: 'sec-klinker-hero',
        type: 'hero',
        name: 'Ordinary Portland & Özel Klinker Hero Alanı',
        title: 'Yüksek Hidrolik Modüllü Çimento Klinkeri Tedariği',
        subtitle: 'ASTM C150 ve EN 197-1 uyumlu Ordinary Portland Çimento Klinkeri (OPC) ve Düşük Alkali Klinker ürünlerinde Handysize/Supramax dökme gemi yükleme operasyonları.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'xl',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'DÖKME KLİNKER İHRACATI',
          primaryBtnText: 'Gemi Yükleme Teklifi İsteyin',
          secondaryBtnText: 'Kimyasal Analiz Raporu'
        }
      },
      {
        id: 'sec-klinker-features',
        type: 'features',
        name: 'Klinker Tipleri & Kimyasal Bileşim',
        title: 'Yüksek Kalite Çimento Klinkeri Grupları',
        subtitle: 'Yüksek C3S ve kontrollü serbest kireç (free lime) oranıyla üstün öğütülebilirlik ve erken mukavemet.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'KLİNKER ÖZELLİKLERİ',
          cards: [
            { id: 'kl1', title: 'Gri Portland Klinkeri (Type I / II OPC)', desc: 'C3S > %55, serbest CaO < %1.5, yüksek öğütülebilirlik indeksiyle standart çimento üretimi.' },
            { id: 'kl2', title: 'Düşük Alkali Klinker (Low Alkali Clinker)', desc: 'Alkali silika reaksiyonlarını (ASR) önlemek amacıyla Na2O eşdeğeri < %0.60 kontrollü özel klinker.' },
            { id: 'kl3', title: 'Sülfata Dayanıklı Klinker (SRC)', desc: 'C3A oranı < %5 sınırında tutulmuş, agresif deniz ve zemin şartlarına mukavim klinker.' },
            { id: 'kl4', title: 'Beyaz Çimento Klinkeri', desc: 'Fe2O3 içeriği <%0.30 altında sınırlandırılmış, ultra beyaz çimento üretim ham maddesi.' }
          ]
        }
      },
      {
        id: 'sec-klinker-cta',
        type: 'cta',
        name: 'Dökme Klinker Gemi Yükleme Teklif Formu',
        title: 'Klinker Gemi Sevkiyatınız İçin Teklif Alın',
        subtitle: '25.000 – 55.000 MT gemi partileri için FOB liman yükleme veya CIF varış limanı teslim fiyatınızı uzman ekibimizden talep edin.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'KLİNKER GEMİ YÜKLEMESİ',
          buttonLabel: 'Dökme Klinker Teklifi Alın'
        }
      }
    ]
  },

  // 19. KAHVE SEKTÖRÜ
  {
    id: 'page-kahve-landing',
    title: 'Kahve & Kahve Ürünleri Sektörü',
    slug: '/kahve',
    active: true,
    seo: {
      metaTitle: 'Yeşil Kahve Çekirdeği İthalat ve Tedarik Çözümleri — EXIMERA TRADE',
      metaDescription: 'Küresel ölçekte nitelikli (specialty 84-89+ SCA) ve ticari yeşil kahve çekirdeklerinin (Arabica & Robusta) menşeinden doğrudan konteyner bazlı tedarik zinciri yönetimi.',
      metaKeywords: 'kahve, yeşil kahve, çiğ kahve çekirdeği, Arabica, Robusta, Brezilya kahvesi, Kolombiya kahvesi, specialty coffee, kahve ithalatı, Eximera Trade',
      canonicalUrl: 'https://eximeratrade.com/kahve',
      ogTitle: 'Yeşil Kahve Çekirdeği Tedarik Çözümleri | EXIMERA',
      ogDescription: 'SCA cupping protokolü tescilli yeşil kahve çekirdeği doğrudan ithalatı.',
      ogImage: '/images/og-coffee.jpg',
      twitterCard: 'summary_large_image',
      robotsTxt: 'User-agent: *\nAllow: /kahve',
      sitemapEnabled: true
    },
    updatedAt: '2026-07-28 12:00',
    sections: [
      {
        id: 'sec-kahve-hero',
        type: 'hero',
        name: 'Nitelikli Yeşil Kahve Hero Alanı',
        title: 'Doğrudan Çiftlikten & Kooperatiften Toptan Yeşil Kahve Tedariği',
        subtitle: 'SCA Cupping skoru 84-89+ specialty Arabica ve yüksek gövdeli Robusta çekirdeklerinde GrainPro korumalı 20ft FCL doğrudan ithalat çözümleri.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'xl',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'KÜRESEL YEŞİL KAHVE TEDARİK AĞI',
          primaryBtnText: 'Toptan Kahve Teklifi Alın',
          secondaryBtnText: 'Cupping & Menşei Listesi'
        }
      },
      {
        id: 'sec-kahve-features',
        type: 'features',
        name: 'Kahve Menşeleri & Çeşitler',
        title: 'Dünyanın En Seçkin Kahve Kuşağı Menşeleri',
        subtitle: 'Hasat tazeliğini koruyan GrainPro iç astarlı jüt çuvallarda sevk edilen çekirdekler.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'KAHVE MENŞELERİ',
          cards: [
            { id: 'kh1', title: 'Brezilya Cerrado & Santos (Arabica NY2)', desc: 'Çikolata, fındık notaları; düşük asidite ve dolgun gövdeyle espresso harmanlarının vazgeçilmez bazı.' },
            { id: 'kh2', title: 'Kolombiya Supremo Huila (Arabica Scr 17/18)', desc: 'Parlak narenciye asiditesi, karamel tatlılığı ve dengeli çiçeksi aroma profili.' },
            { id: 'kh3', title: 'Etiyopya Yirgacheffe & Sidamo (G1 / G2)', desc: 'Yasemin, bergamot ve yaban mersini notalarıyla zengin mikro lot specialty kahveler.' },
            { id: 'kh4', title: 'Vietnam & Uganda Robusta (Grade 1 Clean)', desc: 'Yüksek kafein, yoğun krema ve güçlü gövde sağlayan endüstriyel kavurma kaliteleri.' }
          ]
        }
      },
      {
        id: 'sec-kahve-cta',
        type: 'cta',
        name: 'Yeşil Kahve Toptan Sipariş & Numune Talep Formu',
        title: 'Kavurma Tesisiniz İçin Yeşil Kahve Teklifi Alın',
        subtitle: 'İstediğiniz menşe, elek boyutu ve çuval adedini belirtin; cupping numunesi ve doğrudan konteyner navlun teklifinizi iletelim.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'YEŞİL KAHVE RFQ',
          buttonLabel: 'Kahve Numunesi & Teklif İsteyin'
        }
      }
    ]
  },

  // 20. AKTİF KARBON SEKTÖRÜ
  {
    id: 'page-aktif-karbon-landing',
    title: 'Aktif Karbon Sektörü',
    slug: '/aktif-karbon',
    active: true,
    seo: {
      metaTitle: 'Endüstriyel Aktif Karbon Çözümleri — EXIMERA TRADE',
      metaDescription: 'Yüksek adsorpsiyon kapasiteli hindistan cevizi kabuğu, kömür ve odun bazlı granüler, pelet ve toz aktif karbon tedarik zinciri ve lojistik yönetimi.',
      metaKeywords: 'aktif karbon, activated carbon, granül aktif karbon, pelet aktif karbon, toz aktif karbon, su arıtma, gaz filtrasyonu, Eximera Trade',
      canonicalUrl: 'https://eximeratrade.com/aktif-karbon',
      ogTitle: 'Aktif Karbon Sourcing & Filtrasyon Çözümleri | EXIMERA',
      ogDescription: 'İyot sayısı 900-1100 mg/g standartlarında, ASTM/EN sertifikalı premium aktif karbon ürünleri.',
      ogImage: '/images/og-aktif-karbon.jpg',
      twitterCard: 'summary_large_image',
      robotsTxt: 'User-agent: *\nAllow: /aktif-karbon',
      sitemapEnabled: true
    },
    updatedAt: '2026-07-28 12:00',
    sections: [
      {
        id: 'sec-carbon-hero',
        type: 'hero',
        name: 'Ana Görsel (Hero) Alanı - Aktif Karbon',
        title: 'Teknik Adsorpsiyon ve Endüstriyel Filtrasyon Çözümleri',
        subtitle: 'Su arıtma, gaz saflaştırma, altın madenciliği ve gıda sanayii için yüksek iyot sayılı, düşük kül oranlı hindistan cevizi kabuğu, kömür ve odun bazlı aktif karbon tedariği.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'xl',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'ENDÜSTRİYEL AKTİF KARBON ÇÖZÜMLERİ',
          primaryBtnText: 'Teklif & Numune Talebi',
          secondaryBtnText: 'Ürün Kataloğunu İncele'
        }
      },
      {
        id: 'sec-carbon-forms',
        type: 'features',
        name: 'Aktif Karbon Fiziksel Formları & Bento Grid',
        title: 'Fiziksel Formlar & Ürün Grupları',
        subtitle: 'Uygulama alanınıza uygun mikroporöz ve mezoporöz yapılandırılmış aktif karbon çeşitleri.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'ÜRÜN GRUPLARI',
          cards: [
            { id: 'c1', title: 'Granüler Aktif Karbon (GAC)', desc: '8x30, 12x40 mesh boyutlarında sürekli sıvı/su ve hava kolonları için ideal yüksek mekanik dayanım.' },
            { id: 'c2', title: 'Pelet (Silindirik) Aktif Karbon (EAC)', desc: '3mm ve 4mm silindirik ekstrüde form; VOC giderme ve solvent geri kazanımında minimum basınç düşüşü.' },
            { id: 'c3', title: 'Toz Aktif Karbon (PAC)', desc: '200 ve 325 mesh ince partikül yapısıyla hızlı adsorpsiyon kinetiği ve atıksu şok yükleme arıtımı.' },
            { id: 'c4', title: 'Emprenye Aktif Karbon', desc: 'H2S, asit gazları ve amonyak nötralizasyonu için KOH, NaOH ve metal oksit kaplamalı özel karbonlar.' }
          ]
        }
      },
      {
        id: 'sec-carbon-apps',
        type: 'partners',
        name: 'Endüstriyel Uygulama Alanları',
        title: 'Filtrasyon ve Saflaştırma Sektörleri',
        subtitle: 'İçme suyu arıtımından kimyasal gaz yıkamaya, biyogaz desülfürizasyonundan altın liçine.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'KÜRESEL UYGULAMALAR',
          sectors: ['İçme Suyu & Atıksu Arıtımı', 'Hava & Gaz Saflaştırma', 'Altın Madenciliği (CIP/CIL)', 'Biyogaz & VOC Giderme', 'Gıda & İçecek Ağartma', 'İlaç & Kimyasal Saflaştırma']
        }
      },
      {
        id: 'sec-carbon-specs',
        type: 'timeline',
        name: 'Teknik Kalite Güvencesi & Analiz',
        title: 'Bağımsız Laboratuvar & ASTM Test Protokolü',
        subtitle: 'Her partide analiz sertifikası (CoA) ve uluslararası gözetim raporlaması.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'slide-up'
        },
        content: {
          tagline: 'KALİTE STANDARTLARI',
          steps: [
            { phase: '01', title: 'İyot Sayısı Analizi (ASTM D4607)', desc: '900 – 1150 mg/g arası mikrogözenek adsorpsiyon kapasitesi ölçümü.' },
            { phase: '02', title: 'Aşınma & Mekanik Sertlik (ASTM D3802)', desc: '%98 minimum sertlik numarası ile sıfır tozuma ve uzun yatak ömrü.' },
            { phase: '03', title: 'Kül Oranı & Nem Kontrolü (ASTM D2866)', desc: '%3 - %5 maksimum kül oranıyla yüksek saflık güvencesi.' },
            { phase: '04', title: 'Yükleme Öncesi SGS / BV Muayenesi', desc: 'Konteyner mühürleme ve bağımsız numune alma onayı.' }
          ]
        }
      },
      {
        id: 'sec-carbon-logistics',
        type: 'features',
        name: 'Ambalaj & Lojistik Çözümleri',
        title: 'Uluslararası Güvenli Sevkiyat',
        subtitle: 'Nem geçirmez özel lamine ambalaj ve multimodal konteyner lojistiği.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'surface',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'LOJİSTİK VE AMBALAJ',
          cards: [
            { id: 'l1', title: '500kg / 1000kg Big-Bag', desc: 'İç PE astarlı, neme dayanıklı UV korumalı PP dokuma büyük çuvallar.' },
            { id: 'l2', title: '25kg Kraft / PP Torba', desc: 'Paletli, shrink filmli ve çemberli pratik kullanım ambalajı.' },
            { id: 'l3', title: '20ft & 40ft FCL Konteyner', desc: 'Fümigasyonlu ahşap paletler ve doğrudan liman teslimi Incoterms opsiyonları.' }
          ]
        }
      },
      {
        id: 'sec-carbon-cta',
        type: 'cta',
        name: 'Aktif Karbon RFQ & Teklif Formu',
        title: 'Teknik Şartnamenize Uygun Teklif ve Numune Alın',
        subtitle: 'İhtiyacınız olan iyot sayısı, dane boyutu (mesh) ve tonajı belirtin; uzman mühendislerimiz 24 saat içinde teklifinizi hazırlasın.',
        hidden: false,
        style: {
          marginTop: 'none',
          marginBottom: 'none',
          paddingTop: 'lg',
          paddingBottom: 'lg',
          backgroundColor: 'neutral',
          customGradient: '',
          showOnMobile: true,
          showOnTablet: true,
          showOnDesktop: true,
          animationStyle: 'fade'
        },
        content: {
          tagline: 'HIZLI FİYAT TEKLİFİ',
          buttonLabel: 'Ücretsiz Numune & Teklif Talebi'
        }
      }
    ]
  }
];

export type PageCategory = 'all' | 'corporate' | 'landing' | 'products' | 'blog';

export interface PageCategoryInfo {
  id: PageCategory;
  name: string;
  count?: number;
}

export const PAGE_CATEGORIES: PageCategoryInfo[] = [
  { id: 'all', name: 'Tüm Sayfalar' },
  { id: 'corporate', name: '🏢 Kurumsal' },
  { id: 'landing', name: '🏭 Sektörel Landing' },
  { id: 'products', name: '📦 Ürünler & Katalog' },
  { id: 'blog', name: '📰 Blog & İçerik' }
];

export function getPageCategory(pageId: string): PageCategory {
  if (pageId.includes('-landing') || pageId.includes('tarim') || pageId.includes('metal') || pageId.includes('kimya') || pageId.includes('plastik') || pageId.includes('gubre') || pageId.includes('kaucuk') || pageId.includes('yapi') || pageId.includes('cimento') || pageId.includes('mermer') || pageId.includes('klinker') || pageId.includes('kahve') || pageId.includes('aktif-karbon')) {
    return 'landing';
  }
  if (pageId === 'page-products' || pageId === 'page-tum-sektorler') {
    return 'products';
  }
  if (pageId === 'page-blog') {
    return 'blog';
  }
  return 'corporate';
}

/**
 * Merges persisted SQLite pages with ALL_SYSTEM_PAGES so that all system pages
 * and their rich section configurations are guaranteed to be present and editable.
 */
export function mergeWithDefaultPages(savedPages: any[] | null | undefined): PageConfig[] {
  if (!savedPages || !Array.isArray(savedPages) || savedPages.length === 0) {
    return ALL_SYSTEM_PAGES;
  }

  const merged = ALL_SYSTEM_PAGES.map((defPage) => {
    const found = savedPages.find((p) => p.id === defPage.id);
    if (!found) return defPage;

    // Keep saved sections, including an intentionally empty page.
    let sections = (Array.isArray(found.sections))
      ? found.sections
      : defPage.sections;

    // Upgrade legacy cached page-home (sec-gateway-home / sec-hero-home) to the full turnkey homepage layout
    if (
      defPage.id === 'page-home' &&
      sections.some((s: any) => s.id === 'sec-gateway-home' || s.id === 'sec-hero-home')
    ) {
      sections = defPage.sections;
    }


    if (defPage.id === 'page-home') {
      sections = sections.map((section: SectionInstance) =>
        upgradeHomepageCopy(section, defPage.sections.find(item => item.id === section.id))
      );
    }

    return {
      ...defPage,
      ...found,
      title: found.title || defPage.title,
      slug: found.slug || defPage.slug,
      active: found.active !== undefined ? found.active : defPage.active,
      seo: {
        ...defPage.seo,
        ...(found.seo || {})
      },
      sections
    };
  });

  // Include any extra custom pages created by the user (excluding removed page-turnkey)
  const customPages = savedPages.filter(
    (p) =>
      p.id !== 'page-turnkey' &&
      p.slug !== '/anahtar-teslim-urun-tedarigi' &&
      !ALL_SYSTEM_PAGES.some((def) => def.id === p.id)
  );
  return [...merged, ...customPages];
}
