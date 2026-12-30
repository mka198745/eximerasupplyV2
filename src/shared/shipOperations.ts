/** Shared operation presentation; API permissions remain authoritative. */
export const SHIP_OPERATION_STATUS_LABELS: Record<string, string> = {
  created: "Oluşturuldu",
  agency_assigned: "Acente Atandı",
  reservation_pending: "Rezervasyon Bekleniyor",
  reservation_created: "Rezervasyon Oluşturuldu",
  pre_arrival: "Pre-Arrival",
  documents_pending: "Belgeler Bekleniyor",
  pre_arrival_completed: "Pre-Arrival Tamam",
  arrival: "Gemi Varışı",
  pilot_boarding: "Kılavuz/Rıhtım",
  berthing: "Yanaşma",
  cargo_started: "Yük Başladı",
  cargo_completed: "Yük Bitti",
  documentation_completed: "Dokümantasyon Tamam",
  unberthing: "Sözme",
  departure: "Ayrılış",
  final_accounts: "Final Hesaplar",
  settlement: "Mutabakat",
  closed: "Kapandı",
  cancelled: "İptal",
};

/** All persisted stages, including historical stages hidden by the current UI.
 * Server and both portals share the same ordering. Status is not booking proof. */
export const SHIP_OPERATION_DEFAULT_STAGES = Object.keys(SHIP_OPERATION_STATUS_LABELS).filter(status => status !== "cancelled");

export const SHIP_OPERATION_HIDDEN_STAGES = new Set([
  "pre_arrival",
  "pre_arrival_completed",
  "arrival",
  "pilot_boarding",
  "berthing",
  "unberthing",
]);
export const SHIP_OPERATION_STATUS_OPTIONS = Object.entries(
  SHIP_OPERATION_STATUS_LABELS,
).filter(([status]) => !SHIP_OPERATION_HIDDEN_STAGES.has(status));
export const SHIP_AGENCY_OPERATION_STATUS_OPTIONS =
  SHIP_OPERATION_STATUS_OPTIONS.filter(
    ([status]) => status !== "closed" && status !== "cancelled",
  );
