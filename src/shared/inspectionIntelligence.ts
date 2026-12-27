/** Deterministic decision support, never certification, ranking or approval. */
export const INTELLIGENCE_RULE_VERSION = "inspection-decision-rules/1.0";
export const INTELLIGENCE_VIEWS = {
  performance: "Firma Performansı",
  operations: "Operasyon Analitiği",
  assistant: "Rapor Kontrol Asistanı",
  delay: "Gecikme Uyarıları",
  document: "Eksik Belge Kontrolü",
} as const;
export type IntelligenceView = keyof typeof INTELLIGENCE_VIEWS;
export interface IntelligenceFilters {
  from: string;
  to: string;
  data_mode: "real" | "test";
  company_id: string;
}
export interface Metric {
  numerator: number;
  denominator: number;
  percent: number | null;
}
export interface PerformanceRow {
  company_id: string;
  company_name: string;
  work_orders: number;
  active: number;
  operations: number;
  completed: number;
  cancelled: number;
  timed_completed: number;
  on_time: number;
  unknown_completed: number;
  average_hours: number | null;
  duration_count: number;
  submitted_reports: number;
  revised_reports: number;
  recorded_approvals: number;
  onTime: Metric;
  revision: Metric;
}
export interface IntelligenceOverview {
  asOf: string;
  ruleVersion: string;
  filters: IntelligenceFilters;
  scope: string;
  counts: {
    workOrders: number;
    active: number;
    operations: number;
    completed: number;
    cancelled: number;
    timedCompleted: number;
    onTime: number;
    unknownCompleted: number;
    delays: number;
    documents: number;
  };
  onTime: Metric;
  byStatus: { status: string; total: number }[];
  months: { month: string; workOrders: number }[];
}
export interface IntelligenceOrder {
  id: string;
  wo_no: string;
  company_name: string;
  status: string;
  test_only: number;
}
export interface IntelligenceAlert {
  id: string;
  work_order_id: string;
  wo_no: string;
  company_name: string;
  kind: string;
  severity: string;
  title: string;
  due_at: string | null;
  test_only: number;
  target: string;
}
export interface AssistantCheck {
  code: string;
  level: "block" | "review" | "info";
  message: string;
  target: string;
}
export interface IntelligenceAssistant {
  asOf: string;
  ruleVersion: string;
  workOrder: IntelligenceOrder;
  report: {
    id: string;
    report_no: string;
    status: string;
    version: number;
    basis: string;
  } | null;
  checks: AssistantCheck[];
  sourceMatches: boolean | null;
  evidenceCheck: "not_verified";
  humanDecisionRequired: true;
}
export interface IntelligencePage<T> {
  entries: T[];
  total: number;
  page: number;
  pageSize: number;
}
