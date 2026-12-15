/**
 * Üretici Portalı panel modülleri (P1.1 — Master Prompt FAZ 1 altyapısı).
 * WorkPortal (group='uretici') bu bölümleri RBAC yetkilerine göre gösterir;
 * yetki kaynağı GET /api/producer/rbac (server zorunlu — menü gizleme yalnız UX).
 */
import { useState, useEffect, useCallback } from 'react';
import { apiRequest, getStoredAuthToken } from '../../utils/databaseState';
import { Plus, X, Factory as FactoryIcon, FileText, Check, MapPin, Package as PackageIcon, Gauge as GaugeIcon, History, Pencil, Trash2, Send, ClipboardList, Truck, AlertTriangle, ShieldCheck as QualityIcon, Download, ReceiptText, MessageSquareText, Paperclip, Bot, CornerDownLeft, BarChart3 } from 'lucide-react';

export type ProducerPerms = Record<string, { v: boolean; e: boolean }>;
const fmtDay = (iso: string | null | undefined) => { try { return iso ? new Date(iso).toLocaleDateString('tr-TR') : '—'; } catch { return '—'; } };

function companyIdFor(internal: boolean): string | null {
  if (!internal) return null; // firma kullanıcısı — companyId server'dan session'dan gelir
  const sp = new URLSearchParams(window.location.search);
  return sp.get('companyId') || '';
}

/* ── Firma Profilim ── */
interface ProfileData {
  profile: Record<string, unknown> | null;
  company: { id: string; name: string; taxId?: string; country?: string; currency?: string; sector?: string } | null;
}

