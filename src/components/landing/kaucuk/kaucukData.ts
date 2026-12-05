export interface RubberProductSpec {
  id: string;
  name: string;
  category: 'natural-rubber' | 'synthetic-rubber' | 'latex' | 'rubber-compound' | 'rubber-chemicals' | 'carbon-black' | 'recycled-rubber';
  rubberType: string; // TSR, SVR, RSS, SBR, BR, NBR, EPDM, CR, IIR, Latex, Compound, Carbon Black, Chemical, Reclaimed
  grade: string;
  polymerType?: string;
  mooneyViscosity?: string; // e.g. "ML(1+4) 100°C: 60 - 75"
  keySpecs: { label: string; value: string }[];
  applications: string[];
  origin: string;
  packaging: string;
  moq: string;
  availability: 'Stokta Var' | 'Sözleşmeli Tedarik' | 'Sipariş Üzerine Sevk';
  leadTime: string;
  tdsAvailable: boolean;
  coaAvailable: boolean;
  msdsAvailable: boolean;
  description: string;
}

export const RUBBER_CATEGORIES = [
  {
    id: 'natural-rubber',
    title: 'Doğal Kauçuk (Natural Rubber)',
    shortTitle: 'Doğal Kauçuk',
    icon: '🌳',
    description: 'TSR20, TSR10, SVR 3L, SVR 10, RSS 1, RSS 3 ve CV grade dökme ve balyalanmış yüksek saflıkta doğal kauçuklar.',
    featuredGrades: ['TSR20', 'TSR10', 'SVR 3L', 'SVR 10', 'RSS 1', 'RSS 3']
  },
  {
    id: 'synthetic-rubber',
    title: 'Sentetik Kauçuk (Synthetic Rubber)',
    shortTitle: 'Sentetik Kauçuk',
    icon: '⚙️',
    description: 'SBR 1502, SBR 1712, BR 9000, NBR, EPDM, Chloroprene (CR) ve Butyl (IIR/BIIR) sentetik polimer çözümleri.',
    featuredGrades: ['SBR 1502', 'SBR 1712', 'BR 9000', 'NBR 3345', 'EPDM 5050', 'CIIR 1066']
  },
  {
    id: 'latex',
    title: 'Kauçuk Lateks (Rubber Latex)',
    shortTitle: 'Lateks',
    icon: '🥛',
    description: '%60 DRC Santrifüjlenmiş Doğal Lateks, Nitril Lateks (NBR Latex) ve SBR Lateks likit polimer emulsiyonları.',
    featuredGrades: ['NR Latex 60% DRC', 'Nitrile Latex', 'SBR Latex']
  },
  {
    id: 'rubber-compound',
    title: 'Kauçuk Compound (Hamur & Karışım)',
    shortTitle: 'Compound',
    icon: '🧪',
    description: 'Otomotiv, sızdırmazlık, fitil, konveyör bant ve genel kauçuk sanayi için hazır ve özel formüle edilmiş hamurlar.',
    featuredGrades: ['EPDM Compound', 'NBR Compound', 'NR/SBR Compound', 'CR Compound']
  },
  {
    id: 'rubber-chemicals',
    title: 'Kauçuk Kimyasalları & Katkıları',
    shortTitle: 'Kimyasallar & Katkılar',
    icon: '⚗️',
    description: 'Vulkanizasyon hızlandırıcılar (CBS, MBT), kükürt, çinko oksit, stearik asit, antioksidanlar (6PPD, TMQ) ve proses yardımcıları.',
    featuredGrades: ['Accelerator CBS', 'Insoluble Sulfur', 'Zinc Oxide 99.5%', 'Antioxidant 6PPD']
  },
  {
    id: 'carbon-black',
    title: 'Karbon Siyahı & Dolgu Malzemeleri',
    shortTitle: 'Karbon Siyahı & Dolgu',
    icon: '⚫',
    description: 'N220, N330, N550, N660 serisi yüksek mukavemetli karbon siyahı, çöktürülmüş silika ve kalsiyum karbonat dolgular.',
    featuredGrades: ['Carbon Black N330', 'Carbon Black N220', 'Carbon Black N550', 'Precipitated Silica']
  },
  {
    id: 'recycled-rubber',
    title: 'Geri Dönüştürülmüş & Reclaimed Kauçuk',
    shortTitle: 'Reclaimed & Rejenere',
    icon: '♻️',
    description: 'Çevre dostu maliyet avantajlı Reclaimed Whole Tire Rubber, EPDM Reclaim ve kauçuk granülleri.',
    featuredGrades: ['Reclaimed Whole Tire', 'EPDM Reclaim', 'Crumb Rubber 30-40 Mesh']
  }
];

export const RUBBER_TYPE_FINDER_LIST = [
  { id: 'all', name: 'Tüm Kauçuk Türleri' },
  { id: 'TSR', name: 'TSR (Technically Specified Rubber)' },
  { id: 'SVR', name: 'SVR (Vietnamese Standard Rubber)' },
  { id: 'RSS', name: 'RSS (Ribbed Smoked Sheets)' },
  { id: 'SBR', name: 'SBR (Styrene Butadiene Rubber)' },
  { id: 'BR', name: 'BR (Polybutadiene Rubber)' },
  { id: 'NBR', name: 'NBR (Nitrile Butadiene Rubber)' },
  { id: 'EPDM', name: 'EPDM (Ethylene Propylene Diene)' },
  { id: 'CR', name: 'CR (Chloroprene Rubber)' },
  { id: 'IIR', name: 'IIR / Butyl Rubber' },
  { id: 'Latex', name: 'Lateks (Liquid Latex)' },
  { id: 'Compound', name: 'Kauçuk Compound (Hamur)' },
  { id: 'Carbon Black', name: 'Karbon Siyahı (Carbon Black)' },
  { id: 'Chemicals', name: 'Vulkanizasyon & Katkılar' },
  { id: 'Reclaimed', name: 'Rejenere / Reclaimed Kauçuk' }
];

