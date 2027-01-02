/**
 * EXIMERA — Catch-all page (App Router).
 *
 * Tüm client-side router route'ları (/wxm, /portal, /blog, /sektorler/*,
 * landing sayfaları vb.) buraya düşer; App.tsx içerdeki client router
 * pathname'i yönetir.
 */

import type { Metadata } from "next";
import { additionalSectorForPath } from "../../src/shared/additionalProductSectors";
import AppShell from "../AppShell";

/** Metadata only for the five new category routes; other routes retain existing behavior. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ path: string[] }>;
}): Promise<Metadata> {
  const { path } = await params;
  const sector = additionalSectorForPath("/" + path.join("/"));
  if (!sector) return {};
  return {
    title: `${sector.labelTr} | Eximera Supply Chain`,
    description: sector.desc,
    alternates: { canonical: `https://eximeratrade.com${sector.href}` },
    openGraph: {
      title: `${sector.labelTr} | Eximera Supply Chain`,
      description: sector.desc,
      url: `https://eximeratrade.com${sector.href}`,
      type: "website",
    },
  };
}

export default function CatchAllPage() {
  return <AppShell />;
}
