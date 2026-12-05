/**
 * EXIMERA TRADE — Kahve ve Kahve Ürünleri Tedarikçisi
 * Ürün kataloğu ve içerik veri katmanı. UI bileşenleri bu veriyi tüketir.
 *
 * Tedarikçi katalog dili kullanılır; ancak doğrulanmamış sayısal değer, fiyat,
 * MOQ, stok, sertifika veya mevzuat iddiası yer almaz. Bilinmeyen alanlar
 * doğrulama etiketleriyle işaretlenir.
 */

export type DataStatus =
  | "Talep üzerine değerlendirilir"
  | "Güncel teklif ile"
  | "Ürün bazında belirlenir"
  | "Analiz raporu ile sunulur"
  | "Tedarikçi bilgisi ile"
  | "Hedef ülke mevzuatına göre doğrulanmalı";

export type SpecField = {
  label: string;
  value: string;
  status?: DataStatus;
};

export type CoffeeProduct = {
  id: string;
  name: string;
  englishName: string;
  group: string;
  image?: string;
  imageAlt?: string;
  description: string;
  fields: SpecField[];
  cta: string;
};

export type NavItem = { label: string; href: string; icon: string };
export type NavGroup = { title: string; items: NavItem[] };

export const navGroups: NavGroup[] = [
  {
    title: "KAHVEYİ TANIYIN",
    items: [
      { label: "Genel Bakış", href: "#genel-bakis", icon: "LayoutDashboard" },
      { label: "Kahve Nedir?", href: "#kahve-nedir", icon: "Info" },
      { label: "Kahve Türleri", href: "#kahve-turleri", icon: "Coffee" },
      { label: "Ürün Formları", href: "#urun-formlari", icon: "Package" },
      { label: "Menşe ve Yetiştirme", href: "#mense-yetistirme", icon: "Globe2" },
      { label: "İşleme Yöntemleri", href: "#isleme-yontemleri", icon: "Droplets" },
      { label: "Teknik Özellikler", href: "#teknik-ozellikler", icon: "Ruler" },
      { label: "Kullanım Alanları", href: "#kullanim-alanlari", icon: "Factory" },
    ],
  },
  {
    title: "KALİTE VE GIDA GÜVENLİĞİ",
    items: [
      { label: "Arabica ve Robusta", href: "#arabica-robusta", icon: "GitCompare" },
      { label: "Kalite Sınıflandırması", href: "#kalite-siniflandirmasi", icon: "Layers" },
      { label: "Fiziksel Kalite Kontrolü", href: "#kalite-kontrol", icon: "SearchCheck" },
      { label: "Duyusal Değerlendirme", href: "#duyusal-degerlendirme", icon: "CupSoda" },
      { label: "Gıda Güvenliği ve Analizler", href: "#gida-guvenligi", icon: "ShieldCheck" },
      { label: "Belgeler ve Sertifikalar", href: "#belgeler-sertifikalar", icon: "FileCheck2" },
      { label: "Ambalaj ve Depolama", href: "#ambalaj-depolama", icon: "Boxes" },
    ],
  },
  {
    title: "TEDARİK VE ULUSLARARASI TİCARET",
    items: [
      { label: "Tedarik Süreci", href: "#tedarik-sureci", icon: "Workflow" },
      { label: "Lojistik ve Yükleme", href: "#lojistik", icon: "Ship" },
      { label: "Teslim Şekilleri", href: "#lojistik-teslim", icon: "Truck" },
      { label: "İthalat Gereklilikleri", href: "#ithalat-gereklilikleri", icon: "Landmark" },
      { label: "Sıkça Sorulan Sorular", href: "#sss", icon: "HelpCircle" },
    ],
  },
  {
    title: "TİCARİ İLETİŞİM",
    items: [
      { label: "Teklif Talep Formu", href: "#teklif-formu", icon: "ClipboardList" },
      { label: "Numune Talebi", href: "#numune-talebi", icon: "FlaskConical" },
      { label: "Kahve B2B Satış Asistanı", href: "#ai-satis-asistani", icon: "Bot" },
      { label: "İletişim", href: "#iletisim", icon: "Mail" },
    ],
  },
];

export const sectionIds: string[] = navGroups.flatMap((g) =>
  g.items.map((i) => i.href.replace("#", "")),
);

/* ---------------------------------- Hero --------------------------------- */

export const heroCards = [
  {
    title: "Ürün Yelpazesi",
    text: "Yeşil kahve çekirdeği, kavrulmuş kahve, öğütülmüş kahve, specialty ve harman seçenekleriyle kahve kavurucuları, ithalatçılar ve endüstriyel üreticiler için tedarik.",
    icon: "Coffee",
  },
  {
    title: "Teknik Şartname Desteği",
    text: "Çekirdek boyutu, nem, kusur toleransı, işleme yöntemi, kavurma ve öğütme gereksinimlerinize göre uygun ürünü eşleştiriyoruz.",
    icon: "Ruler",
  },
  {
    title: "Uluslararası Tedarik",
    text: "Miktar, menşe, ambalaj, teslimat noktası ve dokümantasyonu tek süreçte planlıyoruz; Incoterms® 2020 teslim şekilleriyle çalışıyoruz.",
    icon: "Globe2",
  },
];

export const heroTrustPoints = [
  "B2B odaklı tedarik",
  "Parti bazlı izlenebilirlik",
  "Numune ile değerlendirme",
  "Analiz raporu desteği",
];

/* ------------------------------ Tedarik kapsamı --------------------------- */

export const whatIsCoffeeCards = [
  {
    title: "Yeşil Kahve Çekirdeği",
    text: "Kavurma tesisleri ve ithalatçılar için kavrulmamış çekirdek tedariki. Arabica ve Robusta seçenekleri, menşe ve işleme yöntemi tercihinize göre değerlendirilir.",
    icon: "Sprout",
  },
  {
    title: "Kavrulmuş Kahve",
    text: "Markalar ve profesyonel işletmeler için kavurma seviyesi ve duyusal profilinize uygun kavrulmuş çekirdek seçenekleri.",
    icon: "Flame",
  },
  {
    title: "Öğütülmüş Kahve",
    text: "Filtre, espresso ve diğer hazırlama yöntemlerine uygun öğütme inceliğinde öğütülmüş kahve tedariki.",
    icon: "Package",
  },
  {
    title: "Specialty ve Harman",
    text: "Değerlendirme verileriyle desteklenen specialty coffee seçenekleri ve teknik hedefinize göre oluşturulan harman kahve talepleri.",
    icon: "Layers",
  },
];

/* ------------------------------ Kahve türleri ----------------------------- */

const supplyStatus: DataStatus = "Talep üzerine değerlendirilir";

