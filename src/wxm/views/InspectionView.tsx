import { InspectionIntelligence } from '../../components/portal/InspectionIntelligence';
import { InspectionIntegration } from '../../components/portal/InspectionIntegration';
import { InspectionTracking } from '../../components/portal/InspectionTracking';
/**
 * Gözetim Portalı — EXIMERA Admin görünümü (v61.14, FAZ 2 — Onboarding tamamlama)
 *
 * Master §24.2 modülü: bağımsız eximera-inspection.db'yi /api/inspection/* üzerinden
 * yönetir (DB'ye doğrudan sorgu yok). Sekmeler: Özet · Firmalar · Kullanıcılar ·
 * Denetim İzleri · Ayarlar.
 * FAZ 2 ekleri: firma düzenleme, hizmet bölgesi ekle/sil (§5.3), sertifika ekle/sil +
 * doğrulama (§5.4), yetkinlik doğrulama bayrakları (§5.2), firma listesi seçim filtreleri
 * (§8.1 zemini: hizmet/ülke/doğrulanmış sertifika), kullanıcı parolası sıfırlama,
 * self-service başvuru anahtarı (§5 — varsayılan KAPALI, otomatik onay YASAK).
 * Talepler/teklifler/iş emirleri/operasyon/rapor sekmeleri Faz 3+ ile eklenir.
 */
import { InspectionReports } from '../../components/portal/InspectionReports';
import { InspectionPhase8Guide } from '../../components/portal/InspectionPhase8Guide';
import { InspectionPhase7Guide } from '../../components/portal/InspectionPhase7Guide';
import { InspectionQuality } from '../../components/portal/InspectionQuality';
import { InspectionFieldOperations } from '../../components/portal/InspectionFieldOperations';
import { InspectionWorkOrders } from '../../components/portal/InspectionWorkOrders';
import { InspectionQuotes } from '../../components/portal/InspectionQuotes';
import { InspectionRequests } from '../../components/portal/InspectionRequests';
import { useState, useEffect, useCallback } from 'react';
import {
  ClipboardCheck, Building2, Users, History, Settings, Plus, RefreshCw,
  Check, X, BadgeCheck, Trash2, MapPin, KeyRound, ToggleLeft,
} from 'lucide-react';
import { apiRequest } from '../../utils/databaseState';

type Tab = 'ozet' | 'firmalar' | 'kullanicilar' | 'izler' | 'ayarlar' | 'talepler' | 'teklifler' | 'isemirleri' | 'saha' | 'kalite' | 'raporlar' | 'takip' | 'gorevler' | 'bildirimler' | 'entegrasyon' | 'zeka';
const TABS: [Tab, string, typeof Building2][] = [
  ['zeka','Karar Zekâsı ve Performans',ClipboardCheck], ['ozet', 'Özet', ClipboardCheck], ['takip','Operasyon Takibi',ClipboardCheck], ['entegrasyon','EXIMERA API Entegrasyonu',ClipboardCheck], ['gorevler','Görevler',ClipboardCheck], ['bildirimler','Bildirimler',ClipboardCheck], ['talepler', 'Gözetim Talepleri', ClipboardCheck], ['teklifler', 'Teklif Karşılaştırma', ClipboardCheck], ['isemirleri', 'İş Emirleri', ClipboardCheck], ['saha', 'Saha Operasyonları', ClipboardCheck], ['kalite','Numune ve Uygunsuzluklar',ClipboardCheck], ['raporlar','Raporlar ve Dokümanlar',ClipboardCheck], ['firmalar', 'Firmalar', Building2], ['kullanicilar', 'Kullanıcılar', Users],
  ['izler', 'Denetim İzleri', History], ['ayarlar', 'Ayarlar', Settings],
];

interface CompanyRow {
  id: string; code: string; name: string; legal_name: string | null; country: string | null; city: string | null;
  email: string | null; phone: string | null; contact_person: string | null; status: string; statusLabel: string;
  servicesLabel: string[]; services: string[]; active: number; created_at: string;
  address: string | null; website: string | null; tax_no: string | null; trade_registry_no: string | null;
  notes: string | null; status_note: string | null;
}
interface Overview {
  companies: { total: number; approved: number; byStatus: Record<string, number> }; usersTotal: number;
  requests: { total: number }; workOrders: { total: number }; reports: { total: number };
  auditRecent: { id: string; action: string; company_name: string | null; actor: string; created_at: string }[];
  smtp: boolean; selfRegistration: string;
}
interface CompanyDetail {
  company: CompanyRow & { ops_manager: string | null; tech_manager: string | null; reporting_manager: string | null; founded_at: string | null };
  regions: { id: string; country: string | null; city: string | null; area_type: string; area_name: string }[];
  certificates: { id: string; cert_no: string | null; issuer: string | null; scope: string | null; valid_until: string | null; verified: number; notes: string | null }[];
  capabilities: { id: string; service_key: string; verified: number; note: string | null }[];
  users: { id: string; username: string; email: string | null; role: string; active: number; created_at: string }[];
}
interface AuditRow { id: string; action: string; company_name: string | null; actor: string; payload: string; created_at: string }