export const GRADE_FINDER_LIST = [
  'TSR20', 'TSR10', 'SVR 3L', 'SVR 10', 'SVR 20', 'RSS 1', 'RSS 3', 'RSS 5',
  'SBR 1502', 'SBR 1712', 'BR 9000', 'NBR 3345', 'EPDM 5050', 'CIIR 1066',
  'NR Latex 60%', 'Carbon Black N330', 'Carbon Black N220', 'Carbon Black N550',
  'Accelerator CBS', 'Antioxidant 6PPD', 'Active Zinc Oxide', 'Reclaimed Whole Tire'
];

export const APPLICATION_FINDER_LIST = [
  { id: 'all', name: 'Tüm Uygulama Alanları' },
  { id: 'tire', name: 'Otomobil, Kamyon ve İş Makinesi Lastiği' },
  { id: 'automotive', name: 'Otomotiv Sızdırmazlık & Titreşim Sönümleme' },
  { id: 'hoses-belts', name: 'Endüstriyel Hortum & Konveyör Bantlar' },
  { id: 'seals-gaskets', name: 'Statik ve Dinamik Sızdırmazlık Contaları & O-Ring' },
  { id: 'profiles', name: 'Ekstrüzyon Profiller & Fitil Sistemleri' },
  { id: 'footwear', name: 'Ayakkabı Tabanı & Tabanlık' },
  { id: 'cables', name: 'Kablo Kılıfı & Elektrik İzolasyonu' },
  { id: 'construction', name: 'İnşaat, Köprü & Yapı İzolasyon Takozları' },
  { id: 'adhesives-dip', name: 'Yapıştırıcı, Solüsyon & Daldırma Ürünler (Eldiven vb.)' }
];

export const TECHNICAL_PARAM_FINDER_LIST = [
  { id: 'mooney', name: 'Mooney Viskozitesi (ML 1+4)' },
  { id: 'pri', name: 'PRI (Plasticity Retention Index)' },
  { id: 'dirt', name: 'Kir Oranı (Dirt Content %)' },
  { id: 'styrene', name: 'Bağlı Stiren Oranı (Bound Styrene %)' },
  { id: 'acn', name: 'Akrilonitril Oranı (ACN Content %)' },
  { id: 'ethylene', name: 'Etilen Oranı (Ethylene %)' },
  { id: 'drc', name: 'Kuru Kauçuk Oranı (DRC %)' },
  { id: 'iodine', name: 'İyot Yutma Sayısı (Iodine Number)' }
];

