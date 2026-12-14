/**
 * Üretici Portalı panel modülleri (P1.1 — Master Prompt FAZ 1 altyapısı).
 * WorkPortal (group='uretici') bu bölümleri RBAC yetkilerine göre gösterir;
 * yetki kaynağı GET /api/producer/rbac (server zorunlu — menü gizleme yalnız UX).
 */
import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../../utils/databaseState';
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

/* ── Belgelerim (P1.1: kasa listesi + süre durumları; yükleme FAZ 2) ── */
interface DocRow { id: string; category: string; title: string; doc_no: string | null; issue_date: string | null; expiry_date: string | null; file_name: string | null; version_no: number; status: string; expiryState: string | null; created_at: string; }

export function ProducerDocumentsSection({ apiBase, perms, internal }: { apiBase: string; perms: ProducerPerms; internal: boolean }) {
  const [docs, setDocs] = useState<DocRow[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    (async () => {
      try {
        const cid = internal ? `?companyId=${companyIdFor(true)}` : '';
        const r = await apiRequest(`${apiBase}/documents${cid}`);
        setDocs(r.documents);
      } catch (e) { setError(e instanceof Error ? e.message : 'Belgeler alınamadı.'); }
    })();
  }, [apiBase, internal]);

  const stateBadge = (s: string | null) => {
    if (!s) return <span className="text-xs text-slate-400">süresiz</span>;
    const tone = s === 'gecti' ? 'bg-red-50 text-red-700 border-red-200' : s === 'kritik_30' ? 'bg-orange-50 text-orange-700 border-orange-200' : s === 'uyari_60' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200';
    const label = s === 'gecti' ? 'SÜRESİ GEÇTİ' : s === 'kritik_30' ? 'KRİTİK (≤30 gün)' : s === 'uyari_60' ? 'UYARI (≤60 gün)' : 'Geçerli';
    return <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${tone}`}>{label}</span>;
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-extrabold text-slate-900">Belge Kasası</h2>
      <p className="text-sm text-slate-500">Yasal/teknik belge kayıtları ve sertifika süre takibi (60 gün uyarı, 30 gün kritik). Dosya yükleme bir sonraki fazda açılır.</p>
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
            <tr><th className="px-4 py-3">Belge</th><th className="px-4 py-3">Kategori</th><th className="px-4 py-3">No / Tarih</th><th className="px-4 py-3">Geçerlilik</th><th className="px-4 py-3">Süre</th><th className="px-4 py-3">Durum</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {docs === null && <tr><td colSpan={6} className="px-4 py-6 text-center text-slate-400">Yükleniyor…</td></tr>}
            {docs !== null && docs.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Belge kaydı yok.</td></tr>}
            {(docs || []).map(d => (
              <tr key={d.id} className="hover:bg-slate-50">
                <td className="px-4 py-3"><div className="font-bold text-slate-900 flex items-center gap-2"><FileText size={14} className="text-slate-400" /> {d.title}</div><div className="text-xs text-slate-500">v{d.version_no} · {fmtDay(d.created_at)}</div></td>
                <td className="px-4 py-3 text-slate-600">{d.category}</td>
                <td className="px-4 py-3 text-slate-600 text-xs">{d.doc_no || '—'}<br />{fmtDay(d.issue_date)}</td>
                <td className="px-4 py-3 text-slate-600">{fmtDay(d.expiry_date)}</td>
                <td className="px-4 py-3">{stateBadge(d.expiryState)}</td>
                <td className="px-4 py-3 text-xs text-slate-500">{d.status}{d.file_name ? ` · ${d.file_name}` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
