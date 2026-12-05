export interface BotanicalSpec {
  id: string;
  name: string;
  botanicalName: string;
  group: 'medicinal-aromatic' | 'spices-oils' | 'extracts';
  category: string; // e.g. 'Kurutulmuş Yaprak & Çiçek', 'Baharat', 'Uçucu Yağ', 'Bitkisel Yağ', 'Standart Ekstrakt'
  origin: string;
  plantPart: string; // e.g. Yaprak (Leaves), Çiçek (Flowers), Tohum (Seeds), Kök (Roots), Meyve (Fruit)
  forms: string[]; // e.g. ['Whole', 'Cut (2-4mm)', 'Powder', 'Essential Oil', 'Liquid Extract']
  activeComponents: string; // e.g. Carvacrol %75+, Rosmarinic Acid %5+, Curcumin %95+
  purity: string; // e.g. %99.5+
  moisture: string; // e.g. < %8
  derSolvent?: string; // e.g. DER 10:1 (Su/Etanol Extraction)
  certifications: string[]; // e.g. ['ISO 22000', 'GMP', 'Halal', 'Kosher', 'Organic (NOP/EU)']
  packaging: string; // e.g. 25 kg Craft Bag, 200 kg Steel Drum, 1000 kg IBC
  moq: string;
  applications: string[]; // e.g. ['Food & Beverage', 'Nutraceutical', 'Cosmetics', 'Aromatherapy']
  hsCode: string;
  description: string;
  features: string[];
  qualityGrade: string;
}

export const PRODUCT_GROUPS = [
  { id: 'all', title: 'Tüm Ürün Grupları', icon: '🌿' },
  { id: 'medicinal-aromatic', title: '1. Tıbbi & Aromatik Bitkiler', icon: '🌱' },
  { id: 'spices-oils', title: '2. Baharatlar & Yağlar', icon: '🌶️' },
  { id: 'extracts', title: '3. Ekstraktlar (Botanical Extracts)', icon: '🧪' },
];

export const APPLICATION_AREAS = [
  { id: 'all', title: 'Tüm Kullanım Alanları' },
  { id: 'food-beverage', title: 'Gıda & İçecek Sanayii (Food & Beverage)' },
  { id: 'nutraceutical', title: 'Nutraceutical & Takviye Edici Gıdalar' },
  { id: 'cosmetics', title: 'Kozmetik & Kişisel Bakım (Cosmetics)' },
  { id: 'aromatherapy', title: 'Aromaterapi & Wellness' },
  { id: 'pharma', title: 'İlaç & Fitoterapi (Pharma Grade)' },
];

export const ORIGIN_COUNTRIES = [
  { id: 'all', title: 'Tüm Menşeler' },
  { id: 'turkey', title: 'Türkiye (Ege, Akdeniz, Güneydoğu)' },
  { id: 'india', title: 'Hindistan' },
  { id: 'egypt', title: 'Mısır / Kuzey Afrika' },
  { id: 'vietnam', title: 'Vietnam / Güneydoğu Asya' },
];

export const CERTIFICATION_OPTIONS = [
  { id: 'all', title: 'Tüm Sertifikalar' },
  { id: 'iso-gmp', title: 'ISO 22000 / GMP' },
  { id: 'halal-kosher', title: 'Halal & Kosher' },
  { id: 'organic', title: 'Organik Sertifikalı (EU/NOP)' },
];

