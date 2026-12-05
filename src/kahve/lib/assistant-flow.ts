/**
 * Kahve B2B Satış Asistanı — kural tabanlı görüşme akışı.
 *
 * ÖNEMLİ: Bu akış bir üretken yapay zekâ modeline bağlı DEĞİLDİR.
 * Sunucu tarafında tanımlı sabit sorulardan oluşur, ürün/fiyat/stok/analiz
 * verisi üretmez ve toplanan bilgileri yalnızca nitelikli RFQ taslağına çevirir.
 */

export type AssistantQuestion = {
  key: string;
  question: string;
  options?: string[];
  free?: boolean;
  placeholder?: string;
  appliesTo?: (answers: Record<string, string>) => boolean;
};

export const assistantFlow: AssistantQuestion[] = [
  {
    key: "companyType",
    question: "Öncelikle şirket türünüzü belirtir misiniz?",
    options: [
      "Kahve ithalatçısı",
      "Kahve kavurma tesisi",
      "Kahve markası / private label",
      "Kafe veya kafe zinciri",
      "Gıda veya içecek üreticisi",
      "Distribütör / toptancı",
      "Diğer",
    ],
  },
  {
    key: "coffeeType",
    question: "Arabica mı, Robusta mı arıyorsunuz?",
    options: [
      "Arabica",
      "Robusta",
      "Arabica–Robusta harmanı",
      "Tedarikçiyle doğrulanacak",
      "Henüz karar verilmedi",
    ],
  },
  {
    key: "productForm",
    question: "Yeşil kahve, kavrulmuş çekirdek veya öğütülmüş kahve mi tercih ediyorsunuz?",
    options: [
      "Yeşil kahve çekirdeği",
      "Kavrulmuş kahve çekirdeği",
      "Öğütülmüş kahve",
      "Specialty coffee",
      "Kafeinsiz / işlenmiş ürün",
      "Özel teknik şartnameli ürün",
    ],
  },
  {
    key: "application",
    question: "Ürünü hangi kullanım amacı için satın alıyorsunuz?",
    options: [
      "Kavurma ve yeniden satış",
      "Kendi markamız için üretim",
      "Kafe / HoReCa kullanımı",
      "Endüstriyel gıda veya içecek üretimi",
      "Yeniden ihracat / ticaret",
      "Diğer",
    ],
  },
  {
    key: "origin",
    question: "Belirli bir menşe veya yetiştirme bölgesi şartınız var mı?",
    options: [
      "Belirli bir ülke tercihim var",
      "Birden fazla menşe değerlendirebilirim",
      "Fiyat ve kaliteye göre alternatif menşe",
      "Menşe konusunda esnekim",
    ],
  },
  {
    key: "originDetail",
    question: "Tercih ettiğiniz ülke veya bölgeyi yazabilir misiniz?",
    free: true,
    placeholder: "Örn. Brezilya / Cerrado Mineiro",
    appliesTo: (a) => a.origin === "Belirli bir ülke tercihim var",
  },
  {
    key: "processing",
    question: "Yıkanmış, doğal veya honey işleme yöntemi tercihiniz var mı?",
    options: [
      "Yıkanmış",
      "Doğal",
      "Honey",
      "Özel işleme yöntemi",
      "Tercih yok",
      "Tedarikçiyle değerlendirilecek",
    ],
    appliesTo: (a) =>
      a.productForm === "Yeşil kahve çekirdeği" ||
      a.productForm === "Specialty coffee" ||
      a.productForm === "Özel teknik şartnameli ürün",
  },
  {
    key: "physicalSpec",
    question:
      "Belirli bir çekirdek boyutu, nem veya fiziksel kusur toleransı şartınız var mı?",
    free: true,
    placeholder: "Örn. elek boyutu ve kusur toleransı şartnamemizde tanımlı",
    appliesTo: (a) => a.productForm === "Yeşil kahve çekirdeği",
  },
  {
    key: "roastLevel",
    question: "Hedeflediğiniz kavurma seviyesi nedir?",
    options: [
      "Açık kavurma",
      "Orta kavurma",
      "Orta-koyu kavurma",
      "Koyu kavurma",
      "Şartnameye göre belirlenecek",
    ],
    appliesTo: (a) =>
      a.productForm === "Kavrulmuş kahve çekirdeği" || a.productForm === "Öğütülmüş kahve",
  },
  {
    key: "grind",
    question: "Hangi öğütme inceliğine ihtiyaç duyuyorsunuz?",
    options: [
      "Kaba (French press)",
      "Orta (filtre)",
      "Orta-ince",
      "İnce (espresso)",
      "Türk kahvesi inceliği",
      "Şartnameye göre belirlenecek",
    ],
    appliesTo: (a) => a.productForm === "Öğütülmüş kahve",
  },
  {
    key: "sensory",
    question: "Belirli bir duyusal profil beklentiniz var mı?",
    free: true,
    placeholder: "Örn. dengeli gövde, düşük asidite — numune ile doğrulanacak",
  },
  {
    key: "analysis",
    question: "Okratoksin A veya pestisit kalıntı analizi talep ediyor musunuz?",
    options: [
      "Okratoksin A analizi",
      "Pestisit kalıntı analizi",
      "Her ikisi",
      "Diğer analizler (açıklayacağım)",
      "Şu aşamada gerekmiyor",
    ],
  },
  {
    key: "quantity",
    question: "Hangi miktarda satın almayı planlıyorsunuz?",
    free: true,
    placeholder: "Örn. 2 x 20' konteyner / yıllık tahmini ihtiyaç",
  },
  {
    key: "packaging",
    question: "Belirli bir ambalaj tercihiniz var mı?",
    free: true,
    placeholder: "Örn. dökme çuval / perakende ambalaj / private label",
  },
  {
    key: "destination",
    question: "Hangi ülkeye ve varış noktasına teslimat istiyorsunuz?",
    free: true,
    placeholder: "Örn. Türkiye / Mersin Limanı",
  },
  {
    key: "incoterm",
    question: "Tercih ettiğiniz Incoterms® 2020 teslim şekli nedir?",
    options: ["EXW", "FCA", "FOB", "CFR", "CIF", "CPT", "CIP", "DAP", "DPU", "DDP", "Belirlenmedi"],
  },
];

export function nextQuestion(
  answers: Record<string, string>,
): AssistantQuestion | null {
  for (const q of assistantFlow) {
    if (q.appliesTo && !q.appliesTo(answers)) continue;
    if (!answers[q.key]) return q;
  }
  return null;
}

export const assistantFieldLabels: Record<string, string> = {
  companyType: "Şirket türü",
  coffeeType: "Kahve türü",
  productForm: "Ürün formu",
  application: "Kullanım amacı",
  origin: "Menşe yaklaşımı",
  originDetail: "Menşe detayı",
  processing: "İşleme yöntemi",
  physicalSpec: "Fiziksel şartname",
  roastLevel: "Kavurma seviyesi",
  grind: "Öğütme inceliği",
  sensory: "Duyusal beklenti",
  analysis: "Analiz talebi",
  quantity: "Miktar",
  packaging: "Ambalaj",
  destination: "Varış noktası",
  incoterm: "Incoterm",
};
