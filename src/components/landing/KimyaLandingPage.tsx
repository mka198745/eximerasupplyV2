import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FlaskConical, 
  ShieldCheck, 
  FileText, 
  Truck, 
  Globe, 
  Scale, 
  Layers, 
  Sparkles, 
  ChevronRight, 
  Bot, 
  Send, 
  CheckCircle2, 
  AlertTriangle, 
  TrendingUp, 
  ArrowLeft,
  Mail,
  User,
  Building,
  Phone,
  ArrowRight,
  Search,
  Database,
  Sliders,
  Gauge,
  Clock,
  Settings,
  ChevronDown,
  Percent,
  Coins,
  Anchor,
  FileCheck,
  Zap,
  Atom,
  Package,
  Boxes,
  HelpCircle
} from 'lucide-react';
import { useLanguage } from '../../utils/LanguageContext';
import { cn } from '../../utils/cn';

interface Message {
  sender: 'user' | 'agent';
  text: string;
  timestamp: string;
}

interface ChemicalProductSpec {
  id: string;
  name: string;
  nameTr: string;
  mainCategory: 'inorganic' | 'organic';
  subCategoryKey: string;
  subCategoryTr: string;
  casNo: string;
  purityGrades: string;
  imoClass: string;
  packagingOptions: string[];
  reachStatus: string;
  applications: string;
  hsCode: string;
}

