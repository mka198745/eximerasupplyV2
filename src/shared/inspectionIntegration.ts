/** Proposed EXIMERA inspection integration contract. No remote URL is assumed. */
export const INTEGRATION_VERSION = "1.0";
export const INTEGRATION_KINDS: Record<string, string> = {
  request: "Talep aktarımı",
  quote: "Sunulmuş teklif aktarımı",
  work_order: "İş emri aktarımı",
  operation: "Operasyon güncellemesi",
  report: "Rapor aktarımı",
};
export const INTEGRATION_STATUSES: Record<string, string> = {
  queued: "Kuyrukta",
  in_flight: "İşleniyor",
  retry: "Yeniden deneme bekliyor",
  delivered_mock: "TEST ONLY mock alındısı",
  dead_letter: "Hata kuyruğu",
  cancelled: "Aktarım iptal edildi",
  received: "İnceleme bekliyor",
  applied: "EXIMERA taslağına aktarıldı",
  rejected: "Aktarım reddedildi",
};
export const INTEGRATION_SCENARIOS: Record<string, string> = {
  success: "Başarılı mock alındısı",
  retry_once: "İlk deneme geçici hata",
  reject: "Kalıcı sözleşme reddi",
  ack_lost_once: "Mock aldı; ilk alındı yanıtı kayıp",
};
export interface IntegrationEnvelope {
  schema_version: "1.0";
  event_id: string;
  idempotency_key: string;
  event_type: string;
  aggregate_type: string;
  aggregate_id: string;
  sequence: number;
  occurred_at: string;
  correlation_id: string;
  test_only: boolean;
  data: Record<string, unknown>;
}
export interface IntegrationRecord {
  id: string;
  kind?: string;
  entity_id?: string;
  aggregate_id?: string;
  status: string;
  test_only: number;
  edit_version: number;
  attempts?: number;
  cycle_attempts?: number;
  next_attempt_at?: string;
  last_error?: string | null;
  receipt_id?: string | null;
  content_sha256: string;
  created_at?: string;
  received_at?: string;
  request_id?: string | null;
  work_order_id?: string | null;
}
export interface IntegrationSource {
  id: string;
  kind: string;
  label: string;
  status: string;
  test_only: number;
}
export interface IntegrationDetail {
  entry: IntegrationRecord;
  envelope: IntegrationEnvelope;
  attempts: {
    id: string;
    attempt: number;
    started_at: string;
    finished_at: string | null;
    outcome: string | null;
    error_code: string | null;
  }[];
  history: {
    id: string;
    action: string;
    actor: string;
    note: string;
    created_at: string;
  }[];
}
export interface IntegrationPage<T> {
  entries: T[];
  total: number;
  page: number;
  pageSize: number;
}
export interface IntegrationOverview {
  mode: string;
  liveConnected: false;
  machineAuthConfigured: boolean;
  counts: Record<string, number>;
  inboxCounts: Record<string, number>;
  contractVersion: string;
  note: string;
}