export const coffeeTypes: CoffeeProduct[] = [
  {
    id: "arabica",
    name: "Arabica Kahvesi",
    englishName: "Arabica Coffee",
    group: "Tedarik kategorisi",
    description:
      "Farklı menşe ve işleme yöntemleriyle çeşitli fiziksel ve duyusal profiller sunan Arabica ürünleri; kavurma profilinize ve teknik şartnamenize göre tedarik edilir.",
    fields: [
      { label: "Botanik tür", value: "Coffea arabica; çeşit bilgisi tedarikçi kaydıyla", status: "Tedarikçi bilgisi ile" },
      { label: "Menşe seçenekleri", value: "Tercih ettiğiniz ülke ve bölgeye göre araştırılır", status: supplyStatus },
      { label: "İşleme yöntemi", value: "Yıkanmış / doğal / honey / diğer", status: supplyStatus },
      { label: "Çekirdek boyutu", value: "Şartnamenize göre sınıflandırılır", status: "Ürün bazında belirlenir" },
      { label: "Nem ve fiziksel kalite", value: "Parti bazında ölçülür, rapor sunulur", status: "Analiz raporu ile sunulur" },
      { label: "Duyusal profil", value: "Numune ile değerlendirilir", status: supplyStatus },
      { label: "Ambalaj", value: "Sevkiyat koşulunuza göre planlanır", status: supplyStatus },
      { label: "Minimum sipariş", value: "Ürün ve tedarikçiye göre belirlenir", status: "Ürün bazında belirlenir" },
      { label: "Fiyat", value: "Miktar ve teslim şekline göre güncel teklif ile", status: "Güncel teklif ile" },
      { label: "Tedarik durumu", value: "Talebinize göre değerlendirilir", status: supplyStatus },
    ],
    cta: "Arabica Kahvesi İçin Teklif Al",
  },
  {
    id: "robusta",
    name: "Robusta Kahvesi",
    englishName: "Robusta Coffee",
    group: "Tedarik kategorisi",
    description:
      "Endüstriyel kavurma, harman formülasyonları ve içecek üretimi için Robusta ürünleri; botanik kimliği ve menşei belgelenmiş partilerle tedarik edilir.",
    fields: [
      { label: "Botanik kimlik", value: "Genellikle Coffea canephora ticari Robusta grubu", status: "Tedarikçi bilgisi ile" },
      { label: "Menşe seçenekleri", value: "Tercih ettiğiniz ülkeye göre araştırılır", status: supplyStatus },
      { label: "İşleme yöntemi", value: "Parti bazında belirtilir", status: supplyStatus },
      { label: "Çekirdek boyutu", value: "Şartnamenize göre", status: "Ürün bazında belirlenir" },
      { label: "Nem", value: "Ölçüm sonucuyla raporlanır", status: "Analiz raporu ile sunulur" },
      { label: "Fiziksel kusur kriterleri", value: "Sözleşmesel toleranslara göre", status: "Ürün bazında belirlenir" },
      { label: "Duyusal profil", value: "Numune ile değerlendirilir", status: supplyStatus },
      { label: "Ambalaj", value: "Sevkiyat koşulunuza göre", status: supplyStatus },
      { label: "Minimum sipariş", value: "Ürün ve tedarikçiye göre belirlenir", status: "Ürün bazında belirlenir" },
      { label: "Fiyat", value: "Güncel teklif ile", status: "Güncel teklif ile" },
      { label: "Tedarik durumu", value: "Talebinize göre değerlendirilir", status: supplyStatus },
    ],
    cta: "Robusta Kahvesi İçin Teklif Al",
  },
  {
    id: "blend",
    name: "Harman Kahve",
    englishName: "Coffee Blend",
    group: "Tedarik kategorisi",
    description:
      "Hedeflediğiniz teknik ve duyusal profile göre Arabica ve Robusta bileşenlerinin birleştirildiği harman kahve taleplerini değerlendiriyoruz.",
    fields: [
      { label: "Harman bileşimi", value: "Hedef profilinize göre tanımlanır", status: "Ürün bazında belirlenir" },
      { label: "Bileşen oranları", value: "Tedarikçi kaydıyla netleştirilir", status: "Tedarikçi bilgisi ile" },
      { label: "Kavurma seviyesi", value: "Kavrulmuş ürünlerde şartnameye göre", status: "Ürün bazında belirlenir" },
      { label: "Duyusal hedefler", value: "Numune ile doğrulanır", status: supplyStatus },
      { label: "Tedarik durumu", value: "Üretim kapasitesine göre değerlendirilir", status: supplyStatus },
    ],
    cta: "Harman Kahve İçin Teklif Al",
  },
  {
    id: "specialty",
    name: "Specialty Coffee",
    englishName: "Specialty Coffee",
    group: "Tedarik kategorisi",
    description:
      "Menşe, işleme ve parti bilgileri belgelenmiş; duyusal değerlendirme verileriyle desteklenen specialty coffee ürünlerini talebinize göre tedarik ediyoruz.",
    fields: [
      { label: "Menşe ve bölge", value: "Belgelenmiş menşe bilgisiyle", status: "Tedarikçi bilgisi ile" },
      { label: "Çeşit (varietal)", value: "Mevcutsa tedarikçi kaydıyla", status: "Tedarikçi bilgisi ile" },
      { label: "İşleme yöntemi", value: "Parti kayıtlarına göre", status: supplyStatus },
      { label: "Parti izlenebilirliği", value: "Üretici ve parti kaydıyla", status: supplyStatus },
      { label: "Duyusal değerlendirme", value: "Kullanılan protokol ve rapor ile", status: "Analiz raporu ile sunulur" },
      { label: "Puan / kalite raporu", value: "Doğrulanmış rapor mevcutsa paylaşılır", status: "Analiz raporu ile sunulur" },
      { label: "Tedarik durumu", value: "Talebinize göre değerlendirilir", status: supplyStatus },
    ],
    cta: "Specialty Coffee İçin Teklif Al",
  },
  {
    id: "custom-spec",
    name: "Özel Teknik Şartnameli Kahve",
    englishName: "Custom Specification Coffee",
    group: "Tedarik kategorisi",
    description:
      "Belirli menşe, çeşit, çekirdek boyutu, nem, kusur toleransı, duyusal profil veya ambalaj gereksiniminiz varsa teknik şartnamenizi iletin; uygun tedarik seçeneklerini sunalım.",
    fields: [
      { label: "Şartname kapsamı", value: "Dokümanınızla tanımlanır", status: "Ürün bazında belirlenir" },
      { label: "Değerlendirme", value: "Tedarik seçenekleriyle karşılaştırılır", status: supplyStatus },
    ],
    cta: "Özel Kahve Talebi Oluştur",
  },
];

/* --------------------------- Arabica / Robusta ---------------------------- */

export const comparisonRows: { criterion: string; arabica: string; robusta: string }[] = [
  { criterion: "Botanik kimlik", arabica: "Coffea arabica", robusta: "Genellikle Coffea canephora türünün ticari Robusta grubu" },
  { criterion: "Tedarik edilen ürün formu", arabica: "Yeşil, kavrulmuş, öğütülmüş", robusta: "Yeşil, kavrulmuş, öğütülmüş" },
  { criterion: "Menşe", arabica: "Tercihinize göre araştırılır", robusta: "Tercihinize göre araştırılır" },
  { criterion: "İşleme yöntemi", arabica: "Parti bazında belirtilir", robusta: "Parti bazında belirtilir" },
  { criterion: "Çekirdek boyutu", arabica: "Şartnamenize göre", robusta: "Şartnamenize göre" },
  { criterion: "Fiziksel kusurlar", arabica: "Sözleşmesel toleranslara göre", robusta: "Sözleşmesel toleranslara göre" },
  { criterion: "Aroma profili", arabica: "Numune ile değerlendirilir", robusta: "Numune ile değerlendirilir" },
  { criterion: "Kafein", arabica: "Gerektiğinde analiz raporu ile", robusta: "Gerektiğinde analiz raporu ile" },
  { criterion: "Nem", arabica: "Analiz raporu ile sunulur", robusta: "Analiz raporu ile sunulur" },
  { criterion: "Fiyat", arabica: "Güncel teklif ile", robusta: "Güncel teklif ile" },
  { criterion: "Kalite kriterleri", arabica: "Sözleşme ve şartnameye göre", robusta: "Sözleşme ve şartnameye göre" },
];

/* ------------------------------ Ürün kataloğu ----------------------------- */

