import type { Metadata } from "next";
import { ShipAgencyPortal } from "@/components/portal/ShipAgencyPortal";

/** Render the private agency workspace directly, without catch-all home-page SSR. */
export const metadata: Metadata = {
  title: "Gemi Acentesi Portalı | EXIMERA",
  robots: { index: false, follow: false },
};

export default function ShipAgencyPortalPage() {
  return <ShipAgencyPortal />;
}
