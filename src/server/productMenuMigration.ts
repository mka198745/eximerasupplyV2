import { upgradeProductMenuHeader } from "../shared/productMenuUpgrade";
import type { HeaderConfig } from "../wxm/types";

interface MenuStateStore {
  get(
    key: string,
  ):
    | { value: string; revision: number }
    | undefined
    | Promise<{ value: string; revision: number } | undefined>;
  batch(
    changes: { key: string; value: string; revision: number; scope: string }[],
  ): unknown | Promise<unknown>;
}

/** WXM store only. Uses the existing revision contract and retries reported conflicts. */
export async function migrateProductMenu(store: MenuStateStore): Promise<void> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const row = await store.get("wxm_header");
    if (!row) return; // defaults are seeded by the existing store initialization
    let header: HeaderConfig;
    try {
      header = JSON.parse(row.value);
    } catch {
      return;
    } // do not overwrite damaged records
    if (!header || typeof header !== "object" || Array.isArray(header)) return;
    const upgraded = upgradeProductMenuHeader(header);
    if (upgraded === header) return;
    try {
      await store.batch([
        {
          key: "wxm_header",
          value: JSON.stringify(upgraded),
          revision: row.revision,
          scope: "global",
        },
      ]);
      return;
    } catch (error) {
      if (
        !(error instanceof Error) ||
        error.constructor.name !== "ConflictError" ||
        attempt === 2
      )
        throw error;
    }
  }
}