export const RUBBER_PRODUCTS_CATALOG: RubberProductSpec[] = [
  {
    id: 'prod-tsr20',
    name: 'TSR 20 Doğal Kauçuk (Technically Specified Rubber)',
    category: 'natural-rubber',
    rubberType: 'TSR',
    grade: 'TSR20',
    polymerType: 'Natural Polyisoprene (1,4-cis polyisoprene)',
    mooneyViscosity: 'ML(1+4) 100°C: 60 - 75',
    keySpecs: [
      { label: 'Kir İçeriği (Dirt Content)', value: 'max 0.16 wt%' },
      { label: 'Kül İçeriği (Ash Content)', value: 'max 0.80 wt%' },
      { label: 'Uçucu Madde (Volatile Matter)', value: 'max 0.80 wt%' },
      { label: 'Azot İçeriği (Nitrogen)', value: 'max 0.60 wt%' },
      { label: 'PRI (Plasticity Retention Index)', value: 'min 40' },
      { label: 'İlk Plastisite (Po)', value: 'min 30' }
    ],
    applications: ['Otomobil ve Ağır Vasıta Lastikleri', 'Konveyör Bantları', 'Endüstriyel Ağır Hizmet Takozları', 'Kauçuk Hamuru Harmanları'],
    origin: 'Endonezya / Malezya / Tayland',
    packaging: '35 kg / Balya, 1.26 Ton / Shrink Wrap Ahşap veya Metal Palet (36 Balya)',
    moq: '1 x 20ft FCL (Yaklaşık 20.16 - 21.6 Ton)',
    availability: 'Stokta Var',
    leadTime: 'Liman Teslimat 5-10 Gün / Import Kontrat 20-30 Gün',
    tdsAvailable: true,
    coaAvailable: true,
    msdsAvailable: true,
    description: 'TSR 20, küresel oto lastik ve endüstriyel kauçuk üretiminde en yaygın kullanılan standart doğal kauçuk grade’idir. Yüksek dinamik esneklik ve yırtılma direnci sunar.'
  },
  {
    id: 'prod-svr3l',
    name: 'SVR 3L Vietnam Standart Doğal Kauçuk',
    category: 'natural-rubber',
    rubberType: 'SVR',
    grade: 'SVR 3L',
    polymerType: 'Natural Polyisoprene High Purity',
    mooneyViscosity: 'ML(1+4) 100°C: 60 - 70',
    keySpecs: [
      { label: 'Renk Kodu (Lovibond Color)', value: 'max 6.0' },
      { label: 'Kir İçeriği (Dirt Content)', value: 'max 0.03 wt%' },
      { label: 'Kül İçeriği (Ash Content)', value: 'max 0.50 wt%' },
      { label: 'PRI (Plasticity Retention Index)', value: 'min 60' },
      { label: 'Uçucu Madde', value: 'max 0.80 wt%' }
    ],
    applications: ['Açık Renkli ve Şeffaf Kauçuk Parçalar', 'Ayakkabı Tabanı', 'Otomotiv Sızdırmazlık Profilleri', 'Medikal ve Tüketim Ürünleri'],
    origin: 'Vietnam',
    packaging: '33.33 kg / Balya, 1.26 Ton / Palet (38 Balya)',
    moq: '1 x 20ft FCL (20.16 Ton)',
    availability: 'Stokta Var',
    leadTime: 'Liman Teslimat 3-7 Gün',
    tdsAvailable: true,
    coaAvailable: true,
    msdsAvailable: true,
    description: 'SVR 3L, yüksek saflıkta ve açık sarı/açık kahve renk homojenliğine sahip premium Vietnam doğal kauçuk grade’idir. Şeffaf ve renkli kauçuk parçalarında tercih edilir.'
  },
  {
    id: 'prod-rss3',
    name: 'RSS 3 Ribbed Smoked Sheet (Fümige Doğal Kauçuk Tabakası)',
    category: 'natural-rubber',
    rubberType: 'RSS',
    grade: 'RSS 3',
    polymerType: 'Natural Smoked Sheet Rubber',
    mooneyViscosity: 'ML(1+4) 100°C: 65 - 80',
    keySpecs: [
      { label: 'Görünüm ve Sınıf', value: 'RSS 3 Standart Smoke Sheet' },
      { label: 'Nem İçeriği', value: 'max 0.80%' },
      { label: 'Leke ve Kabarcık Kontrolü', value: 'Kabul Edilebilir Limitlerde Homojen' },
      { label: 'Bkz. ISO 2000 / Green Book', value: 'Tam Uyumlu Sertifikalı' }
    ],
    applications: ['Süper Yüksek Yırtılma Dirençli Lastik Dişleri', 'Konveyör Bant Yüzeyleri', 'Kauçuk Ayakkabı ve Tabakalar', 'Contalık Tabaka Kauçuklar'],
    origin: 'Tayland / Vietnam',
    packaging: '111.11 kg Preslenmiş Balya veya 50 kg Balyalar',
    moq: '19.2 Ton / 20ft FCL',
    availability: 'Stokta Var',
    leadTime: '5-12 Gün',
    tdsAvailable: true,
    coaAvailable: true,
    msdsAvailable: true,
    description: 'RSS 3, mekanik dumanlama pres yöntemiyle işlenmiş, mükemmel modül, gerilme ve aşınma mukavemetine sahip geleneksel yaprak doğal kauçuk ürünüdür.'
  },
  {
    id: 'prod-sbr1502',
    name: 'SBR 1502 Sentetik Bütadien Stiren Kauçuk (Emülsiyon SBR)',
    category: 'synthetic-rubber',
    rubberType: 'SBR',
    grade: 'SBR 1502',
    polymerType: 'Cold Polymerized Emulsion SBR (Non-Staining)',
    mooneyViscosity: 'ML(1+4) 100°C: 46 - 58',
    keySpecs: [
      { label: 'Bağlı Stiren (Bound Styrene)', value: '22.5% - 24.5%' },
      { label: 'Uçucu Madde (Volatile Matter)', value: 'max 0.75%' },
      { label: 'Kül Oranı (Ash)', value: 'max 0.50%' },
      { label: 'Leke Yapmayan Antioksidan', value: 'İçerir (Non-Staining)' }
    ],
    applications: ['Açık Renkli Otomotiv Parçaları', 'Ayakkabı Tabanı', 'Hortum ve Profil Ekstrüzyonu', 'Teknik Kauçuk Eşya ve Spor Gereçleri'],
    origin: 'Güney Kore / Tayvan / AB',
    packaging: '35 kg Balya, PE Film Kaplı, 1.05 Ton Ahşap/Palet Box',
    moq: '1 Palet (1.05 Ton) / Kamyon / Konteyner',
    availability: 'Stokta Var',
    leadTime: 'Hemen Teslim (24-48 Saat)',
    tdsAvailable: true,
    coaAvailable: true,
    msdsAvailable: true,
    description: 'SBR 1502, leke yapmayan soğuk polimerizasyon emülsiyon stiren bütadien kauçuktur. Mükemmel işlenebilirlik, aşınma direnci ve renk stabilitesi sağlar.'
  },
  {
    id: 'prod-sbr1712',
    name: 'SBR 1712 Yağlı Sentetik Kauçuk (Oil-Extended SBR)',
    category: 'synthetic-rubber',
    rubberType: 'SBR',
    grade: 'SBR 1712',
    polymerType: 'Oil-Extended Emulsion SBR (37.5 phr Aromatic/TDAE Oil)',
    mooneyViscosity: 'ML(1+4) 100°C: 42 - 52',
    keySpecs: [
      { label: 'Bağlı Stiren (Bound Styrene)', value: '22.5% - 24.5%' },
      { label: 'Yağ İçeriği (TDAE / High Aromatic)', value: '26.0% - 29.0% (37.5 phr)' },
      { label: 'Uçucu Madde', value: 'max 0.75%' },
      { label: 'Kül Oranı', value: 'max 0.50%' }
    ],
    applications: ['Otomobil ve Kamyon Lastiği Sırtı (Tire Tread)', 'Konveyör Bant Kaplamaları', 'Ağır Hizmet Kauçuk Levhaları', 'Yüksek Aşınma Miktarlı Ürünler'],
    origin: 'Güney Kore / Çin / Rusya',
    packaging: '35 kg Balya, 1.05 Ton Paletli Kutu',
    moq: '1.05 Ton veya 20ft FCL (21 Ton)',
    availability: 'Stokta Var',
    leadTime: '3-7 Gün',
    tdsAvailable: true,
    coaAvailable: true,
    msdsAvailable: true,
    description: 'SBR 1712, 37.5 phr TDAE/aromatik yağ ile proses edilmiş ekonomik ve yüksek aşınma dirençli genel kullanım sentetik kauçuk ürünüdür.'
  },
  {
    id: 'prod-br9000',
    name: 'BR 9000 High Cis Polybutadiene Rubber (Bütadien Kauçuk)',
    category: 'synthetic-rubber',
    rubberType: 'BR',
    grade: 'BR 9000',
    polymerType: 'High Cis-1,4 Polybutadiene Rubber (Cobalt/Neodymium catalyst)',
    mooneyViscosity: 'ML(1+4) 100°C: 43 - 51',
    keySpecs: [
      { label: 'Cis-1,4 İçeriği', value: 'min 96.0%' },
      { label: 'Uçucu Madde', value: 'max 0.50%' },
      { label: 'Kül Oranı', value: 'max 0.30%' },
      { label: 'Soğuk Akma Direnci', value: 'Mükemmel' }
    ],
    applications: ['Otomobil Lastiği Yanak ve Sırt Karışımları', 'Golf Topu ve Yüksek Esneklik Ürünleri', 'Ayakkabı Tabanı', 'Darbe Dayanımlı Polistiren (HIPS) Modifikasyonu'],
    origin: 'Güney Kore / Rusya / Tayvan',
    packaging: '35 kg Balya, PE Film Wrap, 1.05 Ton Palet',
    moq: '1.05 Ton',
    availability: 'Stokta Var',
    leadTime: '2-5 Gün',
    tdsAvailable: true,
    coaAvailable: true,
    msdsAvailable: true,
    description: 'BR 9000, yüksek cis içeriğine sahip bütadien kauçuktur. Düşük sıcaklık esnekliği, olağanüstü geri sıçrama (rebound resilience) ve düşük aşınma kaybı sunar.'
  },
  {
    id: 'prod-nbr3345',
    name: 'NBR 3345 Nitril Kauçuk (Medium Acrylonitrile)',
    category: 'synthetic-rubber',
    rubberType: 'NBR',
    grade: 'NBR 3345',
    polymerType: 'Acrylonitrile Butadiene Copolymer',
    mooneyViscosity: 'ML(1+4) 100°C: 40 - 50',
    keySpecs: [
      { label: 'Akrilonitril İçeriği (Bound ACN)', value: '33.0% - 35.0%' },
      { label: 'Uçucu Madde', value: 'max 0.50%' },
      { label: 'Yağ ve Yakıt Direnci', value: 'Mükemmel (ASTM Oil 1 & 3)' },
      { label: 'Kül Oranı', value: 'max 0.50%' }
    ],
    applications: ['Yakıt ve Yağ Hortumları', 'O-Ring, Keçe ve Conta Üretimi', 'Hidrolik Sızdırmazlık Elemanları', 'Matbaa ve Sanayi Silindir Kaplamaları'],
    origin: 'Güney Kore / Almanya / Japonya',
    packaging: '25 kg / Balya, 1.0 Ton Palet Box',
    moq: '1 Palet (1 Ton)',
    availability: 'Stokta Var',
    leadTime: 'Hemen Teslim',
    tdsAvailable: true,
    coaAvailable: true,
    msdsAvailable: true,
    description: 'NBR 3345, %33 ACN oranı ile optimum yağ direnci ve düşük sıcaklık esnekliği dengesi sunan standart nitril kauçuk polimeridir.'
  },
  {
    id: 'prod-epdm5050',
    name: 'EPDM 5050 Etilen Propilen Dien Kauçuk',
    category: 'synthetic-rubber',
    rubberType: 'EPDM',
    grade: 'EPDM 5050',
    polymerType: 'Ethylene Propylene Diene Terpolymer (ENB Diene)',
    mooneyViscosity: 'ML(1+4) 125°C: 50 - 60',
    keySpecs: [
      { label: 'Etilen İçeriği (Ethylene Content)', value: '55.0% - 60.0%' },
      { label: 'Dien İçeriği (ENB Diene)', value: '4.5% - 5.5%' },
      { label: 'Moleküler Ağırlık Dağılımı', value: 'Orta-Geniş' },
      { label: 'Ozon ve Hava Koşulları Dayanımı', value: 'Üstün (100 pphm Ozon Testi)' }
    ],
    applications: ['Otomotiv Kapı ve Cam Fitilleri', 'Bina Cephe ve Pencere Contaları', 'Soğutma ve Radyatör Hortumları', 'Çatı Su Yalıtım Membranları'],
    origin: 'Almanya / ABD / Güney Kore',
    packaging: '25 kg Balyalar, 1.0 Ton Ahşap Palet Kutu',
    moq: '1 Ton',
    availability: 'Stokta Var',
    leadTime: '2-5 Gün',
    tdsAvailable: true,
    coaAvailable: true,
    msdsAvailable: true,
    description: 'EPDM 5050, mükemmel ozon, UV ve ısı yaşlanma direnci sağlayan orta etilenli yüksek ekstrüzyon performanslı terpolimerdir.'
  },
  {
    id: 'prod-ciir1066',
    name: 'Chlorobutyl Rubber CIIR 1066 (Klorobütil Kauçuk)',
    category: 'synthetic-rubber',
    rubberType: 'IIR',
    grade: 'CIIR 1066',
    polymerType: 'Chlorinated Isobutylene-Isoprene Rubber',
    mooneyViscosity: 'ML(1+4) 125°C: 38 - 48',
    keySpecs: [
      { label: 'Klor İçeriği (Chlorine Content)', value: '1.10% - 1.35%' },
      { label: 'Kalsiyum Stearat', value: '1.0% - 1.5%' },
      { label: 'Gaz Geçirgenliği', value: 'Ultra Düşük (Air Impermeability)' },
      { label: 'Uçucu Madde', value: 'max 0.50%' }
    ],
    applications: ['Tubeless Oto Lastik İç Astarı (Innerliner)', 'Medikal İlaç Şişesi Tapaları', 'Kimyasal Tank Astarı', 'Isıya Dayanıklı Sızdırmazlık Contaları'],
    origin: 'ABD / Singapur / Belçika',
    packaging: '30 kg Balya, Crate Box (1.05 Ton)',
    moq: '1.05 Ton',
    availability: 'Sözleşmeli Tedarik',
    leadTime: '7-15 Gün',
    tdsAvailable: true,
    coaAvailable: true,
    msdsAvailable: true,
    description: 'CIIR 1066, hava ve gaz sızdırmazlığı en yüksek polimerlerden biridir. Oto lastiklerinin iç astarı ve medikal elastomer tapalarında standarttır.'
  },
  {
    id: 'prod-latex-60',
    name: 'Santrifüjlenmiş Doğal Kauçuk Lateks %60 DRC',
    category: 'latex',
    rubberType: 'Latex',
    grade: 'NR Latex 60% DRC (High Ammonia)',
    polymerType: 'Liquid Natural Rubber Latex (High Ammonia)',
    keySpecs: [
      { label: 'Kuru Kauçuk İçeriği (DRC)', value: 'min 60.0 wt%' },
      { label: 'Toplam Katı Madde (TSC)', value: 'min 61.5 wt%' },
      { label: 'Amonyak Oranı (Alkalinity as NH3)', value: '0.60% - 0.75%' },
      { label: 'pH Değeri', value: '10.0 - 11.2' },
      { label: 'Mekanik Stabilite (MST)', value: 'min 650 saniye' }
    ],
    applications: ['Medikal ve Muayene Eldivenleri', 'Kondom ve Balon Üretimi', 'Tekstil ve Halı Taban Kaplaması', 'Kauçuk Bazlı Yapıştırıcı ve Solüsyonlar'],
    origin: 'Tayland / Vietnam / Malezya',
    packaging: '205 kg Varil (Drum), 1000 kg IBC veya 20 Ton Flexitank Konteyner',
    moq: '4 Varil (820 kg) veya 1 x 20ft Flexitank (20 Ton)',
    availability: 'Stokta Var',
    leadTime: 'Stoktan Teslim 3 Gün',
    tdsAvailable: true,
    coaAvailable: true,
    msdsAvailable: true,
    description: 'Yüksek amonyaklı santrifüj edilmiş %60 DRC doğal kauçuk lateks emülsiyonudur. Mükemmel film oluşturma ve esneklik özelliklerine sahiptir.'
  },
  {
    id: 'prod-nitrile-latex',
    name: 'Nitrile Rubber Latex (XNBR Liquid Latex)',
    category: 'latex',
    rubberType: 'Latex',
    grade: 'Nitrile Latex NBR-65',
    polymerType: 'Carboxylated Acrylonitrile Butadiene Latex',
    keySpecs: [
      { label: 'Katı Madde Oranı (Total Solids)', value: '44.0% - 46.0%' },
      { label: 'pH Değeri', value: '8.0 - 9.0' },
      { label: 'Viskozite (Brookfield 25°C)', value: '20 - 60 mPa.s' },
      { label: 'Yağ ve Kimyasal Direnci', value: 'Mükemmel' }
    ],
    applications: ['Sentetik İş ve Medikal Eldivenler', 'Sürtünmeye Dayanıklı Çalışma Eldiveni Kaplaması', 'Kağıt Emprenye İşlemleri'],
    origin: 'Güney Kore / Malezya',
    packaging: '200 kg Plastik Varil / 1000 kg IBC Container',
    moq: '1 IBC (1000 kg)',
    availability: 'Stokta Var',
    leadTime: '3-7 Gün',
    tdsAvailable: true,
    coaAvailable: true,
    msdsAvailable: true,
    description: 'Karboksile nitril bütadien lateks, alerjeni olmayan protein içermeyen sentetik daldırma eldiven üretimi için yüksek mukavemetli likit polimerdir.'
  },
  {
    id: 'prod-epdm-compound',
    name: 'EPDM Otomotiv Fitil ve Profil Compound (Hazır Hamur)',
    category: 'rubber-compound',
    rubberType: 'Compound',
    grade: 'EPDM Comp-70A Black',
    polymerType: 'Pre-mixed EPDM Rubber Compound',
    keySpecs: [
      { label: 'Sertlik (Hardness Shore A)', value: '70 ± 5 Shore A' },
      { label: 'Çekme Mukavemeti (Tensile Strength)', value: 'min 11.5 MPa' },
      { label: 'Kopma Uzaması (Elongation at Break)', value: 'min 300%' },
      { label: 'Özgül Ağırlık (Density)', value: '1.22 ± 0.03 g/cm³' },
      { label: 'Ozon Yaşlanma Testi (40°C 100pphm)', value: 'Çatlama Yok (72 Saat)' }
    ],
    applications: ['Otomotiv Sızdırmazlık Profilleri', 'PVC / Alüminyum Pencere Contaları', 'İnşaat Genleşme Derz Bantları'],
    origin: 'Yerli Hazır Karışım Tesisleri / AB Standartlı',
    packaging: 'PE Film Kaplı Continuous Strip / 500 kg - 1000 kg Paletli Kutu',
    moq: '500 kg',
    availability: 'Sipariş Üzerine Sevk',
    leadTime: 'Özel Üretim 5-7 Gün',
    tdsAvailable: true,
    coaAvailable: true,
    msdsAvailable: true,
    description: 'Kükürt veya peroksit vulkanizasyon sistemine uygun, müşterinin ekstrüder hattı gereksinimlerine göre pişme ve akış özellikleri kalibre edilmiş EPDM hazır hamur.'
  },
  {
    id: 'prod-nbr-compound',
    name: 'NBR 70 Shore A Yağa Dayanıklı Keçe Hamuru',
    category: 'rubber-compound',
    rubberType: 'Compound',
    grade: 'NBR Comp-70A Oil Resistant',
    polymerType: 'NBR/Carbon Black Masterbatch Blend',
    keySpecs: [
      { label: 'Sertlik (Hardness Shore A)', value: '70 ± 3 Shore A' },
      { label: 'Çekme Mukavemeti', value: 'min 14.0 MPa' },
      { label: 'Hacim Şişmesi (ASTM Oil 3, 100°C 70h)', value: 'max +8%' },
      { label: 'Sıkışma Seti (Compression Set 100°C 22h)', value: 'max 25%' }
    ],
    applications: ['Yağ Keçeleri, Mil Sızdırmazlık Halkanları', 'Hidrolik Silindir Contaları', 'Yakıt Pompası Diyaframları'],
    origin: 'Türkiye / AB Formülasyonlu',
    packaging: 'Slab / Levha Formunda PE Filmli 500 kg Palet',
    moq: '300 kg',
    availability: 'Sipariş Üzerine Sevk',
    leadTime: '3-5 Gün',
    tdsAvailable: true,
    coaAvailable: true,
    msdsAvailable: true,
    description: 'Yüksek ACN’li NBR bazlı, madeni yağlar ve greslerde minimum hacimsel değişim veren pres kalıplamaya hazır teknik hamur.'
  },
  {
    id: 'prod-cb-n330',
    name: 'Karbon Siyahı N330 (Carbon Black High Abrasion Furnace)',
    category: 'carbon-black',
    rubberType: 'Carbon Black',
    grade: 'Carbon Black N330',
    polymerType: 'HAF (High Abrasion Furnace Carbon Black)',
    keySpecs: [
      { label: 'İyot Yutma Değeri (Iodine Absorption)', value: '82 ± 5 g/kg' },
      { label: 'DBP Yağ Emiş Sayısı (DBP Absorption)', value: '102 ± 5 cm³/100g' },
      { label: 'Renklendirme Gücü (Tint Strength)', value: '100 - 110%' },
      { label: 'Elek Bakiyesi (45 Micron Sieve Residue)', value: 'max 0.05%' }
    ],
    applications: ['Lastik Sırtı ve Yanağı', 'Konveyör Bant Yüzey Kaplaması', 'Aşınmaya Dayanıklı Teknik Kauçuk Eşya', 'Kablo Kılıfları'],
    origin: 'Mısır / Rusya / Hindistan / Türkiye',
    packaging: '25 kg Kraft Torba / 1000 kg Big Bag',
    moq: '1 Big Bag (1 Ton) veya 20 Ton Dökme / Tır',
    availability: 'Stokta Var',
    leadTime: '24-48 Saat Hemen Teslim',
    tdsAvailable: true,
    coaAvailable: true,
    msdsAvailable: true,
    description: 'N330 (HAF), kauçuk sanayisinde en yaygın takviye edici karbon siyahıdır. Yüksek aşınma mukavemeti, yırtılma direnci ve işlenebilirlik sağlar.'
  },
  {
    id: 'prod-cb-n220',
    name: 'Karbon Siyahı N220 (ISAF Carbon Black)',
    category: 'carbon-black',
    rubberType: 'Carbon Black',
    grade: 'Carbon Black N220',
    polymerType: 'ISAF (Intermediate Super Abrasion Furnace)',
    keySpecs: [
      { label: 'İyot Yutma Değeri (Iodine Number)', value: '121 ± 5 g/kg' },
      { label: 'DBP Yağ Emiş Sayısı', value: '114 ± 5 cm³/100g' },
      { label: 'Parçacık Boyutu (Particle Size)', value: '20 - 25 nm' }
    ],
    applications: ['Ağır Vasıta İş Makinesi Lastik Dişleri', 'Yüksek Basınçlı Kauçuk Hortumlar', 'Ağır Darbeli Konveyör Bant Karışımları'],
    origin: 'Mısır / Rusya / Çin',
    packaging: '20 kg / 25 kg Torba veya 1000 kg Big Bag',
    moq: '1 Ton',
    availability: 'Stokta Var',
    leadTime: '2-5 Gün',
    tdsAvailable: true,
    coaAvailable: true,
    msdsAvailable: true,
    description: 'N220, ince parçacık boyutlu ultra yüksek gerilme mukavemeti ve aşınma direnci sağlayan premium takviye edici dolgudur.'
  },
  {
    id: 'prod-chem-cbs',
    name: 'Vulkanizasyon Hızlandırıcı Accelerator CBS (CZ)',
    category: 'rubber-chemicals',
    rubberType: 'Chemicals',
    grade: 'Accelerator CBS',
    polymerType: 'N-Cyclohexyl-2-benzothiazole sulfenamide',
    keySpecs: [
      { label: 'Saflık (Assay)', value: 'min 98.0%' },
      { label: 'Erime Noktası (Melting Point)', value: 'min 98.0 °C' },
      { label: 'Isı Kaybı (Heating Loss)', value: 'max 0.30%' },
      { label: 'Kül Oranı', value: 'max 0.30%' }
    ],
    applications: ['Doğal ve Sentetik Kauçuk Vulkanizasyonu', 'Oto Lastiği, Hortum, Ayakkabı ve Kayış Üretimi'],
    origin: 'Çin / AB / Hindistan',
    packaging: '25 kg PE İç Torbalı Kraft Torba / Palet',
    moq: '500 kg',
    availability: 'Stokta Var',
    leadTime: 'Hemen Teslim',
    tdsAvailable: true,
    coaAvailable: true,
    msdsAvailable: true,
    description: 'CBS, mükemmel kavrulma (scorch) emniyeti sağlayan ve hızlı pişme oranı veren birincil sülfenamid tipi kauçuk vulkanizasyon hızlandırıcısıdır.'
  },
  {
    id: 'prod-chem-6ppd',
    name: 'Antioksidan / Anti-ozonant 6PPD (4020)',
    category: 'rubber-chemicals',
    rubberType: 'Chemicals',
    grade: 'Antioxidant 6PPD',
    polymerType: 'N-(1,3-Dimethylbutyl)-N\'-phenyl-p-phenylenediamine',
    keySpecs: [
      { label: 'Saflık (Purity)', value: 'min 96.0%' },
      { label: 'Erime Noktası', value: '45.0 - 52.0 °C' },
      { label: 'Form', value: 'Koyu Kahve Granül / Pastil' }
    ],
    applications: ['Dinamik Yorulmaya Maruz Kauçuk Parçalar', 'Oto Lastik Sırt ve Yanağı', 'Konveyör Bantları ve Sönümleyiciler'],
    origin: 'Çin / AB',
    packaging: '25 kg Torba / 500 kg Big Bag',
    moq: '500 kg',
    availability: 'Stokta Var',
    leadTime: '24-48 Saat',
    tdsAvailable: true,
    coaAvailable: true,
    msdsAvailable: true,
    description: '6PPD, ozon, ısı ve mekanik flex yorulmasına karşı kauçuğu koruyan en etkili fenilendiamin sınıfı koruyucu katkı maddesidir.'
  },
  {
    id: 'prod-reclaimed-tire',
    name: 'Super Fine Reclaimed Whole Tire Rubber (Rejenere Kauçuk)',
    category: 'recycled-rubber',
    rubberType: 'Reclaimed',
    grade: 'Reclaimed Whole Tire - Super Fine Grade',
    polymerType: 'Devulcanized Natural & Synthetic Tire Blend',
    keySpecs: [
      { label: 'Çekme Mukavemeti (Tensile Strength)', value: 'min 9.5 MPa' },
      { label: 'Kopma Uzaması', value: 'min 380%' },
      { label: 'Aseton Ekstraktı (Acetone Extract)', value: '12% - 18%' },
      { label: 'Kül Oranı (Ash Content)', value: 'max 10%' },
      { label: 'Mooney Viskozitesi ML(1+4) 100°C', value: '60 - 85' }
    ],
    applications: ['Otomobil Lastik Alt Katmanları ve İç Lastikler', 'Paspas, Taban ve Zemin Kaplamaları', 'Kauçuk Levhalar ve Düşük Maliyetli Hamur Reçeteleri'],
    origin: 'Hindistan / Türkiye / Çin',
    packaging: '20 kg Levha Balyalar, 1.0 Ton Shrink Wrap Palet',
    moq: '1 Ton veya 24 Ton Tır Yükü',
    availability: 'Stokta Var',
    leadTime: 'Stoktan 1-3 Gün',
    tdsAvailable: true,
    coaAvailable: true,
    msdsAvailable: true,
    description: 'Özel devulkanizasyon yöntemiyle ömrünü tamamlamış oto lastiklerinden üretilen, reçetelerde ham polimer ve karbon siyahı kullanımını azaltan çevre dostu hammadde.'
  }
];