const ROLE_OPTIONS: [string, string][] = [
  ['insp_owner', 'Firma Kurucusu'], ['insp_admin', 'Firma Yöneticisi'], ['insp_surveyor', 'Gözetmen / Sörveyör'], ['insp_readonly', 'Salt Okunur'],
];
const STATUS_CHIPS: [string, string][] = [
  ['draft', 'bg-slate-100 text-slate-600 border-slate-200'], ['submitted', 'bg-blue-50 text-blue-700 border-blue-200'],
  ['under_review', 'bg-blue-50 text-blue-700 border-blue-200'], ['approved', 'bg-emerald-50 text-emerald-700 border-emerald-200'],
  ['additional_info_required', 'bg-amber-50 text-amber-700 border-amber-200'], ['rejected', 'bg-red-50 text-red-700 border-red-200'],
  ['suspended', 'bg-rose-50 text-rose-700 border-rose-200'], ['expired', 'bg-slate-100 text-slate-500 border-slate-200'],
];
const AREA_TYPES: [string, string][] = [
  ['country', 'Ülke'], ['city', 'Şehir'], ['port', 'Liman'], ['industrial', 'Sanayi Bölgesi'],
  ['airport', 'Havalimanı'], ['warehouse_zone', 'Depo Bölgesi'],
];
const chipCls = (st: string) => STATUS_CHIPS.find(([k]) => k === st)?.[1] || 'bg-slate-100 text-slate-600 border-slate-200';
const dt = (s: string | null | undefined) => !s ? '—' : new Date(s).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' });
const SERVICE_CATALOG: [string, string][] = [
  ['psi', 'Pre-Shipment Inspection (PSI)'], ['loading', 'Loading Supervision'], ['unloading', 'Unloading Supervision'],
  ['quality', 'Quality Inspection'], ['quantity', 'Quantity Inspection'], ['weight', 'Weight Inspection'],
  ['sampling', 'Sampling'], ['lab_coordination', 'Laboratory Coordination'], ['container', 'Container Inspection'],
  ['stuffing', 'Container Stuffing Supervision'], ['sealing', 'Sealing Supervision'], ['factory', 'Factory Inspection'],
  ['production_monitoring', 'Production Monitoring'], ['warehouse', 'Warehouse Inspection'], ['draft_survey', 'Draft Survey'],
  ['damage_survey', 'Damage Survey'], ['project_cargo', 'Project Cargo Inspection'], ['agri', 'Agricultural Commodity Inspection'],
  ['steel', 'Steel Inspection'], ['chemical', 'Chemical Inspection'], ['mineral', 'Mineral Inspection'],
  ['food', 'Food Commodity Inspection'], ['other', 'Other'],
];
const serviceLabel = (k: string) => SERVICE_CATALOG.find(([x]) => x === k)?.[1] || k;