export const TARIM_PRODUCTS: BotanicalSpec[] = [
  // GROUP 1: TIBBİ & AROMATİK BİTKİLER
  {
    id: 'thyme-med-aromatic',
    name: 'İzmir Bilyeli Kekik (Thyme / Oregano)',
    botanicalName: 'Origanum vulgare / Origanum onites',
    group: 'medicinal-aromatic',
    category: 'Kurutulmuş Bitkiler & Yapraklar',
    origin: 'Türkiye (Ege Bölgesi / Denizli - İzmir)',
    plantPart: 'Yaprak & Çiçek (Leaves & Tops)',
    forms: ['Whole (Bütün)', 'Rubbed / Cut (2-4 mm)', 'Powder (Toz)'],
    activeComponents: 'Uçucu Yağ Oranı > %3.5, Karvakrol (Carvacrol) > %75',
    purity: '%99.5+ (Yabancı Madde < %0.5)',
    moisture: '< %8.0 (Fırın Kurutmalı)',
    certifications: ['ISO 22000', 'GMP', 'Halal', 'Kosher', 'HACCP'],
    packaging: '10 kg - 25 kg Polipropilen / Kraft Torba veya 500 kg Big Bag',
    moq: '1,000 kg (1 MT)',
    applications: ['Food & Beverage', 'Nutraceutical', 'Aromatherapy', 'Cosmetics'],
    hsCode: '1211.90.86.00',
    description: 'Yüksek karvakrol etken maddeli, sterilize edilmiş, gölgede kurutulmuş ve elekten geçirilmiş birinci sınıf Ege bilyeli kekiği.',
    features: [
      'Gıda güvenliği standartlarına uygun buhar sterilizasyonu (Steam Sterilized)',
      'PA (Prolizidin Alkaloidleri) ve Ağır Metal parametreleri EU limitlerine uygun',
      'Pestisit kalıntı analizi Eurofins / SGS sertifikalı',
      'Yüksek aromatik uçucu yağ profili ve canlı yeşil renk koruması'
    ],
    qualityGrade: 'Export Grade A1 - High Essential Oil Content'
  },
  {
    id: 'rosemary-med-aromatic',
    name: 'Biberiye Yaprağı (Rosemary Leaves)',
    botanicalName: 'Rosmarinus officinalis L.',
    group: 'medicinal-aromatic',
    category: 'Kurutulmuş Bitkiler & Yapraklar',
    origin: 'Türkiye (Akdeniz / Mersin - Antalya)',
    plantPart: 'Yaprak (Leaves)',
    forms: ['Whole Needle (İğne Yaprak)', 'Cut (Ebatlanmış)', 'Powder (Toz)'],
    activeComponents: 'Karnosik Asit > %2.5, Rosmarinik Asit > %3.5, Sineol > %30',
    purity: '%99.0+',
    moisture: '< %9.0',
    certifications: ['ISO 22000', 'GMP', 'Halal', 'Kosher'],
    packaging: '20 kg Çift Katlı Kraft Torba',
    moq: '1,000 kg',
    applications: ['Food & Beverage', 'Nutraceutical', 'Cosmetics', 'Pharma'],
    hsCode: '1211.90.86.11',
    description: 'Doğal antioksidan kaynağı karnosik asit bakımından zengin, taze hasat Akdeniz biberiye yaprakları.',
    features: [
      'Gıda ve kozmetik antioksidan ekstraksiyonu için yüksek etken madde verimi',
      'Mikrobiyolojik yükü düşürülmüş buhar sterilizasyon opsiyonu',
      'Canlı koyu yeşil renk ve karakteristik yoğun çam tonlu aroma',
      'Homojen tanesel elek boyutu seçeneği'
    ],
    qualityGrade: 'Premium Botanical Grade'
  },
  {
    id: 'laurel-bay-leaves',
    name: 'Defne Yaprağı (Laurel / Bay Leaves)',
    botanicalName: 'Laurus nobilis L.',
    group: 'medicinal-aromatic',
    category: 'Kurutulmuş Bitkiler & Yapraklar',
    origin: 'Türkiye (Marmara - Ege Havzası)',
    plantPart: 'Bütün Yaprak (Whole Dried Leaves)',
    forms: ['Hand Selected Whole (Elle Seçilmiş Bütün)', 'Semi-Selected', 'Broken / Cut'],
    activeComponents: '1,8-Cineole > %45, Öjenol & Sabinen Zengini Uçucu Yağ > %2.0',
    purity: '%99.8+ (Lekesiz Bütün Yaprak)',
    moisture: '< %8.5',
    certifications: ['ISO 22000', 'GMP', 'Halal', 'Kosher'],
    packaging: '10 kg / 20 kg Karton Kutu veya Presli Balyalar',
    moq: '500 kg',
    applications: ['Food & Beverage', 'Aromatherapy', 'Cosmetics', 'Pharma'],
    hsCode: '0910.99.91',
    description: 'Dünyaca ünlü Türk Defne Yaprağı (Turkish Bay Leaves); el ile titizlikle seçilmiş, sararmamış, lekesiz bütün kurutulmuş defne yaprakları.',
    features: [
      'Elle tek tek seçilmiş A1 Kalite (Hand Picked Selected - HPS)',
      'Konserve, et mamulleri ve gıda sanayii için mükemmel lezzet ve koruma',
      'Mikrobiyolojik ve böceklenme kontrolleri yapılmış vakumlu ambalaj seçeneği',
      'Doğal nem oranını koruyan özel iklimlendirmeli depolama'
    ],
    qualityGrade: 'HPS Grade A1 Turkish Bay Leaf'
  },
  {
    id: 'sage-officinalis',
    name: 'Tıbbi Adaçayı (Sage Leaves)',
    botanicalName: 'Salvia officinalis / Salvia fruticosa',
    group: 'medicinal-aromatic',
    category: 'Kurutulmuş Bitkiler & Yapraklar',
    origin: 'Türkiye (Ege & Akdeniz)',
    plantPart: 'Yaprak & Çiçek',
    forms: ['Whole Leaf (Bütün Yaprak)', 'Cut (Kıyılmış)', 'Tea Bag Cut (Süzen Poşet Boyu)'],
    activeComponents: 'Tujon, Sineol, Rosmarinik Asit > %2.8',
    purity: '%98.5+',
    moisture: '< %9.5',
    certifications: ['ISO 22000', 'Halal', 'Kosher'],
    packaging: '15 kg Kraft Çuval',
    moq: '1,000 kg',
    applications: ['Food & Beverage', 'Nutraceutical', 'Pharma'],
    hsCode: '1211.90.86.20',
    description: 'Bitki çayı harmanları ve fitoterapi ürünleri için ideal aromaya ve gümüşi gri görünüme sahip kurutulmuş adaçayı.',
    features: [
      'Gümüş-yeşil doğal tüylü yaprak dokusu ve taze otsu aroma',
      'Çay firmaları için ideal uçucu yağ kaybı yaşatmayan özel kıyım',
      'Pestisit ve ağır metal testleri yapılmış temiz hammadde'
    ],
    qualityGrade: 'Pharma & Tea Grade'
  },

  // GROUP 2: BAHARATLAR & YAĞLAR
  {
    id: 'black-seed-oil-cold-pressed',
    name: 'Soğuk Sıkım Çörek Otu Yağı (Black Seed Oil)',
    botanicalName: 'Nigella sativa L.',
    group: 'spices-oils',
    category: 'Bitkisel & Uçucu Yağlar',
    origin: 'Türkiye (İç Anadolu / Afyon - Konya)',
    plantPart: 'Tohum (Seed)',
    forms: ['Cold Pressed Virgin Oil (Soğuk Sıkım Ham Yağ)', 'Filtered Refined'],
    activeComponents: 'Timokinon (Thymoquinone) > %1.8, Linoleik Asit (Omega-6) %55-60',
    purity: '%100 Saf & Doğal Soğuk Sıkım (Katkısız)',
    moisture: 'Asitlik (Oleik Asit Cinsinden) < %1.5',
    certifications: ['ISO 22000', 'GMP', 'Halal', 'Kosher', 'Organic'],
    packaging: '25 kg Varil, 200 kg Çelik Dış Kaplamalı Varil veya 1000 kg IBC Tank',
    moq: '200 kg (1 Varil)',
    applications: ['Nutraceutical', 'Cosmetics', 'Pharma', 'Food & Beverage'],
    hsCode: '1515.90.99',
    description: 'Solventsiz, ısıl işlem görmeden mekanik presleme (Cold Pressed) yöntemiyle elde edilen yüksek Timokinon oranlı premium Çörek Otu Yağı.',
    features: [
      'HPLC analizi ile tescilli yüksek Timokinon (TQ > %1.8) etken maddesi',
      'Bütün ağır metal, solvent kalıntısı ve PAH analizleri temiz',
      'Kozmetik ve takviye edici gıda (capsule/softgel) imalatına tam uygunluk',
      'Azot gazı korumalı ambalajlama ile yüksek oksitlenme direnci'
    ],
    qualityGrade: 'Cold Pressed Premium Virgin - High Thymoquinone'
  },
  {
    id: 'thyme-essential-oil',
    name: 'Saf Kekik Uçucu Yağı (Thyme Essential Oil - Carvacrol %80+)',
    botanicalName: 'Origanum vulgare / Thymus capitatus',
    group: 'spices-oils',
    category: 'Uçucu Yağlar (Essential Oils)',
    origin: 'Türkiye (Denizli - Toros Dağları)',
    plantPart: 'Yaprak & Çiçek Üstü',
    forms: ['100% Pure Steam Distilled Essential Oil (Su Buharı Distilasyonu)'],
    activeComponents: 'Karvakrol (Carvacrol) %80.0 - %85.0 (GC-MS Tescilli)',
    purity: '%100 Saf Uçucu Yağ (No Additives / Pure & Natural)',
    moisture: 'Kırılma İndeksi (20°C): 1.502 - 1.512',
    certifications: ['ISO 22000', 'GMP', 'Halal', 'Kosher'],
    packaging: '25 kg Alüminyum / Fluorinated Güvenlikli Bidon veya 200 kg Varil',
    moq: '25 kg',
    applications: ['Aromatherapy', 'Nutraceutical', 'Cosmetics', 'Pharma', 'Veterinary'],
    hsCode: '3301.29.41',
    description: 'Su buharı distilasyonu ile elde edilen, doğal anti-mikrobiyel ve anti-oksidan gücü yüksek %80+ Karvakrol içerikli saf kekik yağı.',
    features: [
      'GC-MS (Gaz Kromatografisi - Kütle Spektrometresi) kromatogram sertifikalı',
      'Gıda takviyesi, aromaterapi ve hijyen ürünleri için doğal koruyucu',
      'Sentetik karvakrol veya seyreltici solvent kesinlikle içermez',
      'Düzenli seri batch stabilite testi onaylı'
    ],
    qualityGrade: '100% Pure & Natural Steam Distilled - GC-MS Certified'
  },
  {
    id: 'black-pepper-whole-ground',
    name: 'Karabiber (Whole Black Pepper & Ground)',
    botanicalName: 'Piper nigrum L.',
    group: 'spices-oils',
    category: 'Baharatlar',
    origin: 'Vietnam / Hindistan / Brezilya',
    plantPart: 'Meyve (Dry Berries)',
    forms: ['Whole 500g/l - 550g/l FAQ/ASTA', 'Coarse Ground (Kırık)', 'Fine Powder (Toz)'],
    activeComponents: 'Piperin (Piperine) > %4.0, Uçucu Yağ > %2.0',
    purity: '%99.0+',
    moisture: '< %12.0',
    certifications: ['ISO 22000', 'BRCGS', 'Halal', 'Kosher'],
    packaging: '25 kg Çift Katlı Polietilen Astar Kraft Çuval',
    moq: '1,000 kg',
    applications: ['Food & Beverage', 'Nutraceutical'],
    hsCode: '0904.11.00',
    description: 'Et işleme, gıda imalatı ve lezzet harmanları için ideal yoğun Piperin oranlı tane ve toz karabiber.',
    features: [
      'Litre ağırlığı (Liter Weight) 550 g/l standart ASTA kalitesi',
      'Aflatoksin ve Mikotoksin analizleri EU gıda normlarına uygun',
      'Endüstriyel gıda mikserleri için homojen toz çekim garantisi'
    ],
    qualityGrade: 'ASTA Clean Grade 550g/l'
  },

  // GROUP 3: EKSTRAKTAR (BOTANICAL EXTRACTS)
  {
    id: 'turmeric-curcumin-extract',
    name: 'Zerdeçal Kurkumin Ekstraktı (Curcumin 95% Extract)',
    botanicalName: 'Curcuma longa L.',
    group: 'extracts',
    category: 'Standart Bitkisel Ekstraktlar',
    origin: 'Hindistan / Türkiye İşleme',
    plantPart: 'Rizom (Rhizome / Root)',
    forms: ['Fine Yellow-Orange Powder (İnce Sarı-Turuncu Toz)'],
    activeComponents: 'Toplam Kurkuminoidler (Curcuminoids) > %95.0 (HPLC Tescilli)',
    purity: '%99.0+ (Solvent Kalıntısı Etanol < 50 ppm)',
    moisture: '< %5.0 (Sprey Kurutmalı Powder)',
    derSolvent: 'DER 25:1 / Etanol-Su Ekstraksiyonu',
    certifications: ['ISO 22000', 'GMP', 'Halal', 'Kosher', 'Non-GMO'],
    packaging: '25 kg Fiber Tambur (Alüminyum Korumalı Çift Astar)',
    moq: '25 kg (1 Tambur)',
    applications: ['Nutraceutical', 'Pharma', 'Food & Beverage', 'Cosmetics'],
    hsCode: '1302.19.70',
    description: 'Gıda takviyeleri, anti-enflamatuar kapsül/tablet formülasyonları için %95 HPLC standartlı saf kurkuminoid ekstraktı.',
    features: [
      'HPLC yöntemi ile tescilli %95 Kurkumin, Demetoksikurkumin ve Bisdemetoksikurkumin profili',
      'Etilen Oksit (ETO) uygulanmamış, toksik ağır metal kalıntısı içermez',
      'Çözünürlük ve biyoyararlanım odaklı homojen parçacık boyutu (Mesh 80)',
      'Ağır metaller (Kurşun, Kadmiyum, Cıva, Arsenik) USP limitlerinin altında'
    ],
    qualityGrade: 'USP / EP Standardized Grade Curcumin 95%'
  },
  {
    id: 'rosemary-extract-carnosic',
    name: 'Biberiye Ekstraktı (Rosemary Extract - Carnosic Acid 20%)',
    botanicalName: 'Rosmarinus officinalis L.',
    group: 'extracts',
    category: 'Standart Bitkisel Ekstraktlar',
    origin: 'Türkiye (Akdeniz - Ege)',
    plantPart: 'Yaprak',
    forms: ['Oil Soluble Powder (Yağda Çözünür Toz)', 'Liquid Extract (Sıvı)'],
    activeComponents: 'Karnosik Asit (Carnosic Acid) %20.0 (HPLC) + Rosmarinik Asit %10.0',
    purity: 'Sentetik BHT / BHA Alternatifi %100 Doğal Antioksidan',
    moisture: '< %4.0',
    derSolvent: 'DER 15:1 / Gıda Tipi Solvent Ekstraksiyonu',
    certifications: ['ISO 22000', 'GMP', 'Halal', 'Kosher'],
    packaging: '10 kg / 25 kg Alüminyum Torba / Fiber Tambur',
    moq: '25 kg',
    applications: ['Food & Beverage', 'Cosmetics', 'Nutraceutical', 'Pet Food'],
    hsCode: '1302.19.70',
    description: 'Gıda yağlarında, et mamullerinde ve kozmetik formülasyonlarda acımayı (oksidasyon) önleyen tescilli doğal Biberiye Antioksidan Ekstraktı.',
    features: [
      'E392 AB gıda katkı kodu onaylı doğal koruyucu antioksidan',
      'Sıvı yağlar, kuruyemiş ve et ürünlerinde raf ömrünü 2x-3x uzatır',
      'BHT/BHA gibi sentetik koruyucular yerine "Clean Label" temiz etiket etiketi',
      'Yüksek ısıya (180°C pişirme) dayanıklı antioksidan yapısı'
    ],
    qualityGrade: 'E392 Natural Food Antioxidant Grade'
  },
  {
    id: 'green-tea-extract-egcg',
    name: 'Yeşil Çay Ekstraktı (Green Tea Extract - EGCG 50% / Polyphenols 98%)',
    botanicalName: 'Camellia sinensis L.',
    group: 'extracts',
    category: 'Standart Bitkisel Ekstraktlar',
    origin: 'Güneydoğu Asya / Türkiye İşleme',
    plantPart: 'Yaprak',
    forms: ['Dry Fine Powder (İnce Kuru Toz)'],
    activeComponents: 'EGCG (Epigallocatechin Gallate) > %50.0, Toplam Polifenoller > %98.0',
    purity: 'Kafein Oranı Opsiyonel (< %1.0 Decaf veya %5-8 Standard)',
    moisture: '< %5.0',
    derSolvent: 'DER 20:1 / Su Ekstraksiyonu',
    certifications: ['ISO 22000', 'GMP', 'Halal', 'Kosher'],
    packaging: '25 kg Fiber Tambur',
    moq: '25 kg',
    applications: ['Nutraceutical', 'Cosmetics', 'Beverage'],
    hsCode: '1302.19.70',
    description: 'Kilo kontrolü, detoks gıda takviyeleri ve anti-aging kozmetikler için tescilli yüksek EGCG oranlı yeşil çay polifenol ekstraktı.',
    features: [
      'HPLC ile doğrulanmış EGCG ve Polifenol profili',
      'Su bazlı ekolojik ekstraksiyon yöntemi ile sıfır zararlı solvent',
      'Nötr tat profili sayesinde fonksiyonel içeceklerde acılık yapmaz'
    ],
    qualityGrade: 'Standardized EGCG 50% High Purity'
  }
];

