/**
 * Gözetim Portalı — EXIMERA Admin görünümü (v61.13, FAZ 1)
 *
 * Master §24.2 modülü: bağımsız eximera-inspection.db'yi /api/inspection/* üzerinden
 * yönetir (DB'ye doğrudan sorgu yok). Faz 1 sekmeleri: Özet · Firmalar · Kullanıcılar ·
 * Denetim İzleri · Ayarlar. Talepler/teklifler/iş emirleri/operasyon/rapor sekmeleri
 * Faz 3+ ile eklenir (varmış gibi gösterilmez). Firma onaylı değilse portal kullanıcısı
 * oturum açamaz; akreditasyon doğrulaması sertifika bazlıdır (master §5.4).
 */
import { useState, useEffect, useCallback } from 'react';
import {
  ClipboardCheck, Building2, Users, History, Settings, Plus, RefreshCw,
  Check, X, BadgeCheck,
} from 'lucide-react';
import { apiRequest } from '../../utils/databaseState';

type Tab = 'ozet' | 'firmalar' | 'kullanicilar' | 'izler' | 'ayarlar';
const TABS: [Tab, string, typeof Building2][] = [
  ['ozet', 'Özet', ClipboardCheck], ['firmalar', 'Firmalar', Building2], ['kullanicilar', 'Kullanıcılar', Users],
  ['izler', 'Denetim İzleri', History], ['ayarlar', 'Ayarlar', Settings],
];

interface CompanyRow {
  id: string; code: string; name: string; legal_name: string | null; country: string | null; city: string | null;
  email: string | null; phone: string | null; contact_person: string | null; status: string; statusLabel: string;
  servicesLabel: string[]; active: number; created_at: string;
}
interface Overview {
  companies: { total: number; approved: number; byStatus: Record<string, number> }; usersTotal: number;
  requests: { total: number }; workOrders: { total: number }; reports: { total: number };
  auditRecent: { id: string; action: string; company_name: string | null; actor: string; created_at: string }[];
  smtp: boolean;
}
interface CompanyDetail {
  company: CompanyRow & { status_note: string | null; notes: string | null; tax_no: string | null; website: string | null };
  regions: { id: string; country: string | null; city: string | null; area_type: string; area_name: string }[];
  certificates: { id: string; cert_no: string | null; issuer: string | null; scope: string | null; valid_until: string | null; verified: number; notes: string | null }[];
  capabilities: { id: string; service_key: string; verified: number }[];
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

export function InspectionView({ initialTab, onTabChange }: { initialTab?: string; onTabChange?: (t: string) => void } = {}) {
  const [tab, setTab] = useState<Tab>('ozet');
  const switchTab = (t: Tab) => { setTab(t); onTabChange?.(t); };
  useEffect(() => {
    if (initialTab && ['ozet', 'firmalar', 'kullanicilar', 'izler', 'ayarlar'].includes(initialTab)) setTab(initialTab as Tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab]);

  const [flash, setFlash] = useState<{ text: string; kind: 'ok' | 'err' } | null>(null);
  const [ov, setOv] = useState<Overview | null>(null);
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [detail, setDetail] = useState<CompanyDetail | null>(null);
  const [auditRows, setAuditRows] = useState<AuditRow[]>([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditPage, setAuditPage] = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [settings, setSettings] = useState<{ key: string; value: string }[]>([]);
  const [userCompany, setUserCompany] = useState<string>('');

  const emptyForm = () => ({
    name: '', legal_name: '', country: '', city: '', email: '', phone: '', contact_person: '',
    tax_no: '', website: '', services: [] as string[],
  });
  const [form, setForm] = useState(emptyForm());
  const [userForm, setUserForm] = useState({ username: '', email: '', password: '', role: 'insp_admin' });

  const load = useCallback(async () => {
    try {
      setOv(await apiRequest('/api/inspection/admin/overview') as unknown as Overview);
    } catch (e) { setFlash({ text: e instanceof Error ? e.message : 'Özet alınamadı.', kind: 'err' }); }
  }, []);
  const loadCompanies = useCallback(async (qq = q, st = statusFilter) => {
    try {
      const r = await apiRequest(`/api/inspection/admin/companies?page=1&pageSize=50&q=${encodeURIComponent(qq)}${st ? `&status=${st}` : ''}`) as unknown as { entries: CompanyRow[] };
      setCompanies(r.entries);
    } catch (e) { setFlash({ text: e instanceof Error ? e.message : 'Firmalar alınamadı.', kind: 'err' }); }
  }, [q, statusFilter]);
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

  const submitCompany = () => act(async () => {
    await apiRequest('/api/inspection/admin/companies', { method: 'POST', body: JSON.stringify(form) });
    setShowForm(false); setForm(emptyForm());
  }, 'Gözetim firması taslak olarak kaydedildi.');

  const setStatus = (c: CompanyRow, to: string) => act(async () => {
    await apiRequest(`/api/inspection/admin/companies/${c.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: to }) });
    if (detail?.company.id === c.id) await openDetail(c.id);
  }, `${c.name}: durum güncellendi.`);

  const createUser = () => act(async () => {
    await apiRequest(`/api/inspection/admin/companies/${userCompany}/users`, { method: 'POST', body: JSON.stringify(userForm) });
    setUserForm({ username: '', email: '', password: '', role: 'insp_admin' });
    if (detail?.company.id === userCompany) await openDetail(userCompany);
  }, 'Portal kullanıcısı oluşturuldu.');

  const toggleUser = (u: { id: string; active: number; username: string }) => act(async () => {
    await apiRequest(`/api/inspection/admin/company-users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ active: u.active ? 0 : 1 }) });
    if (detail) await openDetail(detail.company.id);
  }, `${u.username}: erişim ${u.active ? 'kapatıldı' : 'açıldı'}.`);

