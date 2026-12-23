/**
 * Alıcı Portalı Yönetimi (EXIMERA iç birimi — admin portal görünümü, Talep 26/27)
 *
 * Admin portal oturumu (admin_sessions) portalSession köprüsüyle /api/portal/*
 * uçlarına yetkilidir: firma açma/pasifleştirme, firma kullanıcı yönetimi,
 * teklif talepleri + siparişler (tüm firmalar, okuma) ve faaliyet günlüğü.
 * Veri uçları BuyerPortal ile AYNIdır — tek doğruluk kaynağı portalRouter.
 */
import { useState, useEffect, useCallback, type ReactNode } from 'react';
import { apiRequest } from '../../utils/databaseState';
import {
  Building2, Plus, RefreshCw, Users, FileText, Package, Activity, Search,
  X, Check, ChevronLeft, ChevronRight, KeyRound, UserPlus, AlertTriangle,
  ShieldCheck, Bot, Lock, Lightbulb, DollarSign,
} from 'lucide-react';
import { AiRulesPanel, PermMatrixPanel, LearningPanel, QualityInspectionsPanel } from '../../components/portal/BuyerPortal';

const STATUS_LABELS: Record<string, string> = {
  new: 'Yeni', quoted: 'Teklif Bekliyor', ordered: 'Sipariş Oluşturuldu', confirmed: 'Onaylandı',
  prepayment_pending: 'Ön Ödeme Bekleniyor', in_production: 'Üretimde', quality_check: 'Kalite Kontrolü',
  ready_to_ship: 'Sevkiyata Hazır', in_transit: 'Transit', delivered: 'Teslim Edildi',
  closed: 'Kapalı', cancelled: 'İptal Edildi',
};
const ROLE_OPTIONS: [string, string][] = [
  ['company_owner', 'Firma Yöneticisi'], ['company_admin', 'Firma Administratörü'],
  ['purchasing_manager', 'Satın Alma Müdürü'], ['finance_manager', 'Finans Sorumlusu'],
  ['logistics_manager', 'Lojistik Sorumlusu'], ['quality_manager', 'Kalite Kontrol Sorumlusu'],
  ['viewer', 'İzleyici'],
];
const ACTION_LABELS: Record<string, string> = {
  'company.created': 'Firma açıldı', 'company.updated': 'Firma güncellendi',
  'user.created': 'Kullanıcı eklendi', 'user.updated': 'Kullanıcı güncellendi',
  'request.created': 'Teklif talebi oluşturuldu', 'order.created': 'Sipariş oluşturuldu',
  'order.status': 'Sipariş durumu değişti', 'payment.declared': 'Ödeme bildirimi',
  'payment.verified': 'Ödeme doğrulama', 'document.uploaded': 'Belge yüklendi',
  'ticket.created': 'Destek talebi', 'quotation.created': 'Teklif gönderildi',
  'quotation.approved': 'Teklif onaylandı',
};

interface CompanyRow { id: string; name: string; taxId: string | null; country: string | null; currency: string; createdAt: string; active: boolean; users: number; requests: number; orders: number; }
interface PortalUserRow { id: string; username: string; role: string; roleLabel: string; active: boolean; email: string | null; createdAt: string; }
interface RequestRow { id: string; productName: string; category: string | null; quantity: number; unit: string | null; status: string; createdAt: string; companyName?: string; }
interface OrderRow { id: string; orderNumber: string; productName: string; quantity: number; currency: string; status: string; createdAt: string; companyName?: string; }
interface AuditEntry { id: string; action: string; payload: Record<string, unknown>; companyId: string; companyName: string | null; createdAt: string; }
type MeStats = { companiesTotal: number; ordersTotal: number; ordersActive: number; requestsTotal: number; requestsPending: number; portalUsers: number };

const fmtDate = (iso: string | null | undefined) => { try { return iso ? new Date(iso).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }) : '—'; } catch { return '—'; } };
const fmtDay = (iso: string | null | undefined) => { try { return iso ? new Date(iso).toLocaleDateString('tr-TR') : '—'; } catch { return '—'; } };

function StatCard({ label, value, accent }: { label: string; value: number | string; accent: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
      <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</div>
      <div className={`mt-1 text-3xl font-extrabold ${accent}`}>{value}</div>
    </div>
  );
}

