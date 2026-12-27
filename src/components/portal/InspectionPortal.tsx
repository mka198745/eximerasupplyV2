'use client';

/** Firma yüzü: Sigorta portalıyla ortak görsel düzen; Faz 2 onboarding salt okunur.
 * Admin düzenleme/doğrulama yetkileri firma yüzüne taşınmaz. */
import { InspectionIntelligence } from './InspectionIntelligence';
import { InspectionIntegration } from './InspectionIntegration';
import { InspectionTracking } from './InspectionTracking';
import { InspectionReports } from './InspectionReports';
import { InspectionPhase8Guide } from './InspectionPhase8Guide';
import { InspectionPhase7Guide } from './InspectionPhase7Guide';
import { InspectionQuality } from './InspectionQuality';
import { InspectionFieldOperations } from './InspectionFieldOperations';
import { InspectionWorkOrders } from './InspectionWorkOrders';
import { InspectionQuotes } from './InspectionQuotes';
import { InspectionRequests } from './InspectionRequests';
import { useState, useEffect, useCallback } from 'react';
import { ClipboardCheck, Building2, Bell, LogOut, MapPin, ShieldCheck, BadgeCheck, History, Menu, X, Gauge, FileText, Users, RefreshCw, ArrowRight } from 'lucide-react';
import { apiRequest, clearStoredAuthToken } from '../../utils/databaseState';
import { cn } from '../../utils/cn';