export const RUBBER_PAIN_POINTS = [
  {
    title: 'Grade ve Polimer Tipi Uyumsuzluğu',
    description: 'Özellikle TSR20, SVR 3L, SBR 1502 veya EPDM seçiminde yanlış Mooney viskozite veya bağlı stiren oranı ekstrüzyon hattında hat sonu fireye yol açar.',
    solution: 'Eximera Trade uzmanları reçetenize ve prosesinize özel Mooney, PRI ve polimer parametre eşleştirmesi yapar.'
  },
  {
    title: 'Partiden Partiye Kalite Dalgalanması',
    description: 'Doğal kauçuklarda kirlilik (dirt content) ve nem değişimleri, sentetiklerde ise kül veya viskozite sapmaları standart vulkanizasyon süresini bozar.',
    solution: 'Konteyner yüklemesinden önceCoA ve sertifikalı laboratuvar analiz belgeleri sunularak parti homojenliği garanti edilir.'
  },
  {
    title: 'Hammadde Fiyat Volatilitesi ve Bütçe Sapmaları',
    description: 'Küresel emtia borsalarındaki (SICOM / TOCOM) fiyat dalgalanmaları ve konteyner navlun sıçramaları maliyet hesabını zorlaştırır.',
    solution: '3 aylık, 6 aylık veya yıllık kontratlı sabitleme modellerimiz ve spot alternatif menşe opsiyonlarımızla bütçenizi koruruz.'
  },
  {
    title: 'Ağır Sanayi ve Otomotiv Sertifikasyon Süreçleri',
    description: 'REACH, RoHS, SVHC veya FDA/ISO gereksinimleri sebebiyle teknik dokümantasyonu eksik hammaddeler müşteri denetimlerinden geçemez.',
    solution: 'Satışını yaptığımız tüm ürün grubu için eksiksiz TDS, MSDS/SDS, COA ve menşe belgelerini anında dijital sağlarız.'
  },
  {
    title: 'Tedarik Zinciri Kesintileri ve Stok Taşıma Maliyeti',
    description: 'Uzak Doğu veya Latin Amerika limanlarındaki gecikmeler imalatçı tesislerinin üretimi durdurma riskine sebep olur.',
    solution: 'Bölgesel antrepo stoklarımız ve güvenlik stoğu opsiyonlarımızla tam zamanında (JIT) teslimat sağlarız.'
  },
  {
    title: 'Özel Ambalaj ve Taşıma Hassasiyeti',
    description: 'Balyaların yapışması, palet kırılmaları veya lateks varillerinin nakliye sırasında patlaması lojistik kayıplara yol açar.',
    solution: 'Paletli ahşap/metal box, PE film sarımlı balya ve IBC/Flexitank konteyner standartlarında emniyetli sevkiyat yapıyoruz.'
  }
];