export const PAIN_POINTS_AND_SOLUTIONS = [
  {
    problem: 'Pestisit (Pesticide Residues) & PA (Prolizidin Alkaloid) İhlalleri',
    desc: 'AB gıda ve otlatma normlarına uymayan tarımsal hammaddeler gümrükte imha riski taşır.',
    solution: 'Tüm ürünlerimiz Eurofins ve Intertek laboratuvarlarında 500+ etken maddeli pestisit ve PA taramasından geçirilerek analiz raporu (COA) ile sevk edilir.'
  },
  {
    problem: 'Uçucu Yağ & Aktif Madde Kaybı (Low Active Content)',
    desc: 'Kötü kurutma ve güneşte yakma nedeniyle kekiğin karvakrolü veya biberiyenin karnosik asidi uçar.',
    solution: 'İklimlendirmeli kapalı fırın kurutma ve soğuk zincir depolama teknolojisiyle etken madde kayıpları sıfıra indirilir.'
  },
  {
    problem: 'Mikrobiyolojik Kirlenme (Salmonella, E.Coli, Yüksek Küf)',
    desc: 'Doğal kurutulan tarım ürünlerinde bakteri yükü gıda üreticileri için ciddi hijyen riskidir.',
    solution: 'Opsiyonel Buhar Sterilizasyonu (Steam Sterilization / ETO-Free) ile mikrobiyolojik yük %99.9 oranında sıfırlanır.'
  },
  {
    problem: 'Tedarik Devamlılığının Olmaması ve Sezonluk Fiyat Dalgalanması',
    desc: 'Sezon sonlarında tarlada hammadde bulunamaması fabrikaların üretimini durdurur.',
    solution: 'Yıllık B2B Kontratlı Tedariki (Framework Supply Agreement) ile 12 ay boyunca sabit fiyat ve stok garantisi sunuyoruz.'
  }
];