export function InspectionView({ initialTab, onTabChange }: { initialTab?: string; onTabChange?: (t: string) => void } = {}) {
  const [tab, setTab] = useState<Tab>('ozet');
  const [fieldOperationId,setFieldOperationId]=useState('');
  const [qualityWorkOrderId,setQualityWorkOrderId]=useState('');
  const [reportWorkOrderId,setReportWorkOrderId]=useState('');
  const [trackingWorkOrderId,setTrackingWorkOrderId]=useState('');
  const switchTab = (t: Tab) => { setTab(t); onTabChange?.(t); };
  useEffect(() => {
    if (initialTab && ['ozet', 'firmalar', 'kullanicilar', 'izler', 'ayarlar', 'talepler', 'teklifler', 'isemirleri', 'saha', 'kalite', 'raporlar', 'takip', 'gorevler', 'bildirimler', 'entegrasyon', 'zeka'].includes(initialTab)) setTab(initialTab as Tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab]);

  const [flash, setFlash] = useState<{ text: string; kind: 'ok' | 'err' } | null>(null);
  const [ov, setOv] = useState<Overview | null>(null);
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [svcFilter, setSvcFilter] = useState('');
  const [ctryFilter, setCtryFilter] = useState('');
  const [verFilter, setVerFilter] = useState(false);
  const [detail, setDetail] = useState<CompanyDetail | null>(null);
  const [auditRows, setAuditRows] = useState<AuditRow[]>([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditPage, setAuditPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [settings, setSettings] = useState<{ key: string; value: string }[]>([]);
  const [userCompany, setUserCompany] = useState<string>('');
  const [resetPw, setResetPw] = useState<{ userId: string | null; value: string }>({ userId: null, value: '' });

  const emptyForm = () => ({
    name: '', legal_name: '', brand_name: '', country: '', city: '', address: '', website: '', email: '', phone: '',
    contact_person: '', tax_no: '', trade_registry_no: '', notes: '', services: [] as string[],
  });
  const [form, setForm] = useState(emptyForm());
  const [userForm, setUserForm] = useState({ username: '', email: '', password: '', role: 'insp_admin' });
  const [regionForm, setRegionForm] = useState({ country: '', city: '', area_type: 'port', area_name: '' });
  const [certForm, setCertForm] = useState({ cert_no: '', issuer: '', scope: '', valid_until: '' });

  const load = useCallback(async () => {
    try {
      setOv(await apiRequest('/api/inspection/admin/overview') as unknown as Overview);
    } catch (e) { setFlash({ text: e instanceof Error ? e.message : 'Özet alınamadı.', kind: 'err' }); }
  }, []);
  const loadCompanies = useCallback(async (f?: { svc?: string; ctry?: string; ver?: boolean }) => {
    try {
      const svc = f?.svc ?? svcFilter, ctry = f?.ctry ?? ctryFilter, ver = f?.ver ?? verFilter;
      const r = await apiRequest(`/api/inspection/admin/companies?page=1&pageSize=50&q=${encodeURIComponent(q)}${statusFilter ? `&status=${statusFilter}` : ''}${svc ? `&service=${svc}` : ''}${ctry ? `&country=${encodeURIComponent(ctry)}` : ''}${ver ? '&verified=1' : ''}`) as unknown as { entries: CompanyRow[] };
      setCompanies(r.entries);
    } catch (e) { setFlash({ text: e instanceof Error ? e.message : 'Firmalar alınamadı.', kind: 'err' }); }
  }, [q, statusFilter, svcFilter, ctryFilter, verFilter]);
  const loadAudit = useCallback(async (page = auditPage) => {
    try {
      const r = await apiRequest(`/api/inspection/admin/audit?page=${page}&pageSize=20`) as unknown as { entries: AuditRow[]; total: number };
      setAuditRows(r.entries); setAuditTotal(r.total);
    } catch (e) { setFlash({ text: e instanceof Error ? e.message : 'İzler alınamadı.', kind: 'err' }); }
  }, [auditPage]);
  const loadSettings = useCallback(async () => {
    try {
      const r = await apiRequest('/api/inspection/admin/settings') as unknown as { entries: { key: string; value: string }[] };
      setSettings(r.entries);
    } catch { /* sessiz */ }
  }, []);
  const openDetail = useCallback(async (id: string) => {
    try { setDetail(await apiRequest(`/api/inspection/admin/companies/${id}`) as unknown as CompanyDetail); }
    catch (e) { setFlash({ text: e instanceof Error ? e.message : 'Detay alınamadı.', kind: 'err' }); }
  }, []);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => { void loadCompanies(); }, [loadCompanies]);
  useEffect(() => { if (tab === 'izler') void loadAudit(); }, [tab, loadAudit]);
  useEffect(() => { if (tab === 'ayarlar') void loadSettings(); }, [tab, loadSettings]);
  useEffect(() => {
    if (tab === 'kullanicilar' && !userCompany && companies.length > 0) setUserCompany(companies[0].id);
  }, [tab, companies, userCompany]);

  const act = async (fn: () => Promise<void>, okText: string) => {
    try { await fn(); setFlash({ text: okText, kind: 'ok' }); await load(); await loadCompanies(); }
    catch (e) { setFlash({ text: e instanceof Error ? e.message : 'İşlem başarısız.', kind: 'err' }); }
  };

  const startEdit = (c: CompanyRow) => {
    setEditingId(c.id);
    setForm({
      name: c.name || '', legal_name: c.legal_name || '', brand_name: '', country: c.country || '', city: c.city || '',
      address: c.address || '', website: c.website || '', email: c.email || '', phone: c.phone || '',
      contact_person: c.contact_person || '', tax_no: c.tax_no || '', trade_registry_no: c.trade_registry_no || '',
      notes: c.notes || '', services: Array.isArray(c.services) ? c.services : [],
    });
    setShowForm(true);
    void openDetail(c.id);
  };
  const submitCompany = () => act(async () => {
    if (editingId) await apiRequest(`/api/inspection/admin/companies/${editingId}`, { method: 'PATCH', body: JSON.stringify(form) });
    else await apiRequest('/api/inspection/admin/companies', { method: 'POST', body: JSON.stringify(form) });
    setShowForm(false); setForm(emptyForm()); setEditingId(null);
  }, editingId ? 'Firma güncellendi.' : 'Gözetim firması taslak olarak kaydedildi.');

  const setStatus = (c: CompanyRow, to: string) => act(async () => {
    await apiRequest(`/api/inspection/admin/companies/${c.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: to }) });
    if (detail?.company.id === c.id) await openDetail(c.id);
  }, `${c.name}: durum güncellendi.`);

  const addRegion = () => act(async () => {
    if (!detail) return;
    await apiRequest(`/api/inspection/admin/companies/${detail.company.id}/regions`, { method: 'POST', body: JSON.stringify(regionForm) });
    setRegionForm({ country: '', city: '', area_type: 'port', area_name: '' });
    await openDetail(detail.company.id);
  }, 'Hizmet bölgesi eklendi.');

  const removeRegion = (r: { id: string; area_name: string }) => act(async () => {
    await apiRequest(`/api/inspection/admin/company-regions/${r.id}`, { method: 'DELETE' });
    if (detail) await openDetail(detail.company.id);
  }, `Bölge silindi: ${r.area_name}`);

  const addCert = () => act(async () => {
    if (!detail) return;
    await apiRequest(`/api/inspection/admin/companies/${detail.company.id}/certificates`, { method: 'POST', body: JSON.stringify(certForm) });
    setCertForm({ cert_no: '', issuer: '', scope: '', valid_until: '' });
    await openDetail(detail.company.id);
  }, 'Sertifika kaydı eklendi (doğrulama bekliyor).');

  const removeCert = (c: { id: string; issuer: string | null }) => act(async () => {
    await apiRequest(`/api/inspection/admin/company-certificates/${c.id}`, { method: 'DELETE' });
    if (detail) await openDetail(detail.company.id);
  }, 'Sertifika kaydı silindi.');

  const verifyCert = (cert: { id: string; verified: number; issuer: string | null }) => act(async () => {
    await apiRequest(`/api/inspection/admin/certificates/${cert.id}`, { method: 'PATCH', body: JSON.stringify({ verified: cert.verified ? 0 : 1 }) });
    if (detail) await openDetail(detail.company.id);
  }, 'Sertifika doğrulama durumu güncellendi.');

  const verifyCapability = (svcKey: string, verified: boolean) => act(async () => {
    if (!detail) return;
    await apiRequest(`/api/inspection/admin/companies/${detail.company.id}/capabilities`, { method: 'PATCH', body: JSON.stringify({ service_key: svcKey, verified }) });
    await openDetail(detail.company.id);
  }, 'Yetkinlik doğrulama bayrağı güncellendi.');

  const createUser = () => act(async () => {
    await apiRequest(`/api/inspection/admin/companies/${userCompany}/users`, { method: 'POST', body: JSON.stringify(userForm) });
    setUserForm({ username: '', email: '', password: '', role: 'insp_admin' });
    if (detail?.company.id === userCompany) await openDetail(userCompany);
  }, 'Portal kullanıcısı oluşturuldu.');

  const toggleUser = (u: { id: string; active: number; username: string }) => act(async () => {
    await apiRequest(`/api/inspection/admin/company-users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ active: u.active ? 0 : 1 }) });
    if (detail) await openDetail(detail.company.id);
  }, `${u.username}: erişim ${u.active ? 'kapatıldı' : 'açıldı'}.`);

  const resetPassword = (u: { id: string; username: string }) => act(async () => {
    await apiRequest(`/api/inspection/admin/company-users/${u.id}/password`, { method: 'POST', body: JSON.stringify({ password: resetPw.value }) });
    setResetPw({ userId: null, value: '' });
    if (detail) await openDetail(detail.company.id);
  }, `${u.username}: parola sıfırlandı (tüm oturumları kapandı).`);

  const saveSetting = (key: string, value: string) => act(async () => {
    await apiRequest('/api/inspection/admin/settings', { method: 'PUT', body: JSON.stringify({ key, value }) });
    await loadSettings();
  }, 'Ayar kaydedildi.');

  const selfRegOn = (settings.find(s => s.key === 'onboarding.self_registration')?.value || ov?.selfRegistration || 'off') === 'on';

  return (
    <div className="space-y-5 select-none">
      {/* Başlık */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900"><ClipboardCheck className="h-6 w-6 text-blue-700" /> Gözetim ve Sörvey Yönetimi</h2>
          <p className="text-sm text-slate-500">Talep → teklif → iş emri → saha → numune / CoC / laboratuvar → uygunsuzluk / faaliyet → rapor / PDF / onay → operasyon takibi → EXIMERA API → karar zekâsı · Faz 11</p>
        </div>
        <button className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold hover:bg-slate-50" onClick={() => void load()}><RefreshCw className="h-4 w-4" /> Yenile</button>
      </div>

      {flash && <div className={`rounded-lg border px-4 py-2 text-sm ${flash.kind === 'ok' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-800'}`}>{flash.text}</div>}

      {/* Özet */}
      {tab === 'ozet' && ov && (
        <div className="space-y-4">
          <button className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-left" onClick={()=>switchTab('zeka')}><strong>Faz 11 · Karar Zekâsını Aç</strong><p className="mt-1 text-sm">Firma performansı, operasyon analitiği ve açıklanabilir rapor/belge kontrolleri.</p></button>
          <button className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-left" onClick={()=>switchTab('entegrasyon')}><strong>Faz 10 · EXIMERA Entegrasyonunu Aç</strong><p className="mt-1 text-sm">API sözleşmesi, aktarım kuyruğu ve TEST ONLY mock alındıları.</p></button>
          <button className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-left" onClick={()=>switchTab('takip')}><strong>Faz 9 · Operasyon Takibini Aç</strong><p className="mt-1 text-sm">Dashboard, zaman çizelgesi, gecikme/belge uyarıları, bildirimler ve görevler.</p></button>
          <InspectionPhase8Guide onOpen={()=>switchTab('raporlar')} />
          <InspectionPhase7Guide onOpen={()=>switchTab('kalite')} />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {([
              ['Gözetim Firması', ov.companies.total, `onaylı ${ov.companies.approved}`],
              ['Portal Kullanıcısı', ov.usersTotal, 'insp_* rolleri'],
              ['Gözetim Talebi', ov.requests.total, 'Taslak / gönderilmiş talepler'],
              ['İş Emri / Rapor', ov.workOrders.total + ov.reports.total, `wo ${ov.workOrders.total} · rapor ${ov.reports.total}`],
            ] as [string, number, string][]).map(([label, v, sub]) => (
              <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-medium text-slate-500">{label}</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">{v}</p>
                <p className="text-xs text-slate-400">{sub}</p>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-700">Self-service başvuru kabulü (master §5)</p>
                <p className="text-xs text-slate-400">{selfRegOn ? 'AÇIK — firmalar /api/inspection/register ile başvurur; kayıt OTOMATİK ONAYLANMAZ (submitted).' : 'KAPALI — firmalar yalnız EXIMERA iç birimi tarafından eklenir.'}</p>
              </div>
              <button
                onClick={() => saveSetting('onboarding.self_registration', selfRegOn ? 'off' : 'on')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-bold ${selfRegOn ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'}`}
              >
                <ToggleLeft className="h-4 w-4" /> {selfRegOn ? 'Açık — kapat' : 'Kapalı — aç'}
              </button>
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="mb-2 text-sm font-semibold text-slate-700">Firma durum dağılımı</p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(ov.companies.byStatus).length === 0 && <p className="text-sm text-slate-400">Firma kaydı yok — "Firmalar" sekmesinden ekleyin.</p>}
              {Object.entries(ov.companies.byStatus).map(([st, c]) => (
                <span key={st} className={`text-xs font-bold px-2.5 py-1 rounded-full border ${chipCls(st)}`}>{st}: {c}</span>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="mb-2 text-sm font-semibold text-slate-700">Son denetim izleri</p>
            {ov.auditRecent.length === 0 ? <p className="text-sm text-slate-400">Kayıt yok.</p> : (
              <ul className="space-y-1.5">
                {ov.auditRecent.map(a => (
                  <li key={a.id} className="text-xs text-slate-600"><span className="font-bold text-slate-800">{a.action}</span> · {a.company_name || '—'} · {a.actor} · {dt(a.created_at)}</li>
                ))}
              </ul>
            )}
          </div>
          <p className="text-xs text-slate-400">Numune/laboratuvar ve uygunsuzluklar ilgili sekmededir. Rapor/PDF/revizyon ve EXIMERA onayı Raporlar ve Dokümanlar sekmesindedir; performans sonraki fazdadır (master §28 faz planı).</p>
        </div>
      )}

      {tab === 'talepler' && <InspectionRequests internal onChanged={() => { void load(); }} />}
      {tab==='zeka' && <InspectionIntelligence internal onNavigate={(target,id)=>{if(target==='raporlar'){setReportWorkOrderId(id);switchTab('raporlar');}else if(target==='kalite'){setQualityWorkOrderId(id);switchTab('kalite');}else if(target==='gorevler')switchTab('gorevler');else {setTrackingWorkOrderId(id);switchTab('isemirleri');}}} />}
      {tab==='entegrasyon' && <InspectionIntegration internal onRequest={()=>switchTab('talepler')} />}
      {['takip','gorevler','bildirimler'].includes(tab) && <InspectionTracking internal initialView={tab==='gorevler'?'tasks':tab==='bildirimler'?'notifications':'dashboard'} onNavigate={(target,id)=>{if(target==='raporlar'){setReportWorkOrderId(id);switchTab('raporlar');}else if(target==='kalite'){setQualityWorkOrderId(id);switchTab('kalite');}else if(target==='gorevler')switchTab('gorevler');else {setTrackingWorkOrderId(id);switchTab('isemirleri');}}} />}
      {tab === 'raporlar' && <InspectionReports internal initialWorkOrderId={reportWorkOrderId} onWorkOrders={()=>switchTab('isemirleri')} onQuality={id=>{setQualityWorkOrderId(id);switchTab('kalite');}} />}
      {tab === 'kalite' && <InspectionQuality onFieldOperation={id=>{setFieldOperationId(id);switchTab('saha');}} internal initialWorkOrderId={qualityWorkOrderId} onWorkOrders={()=>switchTab('isemirleri')} />}
      {tab === 'saha' && <InspectionFieldOperations internal initialOperationId={fieldOperationId} onWorkOrders={()=>switchTab('isemirleri')} />}
      {tab === 'isemirleri' && <InspectionWorkOrders initialWorkOrderId={trackingWorkOrderId} onReports={id=>{setReportWorkOrderId(id);switchTab('raporlar');}} internal onQualityWorkOrder={id=>{setQualityWorkOrderId(id);switchTab('kalite');}} onFieldOperation={id=>{setFieldOperationId(id);switchTab('saha');}} />}
      {tab === 'teklifler' && <InspectionQuotes internal onWorkOrders={()=>switchTab('isemirleri')} />}

      {/* Firmalar */}
      {tab === 'firmalar' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 items-center">
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Firma ara (ad/e-posta/kod)" className="rounded-lg border border-slate-300 px-3 py-2 text-sm w-56" />
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="">Tüm durumlar</option>
              {STATUS_CHIPS.map(([k, l]) => <option key={k} value={k}>{k}</option>)}
            </select>
            <select value={svcFilter} onChange={e => setSvcFilter(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm max-w-56" title="master §8.1 — hizmet türü filtresi">
              <option value="">Hizmet (tümü)</option>
              {SERVICE_CATALOG.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            <input value={ctryFilter} onChange={e => setCtryFilter(e.target.value)} placeholder="Ülke" className="rounded-lg border border-slate-300 px-3 py-2 text-sm w-28" />
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
              <input type="checkbox" checked={verFilter} onChange={e => setVerFilter(e.target.checked)} /> Doğrulanmış sertifika
            </label>
            <button onClick={() => void loadCompanies()} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50">Filtrele</button>
            <button onClick={() => { setSvcFilter(''); setCtryFilter(''); setVerFilter(false); setStatusFilter(''); setQ(''); }} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50">Temizle</button>
            <div className="flex-1" />
            <button onClick={() => { setEditingId(null); setForm(emptyForm()); setShowForm(s => !s); }} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-600"><Plus className="h-4 w-4" /> Yeni Gözetim Firması</button>
          </div>

          {showForm && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
              <p className="text-sm font-bold text-slate-800">{editingId ? `Firmayı düzenle — ${form.name || ''}` : 'Yeni gözetim firması (taslak)'}</p>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {([['name', 'Ticari unvan *'], ['legal_name', 'Yasal ad'], ['brand_name', 'Marka adı'], ['country', 'Ülke'], ['city', 'Şehir'], ['email', 'Kurumsal e-posta'], ['phone', 'Telefon'], ['contact_person', 'Yetkili kişi'], ['tax_no', 'Vergi no'], ['trade_registry_no', 'Ticaret sicil no'], ['website', 'Web sitesi'], ['address', 'Adres']] as [keyof typeof form, string][]).map(([k, label]) => (
                  <label key={k} className="text-xs font-semibold text-slate-600 space-y-1">
                    <span>{label}</span>
                    <input value={String(form[k])} onChange={e => setForm(f => ({ ...f, [k]: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  </label>
                ))}
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-600 mb-1">Hizmet alanları (master §5.2)</p>
                <div className="flex flex-wrap gap-1.5">
                  {SERVICE_CATALOG.map(([k, label]) => {
                    const on = form.services.includes(k);
                    return (
                      <button key={k} type="button" onClick={() => setForm(f => ({ ...f, services: on ? f.services.filter(x => x !== k) : [...f.services, k] }))}
                        className={`text-[11px] font-bold px-2 py-1 rounded-lg border transition-colors ${on ? 'bg-blue-700 text-white border-blue-700' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}`}>{label}</button>
                    );
                  })}
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={submitCompany} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-500"><Check className="h-4 w-4" /> {editingId ? 'Güncelle' : 'Kaydet (taslak)'}</button>
                <button onClick={() => { setShowForm(false); setEditingId(null); setForm(emptyForm()); }} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold">Vazgeç</button>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-400">
                <th className="px-4 py-2.5">Kod</th><th className="px-4 py-2.5">Firma</th><th className="px-4 py-2.5">Ülke / Şehir</th>
                <th className="px-4 py-2.5">Hizmetler</th><th className="px-4 py-2.5">Durum</th><th className="px-4 py-2.5">İşlem</th>
              </tr></thead>
              <tbody>
                {companies.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Filtrelere uyan firma yok.</td></tr>}
                {companies.map(c => (
                  <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-500">{c.code}</td>
                    <td className="px-4 py-2.5 font-bold text-slate-800">{c.name}<span className="block text-xs font-normal text-slate-400">{c.email || ''}</span></td>
                    <td className="px-4 py-2.5 text-slate-600">{c.country || '—'} / {c.city || '—'}</td>
                    <td className="px-4 py-2.5"><span className="text-xs text-slate-500">{c.servicesLabel.slice(0, 3).join(', ')}{c.servicesLabel.length > 3 ? ` +${c.servicesLabel.length - 3}` : ''}</span></td>
                    <td className="px-4 py-2.5"><span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${chipCls(c.status)}`}>{c.statusLabel || c.status}</span></td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button onClick={() => void openDetail(c.id)} className="text-xs font-bold text-blue-700 hover:underline">Detay</button>
                        <button onClick={() => startEdit(c)} className="text-xs font-bold text-slate-600 hover:underline">Düzenle</button>
                        {c.status === 'draft' && <button onClick={() => setStatus(c, 'submitted')} className="text-xs font-bold text-slate-600 hover:underline">Başvuruya al</button>}
                        {['submitted', 'additional_info_required'].includes(c.status) && <button onClick={() => setStatus(c, 'under_review')} className="text-xs font-bold text-slate-600 hover:underline">İncele</button>}
                        {c.status === 'under_review' && <button onClick={() => setStatus(c, 'approved')} className="text-xs font-bold text-emerald-700 hover:underline">Onayla</button>}
                        {c.status === 'approved' && <button onClick={() => setStatus(c, 'suspended')} className="text-xs font-bold text-rose-700 hover:underline">Askıya al</button>}
                        {c.status === 'suspended' && <button onClick={() => setStatus(c, 'approved')} className="text-xs font-bold text-emerald-700 hover:underline">Yeniden onayla</button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {detail && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">{detail.company.name} <span className="font-mono text-xs text-slate-400">{detail.company.code}</span></h3>
                <button onClick={() => setDetail(null)} className="text-xs font-bold text-slate-500 hover:underline">Kapat</button>
              </div>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4 text-xs text-slate-600">
                <p><strong>Ülke/Şehir:</strong> {detail.company.country || '—'} / {detail.company.city || '—'}</p>
                <p><strong>Vergi no:</strong> {detail.company.tax_no || '—'}</p>
                <p><strong>Web:</strong> {detail.company.website || '—'}</p>
                <p><strong>Durum notu:</strong> {detail.company.status_note || '—'}</p>
              </div>

              {/* Yetkinlik doğrulama (master §5.2/§5.4) */}
              <div>
                <p className="text-xs font-bold text-slate-700 mb-1">Yetkinlik doğrulaması — yalnız beyan edilen hizmetler için bayrak konur</p>
                {detail.company.services.length === 0 ? <p className="text-xs text-slate-400">Beyan edilen hizmet yok.</p> : (
                  <div className="flex flex-wrap gap-1.5">
                    {detail.company.services.map(sk => {
                      const cap = detail.capabilities.find(c => c.service_key === sk);
                      const on = cap ? cap.verified === 1 : false;
                      return (
                        <button key={sk} onClick={() => verifyCapability(sk, !on)}
                          className={`text-[11px] font-bold px-2 py-1 rounded-lg border ${on ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}`}>
                          {on ? 'DOĞRULANDI · ' : 'BEYAN · '}{serviceLabel(sk)}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Hizmet bölgeleri (master §5.3) */}
              <div>
                <p className="text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> Hizmet bölgeleri</p>
                <ul className="space-y-1 mb-2">
                  {detail.regions.length === 0 && <li className="text-xs text-slate-400">Kayıt yok.</li>}
                  {detail.regions.map(r => (
                    <li key={r.id} className="flex items-center gap-2 text-xs text-slate-700">
                      <span className="font-bold">{r.area_name}</span>
                      <span className="text-slate-400">{r.area_type}{r.city ? ` · ${r.city}` : ''}{r.country ? ` · ${r.country}` : ''}</span>
                      <button onClick={() => removeRegion(r)} className="text-rose-600 hover:underline" title="Bölgeyi sil"><Trash2 className="h-3 w-3 inline" /> sil</button>
                    </li>
                  ))}
                </ul>
                <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
                  <input value={regionForm.country} onChange={e => setRegionForm(f => ({ ...f, country: e.target.value }))} placeholder="Ülke" className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs" />
                  <input value={regionForm.city} onChange={e => setRegionForm(f => ({ ...f, city: e.target.value }))} placeholder="Şehir" className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs" />
                  <select value={regionForm.area_type} onChange={e => setRegionForm(f => ({ ...f, area_type: e.target.value }))} className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs">
                    {AREA_TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                  </select>
                  <input value={regionForm.area_name} onChange={e => setRegionForm(f => ({ ...f, area_name: e.target.value }))} placeholder="Bölge adı *" className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs" />
                  <button onClick={addRegion} className="rounded-lg bg-blue-700 px-2 py-1.5 text-xs font-bold text-white hover:bg-blue-600">Bölge Ekle</button>
                </div>
              </div>

              {/* Sertifikalar (master §5.4) */}
              <div>
                <p className="text-xs font-bold text-slate-700 mb-1">Sertifikalar / akreditasyon — doğrulama sertifika bazlıdır</p>
                <ul className="space-y-1 mb-2">
                  {detail.certificates.length === 0 && <li className="text-xs text-slate-400">Kayıt yok.</li>}
                  {detail.certificates.map(c => (
                    <li key={c.id} className="flex items-center gap-2 text-xs flex-wrap">
                      <span className={c.verified ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>{c.verified ? 'DOĞRULANDI' : 'DOĞRULANMADI'}</span>
                      <span className="text-slate-700">{c.issuer || '—'} · {c.cert_no || '—'} · geçerlilik {c.valid_until || '—'}</span>
                      <button onClick={() => verifyCert(c)} className="font-bold text-blue-700 hover:underline">{c.verified ? 'geri al' : 'doğrula'}</button>
                      <button onClick={() => removeCert(c)} className="font-bold text-rose-600 hover:underline">sil</button>
                    </li>
                  ))}
                </ul>
                <div className="grid grid-cols-2 gap-2 md:grid-cols-5">
                  <input value={certForm.cert_no} onChange={e => setCertForm(f => ({ ...f, cert_no: e.target.value }))} placeholder="Belge no" className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs" />
                  <input value={certForm.issuer} onChange={e => setCertForm(f => ({ ...f, issuer: e.target.value }))} placeholder="Düzenleyen kuruluş *" className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs" />
                  <input value={certForm.scope} onChange={e => setCertForm(f => ({ ...f, scope: e.target.value }))} placeholder="Kapsam" className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs" />
                  <input value={certForm.valid_until} onChange={e => setCertForm(f => ({ ...f, valid_until: e.target.value }))} placeholder="Geçerlilik (YYYY-MM-DD)" className="rounded-lg border border-slate-300 px-2 py-1.5 text-xs" />
                  <button onClick={addCert} className="rounded-lg bg-blue-700 px-2 py-1.5 text-xs font-bold text-white hover:bg-blue-600">Sertifika Ekle</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Kullanıcılar */}
      {tab === 'kullanicilar' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <select value={userCompany} onChange={e => { setUserCompany(e.target.value); setDetail(null); }} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
              {companies.length === 0 && <option value="">Önce firma ekleyin</option>}
              {companies.map(c => <option key={c.id} value={c.id}>{c.code} — {c.name}</option>)}
            </select>
            <span className="text-xs text-slate-400">Onaylı olmayan firmaya kullanıcı açılabilir; ancak firma onaylı olana dek oturum açamaz (master §5.5).</span>
          </div>
          {userCompany && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <label className="text-xs font-semibold text-slate-600 space-y-1"><span>Kullanıcı adı *</span>
                  <input value={userForm.username} onChange={e => setUserForm(f => ({ ...f, username: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
                <label className="text-xs font-semibold text-slate-600 space-y-1"><span>E-posta</span>
                  <input value={userForm.email} onChange={e => setUserForm(f => ({ ...f, email: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
                <label className="text-xs font-semibold text-slate-600 space-y-1"><span>Parola (min 12) *</span>
                  <input type="password" value={userForm.password} onChange={e => setUserForm(f => ({ ...f, password: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" /></label>
                <label className="text-xs font-semibold text-slate-600 space-y-1"><span>Rol *</span>
                  <select value={userForm.role} onChange={e => setUserForm(f => ({ ...f, role: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                    {ROLE_OPTIONS.map(([k, l]) => <option key={k} value={k}>{k} — {l}</option>)}
                  </select></label>
              </div>
              <button onClick={createUser} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-600"><Plus className="h-4 w-4" /> Kullanıcı Oluştur</button>
            </div>
          )}
          {userCompany && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-bold text-slate-700 mb-2">Kullanıcılar — listede görmek için firma satırında "Detay"ı açın veya aşağıdaki listeden seçin</p>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {companies.map(c => (
                  <button key={c.id} onClick={() => void openDetail(c.id)} className={`text-[11px] font-bold px-2 py-1 rounded-lg border ${detail?.company.id === c.id ? 'bg-blue-700 text-white border-blue-700' : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-50'}`}>{c.code}</button>
                ))}
              </div>
              {detail?.company.id === userCompany && (
                detail.users.length === 0 ? <p className="text-xs text-slate-400">Bu firmada kullanıcı yok.</p> : (
                  <ul className="divide-y divide-slate-100">
                    {detail.users.map(u => (
                      <li key={u.id} className="py-2.5 space-y-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-slate-700"><strong>{u.username}</strong> · {u.role} {u.active ? <BadgeCheck className="inline h-3.5 w-3.5 text-emerald-600" /> : <X className="inline h-3.5 w-3.5 text-rose-600" />}</span>
                          <div className="flex items-center gap-2">
                            <button onClick={() => setResetPw(r => ({ userId: r.userId === u.id ? null : u.id, value: '' }))} className="text-xs font-bold text-slate-600 hover:underline inline-flex items-center gap-1"><KeyRound className="h-3.5 w-3.5" /> Parola sıfırla</button>
                            <button onClick={() => toggleUser({ id: u.id, active: u.active, username: u.username })} className="text-xs font-bold text-blue-700 hover:underline">{u.active ? 'Erişimi kapat' : 'Erişimi aç'}</button>
                          </div>
                        </div>
                        {resetPw.userId === u.id && (
                          <div className="flex items-center gap-2">
                            <input type="password" value={resetPw.value} onChange={e => setResetPw(r => ({ ...r, value: e.target.value }))} placeholder="Yeni parola (min 12) — oturumlar anında düşer" className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs" />
                            <button onClick={() => resetPassword({ id: u.id, username: u.username })} className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-500">Sıfırla</button>
                            <button onClick={() => setResetPw({ userId: null, value: '' })} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold">Vazgeç</button>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )
              )}
            </div>
          )}
        </div>
      )}

      {/* Denetim İzleri */}
      {tab === 'izler' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-400">
                <th className="px-4 py-2.5">Zaman</th><th className="px-4 py-2.5">İşlem</th><th className="px-4 py-2.5">Firma</th><th className="px-4 py-2.5">Kim</th><th className="px-4 py-2.5">Yük</th>
              </tr></thead>
              <tbody>
                {auditRows.length === 0 && <tr><td colSpan={5} className="px-4 py-6 text-center text-slate-400">Kayıt yok.</td></tr>}
                {auditRows.map(a => (
                  <tr key={a.id} className="border-b border-slate-100">
                    <td className="px-4 py-2 text-xs text-slate-500 whitespace-nowrap">{dt(a.created_at)}</td>
                    <td className="px-4 py-2 font-bold text-slate-800">{a.action}</td>
                    <td className="px-4 py-2 text-slate-600">{a.company_name || '—'}</td>
                    <td className="px-4 py-2 text-slate-600">{a.actor}</td>
                    <td className="px-4 py-2 text-[11px] text-slate-400 max-w-md truncate">{a.payload}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <button disabled={auditPage <= 1} onClick={() => { const p = auditPage - 1; setAuditPage(p); void loadAudit(p); }} className="rounded-lg border border-slate-300 px-2 py-1 font-bold disabled:opacity-40">←</button>
            <span>Sayfa {auditPage} · toplam {auditTotal} kayıt</span>
            <button disabled={auditPage * 20 >= auditTotal} onClick={() => { const p = auditPage + 1; setAuditPage(p); void loadAudit(p); }} className="rounded-lg border border-slate-300 px-2 py-1 font-bold disabled:opacity-40">→</button>
          </div>
        </div>
      )}

      {/* Ayarlar */}
      {tab === 'ayarlar' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-2">
            <p className="text-sm font-bold text-slate-800">Varsayılanlar (inspection_settings)</p>
            {settings.map(s => (
              <div key={s.key} className="flex items-center gap-2">
                <span className="text-xs font-mono text-slate-500 w-56">{s.key}</span>
                <SettingInput initial={s.value} onSave={v => saveSetting(s.key, v)} />
              </div>
            ))}
            <p className="text-[11px] text-slate-400">Ayar anahtarları koddaki beyaz listeyle sınırlıdır (SETTABLE_KEYS) — master §26 güvenlik kuralı. onboarding.self_registration: 'off' → başvuru kapalı, 'on' → başvuru açılır ama otomatik onay YASAK.</p>
          </div>
        </div>
      )}
    </div>
  );
}

function SettingInput({ initial, onSave }: { initial: string; onSave: (v: string) => void }) {
  const [v, setV] = useState(initial);
  const [dirty, setDirty] = useState(false);
  useEffect(() => { setV(initial); setDirty(false); }, [initial]);
  return (
    <>
      <input value={v} onChange={e => { setV(e.target.value); setDirty(true); }} className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
      <button disabled={!dirty} onClick={() => onSave(v)} className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white disabled:opacity-40">Kaydet</button>
    </>
  );
}
