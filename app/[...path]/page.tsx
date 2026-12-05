/**
 * EXIMERA — Catch-all page (App Router).
 *
 * Tüm client-side router route'ları (/wxm, /portal, /blog, /sektorler/*,
 * landing sayfaları vb.) buraya düşer; App.tsx içerdeki client router
 * pathname'i yönetir.
 */

import AppShell from "../AppShell";

export default function CatchAllPage() {
  return <AppShell />;
}