export const TARIM_FAQS = [
  {
    q: 'Tıbbi ve aromatik bitkilerde minimum sipariş miktarı (MOQ) nedir?',
    a: 'Kurutulmuş dökme bitkilerde (Kekik, Biberiye, Defne) standart MOQ 1,000 kg (1 MT) olup; uçucu yağlarda ve yüksek değerli ekstraktlarda 25 kg alüminyum bidon / tambur ambalajında teslimat yapılmaktadır.'
  },
  {
    q: 'Ürünlerin Analiz Sertifikası (COA) ve Test Raporları nasıl temin edilir?',
    a: 'Sevk edilen her lot (batch) için akredite laboratuvar onaylı Fiziksel, Kimyasal, Mikrobiyolojik, Ağır Metal ve Pestisit Analiz Sertifikası (COA) sevkiyat evrakları ile birlikte teslim edilir.'
  },
  {
    q: 'Buhar Sterilizasyonu (Steam Sterilization) hizmetiniz var mıdır?',
    a: 'Evet, özellikle gıda üreticileri ve süzen poşet çay imalatçıları için ürünlerimiz HT-ST (High Temperature Short Time) buhar sterilizasyon tesisimizden geçirilerek mikrobiyolojik yük tamamen düşürülür.'
  },
  {
    q: 'Organik Sertifikalı (EU / NOP Organic) ürün seçeneğiniz var mıdır?',
    a: 'Anlaşmalı Ege ve Akdeniz organik tarım alanlarımızdan tarladan izlenebilir EU 834/2007 ve USDA NOP Organik Sertifikalı kekik, biberiye ve defne yaprağı tedariki sağlamaktayız.'
  },
  {
    q: 'Uluslararası teslimat (Incoterms) ve ambalajlama seçenekleriniz nelerdir?',
    a: 'EXW, FOB Mersin/İzmir, CFR ve CIF liman teslim çalışmaktayız. Ambalajlamada gıda sınıfı kraft torba, 500 kg Big Bag, varil veya IBC tank opsiyonları mevcuttur.'
  }
];
