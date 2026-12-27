'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, CalendarDays, Plus, RefreshCw, Users } from 'lucide-react';
import { apiRequest } from '../../utils/databaseState';
import { cn } from '../../utils/cn';
import { WORK_ORDER_STATUSES, OPERATION_STATUSES, WORK_ORDER_EVENTS, type WorkOrder, type WorkOrderCandidate, type WorkOrderDetail, type WorkOrderOperation } from '../../shared/inspectionWorkOrders';
import { REQUEST_TEXT_FIELDS, REQUEST_DATE_FIELDS, REQUEST_NUMBER_FIELDS, REQUEST_FLAGS } from '../../shared/inspectionRequests';
import { quoteAmount } from '../../shared/inspectionQuotes';

const card = 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm';
const field = 'mt-1 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-blue-500';
const button = 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-40';
const primary = cn(button,'border-blue-700 bg-blue-700 text-white hover:bg-blue-600');
const dt = (v: string | null) => v ? new Date(v).toLocaleString('tr-TR',{timeZone:'UTC'}) + ' UTC' : '—';
const emptyOperation = () => ({operation_id:'',starts_at:'',ends_at:'',location_name:'',lead_personnel_id:'',field_contact:'',note:''});
const labels: Record<string,string> = {...REQUEST_TEXT_FIELDS,...REQUEST_DATE_FIELDS,...REQUEST_NUMBER_FIELDS,...REQUEST_FLAGS,request_no:'Talep Numarası',report_language:'Rapor Dili',report_format:'Rapor Formatı',service_keys:'Hizmet Anahtarları',priority:'Öncelik',request_type:'Atama Modu'};
interface UserOption { id: string; username: string; role: string }

