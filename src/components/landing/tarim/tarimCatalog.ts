import { TARIM_PRODUCTS, type BotanicalSpec } from "./tarimData";

export const TARIM_CANONICAL =
  "https://eximeratrade.com/endustriyel-tarim-urunleri";
export const TARIM_SEO = {
  title: "Endüstriyel Tarım Ürünleri | Eximera Supply Chain",
  description:
    "Tıbbi ve aromatik bitkiler, baharatlar, yağlar ve bitkisel ekstraktları inceleyin. Ürün, ambalaj ve teslimat ihtiyaçlarınız için tedarik talebi oluşturun.",
};
/** Keep the existing accented alias and trailing-slash route working. */
export function isTarimPath(pathname: string) {
  try {
    return [
      "/endustriyel-tarim-urunleri",
      "/endüstriyel-tarım-ürünleri",
    ].includes(decodeURIComponent(pathname).replace(/\/$/, ""));
  } catch {
    return false;
  }
}

export const GROUPS = [
  {
    id: "medicinal-aromatic",
    tr: "Tıbbi & Aromatik Bitkiler",
    en: "Medicinal & Aromatic Herbs",
    descTr:
      "Kekik, biberiye, defne ve adaçayı. Doğanın özünü taşıyan bitkisel hammaddeler.",
    descEn:
      "Oregano, rosemary, bay and sage. Botanical ingredients with a natural origin.",
  },
  {
    id: "spices-oils",
    tr: "Baharatlar & Yağlar",
    en: "Spices & Oils",
    descTr:
      "Bütün baharatlar, bitkisel yağlar ve uçucu yağlar için seçenekler.",
    descEn: "Explore whole spices, plant oils and essential oil ingredients.",
  },
  {
    id: "extracts",
    tr: "Bitkisel Ekstraktlar",
    en: "Botanical Extracts",
    descTr: "Kurkumin, biberiye ve yeşil çay bazlı ekstrakt grupları.",
    descEn: "Extract categories based on turmeric, rosemary and green tea.",
  },
] as const;

/** Neutral presentation copy; the legacy catalog is not evidence of batch certification. */
export const PRODUCT_COPY: Record<
  string,
  { tr: string; en: string; descTr: string; descEn: string }
