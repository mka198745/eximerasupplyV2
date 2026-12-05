import { useEffect, useState } from 'react';
import { Database, Download, RefreshCw, Upload } from 'lucide-react';
import { apiRequest, flushDatabaseState } from '../../utils/databaseState';
import { migrateLegacyBrowserData } from '../../utils/legacyStorageMigration';

interface Health {engine:string;version:string;journalMode:string;tables:{name:string}[];stateEntries:number;records:{collection:string;count:number}[]}
export function DatabaseModuleView() {
  const [health,setHealth]=useState<Health|null>(null);
  const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');const [error,setError]=useState('');
  async function load(){
    setBusy(true);setError('');
    try{setHealth(await apiRequest('/api/storage/database'));}catch(e){setError(e instanceof Error?e.message:'Bağlantı hatası.');}finally{setBusy(false);}
  }
  useEffect(()=>{void load();},[]);
  async function backup(){
    setBusy(true);setError('');
    try{
      await flushDatabaseState();
      const data=await apiRequest('/api/storage/export');
      const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
      const link=document.createElement('a');link.href=url;link.download=`eximera-sqlite-export-${new Date().toISOString().slice(0,10)}.json`;link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      setMessage('Uygulama verileri dışa aktarıldı. Bu JSON dosyası kullanıcı/oturum tablolarını içermez; tam SQLite yedeği için sunucu yedekleme komutunu kullanın.');
    }catch(e){setError(e instanceof Error?e.message:'Dışa aktarma başarısız.');}finally{setBusy(false);}
  }
  async function migrate(){
    if(!confirm('Önce mevcut sunucu verilerini dışa aktarın. Bu tarayıcının eski ayarları sunucudaki ayarların yerini alacak; başvuru/günlük/yorum kayıtları kimliğe göre birleştirilecek. SQLite kaydı başarılı olduktan sonra aktarılan eski tarayıcı kayıtları temizlenecek. Devam edilsin mi?'))return;
    setBusy(true);setError('');
    try{const count=await migrateLegacyBrowserData();setMessage(`${count} eski veri kümesi SQLite veritabanına aktarıldı. Güncel durumu görmek için paneli yeniden yükleyin.`);await load();}
    catch(e){setError(e instanceof Error?e.message:'Aktarım başarısız. Eski tarayıcı verisi korunuyor.');}finally{setBusy(false);}
  }
  return <div className="space-y-6 text-slate-800 dark:text-slate-100">
    <header><h1 className="text-2xl font-black flex gap-2 items-center"><Database/> SQLite Veritabanı Yönetimi</h1><p className="mt-2 text-sm text-slate-500">Tüm kalıcı uygulama verileri sunucudaki SQLite dosyasında tutulur. MySQL bağlantısı ve tarayıcı tabanlı kayıt kullanılmaz.</p></header>
    <div className="flex flex-wrap gap-3">
      <button disabled={busy} onClick={()=>void load()} className="rounded-xl bg-blue-600 text-white p-3 text-sm flex gap-2 disabled:opacity-50"><RefreshCw size={16}/> Bağlantıyı Kontrol Et</button>
      <button disabled={busy} onClick={()=>void backup()} className="rounded-xl bg-slate-200 dark:bg-slate-800 p-3 text-sm flex gap-2 disabled:opacity-50"><Download size={16}/> Uygulama Verilerini Dışa Aktar</button>
      <button disabled={busy} onClick={()=>void migrate()} className="rounded-xl bg-slate-200 dark:bg-slate-800 p-3 text-sm flex gap-2 disabled:opacity-50"><Upload size={16}/> Eski Tarayıcı Verilerini Aktar</button>
    </div>
    {error&&<p role="alert" className="border border-red-500 rounded-xl p-4 text-red-600">{error}</p>}
    {message&&<p role="status" className="border border-blue-400 rounded-xl p-4">{message}</p>}
    {health&&<><section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"><h2 className="font-bold">Gerçek bağlantı durumu</h2><p>Motor: {health.engine} {health.version}</p><p>Günlük modu: {health.journalMode}</p><p>Yapılandırma / içerik kaydı: {health.stateEntries}</p><p>Tablolar: {health.tables.map(t=>t.name).join(', ')}</p></section>
    <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"><h2 className="font-bold mb-3">Modül kayıtları</h2>{health.records.length?health.records.map(r=><p key={r.collection}>{r.collection}: {r.count}</p>):<p>Henüz ek modül kaydı yok.</p>}</section></>}
    <p className="text-sm text-slate-500">Dil ve görünüm tercihleri ziyaretçi kimliğine bağlı olarak SQLite içinde saklanır. Kimlik çerezi yalnızca rastgele bir tanımlayıcı içerir. Veritabanı hatasında yerel depolamaya geçilmez ve başarılı kayıt mesajı verilmez. Tam yedekleme ve yönetici oluşturma işlemleri sunucu komutlarıyla yapılır.</p>
  </div>;
}