export const RUBBER_FAQS = [
  {
    q: 'TSR 20 ve SVR 3L arasındaki temel teknik ve kullanım farkları nelerdir?',
    a: 'TSR 20, blok formda mekanik dayanımı yüksek, kir oranı max %0.16 olan ve genellikle oto lastik ile ağır sanayi takozlarında kullanılan doğal kauçuktur. SVR 3L ise Vietnam menşeli, açık sarı/açık renkli, kir oranı max %0.03 olan ve açık renkli ya da şeffaf kauçuk parçalar, ayakkabı tabanları ile profil imalatında tercih edilen yüksek saflıkta doğal kauçuktur.'
  },
  {
    q: 'Minimum sipariş miktarlarınız (MOQ) ve ambalaj standartlarınız nasıldır?',
    a: 'Doğal ve sentetik kauçuk balya ürünlerimizde MOQ genellikle 1 Palet (yaklaşık 1.0 - 1.2 Ton) veya dökme alımlarda 1 x 20ft FCL konteynerdir (yaklaşık 20-21 Ton). Karbon siyahı ve kauçuk kimyasallarında 500 kg - 1 Ton torba/palet bazlı sevk yapabiliriz. Lateks ürünlerimizde ise 205 kg varil, 1000 kg IBC veya 20 Ton Flexitank seçeneklerimiz mevcuttur.'
  },
  {
    q: 'Numune talebinde bulunabilir miyiz ve teknik analiz (CoA) sağlıyor musunuz?',
    a: 'Evet. B2B kurumsal müşterilerimize imalat deneme süreçleri için 1 kg ile 5 kg arası numune gönderimi yapıyoruz. Sevkiyatı yapılan tüm partilerin sipariş öncesinde ve teslimat anında geçerli parti no bazlı Certificate of Analysis (CoA) ve TDS dokümanları paylaşılır.'
  },
  {
    q: 'Özel nitelikli Kauçuk Compound (Hazır Hamur) imalatı yapabiliyor musunuz?',
    a: 'Evet. Otomotiv, fitil, sızdırmazlık contası veya konveyör bant üreticilerine özel Shore A sertliği, çekme mukavemeti, ozon direnci ve ekstrüzyon hızına uygun özel EPDM, NBR veya NR/SBR reşeteli hamur hazırlayıp test raporuyla sevk etmekteyiz.'
  },
  {
    q: 'SBR 1502 ile SBR 1712 arasındaki fark nedir?',
    a: 'SBR 1502, yağ eklenmemiş leke yapmayan (non-staining) soğuk emülsiyon SBR’dir; açık renkli kauçuk ürünleri ve ayakkabı tabanında kullanılır. SBR 1712 ise 37.5 phr TDAE/Aromatik yağ ile işlenmiş yağlı SBR’dir; oto lastik sırtı ve siyah renkli aşınma dirençli parçalarda maliyet avantajı ve kolay işlenebilirlik sağlar.'
  },
  {
    q: 'Lateks ürünlerinin depolama ve sevkiyat koşulları nasıl olmalıdır?',
    a: '%60 DRC Sıvı Doğal Lateks yüksek amonyaklı olarak stabilize edilmiştir. Dondurucu soğuklardan ve doğrudan güneş ışığından korunan 15°C - 30°C aralığında muhafaza edilmelidir. Eximera Trade, iklim iklimlendirmeli depolama ve emniyetli Flexitank/IBC sevkiyatı sunmaktadır.'
  },
  {
    q: 'Hangi teslim şekilleri (Incoterms) ile satış yapıyorsunuz?',
    a: 'Müşterilerimizin tercihine göre EXW (Depo Teslim), FOB (Yükleme Limanı Teslim), CFR / CIF (Hedef Liman Teslim) veya Türkiye ve komşu ülkeler içi DAP / DDP (Müşteri Fabrika Teslim) seçenekleriyle esnek lojistik hizmeti sağlamaktayız.'
  },
  {
    q: 'Aylık veya yıllık düzenli tedarik kontratı yapabilir miyiz?',
    a: 'Kesinlikle. Üretim tesislerinin hammadde stok kesintisine uğramaması için aylık, çeyreklik veya yıllık sözleşmeli tedarik programları oluşturuyoruz. Belirlenen miktar ve fiyat indeksine göre liman veya antrepolarımızda hazır güvenlik stoğu tutabiliyoruz.'
  }
];
