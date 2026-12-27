import {blockingQualityFinding} from './inspectionQualityRules';
/** Transaction içinden çağrılır. Şablonlar gözlem veya ölçüm verisi değildir. */
import { randomUUID } from 'node:crypto';
import { getInspectionStore, SQLiteStore } from './database';
type Row=Record<string,any>;
function db() {const s=getInspectionStore();if(!(s instanceof SQLiteStore))throw new Error('SQLite required');return s.db;}
export function initializeFieldChecklist(w:Row,operationId:string) {
  const d=db(),op=d.prepare('SELECT checklist_initialized FROM inspection_operations WHERE id=? AND work_order_id=?').get(operationId,w.id) as Row|undefined;
  if(!op||op.checklist_initialized)return;
  const snapshot=JSON.parse(w.request_snapshot);
  for(const [index,t] of (snapshot.checklists||[]).entries())for(const item of t.items||[]) {
    const key=`${index}:${item.code}`;
    d.prepare(`INSERT INTO inspection_operation_checklists(id,operation_id,source_key,template_name,template_version,item_code,item_title,method,acceptance,unit,created_at)
      VALUES(?,?,?,?,?,?,?,?,?,?,?)`).run(randomUUID(),operationId,key,t.name,t.version,item.code,item.title,item.method,item.acceptance,item.unit,new Date().toISOString());
  }
  d.prepare('UPDATE inspection_operations SET checklist_initialized=1 WHERE id=?').run(operationId);
}
export function hasBlockingFieldIssue(operationId:string) {return !!db().prepare("SELECT id FROM inspection_operation_issues WHERE operation_id=? AND blocking=1 AND status<>'resolved'").get(operationId);}
export function fieldCompletionProblem(w:Row,operationId:string):string|null {
  const d=db(),op=d.prepare('SELECT checklist_initialized FROM inspection_operations WHERE id=?').get(operationId) as Row;
  if(!op.checklist_initialized)return 'Saha checklist sürümleri henüz başlatılmadı. Saha ekranından başlatın.';
  if(d.prepare("SELECT id FROM inspection_operation_checklists WHERE operation_id=? AND result='pending'").get(operationId))return 'Bekleyen checklist maddelerini gözlemle doldurun veya gerekçeli Uygulanamaz seçin.';
  if(blockingQualityFinding(operationId))return 'Engelleyici uygunsuzluk EXIMERA tarafından kapatılmadan operasyon tamamlanamaz.';
  if(hasBlockingFieldIssue(operationId))return 'Engelleyici gecikme/istisna EXIMERA tarafından çözülmeden operasyon tamamlanamaz.';
  const r=JSON.parse(w.request_snapshot).request||{};
  for(const [flag,kind,label] of [['photo_required','photo','Fotoğraf'],['video_required','video','Video']]) {
    if(r[flag]&&!d.prepare('SELECT id FROM inspection_media WHERE operation_id=? AND kind=? AND voided_at IS NULL').get(operationId,kind))return `${label} kanıtı bu operasyon için zorunlu.`;
  }
  return null;
}
