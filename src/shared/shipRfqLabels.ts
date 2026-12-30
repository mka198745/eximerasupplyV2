/** Stable operation keys with the same display labels in admin and agency RFQs. */
export const SHIP_RFQ_OPERATION_TYPES: [string, string][] = [
  ["import_port_agency", "İthalat Liman Acenteliği"],
  ["export_port_agency", "İhracat Liman Acenteliği"],
  ["transit_port_agency", "Transit Liman Acenteliği"],
  ["vessel_husbandry", "Gemi Destek ve İkmal Hizmetleri"],
  ["loading_operation", "Yükleme Operasyonu"],
  ["discharging_operation", "Tahliye Operasyonu"],
  ["project_cargo", "Proje Yükü"],
  ["bulk_cargo", "Dökme Yük"],
  ["container_cargo", "Konteyner Yükü"],
  ["breakbulk_cargo", "Parça Yük"],
  ["general_cargo", "Genel Yük"],
  ["ro_ro", "Tekerlekli Yük Taşımacılığı (Ro-Ro)"],
  ["tanker_operations", "Tanker Operasyonları"],
];

export const SHIP_RFQ_PRIORITY_LABELS: Record<string, string> = {
  low: "Düşük",
  normal: "Normal",
  high: "Yüksek",
  urgent: "Acil",
};
