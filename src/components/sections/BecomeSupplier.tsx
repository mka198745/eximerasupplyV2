import { databaseState, submitToDatabase } from '../../utils/databaseState';
import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../../utils/LanguageContext';
import { cn } from '../../utils/cn';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ClipboardList, Search, FileSignature, Bell, Factory, CreditCard,
  Shield, TrendingUp, CheckCircle2, Globe, Award, Boxes, Truck, Handshake,
  ArrowRight, Check, ChevronDown, MessageSquare, Briefcase, Mail, Phone,
  User, CheckCircle, AlertTriangle
} from 'lucide-react';

export function BecomeSupplier({ mode = 'all' }: { mode?: 'header' | 'form' | 'all' }) {
  const { language } = useLanguage();
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  
  // Theme State
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [scrolled, setScrolled] = useState(false);
  const [headerConfig, setHeaderConfig] = useState<any>(() => {
    if (typeof window === 'undefined') return null;
    const saved = databaseState.getItem('wxm_header');
    return saved ? JSON.parse(saved) : null;
  });

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handleStorage = () => {
      const saved = databaseState.getItem('wxm_header');
      if (saved) setHeaderConfig(JSON.parse(saved));
    };
    window.addEventListener('storage', handleStorage);
    const interval = setInterval(handleStorage, 1000);
    return () => {
      window.removeEventListener('storage', handleStorage);
      clearInterval(interval);
    };
  }, []);

  const hasAnnouncement = !!headerConfig?.announcements?.find((a: any) => a.active);

  // Sync theme with document element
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

  // Form states
  const [formData, setFormData] = useState({
    companyName: "",
    companyType: "",
    contactName: "",
    email: "",
    phone: "",
    city: "",
    country: "",
    sector: "",
    products: "",
    capacity: "",
    experience: "",
    certifications: "",
    website: "",
    message: ""
  });
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setSubmitting(true);
    try {await submitToDatabase({formId:'form-supplier',formName:'Supplier application',data:Object.fromEntries(Object.entries(formData).map(([k,v])=>[k,String(v)]))});setIsSubmitted(true);}
    catch(error){alert(error instanceof Error ? error.message : 'Başvuru kaydedilemedi.');}
    finally{setSubmitting(false);}
  };

  const isDark = theme === 'dark';

  // Sektörler (Kp)
  const sectorsTr = ["Tekstil", "Metal", "Plastik", "Gıda", "Makine", "Elektronik", "Kimya", "Otomotiv", "İnşaat", "Tarım", "Enerji", "Savunma", "Medikal", "Ambalaj", "Mobilya", "Seramik"];
  const sectorsEn = ["Textile", "Metal", "Plastic", "Food", "Machinery", "Electronics", "Chemicals", "Automotive", "Construction", "Agriculture", "Energy", "Defense", "Medical", "Packaging", "Furniture", "Ceramics"];
  const sectorsList = language === 'tr' ? sectorsTr : sectorsEn;

  // Nasıl Çalışır? (I3)
  const steps = [
    {
      icon: ClipboardList,
      title: language === 'tr' ? "Başvuru Yapın" : "Apply Online",
      desc: language === 'tr' 
        ? "Online başvuru formunu doldurun, firmanızı ve üretim kapasitenizi tanıtın."
        : "Fill out the online application form, introducing your company and production capabilities.",
      color: "from-violet-500 to-purple-600"
    },
    {
      icon: Search,
      title: language === 'tr' ? "Değerlendirme" : "Evaluation",
      desc: language === 'tr'
        ? "Uzman ekibimiz firmanızı değerlendirir, gerekli doğrulama süreçlerini tamamlar."
        : "Our expert team evaluates your company and completes the necessary verification processes.",
      color: "from-blue-500 to-cyan-500"
    },
    {
      icon: FileSignature,
      title: language === 'tr' ? "Anlaşma" : "Agreement",
      desc: language === 'tr'
        ? "Tedarikçi anlaşması imzalanır, sisteme kayıt yapılır ve iş ortaklığı başlar."
        : "The supplier partnership agreement is signed, registration is finalized, and collaboration begins.",
      color: "from-primary-500 to-indigo-500"
    },
    {
      icon: Bell,
      title: language === 'tr' ? "Sipariş Onayı" : "Order Confirmation",
      desc: language === 'tr'
        ? "Kalite onayı tamamlanan ürünleriniz ve onaylanan fiyat teklifiniz için sipariş süreci başlatılır."
        : "The order process is initiated for your products that have received quality approval and your approved price quote.",
      color: "from-emerald-500 to-green-500"
    },
    {
      icon: Factory,
      title: language === 'tr' ? "Üretin ve Teslim Edin" : "Produce & Deliver",
      desc: language === 'tr'
        ? "Ürünlerinizi kalite standartlarımıza uygun şekilde üretin ve belirlenen şartlara göre teslim edin."
        : "Manufacture your products in accordance with our quality standards and deliver according to agreed terms.",
      color: "from-orange-500 to-amber-500"
    },
    {
      icon: CreditCard,
      title: language === 'tr' ? "Ödeme ve Yeni Siparişler" : "Payment & New Orders",
      desc: language === 'tr'
        ? "Teslimat sonrası ödemenizi alın, uzun vadeli iş ortaklığımızı sürdürün."
        : "Receive payment after delivery and maintain our long-term business partnership.",
      color: "from-rose-500 to-pink-500"
    }
  ];

  // Neden Biz / Tedarikçi Avantajları (eT)
  const advantages = [
    {
      icon: Shield,
      title: language === 'tr' ? "Garantili Ödeme" : "Guaranteed Payments",
      desc: language === 'tr' 
        ? "Teslimat sonrası anlaşma koşullarına uygun, zamanında ve güvenli ödeme garantisi."
        : "Timely and 100% secure payment protection aligned with the contract terms after shipping."
    },
    {
      icon: TrendingUp,
      title: language === 'tr' ? "Düzenli Sipariş Hacmi" : "Regular Order Volumes",
      desc: language === 'tr'
        ? "Geniş alıcı ağımız sayesinde sürekli ve düzenli sipariş akışı sağlayın."
        : "Secure steady, recurring manufacturing pipelines through our expansive enterprise buyer community."
    },
    {
      icon: CheckCircle2,
      title: language === 'tr' ? "Risk Minimizasyonu" : "Risk Mitigation",
      desc: language === 'tr'
        ? "Ödeme riski, lojistik sorunlar ve gümrük süreçleri tamamen bizim sorumluluğumuzda."
        : "All trade financing, border delays, payment defaults, and logistics hurdles are managed by us."
    },
    {
      icon: Globe,
      title: language === 'tr' ? "Sürekli Satın Alma Fırsatı" : "Continuous Purchasing Opportunity",
      desc: language === 'tr'
        ? "Çözüm ortağı olduğumuz firmalar için alımlarımız için Kalite standartlarımızı karşılayan ürünlerinize düzenli alım gerçekleştiriyoruz"
        : "We regularly purchase products that meet our quality standards for our partner companies."
    },
    {
      icon: Handshake,
      title: language === 'tr' ? "7/24 Destek" : "7/24 Dedicated Support",
      desc: language === 'tr'
        ? "Özel tedarikçi destek hattı ile her zaman yanınızdayız. Sorunlarınız hızla çözülür."
        : "A dedicated operations desk keeps you covered round-the-clock to handle issues fast."
    },
    {
      icon: Award,
      title: language === 'tr' ? "Hızlı Süreç Yönetimi" : "Rapid Process Execution",
      desc: language === 'tr'
        ? "Dijital altyapımız sayesinde tüm süreçler hızlı ve şeffaf şekilde yürütülür."
        : "Smarter digital orchestration ensures all transaction stages are agile and clear."
    },
    {
      icon: Boxes,
      title: language === 'tr' ? "Büyüme Fırsatı" : "Growth Opportunities",
      desc: language === 'tr'
        ? "Performansınıza göre artan sipariş hacmi ve uzun vadeli iş ortaklığı imkânı."
        : "Unlock expanding order sheets and strategic multi-year relationships as an elite supplier."
    },
    {
      icon: Truck,
      title: language === 'tr' ? "Profesyonel Ekip" : "Expert Team Support",
      desc: language === 'tr'
        ? "Satınalma, kalite kontrol ve lojistik alanında uzman ekip desteği."
        : "Assistance from global category directors, certified quality auditors, and logistics experts."
    }
  ];

  // Kapsamlı Hizmetler (nT)
  const services = [
    {
      icon: ClipboardList,
      title: language === 'tr' ? "Satınalma Yönetimi" : "Purchasing Management",
      desc: language === 'tr'
        ? "Alıcı firma talepleri doğrultusunda teklif toplama, müzakere ve sipariş süreçlerinin profesyonel yönetimi."
        : "Professional procurement management from RFQ collecting to target price alignment and orders execution.",
      img: "https://images.pexels.com/photos/4483860/pexels-photo-4483860.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"
    },
    {
      icon: Search,
      title: language === 'tr' ? "Kalite Kontrol" : "Quality Assurance",
      desc: language === 'tr'
        ? "Üretim aşamasında yerinde kalite kontrol denetimleri. Uluslararası standartlara uygunluk testi."
        : "Rigorous on-site quality control inspections and laboratory testing during and after manufacturing.",
      img: "https://images.pexels.com/photos/35383622/pexels-photo-35383622.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"
    },
    {
      icon: Shield,
      title: language === 'tr' ? "Bağımsız Gözetim" : "Independent Inspection",
      desc: language === 'tr'
        ? "Yükleme aşamasında bağımsız gözetim hizmeti ile ürün kalitesi ve miktarının doğrulanması."
        : "Accredited surveyors verify and certify physical cargo condition, quantities, and barcode protocols.",
      img: "https://images.pexels.com/photos/1797428/pexels-photo-1797428.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"
    },
    {
      icon: Award,
      title: language === 'tr' ? "Sigorta İşlemleri" : "Cargo Insurance",
      desc: language === 'tr'
        ? "Yüklerin kapsamlı sigortalanması. Olası risklere karşı tam koruma ve güvence sağlanması."
        : "Comprehensive marine and overland transport insurance guaranteeing recovery from loss or damage.",
      img: "https://images.pexels.com/photos/30115463/pexels-photo-30115463.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"
    },
    {
      icon: Truck,
      title: language === 'tr' ? "Yükleme & Lojistik" : "Global Logistics Setup",
      desc: language === 'tr'
        ? "Konteyner organizasyonu, yükleme planlaması ve uluslararası lojistik operasyonlarının koordinasyonu."
        : "Container bookings, sea freight stuffing, multimodal routes design, and precise harbor coordination.",
      img: "https://images.pexels.com/photos/15346128/pexels-photo-15346128.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"
    },
    {
      icon: FileSignature,
      title: language === 'tr' ? "Gümrükleme" : "Customs Brockering",
      desc: language === 'tr'
        ? "İthalat ve ihracat gümrük işlemlerinin eksiksiz yürütülmesi. Mevzuata tam uyumluluk."
        : "Impeccable trade documentation filing, tariff checks, and swift custom clearance globally.",
      img: "https://images.pexels.com/photos/236698/pexels-photo-236698.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"
    },
    {
      icon: Globe,
      title: language === 'tr' ? "Forwarder Hizmetleri" : "Forwarder Services",
      desc: language === 'tr'
        ? "Deniz, hava ve kara yolu ile uluslararası taşımacılık organizasyonu ve navlun yönetimi."
        : "Intermodal transport arrangements across ocean, air, and trucks with active freight tracking features.",
      img: "https://images.pexels.com/photos/16760033/pexels-photo-16760033.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"
    },
    {
      icon: Factory,
      title: language === 'tr' ? "İç Nakliye" : "Inland Trucking",
      desc: language === 'tr'
        ? "Yurtiçi dağıtım ve son teslimat noktasına kadar güvenli iç nakliye hizmetleri."
        : "Secure domestic container distribution from manufacturing yards straight to end delivery ports.",
      img: "https://images.pexels.com/photos/4483775/pexels-photo-4483775.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=627&w=1200"
    }
  ];

  // Sayılar (lT)
  const stats = [
    { value: 500, suffix: "+", label: language === 'tr' ? "Onaylı Tedarikçi" : "Approved Suppliers", prefix: "" },
    { value: 45, suffix: "+", label: language === 'tr' ? "Ülkede Faaliyet" : "Active Countries", prefix: "" },
    { value: 10000, suffix: "+", label: language === 'tr' ? "Tamamlanan Sipariş" : "Completed Orders", prefix: "" },
    { value: 98, suffix: "%", label: language === 'tr' ? "Müşteri Memnuniyeti" : "Customer Satisfaction", prefix: "" },
    { value: 250, suffix: "M+", label: language === 'tr' ? "Yıllık İşlem Hacmi" : "Annual Trade Volume", prefix: "$" },
    { value: 10, suffix: "+", label: language === 'tr' ? "Yıl Sektör Deneyimi" : "Years of Experience", prefix: "" }
  ];

  // Süreç / Operasyon Adımları (oT)
  const timelinePhases = [
    {
      phase: language === 'tr' ? "Faz 1" : "Phase 1",
      title: language === 'tr' ? "Satınalma & Tedarik" : "Sourcing & Procurement",
      items: language === 'tr' ? [
        "Alıcı firma talep ve teknik şartnameleri alınır",
        "Doğrulanmış tedarikçi havuzundan eşleştirme yapılır",
        "Fiyat müzakereleri ve sipariş onay süreçleri yürütülür",
        "Sipariş sözleşmesi hazırlanır ve imzalanır"
      ] : [
        "Client requirements and technical specifications are compiled",
        "Best match algorithms match verified suppliers seamlessly",
        "Negotiations are conducted for absolute price efficiency",
        "The supply agreement is prepared, synchronized, and executed"
      ]
    },
    {
      phase: language === 'tr' ? "Faz 2" : "Phase 2",
      title: language === 'tr' ? "Üretim & Kalite Kontrol" : "Manufacturing & QC",
      items: language === 'tr' ? [
        "Üretim sürecinin takibi ve raporlanması",
        "Ara kalite kontrol denetimleri gerçekleştirilir",
        "Final kalite kontrol ve uygunluk testleri yapılır",
        "Bağımsız gözetim raporları hazırlanır"
      ] : [
        "Continuous tracking and reporting of physical production progress",
        "On-site mid-production inspections assess correct tolerances",
        "Final pre-shipment quality and certification checks applied",
        "Independent inspection reports are finalized and released"
      ]
    },
    {
      phase: language === 'tr' ? "Faz 3" : "Phase 3",
      title: language === 'tr' ? "Lojistik & Gümrükleme" : "Logistics & Clearance",
      items: language === 'tr' ? [
        "Yük sigortası ve paketleme kontrolü",
        "Konteyner yükleme ve sevkiyat organizasyonu",
        "İhracat ve ithalat gümrük işlemleri",
        "Forwarder koordinasyonu ve navlun yönetimi"
      ] : [
        "Cargo insurance placement and strict export packing validation",
        "Container booking and precise load planning optimization",
        "Execution of export/import customs filings at bilateral borders",
        "Direct freight tracking and forwarder dispatch supervision"
      ]
    },
    {
      phase: language === 'tr' ? "Faz 4" : "Phase 4",
      title: language === 'tr' ? "Teslimat & Ciro" : "Delivery & Settlement",
      items: language === 'tr' ? [
        "İç nakliye ve dağıtım organizasyonu",
        "Malların alıcı firmaya ciro edilmesi",
        "Teslimat belgelerinin düzenlenmesi",
        "Ödeme süreçlerinin tamamlanması"
      ] : [
        "Inland transport and delivery from entry hubs to warehouse doors",
        "Endorsement and legal handover of cargo titles to the buyer",
        "Clear collation of final delivery and release certificates",
        "Secure automatic release of funds and trade closure"
      ]
    }
  ];

  // Yorumlar (cT)
  const testimonials = [
    {
      name: "Ahmet Yılmaz",
      role: language === 'tr' ? "Genel Müdür" : "Managing Director",
      company: "Yılmaz Tekstil A.Ş.",
      text: language === 'tr' 
        ? "Tedarikçi ağına katıldıktan sonra ihracat hacmimiz %40 arttı. Süreç yönetimi ve ödeme güvencesi bizim için büyük bir avantaj."
        : "Our export sheet grew by 40% after joining their database. Integrated logistical administration and secure payment lines are a massive plus.",
      rating: 5,
      avatar: "👨‍💼"
    },
    {
      name: "Fatma Demir",
      role: language === 'tr' ? "Satış Direktörü" : "Sales Director",
      company: "Demir Metal Sanayi",
      text: language === 'tr'
        ? "Profesyonel ekip ve şeffaf süreç yönetimi sayesinde tüm enerjimizi üretime harcıyoruz. Lojistik ve gümrük derdi kalmadı."
        : "Thanks to their specialized coordinators and clear transaction flows, we focus entirely on production. Shipping and borders are not an issue.",
      rating: 5,
      avatar: "👩‍💼"
    },
    {
      name: "Mehmet Kaya",
      role: language === 'tr' ? "Fabrika Müdürü" : "Factory Manager",
      company: "Kaya Plastik Ltd.",
      text: language === 'tr'
        ? "Düzenli sipariş akışı ve zamanında ödeme garantisi ile kapasite planlamam çok kolaylaştı. Harika bir iş ortaklığı."
        : "Consistent purchase requests coupled with prompt payment protection made material planning simple. Real elite partnership.",
      rating: 5,
      avatar: "👨‍🔧"
    },
    {
      name: "Ayşe Çelik",
      role: language === 'tr' ? "Kurucu Ortak" : "Co-Founder",
      company: "Çelik Gıda San.",
      text: language === 'tr'
        ? "Kalite kontrol süreçleri sayesinde ürünlerimizin standartları yükseldi. Uluslararası pazara erişmemizde büyük katkıları oldu."
        : "Strict quality checkpoints substantially upgraded our manufacturing standard. This played a key role in entering global markets.",
      rating: 5,
      avatar: "👩‍🍳"
    }
  ];

  // SSS (dT)
  const faqs = [
    {
      q: language === 'tr' ? "Tedarikçi başvurusu için hangi belgeler gerekli?" : "What documents are required for application?",
      a: language === 'tr' 
        ? "Ticaret sicil gazetesi, vergi levhası, kapasite raporu (varsa), ISO veya kalite sertifikaları, firma tanıtım dosyası ve son 2 yılın ciro bilgisi başvuru için gereken temel belgelerdir."
        : "Standard incorporation acts, corporate tax certificates, capacity audits, ISO certifications, company catalogs, and recent revenue stats are the primary items requested."
    },
    {
      q: language === 'tr' ? "Başvuru değerlendirme süreci ne kadar sürer?" : "How long does the approval process take?",
      a: language === 'tr'
        ? "Başvurunuz alındıktan sonra ön değerlendirme 3-5 iş günü içinde tamamlanır. Yerinde denetim gerekiyorsa süreç 2-3 hafta uzayabilir. Onay sonrası hemen sisteme dahil olursunuz."
        : "The preliminary evaluation is handled within 3-5 working days. If an on-site physical factory inspection is necessary, it can add 2-3 weeks. You are logged on soon after."
    },
    {
      q: language === 'tr' ? "Ödeme koşulları nasıl belirlenir?" : "How are payment protocols structured?",
      a: language === 'tr'
        ? "Ödeme koşulları her sipariş için ayrı belirlenir. Genel olarak peşin, vadeli veya akreditifli ödeme seçenekleri sunulmaktadır. Ödeme güvencesi şirketimiz tarafından sağlanır."
        : "Payment terms are customized on an order-by-order basis. Choices include advance wire setups, bank drafts, collection drafts, and trade credit lines secured directly by EXIMERA."
    },
    {
      q: language === 'tr' ? "Hangi sektörlerden tedarikçi kabul ediyorsunuz?" : "Which manufacturing categories do you accept?",
      a: language === 'tr'
        ? "Tekstil, metal, plastik, gıda, makine, elektrik-elektronik, kimya, inşaat malzemeleri ve daha birçok sektörden tedarikçi başvurusu kabul ediyoruz. Hizmet sağlayıcılar da başvurabilir."
        : "We accept applications in heavy metallurgy, plastics, food processing, machinery assembly, medical products, textiles, raw construction materials, and chemistry. Supply-chain logistics firms may also apply."
    },
    {
      q: language === 'tr' ? "Minimum üretim kapasitesi şartı var mı?" : "Is there a minimum factory capacity prerequisite?",
      a: language === 'tr'
        ? "Her sektör ve ürün grubu için farklı kapasite beklentilerimiz olabilir. Küçük ölçekli üreticiler de değerlendirmeye alınır. Önemli olan kalite standartlarına uygunluktur."
        : "Capacity expectations fluctuate per industrial segment. Highly efficient local niche factories receive due assessment. Standard and consistency of quality is what matters most."
    },
    {
      q: language === 'tr' ? "Kalite kontrol sürecinde ne bekleniyor?" : "What is expected in the quality control phase?",
      a: language === 'tr'
        ? "Uluslararası standartlara uygun üretim yapmanız beklenir. Bağımsız kalite kontrol ekiplerimiz üretim aşamasında ve yükleme öncesi denetimler gerçekleştirir."
        : "We demand absolute consistency against approved drawings and standards. Our field auditors initiate random inspections on the production floor and inspect loading setups."
    },
    {
      q: language === 'tr' ? "Lojistik süreçler tamamen size mi ait?" : "Is cargo outbound logistics fully handled by you?",
      a: language === 'tr'
        ? "Evet, paketleme sonrası yükleme, nakliye, gümrükleme, sigorta ve iç dağıtım dahil tüm lojistik süreçler tarafımızdan yönetilir."
        : "Yes, from the minute cargo exits your facility gates, we administrate booking structures, customs filing, export clearance, ocean legs, insurance, and inland trucking."
    },
    {
      q: language === 'tr' ? "Tedarikçi ağından çıkış prosedürü nedir?" : "What is the procedure for exit from the partner network?",
      a: language === 'tr'
        ? "Aktif siparişler tamamlandıktan sonra karşılıklı fesih ile anlaşma sonlandırılabilir. Herhangi bir zorunlu süre taahhüdü yoktur."
        : "Suppliers can exit the network organically by mutual release once all open contracts and orders are completely delivered. No lock-in penalties apply."
    }
  ];

  return (
    <div className={cn(
      "transition-colors duration-500 font-sans",
      hasAnnouncement
        ? "pt-[7.5rem] lg:pt-[10rem]"
        : "pt-[5.25rem] lg:pt-[7.75rem]",
      isDark ? "bg-[#0b0f19] text-white" : "bg-[#f8fafc] text-slate-900"
    )}>
      
      {/* 1. HERO SECTION */}
      {mode !== 'form' && (
      <section className="relative min-h-[90vh] flex items-center justify-center overflow-hidden py-24 md:py-32">
        <div className="absolute inset-0 pointer-events-none">
          <div className={cn("absolute inset-0 transition-opacity duration-500", isDark ? "grid-bg-dark opacity-40" : "grid-bg-light opacity-60")} />
          
          {/* Animated decorative orbs */}
          <motion.div 
            animate={{ scale: [1, 1.25, 1], opacity: [0.15, 0.25, 0.15] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
            className={cn("absolute top-1/4 -left-32 w-[500px] h-[500px] rounded-full blur-[130px]", isDark ? "bg-blue-600/20" : "bg-blue-400/10")} 
          />
          <motion.div 
            animate={{ scale: [1, 1.3, 1], opacity: [0.1, 0.2, 0.1] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut", delay: 2 }}
            className={cn("absolute bottom-1/4 -right-32 w-[500px] h-[500px] rounded-full blur-[130px]", isDark ? "bg-orange-500/15" : "bg-orange-400/10")} 
          />
          
          {/* Drifting floaters */}
          <motion.div 
            animate={{ y: [-15, 15, -15], rotate: [0, 180, 360] }}
            transition={{ duration: 15, repeat: Infinity, ease: "linear" }}
            className={cn("absolute top-24 right-[12%] w-16 h-16 border rounded-2xl", isDark ? "border-blue-500/10 bg-blue-500/5" : "border-blue-200 bg-blue-50/20")} 
          />
          <motion.div 
            animate={{ y: [15, -15, 15], rotate: [360, 180, 0] }}
            transition={{ duration: 11, repeat: Infinity, ease: "linear" }}
            className={cn("absolute bottom-24 left-[8%] w-12 h-12 border rounded-full", isDark ? "border-orange-500/10 bg-orange-500/5" : "border-orange-200 bg-orange-50/20")} 
          />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className={cn("inline-flex items-center gap-2.5 px-4.5 py-2 rounded-full border mb-8 select-none shadow-sm", 
              isDark ? "border-blue-500/20 bg-blue-500/10 text-blue-300" : "border-blue-200 bg-blue-50 text-blue-700"
            )}
          >
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-xs sm:text-sm font-semibold tracking-wide uppercase">
              {language === 'tr' ? "Tedarikçi Başvuruları Açık" : "Supplier Onboarding Active"}
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.4 }}
            className={cn("font-extrabold text-4xl sm:text-6xl md:text-7xl leading-[1.08] tracking-tight mb-8", isDark ? "text-white" : "text-slate-900")}
          >
            {language === 'tr' ? (
              <>
                Üretin,<br />
                <span className="bg-gradient-to-r from-blue-400 via-sky-400 to-orange-500 bg-clip-text text-transparent">Güvenle Bize Satın</span>
              </>
            ) : (
              <>
                Produce,<br />
                <span className="bg-gradient-to-r from-blue-400 via-sky-400 to-orange-500 bg-clip-text text-transparent">Sell to Us Safely</span>
              </>
            )}
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.6 }}
            className={cn("max-w-3xl mx-auto text-base sm:text-xl leading-relaxed mb-12", isDark ? "text-slate-400" : "text-slate-600")}
          >
            {language === 'tr' 
              ? "Kalite standartlarımızı karşılayan ürünlerinizi düzenli olarak satın alıyoruz. Siz üretime odaklanın, güvenilir bir alıcıyla uzun vadeli iş ortaklığı kurun."
              : "We regularly purchase products that meet our quality standards. Focus on production and build a long-term partnership with a trusted buyer."
            }
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 35 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.8 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-5"
          >
            <a 
              href="#basvuru" 
              className={cn("w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4.5 rounded-2xl font-bold text-base transition-all duration-300 shadow-xl",
                "bg-orange-600 hover:bg-orange-500 text-white cursor-pointer active:scale-98 shadow-orange-600/20"
              )}
            >
              {language === 'tr' ? "Tedarikçi Başvurusu Yap" : "Become Our Supplier"}
              <ArrowRight className="w-5 h-5" />
            </a>
            <a 
              href="#nasil-calisir"
              className={cn("w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4.5 rounded-2xl font-semibold text-base transition-all duration-300 border",
                isDark 
                  ? "border-white/10 bg-white/5 text-white hover:bg-white/10 hover:border-white/20" 
                  : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
              )}
            >
              {language === 'tr' ? "Daha Fazla Bilgi" : "How It Works"}
            </a>
          </motion.div>
        </div>
      </section>
      )}

      {mode !== 'form' && (
      <>
      {/* 2. AUTO-SCROLLING SECTORS MARQUEE */}
      <section className={cn("relative py-12 overflow-hidden border-y transition-colors duration-500", 
        isDark ? "bg-[#0c111e]/60 border-white/5" : "bg-slate-50 border-slate-200"
      )}>
        <div className="max-w-7xl mx-auto px-4 text-center mb-6">
          <p className={cn("text-xs sm:text-sm font-semibold uppercase tracking-widest", isDark ? "text-slate-500" : "text-slate-400")}>
            {language === 'tr' ? "Tedarikçi Kabul Ettiğimiz Başlıca Sektörler" : "Key Industries Enrolled in Sourcing Channels"}
          </p>
        </div>
        <div className="relative w-full flex items-center">
          {/* Masking gradients */}
          <div className={cn("absolute left-0 top-0 bottom-0 w-24 sm:w-48 bg-gradient-to-r z-10 pointer-events-none", isDark ? "from-[#0b0f19] to-transparent" : "from-[#f8fafc] to-transparent")} />
          <div className={cn("absolute right-0 top-0 bottom-0 w-24 sm:w-48 bg-gradient-to-l z-10 pointer-events-none", isDark ? "from-[#0b0f19] to-transparent" : "from-[#f8fafc] to-transparent")} />
          
          <div className="w-full flex overflow-hidden">
            <div className="flex animate-marquee whitespace-nowrap gap-4 py-2">
              {[...sectorsList, ...sectorsList, ...sectorsList].map((sector, index) => (
                <div 
                  key={index}
                  className={cn("inline-flex items-center px-6 py-3.5 rounded-2xl border text-sm font-medium transition-all duration-300",
                    isDark 
                      ? "bg-white/[0.02] border-white/[0.05] text-slate-300 hover:text-blue-400 hover:border-blue-500/20 hover:bg-white/[0.04]" 
                      : "bg-white border-slate-200 text-slate-600 hover:text-blue-600 hover:border-blue-400 hover:bg-blue-50/50 shadow-sm"
                  )}
                >
                  {sector}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. NASIL ÇALIŞIR? */}
      <section id="nasil-calisir" className="py-24 md:py-32 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-20">
            <span className={cn("inline-block px-4 py-1.5 rounded-full border text-xs sm:text-sm font-semibold tracking-wide uppercase mb-4",
              isDark ? "bg-blue-500/10 border-blue-500/20 text-blue-400" : "bg-blue-50 border-blue-200 text-blue-700"
            )}>
              {language === 'tr' ? "Süreç Adımları" : "Onboarding Pipeline"}
            </span>
            <h2 className={cn("font-bold text-3xl sm:text-5xl tracking-tight mb-4", isDark ? "text-white" : "text-slate-900")}>
              {language === 'tr' ? "Ürün " : "Our Purchasing "}
              <span className="bg-gradient-to-r from-blue-400 to-sky-400 bg-clip-text text-transparent">
                {language === 'tr' ? "Alım Sürecimiz" : "Process"}
              </span>
            </h2>
            <p className={cn("max-w-2xl mx-auto text-base sm:text-lg", isDark ? "text-slate-400" : "text-slate-500")}>
              {language === 'tr'
                ? "Kalite standartlarımızı karşılayın, 6 adımda uzun vadeli ticari iş ortaklığımızı başlatalım."
                : "Meet our quality standards and launch our long-term commercial partnership in 6 simple steps."
              }
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {steps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div key={idx} className="group relative h-full">
                  <div className={cn("relative h-full p-8 rounded-2xl border transition-all duration-300",
                    isDark 
                      ? "bg-white/[0.02] border-white/[0.05] hover:border-blue-500/20 hover:bg-white/[0.04]" 
                      : "bg-white border-slate-200 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-100/50 shadow-sm"
                  )}>
                    {/* Floating background count badge */}
                    <span className={cn("absolute top-4 right-6 text-5xl sm:text-6xl font-extrabold select-none opacity-5 transition-opacity group-hover:opacity-10", isDark ? "text-white" : "text-slate-900")}>
                      {String(idx + 1).padStart(2, '0')}
                    </span>

                    <div className={cn("w-12 h-12 rounded-xl bg-gradient-to-br flex items-center justify-center mb-6 shadow-md shadow-blue-500/5", step.color)}>
                      <Icon className="w-5 h-5 text-white" />
                    </div>

                    <h3 className={cn("font-bold text-lg sm:text-xl mb-3", isDark ? "text-white" : "text-slate-900")}>
                      {step.title}
                    </h3>
                    <p className={cn("text-sm sm:text-base leading-relaxed", isDark ? "text-slate-400" : "text-slate-500")}>
                      {step.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. TEDARİKÇİ AVANTAJLARI */}
      <section id="avantajlar" className={cn("py-24 md:py-32 relative overflow-hidden transition-colors duration-500 border-y",
        isDark ? "bg-[#0b0e17] border-white/5" : "bg-gradient-to-b from-slate-50 to-white border-slate-200"
      )}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-20">
            <span className={cn("inline-block px-4 py-1.5 rounded-full border text-xs sm:text-sm font-semibold tracking-wide uppercase mb-4",
              isDark ? "bg-orange-500/10 border-orange-500/20 text-orange-400" : "bg-orange-50 border-orange-200 text-orange-700"
            )}>
              {language === 'tr' ? "Neden Biz?" : "Why Choose Us?"}
            </span>
            <h2 className={cn("font-bold text-3xl sm:text-5xl tracking-tight mb-4", isDark ? "text-white" : "text-slate-900")}>
              {language === 'tr' ? "Tedarikçi " : "Supplier "}
              <span className="bg-gradient-to-r from-orange-500 to-amber-500 bg-clip-text text-transparent">
                {language === 'tr' ? "Avantajları" : "Benefits"}
              </span>
            </h2>
            <p className={cn("max-w-2xl mx-auto text-base sm:text-lg", isDark ? "text-slate-400" : "text-slate-500")}>
              {language === 'tr'
                ? "İş ortağımız olan tedarikçiler düzenli sipariş, güvenli ödeme ve profesyonel süreç yönetiminin tüm avantajlarından faydalanır."
                : "Benefit from continuous trade, zero-default banking arrangements, and end-to-end logistical facilitation."
              }
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {advantages.map((adv, idx) => {
              const Icon = adv.icon;
              return (
                <div key={idx} className="group relative">
                  <div className={cn("h-full p-6 sm:p-8 rounded-2xl border transition-all duration-300",
                    isDark 
                      ? "bg-white/[0.02] border-white/[0.05] hover:border-orange-500/20 hover:bg-white/[0.03]" 
                      : "bg-white border-slate-250 hover:border-orange-200 hover:shadow-xl hover:shadow-orange-100/30 shadow-sm"
                  )}>
                    <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center mb-6 transition-transform duration-300 group-hover:scale-105", 
                      isDark ? "bg-orange-500/10 text-orange-400" : "bg-orange-50 text-orange-600"
                    )}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className={cn("font-bold text-base sm:text-lg mb-3", isDark ? "text-white" : "text-slate-800")}>
                      {adv.title}
                    </h3>
                    <p className={cn("text-xs sm:text-sm leading-relaxed", isDark ? "text-slate-400" : "text-slate-500")}>
                      {adv.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 5. KAPSAMLI HİZMETLERİMİZ */}
      <section id="hizmetler" className="py-24 md:py-32 relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-20">
            <span className={cn("inline-block px-4 py-1.5 rounded-full border text-xs sm:text-sm font-semibold tracking-wide uppercase mb-4",
              isDark ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-emerald-50 border-emerald-200 text-emerald-700"
            )}>
              {language === 'tr' ? "Kapsamlı Hizmetler" : "End-to-End Capabilities"}
            </span>
            <h2 className={cn("font-bold text-3xl sm:text-5xl tracking-tight mb-4", isDark ? "text-white" : "text-slate-900")}>
              {language === 'tr' ? "Uçtan Uca " : "Sourcing & "}
              <span className="bg-gradient-to-r from-emerald-400 to-teal-500 bg-clip-text text-transparent">
                {language === 'tr' ? "Süreç Yönetimi" : "Operations"}
              </span>
            </h2>
            <p className={cn("max-w-2xl mx-auto text-base sm:text-lg", isDark ? "text-slate-400" : "text-slate-500")}>
              {language === 'tr'
                ? "Sipariş anından teslimat noktasına kadar tüm süreçler profesyonel ekibimiz tarafından yönetilir."
                : "Every variable from specifications audit to final-mile delivery belongs to our balance sheet."
              }
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {services.map((service, idx) => {
              const Icon = service.icon;
              return (
                <div key={idx} className={cn("group overflow-hidden rounded-2xl border transition-all duration-300 flex flex-col h-full bg-slate-900/50 shadow-sm hover:shadow-lg", 
                  isDark 
                    ? "bg-white/[0.015] border-white/[0.05] hover:border-emerald-500/20" 
                    : "bg-white border-slate-200 hover:border-emerald-250 shadow-sm"
                )}>
                  <div className="relative h-48 w-full overflow-hidden">
                    <img 
                      src={service.img} 
                      alt={service.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 to-transparent" />
                    <div className="absolute bottom-4 left-4 flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center shadow-md">
                        <Icon className="w-4 h-4 text-white" />
                      </div>
                      <span className="text-sm font-bold text-white tracking-wide">{service.title}</span>
                    </div>
                  </div>
                  <div className="p-5 flex-grow flex flex-col justify-between">
                    <p className={cn("text-xs sm:text-sm leading-relaxed", isDark ? "text-slate-400" : "text-slate-600")}>
                      {service.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. SAYILARLA BİZ (STATS COUNTER) */}
      <section className="relative py-20 bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-600 overflow-hidden shadow-xl select-none">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml,%3Csvg%20width%3D%2260%22%20height%3D%2260%22%20viewBox%3D%220%200%2060%2060%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cg%20fill%3D%22none%22%20fill-rule%3D%22evenodd%22%3E%3Cg%20fill%3D%22%23ffffff%22%20fill-opacity%3D%220.05%22%3E%3Cpath%20d%3D%22M36%2034v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6%2034v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6%204V0H4v4H0v2h4v4h2V6h4V4H6z%22%2F%3E%3C%2Fg%3E%3C%2Fg%3E%3C%2Fsvg%3E')] opacity-30" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-8 text-center text-white">
            {stats.map((stat, idx) => (
              <div key={idx} className="space-y-1 sm:space-y-2">
                <div className="font-extrabold text-3xl sm:text-5xl leading-none">
                  {stat.prefix}{stat.value}{stat.suffix}
                </div>
                <div className="text-blue-100/70 text-xs sm:text-sm font-semibold uppercase tracking-wider">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. DETAYLI TEDARİK PAZARLAMA SÜRECİ (TIMELINE WITH Faz 1 - Faz 4) */}
      <section id="surec" className={cn("py-24 md:py-32 relative overflow-hidden transition-colors duration-500 border-t",
        isDark ? "bg-[#0b0f19] border-white/5" : "bg-slate-50 border-slate-200"
      )}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-20">
            <span className={cn("inline-block px-4 py-1.5 rounded-full border text-xs sm:text-sm font-semibold tracking-wide uppercase mb-4",
              isDark ? "bg-orange-500/10 border-orange-500/20 text-orange-400" : "bg-orange-50 border-orange-200 text-orange-700"
            )}>
              {language === 'tr' ? "Yönetim Şeması" : "Operational Standard"}
            </span>
            <h2 className={cn("font-bold text-3xl sm:text-5xl tracking-tight mb-4", isDark ? "text-white" : "text-slate-900")}>
              {language === 'tr' ? "Tedarik Zinciri " : "Supply Chain "}
              <span className="bg-gradient-to-r from-orange-400 to-amber-500 bg-clip-text text-transparent">
                {language === 'tr' ? "Yönetim Süreci" : "Management Pipeline"}
              </span>
            </h2>
            <p className={cn("max-w-2xl mx-auto text-base sm:text-lg", isDark ? "text-slate-400" : "text-slate-500")}>
              {language === 'tr'
                ? "Sipariş anından teslimat noktasına kadar tüm süreçler profesyonel ekibimiz tarafından yönetilir."
                : "Continuous digital monitoring safeguards each trade phase from specifications signoff to final collection."
              }
            </p>
          </div>

          <div className="relative">
            {/* Center line connecting timeline pieces */}
            <div className={cn("absolute left-4 md:left-1/2 md:-translate-x-px top-0 bottom-0 w-0.5 bg-gradient-to-b hidden md:block",
              isDark ? "from-blue-500/40 via-orange-500/40 to-blue-500/40" : "from-blue-300 via-orange-200 to-blue-300"
            )} />

            <div className="space-y-12 md:space-y-16">
              {timelinePhases.map((phase, idx) => (
                <div key={idx} className={cn("relative flex flex-col md:flex-row gap-8", idx % 2 === 0 ? "md:flex-row" : "md:flex-row-reverse")}>
                  {/* Outer circle indicator on line */}
                  <div className={cn("absolute left-4 md:left-1/2 md:-translate-x-1/2 w-4.5 h-4.5 rounded-full z-10 hidden md:block border-4 shadow-md",
                    isDark ? "bg-orange-500 border-slate-950" : "bg-orange-500 border-white"
                  )} />

                  <div className={cn("flex-1", idx % 2 === 0 ? "md:pr-16 md:text-right" : "md:pl-16")}>
                    <div className={cn("p-6 sm:p-8 rounded-2xl border transition-all duration-300",
                      isDark 
                        ? "bg-white/[0.02] border-white/[0.05] hover:border-blue-500/20" 
                        : "bg-white border-slate-200 shadow-sm hover:border-blue-200"
                    )}>
                      <div className={cn("flex items-center gap-3 mb-4", idx % 2 === 0 ? "md:justify-end" : "")}>
                        <span className={cn("px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider",
                          isDark ? "bg-orange-500/10 text-orange-400" : "bg-orange-50 text-orange-700"
                        )}>
                          {phase.phase}
                        </span>
                      </div>
                      <h3 className={cn("font-bold text-xl mb-4", isDark ? "text-white" : "text-slate-800")}>
                        {phase.title}
                      </h3>
                      <ul className={cn("space-y-2.5 text-sm", idx % 2 === 0 ? "md:text-right" : "text-left")}>
                        {phase.items.map((item, idy) => (
                          <li key={idy} className={cn("flex items-start gap-2.5", idx % 2 === 0 ? "md:flex-row-reverse" : "")}>
                            <Check className="w-4.5 h-4.5 text-orange-500 flex-shrink-0 mt-0.5" />
                            <span className={isDark ? "text-slate-300" : "text-slate-600"}>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="hidden md:block flex-1" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>


      {/* 9. SSS (FAQ ACCORDION) */}
      <section id="sss" className="py-24 md:py-32 relative overflow-hidden">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center mb-16">
            <span className={cn("inline-block px-4 py-1.5 rounded-full border text-xs sm:text-sm font-semibold tracking-wide uppercase mb-4",
              isDark ? "bg-cyan-500/10 border-cyan-500/20 text-cyan-400" : "bg-cyan-50 border-cyan-200 text-cyan-700"
            )}>
              {language === 'tr' ? "Sıkça Sorulan Sorular" : "Support Center"}
            </span>
            <h2 className={cn("font-bold text-3xl sm:text-5xl tracking-tight", isDark ? "text-white" : "text-slate-900")}>
              {language === 'tr' ? "Merak " : "Explore "}
              <span className="bg-gradient-to-r from-cyan-400 to-teal-400 bg-clip-text text-transparent">
                {language === 'tr' ? "Edilenler" : "Questions"}
              </span>
            </h2>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, idx) => {
              const isOpen = activeFaq === idx;
              return (
                <div key={idx} className="overflow-hidden rounded-2xl transition-all">
                  <button
                    onClick={() => setActiveFaq(isOpen ? null : idx)}
                    className={cn("w-full flex items-center justify-between gap-4 p-5 sm:p-6 text-left transition-all duration-300 border",
                      isOpen
                        ? isDark 
                          ? "bg-blue-600/10 border-blue-500/20" 
                          : "bg-blue-50/50 border-blue-200"
                        : isDark
                          ? "bg-white/[0.015] border-white/[0.05] hover:border-white/10 hover:bg-white/[0.03]"
                          : "bg-white border-slate-200 hover:border-slate-300"
                    )}
                  >
                    <span className={cn("font-bold text-sm sm:text-base leading-tight transition-colors", 
                      isOpen 
                        ? "text-blue-500" 
                        : isDark ? "text-white" : "text-slate-800"
                    )}>
                      {faq.q}
                    </span>
                    <ChevronDown className={cn("w-5 h-5 flex-shrink-0 text-slate-400 transition-transform duration-300", isOpen && "rotate-180 text-blue-500")} />
                  </button>
                  
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.25, ease: "easeInOut" }}
                      >
                        <div className={cn("px-5 pb-6 pt-3 text-xs sm:text-sm leading-relaxed border-x border-b",
                          isDark ? "border-white/[0.05] bg-white/[0.005] text-slate-400" : "border-slate-200 bg-slate-50/20 text-slate-500"
                        )}>
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      </>
      )}

      {/* 10. BAŞVURU FORMU */}
      {mode !== 'header' && (
      <section id="basvuru" className={cn("py-24 md:py-32 relative overflow-hidden transition-colors duration-500 border-t",
        isDark ? "bg-[#0a0d16] border-white/5" : "bg-white border-slate-200"
      )}>
        <div className="absolute inset-0 pointer-events-none">
          <div className={cn("absolute inset-0 transition-opacity duration-500", isDark ? "bg-mesh-dark" : "bg-mesh-light")} />
        </div>

        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-16">
            <span className={cn("inline-block px-4 py-1.5 rounded-full border text-xs sm:text-sm font-semibold tracking-wide uppercase mb-4",
              isDark ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : "bg-emerald-50 border-emerald-200 text-emerald-700"
            )}>
              {language === 'tr' ? "Başvuru Formu" : "Instant Enrollment"}
            </span>
            <h2 className={cn("font-bold text-3xl sm:text-5xl tracking-tight mb-4", isDark ? "text-white" : "text-slate-900")}>
              {language === 'tr' ? "Tedarikçi " : "Supplier "}
              <span className="bg-gradient-to-r from-emerald-400 to-sky-400 bg-clip-text text-transparent">
                {language === 'tr' ? "Başvurusu" : "Registration"}
              </span>
            </h2>
            <p className={cn("max-w-2xl mx-auto text-base sm:text-lg", isDark ? "text-slate-400" : "text-slate-500")}>
              {language === 'tr'
                ? "Aşağıdaki formu doldurarak küresel tedarikçi ağımıza katılma başvurunuzu anında başlatın."
                : "Fill out the fields below to initiate your physical vetting process."
              }
            </p>
          </div>

          <div className={cn("rounded-3xl border p-6 sm:p-10 shadow-2xl", 
            isDark ? "bg-slate-950/80 border-white/10 shadow-black/40" : "bg-white border-slate-200 shadow-slate-200/50"
          )}>
            {isSubmitted ? (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-center py-10"
              >
                <div className="w-16 h-16 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto mb-6">
                  <CheckCircle className="w-10 h-10 animate-bounce" />
                </div>
                <h3 className={cn("text-2xl font-bold mb-3", isDark ? "text-white" : "text-slate-900")}>
                  {language === 'tr' ? "Başvurunuz Alındı!" : "Application Received!"}
                </h3>
                <p className={cn("text-sm sm:text-base max-w-md mx-auto mb-8", isDark ? "text-slate-400" : "text-slate-500")}>
                  {language === 'tr'
                    ? "Tebrikler. Formunuz başarıyla kayıtlarımıza girdi. Uzman mühendislerimiz ön inceleme tamamlayarak tarafınızla 3 iş günü içinde iletişime geçecektir."
                    : "Congratulations. Your specifications are registered. Our supply-chain directors will audit information and email you within 3 business days."
                  }
                </p>
                <button 
                  onClick={() => setIsSubmitted(false)}
                  className="px-6 py-3 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs sm:text-sm uppercase tracking-wider transition-all"
                >
                  {language === 'tr' ? "Yeni Başvuru Gönder" : "Submit Another Form"}
                </button>
              </motion.div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
                {/* 1. ŞİRKET BİLGİLERİ */}
                <div>
                  <h4 className="text-sm font-black uppercase text-orange-500 tracking-wider mb-5 pb-2 border-b border-white/5 border-slate-100 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-orange-500/10 text-orange-400 flex items-center justify-center text-xs">1</span>
                    {language === 'tr' ? "Kurumsal Bilgiler" : "Corporate Details"}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="flex flex-col gap-1.5">
                      <label className={cn("text-xs font-bold uppercase tracking-widest", isDark ? "text-slate-400" : "text-slate-600")}>
                        {language === 'tr' ? "Şirket Adı *" : "Company Name *"}
                      </label>
                      <input 
                        type="text" 
                        required
                        placeholder={language === 'tr' ? "Lütfen şirket tüzel adını girin" : "Legal entity name"}
                        value={formData.companyName}
                        onChange={e => setFormData({ ...formData, companyName: e.target.value })}
                        className={cn("w-full px-4.5 py-3.5 rounded-xl text-sm transition-all outline-none border focus:ring-1", 
                          isDark 
                            ? "bg-white/[0.03] border-white/[0.08] text-white focus:bg-white/[0.05] focus:border-blue-500 focus:ring-blue-500/50" 
                            : "bg-slate-50 border-slate-200 text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-blue-500/50"
                        )}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className={cn("text-xs font-bold uppercase tracking-widest", isDark ? "text-slate-400" : "text-slate-600")}>
                        {language === 'tr' ? "Sektör *" : "Primary Industry *"}
                      </label>
                      <select 
                        required
                        value={formData.sector}
                        onChange={e => setFormData({ ...formData, sector: e.target.value })}
                        className={cn("w-full px-4.5 py-3.5 rounded-xl text-sm transition-all outline-none border cursor-pointer", 
                          isDark 
                            ? "bg-[#0b0c13] border-white/[0.08] text-slate-300 focus:border-blue-500" 
                            : "bg-slate-50 border-slate-200 text-slate-700 focus:bg-white focus:border-blue-500"
                        )}
                      >
                        <option value="">{language === 'tr' ? "Sektör Seçiniz" : "Select Category"}</option>
                        {sectorsList.map((sect, i) => (
                          <option key={i} value={sect}>{sect}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* 2. YETKİLİ / İRTİBAT İLETİŞİM */}
                <div>
                  <h4 className="text-sm font-black uppercase text-orange-500 tracking-wider mb-5 pb-2 border-b border-white/5 border-slate-100 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-orange-500/10 text-orange-400 flex items-center justify-center text-xs">2</span>
                    {language === 'tr' ? "İletişim ve İrtibat" : "Contact Information"}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                    <div className="flex flex-col gap-1.5">
                      <label className={cn("text-xs font-bold uppercase tracking-widest", isDark ? "text-slate-400" : "text-slate-600")}>
                        {language === 'tr' ? "Ad ve Soyad *" : "Contact Name *"}
                      </label>
                      <input 
                        type="text" 
                        required
                        placeholder={language === 'tr' ? "Yetkili kişinin ismi" : "Contact person"}
                        value={formData.contactName}
                        onChange={e => setFormData({ ...formData, contactName: e.target.value })}
                        className={cn("w-full px-4.5 py-3.5 rounded-xl text-sm transition-all outline-none border focus:ring-1", 
                          isDark 
                            ? "bg-white/[0.03] border-white/[0.08] text-white focus:bg-white/[0.05] focus:border-blue-500 focus:ring-blue-500/50" 
                            : "bg-slate-50 border-slate-200 text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-blue-500/50"
                        )}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className={cn("text-xs font-bold uppercase tracking-widest", isDark ? "text-slate-400" : "text-slate-600")}>
                        {language === 'tr' ? "E-Posta *" : "Email Address *"}
                      </label>
                      <input 
                        type="email" 
                        required
                        placeholder="yetkili@firma.com"
                        value={formData.email}
                        onChange={e => setFormData({ ...formData, email: e.target.value })}
                        className={cn("w-full px-4.5 py-3.5 rounded-xl text-sm transition-all outline-none border focus:ring-1", 
                          isDark 
                            ? "bg-white/[0.03] border-white/[0.08] text-white focus:bg-white/[0.05] focus:border-blue-500 focus:ring-blue-500/50" 
                            : "bg-slate-50 border-slate-200 text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-blue-500/50"
                        )}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className={cn("text-xs font-bold uppercase tracking-widest", isDark ? "text-slate-400" : "text-slate-600")}>
                        {language === 'tr' ? "Telefon *" : "Phone Number *"}
                      </label>
                      <input 
                        type="tel" 
                        required
                        placeholder="+90 5XX XXX XX XX"
                        value={formData.phone}
                        onChange={e => setFormData({ ...formData, phone: e.target.value })}
                        className={cn("w-full px-4.5 py-3.5 rounded-xl text-sm transition-all outline-none border focus:ring-1", 
                          isDark 
                            ? "bg-white/[0.03] border-white/[0.08] text-white focus:bg-white/[0.05] focus:border-blue-500 focus:ring-blue-500/50" 
                            : "bg-slate-50 border-slate-200 text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-blue-500/50"
                        )}
                      />
                    </div>
                  </div>
                </div>

                {/* 3. COĞRAFYA VE WEB */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                  <div className="flex flex-col gap-1.5">
                    <label className={cn("text-xs font-bold uppercase tracking-widest", isDark ? "text-slate-400" : "text-slate-600")}>
                      {language === 'tr' ? "Şehir *" : "City *"}
                    </label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. Bursa, İzmir"
                      value={formData.city}
                      onChange={e => setFormData({ ...formData, city: e.target.value })}
                      className={cn("w-full px-4.5 py-3.5 rounded-xl text-sm transition-all outline-none border", 
                        isDark ? "bg-white/[0.03] border-white/[0.08] text-white" : "bg-slate-50 border-slate-200 text-slate-850"
                      )}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className={cn("text-xs font-bold uppercase tracking-widest", isDark ? "text-slate-400" : "text-slate-600")}>
                      {language === 'tr' ? "Ülke *" : "Country *"}
                    </label>
                    <input 
                      type="text" 
                      required
                      placeholder="e.g. Türkiye"
                      value={formData.country}
                      onChange={e => setFormData({ ...formData, country: e.target.value })}
                      className={cn("w-full px-4.5 py-3.5 rounded-xl text-sm transition-all outline-none border", 
                        isDark ? "bg-white/[0.03] border-white/[0.08] text-white" : "bg-slate-50 border-slate-200 text-slate-850"
                      )}
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className={cn("text-xs font-bold uppercase tracking-widest", isDark ? "text-slate-400" : "text-slate-600")}>
                      {language === 'tr' ? "Web Sitesi" : "Website (Optional)"}
                    </label>
                    <input 
                      type="url" 
                      placeholder="https://firma.com"
                      value={formData.website}
                      onChange={e => setFormData({ ...formData, website: e.target.value })}
                      className={cn("w-full px-4.5 py-3.5 rounded-xl text-sm transition-all outline-none border", 
                        isDark ? "bg-white/[0.03] border-white/[0.08] text-white" : "bg-slate-50 border-slate-200 text-slate-850"
                      )}
                    />
                  </div>
                </div>

                {/* 4. KAPASİTE VE MESAJ */}
                <div>
                  <h4 className="text-sm font-black uppercase text-orange-500 tracking-wider mb-5 pb-2 border-b border-white/5 border-slate-100 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-orange-500/10 text-orange-400 flex items-center justify-center text-xs">3</span>
                    {language === 'tr' ? "Üretim Kabiliyeti" : "Factory Capacity Details"}
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-5">
                    <div className="flex flex-col gap-1.5">
                      <label className={cn("text-xs font-bold uppercase tracking-widest", isDark ? "text-slate-400" : "text-slate-600")}>
                        {language === 'tr' ? "Ana Ürün Grupları & Çeşitler *" : "Primary Products *"}
                      </label>
                      <input 
                        type="text" 
                        required
                        placeholder={language === 'tr' ? "Örn: Pamuklu iplik, karton ambalaj" : "e.g. Knitted wear, steel bars"}
                        value={formData.products}
                        onChange={e => setFormData({ ...formData, products: e.target.value })}
                        className={cn("w-full px-4.5 py-3.5 rounded-xl text-sm transition-all outline-none border", 
                          isDark ? "bg-white/[0.03] border-white/[0.08] text-white" : "bg-slate-50 border-slate-200 text-slate-850"
                        )}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className={cn("text-xs font-bold uppercase tracking-widest", isDark ? "text-slate-400" : "text-slate-600")}>
                        {language === 'tr' ? "Aylık Üretim Kapasitesi *" : "Monthly Capacity *"}
                      </label>
                      <input 
                        type="text" 
                        required
                        placeholder={language === 'tr' ? "Örn: 50.000 adet, 20 ton" : "e.g. 15,000 units, 4 containers"}
                        value={formData.capacity}
                        onChange={e => setFormData({ ...formData, capacity: e.target.value })}
                        className={cn("w-full px-4.5 py-3.5 rounded-xl text-sm transition-all outline-none border", 
                          isDark ? "bg-white/[0.03] border-white/[0.08] text-white" : "bg-slate-50 border-slate-200 text-slate-850"
                        )}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className={cn("text-xs font-bold uppercase tracking-widest", isDark ? "text-slate-400" : "text-slate-600")}>
                      {language === 'tr' ? "Sertifikalar ve Ek Bilgiler" : "Industry Certifications / Notes (Optional)"}
                    </label>
                    <textarea 
                      rows={3}
                      placeholder={language === 'tr' ? "Örn: ISO 9001, CE belgesi, OEKO-TEX..." : "e.g. ISO 9500, CE standards, Oeko-Tex certified"}
                      value={formData.certifications}
                      onChange={e => setFormData({ ...formData, certifications: e.target.value })}
                      className={cn("w-full px-4.5 py-3 rounded-xl text-sm transition-all outline-none border resize-y", 
                        isDark ? "bg-white/[0.03] border-white/[0.08] text-white" : "bg-slate-50 border-slate-200 text-slate-850"
                      )}
                    />
                  </div>
                </div>

                <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-6">
                  <p className={cn("text-[11px] leading-relaxed max-w-lg font-medium", isDark ? "text-slate-500" : "text-slate-400")}>
                    {language === 'tr' 
                      ? "Değerli iş ortağımız; form aracılığıyla paylaştığınız ticari bilgiler bağımsız denetçilerimizle ve veritabanımızla KVKK güvencesinde saklanmaktadır."
                      : "By submitting, you agree to EXIMERA standard security vetting, compliance audits, and data governance frameworks."
                    }
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto px-10 py-4 rounded-xl bg-orange-600 hover:bg-orange-500 text-white font-black text-sm uppercase tracking-wider shadow-lg flex items-center justify-center gap-2 transition-all active:scale-98 cursor-pointer border-none"
                  >
                    {submitting ? (
                      <>
                        <span className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin ml-1" />
                        <span>{language === 'tr' ? "Gönderiliyor..." : "Sending..."}</span>
                      </>
                    ) : (
                      <>
                        <span>{language === 'tr' ? "Başvuruyu Tamamla" : "Complete Registration"}</span>
                        <Check className="w-4.5 h-4.5" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
      )}

      {mode !== 'header' && (
      /* 11. REVOLUTION CTA PANEL  */
      <section className={cn("relative py-24 md:py-32 overflow-hidden text-center transition-colors duration-500 border-t",
        isDark ? "bg-[#080b13] border-white/5" : "bg-slate-50 border-slate-200"
      )}>
        <div className="absolute inset-0 pointer-events-none">
          <motion.div 
            animate={{ x: [0, 40, 0], y: [0, -30, 0] }}
            transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -top-24 -right-24 w-80 h-80 bg-blue-600/10 rounded-full blur-[100px]" 
          />
          <motion.div 
            animate={{ x: [0, -40, 0], y: [0, 35, 0] }}
            transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -bottom-24 -left-24 w-80 h-80 bg-orange-650/10 rounded-full blur-[100px]" 
          />
        </div>

        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6">
          <div className="relative rounded-3xl overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-600 p-8 sm:p-16 text-white shadow-2xl">
            <h2 className="font-extrabold text-3xl sm:text-5xl mb-6 leading-tight">
              {language === 'tr' ? (
                <>Tedarik Zincirinin Güçlü<br />Halkası Siz Olun</>
              ) : (
                <>Be the Strongest Link<br />In Sourcing Performance</>
              )}
            </h2>
            <p className="max-w-xl mx-auto text-blue-100/80 text-sm sm:text-lg mb-10 leading-relaxed">
              {language === 'tr'
                ? "Hemen başvurun, uzman ekibimiz sizinle iletişime geçsin."
                : "Submit onboarding fields right now and secure premium orders and multi-year trade volumes."
              }
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <a 
                href="#basvuru"
                className="group w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-8 py-4 rounded-2xl bg-white text-blue-700 font-bold text-base sm:text-lg shadow-xl hover:scale-103 transition-transform"
              >
                {language === 'tr' ? "Tedarikçi Başvurusu Yap" : "Onboard Right Now"}
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1.5 transition-transform" />
              </a>
              <a 
                href="#nasil-calisir"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-2xl border-2 border-white/30 text-white font-semibold text-base sm:text-lg hover:bg-white/10 transition-colors"
              >
                {language === 'tr' ? "Nasıl Çalışır?" : "How It Works"}
              </a>
            </div>
          </div>
        </div>
      </section>
      )}

    </div>
  );
}
