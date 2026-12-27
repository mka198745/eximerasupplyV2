/** Phase 8: human-authored reports, immutable submissions and EXIMERA decisions. */
export const REPORT_STATUSES: Record<string, string> = {
  draft: "Taslak",
  submitted: "EXIMERA İncelemesi Bekliyor",
  under_review: "EXIMERA İnceliyor",
  revision_requested: "Revizyon İstendi",
  revising: "Revizyon Hazırlanıyor",
  approved: "EXIMERA Onay Kararı Kaydedildi",
};
export const REPORT_RESULTS: Record<string, string> = {
  pending: "Henüz değerlendirilmedi",
  pass: "Uygun (insan kararı)",
  fail: "Uygun Değil (insan kararı)",
  inconclusive: "Karar Verilemedi (insan kararı)",
};
export const REPORT_FIELDS = {
  title: "Rapor Başlığı",
  surveyor: "Sörveyör / Raporu Hazırlayan Adı",
  inspection_type: "Gözetim Türü",
  inspection_date: "Gerçek Gözetim Tarihi (UTC)",
  location: "Gözetim Yeri",
  commodity: "Ürün / Emtia",
  quantity_text: "Beyan Edilen Miktar (aynen metin)",
  inspected_quantity: "İncelenen Miktar (aynen metin)",
  scope_summary: "Rapor Kapsamı",
  methodology: "Uygulanan Yöntem",
  standards: "Kullanılan Standartlar / Referanslar",
  equipment: "Kullanılan Ekipman ve Kalibrasyon Beyanı",
  observations: "Gözlemler ve Bulgular",
  conclusion: "İnsan Değerlendirmesi / Sonuç Gerekçesi",
  limitations: "Sınırlamalar ve İstisnalar",
} as const;
export type ReportField = keyof typeof REPORT_FIELDS;
export type ReportContent = Record<ReportField, string> & {
  result: string;
  report_language: string;
};
export const emptyReport = (): ReportContent =>
  ({
    ...Object.fromEntries(Object.keys(REPORT_FIELDS).map((k) => [k, ""])),
    result: "pending",
    report_language: "tr",
  }) as ReportContent;
export interface InspectionReport extends ReportContent {
  id: string;
  report_no: string;
  work_order_id: string;
  company_id: string;
  wo_no: string;
  company_name: string;
  commodity_name: string;
  managed_v7: number;
  edit_version: number;
  version: number;
  status: string;
  prepared_by: string;
  submitted_at: string | null;
  approved_at: string | null;
  approved_by: string | null;
  revision_reason: string | null;
  revision_due_date: string | null;
  test_only: number;
  created_at: string;
  updated_at: string | null;
}
export interface ReportVersion {
  id: string;
  version: number;
  status: string;
  managed_v7: number;
  content_sha256: string | null;
  source_sha256: string | null;
  created_by: string;
  created_at: string;
  test_only: number;
}
export interface ReportDocument {
  id: string;
  version_id: string;
  kind: string;
  sha256: string;
  file_size: number;
  created_at: string;
  invalidated_at: string | null;
  invalidation_reason: string | null;
}
export interface ReportDecision {
  id: string;
  action: string;
  note: string;
  actor: string;
  report_version: number;
  acted_at: string;
  metadata: string;
}
export interface ReportWorkOrder {
  id: string;
  wo_no: string;
  company_name: string;
  commodity_name: string;
  status: string;
  edit_version: number;
  report_id?: string | null;
}
export interface ReportDetail {
  report: InspectionReport;
  workOrder: ReportWorkOrder;
  versions: ReportVersion[];
  documents: ReportDocument[];
  history: ReportDecision[];
  historyTotal: number;
  problems: string[];
  sourceMatches: boolean;
  approvalValid: boolean;
  editable: boolean;
  canSubmit: boolean;
}