export const productForms: CoffeeProduct[] = [
  {
    id: "green-coffee",
    name: "Yeşil Kahve Çekirdeği",
    englishName: "Green Coffee Beans",
    group: "Katalog ürünü",
    image: "/images/green-coffee-beans.jpg",
    imageAlt:
      "Kavrulmamış yeşil kahve çekirdekleri; doğal sarımsı yeşil ve soluk zeytin tonlarında, gri inceleme tepsisi üzerinde",
    description:
      "Kahve kavurma tesisleri, ithalatçılar ve endüstriyel kahve alıcıları için kavrulmamış kahve çekirdeği tedariki. Tür, menşe, işleme yöntemi ve fiziksel kalite şartnamenize göre değerlendirilir.",
    fields: [
      { label: "Ürün formu", value: "Kavrulmamış çekirdek" },
      { label: "Botanik tür", value: "Arabica / Robusta — parti bazında belgelenir", status: "Tedarikçi bilgisi ile" },
      { label: "Menşe seçenekleri", value: "Tercih ettiğiniz ülke ve bölgeye göre", status: supplyStatus },
      { label: "İşleme yöntemi", value: "Yıkanmış / doğal / honey / diğer", status: supplyStatus },
      { label: "Çekirdek boyutu", value: "Şartnamenize göre sınıflandırılır", status: "Ürün bazında belirlenir" },
      { label: "Nem", value: "Parti bazında ölçülür", status: "Analiz raporu ile sunulur" },
      { label: "Fiziksel kusur kriterleri", value: "Sözleşmesel toleranslara göre", status: "Ürün bazında belirlenir" },
      { label: "Ambalaj", value: "Taşıma ve depolama koşulunuza göre", status: supplyStatus },
      { label: "Parti izlenebilirliği", value: "Üretici ve parti kaydıyla", status: supplyStatus },
      { label: "Analiz belgeleri", value: "Talebinize göre sunulur", status: "Analiz raporu ile sunulur" },
      { label: "Minimum sipariş", value: "Ürün ve tedarikçiye göre belirlenir", status: "Ürün bazında belirlenir" },
      { label: "Fiyat", value: "Güncel teklif ile", status: "Güncel teklif ile" },
      { label: "Tedarik durumu", value: "Talebinize göre değerlendirilir", status: supplyStatus },
    ],
    cta: "Yeşil Kahve İçin Teklif Al",
  },
  {
    id: "roasted-coffee",
    name: "Kavrulmuş Kahve Çekirdeği",
    englishName: "Roasted Coffee Beans",
    group: "Katalog ürünü",
    image: "/images/roasted-coffee-beans.jpg",
    imageAlt:
      "Kavrulmuş bütün kahve çekirdekleri; doğal kahverengi tonlarda, gri tepsi üzerinde makro çekim",
    description:
      "Kahve markaları, profesyonel işletmeler ve endüstriyel kullanıcılar için kavrulmuş kahve çekirdeği tedariki. Kavurma seviyesi ve duyusal profil hedeflerinize göre değerlendirilir.",
    fields: [
      { label: "Ürün formu", value: "Kavrulmuş bütün çekirdek" },
      { label: "Kahve türü", value: "Tek menşe veya harman", status: supplyStatus },
      { label: "Kavurma seviyesi", value: "Şartnamenize göre", status: "Ürün bazında belirlenir" },
      { label: "Duyusal profil", value: "Numune ile değerlendirilir", status: supplyStatus },
      { label: "Kavurma tarihi / parti", value: "Parti bazında belirtilir", status: supplyStatus },
      { label: "Ambalaj", value: "Tazelik gereksiniminize göre", status: supplyStatus },
      { label: "Raf ömrü ve depolama", value: "Ürün ve ambalaja göre", status: "Ürün bazında belirlenir" },
      { label: "Analiz ve uygunluk belgeleri", value: "Talebinize göre sunulur", status: "Analiz raporu ile sunulur" },
      { label: "Minimum sipariş", value: "Ürün ve tedarikçiye göre belirlenir", status: "Ürün bazında belirlenir" },
      { label: "Fiyat", value: "Güncel teklif ile", status: "Güncel teklif ile" },
      { label: "Tedarik durumu", value: "Talebinize göre değerlendirilir", status: supplyStatus },
    ],
    cta: "Kavrulmuş Kahve İçin Teklif Al",
  },
  {
    id: "ground-coffee",
    name: "Öğütülmüş Kahve",
    englishName: "Ground Coffee",
    group: "Katalog ürünü",
    image: "/images/ground-coffee.jpg",
    imageAlt:
      "Öğütülmüş kahve; homojen orta incelikte koyu kahverengi partiküller, metal kapta makro çekim",
    description:
      "Filtre kahve, espresso ve diğer hazırlama yöntemlerine uygun öğütme inceliğinde öğütülmüş kahve tedariki.",
    fields: [
      { label: "Ürün formu", value: "Öğütülmüş kahve" },
      { label: "Kahve türü", value: "Arabica / Robusta / harman", status: supplyStatus },
      { label: "Öğütme inceliği", value: "Kullanım yönteminize göre", status: "Ürün bazında belirlenir" },
      { label: "Kavurma seviyesi", value: "Şartnamenize göre", status: "Ürün bazında belirlenir" },
      { label: "Duyusal profil", value: "Numune ile değerlendirilir", status: supplyStatus },
      { label: "Ambalaj", value: "Aroma koruması dikkate alınarak", status: supplyStatus },
      { label: "Tazelik ve depolama", value: "Ürün formuna göre", status: "Ürün bazında belirlenir" },
      { label: "Parti bilgileri", value: "Üretim parti kaydıyla", status: supplyStatus },
      { label: "Analiz belgeleri", value: "Talebinize göre sunulur", status: "Analiz raporu ile sunulur" },
      { label: "Minimum sipariş", value: "Ürün ve tedarikçiye göre belirlenir", status: "Ürün bazında belirlenir" },
      { label: "Fiyat", value: "Güncel teklif ile", status: "Güncel teklif ile" },
      { label: "Tedarik durumu", value: "Talebinize göre değerlendirilir", status: supplyStatus },
    ],
    cta: "Öğütülmüş Kahve İçin Teklif Al",
  },
  {
    id: "specialty-form",
    name: "Specialty Coffee",
    englishName: "Specialty Coffee",
    group: "Katalog ürünü",
    description:
      "Menşe, işleme ve parti bilgileri belgelenmiş; duyusal değerlendirme verileriyle desteklenen specialty coffee ürünleri talebinize göre tedarik edilir.",
    fields: [
      { label: "Menşe", value: "Belgelenmiş menşe bilgisiyle", status: "Tedarikçi bilgisi ile" },
      { label: "Bölge ve çeşit", value: "Mevcutsa tedarikçi kaydıyla", status: "Tedarikçi bilgisi ile" },
      { label: "İşleme yöntemi", value: "Parti kayıtlarına göre", status: supplyStatus },
      { label: "Duyusal profil", value: "Değerlendirme raporu ile", status: "Analiz raporu ile sunulur" },
      { label: "Değerlendirme sistemi ve puan", value: "Doğrulanmış rapor mevcutsa paylaşılır", status: "Analiz raporu ile sunulur" },
      { label: "Parti izlenebilirliği", value: "Üretici ve parti kaydıyla", status: supplyStatus },
      { label: "Ambalaj", value: "Sevkiyat koşulunuza göre", status: supplyStatus },
      { label: "Fiyat", value: "Güncel teklif ile", status: "Güncel teklif ile" },
      { label: "Tedarik durumu", value: "Talebinize göre değerlendirilir", status: supplyStatus },
    ],
    cta: "Specialty Coffee İçin Teklif Al",
  },
  {
    id: "blend-form",
    name: "Harman Kahve",
    englishName: "Coffee Blend",
    group: "Katalog ürünü",
    description:
      "Teknik ve duyusal hedefinize göre Arabica ve Robusta bileşenleriyle oluşturulan harman kahve taleplerini değerlendiriyoruz.",
    fields: [
      { label: "Harman bileşimi", value: "Hedef profilinize göre tanımlanır", status: "Ürün bazında belirlenir" },
      { label: "Bileşen oranları", value: "Tedarikçi kaydıyla netleştirilir", status: "Tedarikçi bilgisi ile" },
      { label: "Kavurma seviyesi", value: "Kavrulmuş ürünlerde şartnameye göre", status: "Ürün bazında belirlenir" },
      { label: "Öğütme gereksinimi", value: "Öğütülmüş ürünlerde kullanım yöntemine göre", status: "Ürün bazında belirlenir" },
      { label: "Duyusal hedefler", value: "Numune ile doğrulanır", status: supplyStatus },
      { label: "Kullanım alanı", value: "Talebinizde belirtiniz", status: supplyStatus },
      { label: "Ambalaj", value: "Sözleşmeye göre", status: supplyStatus },
      { label: "Fiyat", value: "Güncel teklif ile", status: "Güncel teklif ile" },
      { label: "Tedarik durumu", value: "Üretim kapasitesine göre değerlendirilir", status: supplyStatus },
    ],
    cta: "Harman Kahve İçin Teklif Al",
  },
  {
    id: "processed-coffee",
    name: "Kafeinsiz ve İşlenmiş Kahve Ürünleri",
    englishName: "Decaffeinated and Processed Coffee Products",
    group: "Talep üzerine",
    description:
      "Kafeinsiz kahve, hazır kahve ve diğer işlenmiş kahve ürünleri için taleplerinizi iletebilirsiniz. Bu ürünler tedarik kapsamı doğrulandığında katalogda aktif olarak sunulur.",
    fields: [
      { label: "Ürün formu", value: "Talebinize göre tanımlanır", status: supplyStatus },
      { label: "Kahve türü", value: "Tedarikçi kaydıyla belgelenir", status: "Tedarikçi bilgisi ile" },
      { label: "Kafein spesifikasyonu", value: "Gerekiyorsa analiz raporu ile", status: "Analiz raporu ile sunulur" },
      { label: "Teknik özellikler", value: "Şartnamenize göre", status: "Ürün bazında belirlenir" },
      { label: "Analiz belgeleri", value: "Talebinize göre sunulur", status: "Analiz raporu ile sunulur" },
      { label: "Ambalaj", value: "Ürün formuna göre", status: supplyStatus },
      { label: "Menşe", value: "Tedarikçi kaydıyla", status: "Tedarikçi bilgisi ile" },
      { label: "Tedarik durumu", value: "Kapsam doğrulandığında aktif ürün olarak sunulur", status: supplyStatus },
    ],
    cta: "İşlenmiş Kahve Ürünü Talep Et",
  },
  {
    id: "custom-form",
    name: "Özel Teknik Şartnameli Kahve",
    englishName: "Custom Specification Coffee",
    group: "Talep üzerine",
    description:
      "Belirli menşe, çeşit, çekirdek boyutu, nem, kusur toleransı, kavurma seviyesi, öğütme inceliği, duyusal profil veya ambalaj gereksiniminiz varsa şartnamenizi iletin.",
    fields: [
      { label: "Şartname", value: "Dokümanınızla iletilir", status: "Ürün bazında belirlenir" },
      { label: "Değerlendirme", value: "Tedarik seçenekleriyle karşılaştırılır", status: supplyStatus },
    ],
    cta: "Özel Kahve Talebi Oluştur",
  },
];