  const verifyCert = (cert: { id: string; verified: number; issuer: string | null }) => act(async () => {
    await apiRequest(`/api/inspection/admin/certificates/${cert.id}`, { method: 'PATCH', body: JSON.stringify({ verified: cert.verified ? 0 : 1 }) });
    if (detail) await openDetail(detail.company.id);
  }, 'Sertifika doğrulama durumu güncellendi.');

  const saveSetting = (key: string, value: string) => act(async () => {
    await apiRequest('/api/inspection/admin/settings', { method: 'PUT', body: JSON.stringify({ key, value }) });
    await loadSettings();
  }, 'Ayar kaydedildi.');

  return (
    <div className="space-y-5 select-none">
      {/* Başlık */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900"><ClipboardCheck className="h-6 w-6 text-blue-700" /> Gözetim ve Sörvey Yönetimi</h2>
          <p className="text-sm text-slate-500">Bağımsız gözetim firmaları, onboarding ve yetkinlik yönetimi · depo: eximera-inspection.db · Faz 1</p>
        </div>
        <button className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold hover:bg-slate-50" onClick={() => void load()}><RefreshCw className="h-4 w-4" /> Yenile</button>
      </div>

      {flash && <div className={`rounded-lg border px-4 py-2 text-sm ${flash.kind === 'ok' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-800'}`}>{flash.text}</div>}

      {/* Özet */}
      {tab === 'ozet' && ov && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {([
              ['Gözetim Firması', ov.companies.total, `onaylı ${ov.companies.approved}`],
              ['Portal Kullanıcısı', ov.usersTotal, 'insp_* rolleri'],
              ['Gözetim Talebi', ov.requests.total, 'Faz 3 ile açılır'],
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
          <p className="text-xs text-slate-400">Gözetim talebi, teklif, iş emri, operasyon, rapor ve performans sekmeleri Faz 3+ ile açılır (master §28 faz planı).</p>
        </div>
      )}

      {/* Firmalar */}
      {tab === 'firmalar' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 items-center">
            <input value={q} onChange={e => setQ(e.target.value)} placeholder="Firma ara (ad/e-posta/kod)" className="rounded-lg border border-slate-300 px-3 py-2 text-sm w-64" />
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="">Tüm durumlar</option>
              {STATUS_CHIPS.map(([k, l]) => <option key={k} value={k}>{k}</option>)}
            </select>
            <button onClick={() => void loadCompanies()} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50">Ara</button>
            <div className="flex-1" />
            <button onClick={() => setShowForm(s => !s)} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-600"><Plus className="h-4 w-4" /> Yeni Gözetim Firması</button>
          </div>

          {showForm && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {([['name', 'Ticari unvan *'], ['legal_name', 'Yasal ad'], ['country', 'Ülke'], ['city', 'Şehir'], ['email', 'Kurumsal e-posta'], ['phone', 'Telefon'], ['contact_person', 'Yetkili kişi'], ['tax_no', 'Vergi no'], ['website', 'Web sitesi']] as [keyof typeof form, string][]).map(([k, label]) => (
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
                <button onClick={submitCompany} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-500"><Check className="h-4 w-4" /> Kaydet (taslak)</button>
                <button onClick={() => setShowForm(false)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold">Vazgeç</button>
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
                {companies.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Firma yok — sağ üstten ekleyin.</td></tr>}
                {companies.map(c => (
                  <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-500">{c.code}</td>
                    <td className="px-4 py-2.5 font-bold text-slate-800">{c.name}<span className="block text-xs font-normal text-slate-400">{c.email || ''}</span></td>
                    <td className="px-4 py-2.5 text-slate-600">{c.country || '—'} / {c.city || '—'}</td>
                    <td className="px-4 py-2.5"><span className="text-xs text-slate-500">{c.servicesLabel.slice(0, 3).join(', ')}{c.servicesLabel.length > 3 ? ` +${c.servicesLabel.length - 3}` : ''}</span></td>
                    <td className="px-4 py-2.5"><span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${chipCls(c.status)}`}>{c.statusLabel || c.status}</span></td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <button onClick={() => void openDetail(c.id)} className="text-xs font-bold text-blue-700 hover:underline">Detay</button>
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
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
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
              <div>
                <p className="text-xs font-bold text-slate-700 mb-1">Sertifikalar / akreditasyon (doğrulama sertifika bazlıdır)</p>
                {detail.certificates.length === 0 ? <p className="text-xs text-slate-400">Sertifika kaydı yok.</p> : (
                  <ul className="space-y-1.5">
                    {detail.certificates.map(c => (
                      <li key={c.id} className="flex items-center gap-2 text-xs">
                        <span className={c.verified ? 'text-emerald-700 font-bold' : 'text-amber-700 font-bold'}>{c.verified ? 'DOĞRULANDI' : 'DOĞRULANMADI'}</span>
                        <span className="text-slate-700">{c.issuer || '—'} · {c.cert_no || '—'} · geçerlilik {c.valid_until || '—'}</span>
                        <button onClick={() => verifyCert(c)} className="font-bold text-blue-700 hover:underline">{c.verified ? 'doğrulamayı geri al' : 'doğrula'}</button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-700 mb-1">Hizmet bölgeleri</p>
                {detail.regions.length === 0 ? <p className="text-xs text-slate-400">Kayıt yok.</p> : (
                  <p className="text-xs text-slate-600">{detail.regions.map(r => `${r.area_name}${r.city ? ` (${r.city})` : ''}`).join(' · ')}</p>
                )}
              </div>
              <p className="text-xs text-slate-400">Bölge/sertifika ekleme formları Faz 2 tamamlamasıyla genişletilecek; şimdilik firma açılışında toplu girişle kaydedilir.</p>
            </div>
          )}
        </div>
      )}

      {/* Kullanıcılar */}
      {tab === 'kullanicilar' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <select value={userCompany} onChange={e => setUserCompany(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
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
          {userCompany && detail?.company.id === userCompany && (
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-bold text-slate-700 mb-2">Bu firmadaki kullanıcılar ({detail.users.length})</p>
              {detail.users.length === 0 ? <p className="text-xs text-slate-400">Kullanıcı yok.</p> : (
                <ul className="divide-y divide-slate-100">
                  {detail.users.map(u => (
                    <li key={u.id} className="py-2 flex items-center justify-between text-sm">
                      <span className="text-slate-700"><strong>{u.username}</strong> · {u.role} {u.active ? <BadgeCheck className="inline h-3.5 w-3.5 text-emerald-600" /> : <X className="inline h-3.5 w-3.5 text-rose-600" />}</span>
                      <button onClick={() => toggleUser({ id: u.id, active: u.active, username: u.username })} className="text-xs font-bold text-blue-700 hover:underline">{u.active ? 'Erişimi kapat' : 'Erişimi aç'}</button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="text-[11px] text-slate-400 mt-2">Liste firma detayı açıkken günceldir — kullanıcı oluşturunca otomatik yenilenir.</p>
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
            <p className="text-[11px] text-slate-400">Ayar anahtarları koddaki beyaz listeyle sınırlıdır (SETTABLE_KEYS) — master §26 güvenlik kuralı.</p>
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