interface InspMe { user: { id: string; username: string; role: string; roleLabel: string }; internal: boolean; companyId: string | null; companyName?: string }
interface CompanyInfo {
  id: string; code: string; name: string; legal_name: string | null; brand_name: string | null;
  country: string | null; city: string | null; address: string | null; website: string | null;
  email: string | null; phone: string | null; contact_person: string | null; tax_no: string | null;
  trade_registry_no: string | null; ops_manager: string | null; tech_manager: string | null;
  reporting_manager: string | null; status: string; statusLabel: string; services: string[]; servicesLabel: string[];
}
interface Notice { id: string; title: string; body: string | null; read_at: string | null; created_at: string }
interface CompanyOverview { company: CompanyInfo; assignedCount: number; workOrderCount: number; notifications: Notice[]; notificationUnread:number }
interface Onboarding {
  regions: { id: string; country: string | null; city: string | null; area_type: string; area_name: string }[];
  certificates: { id: string; cert_no: string | null; issuer: string | null; scope: string | null; valid_until: string | null; verified: number }[];
  capabilities: { service_key: string; verified: number }[];
}
interface PortalUser { id: string; username: string; role: string; roleLabel: string; active: number }
interface AuditEntry { id: string; action: string; actor: string; created_at: string }
type Tab = 'ozet' | 'profil' | 'yetkinlikler' | 'bolgeler' | 'sertifikalar' | 'talepler' | 'kullanicilar' | 'bildirimler' | 'izler' | 'teklifler' | 'isemirleri' | 'saha' | 'kalite' | 'raporlar' | 'takip' | 'gorevler' | 'entegrasyon' | 'zeka';
const TABS: [Tab, string, typeof Building2][] = [
  ['zeka','Karar Zekâsı ve Performans',Gauge], ['ozet', 'Özet', Gauge], ['takip','Operasyon Takibi',Gauge], ['entegrasyon','EXIMERA API Entegrasyonu',FileText], ['gorevler','Görevler',ClipboardCheck], ['profil', 'Firma Profilim', Building2], ['yetkinlikler', 'Yetkinliklerim', ShieldCheck],
  ['bolgeler', 'Hizmet Bölgelerim', MapPin], ['sertifikalar', 'Sertifikalarım', BadgeCheck],
  ['talepler', 'Gözetim Taleplerim', FileText], ['teklifler', 'Tekliflerim', FileText], ['isemirleri', 'İş Emirlerim', ClipboardCheck], ['saha', 'Saha Operasyonlarım', ClipboardCheck], ['kalite','Numune ve Uygunsuzluklar',ClipboardCheck], ['raporlar','Raporlar ve Dokümanlar',FileText], ['kullanicilar', 'Firma Kullanıcıları', Users],
  ['bildirimler', 'Bildirimler', Bell], ['izler', 'Denetim İzleri', History],
];
const AREA_LABELS: Record<string, string> = { country: 'Ülke', city: 'Şehir', port: 'Liman', industrial: 'Sanayi Bölgesi', airport: 'Havalimanı', warehouse_zone: 'Depo Bölgesi' };
const card = 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm';
const btn = 'inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500';
const dt = (s: string | null | undefined) => !s ? '—' : new Date(s).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' });

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">{children}</p>;
}
function Verification({ verified, expired = false }: { verified: boolean; expired?: boolean }) {
  return <span className={cn('inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold', expired ? 'border-rose-200 bg-rose-50 text-rose-700' : verified ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-800')}>
    {expired ? 'Süresi dolmuş' : verified ? 'EXIMERA doğruladı' : 'Beyan · doğrulama bekliyor'}
  </span>;
}

export function InspectionPortal() {
  const [me, setMe] = useState<InspMe | null>(null);
  const [ov, setOv] = useState<CompanyOverview | null>(null);
  const [onboarding, setOnboarding] = useState<Onboarding | null>(null);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [users, setUsers] = useState<PortalUser[]>([]);
  const [tab, setTab] = useState<Tab>('ozet');
  const [fieldOperationId,setFieldOperationId]=useState('');
  const [qualityWorkOrderId,setQualityWorkOrderId]=useState('');
  const [reportWorkOrderId,setReportWorkOrderId]=useState('');
  const [trackingWorkOrderId,setTrackingWorkOrderId]=useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const manager = me?.user.role === 'insp_owner' || me?.user.role === 'insp_admin';

  const load = useCallback(async () => {
    setRefreshing(true); setError('');
    try {
      const m = await apiRequest('/api/inspection/me') as InspMe;
      setMe(m);
      // Önceki tenant verisi başarısız yenilemede ekranda kalmaz.
      setOv(null); setOnboarding(null); setUsers([]); setAudit([]);
      if (!m.internal && m.companyId) {
        const [overview, data, logs, directory] = await Promise.all([
          apiRequest('/api/inspection/company/overview') as Promise<CompanyOverview>,
          apiRequest('/api/inspection/company/onboarding') as Promise<Onboarding>,
          apiRequest('/api/inspection/company/audit') as Promise<{ entries: AuditEntry[] }>,
          ['insp_owner', 'insp_admin'].includes(m.user.role)
            ? apiRequest('/api/inspection/company/users') as Promise<{ entries: PortalUser[] }>
            : Promise.resolve({ entries: [] as PortalUser[] }),
        ]);
        setOv(overview); setOnboarding(data); setAudit(logs.entries); setUsers(directory.entries);
      }
    } catch (e) {
      setOv(null); setOnboarding(null);
      setError(e instanceof Error ? e.message : 'Portal bilgileri alınamadı.');
    } finally { setLoading(false); setRefreshing(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(()=>{let alive=true;const refresh=()=>{void apiRequest('/api/inspection/company/overview').then(r=>{if(alive)setOv(r as CompanyOverview);}).catch(()=>{});};window.addEventListener('inspection-notifications-changed',refresh);return()=>{alive=false;window.removeEventListener('inspection-notifications-changed',refresh);};},[]);
  const logout = async () => {
    try { await apiRequest('/api/storage/logout', { method: 'POST' }); } catch { /* Yerel token yine temizlenir. */ }
    clearStoredAuthToken(); window.location.href = '/giris';
  };
  const switchTab = (next: Tab) => { setTab(next); setMenuOpen(false); };

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-slate-100 text-sm text-slate-500" role="status">Gözetim Portalı yükleniyor…</div>;
  if (!me || me.internal) return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#0B1F3A] via-[#122b52] to-[#0E7C7B]/40 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-xl">
        <ClipboardCheck className="mx-auto h-10 w-10 text-blue-700" />
        <h1 className="mt-2 text-xl font-bold text-slate-900">Gözetim ve Sörvey Portalı</h1>
        <p className="mt-2 text-sm text-slate-500">{me?.internal ? 'Firma yönetimi ve Faz 2 düzenleme işlemleri admin panelindeki Gözetim Portalı modülündedir. Bu yüzey gözetim firmaları içindir.' : 'Firma hesabınızla birleşik giriş ekranından oturum açın. Hesap erişimi EXIMERA onayına tabidir.'}</p>
        {error && <p role="alert" className="mt-3 text-sm text-rose-700">{error}</p>}
        <a href="/giris" className={cn(btn, 'mt-4 bg-blue-700 text-white hover:bg-blue-600')}>Birleşik Giriş Ekranına Git <ArrowRight className="h-4 w-4" /></a>
        {me?.internal && <button className="mt-3 block w-full text-xs text-slate-500 hover:underline" onClick={logout}>Oturumu kapat</button>}
      </div>
    </div>
  );

  const tabs = TABS.filter(([key]) => (key !== 'kullanicilar' || manager) && (key !== 'teklifler' || me.user.role !== 'insp_surveyor'));
  const activeTab = tab === 'kullanicilar' && !manager ? 'ozet' : tab;
  const company = ov?.company;
  const today = new Date().toISOString().slice(0, 10);
  const verifiedCount = onboarding?.certificates.filter(c => c.verified === 1 && (!c.valid_until || c.valid_until >= today)).length ?? 0;
  const nav = (mobile: boolean) => tabs.map(([key, label, Icon]) => (
    <button key={key} aria-current={activeTab === key ? 'page' : undefined} onClick={() => switchTab(key)}
      className={cn('flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold focus-visible:outline-2 focus-visible:outline-blue-500', activeTab === key ? 'bg-blue-700 text-white shadow' : mobile ? 'text-blue-100 hover:bg-white/10' : 'text-slate-600 hover:bg-white hover:shadow-sm')}>
      <Icon className="h-4 w-4 shrink-0" />{label}
      {key==='bildirimler' && !!ov?.notificationUnread && <span aria-hidden="true" className="ml-auto rounded-full bg-blue-100 px-1.5 text-xs text-blue-800">{ov.notificationUnread}</span>}
    </button>
  ));

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-[#0B1F3A] text-white shadow">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <button className="rounded-lg p-2 hover:bg-white/10 md:hidden" aria-label={menuOpen ? 'Menüyü kapat' : 'Menüyü aç'} aria-expanded={menuOpen} aria-controls="inspection-mobile-menu" onClick={() => setMenuOpen(v => !v)}>{menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
            <ClipboardCheck className="hidden h-7 w-7 shrink-0 text-blue-300 sm:block" />
            <div className="min-w-0">
              <h1 className="text-sm font-bold leading-tight">EXIMERA · Gözetim ve Sörvey Portalı</h1>
              <p className="mt-1 break-words text-xs text-blue-200">{me.companyName} — {me.user.roleLabel}</p>
            </div>
          </div>
          <button className={cn(btn, 'shrink-0 bg-white/10 text-white hover:bg-white/20')} onClick={logout}><LogOut className="h-4 w-4" /> Çıkış</button>
        </div>
        {menuOpen && <nav id="inspection-mobile-menu" aria-label="Mobil gözetim menüsü" className="mx-auto max-w-7xl space-y-1 px-4 pb-3 md:hidden">{nav(true)}</nav>}
      </header>
      <div className="mx-auto flex max-w-7xl gap-5 px-4 py-5">
        <aside className="hidden w-56 shrink-0 md:block">
          <nav aria-label="Gözetim portalı menüsü" className="space-y-1">{nav(false)}</nav>
          <p className="mt-4 rounded-lg bg-white/60 p-3 text-[11px] leading-relaxed text-slate-500">Yalnız firmanıza ait kayıtları görürsünüz. Profil, bölge ve sertifika değişiklikleri ile doğrulama işlemleri EXIMERA tarafından yönetilir. Beyanlar doğrulanmış akreditasyon sayılmaz.</p>
        </aside>
        <main id="inspection-content" className="min-w-0 flex-1 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div><p className="text-xs text-slate-500">Gözetim Portalı / Firma Alanı</p><h2 className="mt-1 text-xl font-bold">{tabs.find(([key]) => key === activeTab)?.[1]}</h2></div>
            <button disabled={refreshing} onClick={() => void load()} className={cn(btn, 'border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-50')}><RefreshCw className={cn('h-4 w-4', refreshing && 'animate-spin')} /> Yenile</button>
          </div>
          {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error} Yenile düğmesiyle tekrar deneyebilirsiniz.</div>}
          {refreshing && <p role="status" className="text-sm text-slate-500">Firma bilgileri güncelleniyor…</p>}
          {ov && onboarding && company && <>
            {company.name.startsWith('[TEST ONLY / DEMO]') && <p role="note" className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"><strong>TEST ONLY / DEMO</strong> — Geçici eğitim firması. Bu firmadaki senaryolar gerçek gözetim, ölçüm, laboratuvar, akreditasyon veya onaylı rapor değildir. Gerçek işlerde kullanmayın.</p>}
            {activeTab === 'ozet' && <>
              <button className={card+' text-left'} onClick={()=>switchTab('zeka')}><strong>Faz 11 · Karar Zekâsını Aç</strong><p className="mt-1 text-sm text-slate-600">Firma performansı, operasyon analitiği ve açıklanabilir rapor/belge kontrolleri.</p></button>
              <button className={card+' text-left'} onClick={()=>switchTab('entegrasyon')}><strong>Faz 10 · EXIMERA Entegrasyonunu Aç</strong><p className="mt-1 text-sm text-slate-600">API sözleşmesi, aktarım kuyruğu ve TEST ONLY mock alındıları.</p></button>
              <button className={card+' text-left'} onClick={()=>switchTab('takip')}><strong>Faz 9 · Operasyon Takibini Aç</strong><p className="mt-1 text-sm text-slate-600">Dashboard, zaman çizelgesi, gecikme ve eksik belge uyarıları, bildirimler ve görevler.</p></button>
              <InspectionPhase8Guide onOpen={()=>switchTab('raporlar')} />
              <InspectionPhase7Guide onOpen={()=>switchTab('kalite')} />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
                {([
                  ['Atanan Talep', ov.assignedCount, 'talepler'], ['İş Emri', ov.workOrderCount, 'isemirleri'], ['Hizmet Bölgesi', onboarding.regions.length, 'bolgeler'],
                  ['Geçerli / Doğrulanmış Belge', verifiedCount, 'sertifikalar'], ['Beyan Edilen Hizmet', company.services.length, 'yetkinlikler'],
                ] as [string, number, Tab][]).map(([label, value, target]) => <button key={target} onClick={() => switchTab(target)} className={cn(card, 'text-left hover:border-blue-300 focus-visible:outline-blue-500')}><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold">{value}</p><span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-blue-700">Detayları gör <ArrowRight className="h-3 w-3" /></span></button>)}
              </div>
              <div className={card}><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-bold">{company.name}</p><p className="mt-1 text-sm text-slate-500">{company.code} · {company.country || '—'} / {company.city || '—'}</p></div><span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">{company.statusLabel}</span></div></div>
              <div className={card}><h3 className="font-bold">Firma kayıtlarınız artık ayrı sekmelerde</h3><p className="mt-2 text-sm leading-relaxed text-slate-500">Faz 2 kapsamında kaydedilen profil, hizmet bölgeleri, sertifikalar ve yetkinlikler sol menüden görüntülenebilir. Düzenleme ve doğrulama EXIMERA yönetimindedir. Yeni kayıt yoksa ilgili sekme boş durumu gösterir.</p></div>
            </>}
            {activeTab === 'profil' && <section className={card}>
              <h3 className="font-bold">{company.name}</h3><p className="mt-1 text-xs text-slate-500">Firma durumu: {company.statusLabel} · Kod: {company.code}</p>
              <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {([
                  ['Yasal ad', company.legal_name], ['Marka adı', company.brand_name], ['Ülke', company.country], ['Şehir', company.city],
                  ['Adres', company.address], ['Web sitesi', company.website], ['Kurumsal e-posta', company.email], ['Telefon', company.phone],
                  ['Yetkili kişi', company.contact_person], ['Vergi numarası', company.tax_no], ['Ticaret sicil numarası', company.trade_registry_no],
                  ['Operasyon yöneticisi', company.ops_manager], ['Teknik yönetici', company.tech_manager], ['Raporlama yöneticisi', company.reporting_manager],
                ] as [string, string | null][]).map(([label, value]) => <div key={label}><dt className="text-xs font-semibold text-slate-500">{label}</dt><dd className="mt-1 break-words text-sm">{value || '—'}</dd></div>)}
              </dl><p className="mt-5 border-t border-slate-100 pt-3 text-xs text-slate-500">Bilgi güncellemesi için EXIMERA yetkilinizle iletişime geçin.</p>
            </section>}
            {activeTab === 'yetkinlikler' && <section className={card}>
              <p className="mb-4 text-sm text-slate-500">Hizmet beyanları ile EXIMERA doğrulaması ayrı gösterilir. Yetkinlik doğrulaması bir akreditasyon belgesi yerine geçmez.</p>
              {company.services.length ? <ul className="divide-y divide-slate-100">{company.services.map((key, index) => <li key={key} className="flex flex-wrap items-center justify-between gap-2 py-3"><span className="text-sm font-semibold">{company.servicesLabel[index] || key}</span><Verification verified={onboarding.capabilities.some(c => c.service_key === key && c.verified === 1)} /></li>)}</ul> : <Empty>Henüz hizmet alanı beyanı kaydedilmemiş.</Empty>}
            </section>}
            {activeTab === 'bolgeler' && <section className={card}>
              <p className="mb-4 text-sm text-slate-500">EXIMERA tarafından firma kaydınıza eklenen hizmet bölgeleri.</p>
              {onboarding.regions.length ? <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">{onboarding.regions.map(r => <li key={r.id} className="rounded-lg border border-slate-200 p-4"><p className="flex items-start gap-2 font-semibold"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />{r.area_name}</p><p className="mt-2 text-xs text-slate-500">{AREA_LABELS[r.area_type] || r.area_type} · {r.country || '—'} / {r.city || '—'}</p></li>)}</ul> : <Empty>Henüz hizmet bölgesi kaydedilmemiş. Bölge eklemek için EXIMERA ile iletişime geçin.</Empty>}
            </section>}
            {activeTab === 'sertifikalar' && <section className={card}>
              <p className="mb-4 text-sm text-slate-500">Doğrulanmamış kayıtlar yalnız firma beyanıdır. Süresi dolmuş belgeler güncel akreditasyon olarak değerlendirilmez.</p>
              {onboarding.certificates.length ? <ul className="space-y-3">{onboarding.certificates.map(c => <li key={c.id} className="rounded-lg border border-slate-200 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-semibold">{c.issuer || 'Düzenleyen kuruluş belirtilmemiş'}</h3><Verification verified={c.verified === 1} expired={!!c.valid_until && c.valid_until < today} /></div><dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2"><div><dt className="text-xs text-slate-500">Belge numarası</dt><dd className="break-words">{c.cert_no || '—'}</dd></div><div><dt className="text-xs text-slate-500">Geçerlilik sonu</dt><dd>{c.valid_until || 'Belirtilmemiş'}</dd></div><div className="sm:col-span-2"><dt className="text-xs text-slate-500">Kapsam</dt><dd className="break-words">{c.scope || '—'}</dd></div></dl></li>)}</ul> : <Empty>Henüz sertifika veya akreditasyon kaydı yok. Doğrulama EXIMERA tarafından yapılır.</Empty>}
            </section>}
            {activeTab === 'talepler' && <InspectionRequests />}
            {activeTab === 'raporlar' && <InspectionReports role={me.user.role} initialWorkOrderId={reportWorkOrderId} onWorkOrders={()=>switchTab('isemirleri')} onQuality={id=>{setQualityWorkOrderId(id);switchTab('kalite');}} />}
            {activeTab === 'kalite' && <InspectionQuality onFieldOperation={id=>{setFieldOperationId(id);switchTab('saha');}} role={me.user.role} userId={me.user.id} initialWorkOrderId={qualityWorkOrderId} onWorkOrders={()=>switchTab('isemirleri')} />}
            {activeTab === 'saha' && <InspectionFieldOperations role={me.user.role} initialOperationId={fieldOperationId} onWorkOrders={()=>switchTab('isemirleri')} />}
            {activeTab === 'isemirleri' && <InspectionWorkOrders initialWorkOrderId={trackingWorkOrderId} onReports={id=>{setReportWorkOrderId(id);switchTab('raporlar');}} role={me.user.role} onQualityWorkOrder={id=>{setQualityWorkOrderId(id);switchTab('kalite');}} onFieldOperation={id=>{setFieldOperationId(id);switchTab('saha');}} />}
            {activeTab === 'teklifler' && me.user.role !== 'insp_surveyor' && <InspectionQuotes role={me.user.role} onWorkOrders={()=>switchTab('isemirleri')} />}
            {activeTab === 'kullanicilar' && manager && <section className={card}>
              <p className="mb-4 text-sm text-slate-500">Yalnız firmanıza bağlı portal kullanıcıları. Kullanıcı oluşturma, erişim değişikliği ve parola sıfırlama EXIMERA tarafından yönetilir.</p>
              {users.length ? <ul className="divide-y divide-slate-100">{users.map(u => <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><div><p className="text-sm font-semibold">{u.username}</p><p className="mt-1 text-xs text-slate-500">{u.roleLabel}</p></div><span className={cn('rounded-full px-2 py-1 text-xs font-semibold', u.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500')}>{u.active ? 'Erişim açık' : 'Erişim kapalı'}</span></li>)}</ul> : <Empty>Firma kullanıcı kaydı bulunamadı.</Empty>}
            </section>}
            {activeTab==='zeka' && <InspectionIntelligence onNavigate={(target,id)=>{if(target==='raporlar'){setReportWorkOrderId(id);switchTab('raporlar');}else if(target==='kalite'){setQualityWorkOrderId(id);switchTab('kalite');}else if(target==='gorevler')switchTab('gorevler');else {setTrackingWorkOrderId(id);switchTab('isemirleri');}}} />}
            {activeTab==='entegrasyon' && <InspectionIntegration role={me.user.role} onRequest={()=>switchTab('talepler')} />}
            {['takip','gorevler','bildirimler'].includes(activeTab) && <InspectionTracking role={me.user.role} userId={me.user.id} initialView={activeTab==='gorevler'?'tasks':activeTab==='bildirimler'?'notifications':'dashboard'} onNavigate={(target,id)=>{if(target==='raporlar'){setReportWorkOrderId(id);switchTab('raporlar');}else if(target==='kalite'){setQualityWorkOrderId(id);switchTab('kalite');}else if(target==='gorevler')switchTab('gorevler');else {setTrackingWorkOrderId(id);switchTab('isemirleri');}}} />}
            {activeTab === 'izler' && <section className={card}>
              {audit.length ? <ul className="divide-y divide-slate-100">{audit.map(a => <li key={a.id} className="py-3"><p className="break-words text-sm font-semibold">{a.action}</p><p className="mt-1 text-xs text-slate-500">{a.actor} · {dt(a.created_at)}</p></li>)}</ul> : <Empty>Firmanıza ait denetim izi yok.</Empty>}
            </section>}
          </>}
        </main>
      </div>
    </div>
  );
}
