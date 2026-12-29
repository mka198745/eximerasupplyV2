/** Shared RFQ option keys: persist stable keys, display labels in the UI. */
export const SHIP_CONTAINER_TYPES = [
  ['20_dry', '20\u2032 Standart (Dry)'],
  ['40_dry', '40\u2032 Standart (Dry)'],
  ['40_hc', '40\u2032 High Cube'],
  ['45_hc', '45\u2032 High Cube'],
  ['20_reefer', '20\u2032 Reefer'],
  ['40_reefer_hc', '40\u2032 High Cube Reefer'],
  ['20_open_top', '20\u2032 Open Top'],
  ['40_open_top', '40\u2032 Open Top'],
  ['20_flat_rack', '20\u2032 Flat Rack'],
  ['40_flat_rack', '40\u2032 Flat Rack'],
  ['20_tank', '20\u2032 Tank'],
] as const;

// Requested capabilities, not a claim of certification or suitability.
export const SHIP_CONTAINER_FEATURES = [
  ['temperature_control', 'Sıcaklık kontrolü'],
  ['ventilation', 'Havalandırma'],
  ['humidity_control', 'Nem kontrolü'],
  ['food_grade', 'Gıda taşımacılığına uygunluk'],
  ['dangerous_goods', 'Tehlikeli yük uyumluluğu'],
  ['heavy_duty', 'Ağır yük taşıma'],
  ['genset', 'Jeneratör (Genset)'],
] as const;