export function InspectionWorkOrders({internal = false, role = '',initialWorkOrderId='',onFieldOperation,onQualityWorkOrder,onReports}: {internal?: boolean; role?: string;initialWorkOrderId?:string;onFieldOperation?:(id:string)=>void;onQualityWorkOrder?:(id:string)=>void;onReports?:(id:string)=>void}) {
  const prefix = `/api/inspection/${internal ? 'admin' : 'company'}/work-orders`;
  const manager = internal || ['insp_owner','insp_admin'].includes(role);
  const [entries,setEntries] = useState<WorkOrder[]>([]);
  const [total,setTotal] = useState(0);
  const [page,setPage] = useState(1);
  const [status,setStatus] = useState('');
  const [query,setQuery] = useState('');
  const [search,setSearch] = useState('');
  const [candidates,setCandidates] = useState<WorkOrderCandidate[]>([]);
  const [candidate,setCandidate] = useState('');
  const [detail,setDetail] = useState<WorkOrderDetail | null>(null);
  const [options,setOptions] = useState<UserOption[]>([]);
  const [reason,setReason] = useState('');
  const [due,setDue] = useState('');
  const [instructions,setInstructions] = useState('');
  const [person,setPerson] = useState({user_id:'',expertise:'',certificate:'',contact:''});
  const [operation,setOperation] = useState(emptyOperation());
  const [busy,setBusy] = useState(false);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const [message,setMessage] = useState('');
  const mutex = useRef(false);
  const load = useCallback(async () => {
    const result = await apiRequest(`${prefix}?page=${page}&status=${encodeURIComponent(status)}&q=${encodeURIComponent(search)}`) as {entries:WorkOrder[];total:number};
    setEntries(result.entries); setTotal(result.total);
    if (internal) { const c = await apiRequest(`${prefix}/candidates?q=${encodeURIComponent(search)}`) as {entries:WorkOrderCandidate[]}; setCandidates(c.entries); }
  },[prefix,page,status,search,internal]);
  useEffect(() => { let cancelled = false; setLoading(true); setError('');
    // Fetch results only while this list configuration is current.
    (async () => {
      try {
        const r = await apiRequest(`${prefix}?page=${page}&status=${encodeURIComponent(status)}&q=${encodeURIComponent(search)}`) as {entries:WorkOrder[];total:number};
        const c = internal ? await apiRequest(`${prefix}/candidates?q=${encodeURIComponent(search)}`) as {entries:WorkOrderCandidate[]} : null;
        if (!cancelled) {setEntries(r.entries);setTotal(r.total);if(c)setCandidates(c.entries);}
      } catch(e) {if(!cancelled){setEntries([]);setError(e instanceof Error?e.message:'İş emirleri alınamadı.');}}
      finally {if(!cancelled)setLoading(false);}
    })(); return () => {cancelled=true;};
  },[prefix,page,status,search,internal]);
  useEffect(()=>{if(!initialWorkOrderId)return;let alive=true;(async()=>{try{const d=await apiRequest(`${prefix}/${encodeURIComponent(initialWorkOrderId)}`) as WorkOrderDetail;const u=manager?await apiRequest(`${prefix}/${encodeURIComponent(initialWorkOrderId)}/personnel-options`):{entries:[]};if(alive){setDetail(d);setOptions(u.entries);setDue(d.workOrder.report_due_date||'');setInstructions(d.workOrder.special_instructions||'');}}catch(e){if(alive)setError(e instanceof Error?e.message:'İş emri açılamadı.');}})();return()=>{alive=false;};},[initialWorkOrderId,prefix,manager]);
  async function open(woId: string) {
    const d = await apiRequest(`${prefix}/${woId}`) as WorkOrderDetail;
    const users = manager ? await apiRequest(`${prefix}/${woId}/personnel-options`) as {entries:UserOption[]} : {entries:[]};
    setDetail(d); setOptions(users.entries); setDue(d.workOrder.report_due_date || ''); setInstructions(d.workOrder.special_instructions || '');setReason('');setOperation(emptyOperation());setPerson({user_id:'',expertise:'',certificate:'',contact:''});
  }
  async function act(fn: () => Promise<void>, success: string) {
    if(mutex.current)return;mutex.current=true;setBusy(true);setError('');setMessage('');
    try {await fn();await load();setMessage(success);} catch(e) {setError(e instanceof Error?e.message:'İşlem tamamlanamadı. Yenileyip tekrar deneyin.');} finally {mutex.current=false;setBusy(false);}
  }
  const w = detail?.workOrder;
  const editable = !!w && manager && ['accepted','planned'].includes(w.status);
  const activePeople = detail?.personnel.filter(p => !p.removed_at) || [];
  const dirty = !!w && (due !== (w.report_due_date || '') || instructions !== (w.special_instructions || ''));
  const pendingOperation = JSON.stringify(operation)!==JSON.stringify(emptyOperation());
  const key = (c:WorkOrderCandidate) => `${c.request_id}:${c.company_id}`;
  async function mutate(path: string, body: Record<string,unknown> = {}, method = 'POST') {
    if(!w)return;
    await apiRequest(`${prefix}/${w.id}${path}`,{method,body:JSON.stringify({...body,edit_version:w.edit_version,reason})});await open(w.id);
  }
  const changeStatus = (next: string,label:string) => {
    if(!window.confirm(`${label}? Bu işlem denetim izine kaydedilir. Saha tamamlanması rapor onayı değildir.`))return;
    return act(() => mutate('/status',{status:next}),'İş emri durumu güncellendi.');
  };
  const opStatus = (o:WorkOrderOperation,next:string) => {
    if(!window.confirm('Operasyon durumunu güncellemek istiyor musunuz? Yalnız gerçekleşen saha adımını kaydedin.'))return;
    return act(() => mutate(`/operations/${o.id}/status`,{status:next}),'Operasyon durumu güncellendi.');
  };

  return <div className="min-w-0 space-y-4">
    <p className="text-sm text-slate-600">İş emri → firma kabulü → personel ve operasyon planı → saha takibi. Tüm saatler UTC'dir. Saha tamamlanması ölçüm sonucu, uygunluk kararı veya nihai rapor onayı değildir.</p>
    {error && <p role="alert" className="break-words rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {message && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
    {loading && <p role="status" className="text-sm text-slate-500">İş emirleri yükleniyor…</p>}
    <fieldset disabled={busy || loading} className="min-w-0 space-y-4 disabled:opacity-70">
      <div className="flex flex-wrap gap-2">
        {w && <button className={button} onClick={() => {setDetail(null);setError('');setMessage('');}}><ArrowLeft className="h-4 w-4"/>İş Emri Listesi</button>}
        <button className={button} onClick={() => void act(async () => {if(w)await open(w.id);},'Güncel iş emri bilgileri alındı.')}><RefreshCw className="h-4 w-4"/>İş Emirlerini Yenile</button>
      </div>
      {!w && <>
        <form className={cn(card,'grid gap-3 sm:grid-cols-3')} onSubmit={e => {e.preventDefault();setPage(1);setSearch(query);}}>
          <label className="text-sm font-semibold">İş Emri Ara<input className={field} value={query} onChange={e=>setQuery(e.target.value)} placeholder="İş emri, talep, emtia" maxLength={120}/></label>
          <label className="text-sm font-semibold">İş Emri Durumu<select aria-label="İş Emri Durumu" className={field} value={status} onChange={e=>{setPage(1);setStatus(e.target.value);}}><option value="">Tüm durumlar</option>{Object.entries(WORK_ORDER_STATUSES).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
          <button className={cn(button,'self-end')} type="submit">Ara / Filtrele</button>
        </form>
        {internal && <section className={card}>
          <h3 className="font-bold">Yeni İş Emri</h3><p className="mt-1 text-xs text-slate-500">Yalnız seçilen teklif veya teklif gerektirmeyen gönderilmiş firma ataması. Aynı talepte bir aktif iş emri bulunabilir. Oluşturma henüz firmaya göndermez. İlk 200 uygun eşleşme gösterilir; üstteki aramayla talep veya firma adına göre daraltabilirsiniz.</p>
          <label className="mt-3 block text-sm font-semibold">İş Emri İçin Talep ve Firma<select aria-label="İş Emri İçin Talep ve Firma" className={field} value={candidate} onChange={e=>setCandidate(e.target.value)}><option value="">Talep / firma seçin</option>{candidates.map(c=><option key={key(c)} value={key(c)}>{c.request_no} · {c.commodity_name} · {c.company_name} · {c.quote_id?'Seçilmiş teklif':'Doğrudan atama'}</option>)}</select></label>
          <label className="mt-3 block text-sm font-semibold">Oluşturma Gerekçesi<textarea className={field} value={reason} onChange={e=>setReason(e.target.value)} maxLength={1000}/></label>
          <button className={cn(primary,'mt-3')} disabled={!candidate||!reason.trim()} onClick={()=>void act(async()=>{const c=candidates.find(c=>key(c)===candidate);if(!c)return;const r=await apiRequest(prefix,{method:'POST',body:JSON.stringify({request_id:c.request_id,company_id:c.company_id,reason})}) as {id:string};setCandidate('');await open(r.id);},'İş emri taslağı oluşturuldu.')}><Plus className="h-4 w-4"/>İş Emri Taslağı Oluştur</button>
          {!candidates.length&&<p className="mt-3 text-sm text-slate-500">Uygun talep/firma yok. Önce talebi firmaya gönderin ve gerekiyorsa teklifi seçin.</p>}
        </section>}
        <section className={card}><h3 className="mb-3 font-bold">İş Emirleri ({total})</h3>
          {!entries.length&&<p className="rounded-lg border border-dashed p-5 text-center text-sm text-slate-500">{role==='insp_surveyor'?'Size personel olarak atanmış iş emri yok.':'Bu filtrede iş emri bulunamadı.'}</p>}
          <ul className="space-y-2">{entries.map(entry=><li key={entry.id}><button className="w-full min-w-0 rounded-lg border border-slate-200 p-3 text-left hover:border-blue-400" onClick={()=>void act(async()=>{setDetail(null);await open(entry.id);},'İş emri açıldı.')}><div className="flex flex-wrap justify-between gap-2"><strong className="break-all text-sm">{entry.wo_no}</strong><span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-800">{WORK_ORDER_STATUSES[entry.status]||entry.status}</span></div><p className="mt-2 break-words text-sm">{entry.request_no} · {entry.commodity_name}{internal?` · ${entry.company_name}`:''}</p><p className="mt-1 text-xs text-slate-500">Rapor teslimi: {entry.report_due_date||'Belirtilmemiş'}</p></button></li>)}</ul>
          <div className="mt-4 flex flex-wrap items-center gap-2"><button className={button} disabled={page<=1} onClick={()=>setPage(page-1)}>Önceki</button><span className="text-xs">Sayfa {page} / {Math.max(1,Math.ceil(total/20))}</span><button className={button} disabled={page*20>=total} onClick={()=>setPage(page+1)}>Sonraki</button></div>
        </section>
      </>}
      {w&&detail&&<>
        <section className={card}><div className="flex flex-wrap justify-between gap-2"><h3 className="break-all font-bold">{w.wo_no}</h3><span className="rounded-full bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-800">{WORK_ORDER_STATUSES[w.status]||w.status}</span></div>
          <p className="mt-2 break-words text-sm">{w.request_no} · {w.commodity_name} · {w.company_name}</p><dl className="mt-3 grid gap-2 text-xs text-slate-600 sm:grid-cols-2"><div>Oluşturuldu: {dt(w.created_at)}</div><div>Firmaya atandı: {dt(w.assigned_at)}</div><div>Kabul: {dt(w.accepted_at)}</div><div>Rapor teslimi: {w.report_due_date||'—'}</div></dl>
          {onReports&&<button className={button+' mt-3 mr-2'} onClick={()=>onReports(w.id)}>Rapor / PDF Dosyasını Aç</button>}
          {onQualityWorkOrder&&<button className={button+' mt-3'} onClick={()=>onQualityWorkOrder(w.id)}>Numune / Kalite Dosyasını Aç</button>}
          {w.declined_reason&&<p className="mt-3 break-words text-sm text-red-800">Ret gerekçesi: {w.declined_reason}</p>}
          {w.special_instructions&&<p className="mt-3 whitespace-pre-wrap break-words text-sm">Özel talimatlar: {w.special_instructions}</p>}
          {manager&&<div className="mt-4 border-t pt-3"><label className="block text-sm font-semibold">İşlem Gerekçesi<textarea className={field} value={reason} onChange={e=>setReason(e.target.value)} maxLength={1000}/></label><p className="mt-1 text-xs text-slate-500">Gerekçe firma ve EXIMERA ile paylaşılır; gizli iç not yazmayın. Her işlemden sonra yeniden girin.</p><div className="mt-3 flex flex-wrap gap-2">
            {internal&&w.status==='draft'&&<button className={primary} disabled={!reason.trim()||dirty} onClick={()=>void changeStatus('assigned','İş emrini firmaya ata')}>Firmaya Ata / Gönder</button>}
            {!internal&&w.status==='assigned'&&<><button className={primary} disabled={!reason.trim()} onClick={()=>void changeStatus('accepted','İşi kabul et')}>İşi Kabul Et</button><button className={button} disabled={!reason.trim()} onClick={()=>void changeStatus('declined','İşi gerekçeyle reddet')}>İşi Reddet</button></>}
            {w.status==='accepted'&&<button className={primary} disabled={!reason.trim()||dirty||pendingOperation} onClick={()=>void changeStatus('planned','Personel ve operasyon planını onayla')}>Operasyon Planını Onayla</button>}
            {w.status==='planned'&&<button className={primary} disabled={!reason.trim()||dirty} onClick={()=>void changeStatus('in_progress','Saha takibini başlat')}>Saha Takibini Başlat</button>}
            {w.status==='in_progress'&&<button className={primary} disabled={!reason.trim()} onClick={()=>void changeStatus('field_completed','Saha çalışmasını tamamlandı olarak bildir')}>Sahayı Tamamlandı Bildir</button>}
            {internal&&['draft','assigned','accepted','planned','in_progress'].includes(w.status)&&<button className={cn(button,'text-red-700')} disabled={!reason.trim()} onClick={()=>void changeStatus('cancelled','İş emrini ve açık operasyonları iptal et')}>İş Emrini İptal Et</button>}
          </div></div>}
          {!manager&&role==='insp_surveyor'&&w.status==='in_progress'&&<label className="mt-3 block text-sm font-semibold">İşlem Gerekçesi<textarea className={field} value={reason} onChange={e=>setReason(e.target.value)} maxLength={1000}/></label>}
        </section>
        {manager&&(editable||internal&&w.status==='draft')&&<section className={card}><h3 className="font-bold">İş Emri Koşulları</h3><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold">İş Emri Rapor Teslim Tarihi<input type="date" className={field} value={due} onChange={e=>setDue(e.target.value)}/></label><label className="text-sm font-semibold">İş Emri Özel Talimatları<textarea className={field} value={instructions} onChange={e=>setInstructions(e.target.value)} maxLength={4000}/></label></div><button className={cn(button,'mt-3')} disabled={!reason.trim()||!due} onClick={()=>void act(()=>mutate('',{report_due_date:due,special_instructions:instructions},'PATCH'),'İş emri koşulları kaydedildi.')}>İş Emri Koşullarını Kaydet</button>{dirty&&<p className="mt-2 text-xs text-amber-700">Kaydedilmemiş koşul değişiklikleri var. Durum değiştirmeden önce kaydedin.</p>}</section>}
        <section className={card}><h3 className="flex items-center gap-2 font-bold"><Users className="h-4 w-4"/>Atanan Personel</h3><p className="mt-1 text-xs text-slate-500">Tüm aktif ekip bu iş emrinin operasyonlarına katılır. Uzmanlık ve sertifika bilgileri yalnız beyandır; doğrulanmış akreditasyon sayılmaz.</p>
          {!detail.personnel.length&&<p className="mt-3 text-sm text-slate-500">Henüz personel atanmamış.</p>}
          <ul className="mt-3 space-y-2">{detail.personnel.map(p=><li key={p.id} className="rounded-lg border p-3"><p className="break-words text-sm font-semibold">{p.person_name} {p.removed_at?'· Görevden alındı':''}</p><p className="mt-1 break-words text-xs text-slate-500">Uzmanlık beyanı: {p.expertise||'—'} · Sertifika beyanı: {p.certificate||'—'} · İrtibat: {p.contact||'—'}</p>{editable&&!p.removed_at&&<button className={cn(button,'mt-2')} disabled={!reason.trim()||dirty} onClick={()=>void act(()=>mutate(`/personnel/${p.id}/remove`),'Personel görevden alındı.')}>Personeli Görevden Al</button>}</li>)}</ul>
          {editable&&<div className="mt-4 border-t pt-3"><div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold">Atanacak Portal Kullanıcısı<select aria-label="Atanacak Portal Kullanıcısı" className={field} value={person.user_id} onChange={e=>setPerson({...person,user_id:e.target.value})}><option value="">Aktif personel seçin</option>{options.filter(u=>!activePeople.some(p=>p.user_id===u.id)).map(u=><option key={u.id} value={u.id}>{u.username}</option>)}</select></label>{([['expertise','Uzmanlık Beyanı'],['certificate','Sertifika Beyanı'],['contact','Personel İrtibatı']] as const).map(([k,l])=><label key={k} className="text-sm font-semibold">{l}<input className={field} value={person[k]} maxLength={k==='contact'?300:500} onChange={e=>setPerson({...person,[k]:e.target.value})}/></label>)}</div><button className={cn(button,'mt-3')} disabled={!person.user_id||!reason.trim()||dirty} onClick={()=>void act(()=>mutate('/personnel',person),'Personel iş emrine atandı.')}>Personeli İş Emrine Ata</button></div>}
        </section>
        <section className={card}><h3 className="flex items-center gap-2 font-bold"><CalendarDays className="h-4 w-4"/>Operasyon Planı ve Durumları</h3>
          {!detail.operations.length&&<p className="mt-3 text-sm text-slate-500">Henüz operasyon planlanmamış.</p>}
          <ul className="mt-3 space-y-3">{detail.operations.map(o=><li key={o.id} className="rounded-lg border p-3"><div className="flex flex-wrap justify-between gap-2"><strong className="break-words text-sm">{o.location_name}</strong><span className="text-xs font-semibold text-blue-800">{OPERATION_STATUSES[o.status]||o.status}</span></div><p className="mt-2 text-xs">{dt(o.starts_at)} → {dt(o.ends_at)}</p><p className="mt-1 break-words text-xs text-slate-600">Ekip lideri: {o.field_lead} · Saha irtibatı: {o.field_contact||'—'}</p>{o.note&&<p className="mt-2 whitespace-pre-wrap break-words text-sm">{o.note}</p>}<p className="mt-2 text-xs text-slate-500">Gerçek başlangıç: {dt(o.actual_started_at)} · Bitiş: {dt(o.actual_ended_at)}</p><div className="mt-2 flex flex-wrap gap-2">
            {onFieldOperation&&<button className={button} onClick={()=>onFieldOperation(o.id)}>Saha Formunu Aç</button>}
            {editable&&o.status==='planned'&&<><button className={button} onClick={()=>setOperation({operation_id:o.id,starts_at:o.starts_at.slice(0,16),ends_at:o.ends_at.slice(0,16),location_name:o.location_name,lead_personnel_id:o.lead_personnel_id,field_contact:o.field_contact||'',note:o.note||''})}>Operasyonu Düzenle</button><button className={button} disabled={!reason.trim()||dirty} onClick={()=>void opStatus(o,'cancelled')}>Operasyonu İptal Et</button></>}
            {(manager||role==='insp_surveyor')&&w.status==='in_progress'&&['planned','in_progress'].includes(o.status)&&<button className={primary} disabled={!reason.trim()} onClick={()=>void opStatus(o,o.status==='planned'?'in_progress':'completed')}>{o.status==='planned'?'Operasyonu Başlat':'Operasyonu Tamamla'}</button>}
          </div></li>)}</ul>
          {editable&&<div className="mt-4 border-t pt-3"><h4 className="font-semibold">{operation.operation_id?'Operasyonu Yeniden Planla':'Yeni Operasyon'}</h4><p className="mt-1 text-xs text-slate-500">Saatler UTC. Aynı ekip ve başka işlerde aynı personel için zaman çakışması kontrol edilir. Plan değişirse yeniden plan onayı gerekir.</p><div className="mt-3 grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold">Operasyon Başlangıcı (UTC)<input type="datetime-local" className={field} value={operation.starts_at} onChange={e=>setOperation({...operation,starts_at:e.target.value})}/></label><label className="text-sm font-semibold">Operasyon Bitişi (UTC)<input type="datetime-local" className={field} value={operation.ends_at} onChange={e=>setOperation({...operation,ends_at:e.target.value})}/></label><label className="text-sm font-semibold">Operasyon Yeri<input className={field} value={operation.location_name} onChange={e=>setOperation({...operation,location_name:e.target.value})} maxLength={500}/></label><label className="text-sm font-semibold">Operasyon Ekip Lideri<select aria-label="Operasyon Ekip Lideri" className={field} value={operation.lead_personnel_id} onChange={e=>setOperation({...operation,lead_personnel_id:e.target.value})}><option value="">Atanmış personel seçin</option>{activePeople.map(p=><option key={p.id} value={p.id}>{p.person_name}</option>)}</select></label><label className="text-sm font-semibold">Operasyon Saha İrtibatı<input className={field} value={operation.field_contact} onChange={e=>setOperation({...operation,field_contact:e.target.value})} maxLength={300}/></label><label className="text-sm font-semibold">Operasyon Plan Notu<textarea className={field} value={operation.note} onChange={e=>setOperation({...operation,note:e.target.value})} maxLength={2000}/></label></div><div className="mt-3 flex flex-wrap gap-2"><button className={primary} disabled={!reason.trim()||dirty||!operation.starts_at||!operation.ends_at||!operation.location_name||!operation.lead_personnel_id} onClick={()=>void act(()=>mutate('/operations',{...operation,starts_at:new Date(operation.starts_at+'Z').toISOString(),ends_at:new Date(operation.ends_at+'Z').toISOString()}),'Operasyon planı kaydedildi. Planı ayrıca onaylayın.')}>Operasyon Planını Kaydet</button>{pendingOperation&&<button className={button} onClick={()=>setOperation(emptyOperation())}>Düzenlemeden Vazgeç</button>}</div></div>}
        </section>
        <details className={card}><summary className="cursor-pointer font-bold">Sabit Talep Kapsamı ve Checklist Sürümleri</summary><p className="mt-2 text-xs text-slate-500">İş emri oluşturulduğu andaki kapsam kopyasıdır. Güncel paylaşılan talep belgeleri Gözetim Talepleri ekranından yetkili indirme ile açılır; paylaşımı kaldırılan belgeye erişilemez.</p><dl className="mt-3 grid gap-3 sm:grid-cols-2">{Object.entries(detail.requestSnapshot).filter(([,v])=>v!==null&&v!=='').map(([k,v])=><div key={k} className="min-w-0"><dt className="text-xs font-semibold text-slate-500">{labels[k]||k}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm">{Array.isArray(v)?v.join(', '):String(v)}</dd></div>)}</dl><div className="mt-4 space-y-3">{detail.checklists.map((t,i)=><div key={i}><h4 className="break-words text-sm font-bold">{t.name} · v{t.version}</h4><ul className="mt-2 space-y-2">{t.items.map(item=><li className="rounded-lg border p-3 text-xs" key={item.code}><strong>{item.code} · {item.title}</strong><p className="mt-1 break-words">Yöntem: {item.method||'—'} · Kabul kriteri: {item.acceptance||'—'} · Birim: {item.unit||'—'}</p></li>)}</ul></div>)}</div>{!detail.checklists.length&&<p className="mt-2 text-sm text-slate-500">Bağlı checklist yok.</p>}</details>
        {detail.quoteSnapshot&&<details className={card}><summary className="cursor-pointer font-bold">Seçilmiş Teklif Sürümü</summary><p className="mt-3 break-words text-sm">{detail.quoteSnapshot.quote_no} · R{detail.quoteSnapshot.revision} · {quoteAmount(detail.quoteSnapshot.total_fee,detail.quoteSnapshot.currency)}</p><p className="mt-1 text-xs text-slate-500">Oluşturma anında sabitlendi; tam teklif kalemleri Teklifler ekranındadır. Saha personeline ticari fiyat gösterilmez.</p></details>}
        <section className={card}><h3 className="font-bold">İş Emri Zaman Çizelgesi</h3><ol className="mt-3 space-y-3">{detail.timeline.map(t=><li key={t.id} className="border-l-2 border-blue-200 pl-3"><p className="text-sm font-semibold">{WORK_ORDER_EVENTS[t.action]||'İş emri kaydı'}</p><p className="mt-1 text-xs text-slate-500">{WORK_ORDER_STATUSES[t.prev_status||'']||'—'} → {WORK_ORDER_STATUSES[t.new_status]||t.new_status}</p><p className="mt-1 whitespace-pre-wrap break-words text-sm">{t.note}</p><p className="mt-1 break-words text-xs text-slate-500">{dt(t.created_at)} · {t.actor} · {t.side==='internal'?'EXIMERA':'Firma'}</p></li>)}</ol>{detail.events.length>0&&<details className="mt-4"><summary className="cursor-pointer text-sm font-semibold">Operasyon İşlem Geçmişi ({detail.events.length})</summary><ul className="mt-2 space-y-2">{detail.events.map(e=><li key={e.id} className="break-words border-t pt-2 text-xs">{WORK_ORDER_EVENTS[e.event]||e.event} · {e.note} · {e.actor} · {dt(e.event_at)}</li>)}</ul></details>}</section>
      </>}
    </fieldset>
  </div>;
}
