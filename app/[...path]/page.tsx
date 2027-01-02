import {
  isTarimPath,
  TARIM_CANONICAL,
  TARIM_SEO,
} from "../../src/components/landing/tarim/tarimCatalog";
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

/** Metadata for agriculture and the five new categories; other routes retain existing behavior. */
export async function generateMetadata({
  params,
}: {
  params: Promise<{ path: string[] }>;
}): Promise<Metadata> {
  const { path } = await params;
  const pathname = "/" + path.join("/");
  if (isTarimPath(pathname))
    return {
      title: TARIM_SEO.title,
      description: TARIM_SEO.description,
      alternates: { canonical: TARIM_CANONICAL },
      openGraph: {
        title: TARIM_SEO.title,
        description: TARIM_SEO.description,
        url: TARIM_CANONICAL,
        type: "website",
        images: ["https://eximeratrade.com/images/tarim-botanical-hero.webp"],
      },
    };
  const sector = additionalSectorForPath(pathname);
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
