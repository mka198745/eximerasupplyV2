import type { Metadata } from 'next';
import { InspectionPortal } from '@/components/portal/InspectionPortal';

/** Özel firma yüzü doğrudan render edilir: catch-all ana sayfa SSR'ı kullanılmaz. */
export const metadata: Metadata = {
  title: 'Gözetim ve Sörvey Portalı | EXIMERA',
  robots: { index: false, follow: false },
};

export default function InspectionPortalPage() {
  return <InspectionPortal />;
}
