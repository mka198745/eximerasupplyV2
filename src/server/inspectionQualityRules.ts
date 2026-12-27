import {getInspectionStore,SQLiteStore} from './database';
type Row=Record<string,any>;
export function qualityCompletionProblem(w:Row):string|null {
 const s=getInspectionStore();if(!(s instanceof SQLiteStore))return 'Numune/uygunsuzluk modülü SQLite gerektirir.';
 if(s.db.prepare("SELECT id FROM inspection_findings WHERE work_order_id=? AND blocking=1 AND status NOT IN ('closed','void')").get(w.id))return 'Engelleyici uygunsuzluk EXIMERA tarafından kapatılmadan saha kapanışı yapılamaz.';
 if(w.sample_required&&!s.db.prepare("SELECT id FROM inspection_samples WHERE work_order_id=? AND managed_v6=1 AND integrity_hold=0 AND status NOT IN ('void','lost','disposed')").get(w.id))return 'Numune zorunlu: izlenebilir, geçerli numune kaydı gerekli (legacy kayıt otomatik doğrulanmaz).';
 return null;
}
export function blockingQualityFinding(operationId:string) {
 const s=getInspectionStore();return s instanceof SQLiteStore&&!!s.db.prepare("SELECT id FROM inspection_findings WHERE operation_id=? AND blocking=1 AND status NOT IN ('closed','void')").get(operationId);
}
