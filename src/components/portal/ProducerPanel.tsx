/**
 * Üretici Portalı panel modülleri (P1.1 — Master Prompt FAZ 1 altyapısı).
 * WorkPortal (group='uretici') bu bölümleri RBAC yetkilerine göre gösterir;
 * yetki kaynağı GET /api/producer/rbac (server zorunlu — menü gizleme yalnız UX).
 */
import { useState, useEffect, useCallback } from 'react';
import { apiRequest, getStoredAuthToken } from '../../utils/databaseState';
import { Plus, X, Factory as FactoryIcon, FileText, Check, MapPin } from 'lucide-react';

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