/* ---------------------------------- Menşe --------------------------------- */

export const originCountries = [
  "Brezilya",
  "Vietnam",
  "Kolombiya",
  "Endonezya",
  "Etiyopya",
  "Honduras",
  "Uganda",
  "Peru",
  "Guatemala",
  "Hindistan",
  "Meksika",
  "Kosta Rika",
  "Kenya",
  "Tanzanya",
];

export const originCards = [
  { title: "Menşe Ülkesi", text: "Tercih ettiğiniz ülkeyi teklif formunda belirtin; o menşeden uygun tedarik seçeneklerini araştıralım. Alternatif menşe önerilerimizi de değerlendirebilirsiniz.", icon: "Globe2" },
  { title: "Yetiştirme Bölgesi", text: "Bölge, çiftlik veya kooperatif tercihiniz varsa belirtin; doğrulanabilir tedarik seçeneklerini sunalım.", icon: "MapPin" },
  { title: "Hasat Bilgisi", text: "Hasat yılı veya dönemi tercihiniz mevcut belgelerle doğrulanabildiği ölçüde partiye yansıtılır.", icon: "CalendarDays" },
  { title: "Botanik Çeşit", text: "Varietal veya cultivar tercihiniz varsa tedarikçi kaydıyla eşleştirilir.", icon: "Sprout" },
  { title: "İzlenebilirlik", text: "Üretici, parti, menşe ve işleme bilgileri mevcut kayıtlarla ilişkilendirilerek sunulur.", icon: "Link2" },
  { title: "Menşe Tercihine Göre Teklif", text: "Belirli ülke, belirli bölge, birden fazla menşe, fiyat ve kaliteye göre alternatif menşe veya esnek tercih — teklif formunda belirtmeniz yeterli.", icon: "ClipboardList" },
];

/* ---------------------------- İşleme yöntemleri --------------------------- */

export const processingMethods = [
  { title: "Yıkanmış İşleme", english: "Washed Process", text: "Yıkanmış işleme yöntemiyle üretilen kahveleri şartnamenize göre tedarik ediyoruz. Yöntem, ürünün fiziksel ve duyusal özelliklerini etkileyebilir; her partinin profili numune ile değerlendirilir.", icon: "Droplets" },
  { title: "Doğal İşleme", english: "Natural Process", text: "Kurutma sürecinde meyve dokusunun çekirdekle birlikte kaldığı doğal işleme yöntemi; duyusal hedeflerinize göre tedarik seçenekleri sunulur.", icon: "Sun" },
  { title: "Honey İşleme", english: "Honey Process", text: "Müsilajın bir kısmının çekirdek üzerinde kaldığı honey işleme yöntemi. “Honey” ifadesi ürüne bal eklendiği anlamına gelmez.", icon: "Layers" },
  { title: "Diğer ve Özel İşleme Yöntemleri", english: "Experimental Processing", text: "Anaerobik fermantasyon ve karbonik maserasyon gibi özel yöntemler, gerçek ürün belgeleriyle doğrulanan partilerde tedarik edilir.", icon: "FlaskConical" },
  { title: "İşleme Yöntemi ve Parti Bilgisi", english: "Lot Information", text: "Tercih ettiğiniz yöntemi, alternatiflere açıklığınızı ve parti izlenebilirliği talebinizi teklif formunda belirtin.", icon: "FileSpreadsheet" },
];

/* --------------------------- Teknik özellikler ---------------------------- */

