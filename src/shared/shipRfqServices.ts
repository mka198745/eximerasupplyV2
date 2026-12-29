/** Current RFQ services; stable keys are shared by admin, API and agency labels. */
export const RFQ_REQUEST_SERVICES: [string, string][] = [
  ["pre_carriage", "İç Nakliye (Pre-Carriage)"],
  ["container_supply", "Konteyner Temini"],
  ["origin_thc", "Liman ve Terminal Hizmetleri (Origin THC)"],
  ["export_customs_clearance", "Çıkış Gümrükleme (Export Customs Clearance)"],
  ["weighing", "Tartım Hizmeti"],
  ["base_freight", "Temel Deniz Navlunu (Base Freight)"],
  ["all_in_one_freight", "All in One Navlun"],
  ["all_in_one_freight_excl_customs", "All in One Navlun (Gümrükleme Hariç)"],
];

// Kept for stored RFQs/quotes and backwards-compatible API clients only.
export const LEGACY_SHIP_SERVICES: [string, string][] = [
  ["port_agency", "Port Agency"],
  ["husbandry", "Husbandry Services"],
  ["berthing_assist", "Berthing Assistance"],
  ["pilotage", "Pilotage Coordination"],
  ["tugboat", "Tugboat Coordination"],
  ["mooring", "Mooring / Unmooring"],
  ["loading_super", "Loading Supervision"],
  ["discharging_super", "Discharging Supervision"],
  ["cargo_survey", "Cargo Survey"],
  ["customs", "Customs Coordination"],
  ["crew_change", "Crew Change"],
  ["crew_transport", "Crew Transportation"],
  ["crew_medical", "Crew Medical Assistance"],
  ["fresh_water", "Fresh Water Supply"],
  ["bunkering", "Bunkering Coordination"],
  ["ship_chandler", "Ship Chandler"],
  ["waste_disposal", "Waste Disposal"],
  ["launch_boat", "Launch Boat"],
  ["security", "Security Services"],
  ["transportation", "Transportation"],
  ["warehousing", "Warehousing"],
  ["stevedoring", "Stevedoring"],
  ["other", "Other Services"],
];

export const ALL_SHIP_SERVICES: [string, string][] = [
  ...RFQ_REQUEST_SERVICES,
  ...LEGACY_SHIP_SERVICES,
];
export const SHIP_SERVICE_LABELS: Record<string, string> =
  Object.fromEntries(ALL_SHIP_SERVICES);