export default function KimyaLandingPage() {
  const { language } = useLanguage();
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof window !== 'undefined') {
      return (document.documentElement.getAttribute('data-theme') as 'light' | 'dark') || 'dark';
    }
    return 'dark';
  });

  useEffect(() => {
    const observer = new MutationObserver((mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.attributeName === 'data-theme') {
          const currentTheme = document.documentElement.getAttribute('data-theme') as 'light' | 'dark';
          setTheme(currentTheme || 'dark');
        }
      });
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });

    return () => observer.disconnect();
  }, []);

  const isDark = theme === 'dark';

  // Smart Architecture: Initialize window.AgentBot
  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).AgentBot = {
        init: (config: { context: string; initialMessage: string }) => {
          console.log('[AgentBot] Initialized with config:', config);
        }
      };
      
      (window as any).AgentBot.init({
        context: "chemical_industry_expert",
        initialMessage: "Kimyasal hammadde lojistiği ve REACH regülasyonları hakkında sorunuz var mı?"
      });
    }
  }, []);

  // Scroll to top on page load
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  // State for Product Catalog Tabs & Filters
  const [activeMainCategory, setActiveMainCategory] = useState<'inorganic' | 'organic'>('inorganic');
  const [activeSubCategoryFilter, setActiveSubCategoryFilter] = useState<string>('all');
  const [catalogSearch, setCatalogSearch] = useState('');

  // State for Risk Selector
  const [selectedRiskIndex, setSelectedRiskIndex] = useState<number>(0);

  // State for Chemical Logistics & Tank Estimator
  const [selectedChemGroup, setSelectedChemGroup] = useState<'asit' | 'alkali' | 'solvent' | 'monomer'>('asit');
  const [selectedVolume, setSelectedVolume] = useState<number>(24); // tons/m3
  const [selectedPackaging, setSelectedPackaging] = useState<'isotank' | 'flexitank' | 'ibc' | 'drum'>('isotank');
  const [selectedIncoterm, setSelectedIncoterm] = useState<'FOB' | 'CFR' | 'CIF' | 'DDP'>('CIF');
  const [reachSupportReq, setReachSupportReq] = useState<boolean>(true);

  // State for Compliance Doc Verifier Tab
  const [selectedDocType, setSelectedDocType] = useState<'reach' | 'sds' | 'coa' | 'imo' | 'adr'>('reach');

  // Form (RFQ Wizard) State
  const [formStep, setFormStep] = useState(1);
  const [form, setForm] = useState({
    name: '',
    company: '',
    email: '',
    phone: '',
    notes: '',
    incoterm: 'CIF - Cost, Insurance & Freight',
    productGroup: 'İnorganik - Temel Endüstriyel Asitler (Sülfürik / Nitrik / HCl)',
    volume: '24 Ton / ISO Tank',
    packagePreference: 'ISO Tank (T11 / T20 Certified)',
    destinationPort: ''
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formSent, setFormSent] = useState(false);

  // Chatbot State
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      sender: 'agent',
      text: language === 'tr' 
        ? "Merhaba! Ben EXIMERA Kimya & Regülasyon Yapay Zeka Uzmanıyım. REACH uyumu, MSDS/SDS belgelendirme, IMO/ADR tehlikeli madde lojistiği, ISO Tank sevkiyatı ve safsızlık analizleri (CoA) hakkında size nasıl yardımcı olabilirim?"
        : "Hello! I am EXIMERA's Chemical & Regulation AI Specialist. How can I assist you with REACH compliance, MSDS/SDS documentation, IMO/ADR dangerous goods logistics, ISO Tank shipping, or purity analyses (CoA)?",
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length > 1 && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const handleSendMessage = (textToSend?: string) => {
    const query = textToSend || chatInput;
    if (!query.trim()) return;

    const userMsg: Message = {
      sender: 'user',
      text: query,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    if (!textToSend) setChatInput('');

    // AI Response Engine for Chemical Domain
    setTimeout(() => {
      let replyText = "";
      const lower = query.toLowerCase();

      if (lower.includes('reach') || lower.includes('kkdik') || lower.includes('regülasyon') || lower.includes('tescil')) {
        replyText = language === 'tr'
          ? "EXIMERA Trade olarak tüm kimyasal portföyümüz AB REACH (EC 1907/2006) ve KKDİK (Türkiye REACH) mevzuatlarına tam tescillidir. Tedarik ettiğimiz hammaddelerde tonaj kısıtlaması olmaksızın gümrükleme geçiş sertifikası, OR (Only Representative) beyanı ve güncel 16 maddelik Türkçe/İngilizce SDS/MSDS sağlıyoruz."
          : "At EXIMERA Trade, our entire chemical portfolio is fully registered under EU REACH (EC 1907/2006) and KKDİK protocols. We provide OR (Only Representative) declarations, customs clearance compliance certificates, and up-to-date 16-section SDS/MSDS without tonnage restrictions.";
      } else if (lower.includes('iso tank') || lower.includes('flexitank') || lower.includes('adr') || lower.includes('imo') || lower.includes('lojistik')) {
        replyText = language === 'tr'
          ? "Sıvı dökme kimyasal taşımacılığında T11 ve T20 sınıfı paslanmaz çelik ISO Tank filomuz ve ADR sertifikalı çekici organizasyonumuz ile IMO Class 3 (Uçucu Solventler), Class 8 (Aşındırıcı Asit & Alkaliler) ve Class 6.1 (Zehirli Maddeler) sevkiyatlarını sıfır sızıntı garantisiyle fabrika teslim gerçekleştiriyoruz."
          : "In liquid bulk chemical transportation, our T11/T20 stainless steel ISO Tank fleet and ADR certified logistics organization manage IMO Class 3 (Flammables), Class 8 (Corrosives), and Class 6.1 (Toxics) with zero-leakage guarantee straight to your facility.";
      } else if (lower.includes('sülfürik') || lower.includes('kostik') || lower.includes('asit') || lower.includes('soda') || lower.includes('titanyum') || lower.includes('metanol') || lower.includes('aseton')) {
        replyText = language === 'tr'
          ? "Talep ettiğiniz ürün tescilli CAS numarası, %98-%99.8 saflık derecesi ve bağımsız gözetim şirketi (SGS / Bureau Veritas) onaylı Analiz Sertifikası (CoA) ile temin edilmektedir. IBC Tank, 200L Varil, ISO Tank veya Flexitank ambalaj tipleri için özel fiyat teklifi hazırlamamızı ister misiniz?"
          : "The requested chemical is supplied with registered CAS number, 98%-99.8% purity grade, and independent inspection (SGS/Bureau Veritas) Certificate of Analysis (CoA). Would you like a custom quotation for IBC Tanks, 200L Drums, ISO Tanks, or Flexitanks?";
      } else if (lower.includes('teklif') || lower.includes('fiyat') || lower.includes('numune') || lower.includes('sipariş')) {
        replyText = language === 'tr'
          ? "Kimyasal hammadde teklif ve numune sürecini başlatmak için aşağıdaki 'Stratejik Teklif & Numune Sihirbazı'nı kullanabilir veya doğrudan satış mühendislerimizle +90 (850) EXIMERA hattı üzerinden iletişime geçebilirsiniz."
          : "To initiate a chemical raw material proposal and sample request, please use the 'Strategic RFQ Wizard' below or contact our sales engineers directly.";
      } else {
        replyText = language === 'tr'
          ? `Kimya sektörüne özel teknik sorunuz ("${query}") kaydedildi. Ekibimiz CAS No tescilleri, GHS etiketleme, REACH belgeleri ve spesifik saflık dereceleriniz için size en güncel teknik bülten ve fiyat teklifini iletecektir.`
          : `Your technical chemical query ("${query}") has been logged. Our chemical engineering team will respond with REACH credentials, CAS registration specs, and tailored pricing.`;
      }

      const agentMsg: Message = {
        sender: 'agent',
        text: replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, agentMsg]);
    }, 700);
  };

  // Comprehensive Chemical Product Taxonomy (As requested by prompt)
  const chemicalProducts: ChemicalProductSpec[] = [
    // --- INORGANIC: Temel Endüstriyel Asitler ---
    {
      id: 'sulfurik-asit',
      name: 'Sülfürik Asit (Sulfuric Acid)',
      nameTr: 'Sülfürik Asit (%98 Teknik / Akü Tipi)',
      mainCategory: 'inorganic',
      subCategoryKey: 'asitler',
      subCategoryTr: 'Temel Endüstriyel Asitler',
      casNo: '7664-93-9',
      purityGrades: '%98.0 H2SO4 Tech / Battery Grade',
      imoClass: 'IMO Class 8 (Corrosive - UN 1830)',
      packagingOptions: ['ISO Tank (T11)', 'IBC Tank (1000L)', 'Dökme Tanker'],
      reachStatus: 'EU REACH & KKDİK Tescilli',
      applications: 'Gübre Üretimi, Metal Kaplama, Akü İmalatı, Su Arıtma',
      hsCode: '2807.00'
    },
    {
      id: 'nitrik-asit',
      name: 'Nitrik Asit (Nitric Acid)',
      nameTr: 'Nitrik Asit (%56 / %68)',
      mainCategory: 'inorganic',
      subCategoryKey: 'asitler',
      subCategoryTr: 'Temel Endüstriyel Asitler',
      casNo: '7697-37-2',
      purityGrades: '%56 - %68 HNO3 Tech Grade',
      imoClass: 'IMO Class 8 (Oxidizing & Corrosive - UN 2031)',
      packagingOptions: ['ISO Tank', 'IBC Tank (1000L)', '30L Bidon'],
      reachStatus: 'EU REACH & KKDİK Tescilli',
      applications: 'Patlayıcı Sanayi, Gübre, Metal Yüzey İşlem, Kimyasal Sentez',
      hsCode: '2808.00'
    },
    {
      id: 'hidroklorik-asit',
      name: 'Hidroklorik Asit (Hydrochloric Acid)',
      nameTr: 'Hidroklorik Asit / Tuz Ruhu (%30 - %33)',
      mainCategory: 'inorganic',
      subCategoryKey: 'asitler',
      subCategoryTr: 'Temel Endüstriyel Asitler',
      casNo: '7647-01-0',
      purityGrades: '%30 - %33 HCl Industrial Grade',
      imoClass: 'IMO Class 8 (Corrosive - UN 1789)',
      packagingOptions: ['ISO Tank', 'IBC Tank', 'ADR Tanker'],
      reachStatus: 'EU REACH & KKDİK Tescilli',
      applications: 'Çelik Dekapajı, Su Arıtma, Gıda Sanayi, Organik Sentez',
      hsCode: '2806.10'
    },
    {
      id: 'fosforik-asit',
      name: 'Fosforik Asit (Phosphoric Acid)',
      nameTr: 'Fosforik Asit (%85 Gıda & Teknik)',
      mainCategory: 'inorganic',
      subCategoryKey: 'asitler',
      subCategoryTr: 'Temel Endüstriyel Asitler',
      casNo: '7664-38-2',
      purityGrades: '%85 H3PO4 Food Grade / Tech Grade',
      imoClass: 'IMO Class 8 (Corrosive - UN 1805)',
      packagingOptions: ['IBC Tank (1600kg)', '200L Plastik Varil', 'ISO Tank'],
      reachStatus: 'EU REACH & KKDİK Tescilli',
      applications: 'İçecek & Gıda Katkısı, Gübre, Metal Pas Önleme, Deterjan',
      hsCode: '2809.20'
    },

    // --- INORGANIC: Alkaliler ve Bazlar ---
    {
      id: 'sodyum-hidroksit',
      name: 'Sodyum Hidroksit / Kostik Soda (Caustic Soda)',
      nameTr: 'Kostik Soda (Payet / Sıvı %50)',
      mainCategory: 'inorganic',
      subCategoryKey: 'alkaliler',
      subCategoryTr: 'Alkaliler ve Bazlar',
      casNo: '1310-73-2',
      purityGrades: '%99 Flakes / %50 Liquid Solution',
      imoClass: 'IMO Class 8 (Corrosive - UN 1823 / UN 1824)',
      packagingOptions: ['25 kg Torba / Paletli', 'ISO Tank (Sıvı)', 'IBC Tank'],
      reachStatus: 'EU REACH & KKDİK Tescilli',
      applications: 'Sabun & Deterjan, Kağıt Hamuru, Su Arıtma, Tekstil Apre',
      hsCode: '2815.11'
    },
    {
      id: 'potasyum-hidroksit',
      name: 'Potasyum Hidroksit (Potassium Hydroxide)',
      nameTr: 'Potasyum Hidroksit / Potas Kostik (%90 Flakes)',
      mainCategory: 'inorganic',
      subCategoryKey: 'alkaliler',
      subCategoryTr: 'Alkaliler ve Bazlar',
      casNo: '1310-58-3',
      purityGrades: '%90 KOH Flakes Industrial Grade',
      imoClass: 'IMO Class 8 (Corrosive - UN 1813)',
      packagingOptions: ['25 kg PE Torba', 'Big Bag (1000kg)'],
      reachStatus: 'EU REACH & KKDİK Tescilli',
      applications: 'Sıvı Gübre, Biyodizel, Pil/Akü İmalatı, Özel Kimyasallar',
      hsCode: '2815.20'
    },
    {
      id: 'kalsiyum-hidroksit',
      name: 'Kalsiyum Hidroksit / Sönmüş Kireç (Slaked Lime)',
      nameTr: 'Sönmüş Kireç / Kalsiyum Hidroksit',
      mainCategory: 'inorganic',
      subCategoryKey: 'alkaliler',
      subCategoryTr: 'Alkaliler ve Bazlar',
      casNo: '1305-62-0',
      purityGrades: '%92 - %96 Ca(OH)2 High Purity Powder',
      imoClass: 'Non-Hazardous (ADR Muaf)',
      packagingOptions: ['25 kg Kraft Torba', 'Silobas Dökme Tanker'],
      reachStatus: 'EU REACH & KKDİK Tescilli',
      applications: 'Gaz Arıtma (Desülfürizasyon), İnşaat, Su Yumuşatma',
      hsCode: '2825.90'
    },
    {
      id: 'amonyak',
      name: 'Amonyak (Anhydrous Ammonia)',
      nameTr: 'Anhidrit Amonyak / Amonyak Çözeltisi (%25)',
      mainCategory: 'inorganic',
      subCategoryKey: 'alkaliler',
      subCategoryTr: 'Alkaliler ve Bazlar',
      casNo: '7664-41-7',
      purityGrades: '%99.8 Anhydrous / %25 - %28 Aqua Ammonia',
      imoClass: 'IMO Class 2.3 (Toxic Gas) / Class 8 Liquid',
      packagingOptions: ['Basınçlı Gaz Tüpü / ISO Tank Container', 'IBC Tank'],
      reachStatus: 'EU REACH & KKDİK Tescilli',
      applications: 'Soğutma Sistemleri, Nitratlı Gübre, Patlayıcı, Su Şartlandırma',
      hsCode: '2814.10'
    },

    // --- INORGANIC: Endüstriyel Tuzlar ve Mineraller ---
    {
      id: 'sodyum-karbonat',
      name: 'Sodyum Karbonat / Soda Külü (Soda Ash Light / Dense)',
      nameTr: 'Soda Külü (Hafif / Yoğun Soda)',
      mainCategory: 'inorganic',
      subCategoryKey: 'tuzlar',
      subCategoryTr: 'Endüstriyel Tuzlar ve Mineraller',
      casNo: '497-19-8',
      purityGrades: '%99.2 Na2CO3 Light & Dense Grade',
      imoClass: 'Non-Hazardous',
      packagingOptions: ['25 kg Torba', 'Big Bag (1000kg)', 'Silobas'],
      reachStatus: 'EU REACH & KKDİK Tescilli',
      applications: 'Cam Sanayi, Deterjan & Toz Toz İmalatı, Baca Gazı Arıtma',
      hsCode: '2836.20'
    },

    // --- INORGANIC: Endüstriyel Gazlar ---
    {
      id: 'endustriyel-gazlar',
      name: 'Endüstriyel Gazlar (Oksijen, Azot, Klor, Hidrojen)',
      nameTr: 'Endüstriyel Gazlar (Oksijen, Azot, Klor, Hidrojen)',
      mainCategory: 'inorganic',
      subCategoryKey: 'gazlar',
      subCategoryTr: 'Endüstriyel Gazlar',
      casNo: '7782-44-7 / 7727-37-9 / 7782-50-5',
      purityGrades: '%99.999 High Purity / Liquefied Cryogenic',
      imoClass: 'IMO Class 2.1 / 2.2 / 2.3 (Compressed & Cryogenic)',
      packagingOptions: ['Kriyojenik ISO Tank Container', 'Tüp Paleti (Rack)'],
      reachStatus: 'EU REACH & KKDİK Tescilli',
      applications: 'Metal Kesim & Kaynak, İlaç Sentezi, Yanma Destek, Kimyasal Tesisler',
      hsCode: '2804.21'
    },

    // --- INORGANIC: Metal Oksitler ve Pigmentler ---
    {
      id: 'titanyum-dioksit',
      name: 'Titanyum Dioksit (Titanium Dioxide - Rutile / Anatase)',
      nameTr: 'Titanyum Dioksit (Rutil & Anatasyum Pigment)',
      mainCategory: 'inorganic',
      subCategoryKey: 'oksitler',
      subCategoryTr: 'Metal Oksitler ve Pigmentler',
      casNo: '13463-67-7',
      purityGrades: '%98.5 TiO2 High Opacity Pigment Grade',
      imoClass: 'Non-Hazardous',
      packagingOptions: ['25 kg Kağıt Torba', '1000 kg Big Bag'],
      reachStatus: 'EU REACH & KKDİK Tescilli',
      applications: 'Boya & Kaplama, Plastik Masterbatch, Mürekkep, Kağıt',
      hsCode: '3206.11'
    },
    {
      id: 'cinko-demir-oksit',
      name: 'Çinko Oksit & Demir Oksit Pigmentler',
      nameTr: 'Çinko Oksit (%99.5) ve Demir Oksit Pigmentler',
      mainCategory: 'inorganic',
      subCategoryKey: 'oksitler',
      subCategoryTr: 'Metal Oksitler ve Pigmentler',
      casNo: '1314-13-2 / 1309-37-1',
      purityGrades: '%99.5 ZnO Active / Red-Yellow Iron Oxide',
      imoClass: 'IMO Class 9 (Environmentally Hazardous - UN 3077)',
      packagingOptions: ['25 kg Torba', 'Big Bag'],
      reachStatus: 'EU REACH & KKDİK Tescilli',
      applications: 'Kauçuk Vulkanizasyonu, Seramik, Yapı Kimyasalları, Boya',
      hsCode: '2817.00'
    },

    // --- ORGANIC: Temel Petrokimyasal Yapı Taşları ---
    {
      id: 'etilen-propilen-butadien',
      name: 'Etilen, Propilen & Bütadien (Olefinler)',
      nameTr: 'Petrokimyasal Olefinler (Etilen / Propilen / Bütadien)',
      mainCategory: 'organic',
      subCategoryKey: 'olefinler',
      subCategoryTr: 'Temel Petrokimyasal Yapı Taşları (Alifatikler ve Olefinler)',
      casNo: '74-85-1 / 115-07-1 / 106-99-0',
      purityGrades: '%99.9 Polymer Grade Olefins',
      imoClass: 'IMO Class 2.1 (Flammable Liquefied Gas)',
      packagingOptions: ['Cryogenic Gas Carrier Ship', 'Liquefied ISO Tank'],
      reachStatus: 'EU REACH & KKDİK Tescilli',
      applications: 'Polietilen/Polipropilen Plastik Ham Maddesi, Sentetik Kauçuk',
      hsCode: '2901.21'
    },

    // --- ORGANIC: Aromatik Kimyasallar (BTX Grubu) ---
    {
      id: 'benzen-toluen-ksilen',
      name: 'BTX Grubu (Benzen, Toluen, Ksilenler)',
      nameTr: 'Aromatik Solventler (Benzen / Toluen / Ksilen - BTX)',
      mainCategory: 'organic',
      subCategoryKey: 'btx',
      subCategoryTr: 'Aromatik Kimyasallar (BTX Grubu)',
      casNo: '71-43-2 / 108-88-3 / 1330-20-7',
      purityGrades: '%99.8 High Purity Aromatic Solvent',
      imoClass: 'IMO Class 3 (Flammable Liquid - UN 1114 / UN 1294 / UN 1307)',
      packagingOptions: ['ISO Tank (T11)', 'Flexitank (24,000L)', '200L Çelik Varil'],
      reachStatus: 'EU REACH & KKDİK Tescilli',
      applications: 'Boya Tineri, Reçine Üretimi, Sentetik Elyaf, İlaç Ara Maddeleri',
      hsCode: '2902.20'
    },

    // --- ORGANIC: Endüstriyel Alkoller ve Eterler ---
    {
      id: 'metanol-etanol-ipa',
      name: 'Endüstriyel Alkoller (Metanol, Etanol, IPA, Etilen Glikol)',
      nameTr: 'Endüstriyel Alkoller (Metanol / Etanol / IPA / MEG)',
      mainCategory: 'organic',
      subCategoryKey: 'alkoller',
      subCategoryTr: 'Endüstriyel Alkoller ve Eterler',
      casNo: '67-56-1 / 64-17-5 / 67-63-0 / 107-21-1',
      purityGrades: '%99.9 Purity Tech / Pharma / Dezenfektan Grade',
      imoClass: 'IMO Class 3 (Flammable Liquid - UN 1230 / UN 1170 / UN 1219)',
      packagingOptions: ['ISO Tank', 'Flexitank', '200L Varil', 'IBC Tank'],
      reachStatus: 'EU REACH & KKDİK Tescilli',
      applications: 'Biyodizel, Antifriz (MEG), Dezenfektan, Kimyasal Çözücü',
      hsCode: '2905.11'
    },

    // --- ORGANIC: Organik Asitler, Aldehitler ve Ketonlar ---
    {
      id: 'asetik-asit-formaldehit-aseton',
      name: 'Asetik Asit, Formaldehit & Aseton',
      nameTr: 'Organik Asit & Ketonlar (Asetik Asit / Formaldehit / Aseton)',
      mainCategory: 'organic',
      subCategoryKey: 'organik-asitler',
      subCategoryTr: 'Organik Asitler-Aldehitler ve Ketonlar',
      casNo: '64-19-7 / 50-00-0 / 67-64-1',
      purityGrades: '%99.8 Glacial Acetic Acid / %37 Formaldehyde / %99.5 Acetone',
      imoClass: 'IMO Class 8 Corrosive / Class 3 Flammable',
      packagingOptions: ['ISO Tank (Paslanmaz)', '200L Plastik Varil', 'IBC Tank'],
      reachStatus: 'EU REACH & KKDİK Tescilli',
      applications: 'Tekstil Boyama, Sunta/MDF Tutkalı, İlaç Sentezi, Çözücü',
      hsCode: '2915.21'
    },

    // --- ORGANIC: Plastik ve Reçine Ara Maddeleri (Monomerler) ---
    {
      id: 'vcm-stiren-fenol',
      name: 'Monomerler (Vinil Klorür Monomer, Stiren, Fenol)',
      nameTr: 'Reçine Monomerleri (VCM / Stiren Monomer / Fenol)',
      mainCategory: 'organic',
      subCategoryKey: 'monomerler',
      subCategoryTr: 'Plastik ve Reçine Ara Maddeleri (Monomerler)',
      casNo: '75-01-4 / 100-42-5 / 108-95-2',
      purityGrades: '%99.8 Inhibited Polymerization Grade',
      imoClass: 'IMO Class 3 Flammable / Class 6.1 Toxic (UN 2055 / UN 1671)',
      packagingOptions: ['ISO Tank (Sıcaklık Kontrollü)', 'Dökme Kimyasal Tankeri'],
      reachStatus: 'EU REACH & KKDİK Tescilli',
      applications: 'PVC Boru/Profil (VCM), Polistiren & EPS (Stiren), Epoksi Reçine (Fenol)',
      hsCode: '2903.21'
    }
  ];

  // Filtered Products Calculation
  const filteredProducts = chemicalProducts.filter(p => {
    const matchesMainCat = p.mainCategory === activeMainCategory;
    const matchesSubCat = activeSubCategoryFilter === 'all' || p.subCategoryKey === activeSubCategoryFilter;
    const query = catalogSearch.toLowerCase();
    const matchesSearch = !query || 
      p.name.toLowerCase().includes(query) || 
      p.nameTr.toLowerCase().includes(query) || 
      p.casNo.toLowerCase().includes(query) ||
      p.applications.toLowerCase().includes(query);
    return matchesMainCat && matchesSubCat && matchesSearch;
  });

  // Agitate & Solve Pain Points
  const painPoints = [
    {
      title: language === 'tr' ? '1. Karmaşık Regülasyonlar & Ağır Cezalar (REACH & KKDİK)' : '1. Complex Regulations & Heavy Fines (REACH & KKDİK)',
      agitation: language === 'tr'
        ? "Eksik veya hatalı REACH tescilleri, güncel olmayan 16 maddelik Güvenlik Bilgi Formları (MSDS/SDS) ve GHS etiketleme uyumsuzlukları gümrüklerde haftalarca beklemeye, konteyner başı binlerce Dolar demoraj maliyetine ve ağır idari idari cezalara neden olur."
        : "Missing REACH registrations, non-compliant Safety Data Sheets (SDS), and incorrect GHS labels trigger customs holds, expensive demurrage, and regulatory fines.",
      solution: language === 'tr'
        ? "EXIMERA, AB REACH ve Türkiye KKDİK tescilli hammadde portföyü ile çalışır. Sevkiyat öncesinde %100 onaylı SDS/MSDS, OR (Only Representative) beyanı ve akredite sertifikalandırma sunarak yasal riskleri sıfırlar."
        : "EXIMERA works strictly with REACH & KKDİK registered chemical raw materials. We issue verified 16-section SDS/MSDS and OR declarations prior to loading.",
      icon: ShieldCheck,
      color: "emerald"
    },
    {
      title: language === 'tr' ? '2. Tehlikeli Madde Lojistiği & Ekipman Krizleri (IMO / ADR / ISO Tank)' : '2. Dangerous Goods Logistics & Equipment Scarcity',
      agitation: language === 'tr'
        ? "Asitler, alkaliler ve uçucu solventlerin (Class 3, 6.1, 8) standart nakliye ile taşınması felaket riskidir. Sertifikasız tankerler, sızıntı kazaları ve kriz dönemlerinde ISO Tank ve Flexitank bulamamak fabrikaların imalatını tamamen kilitler."
        : "Transporting hazardous acids, alkalis, and solvents requires certified containers. Scarcity of ISO Tanks and ADR trucks causes manufacturing shutdowns.",
      solution: language === 'tr'
        ? "ADR sertifikalı özmal/anlaşmalı filomuz, T11/T20 paslanmaz çelik ISO Tanklarımız ve IMO Tehlikeli Madde Beyannamesi yönetimimiz ile dökme ve ambalajlı kimyasalları sıfır sızıntı garantisiyle kapınıza teslim ediyoruz."
        : "With our certified ADR fleet, stainless steel ISO Tanks (T11/T20), and full IMO Dangerous Goods documentation, we deliver hazardous chemicals safely.",
      icon: Truck,
      color: "blue"
    },
    {
      title: language === 'tr' ? '3. Saflık Sapmaları & Tedarik Süreksizliği (CoA Uyumsuzluğu)' : '3. Purity Variations & Supply Disruption',
      agitation: language === 'tr'
        ? "Partiler arasında değişen saflık yüzdeleri (pH, nem, ağır metal partikülleri) reaktörlerin dengesini bozar, partisel bozulmalara ve yüksek hammadde zayiatına yol açar."
        : "Batch-to-batch purity variations (pH, moisture, heavy metals) ruin reactor batches, leading to costly manufacturing waste.",
      solution: language === 'tr'
        ? "Her sevkıyatımız bağımsız uluslararası gözetim firmaları (SGS / Bureau Veritas) tarafından tahlil edilir. Tescilli CAS numarası ve tahlil garantili Analiz Sertifikası (CoA) ile %100 homojen hammadde kalitesi sağlanır."
        : "Every batch is tested by independent inspection bodies (SGS/Bureau Veritas). We guarantee exact purity specs backed by accredited Certificates of Analysis (CoA).",
      icon: FlaskConical,
      color: "amber"
    }
  ];

  // Document Verifier Matrix
  const docVerifierData = {
    reach: {
      title: "EU REACH & KKDİK Tescil Beyanları",
      desc: "AB (EC 1907/2006) ve Türkiye KKDİK mevzuatlarına %100 uyumlu OR (Only Representative) tescil numaraları ve ithalat gümrükleme onay evrakları.",
      metrics: ["Tescilli CAS / EC No", "OR (Only Representative) Onaylı", "Sınırsız Tonaj İthalat Yetkisi", "Gümrük Belge No Entegrasyonu"]
    },
    sds: {
      title: "16 Maddelik Güvenlik Bilgi Formu (MSDS / SDS)",
      desc: "GHS / CLP regülasyonuna göre Türkçe ve İngilizce hazırlanan, zararlılık tanımları, maruz kalma kontrolleri ve ADR taşıma kodu içeren güncel SDS.",
      metrics: ["GHS/CLP Etiketleme", "İki Dilli (TR / EN)", "Acil Müdahale Kodları", "REACH Ek-II Formatı"]
    },
    coa: {
      title: "Analiz Sertifikası (Certificate of Analysis - CoA)",
      desc: "SGS / Bureau Veritas ve üretici kalite kontrol laboratuvarları tarafından her lot için hazırlanan hassas saflık, pH, nem ve yoğunluk raporu.",
      metrics: ["Lot / Parti Numaralı", "Hassas Saflık (%) Yüzdesi", "Ağır Metal Test Raporu", "Nem & Yoğunlık Analizi"]
    },
    imo: {
      title: "IMO Tehlikeli Madde Deniz Beyannamesi",
      desc: "Deniz yoluyla dökme ve konteynerli taşımalarda IMO Class 3, 6.1, 8 sınıfları için zorunlu olan IMDG Code uyumlu sevkıyat evrakı.",
      metrics: ["UN Numarası Tescilli", "Paketleme Grubu (PG I, II, III)", "Parlama Noktası (Flash Point)", "Deniz Kirletici (Marine Pollutant) Tespiti"]
    },
    adr: {
      title: "ADR Karayolu Tehlikeli Madde Taşıma Protokolü",
      desc: "Karayolu sevkiyatlarında ADR ehliyetli sürücü, turuncu plaka kodu ve ekipman uygunluk sertifikası ile güvenli sevkiyat prosedürü.",
      metrics: ["ADR Sürücü Ehliyetli", "T11 / T20 Tank Sertifikalı", "Sızıntı / Döküntü Kiti", "7/24 GPS İzleme"]
    }
  };

  // Estimator Calculations
  const calcLogisticsCostEstimate = () => {
    let baseRate = 85; // $ per ton
    if (selectedChemGroup === 'asit') baseRate += 35; // Corrosive tank
    if (selectedChemGroup === 'solvent') baseRate += 40; // Flammable
    if (selectedPackaging === 'isotank') baseRate += 20; // Specialized tank
    if (selectedPackaging === 'drum') baseRate += 15;
    if (selectedIncoterm === 'CIF') baseRate += 25;
    if (selectedIncoterm === 'DDP') baseRate += 50;

    const totalEst = Math.round(baseRate * selectedVolume);
    const unitEst = Math.round(baseRate);

    return { totalEst, unitEst };
  };

  const { totalEst, unitEst } = calcLogisticsCostEstimate();

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    setTimeout(() => {
      setFormLoading(false);
      setFormSent(true);
    }, 1200);
  };

  // Dynamic JSON-LD structured data
  const jsonLdData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "SpecializedBusiness",
        "@id": "https://eximeratrade.com/kimya-urunleri#organization",
        "name": "EXIMERA TRADE — Endüstriyel Kimya & Lojistik Tedarik Zinciri",
        "url": "https://eximeratrade.com/kimya-urunleri",
        "logo": "https://eximeratrade.com/logo.png",
        "description": "REACH ve KKDİK tescilli inorganik ve organik kimyasal hammaddelerin IMO/ADR tehlikeli madde lojistiği, ISO Tank ve Flexitank filosuyla tedarik yönetimi.",
        "telephone": "+90-850-EXIMERA",
        "areaServed": "Global",
        "knowsAbout": [
          "REACH Regulation EC 1907/2006",
          "KKDİK Regulation",
          "IMO Dangerous Goods Class 3, 6.1, 8",
          "ADR Hazardous Materials Transport",
          "ISO Tank Container Logistics",
          "Inorganic Acids & Caustic Soda",
          "Organic Solvents & BTX Aromatics"
        ]
      },
      {
        "@type": "Service",
        "@id": "https://eximeratrade.com/kimya-urunleri#service",
        "name": "Endüstriyel Kimyasal Hammadde Sourcing & Tehlikeli Madde Lojistiği",
        "provider": {
          "@id": "https://eximeratrade.com/kimya-urunleri#organization"
        },
        "serviceType": "Chemical Supply Chain & Dangerous Goods Logistics Management",
        "offers": {
          "@type": "Offer",
          "availability": "https://schema.org/InStock",
          "priceCurrency": "USD",
          "category": "Industrial Chemicals"
        }
      }
    ]
  };

  return (
    <div className={cn("min-x-full transition-colors duration-300 font-sans", isDark ? "bg-slate-950 text-slate-100" : "bg-slate-50 text-slate-900")}>
      {/* Inject JSON-LD Structured Data */}
      <script type="application/ld+json">
        {JSON.stringify(jsonLdData)}
      </script>

      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b transition-colors duration-300 pt-36 pb-20 lg:pt-48 lg:pb-32 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-blue-950/50 via-slate-950/30 to-transparent">
        {/* Ambient Grid Background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:32px_32px]" />
        
        {/* Glow Spheres */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-blue-600/15 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute top-1/3 right-10 w-[300px] h-[300px] bg-teal-500/10 blur-[100px] rounded-full pointer-events-none" />

        <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Content Column */}
            <div className="lg:col-span-7 space-y-8 text-left">
              
              {/* Strategic Sector Tag */}
              <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-500/10 border border-blue-500/30 text-blue-400 backdrop-blur-md">
                <FlaskConical className="w-4 h-4 text-blue-400 animate-pulse" />
                <span>{language === 'tr' ? 'Endüstriyel Kimya Tedarik Zinciri Yönetimi' : 'Industrial Chemical Supply Chain Management'}</span>
              </div>

              {/* Main H1 Headline */}
              <h1 className="text-3xl md:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.12]">
                {language === 'tr' ? (
                  <>
                    Endüstriyel Kimya Tedarikinde <span className="bg-gradient-to-r from-blue-400 via-teal-300 to-indigo-300 bg-clip-text text-transparent">Sıfır Regülasyon Riski,</span> ADR & ISO Tank Güvencesi
                  </>
                ) : (
                  <>
                    Zero Regulatory Risk in Chemical Sourcing with <span className="bg-gradient-to-r from-blue-400 via-teal-300 to-indigo-300 bg-clip-text text-transparent">ADR & ISO Tank Assurance</span>
                  </>
                )}
              </h1>

              {/* Subheadline */}
              <p className={cn("text-base md:text-lg leading-relaxed max-w-2xl font-normal", isDark ? "text-slate-300" : "text-slate-700")}>
                {language === 'tr'
                  ? 'REACH ve KKDİK tescilli inorganik ve organik kimyasal hammaddeleri; 16 maddelik onaylı SDS/MSDS, tescilli Analiz Sertifikası (CoA) ve sertifikalı ISO Tank / Flexitank filomuzla fabrika kapınıza teslim üstleniyoruz.'
                  : 'We manage REACH & KKDİK registered inorganic and organic chemical raw materials with verified SDS/MSDS, accredited Certificate of Analysis (CoA), and certified ISO Tank fleet straight to your plant.'}
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
                
                {/* Primary CTA (Dynamic Smart Architecture link) */}
                <a
                  href="/tum-sektorler?category=chemical&source=landing_page"
                  className="inline-flex items-center justify-center gap-3 px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold rounded-2xl shadow-lg shadow-blue-600/30 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] text-base group"
                >
                  <FlaskConical className="w-5 h-5" />
                  <span>{language === 'tr' ? 'Kimya Ürünlerimize Göz Atın' : 'Browse Chemical Products'}</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </a>

                {/* Secondary CTA */}
                <a
                  href="#rfq-chemical-wizard"
                  className={cn(
                    "inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl font-semibold border transition-all duration-300 hover:scale-[1.02] text-base",
                    isDark
                      ? "bg-slate-900/80 border-slate-700/80 hover:bg-slate-800 text-slate-200"
                      : "bg-white border-slate-300 hover:bg-slate-100 text-slate-800 shadow-sm"
                  )}
                >
                  <FileText className="w-5 h-5 text-teal-400" />
                  <span>{language === 'tr' ? 'Teklif & Regülasyon Analizi' : 'RFQ & Compliance Check'}</span>
                </a>
              </div>

              {/* Key Value Metrics Badges */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-slate-800/60">
                <div className="space-y-1">
                  <div className="text-xl md:text-2xl font-black text-blue-400">100%</div>
                  <div className="text-xs text-slate-400 font-medium">{language === 'tr' ? 'REACH & KKDİK Uyumlu' : 'REACH Compliant'}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-xl md:text-2xl font-black text-teal-400">IMO/ADR</div>
                  <div className="text-xs text-slate-400 font-medium">{language === 'tr' ? 'Tehlikeli Madde Sertifikalı' : 'Dangerous Goods Fleet'}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-xl md:text-2xl font-black text-indigo-400">ISO Tank</div>
                  <div className="text-xs text-slate-400 font-medium">{language === 'tr' ? 'T11/T20 Filo Yetkinliği' : 'T11/T20 Tank Fleet'}</div>
                </div>
                <div className="space-y-1">
                  <div className="text-xl md:text-2xl font-black text-emerald-400">SGS / CoA</div>
                  <div className="text-xs text-slate-400 font-medium">{language === 'tr' ? 'Tahlil Garantili Kalite' : 'Purity Guaranteed'}</div>
                </div>
              </div>

            </div>

            {/* Right Card Column: Interactive Chemical Spec & Fast Quote Card */}
            <div className="lg:col-span-5">
              <div className={cn(
                "p-6 md:p-8 rounded-3xl border shadow-2xl relative backdrop-blur-xl overflow-hidden",
                isDark ? "bg-slate-900/90 border-blue-900/40 shadow-blue-950/40" : "bg-white/95 border-slate-200 shadow-slate-200"
              )}>
                <div className="flex items-center justify-between border-b pb-4 mb-6 border-slate-800/60">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                      <Atom className="w-5 h-5 animate-spin" style={{ animationDuration: '10s' }} />
                    </div>
                    <div>
                      <h3 className="font-bold text-base text-slate-100">{language === 'tr' ? 'Hızlı Kimyasal RFQ & Numune' : 'Fast Chemical RFQ & Sample'}</h3>
                      <p className="text-xs text-slate-400">{language === 'tr' ? 'CAS No & SDS Onaylı Direkt İletişim' : 'CAS No & SDS Verified Instant Response'}</p>
                    </div>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-semibold">
                    Live Status
                  </span>
                </div>

                <div className="space-y-4 text-sm">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5 text-slate-300">
                      {language === 'tr' ? 'Kimyasal Ürün Grubu & CAS No' : 'Chemical Product & CAS No'}
                    </label>
                    <select 
                      value={form.productGroup}
                      onChange={(e) => setForm({ ...form, productGroup: e.target.value })}
                      className={cn("w-full px-4 py-3 rounded-xl border text-sm font-medium focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                    >
                      <option value="Sülfürik Asit (%98) - CAS 7664-93-9">Sülfürik Asit (%98) - CAS 7664-93-9</option>
                      <option value="Sodyum Hidroksit / Kostik Soda - CAS 1310-73-2">Sodyum Hidroksit / Kostik Soda - CAS 1310-73-2</option>
                      <option value="Nitrik Asit (%68) - CAS 7697-37-2">Nitrik Asit (%68) - CAS 7697-37-2</option>
                      <option value="Metanol / IPA / Endüstriyel Alkol - CAS 67-56-1">Metanol / IPA / Endüstriyel Alkol - CAS 67-56-1</option>
                      <option value="BTX Aromatikleri (Benzen/Toluen/Ksilen)">BTX Aromatikleri (Benzen/Toluen/Ksilen)</option>
                      <option value="Titanyum Dioksit (Rutil/Anatasyum)">Titanyum Dioksit (Rutil/Anatasyum)</option>
                      <option value=" Soda Külü / Sodyum Karbonat - CAS 497-19-8">Soda Külü / Sodyum Karbonat - CAS 497-19-8</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold mb-1.5 text-slate-300">
                        {language === 'tr' ? 'Miktar / Hacim' : 'Quantity / Volume'}
                      </label>
                      <input 
                        type="text" 
                        value={form.volume}
                        onChange={(e) => setForm({ ...form, volume: e.target.value })}
                        placeholder="24 Ton / ISO Tank"
                        className={cn("w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1.5 text-slate-300">
                        {language === 'tr' ? 'Ambalaj / Ekipman' : 'Packaging / Tank'}
                      </label>
                      <select 
                        value={form.packagePreference}
                        onChange={(e) => setForm({ ...form, packagePreference: e.target.value })}
                        className={cn("w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                      >
                        <option value="ISO Tank (T11/T20 Certified)">ISO Tank (T11/T20 Certified)</option>
                        <option value="Flexitank (24,000L)">Flexitank (24,000L)</option>
                        <option value="IBC Tank (1000L)">IBC Tank (1000L)</option>
                        <option value="200L Çelik/Plastik Varil">200L Çelik/Plastik Varil</option>
                        <option value="25 kg Torba / Big Bag">25 kg Torba / Big Bag</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold mb-1.5 text-slate-300">
                      {language === 'tr' ? 'E-posta / Telefon' : 'Email / Phone'}
                    </label>
                    <input 
                      type="text" 
                      placeholder="satinalma@sirketiniz.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className={cn("w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                    />
                  </div>

                  <a
                    href="#rfq-chemical-wizard"
                    className="w-full py-3.5 px-4 bg-gradient-to-r from-teal-500 to-blue-600 hover:from-teal-400 hover:to-blue-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 shadow-md shadow-teal-500/20 transition-all text-sm mt-2"
                  >
                    <Zap className="w-4 h-4 fill-current" />
                    <span>{language === 'tr' ? 'Detaylı Teklif Sihirbazına Geçin' : 'Go to Detailed RFQ Wizard'}</span>
                  </a>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    {language === 'tr' ? 'SGS/CoA Garantisi' : 'SGS/CoA Verified'}
                  </span>
                  <span className="flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                    {language === 'tr' ? 'REACH Tescilli' : 'REACH Registered'}
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* PAIN POINTS & SOLUTIONS (Agitate & Solve) SECTION */}
      <section className={cn("py-20 md:py-28 border-b", isDark ? "bg-slate-950 border-slate-800/80" : "bg-slate-100/80 border-slate-200")}>
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16">
          
          <div className="text-center max-w-3xl mx-auto space-y-4 mb-16">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-amber-500/10 border border-amber-500/30 text-amber-400">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>{language === 'tr' ? 'Sektörel Risk Yönetimi & Çözüm' : 'Sectoral Risk Management & Solution'}</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">
              {language === 'tr' 
                ? 'Kimya Tedarik Zincirindeki 3 Kritik Darboğaz ve EXIMERA Çözümü' 
                : '3 Critical Bottlenecks in Chemical Supply & The EXIMERA Solution'}
            </h2>
            <p className={cn("text-base leading-relaxed", isDark ? "text-slate-400" : "text-slate-600")}>
              {language === 'tr'
                ? 'Satın alma ve fabrika yöneticilerinin karşılaştığı regülasyon, tehlikeli madde lojistiği ve saflık sapması krizlerini operasyonel güvencemizle ortadan kaldırıyoruz.'
                : 'Eliminating regulatory holds, dangerous goods transport bottlenecks, and purity variances for procurement officers.'}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {painPoints.map((pt, idx) => {
              const IconComp = pt.icon;
              return (
                <div 
                  key={idx}
                  className={cn(
                    "p-8 rounded-3xl border transition-all duration-300 hover:scale-[1.01] flex flex-col justify-between relative overflow-hidden",
                    isDark ? "bg-slate-900/80 border-slate-800" : "bg-white border-slate-200 shadow-md"
                  )}
                >
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center", 
                        idx === 0 ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-400" :
                        idx === 1 ? "bg-blue-500/10 border border-blue-500/30 text-blue-400" :
                        "bg-amber-500/10 border border-amber-500/30 text-amber-400"
                      )}>
                        <IconComp className="w-6 h-6" />
                      </div>
                      <span className="text-2xl font-black text-slate-600/40">0{idx + 1}</span>
                    </div>

                    <h3 className="text-xl font-bold text-slate-100 leading-snug">{pt.title}</h3>

                    {/* Agitation Box */}
                    <div className={cn("p-4 rounded-xl border text-xs leading-relaxed space-y-1", isDark ? "bg-red-950/20 border-red-900/30 text-red-300" : "bg-red-50 border-red-200 text-red-800")}>
                      <div className="font-bold flex items-center gap-1.5 text-red-400 uppercase tracking-wider text-[10px]">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>{language === 'tr' ? 'Mevcut Sektörel Risk / Acı Noktası' : 'Sectoral Risk / Pain Point'}</span>
                      </div>
                      <p>{pt.agitation}</p>
                    </div>

                    {/* Solution Box */}
                    <div className={cn("p-4 rounded-xl border text-xs leading-relaxed space-y-1", isDark ? "bg-emerald-950/20 border-emerald-900/30 text-emerald-300" : "bg-emerald-50 border-emerald-200 text-emerald-800")}>
                      <div className="font-bold flex items-center gap-1.5 text-emerald-400 uppercase tracking-wider text-[10px]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{language === 'tr' ? 'EXIMERA Stratejik Çözümü' : 'EXIMERA Strategic Solution'}</span>
                      </div>
                      <p>{pt.solution}</p>
                    </div>
                  </div>

                  <div className="pt-6 mt-6 border-t border-slate-800/60 flex items-center justify-between text-xs font-semibold text-blue-400">
                    <span>{language === 'tr' ? 'Mevzuat & Kalite Garantisi' : 'Compliance & Quality Guaranteed'}</span>
                    <ChevronRight className="w-4 h-4" />
                  </div>
                </div>
              );
            })}
          </div>

        </div>
      </section>

      {/* SECTORAL EXPERTISE (Deep Dive & Compliance Matrix) */}
      <section className="py-20 md:py-28 border-b border-slate-800/60 relative overflow-hidden">
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Deep Dive Text */}
            <div className="lg:col-span-6 space-y-6 text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
                <FileCheck className="w-3.5 h-3.5" />
                <span>{language === 'tr' ? 'Teknik Dökümantasyon & Regülasyon Yetkinliği' : 'Technical Documentation & Regulatory Expertise'}</span>
              </div>

              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight leading-tight">
                {language === 'tr' ? (
                  <>
                    REACH, MSDS/SDS ve IMO/ADR Belgelerinde <span className="text-blue-400">%100 Tam Uyum ve Mevzuat Hakimiyeti</span>
                  </>
                ) : (
                  <>
                    100% Full Compliance & Regulatory Mastery in REACH, MSDS/SDS and IMO/ADR
                  </>
                )}
              </h2>

              <p className={cn("text-base leading-relaxed font-normal", isDark ? "text-slate-300" : "text-slate-700")}>
                {language === 'tr'
                  ? 'Kimya sektöründe tedarik zinciri başarısı, hammaddeyi sadece limana ulaştırmak değildir. Tehlikeli maddelerin yasal sorumluluğu, AB REACH (EC 1907/2006) kayıt tescilleri, Türkiye KKDİK sistemi entegrasyonu ve 16 maddelik güncel Güvenlik Bilgi Formu (MSDS/SDS) süreçlerini müşterilerimiz adına eksiksiz yönetiyoruz.'
                  : 'In the chemical industry, supply chain success extends beyond port delivery. We assume complete regulatory accountability for EU REACH, KKDİK registration, 16-section SDS generation, and IMO/ADR dangerous goods documentation.'}
              </p>

              <div className="space-y-3 pt-2">
                {[
                  language === 'tr' ? 'Teknik dökümantasyon yönetimi (CoA, MSDS/SDS, TDS, GHS etiketleme)' : 'Full technical documentation (CoA, MSDS/SDS, TDS, GHS labels)',
                  language === 'tr' ? 'Tonaj kısıtlamasız OR (Only Representative) beyanı ve REACH gümrük tescili' : 'REACH OR (Only Representative) declaration with unlimited tonnage authority',
                  language === 'tr' ? 'IMO Class 3, 6.1, 8 tehlikeli maddelerde sertifikalı ISO Tank & Flexitank servisi' : 'Certified ISO Tank & Flexitank service for IMO Class 3, 6.1, 8 hazardous goods',
                  language === 'tr' ? 'SGS / Bureau Veritas akreditasyonlu bağımsız parti saflık ve nem analizi' : 'SGS / Bureau Veritas accredited independent batch purity & moisture analysis'
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="w-5 h-5 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 mt-0.5 shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-sm font-medium text-slate-200">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Interactive Document Verifier Panel */}
            <div className="lg:col-span-6">
              <div className={cn("p-6 md:p-8 rounded-3xl border shadow-xl", isDark ? "bg-slate-900/90 border-slate-800" : "bg-white border-slate-200")}>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">
                  {language === 'tr' ? 'İnteraktif Kimyasal Belge & Sertifika Doğrulayıcı' : 'Interactive Chemical Document & Compliance Verifier'}
                </div>

                {/* Doc Type Selector Tabs */}
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 p-1.5 rounded-2xl bg-slate-950 border border-slate-800 mb-6 text-xs">
                  {(['reach', 'sds', 'coa', 'imo', 'adr'] as const).map((docKey) => (
                    <button
                      key={docKey}
                      onClick={() => setSelectedDocType(docKey)}
                      className={cn(
                        "py-2 px-1 rounded-xl font-bold uppercase transition-all text-center",
                        selectedDocType === docKey 
                          ? "bg-blue-600 text-white shadow-md shadow-blue-600/30" 
                          : "text-slate-400 hover:text-slate-200 hover:bg-slate-900"
                      )}
                    >
                      {docKey}
                    </button>
                  ))}
                </div>

                {/* Selected Doc Details Box */}
                <div className="space-y-5">
                  <div className="p-5 rounded-2xl bg-blue-950/20 border border-blue-800/40 space-y-2">
                    <h4 className="font-bold text-lg text-blue-300">
                      {docVerifierData[selectedDocType].title}
                    </h4>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {docVerifierData[selectedDocType].desc}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {docVerifierData[selectedDocType].metrics.map((m, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center gap-2 text-xs font-semibold text-slate-200">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>{m}</span>
                      </div>
                    ))}
                  </div>

                  <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      <span className="text-slate-300">{language === 'tr' ? 'Gümrük & Mevzuat Onay Durumu' : 'Customs & Regulatory Status'}</span>
                    </div>
                    <span className="font-bold text-emerald-400 px-2 py-0.5 rounded bg-emerald-500/10 border border-emerald-500/30">
                      APPROVED
                    </span>
                  </div>
                </div>

              </div>
            </div>

          </div>

        </div>
      </section>

      {/* PRODUCT HUB PREVIEW (Seçilmiş Stratejik Ürün Grupları) */}
      <section className={cn("py-20 md:py-28 border-b", isDark ? "bg-slate-950 border-slate-800/80" : "bg-slate-100 border-slate-200")}>
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16">
          
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-blue-500/10 border border-blue-500/30 text-blue-400">
                <Boxes className="w-3.5 h-3.5" />
                <span>{language === 'tr' ? 'Seçilmiş Stratejik Ürün Grupları' : 'Selected Strategic Product Hub'}</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">
                {language === 'tr' ? 'İnorganik ve Organik Kimyasal Portföyümüz' : 'Inorganic & Organic Chemical Portfolio'}
              </h2>
              <p className={cn("text-sm md:text-base", isDark ? "text-slate-400" : "text-slate-600")}>
                {language === 'tr'
                  ? 'Güneydoğu Asya, Orta Doğu, Avrupa ve Amerika kıtalarından doğrudan tescilli üretici ağımızla yüksek saflıkta tedarik edilen hammaddeler.'
                  : 'Sourced directly from certified primary chemical producers across Asia, Middle East, Europe, and Americas.'}
              </p>
            </div>

            {/* Dynamic Link to Full Catalog with Filter Parameter */}
            <a
              href="/tum-sektorler?category=chemical&source=landing_page"
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-sm transition-all shadow-md shadow-blue-600/20 shrink-0"
            >
              <span>{language === 'tr' ? 'Tüm Kimya Kataloğunu Gör' : 'View Full Chemical Catalog'}</span>
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          {/* Main Group Switcher (İnorganik / Organik) */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-8 pb-4 border-b border-slate-800/60">
            
            <div className="flex items-center gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 w-full sm:w-auto">
              <button
                onClick={() => {
                  setActiveMainCategory('inorganic');
                  setActiveSubCategoryFilter('all');
                }}
                className={cn(
                  "flex-1 sm:flex-none px-6 py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2",
                  activeMainCategory === 'inorganic'
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/30"
                    : "text-slate-400 hover:text-slate-200"
                )}
              >
                <FlaskConical className="w-4 h-4" />
                <span>{language === 'tr' ? 'İNORGANİK KİMYASAL ÜRÜNLER' : 'INORGANIC CHEMICALS'}</span>
              </button>

              <button
                onClick={() => {
                  setActiveMainCategory('organic');
                  setActiveSubCategoryFilter('all');
                }}
                className={cn(
                  "flex-1 sm:flex-none px-6 py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2",
                  activeMainCategory === 'organic'
                    ? "bg-gradient-to-r from-teal-500 to-blue-600 text-white shadow-md shadow-teal-500/30"
                    : "text-slate-400 hover:text-slate-200"
                )}
              >
                <Atom className="w-4 h-4" />
                <span>{language === 'tr' ? 'ORGANİK KİMYASAL ÜRÜNLER' : 'ORGANIC CHEMICALS'}</span>
              </button>
            </div>

            {/* Search Input inside Product Hub */}
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder={language === 'tr' ? "Ürün veya CAS No Ara..." : "Search Product or CAS No..."}
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                className={cn(
                  "w-full pl-10 pr-4 py-2.5 rounded-xl border text-xs focus:outline-none focus:ring-2 focus:ring-blue-500",
                  isDark ? "bg-slate-900 border-slate-800 text-slate-100" : "bg-white border-slate-200 text-slate-900"
                )}
              />
            </div>

          </div>

          {/* Sub-Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 text-xs scrollbar-none">
            <button
              onClick={() => setActiveSubCategoryFilter('all')}
              className={cn(
                "px-4 py-2 rounded-xl font-bold whitespace-nowrap border transition-all",
                activeSubCategoryFilter === 'all'
                  ? "bg-slate-200 text-slate-900 border-slate-300 font-extrabold"
                  : "bg-slate-900/60 text-slate-400 border-slate-800 hover:text-slate-200"
              )}
            >
              {language === 'tr' ? 'Tüm Alt Gruplar' : 'All Subgroups'}
            </button>

            {activeMainCategory === 'inorganic' ? (
              <>
                <button onClick={() => setActiveSubCategoryFilter('asitler')} className={cn("px-4 py-2 rounded-xl font-semibold whitespace-nowrap border transition-all", activeSubCategoryFilter === 'asitler' ? "bg-blue-600 text-white border-blue-500" : "bg-slate-900/60 text-slate-400 border-slate-800")}>
                  {language === 'tr' ? 'Temel Endüstriyel Asitler' : 'Industrial Acids'}
                </button>
                <button onClick={() => setActiveSubCategoryFilter('alkaliler')} className={cn("px-4 py-2 rounded-xl font-semibold whitespace-nowrap border transition-all", activeSubCategoryFilter === 'alkaliler' ? "bg-blue-600 text-white border-blue-500" : "bg-slate-900/60 text-slate-400 border-slate-800")}>
                  {language === 'tr' ? 'Alkaliler ve Bazlar' : 'Alkalis & Bases'}
                </button>
                <button onClick={() => setActiveSubCategoryFilter('tuzlar')} className={cn("px-4 py-2 rounded-xl font-semibold whitespace-nowrap border transition-all", activeSubCategoryFilter === 'tuzlar' ? "bg-blue-600 text-white border-blue-500" : "bg-slate-900/60 text-slate-400 border-slate-800")}>
                  {language === 'tr' ? 'Endüstriyel Tuzlar & Mineraller' : 'Industrial Salts'}
                </button>
                <button onClick={() => setActiveSubCategoryFilter('gazlar')} className={cn("px-4 py-2 rounded-xl font-semibold whitespace-nowrap border transition-all", activeSubCategoryFilter === 'gazlar' ? "bg-blue-600 text-white border-blue-500" : "bg-slate-900/60 text-slate-400 border-slate-800")}>
                  {language === 'tr' ? 'Endüstriyel Gazlar' : 'Industrial Gases'}
                </button>
                <button onClick={() => setActiveSubCategoryFilter('oksitler')} className={cn("px-4 py-2 rounded-xl font-semibold whitespace-nowrap border transition-all", activeSubCategoryFilter === 'oksitler' ? "bg-blue-600 text-white border-blue-500" : "bg-slate-900/60 text-slate-400 border-slate-800")}>
                  {language === 'tr' ? 'Metal Oksitler ve Pigmentler' : 'Metal Oxides & Pigments'}
                </button>
              </>
            ) : (
              <>
                <button onClick={() => setActiveSubCategoryFilter('olefinler')} className={cn("px-4 py-2 rounded-xl font-semibold whitespace-nowrap border transition-all", activeSubCategoryFilter === 'olefinler' ? "bg-teal-600 text-white border-teal-500" : "bg-slate-900/60 text-slate-400 border-slate-800")}>
                  {language === 'tr' ? 'Temel Petrokimyasal Yapı Taşları' : 'Olefinic Building Blocks'}
                </button>
                <button onClick={() => setActiveSubCategoryFilter('btx')} className={cn("px-4 py-2 rounded-xl font-semibold whitespace-nowrap border transition-all", activeSubCategoryFilter === 'btx' ? "bg-teal-600 text-white border-teal-500" : "bg-slate-900/60 text-slate-400 border-slate-800")}>
                  {language === 'tr' ? 'Aromatik Kimyasallar (BTX)' : 'Aromatic Solvents (BTX)'}
                </button>
                <button onClick={() => setActiveSubCategoryFilter('alkoller')} className={cn("px-4 py-2 rounded-xl font-semibold whitespace-nowrap border transition-all", activeSubCategoryFilter === 'alkoller' ? "bg-teal-600 text-white border-teal-500" : "bg-slate-900/60 text-slate-400 border-slate-800")}>
                  {language === 'tr' ? 'Endüstriyel Alkoller ve Eterler' : 'Industrial Alcohols'}
                </button>
                <button onClick={() => setActiveSubCategoryFilter('organik-asitler')} className={cn("px-4 py-2 rounded-xl font-semibold whitespace-nowrap border transition-all", activeSubCategoryFilter === 'organik-asitler' ? "bg-teal-600 text-white border-teal-500" : "bg-slate-900/60 text-slate-400 border-slate-800")}>
                  {language === 'tr' ? 'Organik Asitler & Ketonlar' : 'Organic Acids & Ketones'}
                </button>
                <button onClick={() => setActiveSubCategoryFilter('monomerler')} className={cn("px-4 py-2 rounded-xl font-semibold whitespace-nowrap border transition-all", activeSubCategoryFilter === 'monomerler' ? "bg-teal-600 text-white border-teal-500" : "bg-slate-900/60 text-slate-400 border-slate-800")}>
                  {language === 'tr' ? 'Plastik & Reçine Monomerleri' : 'Plastic & Resin Monomers'}
                </button>
              </>
            )}
          </div>

          {/* Product Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProducts.map((prod) => (
              <div
                key={prod.id}
                className={cn(
                  "p-6 rounded-3xl border transition-all duration-300 hover:border-blue-500/50 hover:shadow-xl flex flex-col justify-between group",
                  isDark ? "bg-slate-900/90 border-slate-800" : "bg-white border-slate-200"
                )}
              >
                <div className="space-y-4">
                  
                  {/* Category & CAS Badge */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold px-2.5 py-1 rounded-md bg-blue-500/10 border border-blue-500/30 text-blue-400">
                      {prod.subCategoryTr}
                    </span>
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
                      CAS: {prod.casNo}
                    </span>
                  </div>

                  {/* Product Title */}
                  <h3 className="font-bold text-lg text-slate-100 group-hover:text-blue-400 transition-colors">
                    {prod.nameTr}
                  </h3>

                  {/* Purity & IMO info */}
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between py-1 border-b border-slate-800/60 text-slate-300">
                      <span className="text-slate-400">{language === 'tr' ? 'Saflık Derecesi:' : 'Purity Grade:'}</span>
                      <span className="font-semibold text-emerald-400">{prod.purityGrades}</span>
                    </div>

                    <div className="flex items-center justify-between py-1 border-b border-slate-800/60 text-slate-300">
                      <span className="text-slate-400">{language === 'tr' ? 'Lojistik Sınıfı:' : 'IMO / ADR Class:'}</span>
                      <span className="font-semibold text-amber-400">{prod.imoClass}</span>
                    </div>

                    <div className="flex items-center justify-between py-1 text-slate-300">
                      <span className="text-slate-400">{language === 'tr' ? 'REACH Durumu:' : 'REACH Status:'}</span>
                      <span className="font-semibold text-blue-400">{prod.reachStatus}</span>
                    </div>
                  </div>

                  {/* Packaging Tags */}
                  <div className="pt-1">
                    <span className="text-[10px] text-slate-400 block mb-1 font-semibold uppercase">{language === 'tr' ? 'Ambalaj & Tank Tipleri:' : 'Packaging Types:'}</span>
                    <div className="flex flex-wrap gap-1.5">
                      {prod.packagingOptions.map((pack, pIdx) => (
                        <span key={pIdx} className="text-[10px] px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-300">
                          {pack}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Application Uses */}
                  <p className="text-xs text-slate-400 leading-snug line-clamp-2 italic pt-1">
                    {language === 'tr' ? 'Kullanım Alanı: ' : 'Uses: '}{prod.applications}
                  </p>

                </div>

                {/* Card Footer CTA */}
                <div className="pt-5 mt-5 border-t border-slate-800/60 flex items-center justify-between">
                  <span className="text-xs font-mono text-slate-500">GTİP: {prod.hsCode}</span>
                  <a
                    href="#rfq-chemical-wizard"
                    onClick={() => setForm({ ...form, productGroup: `${prod.nameTr} (CAS: ${prod.casNo})` })}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-400 hover:text-blue-300"
                  >
                    <span>{language === 'tr' ? 'Teklif Al' : 'Request RFQ'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </a>
                </div>

              </div>
            ))}
          </div>

        </div>
      </section>

      {/* CHEMICAL LOGISTICS & TANK ESTIMATOR TOOL */}
      <section className="py-20 md:py-28 border-b border-slate-800/60 relative overflow-hidden">
        <div className="max-w-[1400px] mx-auto px-6 md:px-10 lg:px-16">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            
            {/* Left Header */}
            <div className="lg:col-span-5 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-teal-500/10 border border-teal-500/30 text-teal-400">
                <Gauge className="w-3.5 h-3.5" />
                <span>{language === 'tr' ? 'Operasyonel Lojistik & Tank Simülatörü' : 'Operational Logistics & Tank Simulator'}</span>
              </div>

              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight leading-tight">
                {language === 'tr' ? 'ISO Tank, Flexitank ve Varilli Sevkiyat Maliyet Analizi' : 'ISO Tank, Flexitank & Drum Shipping Cost Analysis'}
              </h2>

              <p className={cn("text-base leading-relaxed", isDark ? "text-slate-300" : "text-slate-700")}>
                {language === 'tr'
                  ? 'Satın alma yöneticileriniz için dökme veya ambalajlı kimyasal sevkiyatlarında en verimli tank tipini, IMO Class gereksinimlerini ve lojistik maliyet projeksiyonunu anında hesaplayın.'
                  : 'Calculate optimal container types, IMO Class logistics overheads, and estimated ocean freight projections instantly.'}
              </p>

              <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
                <div className="flex items-center gap-3">
                  <Truck className="w-5 h-5 text-blue-400" />
                  <div>
                    <div className="text-xs font-bold text-slate-200">{language === 'tr' ? 'Multimodal Tank Lojistiği' : 'Multimodal Tank Logistics'}</div>
                    <div className="text-[11px] text-slate-400">{language === 'tr' ? 'T11 Paslanmaz Çelik ISO Tank, Flexitank, IBC' : 'T11 Stainless Steel ISO Tanks & Flexitanks'}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Estimator Calculator */}
            <div className="lg:col-span-7">
              <div className={cn("p-6 md:p-8 rounded-3xl border shadow-xl space-y-6", isDark ? "bg-slate-900/90 border-slate-800" : "bg-white border-slate-200")}>
                
                <h3 className="font-bold text-lg text-slate-100 flex items-center gap-2">
                  <Sliders className="w-5 h-5 text-blue-400" />
                  <span>{language === 'tr' ? 'Lojistik & Ambalaj Projeksiyonu' : 'Logistics & Packaging Projection'}</span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  
                  {/* Chem Group */}
                  <div>
                    <label className="block text-xs font-semibold mb-2 text-slate-300">
                      {language === 'tr' ? 'Kimyasal Ürün Tipi' : 'Chemical Product Type'}
                    </label>
                    <select
                      value={selectedChemGroup}
                      onChange={(e) => setSelectedChemGroup(e.target.value as any)}
                      className={cn("w-full px-4 py-3 rounded-xl border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                    >
                      <option value="asit">Temel Asitler (Sülfürik / Nitrik - IMO Class 8)</option>
                      <option value="alkali">Alkaliler (Kostik Soda Payet/Sıvı)</option>
                      <option value="solvent">Aromatik Solventler (Metanol/IPA - IMO Class 3)</option>
                      <option value="monomer">Plastik Monomerleri & Reçine Ara Maddeleri</option>
                    </select>
                  </div>

                  {/* Packaging Selection */}
                  <div>
                    <label className="block text-xs font-semibold mb-2 text-slate-300">
                      {language === 'tr' ? 'Ambalaj / Taşıma Ekipmanı' : 'Transport Equipment'}
                    </label>
                    <select
                      value={selectedPackaging}
                      onChange={(e) => setSelectedPackaging(e.target.value as any)}
                      className={cn("w-full px-4 py-3 rounded-xl border text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                    >
                      <option value="isotank">ISO Tank Container (T11 - 24,000L)</option>
                      <option value="flexitank">Flexitank (20ft Konteyner İçi - Tehlikesiz Sıvı)</option>
                      <option value="ibc">IBC Tank (1000L Kompozit)</option>
                      <option value="drum">200L Çelik / PE Varil (Paletli Konteyner)</option>
                    </select>
                  </div>

                </div>

                {/* Quantity Slider */}
                <div>
                  <div className="flex justify-between text-xs font-semibold mb-2">
                    <span className="text-slate-300">{language === 'tr' ? 'Sevkiyat Hacmi / Tonaj:' : 'Shipping Quantity:'}</span>
                    <span className="text-blue-400 font-bold">{selectedVolume} {language === 'tr' ? 'Ton' : 'Tons'}</span>
                  </div>
                  <input
                    type="range"
                    min={10}
                    max={500}
                    step={10}
                    value={selectedVolume}
                    onChange={(e) => setSelectedVolume(Number(e.target.value))}
                    className="w-full accent-blue-500 cursor-pointer"
                  />
                </div>

                {/* Incoterms Switcher */}
                <div>
                  <label className="block text-xs font-semibold mb-2 text-slate-300">
                    {language === 'tr' ? 'Incoterms Teslim Şekli' : 'Incoterms Terms'}
                  </label>
                  <div className="grid grid-cols-4 gap-2 text-xs font-bold">
                    {(['FOB', 'CFR', 'CIF', 'DDP'] as const).map((term) => (
                      <button
                        key={term}
                        onClick={() => setSelectedIncoterm(term)}
                        className={cn(
                          "py-2.5 rounded-xl border transition-all text-center",
                          selectedIncoterm === term
                            ? "bg-blue-600 border-blue-500 text-white shadow-md shadow-blue-600/30"
                            : "bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200"
                        )}
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Cost Projections Result Card */}
                <div className="p-5 rounded-2xl bg-gradient-to-r from-blue-950/40 via-slate-950 to-indigo-950/40 border border-blue-800/40 flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="space-y-1 text-left">
                    <span className="text-[11px] text-slate-400 font-semibold uppercase">{language === 'tr' ? 'Tahmini Navlun & Operasyon Bütçesi' : 'Estimated Freight & Ops Budget'}</span>
                    <div className="text-3xl font-black text-blue-400">
                      ${totalEst.toLocaleString()} <span className="text-xs text-slate-400 font-normal">(${unitEst}/Ton)</span>
                    </div>
                    <p className="text-[10px] text-slate-400">
                      * {language === 'tr' ? 'IMO Class, Gümrükleme, SDS Hazırlığı ve ISO Tank Temizleme Dahil Projeksiyondur.' : 'Includes IMO clearance, SDS generation, and ISO Tank prep.'}
                    </p>
                  </div>

                  <a
                    href="#rfq-chemical-wizard"
                    className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs whitespace-nowrap shadow-md shadow-emerald-600/20"
                  >
                    {language === 'tr' ? 'Resmi Teklife Dönüştür' : 'Convert to Official Quote'}
                  </a>
                </div>

              </div>
            </div>

          </div>

        </div>
      </section>

      {/* FAST RFQ & SAMPLE WIZARD (Teklif ve Numune İstem Sihirbazı) */}
      <section id="rfq-chemical-wizard" className={cn("py-20 md:py-28 border-b", isDark ? "bg-slate-950 border-slate-800/80" : "bg-slate-100 border-slate-200")}>
        <div className="max-w-[1000px] mx-auto px-6 md:px-10">
          
          <div className="text-center space-y-4 mb-12">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-blue-500/10 border border-blue-500/30 text-blue-400">
              <Mail className="w-3.5 h-3.5" />
              <span>{language === 'tr' ? 'Stratejik RFQ & Numune Sihirbazı' : 'Strategic RFQ & Sample Request Wizard'}</span>
            </div>
            <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight">
              {language === 'tr' ? 'Kimyasal Hammadde ve Lojistik Fiyat Teklifi Alın' : 'Request Chemical Raw Material & Freight Quote'}
            </h2>
            <p className={cn("text-sm md:text-base max-w-xl mx-auto", isDark ? "text-slate-400" : "text-slate-600")}>
              {language === 'tr'
                ? 'Gerekli ürün speklerinizi ve regülasyon taleplerinizi iletin, satış mühendislerimiz 2 saat içinde detaylı teklif bülteninizi hazırlasın.'
                : 'Provide chemical specifications and regulatory requirements. Our sales engineers will respond within 2 hours.'}
            </p>
          </div>

          <div className={cn("p-8 md:p-10 rounded-3xl border shadow-2xl relative", isDark ? "bg-slate-900/90 border-slate-800" : "bg-white border-slate-200")}>
            
            {/* Form Step Indicator */}
            <div className="flex items-center justify-between mb-8 pb-6 border-b border-slate-800/60 text-xs font-bold">
              <div className={cn("flex items-center gap-2", formStep >= 1 ? "text-blue-400" : "text-slate-500")}>
                <span className={cn("w-6 h-6 rounded-full flex items-center justify-center border text-xs", formStep >= 1 ? "bg-blue-600 border-blue-500 text-white" : "border-slate-700")}>1</span>
                <span>{language === 'tr' ? 'Ürün & CAS No' : 'Product & CAS'}</span>
              </div>
              <div className="h-0.5 flex-1 mx-4 bg-slate-800" />
              <div className={cn("flex items-center gap-2", formStep >= 2 ? "text-blue-400" : "text-slate-500")}>
                <span className={cn("w-6 h-6 rounded-full flex items-center justify-center border text-xs", formStep >= 2 ? "bg-blue-600 border-blue-500 text-white" : "border-slate-700")}>2</span>
                <span>{language === 'tr' ? 'Lojistik & Ambalaj' : 'Logistics & Packaging'}</span>
              </div>
              <div className="h-0.5 flex-1 mx-4 bg-slate-800" />
              <div className={cn("flex items-center gap-2", formStep >= 3 ? "text-blue-400" : "text-slate-500")}>
                <span className={cn("w-6 h-6 rounded-full flex items-center justify-center border text-xs", formStep >= 3 ? "bg-blue-600 border-blue-500 text-white" : "border-slate-700")}>3</span>
                <span>{language === 'tr' ? 'Kurumsal İletişim' : 'Corporate Info'}</span>
              </div>
            </div>

            {formSent ? (
              <div className="text-center py-12 space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold text-slate-100">{language === 'tr' ? 'Teklif Talebiniz Başarıyla Alındı!' : 'RFQ Successfully Submitted!'}</h3>
                <p className="text-sm text-slate-400 max-w-md mx-auto">
                  {language === 'tr' 
                    ? 'Kimya sektörü satış direktörümüz REACH belgeleri, MSDS ve tescilli fiyat teklifinizi e-posta adresinize ve telefonunuza iletecektir.'
                    : 'Our chemical sales director will review your specifications and email the complete REACH compliant quotation package.'}
                </p>
                <button
                  onClick={() => {
                    setFormSent(false);
                    setFormStep(1);
                  }}
                  className="px-6 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs mt-4"
                >
                  {language === 'tr' ? 'Yeni Talep Oluştur' : 'Submit New Request'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleFormSubmit} className="space-y-6">
                
                {/* STEP 1 */}
                {formStep === 1 && (
                  <div className="space-y-5">
                    <div>
                      <label className="block text-xs font-semibold mb-2 text-slate-300">
                        {language === 'tr' ? 'Hangi Kimyasal Hammaddeyi İstediniz?' : 'Chemical Raw Material Required'}
                      </label>
                      <input
                        type="text"
                        value={form.productGroup}
                        onChange={(e) => setForm({ ...form, productGroup: e.target.value })}
                        placeholder="Örn: Sülfürik Asit (%98), Kostik Soda Payet, Metanol..."
                        className={cn("w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold mb-2 text-slate-300">
                          {language === 'tr' ? 'Talep Edilen Miktar / Tonaj' : 'Required Quantity'}
                        </label>
                        <input
                          type="text"
                          value={form.volume}
                          onChange={(e) => setForm({ ...form, volume: e.target.value })}
                          placeholder="Örn: 24 Ton / 100 Ton"
                          className={cn("w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold mb-2 text-slate-300">
                          {language === 'tr' ? 'Regülasyon / Sertifika Talebi' : 'Regulatory Requests'}
                        </label>
                        <select
                          className={cn("w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                        >
                          <option>{language === 'tr' ? 'REACH & KKDİK Uyum Onayı İstiyorum' : 'REACH Compliance Required'}</option>
                          <option>{language === 'tr' ? '16 Maddelik Türkçe MSDS / SDS Formu' : 'Full 16-Section SDS Required'}</option>
                          <option>{language === 'tr' ? 'SGS / Bureau Veritas Partisel CoA Tahlili' : 'SGS Independent CoA Analysis'}</option>
                          <option>{language === 'tr' ? 'Tümü (Tam Regülasyon Paketi)' : 'All (Full Compliance Package)'}</option>
                        </select>
                      </div>
                    </div>

                    <div className="pt-4 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setFormStep(2)}
                        className="px-8 py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-sm flex items-center gap-2"
                      >
                        <span>{language === 'tr' ? 'Lojistik Adımına Geç' : 'Next to Logistics'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 2 */}
                {formStep === 2 && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold mb-2 text-slate-300">
                          {language === 'tr' ? 'Ambalaj & Tank Tercihi' : 'Packaging & Tank Preference'}
                        </label>
                        <select
                          value={form.packagePreference}
                          onChange={(e) => setForm({ ...form, packagePreference: e.target.value })}
                          className={cn("w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                        >
                          <option value="ISO Tank (T11/T20 Certified)">ISO Tank (T11/T20 Certified)</option>
                          <option value="Flexitank (24,000L)">Flexitank (24,000L)</option>
                          <option value="IBC Tank (1000L)">IBC Tank (1000L)</option>
                          <option value="200L Çelik/PE Varil">200L Çelik/PE Varil</option>
                          <option value="25 kg Torba / Big Bag">25 kg Torba / Big Bag</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold mb-2 text-slate-300">
                          {language === 'tr' ? 'Incoterms Teslim Koşulu' : 'Incoterms Term'}
                        </label>
                        <select
                          value={form.incoterm}
                          onChange={(e) => setForm({ ...form, incoterm: e.target.value })}
                          className={cn("w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                        >
                          <option value="CIF - Cost, Insurance & Freight">CIF - Cost, Insurance & Freight</option>
                          <option value="FOB - Free on Board">FOB - Free on Board</option>
                          <option value="CFR - Cost & Freight">CFR - Cost & Freight</option>
                          <option value="DDP - Delivered Duty Paid (Fabrika Teslim)">DDP - Delivered Duty Paid</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-2 text-slate-300">
                        {language === 'tr' ? 'Hedef Liman veya Fabrika Adresi' : 'Destination Port or Facility'}
                      </label>
                      <input
                        type="text"
                        value={form.destinationPort}
                        onChange={(e) => setForm({ ...form, destinationPort: e.target.value })}
                        placeholder="Örn: Ambarlı Limanı / Gebze Organize Sanayi Bölgesi"
                        className={cn("w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                      />
                    </div>

                    <div className="pt-4 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setFormStep(1)}
                        className="px-6 py-3.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-sm"
                      >
                        {language === 'tr' ? 'Geri' : 'Back'}
                      </button>

                      <button
                        type="button"
                        onClick={() => setFormStep(3)}
                        className="px-8 py-3.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-sm flex items-center gap-2"
                      >
                        <span>{language === 'tr' ? 'İletişim Adımına Geç' : 'Next to Contact'}</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 3 */}
                {formStep === 3 && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold mb-2 text-slate-300">
                          {language === 'tr' ? 'Ad Soyad' : 'Full Name'}
                        </label>
                        <input
                          type="text"
                          required
                          value={form.name}
                          onChange={(e) => setForm({ ...form, name: e.target.value })}
                          placeholder="Ahmet Yılmaz"
                          className={cn("w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold mb-2 text-slate-300">
                          {language === 'tr' ? 'Şirket Ünvanı' : 'Company Name'}
                        </label>
                        <input
                          type="text"
                          required
                          value={form.company}
                          onChange={(e) => setForm({ ...form, company: e.target.value })}
                          placeholder="ABC Kimya Sanayi A.Ş."
                          className={cn("w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold mb-2 text-slate-300">
                          {language === 'tr' ? 'E-posta Adresi' : 'Email Address'}
                        </label>
                        <input
                          type="email"
                          required
                          value={form.email}
                          onChange={(e) => setForm({ ...form, email: e.target.value })}
                          placeholder="satinalma@abckimya.com"
                          className={cn("w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold mb-2 text-slate-300">
                          {language === 'tr' ? 'Telefon Numarası' : 'Phone Number'}
                        </label>
                        <input
                          type="tel"
                          required
                          value={form.phone}
                          onChange={(e) => setForm({ ...form, phone: e.target.value })}
                          placeholder="+90 532 000 00 00"
                          className={cn("w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-2 text-slate-300">
                        {language === 'tr' ? 'İlave Teknik Notlar / Özel İstenen Analizler' : 'Additional Technical Notes'}
                      </label>
                      <textarea
                        rows={3}
                        value={form.notes}
                        onChange={(e) => setForm({ ...form, notes: e.target.value })}
                        placeholder={language === 'tr' ? "Saflık derecesi, maks nem toleransı veya tesis teslim tarihi gereksinimleri..." : "Purity degree, moisture tolerances, delivery timelines..."}
                        className={cn("w-full px-4 py-3 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-blue-500", isDark ? "bg-slate-950 border-slate-800 text-slate-100" : "bg-slate-50 border-slate-200 text-slate-900")}
                      />
                    </div>

                    <div className="pt-4 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => setFormStep(2)}
                        className="px-6 py-3.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-sm"
                      >
                        {language === 'tr' ? 'Geri' : 'Back'}
                      </button>

                      <button
                        type="submit"
                        disabled={formLoading}
                        className="px-10 py-3.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold rounded-xl text-sm flex items-center gap-2 shadow-lg shadow-emerald-500/30"
                      >
                        {formLoading ? (
                          <span>{language === 'tr' ? 'Gönderiliyor...' : 'Submitting...'}</span>
                        ) : (
                          <>
                            <Send className="w-4 h-4" />
                            <span>{language === 'tr' ? 'Teklif Talebini Tamamla' : 'Submit Official RFQ'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

              </form>
            )}

          </div>

        </div>
      </section>

      {/* AI AGENT PERSONA & LIVE CHATBOT SECTION */}
      <section className="py-20 md:py-28 relative overflow-hidden">
        <div className="max-w-[1200px] mx-auto px-6 md:px-10">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            
            {/* Left AI Persona Description */}
            <div className="lg:col-span-5 space-y-6 text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold bg-blue-500/10 border border-blue-500/30 text-blue-400">
                <Bot className="w-3.5 h-3.5" />
                <span>{language === 'tr' ? 'Kimya & Regülasyon AI Asistanı' : 'Chemical & Regulation AI Agent'}</span>
              </div>

              <h2 className="text-3xl font-extrabold tracking-tight">
                {language === 'tr' ? '7/24 Teknik Danışmanınız: EXIMERA Kimya AI' : 'Your 24/7 Technical Advisor: EXIMERA Chemical AI'}
              </h2>

              <p className={cn("text-sm leading-relaxed", isDark ? "text-slate-300" : "text-slate-700")}>
                {language === 'tr'
                  ? 'CAS Numarası tescilleri, AB REACH (EC 1907/2006) ve KKDİK yükümlülükleri, IMO Class 3/6.1/8 tehlikeli madde lojistiği ve ISO Tank taşıma spesifikasyonlarında eğitilmiş yapay zeka ajanımız canlı yanıt veriyor.'
                  : 'Trained on CAS registration specs, EU REACH compliance, IMO Class 3/6.1/8 dangerous goods logistics, and ISO Tank specs.'}
              </p>

              {/* Sample Question Chips */}
              <div className="space-y-2 pt-2">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">{language === 'tr' ? 'Örnek Soru Şablonları:' : 'Sample Questions:'}</div>
                <div className="flex flex-wrap gap-2">
                  {[
                    language === 'tr' ? "REACH ve KKDİK tescili için süreç nasıl işliyor?" : "How does REACH registration process work?",
                    language === 'tr' ? "ISO Tank ile Flexitank arasındaki taşıma avantajları nelerdir?" : "What are the ISO Tank vs Flexitank transport benefits?",
                    language === 'tr' ? "Kostik Soda (Sodyum Hidroksit) saflık ve ambalaj seçenekleri?" : "Caustic Soda purity and packaging options?",
                    language === 'tr' ? "Sülfürik Asit için IMO Class ve ADR lojistik şartları?" : "Sulfuric Acid IMO Class and ADR requirements?"
                  ].map((q, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(q)}
                      className="text-xs px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-blue-300 hover:border-blue-500 transition-all text-left"
                    >
                      "{q}"
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Chatbot Widget Box */}
            <div className="lg:col-span-7">
              <div className={cn("rounded-3xl border shadow-2xl flex flex-col h-[520px] overflow-hidden", isDark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200")}>
                
                {/* Chat Header */}
                <div className="p-4 border-b border-slate-800 bg-slate-950 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 font-bold">
                      <FlaskConical className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-100">EXIMERA Chemical AI Agent</div>
                      <div className="text-[10px] text-emerald-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                        <span>Online (context: chemical_industry_expert)</span>
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/30 font-mono">
                    v2.4 REACH-Enabled
                  </span>
                </div>

                {/* Messages Body */}
                <div className="flex-1 p-4 overflow-y-auto space-y-4 text-xs font-normal">
                  {messages.map((m, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        "flex flex-col max-w-[85%] rounded-2xl p-3.5 space-y-1",
                        m.sender === 'user'
                          ? "ml-auto bg-blue-600 text-white rounded-br-none"
                          : "mr-auto bg-slate-950 border border-slate-800 text-slate-200 rounded-bl-none"
                      )}
                    >
                      <p className="leading-relaxed">{m.text}</p>
                      <span className="text-[9px] opacity-60 self-end">{m.timestamp}</span>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                {/* Chat Input Bar */}
                <div className="p-3 border-t border-slate-800 bg-slate-950 flex items-center gap-2">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder={language === 'tr' ? "Kimyasal ürün, CAS No veya SDS sorun..." : "Ask chemical product, CAS No or SDS..."}
                    className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    onClick={() => handleSendMessage()}
                    className="p-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-all"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>

              </div>
            </div>

          </div>

        </div>
      </section>

    </div>
  );
}