function Pager({ page, totalPages, onPage }: { page: number; totalPages: number; onPage: (p: number) => void }) {
  if (totalPages <= 1) return null;
  return (
    <div className="flex items-center gap-2 justify-end">
      <button disabled={page <= 1} onClick={() => onPage(page - 1)} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40"><ChevronLeft size={14} /></button>
      <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">Sayfa {page}/{totalPages}</span>
      <button disabled={page >= totalPages} onClick={() => onPage(page + 1)} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40"><ChevronRight size={14} /></button>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const good = ['delivered', 'closed', 'confirmed', 'in_production', 'ready_to_ship', 'in_transit'];
  const warn = ['new', 'quoted', 'ordered', 'prepayment_pending', 'quality_check'];
  const tone = status === 'cancelled' ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20'
    : good.includes(status) ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'
    : warn.includes(status) ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20'
    : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  return <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold whitespace-nowrap ${tone}`}>{STATUS_LABELS[status] || status}</span>;
}

/* ── Firma kullanıcıları modalı ── */
function CompanyUsersModal({ company, onClose, flash }: { company: CompanyRow; onClose: () => void; flash: (m: string, err?: boolean) => void }) {
  const [users, setUsers] = useState<PortalUserRow[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ username: '', password: '', role: 'viewer', email: '' });

  const load = useCallback(async () => {
    try { const r = await apiRequest(`/api/portal/company-users?companyId=${company.id}`); setUsers(r.users); }
    catch (e) { setError(e instanceof Error ? e.message : 'Kullanıcılar alınamadı.'); }
  }, [company.id]);
  useEffect(() => { load(); }, [load]);

  const addUser = async () => {
    setBusy(true); setError('');
    try {
      await apiRequest('/api/portal/company-users', { method: 'POST', body: JSON.stringify({ companyId: company.id, username: form.username.trim(), password: form.password, role: form.role, email: form.email.trim() || undefined }) });
      setForm({ username: '', password: '', role: 'viewer', email: '' });
      await load(); flash(`${company.name}: kullanıcı eklendi.`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Kullanıcı eklenemedi.'); }
    finally { setBusy(false); }
  };

  const patchUser = async (u: PortalUserRow, body: Record<string, unknown>, msg: string) => {
    setError('');
    try {
      await apiRequest(`/api/portal/company-users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ companyId: company.id, ...body }) });
      await load(); flash(`${u.username}: ${msg}`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Güncellenemedi.'); }
  };

  const resetPassword = (u: PortalUserRow) => {
    const np = window.prompt(`${u.username} için yeni parola (en az 12 karakter):`);
    if (np) patchUser(u, { newPassword: np }, 'parolası sıfırlandı.');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-4 max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-2"><Users size={16} className="text-blue-500" /> {company.name} — Kullanıcılar</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900"><X size={16} /></button>
        </div>
        {error && <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg px-3 py-2">{error}</div>}
        <div className="space-y-2">
          {users === null ? <div className="text-sm text-slate-400">Yükleniyor…</div>
            : users.length === 0 ? <div className="text-sm text-slate-500 dark:text-slate-400">Kullanıcı yok.</div>
            : users.map(u => (
              <div key={u.id} className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    {u.username}
                    {!u.active && <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-bold">PASİF</span>}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{u.roleLabel}{u.email ? ` · ${u.email}` : ''} · Eklendi: {fmtDay(u.createdAt)}</div>
                </div>
                <select value={u.role} onChange={e => patchUser(u, { role: e.target.value }, 'rolü güncellendi.')}
                  className="text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-slate-700 dark:text-slate-200">
                  {ROLE_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <button onClick={() => resetPassword(u)} title="Parola sıfırla" className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500"><KeyRound size={14} /></button>
                <button onClick={() => patchUser(u, { active: !u.active }, u.active ? 'pasifleştirildi.' : 'aktifleştirildi.')}
                  className={`text-xs font-bold px-2 py-1 rounded-lg ${u.active ? 'text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10' : 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10'}`}>
                  {u.active ? 'Pasifleştir' : 'Aktifleştir'}
                </button>
              </div>
            ))}
        </div>
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Yeni Kullanıcı Ekle</div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} placeholder="kullanıcı adı" className="sm:col-span-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
            <input value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="parola (≥12)" type="password" className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
            <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
              {ROLE_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="e-posta (ops.)" className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
          </div>
          <button onClick={addUser} disabled={busy || !form.username.trim() || form.password.length < 12} className="w-full px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50 flex items-center justify-center gap-2">
            <UserPlus size={14} /> {busy ? 'Ekleniyor…' : 'Kullanıcı Ekle'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Yeni firma modalı ── */
function NewCompanyModal({ onClose, onDone, flash }: { onClose: () => void; onDone: () => void; flash: (m: string, err?: boolean) => void }) {
  const [form, setForm] = useState({ name: '', taxId: '', country: '', currency: 'USD', ownerUsername: '', ownerPassword: '', ownerEmail: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ username: string; password?: string } | null>(null);

  const submit = async () => {
    setBusy(true); setError('');
    try {
      const r = await apiRequest('/api/portal/companies', { method: 'POST', body: JSON.stringify(form) });
      setCreated({ username: r.ownerUsername, password: r.ownerPassword });
      flash('Firma oluşturuldu.');
      onDone();
    } catch (e) { setError(e instanceof Error ? e.message : 'Firma oluşturulamadı.'); }
    finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-4 max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-2"><Building2 size={16} className="text-blue-500" /> Yeni Alıcı Firma</h3>
        {error && <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg px-3 py-2">{error}</div>}
        {created ? (
          <div className="space-y-3">
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 p-3 text-sm text-emerald-800 dark:text-emerald-300">
              Firma ve sahip hesabı oluşturuldu. Parola yalnızca bir kez gösterilir — kaydedin:
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-sm space-y-1 font-mono">
              <div><span className="text-slate-500">kullanıcı:</span> <b>{created.username}</b></div>
              {created.password && <div><span className="text-slate-500">parola:</span> <b>{created.password}</b></div>}
            </div>
            <button onClick={onClose} className="w-full px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold">Tamam</button>
          </div>
        ) : (
          <>
            <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Firma Adı *</span>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" autoFocus /></label>
            <div className="grid grid-cols-3 gap-2">
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Vergi No</span>
                <input value={form.taxId} onChange={e => setForm({ ...form, taxId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Ülke</span>
                <input value={form.country} onChange={e => setForm({ ...form, country: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Para Birimi</span>
                <select value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
                  <option>USD</option><option>EUR</option><option>TRY</option>
                </select></label>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Sahip Hesabı (company_owner)</div>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Kullanıcı Adı *</span>
                <input value={form.ownerUsername} onChange={e => setForm({ ...form, ownerUsername: e.target.value })} placeholder="örn. acme_owner" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Parola <span className="font-normal">(boş bırakılırsa üretilir)</span></span>
                <input value={form.ownerPassword} onChange={e => setForm({ ...form, ownerPassword: e.target.value })} type="password" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">E-posta</span>
                <input value={form.ownerEmail} onChange={e => setForm({ ...form, ownerEmail: e.target.value })} type="email" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" /></label>
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-bold">İptal</button>
              <button onClick={submit} disabled={busy || !form.name.trim() || !form.ownerUsername.trim()} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">{busy ? 'Oluşturuluyor…' : 'Firma Oluştur'}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ── v42: Teklif talebi DETAYI + EXIMERA fiyatlandırma (admin panel yüzeyi — portalRouter ile aynı uçlar) ── */
interface QuotationRow { id: string; quoteNumber: string; quoteDate: string; validUntil?: string; productName: string; quantity: number; unitPrice: number; totalPrice: number; currency: string; incoterms?: string; paymentTerms?: string; deliveryTime?: string; technicalTerms?: string; notes?: string; status: string; createdAt: string; }
interface RequestDetailData { request: RequestRow & { specifications?: string | null; targetPrice?: number | null; originPreference?: string | null; deliveryCountry?: string | null; deliveryPoint?: string | null; incoterms?: string | null; deliveryTime?: string | null; packaging?: string | null; qualityRequirements?: string | null; notes?: string | null; companyName?: string }; quotations: QuotationRow[]; }
const QUOTE_STATUS_LABELS: Record<string, string> = { draft: 'Taslak', sent: 'Gönderildi', approved: 'Onaylandı', rejected: 'Reddedildi', expired: 'Süresi Geçti' };
const quoteTone = (s0: string) => s0 === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20' : s0 === 'rejected' ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20' : 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20';

function RequestDetailModal({ req, onClose, flash, onChanged }: { req: RequestRow; onClose: () => void; flash: (m: string, err?: boolean) => void; onChanged: () => void }) {
  const [detail, setDetail] = useState<RequestDetailData | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [form, setForm] = useState({ quantity: '', unitPrice: '', currency: 'USD', validUntil: '', incoterms: 'FOB', paymentTerms: '', deliveryTime: '', technicalTerms: '', notes: '' });

  const load = useCallback(async () => {
    try { setDetail(await apiRequest(`/api/portal/quotation-requests/${req.id}`)); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Talep detayı alınamadı.'); }
  }, [req.id]);
  useEffect(() => { load(); }, [load]);

  const openQuoteForm = () => {
    if (!detail) return;
    setForm({ quantity: String(detail.request.quantity), unitPrice: '', currency: 'USD', validUntil: '', incoterms: detail.request.incoterms || 'FOB', paymentTerms: '', deliveryTime: detail.request.deliveryTime || '', technicalTerms: '', notes: '' });
    setQuoteOpen(true);
  };

  const submitQuotation = async () => {
    if (!detail) return;
    if (!form.unitPrice || Number(form.unitPrice) <= 0) { setError('Birim fiyat girin.'); return; }
    setBusy(true); setError('');
    try {
      const r = await apiRequest('/api/portal/quotations', { method: 'POST', body: JSON.stringify({
        requestId: detail.request.id,
        quantity: Number(form.quantity) || detail.request.quantity,
        unitPrice: Number(form.unitPrice),
        currency: form.currency,
        validUntil: form.validUntil || undefined,
        incoterms: form.incoterms,
        paymentTerms: form.paymentTerms || undefined,
        deliveryTime: form.deliveryTime || undefined,
        technicalTerms: form.technicalTerms || undefined,
        notes: form.notes || undefined,
      }) });
      flash(`Teklif gönderildi: ${r.quoteNumber} — alıcı panelinde görebilir.`);
      setQuoteOpen(false);
      await load();
      onChanged();
    } catch (e) { setError(e instanceof Error ? e.message : 'Teklif kaydedilemedi.'); }
    finally { setBusy(false); }
  };

  const inp = 'w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm';
  const dl = (k: string, v: ReactNode) => <div><dt className="text-xs text-slate-500 dark:text-slate-400">{k}</dt><dd className="text-sm font-semibold text-slate-900 dark:text-slate-100">{v ?? '—'}</dd></div>;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-3xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-4 max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <FileText size={16} className="text-blue-500" /> Talep Detayı — {req.productName}
            {detail && <StatusBadge status={detail.request.status} />}
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900"><X size={16} /></button>
        </div>
        {error && <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg px-3 py-2">{error}</div>}
        {detail === null ? <div className="text-sm text-slate-400 py-6 text-center">Yükleniyor…</div> : (
          <>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-3">
                {dl('Firma', detail.request.companyName)}
                {dl('Ürün', detail.request.productName)}
                {dl('Kategori', detail.request.category)}
                {dl('Miktar', `${detail.request.quantity} ${detail.request.unit || ''}`)}
                {dl('Hedef Fiyat', detail.request.targetPrice ?? '—')}
                {dl('Menşe Tercihi', detail.request.originPreference)}
                {dl('Teslim Şekli', detail.request.incoterms)}
                {dl('Teslim Ülkesi', detail.request.deliveryCountry)}
                {dl('Teslim Noktası', detail.request.deliveryPoint)}
                {dl('Teslimat Zamanı', detail.request.deliveryTime)}
                {dl('Ambalaj', detail.request.packaging)}
                {dl('Talep Tarihi', fmtDay(detail.request.createdAt))}
                {detail.request.specifications && <div className="col-span-2 sm:col-span-3">{dl('Teknik Özellikler', detail.request.specifications)}</div>}
                {detail.request.qualityRequirements && <div className="col-span-2 sm:col-span-3">{dl('Kalite Gereklilikleri', detail.request.qualityRequirements)}</div>}
                {detail.request.notes && <div className="col-span-2 sm:col-span-3">{dl('Ek Notlar', detail.request.notes)}</div>}
              </dl>
            </div>

            <div className="rounded-xl border border-blue-200 dark:border-blue-500/20 bg-blue-50/40 dark:bg-blue-500/10 p-4">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 flex items-center gap-1.5"><DollarSign size={14} className="text-blue-600" /> Teklif Oluştur (EXIMERA)</h4>
                <button onClick={() => (quoteOpen ? setQuoteOpen(false) : openQuoteForm())} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold">
                  <Plus size={13} /> {quoteOpen ? 'Formu Kapat' : 'Fiyatlandır'}
                </button>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Oluşturulan teklif alıcının &quot;Teklif Talepleri&quot; ekranına düşer; alıcı onaylarsa sipariş otomatik açılır.</p>
              {quoteOpen && (
                <div className="mt-3 space-y-2">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <label className="text-[11px] text-slate-500">Miktar<input type="number" min="0.001" step="any" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} className={`mt-0.5 ${inp}`} /></label>
                    <label className="text-[11px] text-slate-500">Birim Fiyat *<input type="number" min="0" step="any" value={form.unitPrice} onChange={e => setForm({ ...form, unitPrice: e.target.value })} className={`mt-0.5 ${inp}`} placeholder="0.00" /></label>
                    <label className="text-[11px] text-slate-500">Para Birimi<select value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })} className={`mt-0.5 ${inp}`}><option>USD</option><option>EUR</option><option>TRY</option></select></label>
                    <label className="text-[11px] text-slate-500">Geçerlilik<input value={form.validUntil} onChange={e => setForm({ ...form, validUntil: e.target.value })} className={`mt-0.5 ${inp}`} placeholder="2026-01-31" /></label>
                    <label className="text-[11px] text-slate-500">Teslim Şekli<select value={form.incoterms} onChange={e => setForm({ ...form, incoterms: e.target.value })} className={`mt-0.5 ${inp}`}><option>FOB</option><option>CIF</option><option>EXW</option><option>DDP</option><option>DAP</option><option>FCA</option></select></label>
                    <label className="text-[11px] text-slate-500">Teslimat Süresi<input value={form.deliveryTime} onChange={e => setForm({ ...form, deliveryTime: e.target.value })} className={`mt-0.5 ${inp}`} placeholder="30 gün içinde" /></label>
                    <label className="text-[11px] text-slate-500 col-span-2 sm:col-span-3">Ödeme Şartları<input value={form.paymentTerms} onChange={e => setForm({ ...form, paymentTerms: e.target.value })} className={`mt-0.5 ${inp}`} placeholder="%30 peşin / %70 konşimento karşılığı" /></label>
                    <label className="text-[11px] text-slate-500 col-span-2 sm:col-span-3">Teknik Şartlar<textarea value={form.technicalTerms} onChange={e => setForm({ ...form, technicalTerms: e.target.value })} rows={2} className={`mt-0.5 ${inp}`} /></label>
                    <label className="text-[11px] text-slate-500 col-span-2 sm:col-span-3">Not<textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} className={`mt-0.5 ${inp}`} /></label>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button onClick={() => setQuoteOpen(false)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold">Vazgeç</button>
                    <button disabled={busy} onClick={submitQuotation} className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">{busy ? 'Gönderiliyor…' : 'Teklifi Gönder'}</button>
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200 mb-3">Teklifler ({detail.quotations.length})</h4>
              {detail.quotations.length === 0 ? <p className="text-xs text-slate-400">Henüz teklif yok — &quot;Fiyatlandır&quot; ile teklif oluşturun.</p> : (
                <div className="space-y-2">
                  {detail.quotations.map(q => (
                    <div key={q.id} className="rounded-lg border border-slate-200 dark:border-slate-800 p-3">
                      <div className="flex flex-wrap items-center gap-2 mb-2">
                        <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100">{q.quoteNumber}</span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${quoteTone(q.status)}`}>{QUOTE_STATUS_LABELS[q.status] || q.status}</span>
                        <span className="text-[11px] text-slate-400">{fmtDay(q.quoteDate)}</span>
                        <span className="ml-auto text-sm font-bold text-slate-900 dark:text-slate-100">{q.unitPrice} {q.currency} × {q.quantity} = {q.totalPrice} {q.currency}</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                        <div>Incoterms: <b>{q.incoterms || '—'}</b></div>
                        <div>Geçerlilik: <b>{q.validUntil ? fmtDay(q.validUntil) : '—'}</b></div>
                        <div className="col-span-2">{q.paymentTerms ? `Ödeme: ${q.paymentTerms}` : ''}{q.deliveryTime ? ` · Teslimat: ${q.deliveryTime}` : ''}</div>
                        {q.technicalTerms && <div className="col-span-2 sm:col-span-4 whitespace-pre-wrap">{q.technicalTerms}</div>}
                        {q.notes && <div className="col-span-2 sm:col-span-4 whitespace-pre-wrap text-slate-500">{q.notes}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ── v42: Sipariş DETAYI + Gözetim & Numune (admin panel yüzeyi — v41 paneli yeniden kullanılır) ── */
function OrderDetailModal({ order, onClose, flash }: { order: OrderRow; onClose: () => void; flash: (m: string, err?: boolean) => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-3xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-4 max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Package size={16} className="text-blue-500" /> {order.orderNumber} <StatusBadge status={order.status} />
          </h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900"><X size={16} /></button>
        </div>
        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-3 rounded-xl border border-slate-200 dark:border-slate-800 p-4">
          <div><dt className="text-xs text-slate-500 dark:text-slate-400">Firma</dt><dd className="text-sm font-semibold text-slate-900 dark:text-slate-100">{order.companyName || '—'}</dd></div>
          <div><dt className="text-xs text-slate-500 dark:text-slate-400">Ürün</dt><dd className="text-sm font-semibold text-slate-900 dark:text-slate-100">{order.productName}</dd></div>
          <div><dt className="text-xs text-slate-500 dark:text-slate-400">Miktar</dt><dd className="text-sm font-semibold text-slate-900 dark:text-slate-100">{order.quantity} <span className="text-xs font-normal text-slate-500">{order.currency}</span></dd></div>
          <div><dt className="text-xs text-slate-500 dark:text-slate-400">Açılış</dt><dd className="text-sm font-semibold text-slate-900 dark:text-slate-100">{fmtDay(order.createdAt)}</dd></div>
        </dl>
        <QualityInspectionsPanel orderId={order.id} isAdmin flash={m => flash(m)} onChanged={() => {}} />
      </div>
    </div>
  );
}

export function BuyerPortalView({ initialTab, onTabChange }: { initialTab?: string; onTabChange?: (t: string) => void } = {}) {
  const [tab, setTab] = useState<'ozet' | 'firmalar' | 'talepler' | 'siparisler' | 'faaliyetler' | 'yetkiler' | 'ai' | 'guvenlik' | 'ogrenme'>('ozet');
  const [stats, setStats] = useState<MeStats | null>(null);
  const [error, setError] = useState('');
  const [flashMsg, setFlashMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [cPage, setCPage] = useState(1);
  const [cTotalPages, setCTotalPages] = useState(1);
  const [cQuery, setCQuery] = useState('');
  const [showNewCompany, setShowNewCompany] = useState(false);

  const switchTab = (t: typeof tab) => { setTab(t); onTabChange?.(t); };

  // Sidebar açılır listesinden gelen alt sekme seçimi
  useEffect(() => {
    if (initialTab && ['ozet', 'firmalar', 'talepler', 'siparisler', 'faaliyetler', 'yetkiler', 'ai', 'guvenlik', 'ogrenme'].includes(initialTab)) setTab(initialTab as typeof tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab]);
  const [usersCompany, setUsersCompany] = useState<CompanyRow | null>(null);
  const [detailReq, setDetailReq] = useState<RequestRow | null>(null);
  const [detailOrder, setDetailOrder] = useState<OrderRow | null>(null);

  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [rPage, setRPage] = useState(1);
  const [rTotalPages, setRTotalPages] = useState(1);
  const [rQuery, setRQuery] = useState('');

  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [oPage, setOPage] = useState(1);
  const [oTotalPages, setOTotalPages] = useState(1);
  const [oQuery, setOQuery] = useState('');

  const [audit, setAudit] = useState<AuditEntry[]>([]);

  const flash = (m: string, err = false) => { if (err) setError(m); else { setFlashMsg(m); setError(''); setTimeout(() => setFlashMsg(''), 3500); } };

  const loadStats = useCallback(async () => {
    try { const d = await apiRequest('/api/portal/me'); setStats(d.stats || null); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'İstatistikler alınamadı.'); }
  }, []);
  const loadCompanies = useCallback(async (page = cPage, q = cQuery) => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(page), pageSize: '10', includeInactive: '1' });
      if (q.trim()) sp.set('q', q.trim());
      const r = await apiRequest('/api/portal/companies?' + sp.toString());
      setCompanies(r.companies || []); setCTotalPages(r.totalPages || 1); setCPage(r.page || page); setError('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Firmalar alınamadı.'); }
    finally { setLoading(false); }
  }, [cPage, cQuery]);
  const loadRequests = useCallback(async (page = rPage, q = rQuery) => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(page), pageSize: '15' });
      if (q.trim()) sp.set('q', q.trim());
      const r = await apiRequest('/api/portal/quotation-requests?' + sp.toString());
      setRequests(r.requests || []); setRTotalPages(r.totalPages || 1); setRPage(r.page || page); setError('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Talepler alınamadı.'); }
    finally { setLoading(false); }
  }, [rPage, rQuery]);
  const loadOrders = useCallback(async (page = oPage, q = oQuery) => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(page), pageSize: '15' });
      if (q.trim()) sp.set('q', q.trim());
      const r = await apiRequest('/api/portal/orders?' + sp.toString());
      setOrders(r.orders || []); setOTotalPages(r.totalPages || 1); setOPage(r.page || page); setError('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Siparişler alınamadı.'); }
    finally { setLoading(false); }
  }, [oPage, oQuery]);
  const loadAudit = useCallback(async () => {
    setLoading(true);
    try { const r = await apiRequest('/api/portal/audit?limit=150'); setAudit(r.entries || []); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Faaliyetler alınamadı.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => {
    if (tab === 'firmalar') loadCompanies(1, '');
    else if (tab === 'talepler') loadRequests(1, '');
    else if (tab === 'siparisler') loadOrders(1, '');
    else if (tab === 'faaliyetler') loadAudit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const toggleCompany = async (c: CompanyRow) => {
    try {
      // Pasif firma: geri aç; aktif firma: pasifleştir (kullanıcı oturumları server'da kapatılır)
      await apiRequest(`/api/portal/companies/${c.id}`, { method: 'PATCH', body: JSON.stringify({ active: c.active === false }) });
      await loadCompanies(); flash(c.active ? `${c.name} pasifleştirildi.` : `${c.name} yeniden açıldı.`);
    } catch (e) { flash(e instanceof Error ? e.message : 'Güncellenemedi.', true); }
  };

  const TABS: [typeof tab, string, typeof Building2][] = [
    ['ozet', 'Özet', Activity], ['firmalar', 'Firmalar', Building2], ['talepler', 'Teklif Talepleri', FileText],
    ['siparisler', 'Siparişler', Package], ['faaliyetler', 'Faaliyetler', Users],
    ['yetkiler', 'Yetki Matrisi', ShieldCheck], ['ai', 'AI Kuralları', Bot], ['guvenlik', 'Güvenlik', Lock], ['ogrenme', 'Öğrenme', Lightbulb],
  ];

  return (
    <div className="space-y-6 select-none">
      {/* Başlık */}
      <div className="relative overflow-hidden p-8 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 border border-slate-800 text-white shadow-xl shadow-black/30">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="relative z-10 space-y-2 max-w-xl">
          <span className="text-xs font-bold text-blue-400 tracking-[0.2em] uppercase">Alıcı Portalı Yönetimi</span>
          <h1 className="text-2xl font-extrabold tracking-tight">Firmalar · Kullanıcılar · İşlemler</h1>
          <p className="text-sm text-slate-300">Alıcı firma hesaplarını açın, kullanıcılarını yönetin; portalda yapılan teklif talepleri, siparişler ve faaliyetleri izleyin.</p>
        </div>
      </div>

      {/* Sekmeler */}
      <div className="flex flex-wrap gap-2">
        {TABS.map(([id, label, Icon]) => (
          <button key={id} onClick={() => switchTab(id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-colors ${tab === id ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20' : 'border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'}`}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {flashMsg && <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-lg px-3 py-2"><Check size={14} /> {flashMsg}</div>}
      {error && <div className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg px-3 py-2"><AlertTriangle size={14} /> {error}</div>}

      {/* Özet */}
      {tab === 'ozet' && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard label="Alıcı Firmalar" value={stats?.companiesTotal ?? '…'} accent="text-blue-500" />
          <StatCard label="Portal Kullanıcıları" value={stats?.portalUsers ?? '…'} accent="text-violet-500" />
          <StatCard label="Teklif Talepleri" value={stats?.requestsTotal ?? '…'} accent="text-amber-500" />
          <StatCard label="Bekleyen Talepler" value={stats?.requestsPending ?? '…'} accent="text-orange-500" />
          <StatCard label="Toplam Sipariş" value={stats?.ordersTotal ?? '…'} accent="text-emerald-500" />
          <StatCard label="Aktif Sipariş" value={stats?.ordersActive ?? '…'} accent="text-sky-500" />
        </div>
      )}

      {/* Firmalar */}
      {tab === 'firmalar' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={cQuery} onChange={e => setCQuery(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') loadCompanies(1, cQuery); }}
                placeholder="Firma adı / vergi no ara…" className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm" />
            </div>
            <button onClick={() => loadCompanies(1, cQuery)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"><RefreshCw size={14} /></button>
            <button onClick={() => setShowNewCompany(true)} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold shadow-md shadow-blue-500/20"><Plus size={15} /> Yeni Firma</button>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900 text-left text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr><th className="px-4 py-3">Firma</th><th className="px-4 py-3">Durum</th><th className="px-4 py-3">Kullanıcı</th><th className="px-4 py-3">Talep</th><th className="px-4 py-3">Sipariş</th><th className="px-4 py-3">Açılış</th><th className="px-4 py-3 text-right">İşlemler</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-950">
                {companies.length === 0 && !loading && <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">Firma yok — "Yeni Firma" ile açın.</td></tr>}
                {companies.map(c => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-900">
                    <td className="px-4 py-3"><div className="font-bold text-slate-900 dark:text-slate-100">{c.name}</div><div className="text-xs text-slate-500">{c.country || '—'} · {c.currency}{c.taxId ? ` · VKN ${c.taxId}` : ''}</div></td>
                    <td className="px-4 py-3">{c.active
                      ? <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20">Aktif</span>
                      : <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20">Pasif</span>}</td>
                    <td className="px-4 py-3 font-mono">{c.users}</td>
                    <td className="px-4 py-3 font-mono">{c.requests}</td>
                    <td className="px-4 py-3 font-mono">{c.orders}</td>
                    <td className="px-4 py-3 text-slate-500">{fmtDay(c.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => setUsersCompany(c)} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"><Users size={13} /> Kullanıcılar</button>
                        <button onClick={() => toggleCompany(c)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${c.active ? 'text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10' : 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10'}`}
                          title={c.active ? 'Firma pasifleştirilir; kullanıcı oturumları kapanır' : 'Firma yeniden açılır'}>
                          {c.active ? 'Pasifleştir' : 'Yeniden Aç'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={cPage} totalPages={cTotalPages} onPage={p => loadCompanies(p, cQuery)} />
        </div>
      )}

      {/* Talepler */}
      {tab === 'talepler' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={rQuery} onChange={e => setRQuery(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') loadRequests(1, rQuery); }}
                placeholder="Ürün / firma ara…" className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm" />
            </div>
            <button onClick={() => loadRequests(1, rQuery)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"><RefreshCw size={14} /></button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Detayı açmak ve <b>fiyatlandırma</b> yapmak için satıra tıklayın.</p>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900 text-left text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr><th className="px-4 py-3">Ürün</th><th className="px-4 py-3">Firma</th><th className="px-4 py-3">Miktar</th><th className="px-4 py-3">Durum</th><th className="px-4 py-3">Tarih</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-950">
                {requests.length === 0 && !loading && <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">Talep yok.</td></tr>}
                {requests.map(r => (
                  <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer" onClick={() => setDetailReq(r)} title="Detayı aç">
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100">{r.productName}{r.category ? <span className="ml-2 text-xs font-normal text-slate-500">{r.category}</span> : null}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{r.companyName || '—'}</td>
                    <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-300">{r.quantity} {r.unit || ''}</td>
                    <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                    <td className="px-4 py-3 text-slate-500">{fmtDay(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={rPage} totalPages={rTotalPages} onPage={p => loadRequests(p, rQuery)} />
        </div>
      )}

      {/* Siparişler */}
      {tab === 'siparisler' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={oQuery} onChange={e => setOQuery(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') loadOrders(1, oQuery); }}
                placeholder="Sipariş no / ürün / firma ara…" className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm" />
            </div>
            <button onClick={() => loadOrders(1, oQuery)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"><RefreshCw size={14} /></button>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Detayı açmak ve <b>Gözetim &amp; Numune</b> kayıtlarını yönetmek için satıra tıklayın.</p>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900 text-left text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr><th className="px-4 py-3">Sipariş</th><th className="px-4 py-3">Firma</th><th className="px-4 py-3">Ürün</th><th className="px-4 py-3">Durum</th><th className="px-4 py-3">Tarih</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-950">
                {orders.length === 0 && !loading && <tr><td colSpan={5} className="px-4 py-8 text-center text-slate-400">Sipariş yok.</td></tr>}
                {orders.map(o => (
                  <tr key={o.id} className="hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer" onClick={() => setDetailOrder(o)} title="Detayı aç">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-slate-100">{o.orderNumber}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{o.companyName || '—'}</td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{o.productName} <span className="text-xs text-slate-400">({o.quantity} · {o.currency})</span></td>
                    <td className="px-4 py-3"><StatusBadge status={o.status} /></td>
                    <td className="px-4 py-3 text-slate-500">{fmtDay(o.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={oPage} totalPages={oTotalPages} onPage={p => loadOrders(p, oQuery)} />
        </div>
      )}

      {/* Faaliyetler */}
      {tab === 'faaliyetler' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500 dark:text-slate-400">Alıcı portalında yapılan işlemler (en yeni 150 kayıt).</p>
            <button onClick={loadAudit} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"><RefreshCw size={14} /></button>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-950">
            {audit.length === 0 && !loading && <div className="px-4 py-8 text-center text-slate-400">Kayıt yok.</div>}
            {audit.map(a => (
              <div key={a.id + a.createdAt} className="flex items-start gap-3 px-4 py-3">
                <Activity size={15} className="text-blue-500 mt-0.5 flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{ACTION_LABELS[a.action] || a.action}
                    {a.companyName && <span className="ml-2 text-xs font-normal text-slate-500">· {a.companyName}</span>}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">{Object.entries(a.payload).filter(([, v]) => v !== undefined && v !== null).slice(0, 6).map(([k, v]) => `${k}=${String(v).slice(0, 40)}`).join(' · ')}</div>
                </div>
                <span className="text-xs text-slate-400 whitespace-nowrap">{fmtDate(a.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* v38: P3.1 Yetki Matrisi + P3.3 AI Kuralları — portalRouter admin uçlarına bağlı */}
      {tab === 'yetkiler' && (
        <PermMatrixPanel flash={flash} />
      )}
      {tab === 'ai' && (
        <AiRulesPanel flash={flash} />
      )}
      {tab === 'guvenlik' && (
        <LoginSecurityPanel flash={flash} />
      )}
      {tab === 'ogrenme' && (
        <LearningPanel flash={flash} />
      )}

      {detailReq && (
        <RequestDetailModal
          req={detailReq}
          onClose={() => setDetailReq(null)}
          flash={flash}
          onChanged={() => { void loadRequests(1, rQuery); void loadStats(); }}
        />
      )}
      {detailOrder && (
        <OrderDetailModal
          order={detailOrder}
          onClose={() => setDetailOrder(null)}
          flash={flash}
        />
      )}
      {showNewCompany && (
        <NewCompanyModal
          onClose={() => setShowNewCompany(false)}
          onDone={() => loadCompanies(1, cQuery)}
          flash={flash}
        />
      )}
      {usersCompany && (
        <CompanyUsersModal
          company={usersCompany}
          onClose={() => setUsersCompany(null)}
          flash={flash}
        />
      )}
    </div>
  );
}


/* ── v39 P3.5: Giriş güvenliği — hesap kilitleri (admin görünürlüğü + manuel açma) ── */
interface LockRow { username: string; failed_attempts: number; locked_until: string | null; last_ip: string | null; last_attempt_at: string | null; unlocked_by: string | null; unlocked_at: string | null }
function LoginSecurityPanel({ flash }: { flash: (m: string, err?: boolean) => void }) {
  const [data, setData] = useState<{ rows: LockRow[]; nowIso: string; policy: { maxAttempts: number; lockMinutes: number; ipPerMinute: number } } | null>(null);
  const [busy, setBusy] = useState('');
  const load = useCallback(async () => {
    try { setData(await apiRequest('/api/portal/login-security')); }
    catch (e) { flash(e instanceof Error ? e.message : 'Güvenlik kayıtları alınamadı.', true); }
  }, [flash]);
  useEffect(() => { load(); }, [load]);
  if (!data) return <div className="text-sm text-slate-400">Yükleniyor…</div>;
  const isLocked = (r0: LockRow) => !!r0.locked_until && Date.parse(r0.locked_until) > Date.parse(data.nowIso);
  const unlock = async (r0: LockRow) => {
    setBusy(r0.username);
    try { await apiRequest('/api/portal/login-security/unlock', { method: 'POST', body: JSON.stringify({ username: r0.username }) }); flash(`${r0.username} kilidi açıldı.`); await load(); }
    catch (e) { flash(e instanceof Error ? e.message : 'Kilit açılamadı.', true); }
    finally { setBusy(''); }
  };
  const fmt = (t: string | null) => t ? new Date(t).toLocaleString('tr-TR') : '—';
  const lockedCount = data.rows.filter(isLocked).length;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500 dark:text-slate-400">Brute-force koruması: {data.policy.maxAttempts} başarısız deneme → {data.policy.lockMinutes} dk hesap kilidi; IP başına giriş limiti {data.policy.ipPerMinute}/dk. Kayıtlar DB'de kalıcıdır.</p>
        <button onClick={load} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"><RefreshCw size={14} /></button>
      </div>
      {lockedCount > 0 && (
        <div className="text-sm font-bold text-red-700 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg px-3 py-2"><AlertTriangle size={14} className="inline mr-1.5" /> {lockedCount} hesap şu anda KİLİTLİ.</div>
      )}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto bg-white dark:bg-slate-950">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-900 text-left text-xs uppercase tracking-wider text-slate-500">
            <tr><th className="px-4 py-3">Kullanıcı</th><th className="px-3 py-3">Hatalı Deneme</th><th className="px-3 py-3">Kilit Bitişi</th><th className="px-3 py-3">Son IP / Zaman</th><th className="px-3 py-3">Son Açma</th><th className="px-3 py-3">İşlem</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {data.rows.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Kayıt yok — başarısız giriş denemesi görülmedi.</td></tr>}
            {data.rows.map(r0 => (
              <tr key={r0.username} className={isLocked(r0) ? 'bg-red-50/60 dark:bg-red-500/10' : ''}>
                <td className="px-4 py-3 font-bold text-slate-800 dark:text-slate-100">{r0.username}{isLocked(r0) && <span className="ml-2 px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px]">KİLİTLİ</span>}</td>
                <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{r0.failed_attempts}</td>
                <td className="px-3 py-3 text-slate-600 dark:text-slate-300">{isLocked(r0) ? fmt(r0.locked_until) : '—'}</td>
                <td className="px-3 py-3 text-xs text-slate-500 dark:text-slate-400">{r0.last_ip || '—'}<div className="text-[10px]">{fmt(r0.last_attempt_at)}</div></td>
                <td className="px-3 py-3 text-xs text-slate-500 dark:text-slate-400">{r0.unlocked_by ? `${r0.unlocked_by} · ${fmt(r0.unlocked_at)}` : '—'}</td>
                <td className="px-3 py-3">
                  <button disabled={busy === r0.username || !isLocked(r0)} onClick={() => unlock(r0)} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-40 disabled:cursor-not-allowed">Kilidi Aç</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
