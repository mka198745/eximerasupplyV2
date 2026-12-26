'use client';

/** Ortak Faz 3 ekranı. internal yalnız görünümü belirler; sunucu tüm yetkileri yeniden doğrular. */
import { useState, useEffect, useCallback } from 'react';
import { Plus, FileText, ArrowLeft, RefreshCw, Download, Send, X, Clock, Paperclip } from 'lucide-react';
import { apiRequest, getStoredAuthToken } from '../../utils/databaseState';
import {
  REQUEST_TEXT_FIELDS, REQUEST_DATE_FIELDS, REQUEST_NUMBER_FIELDS, REQUEST_FLAGS, REQUEST_TYPES,
  REQUEST_STATUSES, REQUEST_DOCUMENT_CATEGORIES, type RequestRecord, type RequestDetail,
  type ChecklistTemplate, type ChecklistItem,
} from '../../shared/inspectionRequests';
import { cn } from '../../utils/cn';

const card='rounded-xl border border-slate-200 bg-white p-4 shadow-sm';
const input='mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';
const button='inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-40';
const primary=cn(button,'border-blue-700 bg-blue-700 text-white hover:bg-blue-600');
const dateTime=(v:string)=>new Date(v).toLocaleString('tr-TR');
const status=(v:string)=>REQUEST_STATUSES[v]||v;
interface Company {id:string;name:string;code:string;country:string;city:string;active:number;servicesLabel:string[]}
type Form=Record<string, any>;
const initialForm=():Form=>({
  ...Object.fromEntries([...Object.keys(REQUEST_TEXT_FIELDS),...Object.keys(REQUEST_NUMBER_FIELDS),...Object.keys(REQUEST_DATE_FIELDS)].map(k=>[k,''])),
  request_date:new Date().toISOString().slice(0,10),priority:'normal',request_type:'quotation_required',
  service_keys:[],sample_required:0,test_required:0,photo_required:1,video_required:0,report_language:'tr',report_format:'pdf',
});
async function multipart(url:string,form:FormData){
  const token=getStoredAuthToken();
  const response=await fetch(url,{method:'POST',credentials:'same-origin',headers:{'X-WXM-Request':'1',...(token?{Authorization:`Bearer ${token}`}:{})},body:form});
  const body=await response.json();if(!response.ok)throw new Error(body.error||'Belge yüklenemedi.');return body;
}
async function download(requestId:string,docId:string,fileName:string){
  const token=getStoredAuthToken();
  const res=await fetch(`/api/inspection/requests/${requestId}/documents/${docId}/download`,{credentials:'same-origin',headers:{'X-WXM-Request':'1',...(token?{Authorization:`Bearer ${token}`}:{})}});
  if(!res.ok){const b=await res.json();throw new Error(b.error||'Dosya indirilemedi.');}
  const url=URL.createObjectURL(await res.blob());const anchor=document.createElement('a');anchor.href=url;anchor.download=fileName;anchor.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function InspectionRequests({internal=false,onChanged}:{internal?:boolean;onChanged?:()=>void}) {
  const [entries,setEntries]=useState<RequestRecord[]>([]),[total,setTotal]=useState(0),[page,setPage]=useState(1);
  const [q,setQ]=useState(''),[filter,setFilter]=useState('');
  const [detail,setDetail]=useState<RequestDetail|null>(null);
  const [form,setForm]=useState<Form|null>(null),[editing,setEditing]=useState<string|null>(null);
  const [services,setServices]=useState<[string,string][]>([]),[templates,setTemplates]=useState<ChecklistTemplate[]>([]);
  const [templateId,setTemplateId]=useState(''),[templateOpen,setTemplateOpen]=useState(false);
  const [companyQ,setCompanyQ]=useState(''),[country,setCountry]=useState(''),[service,setService]=useState(''),[verified,setVerified]=useState(false);
  const [companies,setCompanies]=useState<Company[]>([]),[selected,setSelected]=useState<string[]>([]),[candidatesLoaded,setCandidatesLoaded]=useState(false);
  const [file,setFile]=useState<File|null>(null),[docTitle,setDocTitle]=useState(''),[category,setCategory]=useState('technical_spec'),[share,setShare]=useState(false),[fileKey,setFileKey]=useState(0);
  const [cancelNote,setCancelNote]=useState('');
  const [busy,setBusy]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
  const base=internal?'/api/inspection/admin/requests':'/api/inspection/company/requests';
  const list=useCallback(async()=>{
    setLoading(true);
    try{const r=await apiRequest(`${base}?page=${page}&q=${encodeURIComponent(q)}&status=${filter}`) as {entries:RequestRecord[];total?:number};setEntries(r.entries);setTotal(r.total??r.entries.length);}
    catch(e){setError(e instanceof Error?e.message:'Talepler alınamadı.');}finally{setLoading(false);}
  },[base,page,q,filter]);
  const loadTemplates=useCallback(async()=>{if(internal){const r=await apiRequest('/api/inspection/admin/checklist-templates') as {entries:ChecklistTemplate[]};setTemplates(r.entries);}},[internal]);
  useEffect(()=>{void list();},[list]);
  useEffect(()=>{let live=true;void apiRequest('/api/inspection/request-catalog').then(r=>{if(live)setServices((r as {services:[string,string][]}).services);}).catch(e=>{if(live)setError(String(e.message));});return()=>{live=false;};},[]);
  useEffect(()=>{void loadTemplates().catch(e=>setError(e.message));},[loadTemplates]);
  const open=async(id:string)=>{
    const r=await apiRequest(`${base}/${id}`) as RequestDetail;setDetail(r);setForm(null);setEditing(null);
    setSelected([]);setCompanies([]);setCandidatesLoaded(false);setCancelNote('');setFile(null);setDocTitle('');setShare(false);setFileKey(k=>k+1);
  };
  const refreshDetail=async()=>{if(detail)setDetail(await apiRequest(`${base}/${detail.request.id}`) as RequestDetail);};
  const act=async(fn:()=>Promise<void>,success='İşlem tamamlandı.')=>{
    if(busy)return;setBusy(true);setError('');setMessage('');
    try{await fn();setMessage(success);await list();onChanged?.();}catch(e){setError(e instanceof Error?e.message:'İşlem başarısız.');}finally{setBusy(false);}
  };
  const save=async()=>{if(!form)return;await act(async()=>{
    const r=await apiRequest(editing?`${base}/${editing}`:base,{method:editing?'PATCH':'POST',body:JSON.stringify(form)}) as {id:string};await open(r.id);
  },editing?'Taslak güncellendi.':'Talep taslağı oluşturuldu.');};
  const candidates=async()=>{await act(async()=>{
    const params=new URLSearchParams({status:'approved',q:companyQ,country,service,pageSize:'50',...(verified?{verified:'1'}:{})});
    const r=await apiRequest(`/api/inspection/admin/companies?${params}`) as {entries:Company[]};setCompanies(r.entries.filter(c=>Number(c.active)===1));setSelected([]);setCandidatesLoaded(true);
  },'Onaylı firma listesi güncellendi.');};
  const req=detail?.request;const editable=req?.status==='draft';
  const groupedFields=[
    ['Emtia / Ürün', ['commodity_name','trade_name','product_desc','hs_code','product_standard','origin_country','quantity','quantity_unit','net_weight_kg','gross_weight_kg','packaging_type','package_count','pallet_count','container_count','container_type','lot_no','produced_at','expires_at']],
    ['Lokasyon / Planlama', ['location_country','location_city','location_name','location_address','location_contact','location_geo','request_date','planned_date','quote_deadline','report_due_date']],
    ['Operasyon Kapsamı', ['scope_summary','required_standard','special_instructions','internal_ref']],
  ] as [string,string[]][];

  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div><h3 className="flex items-center gap-2 text-lg font-bold text-slate-900"><FileText className="h-5 w-5 text-blue-700" />{internal?'Gözetim Talepleri':'Gözetim Taleplerim'}</h3><p className="mt-1 text-xs text-slate-500">{internal?'Talep → kapsam ve belgeler → checklist → onaylı firmalara gönderim':'Yalnız firmanıza gönderilen kapsam ve paylaşım izni verilen belgeler.'}</p></div>
      <div className="flex flex-wrap gap-2">
        <button className={button} disabled={busy} onClick={()=>void act(async()=>{await list();await refreshDetail();},'Güncellendi.')}><RefreshCw className="h-4 w-4" /> Yenile</button>
        {internal&&<><button className={button} onClick={()=>setTemplateOpen(v=>!v)}>Checklist Şablonları</button><button className={primary} onClick={()=>{setForm(initialForm());setEditing(null);setDetail(null);setError('');setMessage('');}}><Plus className="h-4 w-4" /> Yeni Gözetim Talebi</button></>}
      </div>
    </div>
    {error&&<p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    {message&&<p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
    {internal&&templateOpen&&<TemplateEditor templates={templates} busy={busy} onSave={async(name,items)=>{await act(async()=>{await apiRequest('/api/inspection/admin/checklist-templates',{method:'POST',body:JSON.stringify({name,items})});await loadTemplates();},'Yeni şablon sürümü kaydedildi.');}} />}
    {form&&internal&&<form className={card+' space-y-4'} onSubmit={e=>{e.preventDefault();void save();}}>
      <div className="flex items-center justify-between"><h4 className="font-bold">{editing?'Talep Taslağını Düzenle':'Yeni Talep Taslağı'}</h4><button type="button" className={button} onClick={()=>setForm(null)}>Vazgeç</button></div>
      <p className="text-xs text-slate-500">Talep tarihi, emtia, operasyon ülkesi/şehri, kapsam ve en az bir hizmet zorunludur. Sayısal alanları yalnız gerçek talep verisiyle doldurun. Gönderim için operasyon tarihi ve teklif gerekiyorsa teklif son tarihi de gerekir.</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="text-xs font-semibold text-slate-600">Atama Modu<select className={input} value={form.request_type} onChange={e=>setForm({...form,request_type:e.target.value})}>{Object.entries(REQUEST_TYPES).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600">Öncelik<select className={input} value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}>{[['low','Düşük'],['normal','Normal'],['high','Yüksek'],['urgent','Acil']].map(([key,label])=><option key={key} value={key}>{label}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600">Rapor Dili<input required maxLength={30} className={input} value={form.report_language} onChange={e=>setForm({...form,report_language:e.target.value})} /></label>
        <label className="text-xs font-semibold text-slate-600">Rapor Formatı<select className={input} value={form.report_format} onChange={e=>setForm({...form,report_format:e.target.value})}><option value="pdf">PDF</option><option value="pdf_excel">PDF + Excel</option><option value="other">Diğer (talimatta belirtin)</option></select></label>
      </div>
      <fieldset><legend className="mb-2 text-sm font-bold">Hizmet Türleri *</legend><div className="flex flex-wrap gap-2">{services.map(([key,label])=><label key={key} className="flex items-center gap-2 rounded-lg border border-slate-200 px-2 py-1.5 text-xs"><input type="checkbox" checked={form.service_keys.includes(key)} onChange={e=>setForm({...form,service_keys:e.target.checked?[...form.service_keys,key]:form.service_keys.filter((v:string)=>v!==key)})} />{label}</label>)}</div></fieldset>
      {groupedFields.map(([title,fields])=><fieldset key={title} className="border-t border-slate-100 pt-3"><legend className="text-sm font-bold">{title}</legend><div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">{fields.map(key=>{
        const label=({...REQUEST_TEXT_FIELDS,...REQUEST_DATE_FIELDS,...REQUEST_NUMBER_FIELDS} as Record<string,string>)[key];
        const numeric=Object.hasOwn(REQUEST_NUMBER_FIELDS,key),date=Object.hasOwn(REQUEST_DATE_FIELDS,key),long=['product_desc','scope_summary','special_instructions'].includes(key);
        const required=['request_date','commodity_name','location_country','location_city','scope_summary'].includes(key);
        return <label key={key} className={cn('text-xs font-semibold text-slate-600',long&&'sm:col-span-2')}><span>{label}{required?' *':''}</span>{long?<textarea className={input} rows={3} required={required} maxLength={4000} value={form[key]??''} onChange={e=>setForm({...form,[key]:e.target.value})}/>:<input className={input} type={date?'date':numeric?'number':'text'} required={required} min={numeric?0:undefined} step={numeric?(key.endsWith('_count')?'1':'any'):undefined} maxLength={numeric||date?undefined:500} value={form[key]??''} onChange={e=>setForm({...form,[key]:e.target.value})}/>}</label>;
      })}</div></fieldset>)}
      <fieldset className="flex flex-wrap gap-4"><legend className="mb-2 text-sm font-bold">Operasyon Gereklilikleri</legend>{Object.entries(REQUEST_FLAGS).map(([key,label])=><label key={key} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!form[key]} onChange={e=>setForm({...form,[key]:e.target.checked?1:0})} />{label}</label>)}</fieldset>
      <button type="submit" disabled={busy} className={primary}>Taslağı Kaydet</button>
    </form>}
    {!form&&!detail&&<section className={card}>
      {internal&&<div className="mb-4 flex flex-wrap gap-3"><label className="text-xs font-semibold text-slate-600">Talep Ara<input className={input} placeholder="Talep no / emtia / iç referans" value={q} onChange={e=>{setQ(e.target.value);setPage(1);}} /></label><label className="text-xs font-semibold text-slate-600">Talep Durumu<select className={input} value={filter} onChange={e=>{setFilter(e.target.value);setPage(1);}}><option value="">Tümü</option>{Object.entries(REQUEST_STATUSES).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></div>}
      {loading?<p role="status" className="text-sm text-slate-500">Talepler yükleniyor…</p>:entries.length?<ul className="divide-y divide-slate-100">{entries.map(r=><li key={r.id}><button className="w-full rounded-lg p-3 text-left hover:bg-slate-50" disabled={busy} onClick={()=>void act(()=>open(r.id),'Talep açıldı.')}><div className="flex flex-wrap justify-between gap-2"><span className="font-mono text-xs text-blue-700">{r.request_no}</span><span className="text-xs font-semibold text-slate-600">{status(r.status)}</span></div><p className="mt-1 font-semibold">{r.commodity_name}</p><p className="mt-1 text-xs text-slate-500">{r.location_country} / {r.location_city} · {String(r.planned_date||'Tarih belirtilmemiş')} · {REQUEST_TYPES[r.request_type]}</p></button></li>)}</ul>:<p className="rounded-lg border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">{internal?'Henüz eşleşen talep yok. Yeni Gözetim Talebi ile taslak oluşturun.':'Firmanıza atanmış gözetim talebi yok.'}</p>}
      {internal&&<div className="mt-3 flex items-center gap-3 text-xs"><button className={button} disabled={page===1||loading} onClick={()=>setPage(p=>p-1)}>Önceki</button><span>{page}. sayfa · {total} kayıt</span><button className={button} disabled={page*20>=total||loading} onClick={()=>setPage(p=>p+1)}>Sonraki</button></div>}
    </section>}
    {detail&&req&&!form&&<>
      <section className={card}>
        <div className="flex flex-wrap justify-between gap-3"><div><p className="font-mono text-xs text-blue-700">{req.request_no}</p><h4 className="mt-1 text-lg font-bold">{req.commodity_name}</h4><p className="mt-1 text-sm text-slate-500">{status(req.status)} · {REQUEST_TYPES[req.request_type]}</p></div><div className="flex flex-wrap gap-2"><button className={button} onClick={()=>{setDetail(null);setError('');setMessage('');}}><ArrowLeft className="h-4 w-4" /> Listeye Dön</button>{internal&&editable&&<button className={button} onClick={()=>{setForm({...initialForm(),...req});setEditing(req.id);}}>Taslağı Düzenle</button>}</div></div>
        <p className="mt-3 text-xs text-slate-500">Doldurulmamış isteğe bağlı alanlar gösterilmez.</p><dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{Object.entries({...REQUEST_TEXT_FIELDS,...REQUEST_DATE_FIELDS,...REQUEST_NUMBER_FIELDS}).filter(([k])=>(internal||k!=='internal_ref')&&req[k]!==null&&req[k]!==''&&req[k]!==undefined).map(([key,label])=><div key={key} className={['scope_summary','special_instructions'].includes(key)?'sm:col-span-2':''}><dt className="text-xs font-semibold text-slate-500">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm">{req[key]===null||req[key]===''||req[key]===undefined?'—':String(req[key])}</dd></div>)}</dl>
        <div className="mt-4 flex flex-wrap gap-2">{req.service_keys.map(k=><span key={k} className="rounded-lg bg-blue-50 px-2 py-1 text-xs font-semibold text-blue-800">{services.find(([key])=>key===k)?.[1]||k}</span>)}</div>
        <p className="mt-3 text-sm text-slate-600">Rapor: {req.report_language} / {req.report_format} · Öncelik: {req.priority}</p><ul className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">{Object.entries(REQUEST_FLAGS).map(([k,l])=><li key={k}>{l}: {req[k]?'Evet':'Hayır'}</li>)}</ul>
      </section>
      <section className={card}><h4 className="mb-3 flex items-center gap-2 font-bold"><Paperclip className="h-4 w-4" />Talep Belgeleri</h4>
        <p className="mb-3 text-xs text-slate-500">{internal?'Belge varsayılan olarak gizlidir. Paylaşımı yalnız admin açar; izin kaldırıldığında firma indirme erişimi de kesilir.':'Yalnız EXIMERA tarafından paylaşım izni verilen belgeler listelenir.'}</p>
        {detail.documents.length?<ul className="space-y-2">{detail.documents.map(d=><li key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 p-3"><div><p className="break-words text-sm font-semibold">{d.title}</p><p className="text-xs text-slate-500">{REQUEST_DOCUMENT_CATEGORIES[d.category]||d.category} · {Math.ceil(d.file_size/1024)} KB{internal?` · ${d.share_with_firm?'Firmayla paylaşılıyor':'Yalnız EXIMERA'}`:''}</p></div><div className="flex flex-wrap gap-2"><button className={button} disabled={busy} onClick={()=>void act(()=>download(req.id,d.id,d.file_name),'Belge indirme başlatıldı.')}><Download className="h-4 w-4" />İndir</button>{internal&&req.status!=='cancelled'&&<button className={button} disabled={busy} onClick={()=>void act(async()=>{await apiRequest(`${base}/${req.id}/documents/${d.id}`,{method:'PATCH',body:JSON.stringify({share_with_firm:d.share_with_firm?0:1})});await refreshDetail();},'Belge paylaşımı güncellendi.')}>{d.share_with_firm?'Paylaşımı Kapat':'Firmayla Paylaş'}</button>}{internal&&editable&&<button className={button} disabled={busy} onClick={()=>{if(window.confirm('Bu taslak belgesi silinsin mi?'))void act(async()=>{await apiRequest(`${base}/${req.id}/documents/${d.id}`,{method:'DELETE'});await refreshDetail();},'Belge silindi.');}}>Sil</button>}</div></li>)}</ul>:<p className="text-sm text-slate-500">{internal?'Henüz belge eklenmemiş.':'Paylaşılmış belge yok.'}</p>}
        {internal&&editable&&<form className="mt-4 space-y-3 border-t border-slate-100 pt-4" onSubmit={e=>{e.preventDefault();void act(async()=>{if(!file)throw new Error('Dosya seçin.');if(file.size>10*1024*1024)throw new Error('Dosya en fazla 10 MB olabilir.');const body=new FormData();body.set('file',file);body.set('title',docTitle);body.set('category',category);body.set('share_with_firm',share?'1':'0');await multipart(`${base}/${req.id}/documents`,body);setFile(null);setDocTitle('');setShare(false);setFileKey(k=>k+1);await refreshDetail();},'Belge eklendi.');}}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2"><label className="text-xs font-semibold text-slate-600">Belge Başlığı<input className={input} maxLength={200} value={docTitle} onChange={e=>setDocTitle(e.target.value)}/></label><label className="text-xs font-semibold text-slate-600">Belge Kategorisi<select className={input} value={category} onChange={e=>setCategory(e.target.value)}>{Object.entries(REQUEST_DOCUMENT_CATEGORIES).map(([k,l])=><option key={k} value={k}>{l}</option>)}</select></label><label className="min-w-0 text-xs font-semibold text-slate-600 sm:col-span-2">Dosya (PDF / PNG / JPEG / TXT / CSV, en fazla 10 MB)<input key={fileKey} type="file" required accept=".pdf,.png,.jpg,.jpeg,.txt,.csv" className={input+' min-w-0 max-w-full'} onChange={e=>setFile(e.target.files?.[0]??null)}/></label></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={share} onChange={e=>setShare(e.target.checked)}/>Bu belgeyi atanan firmalarla paylaş</label><button className={button} disabled={busy} type="submit">Belge Yükle</button>
        </form>}
      </section>
      <section className={card}><h4 className="mb-3 font-bold">Bağlı Checklist Şablonları</h4>{detail.checklists.length?detail.checklists.map(t=><div key={t.id} className="mb-3 rounded-lg border border-slate-200 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm font-bold">{t.name} · v{t.version}</p>{internal&&editable&&<button className={button} disabled={busy} onClick={()=>void act(async()=>{await apiRequest(`${base}/${req.id}/checklists/${t.id}`,{method:'DELETE'});await refreshDetail();},'Şablon bağlantısı kaldırıldı.')}><X className="h-4 w-4" /> Bağlantıyı Kaldır</button>}</div><ul className="mt-2 space-y-2">{t.items.map(i=><li key={i.code} className="border-t border-slate-100 pt-2 text-sm"><p className="font-semibold">{i.code} · {i.title}</p><p className="mt-1 break-words text-xs text-slate-500">Yöntem: {i.method||'—'} · Kabul kriteri: {i.acceptance||'—'} · Birim: {i.unit||'—'}</p></li>)}</ul></div>):<p className="text-sm text-slate-500">Henüz checklist şablonu bağlanmamış.</p>}
        {internal&&editable&&<div className="mt-3 flex flex-wrap items-end gap-2"><label className="min-w-0 flex-1 text-xs font-semibold text-slate-600">Checklist Şablonu<select aria-label="Checklist Şablonu" className={input} value={templateId} onChange={e=>setTemplateId(e.target.value)}><option value="">Şablon seçin</option>{templates.map(t=><option key={t.id} value={t.id}>{t.name} · v{t.version}</option>)}</select></label><button className={button} disabled={busy||!templateId} onClick={()=>void act(async()=>{await apiRequest(`${base}/${req.id}/checklists`,{method:'POST',body:JSON.stringify({template_id:templateId})});await refreshDetail();},'Şablon bağlandı.')}>Şablonu Bağla</button></div>}
        <p className="mt-3 text-xs text-slate-500">Şablon sürümleri değiştirilemez; yeni sürüm eski bağlantıyı değiştirmez. Kontrol sonuçları saha operasyonu fazında girilecek.</p>
      </section>
      {internal&&<section className={card}><h4 className="mb-3 font-bold">Firma Atama ve Gönderim</h4>
        {detail.assignments?.length?<ul className="mb-3 space-y-2">{detail.assignments.map(a=><li key={a.id} className="text-sm"><strong>{a.company_name}</strong> · Portal üzerinden gönderildi · {dateTime(a.assigned_at)}</li>)}</ul>:<p className="mb-3 text-sm text-slate-500">Henüz firmaya gönderilmedi.</p>}
        {req.status!=='cancelled'&&<><p className="mb-3 text-xs text-slate-500">Yalnız onaylı ve aktif firmalara gönderilir. Gönderim sonrası kapsam sabitlenir. Teklif gerektirmeyen modlar da desteklenir; iş emri İş Emirleri sekmesinden oluşturulup firmaya gönderilir. Teklifler, Tekliflerim / Teklif Karşılaştırma sekmesindedir. Bildirim portal içidir; e-posta gönderildiği iddia edilmez.</p><div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-xs font-semibold text-slate-600">Firma Ara<input className={input} value={companyQ} onChange={e=>setCompanyQ(e.target.value)}/></label><label className="text-xs font-semibold text-slate-600">Firma Ülkesi<input className={input} value={country} onChange={e=>setCountry(e.target.value)}/></label><label className="text-xs font-semibold text-slate-600">Firma Hizmeti<select className={input} value={service} onChange={e=>setService(e.target.value)}><option value="">Tüm hizmetler</option>{services.map(([k,l])=><option key={k} value={k}>{l}</option>)}</select></label><label className="flex items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" checked={verified} onChange={e=>setVerified(e.target.checked)}/>Doğrulanmış sertifika</label>
        </div><button className={button+' mt-3'} disabled={busy} onClick={()=>void candidates()}>Uygun Firmaları Listele</button>
        {candidatesLoaded&&<><p className="my-3 text-xs text-slate-500">İlk 50 eşleşme gösterilir; filtreleri daraltın. Seçim yalnız aşağıdaki mevcut listeden yapılır.</p>{companies.filter(c=>!detail.assignments?.some(a=>a.company_id===c.id)).length?<ul className="space-y-2">{companies.filter(c=>!detail.assignments?.some(a=>a.company_id===c.id)).map(c=><li key={c.id}><label className="flex items-start gap-2 rounded-lg border border-slate-200 p-3 text-sm"><input className="mt-1" type="checkbox" checked={selected.includes(c.id)} onChange={e=>setSelected(e.target.checked?[...selected,c.id]:selected.filter(id=>id!==c.id))}/><span><strong>{c.name}</strong> · {c.code}<span className="mt-1 block text-xs text-slate-500">{c.country} / {c.city} · {c.servicesLabel.join(', ')}</span></span></label></li>)}</ul>:<p className="text-sm text-slate-500">Yeni atanabilecek firma bulunamadı.</p>}
          <button className={primary+' mt-3'} disabled={busy||!selected.filter(id=>companies.some(c=>c.id===id)).length} onClick={()=>{if(window.confirm('Seçilen firmalara gönderilsin mi? Kapsam artık düzenlenemeyecek.'))void act(async()=>{const r=await apiRequest(`${base}/${req.id}/send`,{method:'POST',body:JSON.stringify({company_ids:selected.filter(id=>companies.some(c=>c.id===id))})}) as {added:number};await refreshDetail();setSelected([]);setMessage(`${r.added} yeni firmaya gönderildi.`);},'Firma gönderimi tamamlandı.');}}><Send className="h-4 w-4" />Seçilen Firmalara Gönder</button>
        </>}
        <div className="mt-5 border-t border-slate-100 pt-3"><label className="text-xs font-semibold text-slate-600">İptal Gerekçesi (yalnız EXIMERA)<input className={input} maxLength={500} value={cancelNote} onChange={e=>setCancelNote(e.target.value)}/></label><button className={button+' mt-2 text-red-700'} disabled={busy||!cancelNote.trim()} onClick={()=>{if(window.confirm('Gözetim talebi iptal edilsin mi?'))void act(async()=>{await apiRequest(`${base}/${req.id}/cancel`,{method:'POST',body:JSON.stringify({note:cancelNote})});await refreshDetail();},'Talep iptal edildi.');}}>Talebi İptal Et</button></div>
        </>}
      </section>}
      <section className={card}><h4 className="mb-3 flex items-center gap-2 font-bold"><Clock className="h-4 w-4"/>İşlem Geçmişi</h4><ol className="space-y-3 border-l-2 border-blue-100 pl-4">{detail.timeline.map(t=><li key={t.id} className="text-sm"><p className="font-semibold">{status(t.prev_status||'')} {t.prev_status?'→ ':''}{status(t.new_status)}</p>{internal&&<p className="mt-1 break-words text-slate-600">{t.note}</p>}<p className="mt-1 text-xs text-slate-500">{dateTime(t.created_at)}{internal?` · ${t.actor||'—'}`:''}</p></li>)}</ol></section>
    </>}
  </div>;
}

function TemplateEditor({templates,busy,onSave}:{templates:ChecklistTemplate[];busy:boolean;onSave:(name:string,items:ChecklistItem[])=>Promise<void>}) {
  const empty=():ChecklistItem=>({code:'',title:'',method:'',acceptance:'',unit:''});
  const [name,setName]=useState(''),[items,setItems]=useState<ChecklistItem[]>([empty()]);
  return <form className={card+' space-y-3'} onSubmit={e=>{e.preventDefault();void onSave(name,items);}}><h4 className="font-bold">Checklist Şablonları / Yeni Sürüm</h4><p className="text-xs text-slate-500">Aynı adla kaydetmek yeni sürüm oluşturur. Eski sürümler korunur; ölçüm veya sonuç kaydı oluşturulmaz.</p><label className="block text-xs font-semibold text-slate-600">Şablon Adı<input className={input} required maxLength={160} value={name} onChange={e=>setName(e.target.value)}/></label>{items.map((item,index)=><fieldset key={index} className="rounded-lg border border-slate-200 p-3"><legend className="text-xs font-bold">Kontrol Maddesi {index+1}</legend><div className="grid grid-cols-1 gap-2 sm:grid-cols-2">{([['code','Madde Kodu'],['title','Kontrol Başlığı'],['method','Yöntem'],['acceptance','Kabul Kriteri'],['unit','Birim']] as [keyof ChecklistItem,string][]).map(([key,label])=><label key={key} className="text-xs font-semibold text-slate-600">{label}<input className={input} required={key==='code'||key==='title'} maxLength={key==='code'||key==='unit'?40:key==='title'?300:500} value={item[key]} onChange={e=>setItems(items.map((v,i)=>i===index?{...v,[key]:e.target.value}:v))}/></label>)}</div>{items.length>1&&<button type="button" className={button+' mt-2'} onClick={()=>setItems(items.filter((_,i)=>i!==index))}>Maddeyi Kaldır</button>}</fieldset>)}<div className="flex flex-wrap gap-2"><button type="button" className={button} disabled={items.length>=100} onClick={()=>setItems([...items,empty()])}>Kontrol Maddesi Ekle</button><button type="submit" className={primary} disabled={busy}>Şablon Sürümünü Kaydet</button></div><p className="text-xs text-slate-500">Mevcut sürümler: {templates.length?templates.map(t=>`${t.name} v${t.version}`).join(' · '):'Henüz şablon yok.'}</p></form>;
}