export const technicalCards = [
  { title: "Botanik Kimlik", text: "Arabica, Robusta veya diğer kahve ürünlerinin kimliği tedarikçi belgeleri ve parti kaydıyla değerlendirilir." },
  { title: "Menşe ve Parti İzlenebilirliği", text: "Menşe ülkesi, yetiştirme bölgesi, üretici, parti ve hasat bilgileri mevcut kayıtlarla sunulur." },
  { title: "Çekirdek Boyutu", text: "Yeşil kahvede çekirdek boyutu ve sınıflandırması, kullandığınız standarda ve tedarikçi spesifikasyonuna göre belirlenir." },
  { title: "Nem İçeriği", text: "Nem, parti bazında ölçülür ve analiz raporuyla sunulur." },
  { title: "Fiziksel Kusurlar", text: "Kırık çekirdek, böcek hasarı, renk bozukluğu ve yabancı madde kriterleri sözleşmesel toleranslara göre uygulanır." },
  { title: "Yoğunluk ve Fiziksel Yapı", text: "Çekirdek yoğunluğu ve fiziksel yapı, uygun olduğunda kalite değerlendirmesinde kullanılır." },
  { title: "İşleme Yöntemi", text: "Yıkanmış, doğal, honey veya diğer yöntemler tedarikçi kayıtları ve parti bilgileriyle belirtilir." },
  { title: "Duyusal Profil", text: "Aroma, asidite, gövde, denge ve bitiş özellikleri numune değerlendirmesiyle netleştirilir." },
  { title: "Kavurma Seviyesi", text: "Kavrulmuş kahvede kavurma seviyesi, kullanılan sınıflandırma sistemiyle birlikte belirtilir." },
  { title: "Öğütme İnceliği", text: "Öğütülmüş kahve için filtre, espresso veya diğer kullanım yöntemlerine uygun öğütme inceliği şartnamenize göre belirlenir." },
  { title: "Kafein ve Kimyasal Parametreler", text: "Kafein ve diğer bileşenlere ilişkin değerler, gerektiğinde laboratuvar raporuyla sunulur." },
  { title: "Mikotoksin ve Gıda Güvenliği", text: "Okratoksin A, pestisit kalıntıları ve diğer kirleticiler için analiz gereksinimleri hedef pazara ve şartnamenize göre değerlendirilir." },
  { title: "Ambalaj ve Koruma", text: "Ambalajın oksijen, nem, ışık ve yabancı koku gibi etkenlere karşı uygunluğu ürün formuna göre planlanır." },
];

export const technicalTable: { parameter: string; description: string; status: string }[] = [
  { parameter: "Ürün adı", description: "Ticari ürün tanımı", status: "Tedarikçi bilgisi" },
  { parameter: "Botanik tür", description: "Arabica, Robusta veya diğer tür", status: "Parti bazında belgelenir" },
  { parameter: "Menşe", description: "Doğrulanabilir menşe", status: "Tedarikçi kaydıyla" },
  { parameter: "Yetiştirme bölgesi", description: "Mevcutsa bölge veya üretici", status: "Tedarikçi kaydı" },
  { parameter: "Hasat bilgisi", description: "Hasat dönemi veya yılı", status: "Mevcutsa belirtilir" },
  { parameter: "İşleme yöntemi", description: "Yıkanmış, doğal, honey vb.", status: "Parti bazında" },
  { parameter: "Ürün formu", description: "Yeşil, kavrulmuş, öğütülmüş", status: "Ürün bazında" },
  { parameter: "Çekirdek boyutu", description: "Uygun ürünlerde", status: "Şartnamenize göre" },
  { parameter: "Nem", description: "Uygun ürünlerde", status: "Analiz raporu ile" },
  { parameter: "Fiziksel kusurlar", description: "Kusur sınıflandırması", status: "Sözleşmesel tolerans" },
  { parameter: "Yoğunluk", description: "Uygun olduğunda", status: "Ölçüm yöntemi ile" },
  { parameter: "Duyusal profil", description: "Aroma ve tat özellikleri", status: "Numune ile değerlendirilir" },
  { parameter: "Kavurma seviyesi", description: "Kavrulmuş ürünlerde", status: "Ürün bazında" },
  { parameter: "Öğütme inceliği", description: "Öğütülmüş ürünlerde", status: "Şartnamenize göre" },
  { parameter: "Kafein", description: "Gerektiğinde", status: "Laboratuvar raporu" },
  { parameter: "Okratoksin A", description: "Uygulanabilir olduğunda", status: "Laboratuvar raporu" },
  { parameter: "Pestisit kalıntıları", description: "Hedef pazara göre", status: "Laboratuvar raporu" },
  { parameter: "Ambalaj", description: "Ürün ve sözleşmeye göre", status: "Tedarikçi bilgisi" },
  { parameter: "Parti izlenebilirliği", description: "Parti ve menşe bilgileri", status: "Tedarikçi kaydıyla" },
];

/* ----------------------------- Hizmet verilen sektörler ------------------- */

export const applications = [
  { title: "Kahve Kavurma Tesisleri", text: "Kavurma tesisleri için yeşil kahve çekirdeği tedariki; tür, menşe ve fiziksel kalite şartnamenize göre.", icon: "Flame", target: "#urun-formlari" },
  { title: "Kahve Markaları", text: "Ürün portföyünüz için yeşil, kavrulmuş veya öğütülmüş kahve tedariki; harman ve duyusal hedeflerinize göre.", icon: "Tag", target: "#urun-formlari" },
  { title: "Kafe ve Kafe Zincirleri", text: "Şubeleriniz için düzenli kahve tedariki; ürün formu ve ambalaj gereksiniminize göre planlanır.", icon: "CupSoda", target: "#teklif-formu" },
  { title: "Otel, Restoran ve Catering", text: "Profesyonel işletmeler için kullanım yönteminize ve miktarınıza uygun kahve tedariki.", icon: "UtensilsCrossed", target: "#teklif-formu" },
  { title: "Perakende ve Süpermarket Tedariki", text: "Perakende kanallarına uygun ambalaj ve üretim kapasitesine göre kahve tedariki.", icon: "ShoppingCart", target: "#ambalaj-depolama" },
  { title: "Kahve Harmanlama", text: "Teknik ve duyusal hedefinize göre harman kahve taleplerini değerlendiriyoruz.", icon: "Blend", target: "#teklif-formu" },
  { title: "İçecek ve Gıda Üretimi", text: "İçecek, tatlı, çikolata, dondurma ve diğer gıda formülasyonlarınız için kahve hammaddesi tedariki.", icon: "Factory", target: "#teklif-formu" },
  { title: "Hazır Kahve ve Endüstriyel Üretim", text: "Hazır kahve ve işlenmiş kahve ürünleri için tedarik kapsamı doğrulandığında talepler değerlendirilir.", icon: "Boxes", target: "#urun-formlari" },
  { title: "Özel Markalı Ürünler", text: "Private label ve özel ambalaj seçenekleri, tedarik ve işleme kapasitesi doğrulandığında sunulur.", icon: "BadgeCheck", target: "#teklif-formu" },
];

/* ------------------------------ Kalite / QC ------------------------------- */

export const qualityCards = [
  { title: "Yeşil Kahve Kalitesi", items: ["Çekirdek boyutu", "Nem", "Fiziksel kusurlar", "Kırık ve hasarlı çekirdekler", "Yabancı madde", "Görünüm ve renk", "İşleme yöntemi", "Menşe ve parti bilgileri"] },
  { title: "Kavrulmuş Kahve Kalitesi", items: ["Kavurma seviyesi", "Kavurma tarihi veya parti bilgisi", "Çekirdek görünümü", "Duyusal özellikler", "Ambalaj bütünlüğü", "Depolama koşulları", "Sözleşmesel kabul kriterleri"] },
  { title: "Öğütülmüş Kahve Kalitesi", items: ["Öğütme inceliği", "Öğütme homojenliği", "Duyusal profil", "Ürün kimliği", "Ambalaj", "Depolama", "Uygun analiz parametreleri"] },
  { title: "Specialty Coffee Değerlendirmesi", items: ["Uygun değerlendirme yöntemi", "Kullanılan standart veya protokol", "Puanlama tarihi", "Parti bilgileri", "Doğrulanmış rapor ile sunulur"] },
  { title: "Menşe ve İzlenebilirlik", items: ["Menşe kaydı", "Üretici bilgisi", "Parti numarası", "İşleme yöntemi", "Hasat bilgisi"] },
  { title: "Gıda Güvenliği Kriterleri", items: ["Okratoksin A", "Pestisit kalıntıları", "Diğer ilgili parametreler", "Hedef pazarın uygulanabilir gereklilikleri", "Alıcı şartnamesi"] },
  { title: "Sözleşmesel Kabul Kriterleri", items: ["Ürün özellikleri", "Toleranslar", "Numune alma yöntemi", "Analiz yöntemi", "Uygunsuzluk prosedürü"] },
  { title: "Parti Bazında Değerlendirme", items: ["Parti bilgileri", "Ürün spesifikasyonu", "Numune sonuçları", "Mevcut analiz raporları"] },
];

