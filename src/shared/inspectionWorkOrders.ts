/** Faz 5: operasyon yürütme durumları rapor/ölçüm sonucu veya nihai onay değildir. */
export const WORK_ORDER_STATUSES: Record<string, string> = {
  draft: 'Taslak', assigned: 'Firma Kabulü Bekleniyor', accepted: 'Kabul Edildi',
  planned: 'Operasyon Planlandı', in_progress: 'Sahada Devam Ediyor',
  field_completed: 'Saha Tamamlandı · Rapor Bekleniyor', declined: 'Firma Reddetti', cancelled: 'İptal Edildi',
};
export const OPERATION_STATUSES: Record<string, string> = {
  planned: 'Planlandı', in_progress: 'Devam Ediyor', completed: 'Saha Çalışması Tamamlandı', cancelled: 'İptal Edildi',
};
export const WORK_ORDER_EVENTS: Record<string,string> = {
  'work_order.created':'İş emri taslağı oluşturuldu', 'work_order.updated':'İş emri koşulları güncellendi',
  'work_order.assigned':'Firmaya atandı', 'work_order.accepted':'Firma işi kabul etti', 'work_order.declined':'Firma işi reddetti',
  'work_order.planned':'Operasyon planı onaylandı', 'work_order.in_progress':'Saha takibi başlatıldı',
  'work_order.field_completed':'Saha tamamlandı bildirildi · rapor onayı değil', 'work_order.cancelled':'İş emri iptal edildi',
  'work_order.personnel_added':'Personel atandı', 'work_order.personnel_removed':'Personel görevden alındı',
  'work_order.operation_added':'Operasyon planlandı', 'work_order.operation_updated':'Operasyon yeniden planlandı',
  'work_order.operation_in_progress':'Operasyon başlatıldı', 'work_order.operation_completed':'Operasyon saha adımı tamamlandı',
  'work_order.operation_cancelled':'Operasyon iptal edildi',
  'operation.planned':'Operasyon planlandı', 'operation.rescheduled':'Operasyon yeniden planlandı',
  'operation.in_progress':'Operasyon başlatıldı', 'operation.completed':'Operasyon saha adımı tamamlandı', 'operation.cancelled':'Operasyon iptal edildi',
};
export interface WorkOrder {
  id: string; wo_no: string; request_id: string; request_no: string; commodity_name: string;
  company_id: string; company_name: string; quote_id: string | null; quote_revision: number | null;
  status: string; edit_version: number; report_due_date: string; special_instructions: string;
  sample_required: number; scope: string[]; created_at: string; assigned_at: string | null;
  accepted_at: string | null; declined_reason: string | null;
}
export interface WorkOrderPersonnel {
  id: string; user_id: string; person_name: string; expertise: string; certificate: string;
  contact: string; assigned_at: string; removed_at: string | null;
}
export interface WorkOrderOperation {
  id: string; starts_at: string; ends_at: string; location_name: string;
  lead_personnel_id: string; field_lead: string; field_contact: string; note: string;
  status: string; actual_started_at: string | null; actual_ended_at: string | null;
}
export interface WorkOrderDetail {
  workOrder: WorkOrder;
  requestSnapshot: Record<string, unknown>;
  quoteSnapshot?: { quote_no: string; revision: number; currency: string; total_fee: number; [key: string]: unknown } | null;
  checklists: { name: string; version: number; items: { code: string; title: string; method: string; acceptance: string; unit: string }[] }[];
  personnel: WorkOrderPersonnel[];
  operations: WorkOrderOperation[];
  timeline: { id: string; prev_status: string | null; new_status: string; note: string; actor: string; side: string; action: string; created_at: string }[];
  events: { id: string; operation_id: string; event: string; note: string; actor: string; event_at: string }[];
}
export interface WorkOrderCandidate {
  request_id: string; request_no: string; commodity_name: string; company_id: string;
  company_name: string; request_type: string; quote_id: string | null;
}