> = {
  "thyme-med-aromatic": {
    tr: "İzmir Bilyeli Kekik",
    en: "Turkish Oregano",
    descTr:
      "Gıda ve bitkisel formülasyonlar için bütün, kıyılmış veya toz kekik seçenekleri.",
    descEn:
      "Whole, cut or powdered oregano for food and botanical formulations.",
  },
  "rosemary-med-aromatic": {
    tr: "Biberiye Yaprağı",
    en: "Rosemary Leaves",
    descTr:
      "Farklı işleme ve kullanım ihtiyaçlarına yönelik aromatik biberiye yaprağı.",
    descEn:
      "Aromatic rosemary leaves for a range of processing and application needs.",
  },
  "laurel-bay-leaves": {
    tr: "Defne Yaprağı",
    en: "Bay Leaves",
    descTr: "Gıda ve endüstriyel kullanımlar için defne yaprağı ürün grubu.",
    descEn: "Bay leaf ingredients for food and industrial applications.",
  },
  "sage-officinalis": {
    tr: "Tıbbi Adaçayı",
    en: "Sage Leaves",
    descTr:
      "Bitkisel karışımlar ve hammadde ihtiyaçları için adaçayı seçenekleri.",
    descEn:
      "Sage leaf options for botanical blends and ingredient requirements.",
  },
  "black-seed-oil-cold-pressed": {
    tr: "Çörek Otu Yağı",
    en: "Black Seed Oil",
    descTr: "Gıda ve kişisel bakım formülasyonları için bitkisel yağ grubu.",
    descEn: "Plant oil ingredients for food and personal care formulations.",
  },
  "thyme-essential-oil": {
    tr: "Kekik Uçucu Yağı",
    en: "Oregano Essential Oil",
    descTr: "Aromatik formülasyon ihtiyaçlarına yönelik kekik uçucu yağı.",
    descEn: "Oregano essential oil for aromatic formulation requirements.",
  },
  "black-pepper-whole-ground": {
    tr: "Karabiber",
    en: "Black Pepper",
    descTr: "Üretim ihtiyaçlarına göre bütün veya öğütülmüş karabiber.",
    descEn: "Whole or ground black pepper to match your production needs.",
  },
  "turmeric-curcumin-extract": {
    tr: "Zerdeçal Kurkumin Ekstraktı",
    en: "Turmeric Curcumin Extract",
    descTr:
      "Kullanım amacına ve teknik gereksinime göre değerlendirilen zerdeçal ekstraktı.",
    descEn:
      "Turmeric extract assessed against your application and technical requirements.",
  },
  "rosemary-extract-carnosic": {
    tr: "Biberiye Ekstraktı",
    en: "Rosemary Extract",
    descTr: "Farklı formülasyonlar için biberiye bazlı ekstrakt seçenekleri.",
    descEn: "Rosemary-based extract options for different formulations.",
  },
  "green-tea-extract-egcg": {
    tr: "Yeşil Çay Ekstraktı",
    en: "Green Tea Extract",
    descTr: "Bitkisel formülasyonlara yönelik yeşil çay bazlı ekstrakt grubu.",
    descEn: "Green tea-based extracts for botanical formulations.",
  },
};
export function productText(product: BotanicalSpec, tr: boolean) {
  const copy = PRODUCT_COPY[product.id];
  return {
    name: copy ? (tr ? copy.tr : copy.en) : product.name,
    description: copy
      ? tr
        ? copy.descTr
        : copy.descEn
      : product.botanicalName,
  };
}
export const normalizeBotanicalText = (value: string) =>
  value
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i");
export interface CatalogFilters {
  group: string;
  application: string;
  origin: string;
  certification: string;
  query: string;
}
export const EMPTY_FILTERS: CatalogFilters = {
  group: "all",
  application: "all",
  origin: "all",
  certification: "all",
  query: "",
};
export function filterBotanicals(filters: CatalogFilters): BotanicalSpec[] {
  const applications: Record<string, string> = {
    "food-beverage": "Food & Beverage",
    nutraceutical: "Nutraceutical",
    cosmetics: "Cosmetics",
    aromatherapy: "Aromatherapy",
    pharma: "Pharma",
  };
  const origins: Record<string, string> = {
    turkey: "turkiye",
    india: "hindistan",
    egypt: "misir",
    vietnam: "vietnam",
  };
  const query = normalizeBotanicalText(filters.query.trim());
  return TARIM_PRODUCTS.filter((product) => {
    if (filters.group !== "all" && product.group !== filters.group)
      return false;
    if (
      filters.application !== "all" &&
      !product.applications.includes(applications[filters.application])
    )
      return false;
    if (
      filters.origin !== "all" &&
      !normalizeBotanicalText(product.origin).includes(origins[filters.origin])
    )
      return false;
    if (
      filters.certification === "organic" &&
      !product.certifications.some((cert) => /organic/i.test(cert))
    )
      return false;
    if (
      filters.certification === "iso-gmp" &&
      !product.certifications.some((cert) =>
        ["ISO 22000", "GMP"].includes(cert),
      )
    )
      return false;
    if (
      filters.certification === "halal-kosher" &&
      !product.certifications.some((cert) => ["Halal", "Kosher"].includes(cert))
    )
      return false;
    if (
      query &&
      !normalizeBotanicalText(
        [
          product.name,
          product.botanicalName,
          product.category,
          product.activeComponents,
          product.origin,
          product.description,
          product.hsCode,
          ...Object.values(PRODUCT_COPY[product.id] || {}),
        ].join(" "),
      ).includes(query)
    )
      return false;
    return true;
  });
}
