/** Phase 9 never interprets task completion as report approval. */
export const TASK_STATUSES: Record<string, string> = {
  open: "Açık",
  in_progress: "Devam Ediyor",
  done: "Tamamlandı",
  cancelled: "İptal",
};
export const TASK_PRIORITIES: Record<string, string> = {
  normal: "Normal",
  high: "Yüksek",
  urgent: "Acil",
};
export const TRACKING_VIEWS = {
  dashboard: "Dashboard",
  timeline: "Zaman Çizelgesi",
  alerts: "Gecikme ve Belge Uyarıları",
  notifications: "Bildirimler",
  tasks: "Görevler",
} as const;
export type TrackingView = keyof typeof TRACKING_VIEWS;
export interface TrackingOrder {
  id: string;
  wo_no: string;
  company_name: string;
  status: string;
  commodity_name: string;
  test_only: number;
  report_due_date: string | null;
}
export interface TrackingTask {
  id: string;
  work_order_id: string;
  wo_no: string;
  title: string;
  description: string;
  owner_side: string;
  priority: string;
  status: string;
  due_at: string;
  assignee_id: string | null;
  assignee_name: string | null;
  edit_version: number;
  test_only: number;
  created_at: string;
  completed_at: string | null;
}
export interface TrackingAlert {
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
export interface TrackingEvent {
  id: string;
  work_order_id: string;
  wo_no: string;
  action: string;
  note: string;
  actor: string;
  created_at: string;
  source: string;
  test_only: number;
}
export interface TrackingNotice {
  id: string;
  title: string;
  body: string | null;
  event: string;
  created_at: string;
  read_at: string | null;
  work_order_id: string | null;
  email_status: string;
}
export interface TrackingPage<T> {
  entries: T[];
  total: number;
  page: number;
  pageSize: number;
}
export interface TrackingDashboard {
  asOf: string;
  counts: {
    workOrders: number;
    active: number;
    overdue: number;
    missingDocuments: number;
    openTasks: number;
    unread: number;
    reviewPending: number;
  };
  byStatus: { status: string; total: number }[];
  alerts: TrackingAlert[];
  tasks: TrackingTask[];
}

export const TRACKING_EVENT_LABELS: Record<string, string> = {
  "work_order.demo_fixture": "TEST ONLY iş emri eğitim başlangıcı",
  "task.demo_fixture": "TEST ONLY görev eğitim başlangıcı",
  "task.created": "Takip görevi oluşturuldu",
  "task.updated": "Görev koşulları / sorumlusu güncellendi",
  "task.status_changed": "Görev durumu değiştirildi",
  "report.created": "Rapor taslağı oluşturuldu",
  "report.saved": "Rapor taslağı kaydedildi",
  "report.submitted": "Rapor EXIMERA incelemesine sunuldu",
  "report.review_started": "EXIMERA rapor incelemesini başlattı",
  "report.revision_requested": "Rapor revizyonu istendi",
  "report.revision_started": "Rapor revizyonu başlatıldı",
  "report.revision_deadline_updated": "Revizyon termini güncellendi",
  "report.approved": "EXIMERA rapor onay kararı kaydedildi",
  "report.approval_revoked": "Rapor onayı geri alındı",
};
