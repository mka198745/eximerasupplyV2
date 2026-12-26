/** Saha sonucu kullanıcı beyanıdır; otomatik uygunluk veya rapor onayı yoktur. */
export const FIELD_RESULTS:Record<string,string>={pending:'Bekliyor',pass:'Uygun (gözlemci beyanı)',fail:'Uygun Değil (gözlemci beyanı)',na:'Uygulanamaz (gerekçeli)'};
export const MEASUREMENT_RESULTS:Record<string,string>={not_assessed:'Değerlendirilmedi',pass:'Uygun (beyan)',fail:'Uygun Değil (beyan)',inconclusive:'Karar Verilemedi'};
export const FIELD_UPDATE_TYPES:Record<string,string>={progress:'İlerleme / Saha Notu',weather:'Hava Koşulları',access:'Sahaya Erişim',equipment:'Ekipman',safety:'Güvenlik',delay_update:'Gecikme Güncellemesi'};
export const ISSUE_STATUSES:Record<string,string>={open:'Açık',acknowledged:'İncelemeye Alındı',resolved:'EXIMERA Çözdü'};
export const ISSUE_SEVERITIES:Record<string,string>={info:'Bilgi',warning:'Uyarı',critical:'Kritik'};
export const MEDIA_CATEGORIES:Record<string,string>={before:'Operasyon Öncesi',during:'Operasyon Sırası',after:'Operasyon Sonrası',exception:'İstisna Kanıtı',other:'Diğer'};
export interface FieldOperation {
 id:string;work_order_id:string;wo_no:string;request_no:string;commodity_name:string;company_name:string;
 status:string;work_order_status:string;edit_version:number;starts_at:string;ends_at:string;location_name:string;
 actual_started_at:string|null;actual_ended_at:string|null;delay_minutes:number;open_issues:number;
}
export interface FieldChecklist {id:string;source_key:string;template_name:string;template_version:number;item_code:string;item_title:string;method:string;acceptance:string;unit:string;value:string;result:string;note:string;filled_by:string;filled_at:string;revision:number}
export interface FieldMeasurement {id:string;checklist_item_id:string|null;value:string;unit:string;device_name:string;device_serial:string;calibration_ok:number|null;measured_at:string;measured_by:string;test_standard:string;tolerance:string;acceptance:string;result:string;note:string;superseded_by:string|null;replaces_id:string|null;voided_at:string|null;void_reason:string|null;created_at:string}
export interface FieldMedia {id:string;kind:string;category:string;file_name:string;mime_type:string;file_size:number;taken_at:string|null;geo:string|null;caption:string;checklist_item_id:string|null;uploaded_by:string;created_at:string;sha256:string;voided_at:string|null;void_reason:string|null}
export interface FieldIssue {id:string;type:string;severity:string;blocking:number;title:string;description:string;observed_at:string;expected_resume_at:string|null;status:string;opened_by:string;acknowledged_by:string|null;resolution:string|null;resolved_by:string|null;resolved_at:string|null}
export interface FieldDetail {
 operation:FieldOperation;checklists:FieldChecklist[];measurements:FieldMeasurement[];media:FieldMedia[];issues:FieldIssue[];
 updates:{id:string;event:string;note:string;actor:string;event_at:string;created_at:string}[];
 revisions:{id:string;entity_type:string;entity_id:string;action:string;snapshot:string;reason:string;actor:string;created_at:string}[];
 updateTotal:number;revisionTotal:number;initialized:boolean;completionProblem:string|null;
}