export function ProducerProfileSection({ apiBase, perms, flash, internal }: { apiBase: string; perms: ProducerPerms; flash: (m: string, err?: boolean) => void; internal: boolean }) {
  const canEdit = !!perms.profile?.e;
  const [data, setData] = useState<ProfileData | null>(null);
  const [form, setForm] = useState<Record<string, string | number>>({});
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const cid = internal ? `?companyId=${companyIdFor(true)}` : '';
      const r = await apiRequest(`${apiBase}/profile${cid}`);
      setData(r);
      if (r.profile) {
        setForm({
          brandName: r.profile.brand_name || '', city: r.profile.city || '', address: r.profile.address || '', website: r.profile.website || '',
          foundedYear: r.profile.founded_year || '', tradeRegistryNo: r.profile.trade_registry_no || '', companyType: r.profile.company_type || '',
          mainSector: r.profile.main_sector || '', exportExperience: r.profile.export_experience || '',
          employeeCount: r.profile.employee_count || '', facilityCount: r.profile.facility_count || '', monthlyCapacityNote: r.profile.monthly_capacity_note || '', presentation: r.profile.presentation || '',
          subSectors: Array.isArray(r.profile.subSectors) ? r.profile.subSectors.join(', ') : '', exportCountries: Array.isArray(r.profile.exportCountries) ? r.profile.exportCountries.join(', ') : '',
          contactName: r.profile.contact_name || '', contactEmail: r.profile.contact_email || '', contactPhone: r.profile.contact_phone || '',
        });
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Profil alınamadı.'); }
  }, [apiBase, internal]);
  useEffect(() => { load(); }, [load]);

  const save = async () => {
    setBusy(true); setError('');
    try {
      const body: Record<string, unknown> = { ...form, subSectors: form.subSectors ? String(form.subSectors).split(',').map(x => x.trim()).filter(Boolean) : [], exportCountries: form.exportCountries ? String(form.exportCountries).split(',').map(x => x.trim()).filter(Boolean) : [] };
      if (internal) body.companyId = companyIdFor(true);
      await apiRequest(`${apiBase}/profile`, { method: 'PATCH', body: JSON.stringify(body) });
      setEditing(false); flash('Profil kaydedildi.'); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Kaydedilemedi.'); }
    finally { setBusy(false); }
  };

  if (!data) return <div className="text-sm text-slate-400">Yükleniyor…</div>;
  const p = data.profile as Record<string, unknown> | null;
  const F = (label: string, key: string, type = 'text') => (
    <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">{label}</span>
      {type === 'textarea'
        ? <textarea value={String(form[key] ?? '')} onChange={e => setForm({ ...form, [key]: e.target.value })} rows={3} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />
        : <input value={String(form[key] ?? '')} onChange={e => setForm({ ...form, [key]: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" />}
    </label>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold text-slate-900">Firma Profilim</h2>
        {canEdit && !editing && <button onClick={() => setEditing(true)} className="text-sm font-bold text-blue-600 hover:text-blue-700">Düzenle</button>}
      </div>
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
      {!p && data.company && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
          <b>{data.company.name}</b> için profil kaydı yok — {canEdit ? 'aşağıdan oluşturun.' : 'yöneticiniz doldurmalı.'}
        </div>
      )}
      {editing ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {F('Ticari Marka', 'brandName')}
            {F('Şehir', 'city')}
            {F('Web Sitesi', 'website')}
            {F('Kuruluş Yılı', 'foundedYear')}
            {F('Ticaret Sicil No', 'tradeRegistryNo')}
            {F('Firma Türü', 'companyType')}
            {F('Ana Üretim Sektörü', 'mainSector')}
            {F('Alt Sektörler (virgülle)', 'subSectors')}
            {F('İhracat Ülkeleri (virgülle)', 'exportCountries')}
            {F('Çalışan Sayısı', 'employeeCount')}
            {F('Tesis Sayısı', 'facilityCount')}
          </div>
          {F('Adres', 'address')}
          {F('İhracat Deneyimi', 'exportExperience')}
          {F('Yetkili Kişi', 'contactName')}
          {F('E-posta', 'contactEmail')}
          {F('Telefon', 'contactPhone')}
          {F('Aylık Kapasite Notu', 'monthlyCapacityNote')}
          {F('Firma Sunumu', 'presentation', 'textarea')}
          <div className="flex gap-2 justify-end">
            <button onClick={() => setEditing(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">İptal</button>
            <button onClick={save} disabled={busy} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-60">{busy ? 'Kaydediliyor…' : 'Kaydet'}</button>
          </div>
        </div>
      ) : p ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          {[['Ticari Marka', 'brand_name'], ['Şehir', 'city'], ['Web', 'website'], ['Kuruluş', 'founded_year'], ['Ticaret Sicil', 'trade_registry_no'], ['Firma Türü', 'company_type'], ['Ana Sektör', 'main_sector'], ['Çalışan', 'employee_count'], ['Tesis', 'facility_count']].map(([l, k]) => (
            <div key={k}><div className="text-xs text-slate-500">{l}</div><div className="font-semibold text-slate-900">{String(p[k] ?? '—')}</div></div>
          ))}
          <div className="sm:col-span-3"><div className="text-xs text-slate-500">Adres</div><div className="font-semibold text-slate-900">{String(p.address ?? '—')}</div></div>
          <div className="sm:col-span-3"><div className="text-xs text-slate-500">Alt Sektörler / İhracat Ülkeleri</div><div className="text-slate-700">{Array.isArray(p.subSectors) && p.subSectors.length ? p.subSectors.join(', ') : '—'} · {Array.isArray(p.exportCountries) && p.exportCountries.length ? p.exportCountries.join(', ') : '—'}</div></div>
          <div><div className="text-xs text-slate-500">Yetkili</div><div className="font-semibold text-slate-900">{String(p.contact_name ?? '—')}</div></div>
          <div><div className="text-xs text-slate-500">E-posta</div><div className="font-semibold text-slate-900">{String(p.contact_email ?? '—')}</div></div>
          <div><div className="text-xs text-slate-500">Telefon</div><div className="font-semibold text-slate-900">{String(p.contact_phone ?? '—')}</div></div>
          <div className="sm:col-span-3"><div className="text-xs text-slate-500">Sunum</div><div className="text-slate-700 whitespace-pre-wrap">{String(p.presentation ?? '—')}</div></div>
          <div className="sm:col-span-3 text-xs text-slate-400">Durum: {String(p.status)} · Son güncelleme: {fmtDay(p.updated_at as string)}</div>
        </div>
      ) : null}
    </div>
  );
}

/* ── Fabrikalarım ── */
interface FactoryRow { id: string; name: string; country: string | null; city: string | null; address: string | null; production_area_m2: number | null; product_groups: string | null; productGroups: string[]; monthly_capacity: number | null; annual_capacity: number | null; capacity_unit: string; shift_count: number | null; maintenance_note: string | null; lines: Array<{ id: string; name: string; monthly_capacity: number | null; status: string }>; }

export function ProducerFactoriesSection({ apiBase, perms, flash, internal }: { apiBase: string; perms: ProducerPerms; flash: (m: string, err?: boolean) => void; internal: boolean }) {
  const canEdit = !!perms.factories?.e;
  const [list, setList] = useState<FactoryRow[] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({ name: '', country: '', city: '', address: '', productionAreaM2: '', monthlyCapacity: '', annualCapacity: '', capacityUnit: 'adet', shiftCount: '', productGroups: '' });
  const [lineForm, setLineForm] = useState<Record<string, { name: string; monthlyCapacity: string }>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const cid = internal ? `?companyId=${companyIdFor(true)}` : '';
      const r = await apiRequest(`${apiBase}/factories${cid}`);
      setList(r.factories);
    } catch (e) { setError(e instanceof Error ? e.message : 'Fabrikalar alınamadı.'); }
  }, [apiBase, internal]);
  useEffect(() => { load(); }, [load]);

  const addFactory = async () => {
    setBusy(true); setError('');
    try {
      const body: Record<string, unknown> = { ...form, productGroups: form.productGroups ? form.productGroups.split(',').map(x => x.trim()).filter(Boolean) : [], productionAreaM2: form.productionAreaM2 || undefined, monthlyCapacity: form.monthlyCapacity || undefined, annualCapacity: form.annualCapacity || undefined, shiftCount: form.shiftCount || undefined };
      if (internal) body.companyId = companyIdFor(true);
      await apiRequest(`${apiBase}/factories`, { method: 'POST', body: JSON.stringify(body) });
      setShowForm(false); setForm({ name: '', country: '', city: '', address: '', productionAreaM2: '', monthlyCapacity: '', annualCapacity: '', capacityUnit: 'adet', shiftCount: '', productGroups: '' });
      flash('Fabrika kaydedildi.'); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Kaydedilemedi.'); }
    finally { setBusy(false); }
  };

  const addLine = async (fid: string) => {
    const lf = lineForm[fid]; if (!lf?.name.trim()) return;
    setError('');
    try {
      const body: Record<string, unknown> = { name: lf.name.trim(), monthlyCapacity: lf.monthlyCapacity || undefined };
      if (internal) body.companyId = companyIdFor(true);
      await apiRequest(`${apiBase}/factories/${fid}/lines`, { method: 'POST', body: JSON.stringify(body) });
      setLineForm({ ...lineForm, [fid]: { name: '', monthlyCapacity: '' } });
      flash('Üretim hattı eklendi.'); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Hat eklenemedi.'); }
  };

  const removeFactory = async (f: FactoryRow) => {
    if (!window.confirm(`${f.name} silinsin mi? (üretim hatları pasifleşir)`)) return;
    try {
      await apiRequest(`${apiBase}/factories/${f.id}${internal ? `?companyId=${companyIdFor(true)}` : ''}`, { method: 'DELETE' });
      flash('Fabrika silindi.'); await load();
    } catch (e) { flash(e instanceof Error ? e.message : 'Silinemedi.', true); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold text-slate-900">Fabrikalarım</h2>
        {canEdit && !showForm && <button onClick={() => setShowForm(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold"><Plus size={14} /> Fabrika Ekle</button>}
      </div>
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
      {showForm && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {([['Tesis Adı *', 'name'], ['Ülke', 'country'], ['Şehir', 'city'], ['Üretim Alanı (m²)', 'productionAreaM2'], ['Aylık Kapasite', 'monthlyCapacity'], ['Yıllık Kapasite', 'annualCapacity'], ['Kapasite Birimi', 'capacityUnit'], ['Vardiya Sayısı', 'shiftCount'], ['Ürün Grupları (virgülle)', 'productGroups']] as const).map(([l, k]) => (
              <label key={k} className="block"><span className="block text-xs font-bold text-slate-600 mb-1">{l}</span>
                <input value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" /></label>
            ))}
          </div>
          <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Adres</span>
            <input value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" /></label>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">İptal</button>
            <button onClick={addFactory} disabled={busy || !form.name.trim()} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">{busy ? 'Kaydediliyor…' : 'Kaydet'}</button>
          </div>
        </div>
      )}
      {list === null ? <div className="text-sm text-slate-400">Yükleniyor…</div>
        : list.length === 0 ? <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">Fabrika kaydı yok.</div>
        : list.map(f => (
          <div key={f.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-bold text-slate-900 flex items-center gap-2"><FactoryIcon size={16} className="text-blue-600" /> {f.name}</div>
                <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5"><MapPin size={12} /> {[f.city, f.country].filter(Boolean).join(', ') || '—'} · {f.production_area_m2 ? `${f.production_area_m2} m²` : '—'}</div>
              </div>
              {canEdit && <button onClick={() => removeFactory(f)} className="text-xs font-bold text-red-600 hover:text-red-700">Sil</button>}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div><div className="text-xs text-slate-500">Aylık Kapasite</div><div className="font-semibold">{f.monthly_capacity ?? '—'} {f.capacity_unit}</div></div>
              <div><div className="text-xs text-slate-500">Yıllık Kapasite</div><div className="font-semibold">{f.annual_capacity ?? '—'} {f.capacity_unit}</div></div>
              <div><div className="text-xs text-slate-500">Vardiya</div><div className="font-semibold">{f.shift_count ?? '—'}</div></div>
              <div><div className="text-xs text-slate-500">Ürün Grupları</div><div className="font-semibold text-xs">{Array.isArray(f.productGroups) && f.productGroups.length ? f.productGroups.join(', ') : '—'}</div></div>
            </div>
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="text-xs font-bold uppercase text-slate-500">Üretim Hatları</div>
              {f.lines.length === 0 && <div className="text-xs text-slate-400">Hat yok.</div>}
              {f.lines.map(l => (
                <div key={l.id} className="flex items-center gap-3 text-sm rounded-lg bg-slate-50 px-3 py-2">
                  <span className="font-semibold text-slate-800">{l.name}</span>
                  <span className="text-xs text-slate-500">{l.monthly_capacity ?? '—'} {l.status === 'aktif' ? '' : `· ${l.status}`}</span>
                </div>
              ))}
              {canEdit && (
                <div className="flex items-center gap-2">
                  <input value={lineForm[f.id]?.name || ''} onChange={e => setLineForm({ ...lineForm, [f.id]: { name: e.target.value, monthlyCapacity: lineForm[f.id]?.monthlyCapacity || '' } })} placeholder="hat adı" className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs flex-1 max-w-[200px]" />
                  <input value={lineForm[f.id]?.monthlyCapacity || ''} onChange={e => setLineForm({ ...lineForm, [f.id]: { name: lineForm[f.id]?.name || '', monthlyCapacity: e.target.value } })} placeholder="kapasite" className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs w-[110px]" />
                  <button onClick={() => addLine(f.id)} className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-bold">Ekle</button>
                </div>
              )}
            </div>
          </div>
        ))}
    </div>
  );
}

/* ── Belgelerim (P1.2: dosya yükleme + versiyon + indirme + süre durumları) ── */
interface DocRow { id: string; category: string; title: string; doc_no: string | null; issue_date: string | null; expiry_date: string | null; file_name: string | null; mime_type: string | null; file_size: number | null; version_no: number; status: string; verified_by: string | null; verified_at: string | null; expiryState: string | null; created_at: string; }

export function ProducerDocumentsSection({ apiBase, perms, internal }: { apiBase: string; perms: ProducerPerms; internal: boolean }) {
  const canEdit = !!perms.documents?.e;
  const [docs, setDocs] = useState<DocRow[] | null>(null);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ category: 'yasal', title: '', docNo: '', issueDate: '', expiryDate: '' });
  const [file, setFile] = useState<File | null>(null);
  const companyId = internal ? new URLSearchParams(window.location.search).get('companyId') || '' : '';

  const load = useCallback(async () => {
    try {
      const r = await apiRequest(`${apiBase}/documents${internal && companyId ? `?companyId=${companyId}` : ''}`);
      setDocs(r.documents);
    } catch (e) { setError(e instanceof Error ? e.message : 'Belgeler alınamadı.'); }
  }, [apiBase, internal, companyId]);
  useEffect(() => { load(); }, [load]);

  const upload = async (docId?: string) => {
    if (!file) { setError('Dosya seçin.'); return; }
    setUploading(true); setError('');
    try {
      const fd = new FormData();
      fd.set('file', file);
      if (form.expiryDate) fd.set('expiryDate', form.expiryDate);
      if (internal && companyId) fd.set('companyId', companyId);
      if (!docId) { fd.set('category', form.category); fd.set('title', form.title); if (form.docNo) fd.set('docNo', form.docNo); if (form.issueDate) fd.set('issueDate', form.issueDate); }
      const tok = getStoredAuthToken();
      const res = await fetch(`${apiBase}/documents${docId ? `/${docId}/versions` : ''}`, { method: 'POST', credentials: 'same-origin', headers: { 'X-WXM-Request': '1', ...(tok ? { 'Authorization': `Bearer ${tok}`, 'X-Auth-Token': tok } : {}) }, body: fd });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || `HTTP ${res.status}`);
      setShowForm(false); setFile(null); setForm({ category: 'yasal', title: '', docNo: '', issueDate: '', expiryDate: '' });
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Yükleme başarısız.'); }
    finally { setUploading(false); }
  };

  const removeDoc = async (d: DocRow) => {
    if (!window.confirm(`"${d.title}" silinsin mi? (dosyalar diskten de silinir)`)) return;
    try {
      const cid = internal && companyId ? `?companyId=${companyId}` : '';
      await apiRequest(`${apiBase}/documents/${d.id}${cid}`, { method: 'DELETE' });
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Silinemedi.'); }
  };

  const stateBadge = (d: DocRow) => {
    if (!d.expiryState) return <span className="text-xs text-slate-400">süresiz</span>;
    const tone = d.expiryState === 'gecti' ? 'bg-red-50 text-red-700 border-red-200' : d.expiryState === 'kritik_30' ? 'bg-orange-50 text-orange-700 border-orange-200' : d.expiryState === 'uyari_60' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200';
    const label = d.expiryState === 'gecti' ? 'SÜRESİ GEÇTİ' : d.expiryState === 'kritik_30' ? 'KRİTİK (≤30 gün)' : d.expiryState === 'uyari_60' ? 'UYARI (≤60 gün)' : 'Geçerli';
    return <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${tone}`}>{label}</span>;
  };
  const statusBadge = (st: string, by: string | null) => st === 'onaylandi'
    ? <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-emerald-50 text-emerald-700 border-emerald-200">ONAYLI ✓{by && <span className="ml-1 font-normal opacity-70">· {by}</span>}</span>
    : st === 'reddedildi' ? <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-red-50 text-red-700 border-red-200">REDDEDİLDİ</span>
    : <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-slate-100 text-slate-600 border-slate-200">DOĞRULAMA BEKLER</span>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold text-slate-900">Belge Kasası</h2>
        {canEdit && !showForm && <button onClick={() => setShowForm(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold"><Plus size={14} /> Belge Yükle</button>}
      </div>
      <p className="text-sm text-slate-500">Yasal/teknik belgeler ve sertifikalar. Geçerlilik son günü doldurulan belgeler 60 gün uyarı / 30 gün kritik takibine girer; doğrulama EXIMERA iç birımında.</p>
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
      {showForm && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Kategori *</span>
              <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm">
                {['yasal', 'ruhsat', 'sertifika', 'kalite', 'teknik', 'denetim', 'diger'].map(c => <option key={c} value={c}>{c}</option>)}
              </select></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Belge Adı *</span>
              <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Belge No</span>
              <input value={form.docNo} onChange={e => setForm({ ...form, docNo: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Belge Tarihi</span>
              <input type="date" value={form.issueDate} onChange={e => setForm({ ...form, issueDate: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Geçerlilik (son gün)</span>
              <input type="date" value={form.expiryDate} onChange={e => setForm({ ...form, expiryDate: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Dosya * (maks 10MB)</span>
              <input type="file" onChange={e => setFile(e.target.files?.[0] || null)} accept=".pdf,.png,.jpg,.jpeg,.webp,.zip,.txt,.csv,.doc,.docx,.xls,.xlsx" className="w-full text-sm" /></label>
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">İptal</button>
            <button onClick={() => upload()} disabled={uploading || !file || !form.title.trim()} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">{uploading ? 'Yükleniyor…' : 'Yükle'}</button>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
            <tr><th className="px-4 py-3">Belge</th><th className="px-4 py-3">Kategori</th><th className="px-4 py-3">Tarihler</th><th className="px-4 py-3">Süre</th><th className="px-4 py-3">Durum</th><th className="px-4 py-3 text-right">İşlem</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {docs === null && <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Yükleniyor…</td></tr>}
            {docs !== null && docs.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Belge kaydı yok.</td></tr>}
            {(docs || []).map(d => (
              <tr key={d.id} className="hover:bg-slate-50">
                <td className="px-4 py-3"><div className="font-bold text-slate-900 flex items-center gap-2"><FileText size={14} className="text-slate-400" /> {d.title}</div>
                  <div className="text-xs text-slate-500">v{d.version_no} · {d.file_name || '—'}{d.file_size ? ` · ${(d.file_size / 1024).toFixed(0)} KB` : ''}</div></td>
                <td className="px-4 py-3 text-slate-600">{d.category}</td>
                <td className="px-4 py-3 text-xs text-slate-600">{d.doc_no || '—'}<br />{fmtDay(d.issue_date)} → {fmtDay(d.expiry_date)}</td>
                <td className="px-4 py-3">{stateBadge(d)}</td>
                <td className="px-4 py-3">{statusBadge(d.status, d.verified_by)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2">
                    <a href={`${apiBase}/documents/${d.id}/file${internal && companyId ? `?companyId=${companyId}` : ''}`} target="_blank" rel="noreferrer" className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-blue-600 hover:bg-blue-50">İndir</a>
                    {canEdit && <button onClick={() => removeDoc(d)} className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50">Sil</button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── Onboarding 10 adım kartı (P1.2) — Profilim bölümünün üstünde ── */
interface OnboardingStep { no: number; title: string; done: boolean; missing: string[]; }
export function ProducerOnboardingCard({ apiBase, internal }: { apiBase: string; internal: boolean }) {
  const [data, setData] = useState<{ steps: OnboardingStep[]; completed: number; total: number; status: string } | null>(null);
  useEffect(() => {
    (async () => {
      try {
        const cid = internal ? new URLSearchParams(window.location.search).get('companyId') || '' : '';
        const r = await apiRequest(`${apiBase}/onboarding${internal && cid ? `?companyId=${cid}` : ''}`);
        setData(r);
      } catch { setData(null); }
    })();
  }, [apiBase, internal]);
  if (!data) return null;
  const pct = Math.round((data.completed / data.total) * 100);
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <h3 className="text-sm font-extrabold text-slate-900">Onboarding — 10 Adım</h3>
        <span className="text-xs font-bold text-slate-600">{data.completed}/{data.total} tamam · {pct}%</span>
      </div>
      <div className="h-2 rounded-full bg-slate-100 overflow-hidden mb-4"><div className={`h-full rounded-full transition-all ${pct === 100 ? 'bg-emerald-500' : 'bg-blue-600'}`} style={{ width: `${pct}%` }} /></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {data.steps.map(st => (
          <div key={st.no} className={`flex items-start gap-2 rounded-lg px-3 py-2 text-sm ${st.done ? 'bg-emerald-50 border border-emerald-100' : 'bg-slate-50 border border-slate-200'}`}>
            <span className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${st.done ? 'bg-emerald-500 text-white' : 'bg-slate-300 text-slate-600'}`}>{st.done ? '✓' : st.no}</span>
            <div className="min-w-0">
              <div className={`font-semibold ${st.done ? 'text-emerald-800' : 'text-slate-700'}`}>{st.title}</div>
              {!st.done && st.missing.length > 0 && <div className="text-xs text-slate-500">{st.missing.join(' · ')}</div>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Denetimler (P1.2: 25 kriter fabrika denetimi) ── */
const AUDIT_RESULT_LABEL: Record<string, string> = { uygun: 'Uygun', kismen: 'Kısmen', uygun_degil: 'Uygun Değil', na: 'N/A' };
interface AuditRow { id: string; factory_id: string | null; audit_date: string; performed_by: string; total_score: number; max_score: number; status: string; note: string | null; created_at: string; }

export function ProducerAuditsSection({ apiBase, internal }: { apiBase: string; internal: boolean }) {
  const [audits, setAudits] = useState<AuditRow[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ auditDate: new Date().toISOString().slice(0, 10), note: '' });
  const [results, setResults] = useState<Record<number, string>>({});
  const [lastScore, setLastScore] = useState<{ score: number; max: number } | null>(null);
  const companyId = internal ? new URLSearchParams(window.location.search).get('companyId') || '' : '';

  const load = useCallback(async () => {
    try {
      const r = await apiRequest(`${apiBase}/audits${internal && companyId ? `?companyId=${companyId}` : ''}`);
      setAudits(r.audits);
    } catch (e) { setError(e instanceof Error ? e.message : 'Denetimler alınamadı.'); }
  }, [apiBase, internal, companyId]);
  useEffect(() => { load(); }, [load]);

  const submit = async () => {
    setBusy(true); setError('');
    try {
      const items = Array.from({ length: 25 }, (_, i) => ({ criterionNo: i + 1, result: results[i + 1] || '' }));
      if (items.some(x => !x.result)) throw new Error('25 kriterin tamamını doldurun.');
      const body: Record<string, unknown> = { auditDate: form.auditDate, note: form.note || undefined, items };
      if (internal && companyId) body.companyId = companyId;
      const r = await apiRequest(`${apiBase}/audits`, { method: 'POST', body: JSON.stringify(body) });
      setLastScore({ score: r.score, max: r.maxScore });
      setShowForm(false); setResults({}); setForm({ auditDate: new Date().toISOString().slice(0, 10), note: '' });
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Denetim kaydedilemedi.'); }
    finally { setBusy(false); }
  };

  const categories = Array.from(new Set(CRITERIA.map(c => c.category)));
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold text-slate-900">Fabrika Denetimi — 25 Kriter</h2>
        {!showForm && <button onClick={() => setShowForm(true)} className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold">Yeni Denetim</button>}
      </div>
      <p className="text-sm text-slate-500">Kriterler: Uygun (1 puan) · Kısmen (0,5) · Uygun Değil (0) · N/A (puan dışı). Denetim kaydı EXIMERA onboarding sürecine işlenir.</p>
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
      {lastScore && <div className="text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">Denetim kaydedildi — skor: {lastScore.score}/{lastScore.max}</div>}

      {showForm && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Denetim Tarihi</span>
              <input type="date" value={form.auditDate} onChange={e => setForm({ ...form, auditDate: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" /></label>
            <div className="sm:col-span-2"><span className="block text-xs font-bold text-slate-600 mb-1">Not</span>
              <input value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm" /></div>
          </div>
          {categories.map(cat => (
            <div key={cat} className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 pt-2 border-t border-slate-100">{cat}</div>
              {CRITERIA.filter(c => c.category === cat).map(c => (
                <div key={c.no} className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="w-7 h-7 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-xs font-bold flex-shrink-0">{c.no}</span>
                  <span className="min-w-[240px] flex-1 text-slate-700">{c.question}</span>
                  <div className="flex gap-1.5">
                    {(['uygun', 'kismen', 'uygun_degil', 'na'] as const).map(r => (
                      <button key={r} onClick={() => setResults({ ...results, [c.no]: r })}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border ${results[c.no] === r ? (r === 'uygun' ? 'bg-emerald-600 text-white border-emerald-600' : r === 'kismen' ? 'bg-amber-500 text-white border-amber-500' : r === 'uygun_degil' ? 'bg-red-600 text-white border-red-600' : 'bg-slate-600 text-white border-slate-600') : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                        {AUDIT_RESULT_LABEL[r]}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ))}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="text-sm font-bold text-slate-600">Doluluk: {Object.keys(results).length}/25</span>
            <div className="flex gap-2">
              <button onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">İptal</button>
              <button onClick={submit} disabled={busy || Object.keys(results).length < 25} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">{busy ? 'Kaydediliyor…' : 'Denetimi Tamamla'}</button>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
        {audits === null && <div className="px-4 py-6 text-center text-slate-400 text-sm">Yükleniyor…</div>}
        {audits !== null && audits.length === 0 && <div className="px-4 py-8 text-center text-slate-400 text-sm">Denetim kaydı yok.</div>}
        {(audits || []).map(a => {
          const pct = a.max_score > 0 ? Math.round((a.total_score / a.max_score) * 100) : 0;
          return (
            <div key={a.id} className="px-4 py-3 flex flex-wrap items-center gap-3">
              <span className={`w-12 h-12 rounded-full flex flex-col items-center justify-center text-[10px] font-bold leading-none ${pct >= 80 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : pct >= 60 ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-red-50 text-red-700 border border-red-200'}`}>
                <span className="text-sm">{pct}</span><span>%</span>
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-slate-900">Denetim — {fmtDay(a.audit_date)}</div>
                <div className="text-xs text-slate-500">Skor {a.total_score}/{a.max_score} · {a.performed_by}{a.note ? ` · ${a.note}` : ''}</div>
              </div>
              <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-slate-100 text-slate-600 border-slate-200">{a.status}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* 25 kriter — sunucu AUDIT_CRITERIA ile senkron (no/category/question) */
const CRITERIA: { no: number; category: string; question: string }[] = [
  { no: 1, category: 'Yasal/İdari', question: 'Ticaret sicil kayıtları güncel ve erişilebilir mi?' },
  { no: 2, category: 'Yasal/İdari', question: 'Vergi kaydı ve mükellefiyet belgeleri düzenli mi?' },
  { no: 3, category: 'Yasal/İdari', question: 'Faaliyet ruhsatı geçerli mi?' },
  { no: 4, category: 'Yasal/İdari', question: 'Çevre izin/ruhsat belgeleri mevcut mu?' },
  { no: 5, category: 'Yasal/İdari', question: 'İş güvenliği uzmanlık/hekim belgeleri geçerli mi?' },
  { no: 6, category: 'Kalite Yönetimi', question: 'ISO 9001 veya eşdeğer kalite yönetim sistemi belgesi var mı?' },
  { no: 7, category: 'Kalite Yönetimi', question: 'Kalite el kitabı / politika dokümanı yayımlanmış mı?' },
  { no: 8, category: 'Kalite Yönetimi', question: 'Üretim prosedürleri ve iş talimatları dokümante mi?' },
  { no: 9, category: 'Kalite Yönetimi', question: 'İç denetim programı uygulanıyor mu?' },
  { no: 10, category: 'Kalite Yönetimi', question: 'Düzeltici/önleyici faaliyet (CAPA) sistemi işliyor mu?' },
  { no: 11, category: 'Üretim Altyapısı', question: 'Üretim alanı ürün grubuna uygun (hijyen/düzen/aydınlatma) mı?' },
  { no: 12, category: 'Üretim Altyapısı', question: 'Ekipman önleyici bakım programı uygulanıyor mu?' },
  { no: 13, category: 'Üretim Altyapısı', question: 'Ölçüm aletleri kalibrasyon kayıtları güncel mi?' },
  { no: 14, category: 'Üretim Altyapısı', question: 'Beyan edilen kapasite, tesis ölçüsüyle tutarlı mı?' },
  { no: 15, category: 'Üretim Altyapısı', question: 'Üretim hatları ve ürün grupları fiili üretimle eşleşiyor mu?' },
  { no: 16, category: 'İş Güvenliği/Çevre', question: 'KİK (kişisel koruyucu donanım) kullanımı yeterli mi?' },
  { no: 17, category: 'İş Güvenliği/Çevre', question: 'Acil durum/tahliye planı asılı ve biliniyor mu?' },
  { no: 18, category: 'İş Güvenliği/Çevre', question: 'Atık yönetimi ve bertaraf kayıtları düzenli mi?' },
  { no: 19, category: 'İş Güvenliği/Çevre', question: 'Girdi/enerji tüketim takibi yapılıyor mu?' },
  { no: 20, category: 'İş Güvenliği/Çevre', question: 'İş kazası kayıtları tutuluyor mu?' },
  { no: 21, category: 'İhracat Hazırlığı', question: 'İhracat deneyimi (ülke/terminal kayıtları) belgelenmiş mi?' },
  { no: 22, category: 'İhracat Hazırlığı', question: 'Hedef ülke sertifikaları (CE vb.) mevcut mu?' },
  { no: 23, category: 'İhracat Hazırlığı', question: 'Numune/protokol onay süreci tanımlı mı?' },
  { no: 24, category: 'İhracat Hazırlığı', question: 'Paketleme ve etiketleme standartları uygulanıyor mu?' },
  { no: 25, category: 'İhracat Hazırlığı', question: 'Lojistik/vedya kabiliyeti (konteyner yükleme vb.) yeterli mi?' },
];

/* ── Ürünler (P1.3 — ürün kartı + versiyonlama + admin onay akışı) ── */
interface ProductRow {
  id: string; code: string | null; name: string; category_id: string | null; category_name?: string | null;
  hs_code: string | null; description: string | null; unit: string | null; moq_quantity: number | null; moq_note: string | null;
  lead_time_days: number | null; price_min: number | null; price_max: number | null; price_currency: string | null;
  specs: { label: string; value: string }[]; status: string; status_note: string | null; version_no: number;
  published_by: string | null; published_at: string | null; created_at: string; updated_at: string | null;
}
interface CategoryRow { id: string; name: string; sort_order: number; active: boolean }
interface VersionRow { id: string; version_no: number; payload: Record<string, unknown>; changed_by: string | null; created_at: string }

const emptyProductForm = { code: '', name: '', categoryId: '', hsCode: '', unit: 'adet', moqQuantity: '', moqNote: '', leadTimeDays: '', priceMin: '', priceMax: '', priceCurrency: 'USD', description: '' };

export function ProducerProductsSection({ apiBase, perms, flash, internal }: { apiBase: string; perms: ProducerPerms; flash: (m: string, err?: boolean) => void; internal: boolean }) {
  const canEdit = !!perms.products?.e;
  const [items, setItems] = useState<ProductRow[] | null>(null);
  const [cats, setCats] = useState<CategoryRow[]>([]);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ ...emptyProductForm });
  const [specs, setSpecs] = useState<{ label: string; value: string }[]>([]);
  const [versions, setVersions] = useState<{ productId: string; name: string; rows: VersionRow[] } | null>(null);
  const companyId = companyIdFor(internal);
  const qs = internal && companyId ? `?companyId=${companyId}` : '';

  const load = useCallback(async () => {
    try {
      const [p, c] = await Promise.all([
        apiRequest(`${apiBase}/products${qs}`),
        apiRequest(`${apiBase}/product-categories${qs}`),
      ]);
      setItems(p.products); setCats(c.categories);
    } catch (e) { setError(e instanceof Error ? e.message : 'Ürünler alınamadı.'); }
  }, [apiBase, qs]);
  useEffect(() => { load(); }, [load]);

  const openEdit = (p: ProductRow) => {
    setEditId(p.id);
    setForm({
      code: p.code || '', name: p.name, categoryId: p.category_id || '', hsCode: p.hs_code || '', unit: p.unit || 'adet',
      moqQuantity: p.moq_quantity === null || p.moq_quantity === undefined ? '' : String(p.moq_quantity),
      moqNote: p.moq_note || '', leadTimeDays: p.lead_time_days === null || p.lead_time_days === undefined ? '' : String(p.lead_time_days),
      priceMin: p.price_min === null || p.price_min === undefined ? '' : String(p.price_min),
      priceMax: p.price_max === null || p.price_max === undefined ? '' : String(p.price_max),
      priceCurrency: p.price_currency || 'USD', description: p.description || '',
    });
    setSpecs(Array.isArray(p.specs) ? p.specs : []);
    setShowForm(true); setError('');
  };

  const save = async () => {
    if (!form.name.trim()) { setError('Ürün adı zorunlu.'); return; }
    setBusy(true); setError('');
    try {
      const body: Record<string, unknown> = { ...form, specs };
      if (editId) await apiRequest(`${apiBase}/products/${editId}${qs}`, { method: 'PATCH', body: JSON.stringify(body) });
      else await apiRequest(`${apiBase}/products${qs}`, { method: 'POST', body: JSON.stringify(body) });
      flash(editId ? 'Ürün güncellendi (yeni sürüm kaydedildi).' : 'Ürün eklendi.');
      setShowForm(false); setEditId(null); setForm({ ...emptyProductForm }); setSpecs([]);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Kaydedilemedi.'); }
    finally { setBusy(false); }
  };

  const setStatus = async (p: ProductRow, status: string) => {
    setBusy(true); setError('');
    try {
      await apiRequest(`${apiBase}/products/${p.id}${qs}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      flash(status === 'onay_bekliyor' ? 'Yayın talebi EXIMERA iç birimine gönderildi.' : status === 'taslak' ? 'Ürün taslağa çekildi.' : 'Ürün arşivlendi.');
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Durum değiştirilemedi.'); }
    finally { setBusy(false); }
  };

  const removeProd = async (p: ProductRow) => {
    if (!window.confirm(`"${p.name}" silinsin mi? (sürüm geçmişiyle birlikte gizlenir)`)) return;
    try { await apiRequest(`${apiBase}/products/${p.id}${qs}`, { method: 'DELETE' }); flash('Ürün silindi.'); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Silinemedi.'); }
  };

  const openVersions = async (p: ProductRow) => {
    try {
      const r = await apiRequest(`${apiBase}/products/${p.id}/versions${qs}`);
      setVersions({ productId: p.id, name: p.name, rows: r.versions });
    } catch (e) { setError(e instanceof Error ? e.message : 'Sürüm geçmişi alınamadı.'); }
  };

  const statusBadge = (st: string) => st === 'yayinda'
    ? <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-emerald-50 text-emerald-700 border-emerald-200">YAYINDA ✓</span>
    : st === 'onay_bekliyor' ? <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-amber-50 text-amber-700 border-amber-200">ONAY BEKLİYOR</span>
    : st === 'reddedildi' ? <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-red-50 text-red-700 border-red-200">REDDEDİLDİ</span>
    : st === 'arsiv' ? <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-slate-100 text-slate-500 border-slate-200">ARŞİV</span>
    : <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-slate-100 text-slate-600 border-slate-200">TASLAK</span>;
  const money = (p: ProductRow) => p.price_min === null && p.price_max === null ? '—' : `${p.price_min ?? '…'}–${p.price_max ?? '…'} ${p.price_currency || ''}`;

  const inpCls = 'w-full px-3 py-2 rounded-lg border border-slate-300 text-sm';
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold text-slate-900">Ürün Kartları</h2>
        {canEdit && !showForm && <button onClick={() => { setEditId(null); setForm({ ...emptyProductForm }); setSpecs([]); setShowForm(true); }} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold"><Plus size={14} /> Ürün Ekle</button>}
      </div>
      <p className="text-sm text-slate-500">Ürün kartı: kategori (EXIMERA yönetimi), HS/GTİP, MOQ, termin, fiyat aralığı ve teknik özellikler. Her içerik değişikliği yeni sürüm oluşturur; yayınlama EXIMERA iç birimi onayıyla.</p>
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
      {showForm && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Ürün Adı *</span><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Ürün Kodu</span><input value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Kategori (EXIMERA yönetimi)</span>
              <select value={form.categoryId} onChange={e => setForm({ ...form, categoryId: e.target.value })} className={inpCls}>
                <option value="">— seçilmedi —</option>
                {cats.filter(c => c.active).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">HS/GTİP Kodu</span><input value={form.hsCode} onChange={e => setForm({ ...form, hsCode: e.target.value })} placeholder="6109.10" className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Birim</span><input value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Termin (gün)</span><input type="number" min={1} max={730} value={form.leadTimeDays} onChange={e => setForm({ ...form, leadTimeDays: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">MOQ (minimum sipariş)</span><input type="number" min={0} value={form.moqQuantity} onChange={e => setForm({ ...form, moqQuantity: e.target.value })} className={inpCls} /></label>
            <label className="block sm:col-span-2"><span className="block text-xs font-bold text-slate-600 mb-1">MOQ Notu</span><input value={form.moqNote} onChange={e => setForm({ ...form, moqNote: e.target.value })} placeholder="örn. karışık model sepete uygun" className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Fiyat Alt</span><input type="number" min={0} value={form.priceMin} onChange={e => setForm({ ...form, priceMin: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Fiyat Üst</span><input type="number" min={0} value={form.priceMax} onChange={e => setForm({ ...form, priceMax: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Para Birimi</span>
              <select value={form.priceCurrency} onChange={e => setForm({ ...form, priceCurrency: e.target.value })} className={inpCls}>
                {['USD', 'EUR', 'TRY', 'GBP'].map(c => <option key={c} value={c}>{c}</option>)}
              </select></label>
          </div>
          <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Açıklama</span><textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={3} className={inpCls} /></label>
          <div>
            <span className="block text-xs font-bold text-slate-600 mb-1">Teknik Özellikler (en fazla 30)</span>
            <div className="space-y-2">
              {specs.map((sp, i) => (
                <div key={i} className="flex gap-2">
                  <input value={sp.label} onChange={e => setSpecs(specs.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} placeholder="özellik (örn. Kumaş)" className={inpCls} />
                  <input value={sp.value} onChange={e => setSpecs(specs.map((x, j) => j === i ? { ...x, value: e.target.value } : x))} placeholder="değer (örn. %100 pamuk)" className={inpCls} />
                  <button onClick={() => setSpecs(specs.filter((_, j) => j !== i))} className="px-2 rounded-lg border border-slate-300 text-slate-500 hover:bg-slate-50"><X size={14} /></button>
                </div>
              ))}
              {specs.length < 30 && <button onClick={() => setSpecs([...specs, { label: '', value: '' }])} className="text-xs font-bold text-blue-600 hover:underline">+ özellik ekle</button>}
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={() => { setShowForm(false); setEditId(null); }} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">İptal</button>
            <button onClick={save} disabled={busy || !form.name.trim()} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">{busy ? 'Kaydediliyor…' : editId ? 'Güncelle (yeni sürüm)' : 'Kaydet'}</button>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
            <tr><th className="px-4 py-3">Ürün</th><th className="px-4 py-3">Kategori / HS</th><th className="px-4 py-3">MOQ / Termin</th><th className="px-4 py-3">Fiyat</th><th className="px-4 py-3">Durum</th><th className="px-4 py-3 text-right">İşlem</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items === null && <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Yükleniyor…</td></tr>}
            {items !== null && items.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Ürün kaydı yok. İlk ürün kartını ekleyin.</td></tr>}
            {(items || []).map(p => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="px-4 py-3"><div className="font-bold text-slate-900 flex items-center gap-2"><PackageIcon size={14} className="text-slate-400" /> {p.name}</div>
                  <div className="text-xs text-slate-500">{p.code || '—'} · v{p.version_no}{p.updated_at ? ` · güncelleme ${fmtDay(p.updated_at)}` : ''}</div></td>
                <td className="px-4 py-3 text-xs text-slate-600">{p.category_name || '—'}<br />HS: {p.hs_code || '—'}</td>
                <td className="px-4 py-3 text-xs text-slate-600">{p.moq_quantity !== null ? `${p.moq_quantity} ${p.unit || ''}` : '—'}{p.moq_note ? ` (${p.moq_note})` : ''}<br />termin: {p.lead_time_days !== null ? `${p.lead_time_days} gün` : '—'}</td>
                <td className="px-4 py-3 text-xs font-semibold text-slate-700">{money(p)}</td>
                <td className="px-4 py-3">{statusBadge(p.status)}{p.status_note && <div className="text-[11px] text-slate-500 mt-1">{p.status_note}</div>}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1.5 flex-wrap">
                    <button onClick={() => openVersions(p)} className="px-2 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"><span className="inline-flex items-center gap-1"><History size={12} /> Sürümler</span></button>
                    {canEdit && <button onClick={() => openEdit(p)} className="px-2 py-1.5 rounded-lg text-xs font-bold text-blue-600 hover:bg-blue-50"><span className="inline-flex items-center gap-1"><Pencil size={12} /> Düzenle</span></button>}
                    {canEdit && (p.status === 'taslak' || p.status === 'reddedildi' || p.status === 'arsiv') && <button disabled={busy} onClick={() => setStatus(p, 'onay_bekliyor')} className="px-2 py-1.5 rounded-lg text-xs font-bold text-emerald-600 hover:bg-emerald-50 disabled:opacity-50"><span className="inline-flex items-center gap-1"><Send size={12} /> Yayın Talebi</span></button>}
                    {canEdit && p.status === 'onay_bekliyor' && <button disabled={busy} onClick={() => setStatus(p, 'taslak')} className="px-2 py-1.5 rounded-lg text-xs font-bold text-amber-600 hover:bg-amber-50 disabled:opacity-50">Taslağa Çek</button>}
                    {canEdit && p.status !== 'arsiv' && p.status !== 'yayinda' && <button disabled={busy} onClick={() => setStatus(p, 'arsiv')} className="px-2 py-1.5 rounded-lg text-xs font-bold text-slate-500 hover:bg-slate-100 disabled:opacity-50">Arşivle</button>}
                    {canEdit && p.status !== 'yayinda' && <button onClick={() => removeProd(p)} className="px-2 py-1.5 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50"><Trash2 size={12} /></button>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {versions && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setVersions(null)}>
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto p-6 space-y-3" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">Sürüm Geçmişi — {versions.name}</h3>
              <button onClick={() => setVersions(null)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>
            {versions.rows.map(v => (
              <div key={v.id} className="rounded-xl border border-slate-200 p-3">
                <div className="text-xs font-bold text-slate-700">v{v.version_no} · {fmtDay(v.created_at)} · {v.changed_by || '—'}</div>
                <div className="mt-1 text-xs text-slate-600 grid grid-cols-2 gap-x-4">
                  <span>Ad: {String(v.payload.name || '—')}</span>
                  <span>HS: {String(v.payload.hsCode || '—')}</span>
                  <span>MOQ: {String(v.payload.moqQuantity ?? '—')} {String(v.payload.unit || '')}</span>
                  <span>Termin: {v.payload.leadTimeDays ? `${String(v.payload.leadTimeDays)} gün` : '—'}</span>
                  <span>Fiyat: {String(v.payload.priceMin ?? '—')}–{String(v.payload.priceMax ?? '—')} {String(v.payload.priceCurrency || '')}</span>
                  <span>Kategori: {cats.find(c => c.id === v.payload.categoryId)?.name || '—'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Kapasite Planı (P1.3 — plan/gerçekleşen + kullanım) ── */
interface CapacityPlanRow { id: string; factory_id: string; factory_name: string | null; period: string; planned_monthly: number | null; actual_monthly: number | null; note: string | null; created_by: string | null; created_at: string; utilization: number | null }

export function ProducerCapacitySection({ apiBase, perms, flash, internal }: { apiBase: string; perms: ProducerPerms; flash: (m: string, err?: boolean) => void; internal: boolean }) {
  const canEdit = !!perms.capacity?.e;
  const [plans, setPlans] = useState<CapacityPlanRow[] | null>(null);
  const [factories, setFactories] = useState<{ id: string; name: string }[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ factoryId: '', period: '', plannedMonthly: '', actualMonthly: '', note: '' });
  const companyId = companyIdFor(internal);
  const qs = internal && companyId ? `?companyId=${companyId}` : '';

  const load = useCallback(async () => {
    try {
      const [p, f] = await Promise.all([
        apiRequest(`${apiBase}/capacity-plans${qs}`),
        apiRequest(`${apiBase}/factories${qs}`),
      ]);
      setPlans(p.plans); setFactories(f.factories || []);
    } catch (e) { setError(e instanceof Error ? e.message : 'Kapasite verileri alınamadı.'); }
  }, [apiBase, qs]);
  useEffect(() => { load(); }, [load]);

  const save = async () => {
    if (!form.factoryId || !form.period) { setError('Fabrika ve dönem zorunlu.'); return; }
    setBusy(true); setError('');
    try {
      const r = await apiRequest(`${apiBase}/capacity-plans${qs}`, { method: 'POST', body: JSON.stringify({ ...form }) });
      flash(r.created ? 'Kapasite planı kaydedildi.' : 'Kapasite planı güncellendi.');
      setForm({ factoryId: form.factoryId, period: '', plannedMonthly: '', actualMonthly: '', note: '' });
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Kaydedilemedi.'); }
    finally { setBusy(false); }
  };

  const utilBadge = (u: number | null) => {
    if (u === null) return <span className="text-xs text-slate-400">—</span>;
    const tone = u > 100 ? 'bg-red-50 text-red-700 border-red-200' : u >= 80 ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200';
    return <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${tone}`}>%{u}</span>;
  };
  const inpCls = 'w-full px-3 py-2 rounded-lg border border-slate-300 text-sm';
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2"><GaugeIcon size={18} className="text-blue-600" /> Kapasite Planı</h2>
      <p className="text-sm text-slate-500">Fabrika bazında aylık planlanan / gerçekleşen üretim kapasitesi. Kullanım %100'ü aşarsa kırmızı uyarı — P1.5 üretim planı (WIP) bu veriyle beslenecek.</p>
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
      {canEdit && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Fabrika *</span>
              <select value={form.factoryId} onChange={e => setForm({ ...form, factoryId: e.target.value })} className={inpCls}>
                <option value="">— seç —</option>
                {factories.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
              </select></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Dönem * (ay)</span><input type="month" value={form.period} onChange={e => setForm({ ...form, period: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Planlanan (aylık)</span><input type="number" min={0} value={form.plannedMonthly} onChange={e => setForm({ ...form, plannedMonthly: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Gerçekleşen</span><input type="number" min={0} value={form.actualMonthly} onChange={e => setForm({ ...form, actualMonthly: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Not</span><input value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} className={inpCls} /></label>
          </div>
          <div className="flex justify-end"><button onClick={save} disabled={busy || !form.factoryId || !form.period} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">{busy ? 'Kaydediliyor…' : 'Kaydet'}</button></div>
          <p className="text-xs text-slate-400">Aynı fabrika + dönem tekrar kaydedilirse mevcut plan güncellenir (geçmiş üzerine yazılmaz, tek kayıt).</p>
        </div>
      )}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
            <tr><th className="px-4 py-3">Dönem</th><th className="px-4 py-3">Fabrika</th><th className="px-4 py-3">Planlanan</th><th className="px-4 py-3">Gerçekleşen</th><th className="px-4 py-3">Kullanım</th><th className="px-4 py-3">Not</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {plans === null && <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Yükleniyor…</td></tr>}
            {plans !== null && plans.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Kapasite planı kaydı yok.</td></tr>}
            {(plans || []).map(p => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-bold text-slate-900">{p.period}</td>
                <td className="px-4 py-3 text-slate-600">{p.factory_name || '—'}</td>
                <td className="px-4 py-3 text-slate-600">{p.planned_monthly ?? '—'}</td>
                <td className="px-4 py-3 text-slate-600">{p.actual_monthly ?? '—'}</td>
                <td className="px-4 py-3">{utilBadge(p.utilization)}</td>
                <td className="px-4 py-3 text-xs text-slate-500">{p.note || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── RFQ / Teklifler (P1.4 — EXM-RFQ + EXM-QUO; alıcı kimliği üreticiye ASLA gösterilmez) ── */
interface RfqListRow {
  id: string; rfq_no: string; title: string; category_id: string | null; sector: string | null; description: string | null;
  quantity: number | null; quantity_unit: string | null; target_price: number | null; target_currency: string | null;
  delivery_country: string | null; delivery_city: string | null; deadline: string | null; incoterm: string | null;
  status: string; created_at: string; updated_at?: string | null;
  assign_count?: number; quote_count?: number;
  assignment_note?: string | null; assigned_at?: string | null;
  quote_id?: string | null; quote_status?: string | null; quote_version_no?: number | null; quote_price?: number | null; quote_currency?: string | null; quote_decision_note?: string | null;
  buyer_name?: string | null; buyer_contact?: string | null; buyer_email?: string | null; buyer_phone?: string | null; buyer_ref?: string | null; internal_note?: string | null;
  company_name?: string | null;
}
interface QuoteAdminRow {
  id: string; quote_no: string; company_name: string | null; rfq_no?: string; rfq_title?: string;
  status: string; price: number | null; currency: string | null; lead_time_days: number | null; valid_until: string | null;
  note: string | null; version_no: number; decision_note: string | null; decided_by: string | null; decided_at: string | null; created_at: string;
}
interface CompanyPick { id: string; name: string }

const RFQ_STATUS_LABEL: Record<string, string> = { taslak: 'Taslak', atanmis: 'Atandı — Teklif Bekleniyor', teklif_alindi: 'Teklif Alındı', tamamlandi: 'Tamamlandı', iptal: 'İptal' };
const QUOTE_STATUS_LABEL: Record<string, string> = { gonderildi: 'Gönderildi', revize: 'Revizyon İstendi', kabul: 'KABUL EDİLDİ ✓', red: 'Reddedildi', cekildi: 'Çekildi' };
const QUOTE_STATUS_TONE: Record<string, string> = {
  gonderildi: 'bg-blue-50 text-blue-700 border-blue-200', revize: 'bg-amber-50 text-amber-700 border-amber-200',
  kabul: 'bg-emerald-50 text-emerald-700 border-emerald-200', red: 'bg-red-50 text-red-700 border-red-200', cekildi: 'bg-slate-100 text-slate-500 border-slate-200',
};
const RFQ_STATUS_TONE: Record<string, string> = {
  taslak: 'bg-slate-100 text-slate-600 border-slate-200', atanmis: 'bg-blue-50 text-blue-700 border-blue-200',
  teklif_alindi: 'bg-violet-50 text-violet-700 border-violet-200', tamamlandi: 'bg-emerald-50 text-emerald-700 border-emerald-200', iptal: 'bg-red-50 text-red-700 border-red-200',
};
const emptyRfqForm = { title: '', categoryId: '', sector: '', description: '', quantity: '', quantityUnit: 'adet', targetPrice: '', targetCurrency: 'USD', deliveryCountry: 'Türkiye', deliveryCity: '', deadline: '', incoterm: '', buyerName: '', buyerContact: '', buyerEmail: '', buyerPhone: '', buyerRef: '', internalNote: '' };
const emptyQuoteForm = { price: '', currency: 'USD', leadTimeDays: '', validUntil: '', note: '' };

export function ProducerRfqSection({ apiBase, perms, flash, internal }: { apiBase: string; perms: ProducerPerms; flash: (m: string, err?: boolean) => void; internal: boolean }) {
  const canEdit = internal || !!perms.rfq?.e;
  const [rfqs, setRfqs] = useState<RfqListRow[] | null>(null);
  const [companies, setCompanies] = useState<CompanyPick[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showRfqForm, setShowRfqForm] = useState(false);
  const [rfqForm, setRfqForm] = useState({ ...emptyRfqForm });
  const [cats, setCats] = useState<CategoryRow[]>([]);
  const [assignFor, setAssignFor] = useState<RfqListRow | null>(null);
  const [assignPick, setAssignPick] = useState<string[]>([]);
  const [assignNote, setAssignNote] = useState('');
  const [detailFor, setDetailFor] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ rfq: RfqListRow; assignments: Array<{ id: string; company_name: string | null; status: string; note: string | null }>; quotes: QuoteAdminRow[] } | null>(null);
  const [quoteFormFor, setQuoteFormFor] = useState<RfqListRow | null>(null);
  const [quoteForm, setQuoteForm] = useState({ ...emptyQuoteForm });
  const [decisionNote, setDecisionNote] = useState('');
  const companyId = companyIdFor(internal);
  const qs = internal && companyId ? `?companyId=${companyId}` : '';

  const load = useCallback(async () => {
    try {
      const r = await apiRequest(`${apiBase}/rfqs${qs}`);
      setRfqs(r.rfqs);
      if (internal) {
        const [c, k] = await Promise.all([apiRequest(`${apiBase}/companies${qs}`), apiRequest(`${apiBase}/product-categories${qs}`)]);
        setCompanies(c.companies || []); setCats(k.categories || []);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'RFQ listesi alınamadı.'); }
  }, [apiBase, qs, internal]);
  useEffect(() => { load(); }, [load]);

  const openQuote = (rfq: RfqListRow) => {
    setQuoteFormFor(rfq);
    setQuoteForm(rfq.quote_id ? { price: rfq.quote_price !== null && rfq.quote_price !== undefined ? String(rfq.quote_price) : '', currency: rfq.quote_currency || 'USD', leadTimeDays: '', validUntil: '', note: '' } : { ...emptyQuoteForm });
  };
  const submitQuote = async () => {
    if (!quoteFormFor) return;
    if (!quoteForm.price.trim()) { setError('Teklif fiyatı zorunlu.'); return; }
    setBusy(true); setError('');
    try {
      if (quoteFormFor.quote_id) {
        await apiRequest(`${apiBase}/quotes/${quoteFormFor.quote_id}${qs}`, { method: 'PATCH', body: JSON.stringify(quoteForm) });
        flash(`Teklif güncellendi (v${(quoteFormFor.quote_version_no || 1) + 1}).`);
      } else {
        const r = await apiRequest(`${apiBase}/quotes${qs}`, { method: 'POST', body: JSON.stringify({ rfqId: quoteFormFor.id, ...quoteForm }) });
        flash(`Teklif gönderildi (${r.quoteNo}).`);
      }
      setQuoteFormFor(null); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Teklif gönderilemedi.'); }
    finally { setBusy(false); }
  };
  const withdraw = async (rfq: RfqListRow) => {
    if (!rfq.quote_id || !window.confirm('Teklifiniz çekilsin mi?')) return;
    try { await apiRequest(`${apiBase}/quotes/${rfq.quote_id}${qs}`, { method: 'PATCH', body: JSON.stringify({ status: 'cekildi' }) }); flash('Teklif çekildi.'); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Çekilemedi.'); }
  };
  const openVersions = async (quoteId: string) => {
    try { const r = await apiRequest(`${apiBase}/quotes/${quoteId}/versions${qs}`); setDetail({ rfq: { id: '', rfq_no: '', title: 'Sürüm Geçmişi', status: '', category_id: null, sector: null, description: null, quantity: null, quantity_unit: null, target_price: null, target_currency: null, delivery_country: null, delivery_city: null, deadline: null, incoterm: null, created_at: '' }, assignments: [], quotes: r.versions.map((v: { version_no: number; payload: Record<string, unknown>; changed_by: string | null; created_at: string }) => ({ id: String(v.version_no), quote_no: `v${v.version_no} · ${fmtDay(v.created_at)} · ${v.changed_by || '—'}`, company_name: null, status: String(v.payload.price ?? '—') + ' ' + String(v.payload.currency || ''), price: null, currency: null, lead_time_days: (v.payload.leadTimeDays as number) ?? null, valid_until: (v.payload.validUntil as string) || null, note: (v.payload.note as string) || null, version_no: v.version_no, decision_note: null, decided_by: null, decided_at: null, created_at: v.created_at })) }); }
    catch (e) { setError(e instanceof Error ? e.message : 'Sürümler alınamadı.'); }
  };

  // ── admin işlemleri ──
  const createRfq = async () => {
    if (!rfqForm.title.trim()) { setError('Başlık zorunlu.'); return; }
    setBusy(true); setError('');
    try {
      const r = await apiRequest(`${apiBase}/rfqs${qs}`, { method: 'POST', body: JSON.stringify(rfqForm) });
      flash(`RFQ oluşturuldu (${r.rfqNo}). Şimdi firma atayın.`);
      setShowRfqForm(false); setRfqForm({ ...emptyRfqForm }); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'RFQ kaydedilemedi.'); }
    finally { setBusy(false); }
  };
  const openDetail = async (rfq: RfqListRow) => {
    try {
      const r = await apiRequest(`${apiBase}/rfqs/${rfq.id}${qs}`);
      setDetail({ rfq: r.rfq, assignments: r.assignments || [], quotes: r.quotes || [] });
      setDecisionNote('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Detay alınamadı.'); }
  };
  const reloadDetail = async (rfqId: string) => { const r = await apiRequest(`${apiBase}/rfqs/${rfqId}${qs}`); setDetail({ rfq: r.rfq, assignments: r.assignments || [], quotes: r.quotes || [] }); };
  const assign = async () => {
    if (!assignFor || !assignPick.length) { setError('En az bir firma seçin.'); return; }
    setBusy(true); setError('');
    try {
      const r = await apiRequest(`${apiBase}/rfqs/${assignFor.id}/assign${qs}`, { method: 'POST', body: JSON.stringify({ companyIds: assignPick, note: assignNote || undefined }) });
      flash(`${r.added} firmaya atandı (toplam istek ${r.total}).`);
      setAssignFor(null); setAssignPick([]); setAssignNote(''); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Atama başarısız.'); }
    finally { setBusy(false); }
  };
  const decide = async (quoteId: string, status: 'kabul' | 'red' | 'revize') => {
    setBusy(true); setError('');
    try {
      await apiRequest(`${apiBase}/quotes/${quoteId}${qs}`, { method: 'PATCH', body: JSON.stringify({ status, decisionNote: decisionNote || undefined }) });
      flash(status === 'kabul' ? 'Teklif kabul edildi — RFQ tamamlandı.' : status === 'red' ? 'Teklif reddedildi.' : 'Revizyon istendi.');
      if (detail?.rfq.id) await reloadDetail(detail.rfq.id);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Karar uygulanamadı.'); }
    finally { setBusy(false); }
  };
  const convertQuote = async (quoteId: string) => {
    setBusy(true); setError('');
    try {
      const r = await apiRequest(`${apiBase}/orders${qs}`, { method: 'POST', body: JSON.stringify({ quoteId }) });
      flash(r.existing ? `Bu teklif için sipariş zaten var (${r.poNo}).` : `Sipariş oluşturuldu (${r.poNo}) — Siparişler (EXM-PO) bölümünde.`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Siparişe dönüştürülemedi.'); }
    finally { setBusy(false); }
  };
  const cancelRfq = async (rfq: RfqListRow) => {
    if (!window.confirm(`"${rfq.title}" iptal edilsin mi? (üreticiler teklif veremez)`)) return;
    try { await apiRequest(`${apiBase}/rfqs/${rfq.id}${qs}`, { method: 'PATCH', body: JSON.stringify({ status: 'iptal' }) }); flash('RFQ iptal edildi.'); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'İptal edilemedi.'); }
  };
  const removeRfq = async (rfq: RfqListRow) => {
    if (!window.confirm(`"${rfq.title}" (tamamlandı olmayan) silinsin mi?`)) return;
    try { await apiRequest(`${apiBase}/rfqs/${rfq.id}${qs}`, { method: 'DELETE' }); flash('RFQ silindi.'); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Silinemedi.'); }
  };

  const dlBadge = (d: string | null) => {
    if (!d) return null;
    const days = Math.ceil((new Date(d).getTime() - Date.now()) / 86400000);
    if (days < 0) return <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-red-50 text-red-700 border-red-200">SÜRE DOLDU</span>;
    if (days <= 7) return <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-amber-50 text-amber-700 border-amber-200">{days} gün kaldı</span>;
    return <span className="text-xs text-slate-500">son: {fmtDay(d)}</span>;
  };
  const inpCls = 'w-full px-3 py-2 rounded-lg border border-slate-300 text-sm';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold text-slate-900">{internal ? 'RFQ / Teklif Yönetimi' : 'Teklif Talepleri (RFQ)'}</h2>
        {internal && !showRfqForm && <button onClick={() => setShowRfqForm(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold"><Plus size={14} /> Yeni RFQ</button>}
      </div>
      <p className="text-sm text-slate-500">{internal
        ? 'Alıcı talebini RFQ olarak sisteme girin, uygun üreticilere atayın; gelen teklifleri kararlayın. Alıcı kimliği (ad/iletişim) üreticiye ASLA gösterilmez.'
        : 'EXIMERA tarafından iletilen teklif talepleri. Talep yanıtına alıcı kimliği dahil değildir; teklifler EXIMERA üzerinden iletilir.'}</p>
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}

      {internal && showRfqForm && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="text-sm font-bold text-slate-800">Yeni RFQ (EXM-RFQ)</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block sm:col-span-2"><span className="block text-xs font-bold text-slate-600 mb-1">Başlık *</span><input value={rfqForm.title} onChange={e => setRfqForm({ ...rfqForm, title: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Kategori</span>
              <select value={rfqForm.categoryId} onChange={e => setRfqForm({ ...rfqForm, categoryId: e.target.value })} className={inpCls}><option value="">—</option>{cats.filter(c => c.active).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Miktar</span><input type="number" min={0} value={rfqForm.quantity} onChange={e => setRfqForm({ ...rfqForm, quantity: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Birim</span><input value={rfqForm.quantityUnit} onChange={e => setRfqForm({ ...rfqForm, quantityUnit: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Hedef Fiyat</span><input type="number" min={0} value={rfqForm.targetPrice} onChange={e => setRfqForm({ ...rfqForm, targetPrice: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Para Birimi</span>
              <select value={rfqForm.targetCurrency} onChange={e => setRfqForm({ ...rfqForm, targetCurrency: e.target.value })} className={inpCls}>{['USD', 'EUR', 'TRY'].map(c => <option key={c} value={c}>{c}</option>)}</select></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Teklif Son Tarihi</span><input type="date" value={rfqForm.deadline} onChange={e => setRfqForm({ ...rfqForm, deadline: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Teslim Şekli</span>
              <select value={rfqForm.incoterm} onChange={e => setRfqForm({ ...rfqForm, incoterm: e.target.value })} className={inpCls}><option value="">—</option>{['EXW', 'FCA', 'FOB', 'CFR', 'CIF', 'DAP', 'DPU', 'DDP'].map(c => <option key={c} value={c}>{c}</option>)}</select></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Teslim Ülke</span><input value={rfqForm.deliveryCountry} onChange={e => setRfqForm({ ...rfqForm, deliveryCountry: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Teslim Şehir</span><input value={rfqForm.deliveryCity} onChange={e => setRfqForm({ ...rfqForm, deliveryCity: e.target.value })} className={inpCls} /></label>
          </div>
          <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Talep Açıklaması</span><textarea value={rfqForm.description} onChange={e => setRfqForm({ ...rfqForm, description: e.target.value })} rows={3} className={inpCls} /></label>
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3">
            <div className="text-xs font-bold text-amber-700 mb-2">⚠ Alıcı bilgileri — yalnız EXIMERA iç görünümü, üreticiye ASLA gösterilmez</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="block"><span className="block text-[11px] font-bold text-slate-600 mb-1">Alıcı / Firma</span><input value={rfqForm.buyerName} onChange={e => setRfqForm({ ...rfqForm, buyerName: e.target.value })} className={inpCls} /></label>
              <label className="block"><span className="block text-[11px] font-bold text-slate-600 mb-1">Yetkili Kişi</span><input value={rfqForm.buyerContact} onChange={e => setRfqForm({ ...rfqForm, buyerContact: e.target.value })} className={inpCls} /></label>
              <label className="block"><span className="block text-[11px] font-bold text-slate-600 mb-1">E-posta</span><input value={rfqForm.buyerEmail} onChange={e => setRfqForm({ ...rfqForm, buyerEmail: e.target.value })} className={inpCls} /></label>
              <label className="block"><span className="block text-[11px] font-bold text-slate-600 mb-1">Telefon</span><input value={rfqForm.buyerPhone} onChange={e => setRfqForm({ ...rfqForm, buyerPhone: e.target.value })} className={inpCls} /></label>
              <label className="block"><span className="block text-[11px] font-bold text-slate-600 mb-1">Alıcı Referans No</span><input value={rfqForm.buyerRef} onChange={e => setRfqForm({ ...rfqForm, buyerRef: e.target.value })} className={inpCls} /></label>
            </div>
            <label className="block mt-2"><span className="block text-[11px] font-bold text-slate-600 mb-1">İç Not (üreticiye görünmez)</span><input value={rfqForm.internalNote} onChange={e => setRfqForm({ ...rfqForm, internalNote: e.target.value })} className={inpCls} /></label>
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setShowRfqForm(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">İptal</button>
            <button onClick={createRfq} disabled={busy || !rfqForm.title.trim()} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">{busy ? 'Kaydediliyor…' : 'RFQ Oluştur'}</button>
          </div>
        </div>
      )}

      {internal && assignFor && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-5 space-y-3">
          <div className="text-sm font-bold text-slate-800">Firma Ata — {assignFor.title} ({assignFor.rfq_no})</div>
          <div className="max-h-48 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {companies.map(c => (
              <label key={c.id} className="flex items-center gap-2 text-sm bg-white rounded-lg border border-slate-200 px-3 py-2 cursor-pointer">
                <input type="checkbox" checked={assignPick.includes(c.id)} onChange={e => setAssignPick(e.target.checked ? [...assignPick, c.id] : assignPick.filter(x => x !== c.id))} />
                <span className="truncate">{c.name}</span>
              </label>
            ))}
          </div>
          <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Üreticiye görünen not (alıcı bilgisi YAZMAYIN)</span><input value={assignNote} onChange={e => setAssignNote(e.target.value)} placeholder="örn. numune gereklidir, teklifinizi EXIMERA üzerinden iletin" className={inpCls} /></label>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setAssignFor(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">Vazgeç</button>
            <button onClick={assign} disabled={busy || !assignPick.length} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">Ata ({assignPick.length})</button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {rfqs === null && <div className="rounded-2xl border border-slate-200 bg-white px-4 py-6 text-center text-slate-400 text-sm">Yükleniyor…</div>}
        {rfqs !== null && rfqs.length === 0 && <div className="rounded-2xl border border-slate-200 bg-white px-4 py-8 text-center text-slate-400 text-sm">{internal ? 'RFQ kaydı yok. İlk talebi oluşturun.' : 'Size atanmış teklif talebi yok.'}</div>}
        {(rfqs || []).map(r => (
          <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
            <div className="flex flex-wrap items-center gap-2 justify-between">
              <div className="min-w-0">
                <div className="font-bold text-slate-900 flex items-center gap-2"><FileText size={15} className="text-blue-600" /> <span className="font-mono text-xs text-slate-500">{r.rfq_no}</span> {r.title}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {r.quantity !== null ? `Miktar: ${r.quantity} ${r.quantity_unit || ''} · ` : ''}{r.target_price !== null ? `hedef: ${r.target_price} ${r.target_currency || ''} · ` : ''}{[r.delivery_city, r.delivery_country].filter(Boolean).join(', ') || 'teslim yeri belirtilmedi'}{r.incoterm ? ` · ${r.incoterm}` : ''}
                </div>
                {r.description && <div className="text-xs text-slate-600 mt-1 whitespace-pre-wrap">{r.description.slice(0, 240)}</div>}
                {r.assignment_note && <div className="text-xs text-blue-700 mt-1">EXIMERA notu: {r.assignment_note}</div>}
                {r.quote_decision_note && <div className="text-xs text-amber-700 mt-1">EXIMERA geri bildirimi: {r.quote_decision_note}</div>}
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${RFQ_STATUS_TONE[r.status] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>{RFQ_STATUS_LABEL[r.status] || r.status}</span>
                  {dlBadge(r.deadline)}
                </div>
                {internal && <div className="text-[11px] text-slate-400">{r.assign_count ?? 0} firma · {r.quote_count ?? 0} teklif</div>}
                {!internal && r.quote_status && <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${QUOTE_STATUS_TONE[r.quote_status] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>Teklifim: {QUOTE_STATUS_LABEL[r.quote_status] || r.quote_status}{r.quote_version_no ? ` v${r.quote_version_no}` : ''}</span>}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              {internal && <>
                <button onClick={() => openDetail(r)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50">Detay & Karar</button>
                {r.status !== 'tamamlandi' && r.status !== 'iptal' && <button onClick={() => { setAssignFor(r); setAssignPick([]); setAssignNote(''); }} className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-blue-600 hover:bg-blue-50">Firma Ata</button>}
                {r.status !== 'tamamlandi' && r.status !== 'iptal' && <button onClick={() => cancelRfq(r)} className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-amber-600 hover:bg-amber-50">İptal</button>}
                {r.status !== 'tamamlandi' && <button onClick={() => removeRfq(r)} className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50"><Trash2 size={12} /></button>}
              </>}
              {!internal && <>
                {canEdit && r.quote_id && r.quote_status && ['gonderildi', 'revize'].includes(r.quote_status) && r.status !== 'iptal' && r.status !== 'tamamlandi' && <button onClick={() => openQuote(r)} className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-blue-600 hover:bg-blue-50"><span className="inline-flex items-center gap-1"><Pencil size={12} /> Güncelle</span></button>}
                {canEdit && !r.quote_id && ['atanmis', 'teklif_alindi'].includes(r.status) && <button onClick={() => openQuote(r)} className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"><span className="inline-flex items-center gap-1"><Send size={12} /> Teklif Ver</span></button>}
                {r.quote_id && r.quote_status && ['gonderildi', 'revize'].includes(r.quote_status) && <button onClick={() => withdraw(r)} className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-amber-600 hover:bg-amber-50">Çekil</button>}
                {r.quote_id && <button onClick={() => openVersions(r.quote_id!)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50"><span className="inline-flex items-center gap-1"><History size={12} /> Sürümler</span></button>}
              </>}
            </div>
          </div>
        ))}
      </div>

      {quoteFormFor && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setQuoteFormFor(null)}>
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[80vh] overflow-y-auto p-6 space-y-3" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">{quoteFormFor.quote_id ? 'Teklifi Güncelle' : 'Teklif Ver'} — {quoteFormFor.rfq_no}</h3>
              <button onClick={() => setQuoteFormFor(null)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>
            {quoteFormFor.quote_decision_note && <div className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">EXIMERA geri bildirimi: {quoteFormFor.quote_decision_note}</div>}
            <div className="grid grid-cols-2 gap-3">
              <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Teklif Fiyatı *</span><input type="number" min={0} value={quoteForm.price} onChange={e => setQuoteForm({ ...quoteForm, price: e.target.value })} className={inpCls} /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Para Birimi</span>
                <select value={quoteForm.currency} onChange={e => setQuoteForm({ ...quoteForm, currency: e.target.value })} className={inpCls}>{['USD', 'EUR', 'TRY'].map(c => <option key={c} value={c}>{c}</option>)}</select></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Termin (gün)</span><input type="number" min={1} max={730} value={quoteForm.leadTimeDays} onChange={e => setQuoteForm({ ...quoteForm, leadTimeDays: e.target.value })} className={inpCls} /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Teklif Geçerlilik (son gün)</span><input type="date" value={quoteForm.validUntil} onChange={e => setQuoteForm({ ...quoteForm, validUntil: e.target.value })} className={inpCls} /></label>
            </div>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Teklif Notu</span><textarea value={quoteForm.note} onChange={e => setQuoteForm({ ...quoteForm, note: e.target.value })} rows={3} className={inpCls} placeholder="kapsam, ödeme koşulları, istisnalar…" /></label>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setQuoteFormFor(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">Vazgeç</button>
              <button onClick={submitQuote} disabled={busy || !quoteForm.price.trim()} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">{busy ? 'Gönderiliyor…' : quoteFormFor.quote_id ? `Gönder (v${(quoteFormFor.quote_version_no || 1) + 1})` : 'Teklifi Gönder'}</button>
            </div>
          </div>
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setDetail(null)}>
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">{detail.rfq.title} <span className="font-mono text-sm text-slate-400">{detail.rfq.rfq_no}</span></h3>
              <button onClick={() => setDetail(null)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>
            {detail.rfq.buyer_name !== undefined && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs space-y-1">
                <div className="font-bold text-amber-700">Alıcı bilgileri (yalnız iç görünüm — üreticiye gizli)</div>
                <div className="text-slate-600">{detail.rfq.buyer_name || '—'} · {detail.rfq.buyer_contact || '—'} · {detail.rfq.buyer_email || '—'} · {detail.rfq.buyer_phone || '—'} · ref: {detail.rfq.buyer_ref || '—'}</div>
                {detail.rfq.internal_note && <div className="text-slate-500">İç not: {detail.rfq.internal_note}</div>}
              </div>
            )}
            {detail.assignments.length > 0 && (
              <div>
                <div className="text-sm font-bold text-slate-700 mb-1">Atanan Firmalar ({detail.assignments.length})</div>
                {detail.assignments.map(a => <div key={a.id} className="text-xs text-slate-600">{a.company_name || '—'} · {a.status === 'acik' ? 'açık' : a.status}{a.note ? ` · ${a.note}` : ''}</div>)}
              </div>
            )}
            <div className="flex gap-2 items-center">
              <input value={decisionNote} onChange={e => setDecisionNote(e.target.value)} placeholder="karar notu (üretici görür: revizyon gerekçesi / red gerekçesi)" className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-700 mb-2">Gelen Teklifler ({detail.quotes.length})</div>
              {detail.quotes.length === 0 && <div className="text-sm text-slate-400">Henüz teklif yok.</div>}
              <div className="space-y-2">
                {detail.quotes.map(q => (
                  <div key={q.id} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-800">{q.company_name || '—'} <span className="font-mono text-xs text-slate-400">{q.quote_no}</span></div>
                        <div className="text-xs text-slate-600">{q.price !== null ? `${q.price} ${q.currency || ''}` : '—'} · termin {q.lead_time_days ?? '—'}g · geçerlilik {q.valid_until ? fmtDay(q.valid_until) : '—'} · v{q.version_no}</div>
                        {q.note && <div className="text-xs text-slate-500 mt-1">{q.note}</div>}
                        {q.decision_note && <div className="text-xs text-amber-700 mt-1">Karar notu: {q.decision_note}</div>}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${QUOTE_STATUS_TONE[q.status] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>{QUOTE_STATUS_LABEL[q.status] || q.status}</span>
                        {['gonderildi', 'revize'].includes(q.status) && ['atanmis', 'teklif_alindi'].includes(detail.rfq.status) && <>
                          <button disabled={busy} onClick={() => decide(q.id, 'kabul')} className="px-2 py-1 rounded-lg text-xs font-bold text-emerald-600 hover:bg-emerald-50 disabled:opacity-50">Kabul</button>
                          <button disabled={busy} onClick={() => decide(q.id, 'revize')} className="px-2 py-1 rounded-lg text-xs font-bold text-amber-600 hover:bg-amber-50 disabled:opacity-50">Revizyon İste</button>
                          <button disabled={busy} onClick={() => decide(q.id, 'red')} className="px-2 py-1 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50">Reddet</button>
                        </>}
                        {q.status === 'kabul' && <button disabled={busy} onClick={() => convertQuote(q.id)} className="px-2 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">Siparişe Dönüştür</button>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Siparişler (EXM-PO) + Numuneler (P1.5) — 12 aşamalı WIP + teknik onay kapısı ── */
const WIP_STAGES: { no: number; name: string; group: string }[] = [
  { no: 1, name: 'Sipariş Kabulü & Teknik Dosya', group: 'Yönetim' },
  { no: 2, name: 'Teknik Onay (EXIMERA)', group: 'Yönetim' },
  { no: 3, name: 'Hammadde / Malzeme Temini', group: 'Tedarik' },
  { no: 4, name: 'Malzeme Giriş Kalite Kontrolü', group: 'Tedarik' },
  { no: 5, name: 'Ön Üretim Numunesi (PP Örneği)', group: 'Tedarik' },
  { no: 6, name: 'Üretim Planlama & Hat Atama', group: 'Üretim' },
  { no: 7, name: 'Seri Üretim', group: 'Üretim' },
  { no: 8, name: 'Ara (Inline) Kalite Kontrolleri', group: 'Üretim' },
  { no: 9, name: 'Final Kalite Kontrolü', group: 'Üretim' },
  { no: 10, name: 'Paketleme & Etiketleme', group: 'Çıkış' },
  { no: 11, name: 'Sevkiyat Hazırlığı', group: 'Çıkış' },
  { no: 12, name: 'Sevk / Teslim', group: 'Çıkış' },
];
interface OrderRow {
  id: string; po_no: string; quote_id: string | null; rfq_id: string | null; company_id: string;
  title: string; description: string | null; quantity: number | null; quantity_unit: string | null;
  unit_price: number | null; currency: string | null; total_amount: number | null;
  incoterm: string | null; delivery_country: string | null; delivery_city: string | null;
  order_date: string; planned_delivery_date: string | null; revised_delivery_date: string | null;
  status: string; delay_note: string | null; delay_reported_by: string | null; delay_reported_at: string | null;
  accepted_by: string | null; accepted_at: string | null; producer_note: string | null;
  decided_by: string | null; decided_at: string | null; decision_note: string | null;
  internal_note?: string | null; company_name?: string | null;
  stages_done?: number; next_stage?: number | null; tech_status?: string | null; isDelayed?: boolean; dispatch_status?: string | null; open_ncr_count?: number | null; invoice_status?: string | null; unread_messages?: number | null;
  created_at: string; updated_at: string | null;
}
interface StageRow { stage_no: number; name: string; status: string; planned_date: string | null; started_at: string | null; completed_at: string | null; note: string | null; updated_by: string | null }
interface SampleRow {
  id: string; sample_no: string; rfq_id: string | null; po_id: string | null; title: string;
  quantity: number | null; unit: string | null; note: string | null; status: string;
  courier: string | null; tracking_no: string | null; sent_date: string | null; received_date: string | null;
  decision_by: string | null; decision_at: string | null; decision_note: string | null; producer_note: string | null;
  company_name?: string | null; created_at: string;
}
const PO_STATUS_LABEL: Record<string, string> = { gonderildi: 'Onay Bekliyor', kabul: 'Kabul Edildi', reddedildi: 'Reddedildi', uretimde: 'Üretimde', hazir: 'Sevkiyata Hazır', sevk: 'Sevk Edildi', tamamlandi: 'Tamamlandı', iptal: 'İptal' };
const PO_STATUS_TONE: Record<string, string> = {
  gonderildi: 'bg-amber-50 text-amber-700 border-amber-200', kabul: 'bg-blue-50 text-blue-700 border-blue-200',
  reddedildi: 'bg-red-50 text-red-700 border-red-200', uretimde: 'bg-violet-50 text-violet-700 border-violet-200',
  hazir: 'bg-sky-50 text-sky-700 border-sky-200', sevk: 'bg-teal-50 text-teal-700 border-teal-200',
  tamamlandi: 'bg-emerald-50 text-emerald-700 border-emerald-200', iptal: 'bg-slate-100 text-slate-500 border-slate-200',
};
const SAMPLE_STATUS_LABEL: Record<string, string> = { talep: 'Talep', gonderildi: 'Sevk Edildi', alindi: 'Alındı', onaylandi: 'ONAYLANDI ✓', reddedildi: 'Reddedildi' };
const SAMPLE_STATUS_TONE: Record<string, string> = {
  talep: 'bg-amber-50 text-amber-700 border-amber-200', gonderildi: 'bg-blue-50 text-blue-700 border-blue-200',
  alindi: 'bg-slate-100 text-slate-600 border-slate-200', onaylandi: 'bg-emerald-50 text-emerald-700 border-emerald-200', reddedildi: 'bg-red-50 text-red-700 border-red-200',
};
const emptySampleForm = { companyId: '', rfqId: '', poId: '', title: '', quantity: '', unit: 'adet', note: '' };
const emptyPoForm = { companyId: '', title: '', quantity: '', quantityUnit: 'adet', unitPrice: '', currency: 'USD', leadTimeDays: '', plannedDeliveryDate: '', incoterm: '', deliveryCountry: '', deliveryCity: '', description: '' };

export function ProducerOrdersSection({ apiBase, perms, flash, internal }: { apiBase: string; perms: ProducerPerms; flash: (m: string, err?: boolean) => void; internal: boolean }) {
  const canEdit = internal || !!perms.orders?.e;
  const [orders, setOrders] = useState<OrderRow[] | null>(null);
  const [samples, setSamples] = useState<SampleRow[] | null>(null);
  const [companies, setCompanies] = useState<CompanyPick[]>([]);
  const [detail, setDetail] = useState<{ order: OrderRow; stages: StageRow[] } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showPoForm, setShowPoForm] = useState(false);
  const [poForm, setPoForm] = useState({ ...emptyPoForm });
  const [showSampleForm, setShowSampleForm] = useState(false);
  const [sampleForm, setSampleForm] = useState({ ...emptySampleForm });
  const [shipFor, setShipFor] = useState<SampleRow | null>(null);
  const [shipForm, setShipForm] = useState({ courier: '', trackingNo: '', sentDate: '' });
  const companyId = companyIdFor(internal);
  const qs = internal && companyId ? `?companyId=${companyId}` : '';

  const load = useCallback(async () => {
    try {
      const [o, sm] = await Promise.all([apiRequest(`${apiBase}/orders${qs}`), apiRequest(`${apiBase}/samples${qs}`)]);
      setOrders(o.orders); setSamples(sm.samples);
      if (internal) { const c = await apiRequest(`${apiBase}/companies${qs}`); setCompanies(c.companies || []); }
    } catch (e) { setError(e instanceof Error ? e.message : 'Siparişler alınamadı.'); }
  }, [apiBase, qs, internal]);
  useEffect(() => { load(); }, [load]);

  const openDetail = async (o: OrderRow) => {
    try { const r = await apiRequest(`${apiBase}/orders/${o.id}${qs}`); setDetail({ order: r.order, stages: r.stages }); }
    catch (e) { setError(e instanceof Error ? e.message : 'Detay alınamadı.'); }
  };
  const decideOrder = async (o: OrderRow, decision: 'kabul' | 'reddedildi') => {
    if (decision === 'reddedildi' && !window.confirm('Siparişi reddetmek istediğinizden emin misiniz?')) return;
    setBusy(true); setError('');
    try {
      const note = decision === 'reddedildi' ? window.prompt('Red gerekçesi (EXIMERA iç birimine iletilir):') || '' : '';
      await apiRequest(`${apiBase}/orders/${o.id}/accept${qs}`, { method: 'POST', body: JSON.stringify({ decision, note: note || undefined }) });
      flash(decision === 'kabul' ? 'Sipariş kabul edildi — üretim takibi açıldı.' : 'Sipariş reddedildi.');
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Karar uygulanamadı.'); }
    finally { setBusy(false); }
  };
  const updateStage = async (poId: string, stageNo: number, status: 'devam_ediyor' | 'tamamlandi') => {
    setBusy(true); setError('');
    try {
      const note = status === 'tamamlandi' ? window.prompt(`Aşama ${stageNo} tamamlanma notu (isteğe bağlı):`) || '' : '';
      await apiRequest(`${apiBase}/orders/${poId}/stages/${stageNo}${qs}`, { method: 'POST', body: JSON.stringify({ status, note: note || undefined }) });
      flash(status === 'tamamlandi' ? `Aşama ${stageNo} tamamlandı.` : `Aşama ${stageNo} başlatıldı.`);
      const r = await apiRequest(`${apiBase}/orders/${poId}${qs}`); setDetail({ order: r.order, stages: r.stages });
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Aşama güncellenemedi.'); }
    finally { setBusy(false); }
  };
  const techApprove = async (poId: string) => {
    setBusy(true); setError('');
    try {
      await apiRequest(`${apiBase}/orders/${poId}/technical-approval${qs}`, { method: 'POST', body: JSON.stringify({}) });
      flash('Teknik onay verildi — seri üretim aşamaları açıldı.');
      const r = await apiRequest(`${apiBase}/orders/${poId}${qs}`); setDetail({ order: r.order, stages: r.stages });
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Teknik onay verilemedi.'); }
    finally { setBusy(false); }
  };
  const reportDelay = async (o: OrderRow) => {
    const reason = window.prompt('Gecikme nedeni (EXIMERA iç birimine iletilir):');
    if (!reason?.trim()) return;
    const proposed = window.prompt('Önerilen yeni teslim tarihi (YYYY-AA-GG, isteğe bağlı):') || '';
    setBusy(true); setError('');
    try {
      await apiRequest(`${apiBase}/orders/${o.id}/delay${qs}`, { method: 'POST', body: JSON.stringify({ reason: reason.trim(), proposedDate: proposed.trim() || undefined }) });
      flash('Gecikme bildirildi.');
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Gecikme bildirilemedi.'); }
    finally { setBusy(false); }
  };
  const reviseDelivery = async (o: OrderRow) => {
    const d = window.prompt('Yeni teslim tarihi (YYYY-AA-GG):');
    if (!d?.trim()) return;
    setBusy(true); setError('');
    try { await apiRequest(`${apiBase}/orders/${o.id}${qs}`, { method: 'PATCH', body: JSON.stringify({ revisedDeliveryDate: d.trim() }) }); flash('Teslim tarihi revize edildi.'); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Revize edilemedi.'); }
    finally { setBusy(false); }
  };
  const createPo = async () => {
    if (!poForm.companyId || !poForm.title.trim()) { setError('Firma ve başlık zorunlu.'); return; }
    setBusy(true); setError('');
    try {
      const r = await apiRequest(`${apiBase}/orders${qs}`, { method: 'POST', body: JSON.stringify(poForm) });
      flash(`Sipariş oluşturuldu (${r.poNo}).`);
      setShowPoForm(false); setPoForm({ ...emptyPoForm }); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Sipariş kaydedilemedi.'); }
    finally { setBusy(false); }
  };
  const createSample = async () => {
    if (!sampleForm.companyId || !sampleForm.title.trim()) { setError('Firma ve numune başlığı zorunlu.'); return; }
    setBusy(true); setError('');
    try {
      const r = await apiRequest(`${apiBase}/samples${qs}`, { method: 'POST', body: JSON.stringify(sampleForm) });
      flash(`Numune talebi açıldı (${r.sampleNo}).`);
      setShowSampleForm(false); setSampleForm({ ...emptySampleForm }); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Numune kaydedilemedi.'); }
    finally { setBusy(false); }
  };
  const shipSample = async () => {
    if (!shipFor || !shipForm.courier.trim()) { setError('Kargo firması zorunlu.'); return; }
    setBusy(true); setError('');
    try {
      await apiRequest(`${apiBase}/samples/${shipFor.id}/ship${qs}`, { method: 'POST', body: JSON.stringify(shipForm) });
      flash('Numune sevk bilgileri kaydedildi.');
      setShipFor(null); setShipForm({ courier: '', trackingNo: '', sentDate: '' }); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Sevk kaydedilemedi.'); }
    finally { setBusy(false); }
  };
  const decideSample = async (s0: SampleRow, status: 'alindi' | 'onaylandi' | 'reddedildi') => {
    setBusy(true); setError('');
    try {
      const note = status === 'onaylandi' || status === 'reddedildi' ? window.prompt(status === 'reddedildi' ? 'Red gerekçesi:' : 'Onay notu (isteğe bağlı):') || '' : '';
      await apiRequest(`${apiBase}/samples/${s0.id}${qs}`, { method: 'PATCH', body: JSON.stringify({ status, decisionNote: note || undefined }) });
      flash(`Numune ${SAMPLE_STATUS_LABEL[status]?.toLowerCase()}.`);
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Karar uygulanamadı.'); }
    finally { setBusy(false); }
  };

  const stageDot = (st: StageRow) => st.status === 'tamamlandi' ? 'bg-emerald-500' : st.status === 'devam_ediyor' ? 'bg-blue-500 animate-pulse' : 'bg-slate-300';
  const inpCls = 'w-full px-3 py-2 rounded-lg border border-slate-300 text-sm';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2"><ClipboardList size={18} className="text-blue-600" /> Siparişler (EXM-PO) & Numuneler</h2>
        {internal && <div className="flex gap-2">
          {!showPoForm && <button onClick={() => setShowPoForm(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold"><Plus size={14} /> Sipariş</button>}
          {!showSampleForm && <button onClick={() => setShowSampleForm(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-blue-600 text-blue-600 hover:bg-blue-50 text-sm font-bold"><Plus size={14} /> Numune Talebi</button>}
        </div>}
      </div>
      <p className="text-sm text-slate-500">{internal
        ? 'EXM-PO siparişleri ve numune talepleri. Seri üretim (aşama 7) ancak EXIMERA teknik onayı (aşama 2) ile başlar; gecikmeler raporlanır.'
        : 'EXIMERA siparişleri ve numune talepleri. Aşamaları sıralı ilerletin; teknik onay aşamasını EXIMERA tamamlar. Teslim tarihi riskinde gecikme bildirin.'}</p>
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}

      {internal && showPoForm && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="text-sm font-bold text-slate-800">Manuel Sipariş (EXM-PO) — kabul edilmiş tekliften doğanlar RFQ ekranından dönüştürülür</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Firma *</span>
              <select value={poForm.companyId} onChange={e => setPoForm({ ...poForm, companyId: e.target.value })} className={inpCls}><option value="">— seç —</option>{companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label className="block sm:col-span-2"><span className="block text-xs font-bold text-slate-600 mb-1">Sipariş Başlığı *</span><input value={poForm.title} onChange={e => setPoForm({ ...poForm, title: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Miktar</span><input type="number" min={0} value={poForm.quantity} onChange={e => setPoForm({ ...poForm, quantity: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Birim</span><input value={poForm.quantityUnit} onChange={e => setPoForm({ ...poForm, quantityUnit: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Birim Fiyat</span><input type="number" min={0} value={poForm.unitPrice} onChange={e => setPoForm({ ...poForm, unitPrice: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Para Birimi</span>
              <select value={poForm.currency} onChange={e => setPoForm({ ...poForm, currency: e.target.value })} className={inpCls}>{['USD', 'EUR', 'TRY'].map(c => <option key={c} value={c}>{c}</option>)}</select></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Termin (gün, tarih verilmezse)</span><input type="number" min={1} max={730} value={poForm.leadTimeDays} onChange={e => setPoForm({ ...poForm, leadTimeDays: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Planlanan Teslim</span><input type="date" value={poForm.plannedDeliveryDate} onChange={e => setPoForm({ ...poForm, plannedDeliveryDate: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Teslim Şekli</span>
              <select value={poForm.incoterm} onChange={e => setPoForm({ ...poForm, incoterm: e.target.value })} className={inpCls}><option value="">—</option>{['EXW', 'FCA', 'FOB', 'CFR', 'CIF', 'DAP', 'DPU', 'DDP'].map(c => <option key={c} value={c}>{c}</option>)}</select></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Teslim Ülke</span><input value={poForm.deliveryCountry} onChange={e => setPoForm({ ...poForm, deliveryCountry: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Teslim Şehir</span><input value={poForm.deliveryCity} onChange={e => setPoForm({ ...poForm, deliveryCity: e.target.value })} className={inpCls} /></label>
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setShowPoForm(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">İptal</button>
            <button onClick={createPo} disabled={busy || !poForm.companyId || !poForm.title.trim()} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">{busy ? 'Kaydediliyor…' : 'Sipariş Oluştur'}</button>
          </div>
        </div>
      )}

      {internal && showSampleForm && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="text-sm font-bold text-slate-800">Numune Talebi</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Firma *</span>
              <select value={sampleForm.companyId} onChange={e => setSampleForm({ ...sampleForm, companyId: e.target.value })} className={inpCls}><option value="">— seç —</option>{companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label className="block sm:col-span-2"><span className="block text-xs font-bold text-slate-600 mb-1">Numune Başlığı *</span><input value={sampleForm.title} onChange={e => setSampleForm({ ...sampleForm, title: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Miktar</span><input type="number" min={0} value={sampleForm.quantity} onChange={e => setSampleForm({ ...sampleForm, quantity: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Birim</span><input value={sampleForm.unit} onChange={e => setSampleForm({ ...sampleForm, unit: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Not</span><input value={sampleForm.note} onChange={e => setSampleForm({ ...sampleForm, note: e.target.value })} className={inpCls} /></label>
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setShowSampleForm(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">İptal</button>
            <button onClick={createSample} disabled={busy || !sampleForm.companyId || !sampleForm.title.trim()} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">Talep Aç</button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {orders === null && <div className="rounded-2xl border border-slate-200 bg-white px-4 py-6 text-center text-slate-400 text-sm">Yükleniyor…</div>}
        {orders !== null && orders.length === 0 && <div className="rounded-2xl border border-slate-200 bg-white px-4 py-8 text-center text-slate-400 text-sm">{internal ? 'Sipariş kaydı yok. Kabul edilmiş teklifi RFQ ekranından siparişe dönüştürün.' : 'Sipariş kaydı yok.'}</div>}
        {(orders || []).map(o => (
          <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-bold text-slate-900 flex items-center gap-2"><ClipboardList size={15} className="text-blue-600" /> <span className="font-mono text-xs text-slate-500">{o.po_no}</span> {o.title}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {o.quantity !== null ? `${o.quantity} ${o.quantity_unit || ''} · ` : ''}{o.unit_price !== null ? `birim ${o.unit_price} ${o.currency || ''}` : ''}{o.total_amount !== null ? ` · toplam ${o.total_amount} ${o.currency || ''}` : ''}{o.incoterm ? ` · ${o.incoterm}` : ''}
                </div>
                <div className="text-xs text-slate-500">
                  Sipariş: {fmtDay(o.order_date)} · Teslim: {fmtDay(o.revised_delivery_date || o.planned_delivery_date)}{internal ? ` · ${o.company_name || ''}` : ''}
                </div>
                {o.delay_note && <div className="text-xs text-amber-700 mt-1">⚠ Gecikme ({o.delay_reported_by}): {o.delay_note}</div>}
                {o.decision_note && <div className="text-xs text-slate-600 mt-1">Karar notu: {o.decision_note}</div>}
              </div>
              <div className="flex flex-col items-end gap-1.5">
                <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${PO_STATUS_TONE[o.status] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>{PO_STATUS_LABEL[o.status] || o.status}</span>
                {o.isDelayed && <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-red-50 text-red-700 border-red-200">GECİKTİ</span>}
                {o.stages_done !== undefined && <span className="text-[11px] text-slate-400">aşama {o.stages_done}/12</span>}
              </div>
            </div>
            <div className="flex items-center gap-1">
              {WIP_STAGES.map(st => (
                <div key={st.no} className="flex-1 flex flex-col items-center gap-1" title={`${st.no}. ${st.name}`}>
                  <div className={`h-2 w-full rounded-full ${st.no < (o.next_stage ?? 13) || (o.stages_done ?? 0) >= st.no ? 'bg-emerald-500' : st.no === (o.next_stage ?? -1) && o.tech_status === 'devam_ediyor' ? 'bg-blue-500 animate-pulse' : o.stages_done !== undefined && o.stages_done >= st.no ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                  <span className="text-[9px] text-slate-400">{st.no}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              <button onClick={() => openDetail(o)} className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50">Üretim Takibi</button>
              {canEdit && o.status === 'gonderildi' && <>
                <button disabled={busy} onClick={() => decideOrder(o, 'kabul')} className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50">Siparişi Kabul Et</button>
                <button disabled={busy} onClick={() => decideOrder(o, 'reddedildi')} className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50">Reddet</button>
              </>}
              {canEdit && !['gonderildi', 'reddedildi', 'iptal', 'tamamlandi'].includes(o.status) && <button disabled={busy} onClick={() => reportDelay(o)} className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-amber-600 hover:bg-amber-50 disabled:opacity-50"><span className="inline-flex items-center gap-1"><AlertTriangle size={12} /> Gecikme Bildir</span></button>}
              {internal && !['gonderildi', 'reddedildi', 'iptal', 'tamamlandi'].includes(o.status) && <button disabled={busy} onClick={() => reviseDelivery(o)} className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-blue-600 hover:bg-blue-50 disabled:opacity-50">Tarih Revize</button>}
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
        <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
          <span className="text-sm font-bold text-slate-700">Numuneler ({samples?.length ?? 0})</span>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
            <tr><th className="px-4 py-2.5">Numune</th><th className="px-4 py-2.5">Durum</th><th className="px-4 py-2.5">Kargo</th><th className="px-4 py-2.5">Tarihler</th><th className="px-4 py-2.5">Karar</th><th className="px-4 py-2.5 text-right">İşlem</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {samples === null && <tr><td colSpan={6} className="px-4 py-5 text-center text-slate-400">Yükleniyor…</td></tr>}
            {samples !== null && samples.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Numune kaydı yok.</td></tr>}
            {(samples || []).map(s0 => (
              <tr key={s0.id} className="hover:bg-slate-50">
                <td className="px-4 py-3"><div className="font-bold text-slate-900 flex items-center gap-2"><Truck size={14} className="text-slate-400" /> {s0.title}</div>
                  <div className="text-xs text-slate-500">{s0.sample_no}{s0.quantity !== null ? ` · ${s0.quantity} ${s0.unit || ''}` : ''}{internal && s0.company_name ? ` · ${s0.company_name}` : ''}</div></td>
                <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${SAMPLE_STATUS_TONE[s0.status] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>{SAMPLE_STATUS_LABEL[s0.status] || s0.status}</span></td>
                <td className="px-4 py-3 text-xs text-slate-600">{s0.courier || '—'}<br />{s0.tracking_no || ''}</td>
                <td className="px-4 py-3 text-xs text-slate-600">{s0.sent_date ? `sevk ${fmtDay(s0.sent_date)}` : '—'}<br />{s0.received_date ? `teslim ${fmtDay(s0.received_date)}` : ''}</td>
                <td className="px-4 py-3 text-xs text-slate-600">{s0.decision_note ? <span className="text-amber-700">{s0.decision_note}</span> : '—'}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1.5">
                    {canEdit && s0.status === 'talep' && <button onClick={() => setShipFor(s0)} className="px-2 py-1.5 rounded-lg text-xs font-bold text-blue-600 hover:bg-blue-50">Sevk Bilgisi</button>}
                    {internal && s0.status === 'gonderildi' && <button disabled={busy} onClick={() => decideSample(s0, 'alindi')} className="px-2 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-50">Alındı</button>}
                    {internal && s0.status === 'alindi' && <>
                      <button disabled={busy} onClick={() => decideSample(s0, 'onaylandi')} className="px-2 py-1.5 rounded-lg text-xs font-bold text-emerald-600 hover:bg-emerald-50 disabled:opacity-50">Onayla</button>
                      <button disabled={busy} onClick={() => decideSample(s0, 'reddedildi')} className="px-2 py-1.5 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50">Reddet</button>
                    </>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {shipFor && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setShipFor(null)}>
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-3" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">Numune Sevk — {shipFor.sample_no}</h3>
              <button onClick={() => setShipFor(null)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Kargo Firması *</span><input value={shipForm.courier} onChange={e => setShipForm({ ...shipForm, courier: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Takip No</span><input value={shipForm.trackingNo} onChange={e => setShipForm({ ...shipForm, trackingNo: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Sevk Tarihi</span><input type="date" value={shipForm.sentDate} onChange={e => setShipForm({ ...shipForm, sentDate: e.target.value })} className={inpCls} /></label>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setShipFor(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">Vazgeç</button>
              <button onClick={shipSample} disabled={busy || !shipForm.courier.trim()} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">Kaydet</button>
            </div>
          </div>
        </div>
      )}

      {detail && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setDetail(null)}>
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-3" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">{detail.order.po_no} — Üretim Takibi</h3>
              <button onClick={() => setDetail(null)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>
            <p className="text-xs text-slate-500">Aşamalar sıralı ilerler. Aşama 2 (Teknik Onay) yalnız EXIMERA tarafından tamamlanır — onaysız seri üretim başlamaz.</p>
            {detail.stages.map(st => {
              const nextIdx = detail.stages.findIndex(x => x.status !== 'tamamlandi');
              const isNext = detail.stages[nextIdx]?.stage_no === st.stage_no;
              return (
                <div key={st.stage_no} className={`rounded-xl border p-3 flex flex-wrap items-center justify-between gap-2 ${st.status === 'tamamlandi' ? 'border-emerald-200 bg-emerald-50/40' : st.status === 'devam_ediyor' ? 'border-blue-200 bg-blue-50/40' : 'border-slate-200'}`}>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <span className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold text-white ${stageDot(st)}`}>{st.stage_no}</span>
                      {st.name}
                      {st.stage_no === 2 && <span className="text-[10px] font-bold text-blue-600 bg-blue-50 border border-blue-200 rounded-full px-2">EXIMERA kapısı</span>}
                    </div>
                    {st.note && <div className="text-xs text-slate-500 mt-0.5">{st.note}{st.updated_by ? ` · ${st.updated_by}` : ''}</div>}
                    <div className="text-[11px] text-slate-400">{st.started_at ? `başlangıç ${fmtDay(st.started_at)}` : ''}{st.completed_at ? ` · bitiş ${fmtDay(st.completed_at)}` : ''}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {st.status === 'tamamlandi' && <span className="text-xs font-bold text-emerald-600">✓ Tamamlandı</span>}
                    {st.status === 'devam_ediyor' && <span className="text-xs font-bold text-blue-600">Devam ediyor…</span>}
                    {canEdit && isNext && st.status === 'beklemede' && st.stage_no !== 2 && <button disabled={busy} onClick={() => updateStage(detail.order.id, st.stage_no, 'devam_ediyor')} className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">Başlat</button>}
                    {canEdit && st.status === 'devam_ediyor' && <button disabled={busy} onClick={() => updateStage(detail.order.id, st.stage_no, 'tamamlandi')} className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50">Tamamla</button>}
                    {internal && isNext && st.stage_no === 2 && st.status === 'beklemede' && <button disabled={busy} onClick={() => techApprove(detail.order.id)} className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">Teknik Onayı Ver</button>}
                    {!canEdit && isNext && st.stage_no === 2 && <span className="text-xs text-slate-500">EXIMERA onayı bekleniyor</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Kalite & Paketleme (P1.6): QC kayıtları + NCR/CAPA + etiket PDF + çıkış onayı ── */
interface QcRow { id: string; kind: string; stage_no: number | null; checked_by: string; check_date: string; sample_size: number | null; defect_count: number | null; result: string; items: { label: string; result: string; note: string }[]; note: string | null; created_at: string }
interface NcrRow { id: string; ncr_no: string; po_id: string | null; po_no?: string | null; title: string; description: string | null; severity: string; source: string; status: string; root_cause: string | null; corrective_action: string | null; responsible_person: string | null; due_date: string | null; closed_by: string | null; closed_at: string | null; closure_note: string | null; created_by: string; created_at: string; company_name?: string | null }
interface PackagingRow { id: string; box_count: number; items_per_box: number | null; net_weight_kg: number | null; gross_weight_kg: number | null; dims: string | null; packing_note: string | null; packed_by: string | null; packed_at: string | null; updated_at: string | null }
interface DispatchRow { id: string; status: string; blockers: string | null; approved_by: string | null; approved_at: string | null; note: string | null }
interface OrderDetailFull { order: OrderRow; stages: StageRow[]; qcRecords: QcRow[]; ncrs: NcrRow[]; packaging: PackagingRow | null; dispatch: DispatchRow | null }
const QC_KIND_LABEL: Record<string, string> = { malzeme_giris: 'Malzeme Giriş', inline: 'Ara (Inline)', final: 'Final Kalite', numune: 'Numune', diger: 'Diğer' };
const QC_RESULT_TONE: Record<string, string> = { uygun: 'bg-emerald-50 text-emerald-700 border-emerald-200', kismen: 'bg-amber-50 text-amber-700 border-amber-200', uygunsuz: 'bg-red-50 text-red-700 border-red-200' };
const NCR_SEV_TONE: Record<string, string> = { kritik: 'bg-red-100 text-red-800 border-red-300', major: 'bg-orange-50 text-orange-700 border-orange-200', minor: 'bg-amber-50 text-amber-700 border-amber-200' };
const NCR_STATUS_LABEL: Record<string, string> = { acik: 'Açık', kok_neden: 'Kök Neden Analizi', capa_planlandi: 'Düzeltici Faaliyet Planlandı', capa_uygulaniyor: 'Düzeltici Faaliyet Uygulanıyor', kapandi: 'KAPANDI ✓', iptal: 'İptal' };
const emptyQcForm = { kind: 'inline', stageNo: '', checkDate: '', sampleSize: '', defectCount: '0', result: 'uygun', note: '' };
const emptyNcrForm = { title: '', description: '', severity: 'major', source: 'kalite_kontrol', responsiblePerson: '', dueDate: '', qcRecordId: '' };
const emptyPackForm = { boxCount: '', itemsPerBox: '', netWeightKg: '', grossWeightKg: '', dims: '', packingNote: '' };

export function ProducerQualitySection({ apiBase, perms, flash, internal }: { apiBase: string; perms: ProducerPerms; flash: (m: string, err?: boolean) => void; internal: boolean }) {
  const canEdit = internal || !!perms.quality?.e;
  const [orders, setOrders] = useState<OrderRow[] | null>(null);
  const [detail, setDetail] = useState<OrderDetailFull | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [qcFormFor, setQcFormFor] = useState<string | null>(null);
  const [qcForm, setQcForm] = useState({ ...emptyQcForm });
  const [ncrFormFor, setNcrFormFor] = useState<string | null>(null);
  const [ncrForm, setNcrForm] = useState({ ...emptyNcrForm });
  const [capaFor, setCapaFor] = useState<NcrRow | null>(null);
  const [capaForm, setCapaForm] = useState({ rootCause: '', correctiveAction: '', responsiblePerson: '', dueDate: '' });
  const [packForm, setPackForm] = useState({ ...emptyPackForm });
  const companyId = companyIdFor(internal);
  const qs = internal && companyId ? `?companyId=${companyId}` : '';
  const inpCls = 'w-full px-3 py-2 rounded-lg border border-slate-300 text-sm';

  const load = useCallback(async () => {
    try { const o = await apiRequest(`${apiBase}/orders${qs}`); setOrders(o.orders); }
    catch (e) { setError(e instanceof Error ? e.message : 'Siparişler alınamadı.'); }
  }, [apiBase, qs]);
  useEffect(() => { load(); }, [load]);

  const openDetail = async (o: OrderRow) => {
    try { const r = await apiRequest(`${apiBase}/orders/${o.id}${qs}`); setDetail(r); }
    catch (e) { setError(e instanceof Error ? e.message : 'Detay alınamadı.'); }
  };
  const reloadDetail = async (poId: string) => { const r = await apiRequest(`${apiBase}/orders/${poId}${qs}`); setDetail(r); };
  const saveQc = async () => {
    if (!detail) return;
    setBusy(true); setError('');
    try {
      await apiRequest(`${apiBase}/orders/${detail.order.id}/qc${qs}`, { method: 'POST', body: JSON.stringify({ ...qcForm }) });
      flash('Kalite kontrol kaydı eklendi.');
      setQcFormFor(null); setQcForm({ ...emptyQcForm });
      await reloadDetail(detail.order.id);
    } catch (e) { setError(e instanceof Error ? e.message : 'Kaydedilemedi.'); }
    finally { setBusy(false); }
  };
  const openNcrForm = (qcRecordId = '') => { setNcrForm({ ...emptyNcrForm, qcRecordId }); setNcrFormFor(detail?.order.id || null); };
  const saveNcr = async () => {
    if (!ncrFormFor || !ncrForm.title.trim()) { setError('NCR başlığı zorunlu.'); return; }
    setBusy(true); setError('');
    try {
      const r = await apiRequest(`${apiBase}/orders/${ncrFormFor}/ncr${qs}`, { method: 'POST', body: JSON.stringify(ncrForm) });
      flash(`NCR açıldı (${r.ncrNo}).`);
      setNcrFormFor(null);
      await reloadDetail(ncrFormFor);
    } catch (e) { setError(e instanceof Error ? e.message : 'NCR açılamadı.'); }
    finally { setBusy(false); }
  };
  const saveCapa = async () => {
    if (!capaFor) return;
    setBusy(true); setError('');
    try {
      await apiRequest(`${apiBase}/ncrs/${capaFor.id}${qs}`, { method: 'PATCH', body: JSON.stringify(capaForm) });
      flash('Kök neden / düzeltici faaliyet kaydedildi.');
      setCapaFor(null);
      if (detail) await reloadDetail(detail.order.id);
    } catch (e) { setError(e instanceof Error ? e.message : 'Kaydedilemedi.'); }
    finally { setBusy(false); }
  };
  const closeNcr = async (n0: NcrRow, status: 'kapandi' | 'iptal') => {
    const note = window.prompt(status === 'kapandi' ? 'Kapatma notu (üretici görür):' : 'İptal gerekçesi:') || '';
    setBusy(true); setError('');
    try {
      await apiRequest(`${apiBase}/ncrs/${n0.id}${qs}`, { method: 'PATCH', body: JSON.stringify({ status, closureNote: note }) });
      flash(status === 'kapandi' ? 'NCR kapatıldı.' : 'NCR iptal edildi.');
      if (detail) await reloadDetail(detail.order.id);
    } catch (e) { setError(e instanceof Error ? e.message : 'İşlem başarısız.'); }
    finally { setBusy(false); }
  };
  const savePack = async () => {
    if (!detail) return;
    if (!String(detail.order.id)) return;
    const boxCount = Number(packForm.boxCount);
    if (!Number.isInteger(boxCount) || boxCount < 1) { setError('Koli sayısı geçerli bir sayı olmalı.'); return; }
    setBusy(true); setError('');
    try {
      await apiRequest(`${apiBase}/orders/${detail.order.id}/packaging${qs}`, { method: 'POST', body: JSON.stringify(packForm) });
      flash('Paketleme kaydı kaydedildi.');
      await reloadDetail(detail.order.id);
    } catch (e) { setError(e instanceof Error ? e.message : 'Paketleme kaydedilemedi.'); }
    finally { setBusy(false); }
  };
  const dispatchApprove = async () => {
    if (!detail) return;
    if (!window.confirm('Fabrika çıkış onayı verilsin mi? (kalite kapısı kontrolü yapılır)')) return;
    setBusy(true); setError('');
    try {
      await apiRequest(`${apiBase}/orders/${detail.order.id}/dispatch-approval${qs}`, { method: 'POST', body: JSON.stringify({}) });
      flash('Fabrika çıkış onayı VERİLDİ — sevk edilebilir.');
      await reloadDetail(detail.order.id);
    } catch (e) { setError(e instanceof Error ? e.message : 'Onay verilemedi.'); }
    finally { setBusy(false); }
  };

  const packInit = (p0: PackagingRow | null) => p0 ? { boxCount: String(p0.box_count), itemsPerBox: p0.items_per_box === null ? '' : String(p0.items_per_box), netWeightKg: p0.net_weight_kg === null ? '' : String(p0.net_weight_kg), grossWeightKg: p0.gross_weight_kg === null ? '' : String(p0.gross_weight_kg), dims: p0.dims || '', packingNote: p0.packing_note || '' } : { ...emptyPackForm };
  const ncrInit = (n0: NcrRow) => ({ rootCause: n0.root_cause || '', correctiveAction: n0.corrective_action || '', responsiblePerson: n0.responsible_person || '', dueDate: n0.due_date || '' });

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2"><QualityIcon size={18} className="text-blue-600" /> Kalite & Paketleme</h2>
      <p className="text-sm text-slate-500">{internal
        ? 'Sipariş bazında kalite kontrol kayıtları, uygunsuzluk (NCR) yönetimi, paketleme + EXIMERA etiketi ve fabrika çıkış onayı. Açık NCR / uygun final QC / paketleme olmadan çıkış verilmez.'
        : 'Siparişinizin kalite kontrol kayıtları, uygunsuzluk (NCR) süreçleri ve paketleme kaydı. Etiket PDF üretimi ve çıkış onayı EXIMERA ile birlikte yürür.'}</p>
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
      <div className="space-y-3">
        {orders === null && <div className="rounded-2xl border border-slate-200 bg-white px-4 py-6 text-center text-slate-400 text-sm">Yükleniyor…</div>}
        {orders !== null && orders.length === 0 && <div className="rounded-2xl border border-slate-200 bg-white px-4 py-8 text-center text-slate-400 text-sm">Sipariş kaydı yok.</div>}
        {(orders || []).map(o => (
          <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-bold text-slate-900 flex items-center gap-2"><ClipboardList size={15} className="text-blue-600" /> <span className="font-mono text-xs text-slate-500">{o.po_no}</span> {o.title}</div>
              <div className="text-xs text-slate-500 mt-0.5">{o.status === 'tamamlandi' ? 'Tamamlandı' : PO_STATUS_LABEL[o.status]}{o.stages_done !== undefined ? ` · aşama ${o.stages_done}/12` : ''}{internal ? ` · ${o.company_name || ''}` : ''}</div>
              {Number(o.open_ncr_count) > 0 && <div className="text-xs text-red-600 mt-0.5">⚠ {o.open_ncr_count} açık NCR</div>}
              {Number(o.unread_messages) > 0 && <div className="text-xs text-blue-600 mt-0.5 font-bold">● {o.unread_messages} yeni mesaj</div>}
            </div>
            <div className="flex items-center gap-2">
              {o.dispatch_status === 'onaylandi' && <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-emerald-50 text-emerald-700 border-emerald-200">ÇIKIŞ ONAYLI ✓</span>}
              {o.dispatch_status === 'beklemede' && <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-amber-50 text-amber-700 border-amber-200">ÇIKIŞ BEKLEMEDE</span>}
              {o.invoice_status === 'odendi' && <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-emerald-50 text-emerald-700 border-emerald-200">ÖDENDİ ✓</span>}
              {o.invoice_status === 'kismi_odendi' && <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-amber-50 text-amber-700 border-amber-200">KISMİ ÖDENDİ</span>}
              {o.invoice_status === 'bekliyor' && <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-slate-100 text-slate-600 border-slate-200">FATURA BEKLİYOR</span>}
              <button onClick={() => openDetail(o)} className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold">Kalite Dosyası</button>
            </div>
          </div>
        ))}
      </div>

      {detail && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setDetail(null)}>
          <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">{detail.order.po_no} — Kalite Dosyası</h3>
              <button onClick={() => setDetail(null)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>

            <div className="rounded-xl border border-slate-200 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-700">Kalite Kontrol Kayıtları ({detail.qcRecords.length})</span>
                {canEdit && !['reddedildi', 'iptal', 'tamamlandi'].includes(detail.order.status) && <button onClick={() => { setQcForm({ ...emptyQcForm }); setQcFormFor(detail.order.id); }} className="px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"><span className="inline-flex items-center gap-1"><Plus size={12} /> QC Kaydı</span></button>}
              </div>
              {detail.qcRecords.length === 0 && <div className="text-sm text-slate-400">Kalite kontrol kaydı yok.</div>}
              {detail.qcRecords.map(q => (
                <div key={q.id} className="flex flex-wrap items-center gap-2 text-sm border-b border-slate-100 pb-2">
                  <span className="text-xs font-bold text-slate-700">{QC_KIND_LABEL[q.kind] || q.kind}{q.stage_no ? ` (aşama ${q.stage_no})` : ''}</span>
                  <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${QC_RESULT_TONE[q.result] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>{q.result.toUpperCase()}</span>
                  <span className="text-xs text-slate-500">{fmtDay(q.check_date)} · {q.checked_by}{q.defect_count ? ` · kusur: ${q.defect_count}` : ''}</span>
                  {q.note && <span className="text-xs text-slate-500">{q.note}</span>}
                  {q.result === 'uygunsuz' && canEdit && !['reddedildi', 'iptal', 'tamamlandi'].includes(detail.order.status) && <button onClick={() => openNcrForm(q.id)} className="px-2 py-1 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50">NCR Aç</button>}
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-slate-200 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-700">Uygunsuzluk Bildirimleri — NCR ({detail.ncrs.length})</span>
                {canEdit && !['reddedildi', 'iptal', 'tamamlandi'].includes(detail.order.status) && <button onClick={() => openNcrForm()} className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50"><span className="inline-flex items-center gap-1"><AlertTriangle size={12} /> NCR Aç</span></button>}
              </div>
              {detail.ncrs.length === 0 && <div className="text-sm text-slate-400">NCR kaydı yok.</div>}
              {detail.ncrs.map(n0 => (
                <div key={n0.id} className="rounded-lg bg-slate-50 p-3 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-700">{n0.ncr_no}</span>
                    <span className="text-sm font-bold text-slate-800">{n0.title}</span>
                    <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${NCR_SEV_TONE[n0.severity] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>{n0.severity.toUpperCase()}</span>
                    <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${n0.status === 'kapandi' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>{NCR_STATUS_LABEL[n0.status] || n0.status}</span>
                  </div>
                  {n0.description && <div className="text-xs text-slate-600">{n0.description}</div>}
                  <div className="text-xs text-slate-500">Açan: {n0.created_by} · {fmtDay(n0.created_at)}{n0.due_date ? ` · hedef: ${fmtDay(n0.due_date)}` : ''}{n0.responsible_person ? ` · sorumlu: ${n0.responsible_person}` : ''}</div>
                  {n0.root_cause && <div className="text-xs text-slate-600"><b>Kök neden:</b> {n0.root_cause}</div>}
                  {n0.corrective_action && <div className="text-xs text-slate-600"><b>Düzeltici faaliyet:</b> {n0.corrective_action}</div>}
                  {n0.closure_note && <div className="text-xs text-emerald-700"><b>EXIMERA kapatma notu:</b> {n0.closure_note}{n0.closed_by ? ` · ${n0.closed_by}` : ''}</div>}
                  {canEdit && !['kapandi', 'iptal'].includes(n0.status) && (
                    <div className="flex gap-2 pt-1">
                      <button onClick={() => { setCapaForm(ncrInit(n0)); setCapaFor(n0); }} className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-blue-600 hover:bg-blue-50">Kök Neden / CAPA</button>
                      {internal && <button disabled={busy} onClick={() => closeNcr(n0, 'kapandi')} className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-emerald-600 hover:bg-emerald-50 disabled:opacity-50">Kapat</button>}
                      {internal && <button disabled={busy} onClick={() => closeNcr(n0, 'iptal')} className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-slate-500 hover:bg-slate-100 disabled:opacity-50">İptal</button>}
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-slate-200 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-700">Paketleme {detail.packaging ? '(kayıtlı ✓)' : '(kayıt yok)'}</span>
                {canEdit && !['reddedildi', 'iptal', 'tamamlandi'].includes(detail.order.status) && <button onClick={() => setPackForm(packInit(detail.packaging))} className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-blue-600 hover:bg-blue-50">{detail.packaging ? 'Güncelle' : 'Paketleme Gir'}</button>}
              </div>
              {detail.packaging && (
                <div className="text-xs text-slate-600 grid grid-cols-2 gap-x-4">
                  <span>Koli: <b>{detail.packaging.box_count}</b>{detail.packaging.items_per_box ? ` · ${detail.packaging.items_per_box} adet/koli` : ''}</span>
                  <span>Ağırlık: {detail.packaging.net_weight_kg ?? '—'} / {detail.packaging.gross_weight_kg ?? '—'} kg</span>
                  <span>Ölçüler: {detail.packaging.dims || '—'}</span>
                  <span>Paketleyen: {detail.packaging.packed_by} · {fmtDay(detail.packaging.packed_at)}</span>
                  {detail.packaging.packing_note && <span className="col-span-2">Not: {detail.packaging.packing_note}</span>}
                </div>
              )}
              {detail.packaging && <a href={`${apiBase}/orders/${detail.order.id}/label${qs}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold hover:opacity-90"><Download size={13} /> EXIMERA Etiketi İndir (PDF — {detail.packaging.box_count} koli)</a>}
            </div>

            <div className="rounded-xl border border-slate-200 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-700">Fabrika Çıkış Onayı (EXIMERA kalite kapısı)</span>
                {detail.dispatch && <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${detail.dispatch.status === 'onaylandi' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>{detail.dispatch.status === 'onaylandi' ? 'ONAYLI ✓' : 'BEKLEMEDE'}</span>}
              </div>
              {detail.dispatch?.blockers && <div className="text-xs text-red-600">Engeller: {detail.dispatch.blockers}</div>}
              {detail.dispatch?.approved_by && <div className="text-xs text-slate-500">Onaylayan: {detail.dispatch.approved_by} · {fmtDay(detail.dispatch.approved_at)}{detail.dispatch.note ? ` · ${detail.dispatch.note}` : ''}</div>}
              {!detail.dispatch && <div className="text-xs text-slate-500">Çıkış onayı talebi henüz oluşturulmadı. Onay kontrolü: paketleme kaydı + uygun final QC + açık NCR yok.</div>}
              {internal && detail.dispatch?.status !== 'onaylandi' && !['gonderildi', 'reddedildi', 'iptal'].includes(detail.order.status) && <button disabled={busy} onClick={dispatchApprove} className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50">Çıkış Onayı Ver (kontrolleri çalıştır)</button>}
            </div>
          </div>
        </div>
      )}

      {qcFormFor && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setQcFormFor(null)}>
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-6 space-y-3" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">Kalite Kontrol Kaydı</h3>
              <button onClick={() => setQcFormFor(null)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Kontrol Türü *</span>
                <select value={qcForm.kind} onChange={e => setQcForm({ ...qcForm, kind: e.target.value })} className={inpCls}>{Object.entries(QC_KIND_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Bağlı Aşama</span>
                <select value={qcForm.stageNo} onChange={e => setQcForm({ ...qcForm, stageNo: e.target.value })} className={inpCls}><option value="">—</option>{WIP_STAGES.map(st => <option key={st.no} value={st.no}>{st.no}. {st.name}</option>)}</select></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Kontrol Tarihi *</span><input type="date" value={qcForm.checkDate} onChange={e => setQcForm({ ...qcForm, checkDate: e.target.value })} className={inpCls} /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Sonuç *</span>
                <select value={qcForm.result} onChange={e => setQcForm({ ...qcForm, result: e.target.value })} className={inpCls}><option value="uygun">Uygun</option><option value="kismen">Kısmen</option><option value="uygunsuz">Uygunsuz</option></select></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Örneklem</span><input type="number" min={0} value={qcForm.sampleSize} onChange={e => setQcForm({ ...qcForm, sampleSize: e.target.value })} className={inpCls} /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Kusur Sayısı</span><input type="number" min={0} value={qcForm.defectCount} onChange={e => setQcForm({ ...qcForm, defectCount: e.target.value })} className={inpCls} /></label>
            </div>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Not</span><textarea value={qcForm.note} onChange={e => setQcForm({ ...qcForm, note: e.target.value })} rows={2} className={inpCls} /></label>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setQcFormFor(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">Vazgeç</button>
              <button onClick={saveQc} disabled={busy || !qcForm.checkDate} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">Kaydet</button>
            </div>
          </div>
        </div>
      )}

      {ncrFormFor && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setNcrFormFor(null)}>
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-6 space-y-3" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">Uygunsuzluk Bildirimi (NCR)</h3>
              <button onClick={() => setNcrFormFor(null)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Başlık *</span><input value={ncrForm.title} onChange={e => setNcrForm({ ...ncrForm, title: e.target.value })} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Açıklama</span><textarea value={ncrForm.description} onChange={e => setNcrForm({ ...ncrForm, description: e.target.value })} rows={3} className={inpCls} /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Ciddiyet *</span>
                <select value={ncrForm.severity} onChange={e => setNcrForm({ ...ncrForm, severity: e.target.value })} className={inpCls}><option value="kritik">Kritik</option><option value="major">Major</option><option value="minor">Minor</option></select></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Kaynak</span>
                <select value={ncrForm.source} onChange={e => setNcrForm({ ...ncrForm, source: e.target.value })} className={inpCls}><option value="kalite_kontrol">Kalite Kontrol</option><option value="musteri_sikayeti">Müşteri Şikayeti</option><option value="iade">İade</option><option value="diger">Diğer</option></select></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Sorumlu</span><input value={ncrForm.responsiblePerson} onChange={e => setNcrForm({ ...ncrForm, responsiblePerson: e.target.value })} className={inpCls} /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Hedef Tarih</span><input type="date" value={ncrForm.dueDate} onChange={e => setNcrForm({ ...ncrForm, dueDate: e.target.value })} className={inpCls} /></label>
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setNcrFormFor(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">Vazgeç</button>
              <button onClick={saveNcr} disabled={busy || !ncrForm.title.trim()} className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-bold disabled:opacity-50">NCR Aç</button>
            </div>
          </div>
        </div>
      )}

      {capaFor && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setCapaFor(null)}>
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[85vh] overflow-y-auto p-6 space-y-3" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">Kök Neden / Düzeltici Faaliyet — {capaFor.ncr_no}</h3>
              <button onClick={() => setCapaFor(null)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Kök Neden Analizi</span><textarea value={capaForm.rootCause} onChange={e => setCapaForm({ ...capaForm, rootCause: e.target.value })} rows={3} className={inpCls} /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Düzeltici Faaliyet (CAPA)</span><textarea value={capaForm.correctiveAction} onChange={e => setCapaForm({ ...capaForm, correctiveAction: e.target.value })} rows={3} className={inpCls} /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Sorumlu</span><input value={capaForm.responsiblePerson} onChange={e => setCapaForm({ ...capaForm, responsiblePerson: e.target.value })} className={inpCls} /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Hedef Tarih</span><input type="date" value={capaForm.dueDate} onChange={e => setCapaForm({ ...capaForm, dueDate: e.target.value })} className={inpCls} /></label>
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setCapaFor(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">Vazgeç</button>
              <button onClick={saveCapa} disabled={busy} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">Kaydet</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Fatura & Ödemeler (P1.7): sipariş faturaları + ödeme durumları ── */
interface InvoiceRow { id: string; invoice_no: string; po_id: string; po_no?: string | null; company_name?: string | null; kind: string; status: string; issue_date: string; due_date: string | null; currency: string; total_amount: number; paid_amount: number; items: { name: string; quantity: number | null; unitPrice: number | null; amount: number | null }[]; note: string | null; created_by: string | null; created_at: string; updated_at: string | null; payments?: PaymentRow[] }
interface PaymentRow { id: string; amount: number; currency: string; paid_at: string; method: string; reference: string | null; note: string | null; recorded_by: string; created_at: string }
const INVOICE_STATUS_LABEL: Record<string, string> = { bekliyor: 'Bekliyor', kismi_odendi: 'Kısmi Ödendi', odendi: 'ÖDENDİ ✓', iptal: 'İptal' };
const INVOICE_STATUS_TONE: Record<string, string> = { bekliyor: 'bg-slate-100 text-slate-600 border-slate-200', kismi_odendi: 'bg-amber-50 text-amber-700 border-amber-200', odendi: 'bg-emerald-50 text-emerald-700 border-emerald-200', iptal: 'bg-red-50 text-red-600 border-red-200' };
const PAYMENT_METHOD_LABEL: Record<string, string> = { havale: 'Havale/EFT', kredi_karti: 'Kredi Kartı', cek: 'Çek', senet: 'Senet', diger: 'Diğer' };
const moneyFmt = (n: number, cur: string) => `${n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${cur}`;

export function ProducerFinanceSection({ apiBase, perms, flash, internal }: { apiBase: string; perms: ProducerPerms; flash: (m: string, err?: boolean) => void; internal: boolean }) {
  const [invoices, setInvoices] = useState<InvoiceRow[] | null>(null);
  const [detail, setDetail] = useState<InvoiceRow | null>(null);
  const [error, setError] = useState('');
  const companyId = companyIdFor(internal);
  const qs = internal && companyId ? `?companyId=${companyId}` : '';
  const load = useCallback(async () => {
    try { const r = await apiRequest(`${apiBase}/invoices${qs}`); setInvoices(r.invoices); }
    catch (e) { setError(e instanceof Error ? e.message : 'Faturalar alınamadı.'); }
  }, [apiBase, qs]);
  useEffect(() => { load(); }, [load]);
  const kalan = (i0: InvoiceRow) => Math.max(0, Number(i0.total_amount) - Number(i0.paid_amount));
  const toplamBakiye = (invoices || []).filter(i0 => i0.status !== 'iptal').reduce((a, i0) => a + kalan(i0), 0);

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2"><ReceiptText size={18} className="text-blue-600" /> Fatura & Ödemeler</h2>
      <p className="text-sm text-slate-500">{internal
        ? 'Sipariş faturaları ve ödemeler. Fatura kesme ve ödeme kaydı EXIMERA iç birımında; üretici bu bölümde durumları izler.'
        : 'Siparişlerinizin faturaları ve ödeme durumları. Fatura kesilir ve ödeme kaydedildiğinde burada güncellenir.'}</p>
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
      {invoices !== null && invoices.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-slate-700">Açık bakiye (iptal hariç)</span>
          <span className="text-lg font-extrabold text-[#1F5EFF]">{moneyFmt(toplamBakiye, invoices[0]?.currency || 'USD')}</span>
        </div>
      )}
      <div className="space-y-3">
        {invoices === null && <div className="rounded-2xl border border-slate-200 bg-white px-4 py-6 text-center text-slate-400 text-sm">Yükleniyor…</div>}
        {invoices !== null && invoices.length === 0 && <div className="rounded-2xl border border-slate-200 bg-white px-4 py-8 text-center text-slate-400 text-sm">Fatura kaydı yok.</div>}
        {(invoices || []).map(i0 => (
          <div key={i0.id} className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-bold text-slate-900 flex items-center gap-2"><FileText size={15} className="text-blue-600" /> <span className="font-mono text-xs text-slate-500">{i0.invoice_no}</span> {i0.po_no ? `· ${i0.po_no}` : ''} {i0.kind === 'proforma' && <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-violet-50 text-violet-700 border-violet-200">PROFORMA</span>}</div>
              <div className="text-xs text-slate-500 mt-0.5">Tutar: <b>{moneyFmt(i0.total_amount, i0.currency)}</b> · Ödenen: {moneyFmt(i0.paid_amount, i0.currency)} · Kalan: {moneyFmt(kalan(i0), i0.currency)} · Vade: {i0.due_date ? fmtDay(i0.due_date) : '—'}</div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${INVOICE_STATUS_TONE[i0.status] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>{INVOICE_STATUS_LABEL[i0.status] || i0.status}</span>
              <button onClick={() => setDetail(i0)} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-bold text-blue-600 hover:bg-blue-50">Fatura Detayı</button>
            </div>
          </div>
        ))}
      </div>

      {detail && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setDetail(null)}>
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-extrabold text-slate-900">{detail.invoice_no}</h3>
              <button onClick={() => setDetail(null)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm text-slate-600">
              <span>Sipariş: <b>{detail.po_no || detail.po_id.slice(0, 8)}</b></span>
              <span>Durum: <b>{INVOICE_STATUS_LABEL[detail.status] || detail.status}</b></span>
              <span>Fatura tarihi: {fmtDay(detail.issue_date)}</span>
              <span>Vade: {detail.due_date ? fmtDay(detail.due_date) : '—'}</span>
              <span>Tutar: <b>{moneyFmt(detail.total_amount, detail.currency)}</b></span>
              <span>Ödenen: <b className="text-emerald-600">{moneyFmt(detail.paid_amount, detail.currency)}</b></span>
              <span className="col-span-2">Kalan: <b className={kalan(detail) > 0 ? 'text-red-600' : 'text-emerald-600'}>{moneyFmt(kalan(detail), detail.currency)}</b></span>
              {detail.note && <span className="col-span-2">Not: {detail.note}</span>}
            </div>
            {detail.items.length > 0 && (
              <div className="rounded-xl border border-slate-200 p-3">
                <div className="text-sm font-bold text-slate-700 mb-2">Kalem Listesi ({detail.items.length})</div>
                {detail.items.map((it, ix) => (
                  <div key={ix} className="flex flex-wrap justify-between gap-2 text-xs text-slate-600 border-b border-slate-100 py-1">
                    <span className="font-bold">{it.name || `Kalem ${ix + 1}`}</span>
                    <span>{it.quantity ?? '—'} × {it.unitPrice ?? '—'} = {it.amount !== null ? moneyFmt(it.amount, detail.currency) : '—'}</span>
                  </div>
                ))}
              </div>
            )}
            <div className="rounded-xl border border-slate-200 p-3">
              <div className="text-sm font-bold text-slate-700 mb-2">Ödemeler ({(detail.payments || []).length})</div>
              {(detail.payments || []).length === 0 && <div className="text-sm text-slate-400">Ödeme kaydı yok.</div>}
              {(detail.payments || []).map(p0 => (
                <div key={p0.id} className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 border-b border-slate-100 py-1">
                  <span className="font-bold text-emerald-700">{moneyFmt(p0.amount, p0.currency)}</span>
                  <span>{PAYMENT_METHOD_LABEL[p0.method] || p0.method}{p0.reference ? ` · ref: ${p0.reference}` : ''}</span>
                  <span>{fmtDay(p0.paid_at)} · {p0.recorded_by}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Mesajlar (P1.7): PO bazlı üretici ↔ EXIMERA thread'i ── */
interface ThreadRow { po_id: string; po_no: string; title?: string | null; company_name?: string | null; last_body: string | null; last_side: string | null; last_at: string | null; unread: number }
interface MsgRow { id: string; sender_side: string; sender_name: string; body: string; read_at: string | null; created_at: string }

export function ProducerMessagesSection({ apiBase, perms, flash, internal }: { apiBase: string; perms: ProducerPerms; flash: (m: string, err?: boolean) => void; internal: boolean }) {
  const [threads, setThreads] = useState<ThreadRow[] | null>(null);
  const [openPo, setOpenPo] = useState<ThreadRow | null>(null);
  const [msgs, setMsgs] = useState<MsgRow[]>([]);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const companyId = companyIdFor(internal);
  const qs = internal && companyId ? `?companyId=${companyId}` : '';
  const canEdit = internal || !!perms.messages?.e;

  const load = useCallback(async () => {
    try { const r = await apiRequest(`${apiBase}/messages${qs}`); setThreads(r.threads); }
    catch (e) { setError(e instanceof Error ? e.message : 'Sohbetler alınamadı.'); }
  }, [apiBase, qs]);
  useEffect(() => { load(); }, [load]);

  const openThread = async (t0: ThreadRow) => {
    setOpenPo(t0); setMsgs([]);
    try {
      const r = await apiRequest(`${apiBase}/orders/${t0.po_id}/messages${qs}`);
      setMsgs(r.messages);
      setThreads(ts => (ts || []).map(x => (x.po_id === t0.po_id ? { ...x, unread: 0 } : x)));
    } catch (e) { setError(e instanceof Error ? e.message : 'Mesajlar alınamadı.'); }
  };
  const send = async () => {
    if (!openPo || !body.trim()) return;
    setBusy(true); setError('');
    try {
      await apiRequest(`${apiBase}/orders/${openPo.po_id}/messages${qs}`, { method: 'POST', body: JSON.stringify({ body }) });
      setBody('');
      const r = await apiRequest(`${apiBase}/orders/${openPo.po_id}/messages${qs}`);
      setMsgs(r.messages);
      setThreads(ts => (ts || []).map(x => (x.po_id === openPo.po_id ? { ...x, last_body: body, last_side: internal ? 'eximera' : 'firma', last_at: new Date().toISOString() } : x)));
    } catch (e) { setError(e instanceof Error ? e.message : 'Mesaj gönderilemedi.'); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2"><MessageSquareText size={18} className="text-blue-600" /> Mesajlar</h2>
      <p className="text-sm text-slate-500">{internal
        ? 'Sipariş bazlı sohbetler — üretici firmalarla yazışmalar. Firma mesajlarını açtığınızda okundu işaretlenir.'
        : 'Siparişleriniz üzerine EXIMERA ile yazışın. Sipariş bazlı sohbet kayıtları iki taraf için de görünürdür.'}</p>
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
      <div className="space-y-3">
        {threads === null && <div className="rounded-2xl border border-slate-200 bg-white px-4 py-6 text-center text-slate-400 text-sm">Yükleniyor…</div>}
        {threads !== null && threads.length === 0 && <div className="rounded-2xl border border-slate-200 bg-white px-4 py-8 text-center text-slate-400 text-sm">Henüz mesaj yok. Sipariş dosyasından yazışma başlatabilirsiniz.</div>}
        {(threads || []).map(t0 => (
          <button key={t0.po_id} onClick={() => openThread(t0)} className="w-full text-left rounded-2xl border border-slate-200 bg-white p-4 hover:border-blue-300 transition">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-slate-900 flex items-center gap-2"><ClipboardList size={15} className="text-blue-600" /> <span className="font-mono text-xs text-slate-500">{t0.po_no}</span> {t0.title || ''}{internal && t0.company_name ? ` · ${t0.company_name}` : ''}</div>
              {t0.unread > 0 && <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-600 text-white">{t0.unread} yeni</span>}
            </div>
            <div className="text-xs text-slate-500 mt-1 truncate">{t0.last_body ? `${t0.last_side === 'eximera' ? 'EXIMERA' : 'Firma'}: ${t0.last_body}` : '—'}</div>
          </button>
        ))}
      </div>

      {openPo && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setOpenPo(null)}>
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-extrabold text-slate-900"><span className="font-mono text-xs text-slate-500">{openPo.po_no}</span> {openPo.title || ''}{internal && openPo.company_name ? ` · ${openPo.company_name}` : ''}</h3>
              <button onClick={() => setOpenPo(null)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>
            <div className="flex-1 overflow-y-auto py-3 space-y-2 min-h-[200px]">
              {msgs.length === 0 && <div className="text-sm text-slate-400 text-center py-6">Bu sohbette henüz mesaj yok.</div>}
              {msgs.map(m0 => {
                const mine = internal ? m0.sender_side === 'eximera' : m0.sender_side === 'firma';
                return (
                  <div key={m0.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${mine ? 'bg-[#1F5EFF] text-white' : 'bg-slate-100 text-slate-800'}`}>
                      <div className={`text-[10px] font-bold mb-0.5 ${mine ? 'text-blue-100' : 'text-slate-500'}`}>{m0.sender_name}{m0.sender_side === 'eximera' ? ' · EXIMERA' : ''} · {new Date(m0.created_at).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })}</div>
                      <div className="whitespace-pre-wrap break-words">{m0.body}</div>
                    </div>
                  </div>
                );
              })}
            </div>
            {canEdit && (
              <div className="pt-3 border-t border-slate-200 flex items-end gap-2">
                <textarea value={body} onChange={e => setBody(e.target.value)} rows={2} placeholder="Mesaj yazın… (Enter ile göndermek için Ctrl+Enter)" className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm" onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } }} />
                <button onClick={send} disabled={busy || !body.trim()} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50 inline-flex items-center gap-1"><Paperclip size={13} /> Gönder</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── AI Asistanlar (P1.8): 8 rol-odaklı asistan, kural tabanlı (uydurma yok) ── */
interface AiAssistantDef { id: string; name: string; description: string; greeting: string; suggestions: string[] }
interface AiAction { label: string; action: 'nav' | 'api'; target?: string; method?: string; body?: Record<string, unknown>; confirm?: string }
interface AiMsg { id: string; role: 'user' | 'assistant'; content: string; intent: string | null; created_at: string; suggestions?: string[] | null; actions?: AiAction[] | null }
interface AiSessionRow { id: string; assistant_id: string; title: string; messages: number; updated_at: string }

export function ProducerAiSection({ apiBase, perms, flash, internal, onNavigate }: { apiBase: string; perms: ProducerPerms; flash: (m: string, err?: boolean) => void; internal: boolean; onNavigate?: (nav: string) => void }) {
  const [assistants, setAssistants] = useState<AiAssistantDef[] | null>(null);
  const [active, setActive] = useState<AiAssistantDef | null>(null);
  const [sessionId, setSessionId] = useState('');
  const [msgs, setMsgs] = useState<AiMsg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sessions, setSessions] = useState<AiSessionRow[]>([]);

  const loadAssistants = useCallback(async () => {
    try { const r = await apiRequest(`${apiBase}/ai/assistants`); setAssistants(r.assistants); }
    catch (e) { setError(e instanceof Error ? e.message : 'Asistanlar alınamadı.'); }
  }, [apiBase]);
  useEffect(() => { loadAssistants(); }, [loadAssistants]);

  const loadSessions = useCallback(async () => {
    try { const r = await apiRequest(`${apiBase}/ai/sessions`); setSessions(r.sessions || []); } catch { setSessions([]); }
  }, [apiBase]);
  useEffect(() => { loadSessions(); }, [loadSessions]);

  const openSession = async (row: AiSessionRow) => {
    try {
      const r = await apiRequest(`${apiBase}/ai/sessions/${row.id}`);
      const def = (assistants || []).find(a => a.id === row.assistant_id) || null;
      setActive(def); setSessionId(row.id); setMsgs(r.messages || []);
    } catch (e) { setError(e instanceof Error ? e.message : 'Konuşma açılamadı.'); }
  };

  const send = async (text?: string) => {
    const message = (text ?? input).trim();
    if (!active || !message) return;
    setBusy(true); setError('');
    try {
      const body: Record<string, unknown> = { assistantId: active.id, message };
      if (sessionId) body.sessionId = sessionId;
      const r = await apiRequest(`${apiBase}/ai/chat`, { method: 'POST', body: JSON.stringify(body) });
      setSessionId(r.sessionId);
      setMsgs(m => [...m,
        { id: `u-${Date.now()}`, role: 'user', content: message, intent: null, created_at: new Date().toISOString() },
        { id: r.messageId || `a-${Date.now()}`, role: 'assistant', content: r.reply, intent: r.intent, created_at: new Date().toISOString(), suggestions: r.suggestions || null, actions: r.actions || null },
      ]);
      setInput('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Yanıt alınamadı.'); }
    finally { setBusy(false); }
  };

  const runAction = async (a0: AiAction) => {
    if (a0.action === 'nav') { setActive(null); onNavigate?.(a0.target || 'dashboard'); return; }
    if (a0.confirm && !window.confirm(a0.confirm)) return;
    try {
      await apiRequest(`${apiBase}${a0.target}`, { method: a0.method || 'POST', body: JSON.stringify(a0.body || {}) });
      flash(`${a0.label} tamamlandı.`);
    } catch (e) { flash(e instanceof Error ? e.message : 'Aksiyon başarısız.', true); }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2"><Bot size={18} className="text-blue-600" /> AI Asistanlar</h2>
      <p className="text-sm text-slate-500">{internal
        ? 'Rol-odaklı 8 asistan — yanıtlar canlı kayıtlardan üretilir (uydurma yok). Aksiyonlar yalnız sizin onayınızla çalışır.'
        : 'Rol-odaklı asistanlar — sipariş, kalite, finans, teklif ve daha fazlası hakkında canlı kayıtlarınıza dayalı yanıt alırsın. Soracağınız soruya göre yanıt üretilir; veri yoksa asistan açıkça söyler.'}</p>
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}

      {assistants === null && <div className="rounded-2xl border border-slate-200 bg-white px-4 py-6 text-center text-slate-400 text-sm">Yükleniyor…</div>}
      <div className="grid gap-3 md:grid-cols-2">
        {(assistants || []).map(a0 => (
          <button key={a0.id} onClick={() => { setActive(a0); setSessionId(''); setMsgs([]); setError(''); }} className="text-left rounded-2xl border border-slate-200 bg-white p-4 hover:border-blue-300 hover:shadow-sm transition">
            <div className="flex items-center gap-2 font-bold text-slate-900"><Bot size={15} className="text-blue-600" /> {a0.name}</div>
            <div className="text-xs text-slate-500 mt-1">{a0.description}</div>
          </button>
        ))}
      </div>

      {sessions.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-sm font-bold text-slate-700 mb-2">Son konuşmalar</div>
          <div className="space-y-1">
            {sessions.slice(0, 6).map(s0 => (
              <button key={s0.id} onClick={() => openSession(s0)} className="w-full text-left flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 hover:bg-slate-50 rounded-lg px-2 py-1.5">
                <span className="font-bold text-slate-700">{(assistants || []).find(a0 => a0.id === s0.assistant_id)?.name || s0.assistant_id}</span>
                <span className="truncate max-w-[50%]">{s0.title}</span>
                <span className="text-slate-400">{s0.messages} mesaj · {new Date(s0.updated_at).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {active && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setActive(null)}>
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[85vh] flex flex-col p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-lg font-extrabold text-slate-900 flex items-center gap-2"><Bot size={18} className="text-blue-600" /> {active.name}</h3>
              <button onClick={() => setActive(null)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>
            <div className="flex-1 overflow-y-auto py-3 space-y-2 min-h-[220px]">
              {msgs.length === 0 && <div className="text-sm text-slate-500 bg-blue-50 rounded-2xl px-3 py-2">{active.greeting}</div>}
              {msgs.map(m0 => {
                const mine = m0.role === 'user';
                return (
                  <div key={m0.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${mine ? 'bg-[#1F5EFF] text-white' : 'bg-slate-100 text-slate-800'}`}>
                      <div className="whitespace-pre-wrap break-words">{m0.content}</div>
                    </div>
                  </div>
                );
              })}
            </div>
            {msgs.length === 0 && (
              <div className="flex flex-wrap gap-2 pb-2">
                {active.suggestions.map(s0 => <button key={s0} onClick={() => send(s0)} disabled={busy} className="px-3 py-1.5 rounded-full border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50">{s0}</button>)}
              </div>
            )}
            {(() => {
              const last = msgs[msgs.length - 1];
              if (!last || last.role !== 'assistant') return null;
              return (
                <div className="flex flex-wrap items-start justify-between gap-2 pt-1">
                  <div className="flex flex-wrap gap-2">
                    {(last.suggestions || []).slice(0, 3).map(s0 => <button key={s0} onClick={() => send(s0)} disabled={busy} className="px-3 py-1.5 rounded-full border border-slate-300 text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50">{s0}</button>)}
                  </div>
                  <AiActionRow actions={last.actions || []} onNav={nav => { setActive(null); onNavigate?.(nav); }} onApi={runAction} />
                </div>
              );
            })()}
            <div className="pt-3 border-t border-slate-200 flex items-end gap-2">
              <textarea value={input} onChange={e => setInput(e.target.value)} rows={2} placeholder="Sorunuzu yazın… (Ctrl+Enter ile gönder)" className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm" onKeyDown={e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } }} />
              <button onClick={() => send()} disabled={busy || !input.trim()} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50 inline-flex items-center gap-1"><CornerDownLeft size={13} /> Sor</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── AI asistan yanıtlarındaki öneriler + aksiyonlar (onay kapılı) ──
   Not: actions üretici asistan yanıtıyla gelir; ProducerAiSection içinde
   send() sonucundaki r.actions render edilir. Aşağıdaki bileşen bunun
   paylaşılan görünümüdür (düzenli kullanım için). */
export function AiActionRow({ actions, onNav, onApi }: { actions: AiAction[]; onNav: (nav: string) => void; onApi: (a: AiAction) => void }) {
  if (!actions.length) return null;
  return (
    <div className="flex flex-wrap gap-2 pt-1">
      {actions.map(a0 => a0.action === 'nav'
        ? <button key={a0.label} onClick={() => onNav(a0.target || 'dashboard')} className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100">{a0.label}</button>
        : <button key={a0.label} onClick={() => onApi(a0)} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold">{a0.label}</button>)}
    </div>
  );
}

/* ── Raporlar (P1.9): performans skor kartı + CSV/Excel dışa aktarma ── */
interface ReportScore {
  production: { toplam: number; tamamlanan: number; aktif: number; ortalamaIlerleme: number; gecikenAktif: number };
  delivery: { zamanindaTeslim: number; gecikmeliTeslim: number };
  quality: { qcToplam: number; uygun: number; uygunsuz: number; kusurOrani: number | null; ncrToplam: number; ncrAcik: number; ncrKapanan: number };
  finance: { faturaAdet: number; faturaToplam: number; odenen: number; acikBakiye: number } | null;
  scores: { kalite: number | null; teslim: number | null; ncr: number | null; genel: number | null };
}
const SCORE_TONE = (v: number | null) => v === null ? 'text-slate-300' : v >= 90 ? 'text-emerald-600' : v >= 70 ? 'text-amber-600' : 'text-red-600';

export function ProducerReportsSection({ apiBase, perms, flash, internal }: { apiBase: string; perms: ProducerPerms; flash: (m: string, err?: boolean) => void; internal: boolean }) {
  const [score, setScore] = useState<ReportScore | null>(null);
  const [orders, setOrders] = useState<Record<string, unknown>[] | null>(null);
  const [quality, setQuality] = useState<{ qc: Record<string, unknown>[]; ncrs: Record<string, unknown>[] } | null>(null);
  const [finance, setFinance] = useState<{ invoices: Record<string, unknown>[]; payments: Record<string, unknown>[] } | null>(null);
  const [canFinance, setCanFinance] = useState(false);
  const [error, setError] = useState('');
  const companyId = companyIdFor(internal);
  const qs = internal && companyId ? `?companyId=${companyId}` : '';

  const qf = (fmt: string) => qs ? `${qs}&format=${fmt}` : `?format=${fmt}`;

  const load = useCallback(async () => {
    try {
      const sc = await apiRequest(`${apiBase}/reports/score${qs}`);
      setScore(sc);
      setCanFinance(!!sc.finance);
    } catch (e) { setError(e instanceof Error ? e.message : 'Skor kartı alınamadı.'); }
    try { const o = await apiRequest(`${apiBase}/reports/orders${qs}`); setOrders(o.rows); } catch { setOrders([]); }
    try { const q0 = await apiRequest(`${apiBase}/reports/quality${qs}`); setQuality({ qc: q0.qc, ncrs: q0.ncrs }); } catch { setQuality({ qc: [], ncrs: [] }); }
    try { const f0 = await apiRequest(`${apiBase}/reports/finance${qs}`); setFinance({ invoices: f0.invoices, payments: f0.payments }); setCanFinance(true); } catch { setFinance(null); setCanFinance(false); }
  }, [apiBase, qs]);
  useEffect(() => { load(); }, [load]);

  const Metric = ({ label, value, suffix, tone }: { label: string; value: number | string | null; suffix?: string; tone?: (v: number | null) => string }) => (
    <div className="rounded-xl border border-slate-200 bg-white p-3">
      <div className="text-[11px] uppercase tracking-wide text-slate-400">{label}</div>
      <div className={`mt-1 text-2xl font-extrabold ${tone ? tone(typeof value === 'number' ? value : null) : 'text-slate-800'}`}>
        {value === null || value === undefined ? '—' : typeof value === 'number' ? value.toLocaleString('tr-TR') : value}{suffix && value !== null ? <span className="text-sm font-bold text-slate-400">{suffix}</span> : ''}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2"><BarChart3 size={18} className="text-blue-600" /> Raporlar</h2>
      <p className="text-sm text-slate-500">{internal
        ? 'Firma performansı canlı kayıtlardan hesaplanır (uydurma yok). CSV/Excel dışa aktarma tarayıcı indirmesiyle çalışır.'
        : 'Performansınız canlı kayıtlarınızdan hesaplanır: üretim, teslim, kalite ve (yetkiniz varsa) finans. Raporları CSV/Excel olarak indirebilirsiniz.'}</p>
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}

      {/* Performans skor kartı */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-slate-700">Performans Skor Kartı</span>
          {score && score.scores.genel !== null && (
            <div className="flex items-baseline gap-1">
              <span className="text-xs font-bold text-slate-500">GENEL SKOR</span>
              <span className={`text-3xl font-extrabold ${SCORE_TONE(score.scores.genel)}`}>{score.scores.genel}</span>
              <span className="text-sm text-slate-400">/100</span>
            </div>
          )}
        </div>
        {score === null && <div className="text-sm text-slate-400">Hesaplanıyor…</div>}
        {score && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              <Metric label="Genel Skor" value={score.scores.genel} suffix="/100" tone={SCORE_TONE} />
              <Metric label="Kalite Skoru" value={score.scores.kalite} suffix="/100" tone={SCORE_TONE} />
              <Metric label="Teslim Skoru" value={score.scores.teslim} suffix="/100" tone={SCORE_TONE} />
              <Metric label="NCR Kapanma" value={score.scores.ncr} suffix="/100" tone={SCORE_TONE} />
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
              <Metric label="Sipariş (toplam)" value={score.production.toplam} />
              <Metric label="Aktif Sipariş" value={score.production.aktif} />
              <Metric label="Ortalama İlerleme" value={score.production.ortalamaIlerleme} suffix=" /12 aşama" />
              <Metric label="Zamanında Teslim" value={score.delivery.zamanindaTeslim} />
              <Metric label="Geciken (aktif)" value={score.production.gecikenAktif} />
              <Metric label="QC Kaydı" value={score.quality.qcToplam} />
              <Metric label="Kusur Oranı" value={score.quality.kusurOrani === null ? null : `%${score.quality.kusurOrani}`} />
              <Metric label="Açık NCR" value={score.quality.ncrAcik} />
              <Metric label="NCR Kapanan" value={score.quality.ncrKapanan} />
              {canFinance && score.finance && <Metric label="Açık Bakiye" value={score.finance.acikBakiye.toLocaleString('tr-TR')} />}
            </div>
            {(score.scores.kalite === null && score.scores.teslim === null && score.scores.ncr === null) && (
              <div className="text-xs text-slate-500">Skor bileşenleri için henüz yeterli kayıt yok — kalite kaydı girdikçe ve siparişler tamamlandıkça skorlar oluşur (uydurma yok).</div>
            )}
          </>
        )}
      </div>

      {/* Sipariş raporu */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-slate-700">Sipariş Raporu ({(orders || []).length})</span>
          <span className="flex items-center gap-2">
            <a href={`${apiBase}/reports/orders${qf('xlsx')}`} className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-blue-600 hover:bg-blue-50">Excel İndir</a>
            <a href={`${apiBase}/reports/orders${qf('csv')}`} className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50">CSV İndir</a>
          </span>
        </div>
        {(orders || []).length === 0 && <div className="text-sm text-slate-400">Sipariş kaydı yok.</div>}
        {(orders || []).slice(0, 8).map((r, i0) => (
          <div key={i0} className="flex flex-wrap items-center gap-2 text-xs text-slate-600 border-b border-slate-100 pb-1">
            <span className="font-mono font-bold">{String(r.poNo)}</span><span>{String(r.baslik)}</span>
            <span>{String(r.durum)} · {String(r.asama)}</span>
            {String(r.gecikme) === 'GECİKTİ' && <span className="px-1.5 py-0.5 rounded-full border text-[10px] font-bold bg-red-50 text-red-600">GECİKTİ</span>}
            {String(r.acikNcr) === 'VAR' && <span className="px-1.5 py-0.5 rounded-full border text-[10px] font-bold bg-orange-50 text-orange-600">NCR</span>}
          </div>
        ))}
        {(orders || []).length > 8 && <div className="text-xs text-slate-400">+{(orders || []).length - 8} kayıt — tam liste Excel/CSV çıktısında.</div>}
      </div>

      {/* Kalite raporu */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-bold text-slate-700">Kalite Raporu ({(quality?.qc || []).length} QC · {(quality?.ncrs || []).length} NCR)</span>
          <span className="flex items-center gap-2">
            <a href={`${apiBase}/reports/quality${qf('xlsx')}`} className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-blue-600 hover:bg-blue-50">Excel İndir</a>
            <a href={`${apiBase}/reports/quality${qf('csv')}`} className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50">CSV İndir</a>
          </span>
        </div>
        {(quality?.qc || []).length === 0 && <div className="text-sm text-slate-400">Kalite kaydı yok.</div>}
        {(quality?.qc || []).slice(0, 6).map((r, i0) => (
          <div key={i0} className="flex flex-wrap items-center gap-2 text-xs text-slate-600 border-b border-slate-100 pb-1">
            <span className="font-mono font-bold">{String(r.poNo)}</span><span>{String(r.kontrol)}</span>
            <span>{String(r.tarih)} · {String(r.sonuc)}</span>
            {String(r.sonuc) === 'UYGUNSUZ' && <span className="px-1.5 py-0.5 rounded-full border text-[10px] font-bold bg-red-50 text-red-600">UYGUNSUZ</span>}
          </div>
        ))}
      </div>

      {/* Finans raporu (yalnız finance view) */}
      {canFinance && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-bold text-slate-700">Finans Raporu ({(finance?.invoices || []).length} fatura · {(finance?.payments || []).length} ödeme)</span>
            <span className="flex items-center gap-2">
              <a href={`${apiBase}/reports/finance${qf('xlsx')}`} className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-blue-600 hover:bg-blue-50">Excel İndir</a>
              <a href={`${apiBase}/reports/finance${qf('csv')}`} className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50">CSV İndir</a>
            </span>
          </div>
          {(finance?.invoices || []).length === 0 && <div className="text-sm text-slate-400">Fatura kaydı yok.</div>}
          {(finance?.invoices || []).slice(0, 6).map((r, i0) => (
            <div key={i0} className="flex flex-wrap items-center gap-2 text-xs text-slate-600 border-b border-slate-100 pb-1">
              <span className="font-mono font-bold">{String(r.faturaNo)}</span><span>{String(r.poNo)}</span>
              <span>{Number(r.tutar).toLocaleString('tr-TR')} {String(r.para)} · ödenen {Number(r.odenen).toLocaleString('tr-TR')}</span>
              <span className="px-1.5 py-0.5 rounded-full border text-[10px] font-bold bg-slate-100 text-slate-600">{String(r.durum)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
