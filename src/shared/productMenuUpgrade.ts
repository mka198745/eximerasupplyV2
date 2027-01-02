import type { HeaderConfig } from "../wxm/types";
import { ADDITIONAL_PRODUCT_SECTORS } from "./additionalProductSectors";
import { SYSTEM_PRODUCT_SUBMENU_ITEMS } from "./systemSectors";

export const PRODUCT_MENU_CATALOG_VERSION = 1;

/** One-time additive upgrade; never resurrect deleted items once this version is stored. */
export function upgradeProductMenuHeader<T extends Partial<HeaderConfig>>(
  header: T,
): T {
  if ((header.productMenuCatalogVersion ?? 0) >= PRODUCT_MENU_CATALOG_VERSION)
    return header;
  const current =
    Array.isArray(header.productSubmenuItems) &&
    header.productSubmenuItems.length
      ? header.productSubmenuItems
      : SYSTEM_PRODUCT_SUBMENU_ITEMS;
  const missing = ADDITIONAL_PRODUCT_SECTORS.filter(
    (item) =>
      !current.some(
        (existing) => existing.id === item.id || existing.href === item.href,
      ),
  );
  return {
    ...header,
    productMenuCatalogVersion: PRODUCT_MENU_CATALOG_VERSION,
    productSubmenuItems: [...current, ...missing.map((item) => ({ ...item }))],
  };
}
