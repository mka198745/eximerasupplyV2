import { ADDITIONAL_PRODUCT_SECTORS } from "./additionalProductSectors";
import type { ProductSubmenuItem } from "../wxm/types";

/** Existing system product/industry catalog. Navigation and producer registration share IDs. */
export const SYSTEM_PRODUCT_SUBMENU_ITEMS: ProductSubmenuItem[] = [
  {
    id: "sec-all",
    label: "All Sectors",
    labelTr: "Tüm Sektörler",
    icon: "📦",
    href: "/tum-sektorler",
    active: true,
    badge: "Tümü",
    desc: "Tüm endüstriyel tedarik ve hammadde sektörlerini tek ekranda inceleyin.",
    descEn:
      "Explore all industrial supply and raw material sectors in one screen.",
  },
  {
    id: "sec-kahve",
    label: "Coffee & Green Coffee",
    labelTr: "Kahve",
    icon: "☕",
    href: "/kahve",
    active: true,
    desc: "Yeşil kahve (Green Coffee), Specialty lotlar, kavrulmuş çekirdek ve endüstriyel kahve türevleri.",
    descEn:
      "Green coffee, specialty lots, roasted beans and industrial coffee derivatives.",
  },
  {
    id: "sec-aktif-karbon",
    label: "Activated Carbon Products",
    labelTr: "Aktif Karbon Ürünleri",
    icon: "🧪",
    href: "/aktif-karbon",
    active: true,
    badge: "Yeni",
    desc: "Su arıtma, hava/gaz, biyogaz H2S, altın CIP ve endüstriyel prosesler için GAC, PAC ve Pellet aktif karbon.",
    descEn:
      "GAC, PAC and Pelletized activated carbon for water treatment, gas purification, biogas H2S and gold mining.",
  },
  {
    id: "sec-tarim",
    label: "Industrial Agricultural Products",
    labelTr: "Endüstriyel Tarım Ürünleri",
    icon: "🌱",
    href: "/endustriyel-tarim-urunleri",
    active: true,
    desc: "Buğday, mısır, soya, arpa, ayçiçek yağı ve dökme tarım emtiaları.",
    descEn:
      "Wheat, corn, soy, barley, sunflower oil and bulk agricultural commodities.",
  },
  {
    id: "sec-metal",
    label: "Metal & Metallurgy",
    labelTr: "Metal ve Metalurji",
    icon: "🔥",
    href: "/metal-ve-metalurji",
    active: true,
    desc: "Yassı çelik, nervürlü inşaat demiri, kütük, profil, tel çubuk ve boru.",
    descEn: "Flat steel, rebar, billets, profiles, wire rod and steel pipes.",
  },
  {
    id: "sec-chemical",
    label: "Chemical Products",
    labelTr: "Kimya Ürünleri",
    icon: "🧪",
    href: "/kimya-urunleri",
    active: true,
    desc: "Kostik soda, asitler, sodyum sülfat, baz yağlar ve endüstriyel kimyasallar.",
    descEn:
      "Caustic soda, industrial acids, sodium sulfate, base oils and chemicals.",
  },
  {
    id: "sec-plastic",
    label: "Plastics & Polymers",
    labelTr: "Plastik",
    icon: "🥤",
    href: "/plastik",
    active: true,
    desc: "PP, HDPE, LDPE, LLDPE, PVC, PET ve mühendislik polimer granülleri.",
    descEn: "PP, HDPE, LDPE, LLDPE, PVC, PET and engineering polymer resins.",
  },
  {
    id: "sec-gubre",
    label: "Fertilizers",
    labelTr: "Gübre",
    icon: "🌾",
    href: "/gubre",
    active: true,
    desc: "Granül Üre %46, DAP 18-46, MAP 11-52, MOP, SOP ve NPK gübreleri.",
    descEn:
      "Granular Urea 46%, DAP 18-46, MAP, MOP, SOP and NPK compound fertilizers.",
  },
  {
    id: "sec-rubber",
    label: "Rubber & Elastomers",
    labelTr: "Kauçuk",
    icon: "💿",
    href: "/kaucuk",
    active: true,
    desc: "TSR20, SVR 3L, RSS, SBR 1502, SBR 1712, EPDM, BR9000 ve lateks.",
    descEn:
      "Natural rubber TSR20, RSS, synthetic polymers SBR, EPDM, BR9000 and latex.",
  },
  {
    id: "sec-yapi",
    label: "Construction Materials",
    labelTr: "Yapı Malzemeleri",
    icon: "🪵",
    href: "/yapi-malzemeleri",
    active: true,
    desc: "İnşaat demiri, sandviç panel, alçıpan, yalıtım, seramik ve cephe sistemleri.",
    descEn:
      "Rebar, sandwich panels, drywall, insulation, tiles and facade systems.",
  },
  {
    id: "sec-cimento",
    label: "Cement",
    labelTr: "Çimento",
    icon: "🧱",
    href: "/cimento",
    active: true,
    desc: "CEM I, CEM II, CEM III, SRC ve dökme/torbalı uluslararası çimento sevkiyatı.",
    descEn:
      "CEM I, CEM II, CEM III, SRC bulk and bagged international cement shipments.",
  },
  {
    id: "sec-mermer",
    label: "Marble & Stone",
    labelTr: "Mermer",
    icon: "🏛️",
    href: "/mermer",
    active: true,
    desc: "Ham mermer blokları, traverten, plaka, ebatlı doğal taş ve oniks.",
    descEn:
      "Raw marble blocks, travertine, polished slabs, cut-to-size stone and onyx.",
  },
  {
    id: "sec-klinker",
    label: "Clinker",
    labelTr: "Klinker",
    icon: "🪨",
    href: "/klinker",
    active: true,
    desc: "Dökme gri Portland klinkeri (OPC), Low Alkali, Beyaz ve SRC klinkeri.",
    descEn:
      "Bulk grey Portland clinker (OPC), Low Alkali, White and SRC clinker.",
  },
  {
    id: "sec-textile",
    label: "Textile Raw Materials",
    labelTr: "Tekstil",
    icon: "✂️",
    href: "/urunlerimiz?category=textile",
    active: true,
    desc: "Ham pamuk, polyester elyaf, iplik çeşitleri ve endüstriyel kumaşlar.",
    descEn:
      "Raw cotton, polyester staple fiber, spun yarns and technical textiles.",
  },
  ...ADDITIONAL_PRODUCT_SECTORS,
];

/** The all-sectors navigation link is not an industry. */
export const PRODUCER_INDUSTRY_SECTORS = SYSTEM_PRODUCT_SUBMENU_ITEMS.filter(
  (item) => item.id !== "sec-all" && item.active !== false,
).map((item) => ({ id: item.id, label: item.labelTr || item.label }));

export function parseProducerIndustrySectors(value: unknown): string[] {
  if (value == null) return []; // old clients/rows have no industry selection
  if (!Array.isArray(value) || value.length > PRODUCER_INDUSTRY_SECTORS.length)
    throw new Error("Sektör: sistem listesinden seçim yapın.");
  const allowed = new Set(PRODUCER_INDUSTRY_SECTORS.map((item) => item.id));
  if (value.some((id) => typeof id !== "string" || !allowed.has(id)))
    throw new Error("Sektör: sistemde bulunmayan bir seçenek gönderildi.");
  return [...new Set(value)] as string[];
}

export function readProducerIndustrySectors(value: unknown): string[] {
  try {
    return parseProducerIndustrySectors(
      typeof value === "string" ? JSON.parse(value) : value,
    );
  } catch {
    return [];
  }
}
