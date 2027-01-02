import type { ProductSubmenuItem } from "../wxm/types";

/** The five product navigation categories introduced in December 2026. No stock/certification claims. */
export const ADDITIONAL_PRODUCT_SECTORS: ProductSubmenuItem[] = [
  {
    id: "sec-baharatlar",
    labelTr: "Baharatlar",
    label: "Spices",
    icon: "🌶️",
    href: "/baharatlar",
    active: true,
    desc: "Bütün, öğütülmüş ve kurutulmuş baharat grupları için tedarik talepleri.",
    descEn: "Sourcing enquiries for whole, ground and dried spice categories.",
  },
  {
    id: "sec-ekstraktlar",
    labelTr: "Ekstraktlar",
    label: "Extracts",
    icon: "🌿",
    href: "/ekstraktlar",
    active: true,
    desc: "Bitkisel ekstraktlar ve kullanım amacına göre hammadde ihtiyaçları.",
    descEn:
      "Botanical extracts and raw material requirements for your application.",
  },
  {
    id: "sec-su-urunleri",
    labelTr: "Su Ürünleri",
    label: "Seafood",
    icon: "🐟",
    href: "/su-urunleri",
    active: true,
    desc: "Balık, kabuklu ve diğer su ürünleri için ürün ve lojistik talepleri.",
    descEn:
      "Product and logistics enquiries for fish, shellfish and other seafood.",
  },
  {
    id: "sec-hindistan-cevizi",
    labelTr: "Hindistan Cevizi Bazlı Ürünler",
    label: "Coconut-Based Products",
    icon: "🥥",
    href: "/hindistan-cevizi-bazli-urunler",
    active: true,
    desc: "Hindistan cevizi türevleri ve gıda veya endüstriyel kullanım ihtiyaçları.",
    descEn:
      "Coconut derivatives for food and industrial application enquiries.",
  },
  {
    id: "sec-tarim-emtialari",
    labelTr: "Tarım Emtiaları",
    label: "Agricultural Commodities",
    icon: "🌾",
    href: "/tarim-emtialari",
    active: true,
    desc: "Tahıl, bakliyat ve yağlı tohumlar için dökme veya ambalajlı tedarik talepleri.",
    descEn:
      "Bulk or packaged sourcing enquiries for grains, pulses and oilseeds.",
  },
];

export function additionalSectorForPath(pathname: string) {
  return ADDITIONAL_PRODUCT_SECTORS.find(
    (item) => item.href === pathname.replace(/\/$/, ""),
  );
}