export const qcCards = [
  { title: "Ürün Spesifikasyonu", text: "Botanik tür, menşe, işleme yöntemi, fiziksel kalite ve duyusal gereksinimleriniz sipariş öncesinde netleştirilir.", icon: "FileSpreadsheet" },
  { title: "Numune ve Ön Değerlendirme", text: "Numune üzerinden fiziksel, duyusal veya teknik değerlendirme yapabilirsiniz; numune koşulları tedarikçi onayıyla netleşir.", icon: "FlaskConical" },
  { title: "Görsel ve Fiziksel Kontrol", text: "Yeşil kahvede çekirdek görünümü, kusurlar, boyut ve yabancı madde; kavrulmuş ve öğütülmüş ürünlerde ürün formuna uygun kriterler uygulanır.", icon: "SearchCheck" },
  { title: "Nem ve Fiziksel Parametreler", text: "Nem, çekirdek boyutu ve diğer fiziksel parametreler uygun ölçüm yöntemleriyle değerlendirilir ve raporlanır.", icon: "Gauge" },
  { title: "Duyusal Değerlendirme", text: "Aroma, asidite, gövde, denge ve bitiş özellikleri uygun değerlendirme yöntemi ve numune koşullarıyla ele alınır.", icon: "CupSoda" },
  { title: "Laboratuvar Analizleri", text: "Gerekli testler yetkin laboratuvarlar üzerinden değerlendirilir; raporlar talebinize göre sunulur.", icon: "Microscope" },
  { title: "Parti Bazında İzlenebilirlik", text: "Parti numarası, menşe, hasat, işleme ve analiz belgeleri ilişkilendirilerek sunulur.", icon: "Link2" },
  { title: "Uygunsuzluk Yönetimi", text: "Uygunsuzluklar sözleşmedeki kabul kriterleri, analiz raporları ve mutabık kalınan prosedürler çerçevesinde ele alınır.", icon: "AlertTriangle" },
];

export const sensoryCards = [
  { title: "Aroma", text: "Çiçeksi, meyvemsi, çikolata benzeri, fındıksı, baharatımsı ve diğer aroma tanımları numune değerlendirmesiyle netleştirilir." },
  { title: "Asidite", text: "Kahvenin duyusal asiditesi ile ürünün ölçülen kimyasal pH değeri farklı kavramlardır." },
  { title: "Gövde", text: "Gövde, kahvenin ağız hissi ve duyusal yapısını ifade eder; profiliniz numune ile doğrulanır." },
  { title: "Tat Dengesi", text: "Tat dengesi; tatlılık, acılık, asidite ve diğer duyusal özelliklerin birlikte değerlendirilmesiyle ele alınır." },
  { title: "Bitiş", text: "Kahvenin yutulduktan sonra kalan duyusal izlenimleri uygun değerlendirme yöntemine göre kayıt altına alınır." },
  { title: "Kavurma ve Hazırlama Etkisi", text: "Duyusal özellikler yalnızca menşe ile belirlenmez; kavurma, öğütme, su ve hazırlama koşulları da etkilidir." },
  { title: "Numune Değerlendirmesi", text: "Hedeflediğiniz duyusal profili numune talebinizde belirtin; değerlendirme için numune planlanır." },
  { title: "Puanlama ve Değerlendirme Sistemi", text: "Puanlama sistemi kullanılacaksa sistemin adı, sürümü, değerlendirme tarihi ve parti bilgileri raporla sunulur." },
];

export const foodSafetyCards = [
  { title: "Okratoksin A", text: "Kahve ürünleri açısından değerlendirilmesi gerekebilecek mikotoksinlerden biridir. İlgili ürün kategorisindeki uygulanabilir mevzuat kontrol edilir, gerektiğinde parti bazlı analiz talep edilir ve sonuçlar uygun birim, yöntem ve rapor kapsamıyla sunulur. Hedef pazardaki geçerli limitler resmî kaynaklardan doğrulanır.", badge: "Analiz raporu ile sunulur" },
  { title: "Pestisit Kalıntıları", text: "Hedef pazarın yürürlükteki maksimum kalıntı limitleri ve ilgili ürün gereklilikleri esas alınır. Farklı pazarların limitleri birbirinin yerine kullanılmaz.", badge: "Varış ülkesinde doğrulanır" },
  { title: "Nem ve Depolama", text: "Nem, depolama koşulları, ambalaj bütünlüğü ve taşıma koşulları kahve kalitesini etkiler. Nem değeri tek başına ürünün mikotoksinlerden arındırıldığını kanıtlamaz.", badge: "Ürün formuna göre" },
  { title: "Mikrobiyolojik Parametreler", text: "Uygun olduğu durumlarda mikrobiyolojik analiz gereksinimleri ürün formu, üretim süreci, hedef pazar ve şartnamenize göre belirlenir.", badge: "Gereksinime göre" },
  { title: "Ağır Metaller ve Diğer Kirleticiler", text: "Hedef pazarda ve ilgili ürün kategorisinde uygulanabilir olduğu durumlarda analiz gereksinimleri doğrulanır.", badge: "Gereksinime göre" },
  { title: "Kafein", text: "Kafein içeriğine ilişkin değerler ürün formuna, kahve türüne, işleme yöntemine ve analiz kapsamına göre değerlendirilir. Kafeinsiz ürünlerde kalan kafein miktarı ve mevzuata uygunluk uygun analizlerle doğrulanır.", badge: "Analiz raporu ile sunulur" },
  { title: "Fiziksel Yabancı Maddeler", text: "Yabancı madde ve fiziksel safsızlıklar ürün şartnamesi ve ilgili mevzuat kapsamında değerlendirilir.", badge: "Ürün formuna göre" },
  { title: "Analiz Raporlarının Sunumu", text: "Raporlar; ürün adı, botanik tür, menşe ve parti kimliği, numune alma tarihi, analiz tarihi, kullanılan yöntem, sonuçlar ve birimler, laboratuvar bilgisi ve rapor kapsamıyla birlikte sunulur.", badge: "Tedarikçi bilgisi ile" },
];

export const foodSafetyWarnings = [
  "Okratoksin A içermez",
  "Pestisitsiz",
  "Kalıntısız ürün",
  "Her türlü kirleticiden arındırılmıştır",
  "%100 güvenli",
  "Her ülkenin mevzuatına uygundur",
  "Organik sertifikalı",
  "Kafeinsiz",
  "Belirli bir kafein değerine sahiptir",
];

/* --------------------------------- Belgeler -------------------------------- */

export const documentGroups = [
  {
    title: "Teknik ve Kalite Belgeleri",
    icon: "FileCheck2",
    items: [
      "Ürün teknik spesifikasyonu",
      "Ürün analiz sertifikası",
      "Laboratuvar test raporları",
      "Nem ve fiziksel kalite raporları",
      "Pestisit kalıntı analizleri",
      "Okratoksin A analiz raporu",
      "İlgili kirletici analizleri",
      "Duyusal değerlendirme raporu",
      "Specialty coffee puanlama raporu",
      "Ürün izlenebilirlik kayıtları",
      "İlgili kalite yönetim sistemi belgeleri",
      "Organik veya diğer sertifikalar",
    ],
    note: "Talebinize göre sunulur",
  },
  {
    title: "Ticari ve Sevkiyat Belgeleri",
    icon: "FileText",
    items: [
      "Ticari fatura",
      "Paketleme listesi",
      "Konşimento veya ilgili taşıma belgesi",
      "Menşe şahadetnamesi",
      "Sigorta belgesi",
      "Uygulanabilir diğer sözleşmesel belgeler",
      "Parti ve sevkiyat kayıtları",
    ],
    note: "Ticari koşullara göre",
  },
  {
    title: "İthalat ve Mevzuat Belgeleri",
    icon: "Landmark",
    items: [
      "İlgili HS/GTİP kodunun doğrulanması",
      "Hedef ülkedeki ithalat gerekliliklerinin incelenmesi",
      "Uygulanabilir gümrük vergileri ve mali yükümlülükler",
      "Gıda güvenliği gereklilikleri",
      "Pestisit ve kirletici limitlerinin kontrolü",
      "Menşe ve tercihli ticaret belgelerinin değerlendirilmesi",
      "Hedef pazara özgü etiketleme ve ambalaj gereklilikleri",
      "Organik sertifikasyon doğrulaması",
      "Ürün formuna göre diğer resmî kontroller",
    ],
    note: "Varış ülkesinde doğrulanır",
  },
];

