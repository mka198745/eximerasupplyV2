import type { ProductSubmenuItem } from "../wxm/types";
import { SYSTEM_PRODUCT_SUBMENU_ITEMS } from "./systemSectors";

/** Existing public-header normalization shared by the real menu and WXM preview. */
export function visibleProductNavigationItems(
  configured?: ProductSubmenuItem[],
): ProductSubmenuItem[] {
  const rawSubmenuItems: ProductSubmenuItem[] =
    configured && Array.isArray(configured) && configured.length > 0
      ? configured
      : SYSTEM_PRODUCT_SUBMENU_ITEMS;
  const hasKahve = rawSubmenuItems.some(
    (i: ProductSubmenuItem) => i.href === "/kahve" || i.id === "sec-kahve",
  );
  const baseSubmenuItems = hasKahve
    ? rawSubmenuItems
    : [
        ...rawSubmenuItems,
        {
          id: "sec-kahve",
          label: "Coffee & Green Coffee",
          labelTr: "Kahve",
          icon: "☕",
          href: "/kahve",
          active: true,
          badge: "Yeni",
          desc: "Yeşil kahve (Green Coffee), Specialty lotlar, kavrulmuş çekirdek ve endüstriyel kahve türevleri.",
          descEn:
            "Green coffee, specialty lots, roasted beans and industrial coffee derivatives.",
        },
      ];
  const seenIds = new Set<string>();
  const mergedSubmenuItems = baseSubmenuItems
    .filter((item: ProductSubmenuItem) => {
      if (!item.id) return true;
      if (seenIds.has(item.id)) return false;
      seenIds.add(item.id);
      return true;
    })
    .map((item: ProductSubmenuItem) => {
      if (item.id === "sec-kahve" || item.labelTr?.toLowerCase() === "kahve") {
        return { ...item, href: "/kahve", active: item.active !== false };
      }
      return item;
    });
  return mergedSubmenuItems.filter(
    (item: ProductSubmenuItem) => item.active !== false,
  );
}