/* --------------------------- Ambalaj ve depolama -------------------------- */

export const packagingCards = [
  { title: "Yeşil Kahve Ambalajı", text: "Jüt çuval, iç astarlı ambalaj veya özel ambalaj seçenekleri; menşeinize, taşıma koşullarınıza ve depolama sürenize göre planlanır.", icon: "Package" },
  { title: "Kavrulmuş Kahve Ambalajı", text: "Tazelik, oksijen ve nemle etkileşim, ambalaj bütünlüğü ve depolama koşulları dikkate alınarak ambalaj planlanır.", icon: "Boxes" },
  { title: "Öğütülmüş Kahve Ambalajı", text: "Aroma kaybı, oksijen, nem ve yabancı koku riskleri ambalaj seçiminde dikkate alınır.", icon: "PackageOpen" },
  { title: "Özel Ambalaj", text: "Özel ambalaj ve private label seçenekleri, tedarik ve işleme kapasitesi doğrulandığında sunulur.", icon: "BadgeCheck" },
  { title: "Etiketleme ve Parti Bilgileri", text: "Ürün adı, tür, menşe, parti numarası, net ağırlık ve kavurma tarihi bilgileri sözleşme ve hedef pazar gerekliliklerine göre belirlenir.", icon: "Tag" },
  { title: "Depolama Koşulları", text: "Sıcaklık, bağıl nem, havalandırma, ışık ve yabancı koku koşulları ürün formuna göre değerlendirilir.", icon: "Warehouse" },
  { title: "Yükleme Öncesi Kontrol", text: "Ambalaj, işaretleme, miktar, parti bilgileri ve sevkiyat belgeleri sözleşme kapsamına göre kontrol edilir.", icon: "ClipboardCheck" },
];

/* ------------------------------ Tedarik süreci ---------------------------- */

export const supplySteps = [
  { step: "01", title: "Talep ve Ürün Tanımı", text: "Arabica, Robusta, harman kahve veya başka bir ürün talebiniz netleştirilir." },
  { step: "02", title: "Teknik Şartname", text: "Ürün formu, menşe, işleme yöntemi, çekirdek boyutu, nem, kusur toleransı, kavurma ve öğütme gereksinimleriniz belirlenir." },
  { step: "03", title: "Tedarik Seçeneklerinin Değerlendirilmesi", text: "Ürün kimliği, menşe, parti bilgileri ve ticari koşullara göre uygun tedarik seçenekleri sunulur." },
  { step: "04", title: "Numune ve Teknik Değerlendirme", text: "Numune, teknik doküman veya duyusal değerlendirme seçenekleri ele alınır." },
  { step: "05", title: "Kalite ve Gıda Güvenliği", text: "Talep ettiğiniz analizler, parti belgeleri ve uygulanabilir mevzuat gereklilikleri incelenir." },
  { step: "06", title: "Ticari Teklif", text: "Miktar, ambalaj, teslim şekli, hedef ülke ve diğer ticari koşullara göre güncel teklif hazırlanır." },
  { step: "07", title: "Sipariş ve Sözleşme", text: "Ürün, kalite, miktar, fiyat, ödeme, teslimat ve kabul kriterleri sözleşmede netleştirilir." },
  { step: "08", title: "Sevkiyat ve Dokümantasyon", text: "Sevkiyat planı, taşıma belgeleri ve uygulanabilir ithalat gereklilikleri işlem bazında yürütülür." },
  { step: "09", title: "Düzenli Tedarik", text: "Talebinize ve tedarik kapasitesine bağlı olarak tekrar sipariş veya dönemsel tedarik planı oluşturulabilir." },
];

export const logisticsCards = [
  { title: "Taşıma Planlaması", items: ["Yükleme noktası", "Menşe ülkesi", "Varış ülkesi ve limanı", "Tahmini sevkiyat hacmi", "Ambalaj ve istifleme", "Transit süresi", "Taşıma yöntemi", "Ürün koruma gereksinimleri"], icon: "Ship" },
  { title: "Konteyner ve Yükleme", items: ["Konteyner tipi", "Yükleme miktarı", "İstifleme yöntemi", "Gerçek ambalaj ölçüleri", "Taşıma sınırları", "Lojistik teklifi"], icon: "Container" },
  { title: "Nem, Koku ve Yoğuşma Riskleri", items: ["Nem maruziyeti", "Yabancı koku riski", "Yoğuşma (container rain) riski", "Ambalaj koruması", "Sevkiyat bazında değerlendirme"], icon: "Droplets" },
  { title: "Yükleme Öncesi Kontrol", items: ["Miktar", "Ambalaj", "Parti işaretleri", "Belgeler", "Sözleşmesel gereklilikler"], icon: "ClipboardCheck" },
  { title: "Uluslararası Ticaret", items: ["Taşıma yöntemi", "Incoterms® 2020 teslim şekli", "Sigorta", "Ödeme koşulları", "İşlem bazında değerlendirme"], icon: "Globe2" },
];

export const incoterms = [
  { code: "EXW", note: "Tüm taşıma modları" },
  { code: "FCA", note: "Tüm taşıma modları" },
  { code: "FOB", note: "Deniz ve iç su yolu taşımacılığı" },
  { code: "CFR", note: "Deniz ve iç su yolu taşımacılığı" },
  { code: "CIF", note: "Deniz ve iç su yolu taşımacılığı" },
  { code: "CPT", note: "Tüm taşıma modları" },
  { code: "CIP", note: "Tüm taşıma modları" },
  { code: "DAP", note: "Tüm taşıma modları" },
  { code: "DPU", note: "Tüm taşıma modları" },
  { code: "DDP", note: "Tüm taşıma modları" },
];

export const importTopics = [
  { topic: "Kahvenin doğru HS/GTİP kodu", status: "Gümrük müşaviri teyidi gerekli" },
  { topic: "Yeşil, kavrulmuş, öğütülmüş veya işlenmiş kahve ayrımı", status: "Ürün bazında değerlendirilir" },
  { topic: "Ürünün botanik türü ve ticari sınıflandırması", status: "Tedarikçi belgesi gerekli" },
  { topic: "Gümrük vergileri ve diğer mali yükümlülükler", status: "Resmî kaynak kontrolü gerekli" },
  { topic: "Menşe ve tercihli ticaret uygulamaları", status: "Resmî kaynak kontrolü gerekli" },
  { topic: "Gıda güvenliği mevzuatı", status: "Resmî kaynak kontrolü gerekli" },
  { topic: "Uygulanabilir pestisit limitleri", status: "Resmî kaynak kontrolü gerekli" },
  { topic: "Okratoksin A ve diğer kirleticiler için gereklilikler", status: "Resmî kaynak kontrolü gerekli" },
  { topic: "Kafein veya kafeinsiz ürün gereklilikleri", status: "Ürün bazında değerlendirilir" },
  { topic: "Etiketleme ve ambalaj şartları", status: "Resmî kaynak kontrolü gerekli" },
  { topic: "İthalatçı kayıt ve bildirim gereklilikleri", status: "Resmî kaynak kontrolü gerekli" },
  { topic: "Gerekli belgeler ve uygunluk kontrolleri", status: "Tedarikçi belgesi gerekli" },
  { topic: "Organik ürün iddialarına ilişkin sertifikasyon", status: "Tedarikçi belgesi gerekli" },
];

/* ----------------------------------- SSS ---------------------------------- */

export const faqs = [
  { q: "Hangi kahve ürünleri için teklif talep edebilirim?", a: "Yeşil kahve çekirdeği, kavrulmuş kahve, öğütülmüş kahve, harman kahve ve specialty coffee dahil kahve ürünleri için teklif talebi oluşturabilirsiniz. Ürün seçenekleri ve tedarik koşulları talebinize göre netleştirilir." },
  { q: "Arabica ve Robusta arasındaki fark nedir?", a: "Arabica ve Robusta, kahve ticaretinde yaygın şekilde kullanılan farklı kahve gruplarıdır. Botanik kimlik, yetiştirme koşulları, fiziksel özellikler, kimyasal bileşim ve duyusal özellikler bakımından farklılık gösterebilirler. Tedarik edeceğiniz ürünün özellikleri parti ve tedarikçi bilgileriyle değerlendirilir." },
  { q: "Yeşil kahve ile kavrulmuş kahve arasındaki fark nedir?", a: "Yeşil kahve kavrulmamış çekirdek ürünüdür; kavurma tesislerinde işlenmek üzere tedarik edilir. Kavrulmuş kahve ise kavurma işleminden geçmiş, doğrudan kullanıma veya öğütmeye uygun üründür. İki ürünün kalite parametreleri, ambalaj ve depolama koşulları farklıdır." },
  { q: "Kahve için hangi teknik bilgiler gereklidir?", a: "Ürün formuna göre menşe, işleme yöntemi, çekirdek boyutu, nem, fiziksel kusurlar, kavurma seviyesi, öğütme inceliği, duyusal profil ve ambalaj bilgilerinizi iletmeniz yeterlidir. Teknik şartnameniz varsa teklif formuna ekleyebilirsiniz." },
  { q: "Kahve menşei seçebilir miyim?", a: "Evet. Tercih ettiğiniz ülkeyi veya bölgeyi teklif talebinizde belirtin; o menşeden uygun tedarik seçeneklerini araştıralım. Alternatif menşe önerilerimizi de değerlendirebilirsiniz." },
  { q: "Kahvenin fiyatı nedir?", a: "Fiyat; tür, menşe, kalite, işleme yöntemi, ürün formu, miktar, ambalaj ve teslim şekline göre güncel teklif ile belirlenir. Talebinizi iletmeniz halinde güncel fiyat teklifi hazırlanır." },
  { q: "Minimum sipariş miktarı nedir?", a: "Minimum sipariş miktarı ürün ve tedarikçiye göre belirlenir. Talebinizde ihtiyaç duyduğunuz miktarı belirtmeniz yeterlidir; uygun tedarik seçenekleri size göre değerlendirilir." },
  { q: "Kahve numunesi alabilir miyim?", a: "Evet, numune talebi oluşturabilirsiniz. Numunenin bulunabilirliği, maliyeti ve gönderim koşulları tedarikçi onayına göre netleştirilir." },
  { q: "Specialty coffee ürünleri tedarik ediliyor mu?", a: "Menşe, işleme ve parti bilgileri belgelenmiş; duyusal değerlendirme verileriyle desteklenen specialty coffee ürünleri talebinize göre değerlendirilir. Puanlama raporu mevcutsa paylaşılır." },
  { q: "Kahve hangi ambalajlarda sunulabilir?", a: "Ambalaj seçenekleri ürün formu, miktar ve sevkiyatınıza göre teklif aşamasında netleştirilir. Özel ambalaj ve private label taleplerini de iletebilirsiniz." },
  { q: "Hangi ülkelere teslimat yapılabilir?", a: "Hedef ülkenizi belirtmeniz yeterlidir. Lojistik seçenekleri ve uygulanabilir mevzuat gereklilikleri işlem bazında değerlendirilir." },
  { q: "Kahve için hangi belgeler gereklidir?", a: "Teknik spesifikasyon, analiz raporları ve ticari sevkiyat belgeleri ürün formu, menşe ve hedef ülkeye göre sunulur. İhtiyacınız olan belgeleri teklif formunda belirtebilirsiniz." },
  { q: "Düzenli kahve tedariki talep edebilir miyim?", a: "Evet. Dönemsel ihtiyaçlarınızı belirtmeniz halinde tekrar sipariş veya dönemsel tedarik planı değerlendirilir." },
  { q: "Laboratuvar analizi talep edebilir miyim?", a: "Evet. Okratoksin A, pestisit kalıntıları, nem ve diğer analizler yetkin laboratuvarlar üzerinden değerlendirilir; raporlar talebinize göre sunulur." },
  { q: "Kahve kalitesi nasıl doğrulanır?", a: "Ürün formuna göre fiziksel muayene, nem ölçümü, kusur değerlendirmesi, duyusal inceleme ve laboratuvar analizleri parti bazında birlikte değerlendirilir. Numune ile ön değerlendirme de yapabilirsiniz." },
];

/* ------------------------------ İlgili ürünler ---------------------------- */

export const relatedCategories = [
  "Kakao ve Kakao Ürünleri",
  "Kaju",
  "Hindistan Cevizi",
  "Tarçın",
  "Zencefil",
  "Zerdeçal",
  "Karabiber",
  "Kimyon",
  "Kırmızı Kurutulmuş Biber",
  "Diğer Baharatlar",
  "Aktif Karbon",
];

/* -------------------------------- Form verisi ----------------------------- */

export const companyTypes = [
  "Kahve ithalatçısı",
  "Kahve distribütörü",
  "Kahve toptancısı",
  "Kahve kavurma tesisi",
  "Kahve markası",
  "Kafe veya kafe zinciri",
  "Gıda üreticisi",
  "İçecek üreticisi",
  "Kahve paketleme şirketi",
  "Gıda hammaddesi tüccarı",
  "Diğer",
];

export const coffeeTypeOptions = [
  "Arabica",
  "Robusta",
  "Arabica–Robusta harmanı",
  "Başka tür veya özel ürün",
  "Tedarikçiyle doğrulanacak",
  "Henüz karar verilmedi",
];

export const productFormOptions = [
  "Yeşil kahve çekirdeği",
  "Kavrulmuş kahve çekirdeği",
  "Öğütülmüş kahve",
  "Specialty coffee",
  "Harman kahve",
  "Kafeinsiz kahve",
  "Hazır kahve veya işlenmiş ürün",
  "Özel teknik şartnameli ürün",
];

export const processingOptions = [
  "Yıkanmış",
  "Doğal",
  "Honey",
  "Özel işleme yöntemi",
  "Tercih yok",
  "Tedarikçiyle değerlendirilecek",
];

export const analysisOptions = [
  "Okratoksin A analizi",
  "Pestisit kalıntı analizi",
  "Nem ve fiziksel kalite raporu",
  "Kafein analizi",
  "Mikrobiyolojik analizler",
  "Ağır metal / diğer kirletici analizleri",
  "Organik veya diğer sertifika talebi",
  "Teknik spesifikasyon dokümanı",
];

export const roastLevels = [
  "Açık kavurma",
  "Orta kavurma",
  "Orta-koyu kavurma",
  "Koyu kavurma",
  "Şartnameye göre belirlenecek",
];

export const grindOptions = [
  "Kaba (French press)",
  "Orta (filtre)",
  "Orta-ince",
  "İnce (espresso)",
  "Türk kahvesi inceliği",
  "Şartnameye göre belirlenecek",
];
