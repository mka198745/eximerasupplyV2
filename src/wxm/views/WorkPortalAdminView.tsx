/**
 * İş Portalı Admin Görünümü (Talep 28 — P0 iskelet; BuyerPortalView deseni)
 *
 * Üretici ve Hizmet portalı firmalarını/işlemlerini admin panelinden yönetir:
 * Özet istatistikleri + firma listesi (sektör filtreli, aç/pasifleştir) +
 * kullanıcı yönetimi + faaliyet günlüğü. Veri: /api/producer | /api/service
 * (tek doğruluk kaynağı — workPortalRouter).
 */
import { useState, useEffect, useCallback } from 'react';
import { NewProducerCompanyModal } from '../components/NewProducerCompanyModal';
import { PRODUCER_COMPANY_FIELDS, type ProducerCompanyDetails } from '../../shared/producerCompany';
import { PRODUCER_INDUSTRY_SECTORS } from '../../shared/systemSectors';
import { apiRequest } from '../../utils/databaseState';
import { sectorsOfGroup, GROUP_LABELS, adminTitleOf, type PortalGroup } from '../../lib/sectorProfiles';
import {
  Building2, Plus, RefreshCw, Users, Activity, Search, X, Check,
  ChevronLeft, ChevronRight, KeyRound, AlertTriangle, Bot,
  Package, FileText, ClipboardList, ShieldCheck, ReceiptText,
} from 'lucide-react';
import type { ReactNode } from 'react';

interface CompanyRow extends Partial<ProducerCompanyDetails> { industrySectors?: string[]; id: string; name: string; taxId: string | null; country: string | null; currency: string; sector: string; createdAt: string; active: boolean; users: number; }
interface PortalUserRow { id: string; username: string; role: string; roleLabel: string; active: boolean; email: string | null; createdAt: string; }
interface AuditEntry { id: string; action: string; payload: Record<string, unknown>; companyId: string; companyName: string | null; createdAt: string; }

/** Rol listesi — workPortalRouter WORK_ROLE_LABELS ile senkron (P0 sabit) */
const ADMIN_WORK_ROLES: Record<PortalGroup, [string, string][]> = {
  uretici: [
    ['producer_owner', 'Üretici Firma Yöneticisi'], ['producer_admin', 'Üretici Firma Administratörü'],
    ['producer_sales', 'Satış Sorumlusu'], ['producer_production', 'Üretim Sorumlusu'],
    ['producer_quality', 'Kalite Kontrol Sorumlusu'], ['producer_warehouse', 'Depo Sorumlusu'],
    ['producer_logistics', 'Sevkiyat Sorumlusu'], ['producer_finance', 'Finans Sorumlusu'],
    ['producer_documents', 'Belge Sorumlusu'], ['producer_employee', 'Üretici Çalışanı'], ['producer_viewer', 'İzleyici'],
  ],
  hizmet: [
    ['service_owner', 'Hizmet Firma Yöneticisi'], ['service_admin', 'Hizmet Firma Administratörü'],
    ['sp_forwarder_ops', 'Forwarder Operasyon'], ['sp_insurance_ops', 'Sigorta Operasyon'],
    ['sp_inspection_ops', 'Gözetim Operasyon'], ['sp_transport_ops', 'İç Nakliye Operasyon'],
    ['sp_customs_ops', 'Gümrük Operasyon'], ['sp_warehouse_ops', 'Antrepo Operasyon'], ['service_viewer', 'İzleyici'],
  ],
};

const fmtDay = (iso: string | null | undefined) => { try { return iso ? new Date(iso).toLocaleDateString('tr-TR') : '—'; } catch { return '—'; } };
const fmtDate = (iso: string | null | undefined) => { try { return iso ? new Date(iso).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }) : '—'; } catch { return '—'; } };

function CompanyUsersModal({ apiBase, sectorLabel, company, onClose, flash, roles }: { apiBase: string; sectorLabel: string; company: CompanyRow; onClose: () => void; flash: (m: string, err?: boolean) => void; roles: [string, string][] }) {
  const [users, setUsers] = useState<PortalUserRow[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ username: '', password: '', role: roles[roles.length - 1][0], email: '' });

  const load = useCallback(async () => {
    try { const r = await apiRequest(`${apiBase}/company-users?companyId=${company.id}`); setUsers(r.users); }
    catch (e) { setError(e instanceof Error ? e.message : 'Kullanıcılar alınamadı.'); }
  }, [apiBase, company.id]);
  useEffect(() => { load(); }, [load]);

  const addUser = async () => {
    setBusy(true); setError('');
    try {
      await apiRequest(`${apiBase}/company-users`, { method: 'POST', body: JSON.stringify({ companyId: company.id, username: form.username.trim(), password: form.password, role: form.role, email: form.email.trim() || undefined }) });
      setForm({ username: '', password: '', role: roles[roles.length - 1][0], email: '' });
      await load(); flash(`${company.name}: kullanıcı eklendi.`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Kullanıcı eklenemedi.'); }
    finally { setBusy(false); }
  };

  const patchUser = async (u: PortalUserRow, body: Record<string, unknown>, msg: string) => {
    setError('');
    try {
      await apiRequest(`${apiBase}/company-users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ companyId: company.id, ...body }) });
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
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-2"><Users size={16} className="text-blue-500" /> {company.name} — Kullanıcılar <span className="text-xs font-normal text-slate-400">({sectorLabel})</span></h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900"><X size={16} /></button>
        </div>
        {error && <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg px-3 py-2">{error}</div>}
        <div className="space-y-2">
          {users === null ? <div className="text-sm text-slate-400">Yükleniyor…</div>
            : users.length === 0 ? <div className="text-sm text-slate-500 dark:text-slate-400">Kullanıcı yok.</div>
            : users.map(u => (
              <div key={u.id} className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">{u.username}
                    {!u.active && <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400 text-[10px] font-bold">PASİF</span>}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{u.roleLabel}{u.email ? ` · ${u.email}` : ''} · {fmtDay(u.createdAt)}</div>
                </div>
                <select value={u.role} onChange={e => patchUser(u, { role: e.target.value }, 'rolü güncellendi.')} className="text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-slate-700 dark:text-slate-200">
                  {roles.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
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
            <input value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} placeholder="kullanıcı adı" className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
            <input value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="parola (≥12)" type="password" className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
            <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
              {roles.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="e-posta (ops.)" className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
          </div>
          <button onClick={addUser} disabled={busy || !form.username.trim() || form.password.length < 12} className="w-full px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">{busy ? 'Ekleniyor…' : 'Kullanıcı Ekle'}</button>
        </div>
      </div>
    </div>
  );
}

/** Üretici firma detayı: profil + onay durumu + fabrikalar + belgeler (P1.1) */
const STATUS_OPTIONS: [string, string][] = [
  ['taslak', 'Taslak'], ['incelemede', 'İncelemede'], ['revizyon', 'Revizyonda'],
  ['denetim_bekliyor', 'Denetim Bekliyor'], ['onaylandi', 'Onaylandı'], ['kosullu', 'Koşullu Onay'],
  ['reddedildi', 'Reddedildi'], ['askida', 'Askıda'],
];
const STATUS_TONE: Record<string, string> = {
  onaylandi: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20',
  kosullu: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/10 dark:text-sky-400 dark:border-sky-500/20',
  reddedildi: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20',
  askida: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20',
};
interface ProducerFactoryRow { id: string; name: string; country: string | null; city: string | null; production_area_m2: number | null; monthly_capacity: number | null; annual_capacity: number | null; capacity_unit: string; shift_count: number | null; lines: Array<{ id: string; name: string; monthly_capacity: number | null; status: string }>; }
interface ProducerDocRow { id: string; category: string; title: string; doc_no: string | null; expiry_date: string | null; version_no: number; status: string; expiryState: string | null; file_name: string | null; verified_by: string | null; }
interface ProducerAuditRow { id: string; audit_date: string; performed_by: string; total_score: number; max_score: number; status: string; note: string | null; }
interface ProducerProductRow { id: string; code: string | null; name: string; category_name: string | null; hs_code: string | null; moq_quantity: number | null; unit: string | null; lead_time_days: number | null; status: string; status_note: string | null; version_no: number; published_by: string | null; }
interface ProducerCategoryRow { id: string; name: string; sort_order: number; active: boolean }
interface ProducerCapacityRow { id: string; factory_name: string | null; period: string; planned_monthly: number | null; actual_monthly: number | null; utilization: number | null; }
interface ProducerQuoteRow { id: string; quote_no: string; rfq_no: string | null; rfq_title: string | null; status: string; price: number | null; currency: string | null; lead_time_days: number | null; version_no: number; decision_note: string | null; created_at: string; }
interface ProducerPoRow { id: string; po_no: string; title: string; status: string; total_amount: number | null; currency: string | null; planned_delivery_date: string | null; revised_delivery_date: string | null; isDelayed?: boolean; stages_done?: number; dispatch_status?: string | null; open_ncr_count?: number | null; invoice_status?: string | null; unread_messages?: number | null; }
interface ProducerSampleRow { id: string; sample_no: string; title: string; status: string; sent_date: string | null; decision_note: string | null; }

/* ── P1.7: Firma finans (fatura + ödeme) ve mesaj yönetimi (EXIMERA iç birımı) ── */
interface AdminInvoiceRow { id: string; invoice_no: string; po_id: string; kind: string; status: string; issue_date: string; due_date: string | null; currency: string; total_amount: number; paid_amount: number; items: unknown[]; note: string | null; payments: { id: string; amount: number; currency: string; paid_at: string; method: string; reference: string | null; recorded_by: string }[] }
const ADMIN_INV_STATUS: Record<string, [string, string]> = { bekliyor: ['Bekliyor', 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'], kismi_odendi: ['Kısmi Ödendi', 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20'], odendi: ['ÖDENDİ ✓', 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'], iptal: ['İptal', 'bg-red-50 text-red-600 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20'] };
const ADMIN_PAY_METHODS: [string, string][] = [['havale', 'Havale/EFT'], ['kredi_karti', 'Kredi Kartı'], ['cek', 'Çek'], ['senet', 'Senet'], ['diger', 'Diğer']];

function ProducerFinanceMessagesBlock({ apiBase, companyId, poRows, flash }: { apiBase: string; companyId: string; poRows: ProducerPoRow[]; flash: (m: string, err?: boolean) => void }) {
  const [poId, setPoId] = useState('');
  const [invoices, setInvoices] = useState<AdminInvoiceRow[]>([]);
  const [tab, setTab] = useState<'fatura' | 'mesaj'>('fatura');
  const [invForm, setInvForm] = useState({ kind: 'final', totalAmount: '', currency: 'USD', issueDate: '', dueDate: '', note: '' });
  const [payForm, setPayForm] = useState<{ inv: AdminInvoiceRow | null; amount: string; method: 'havale' | 'kredi_karti' | 'cek' | 'senet' | 'diger'; paidAt: string; reference: string }>({ inv: null, amount: '', method: 'havale', paidAt: '', reference: '' });
  const [msgs, setMsgs] = useState<{ id: string; sender_side: string; sender_name: string; body: string; created_at: string }[]>([]);
  const [msgBody, setMsgBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const selPo = poRows.find(x => x.id === poId);
  const money = (n: number, cur: string) => `${n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${cur}`;

  const loadInvoices = useCallback(async (pid: string) => {
    if (!pid) { setInvoices([]); return; }
    try { const r = await apiRequest(`${apiBase}/orders/${pid}/invoices?companyId=${companyId}`); setInvoices(r.invoices); } catch { setInvoices([]); }
  }, [apiBase, companyId]);
  const loadMsgs = useCallback(async (pid: string) => {
    if (!pid) { setMsgs([]); return; }
    try { const r = await apiRequest(`${apiBase}/orders/${pid}/messages?companyId=${companyId}`); setMsgs(r.messages); } catch { setMsgs([]); }
  }, [apiBase, companyId]);
  useEffect(() => { loadInvoices(poId); loadMsgs(poId); }, [poId, loadInvoices, loadMsgs]);

  const createInvoice = async () => {
    if (!selPo) { setError('Önce sipariş seçin.'); return; }
    setBusy(true); setError('');
    try {
      const r = await apiRequest(`${apiBase}/orders/${selPo.id}/invoices?companyId=${companyId}`, { method: 'POST', body: JSON.stringify({ ...invForm }) });
      flash(`Fatura kesildi (${r.invoiceNo}).`);
      setInvForm({ kind: 'final', totalAmount: '', currency: invForm.currency, issueDate: '', dueDate: '', note: '' });
      await loadInvoices(selPo.id);
    } catch (e) { setError(e instanceof Error ? e.message : 'Fatura kesilemedi.'); }
    finally { setBusy(false); }
  };
  const savePayment = async () => {
    if (!payForm.inv) return;
    setBusy(true); setError('');
    try {
      const r = await apiRequest(`${apiBase}/invoices/${payForm.inv.id}/payments?companyId=${companyId}`, { method: 'POST', body: JSON.stringify({ amount: payForm.amount, method: payForm.method, paidAt: payForm.paidAt, reference: payForm.reference }) });
      flash(`Ödeme kaydedildi — durum: ${r.status}.`);
      setPayForm({ inv: null, amount: '', method: 'havale', paidAt: '', reference: '' });
      await loadInvoices(poId);
    } catch (e) { setError(e instanceof Error ? e.message : 'Ödeme kaydedilemedi.'); }
    finally { setBusy(false); }
  };
  const cancelInvoice = async (inv: AdminInvoiceRow) => {
    if (!window.confirm(`${inv.invoice_no} iptal edilsin mi?`)) return;
    setBusy(true); setError('');
    try { await apiRequest(`${apiBase}/invoices/${inv.id}?companyId=${companyId}`, { method: 'PATCH', body: JSON.stringify({ status: 'iptal' }) }); flash('Fatura iptal edildi.'); await loadInvoices(poId); }
    catch (e) { setError(e instanceof Error ? e.message : 'İptal başarısız.'); }
    finally { setBusy(false); }
  };
  const sendMsg = async () => {
    if (!selPo || !msgBody.trim()) return;
    setBusy(true); setError('');
    try {
      await apiRequest(`${apiBase}/orders/${selPo.id}/messages?companyId=${companyId}`, { method: 'POST', body: JSON.stringify({ body: msgBody }) });
      setMsgBody('');
      await loadMsgs(selPo.id);
    } catch (e) { setError(e instanceof Error ? e.message : 'Mesaj gönderilemedi.'); }
    finally { setBusy(false); }
  };
  const kalan = (i0: AdminInvoiceRow) => Math.max(0, Number(i0.total_amount) - Number(i0.paid_amount));
  const inp = 'px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs';

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm font-bold text-slate-700 dark:text-slate-300">Finans & Mesajlaşma</div>
        <div className="flex items-center gap-2">
          <button onClick={() => setTab('fatura')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${tab === 'fatura' ? 'bg-blue-600 text-white' : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'}`}>Faturalar</button>
          <button onClick={() => setTab('mesaj')} className={`px-3 py-1.5 rounded-lg text-xs font-bold ${tab === 'mesaj' ? 'bg-blue-600 text-white' : 'border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'}`}>Mesajlar</button>
          <select value={poId} onChange={e => setPoId(e.target.value)} className={inp}>
            <option value="">Sipariş seç…</option>
            {poRows.map(x => <option key={x.id} value={x.id}>{x.po_no} — {x.title.slice(0, 30)}</option>)}
          </select>
        </div>
      </div>
      {!selPo && <div className="text-xs text-slate-400">Sipariş seçildiğinde {tab === 'fatura' ? 'faturalar ve ödeme kaydı' : 'sohbet'} burada görünür.</div>}
      {error && <div className="text-sm text-red-600 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg px-3 py-2">{error}</div>}

      {tab === 'fatura' && selPo && (
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400">Faturalar ({invoices.length})</div>
          {invoices.length === 0 && <div className="text-xs text-slate-400">Bu siparişte fatura yok.</div>}
          {invoices.map(i0 => (
            <div key={i0.id} className="rounded-lg bg-slate-50 dark:bg-slate-800/60 p-3 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">{i0.invoice_no}</span>
                {i0.kind === 'proforma' && <span className="px-1.5 py-0.5 rounded-full border text-[10px] font-bold bg-violet-50 text-violet-700 border-violet-200">PROFORMA</span>}
                <span className="text-slate-600 dark:text-slate-300">{money(i0.total_amount, i0.currency)}</span>
                <span className="text-xs text-slate-500">ödenen {money(i0.paid_amount, i0.currency)} · kalan {money(kalan(i0), i0.currency)} · vade {i0.due_date || '—'}</span>
                <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${(ADMIN_INV_STATUS[i0.status] || ['', ''])[1]}`}>{(ADMIN_INV_STATUS[i0.status] || [i0.status, ''])[0]}</span>
                <span className="flex-1" />
                {i0.status !== 'iptal' && i0.status !== 'odendi' && <button onClick={() => setPayForm({ inv: i0, amount: String(kalan(i0)), method: 'havale', paidAt: '', reference: '' })} className="px-2 py-1 rounded-lg text-xs font-bold text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10">Ödeme Kaydet</button>}
                {i0.status !== 'iptal' && i0.status !== 'odendi' && <button disabled={busy} onClick={() => cancelInvoice(i0)} className="px-2 py-1 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 disabled:opacity-50">İptal</button>}
              </div>
              {i0.payments.length > 0 && <div className="text-xs text-slate-500">{i0.payments.map(p0 => `${money(p0.amount, p0.currency)} (${p0.paid_at}${p0.reference ? ` · ${p0.reference}` : ''})`).join(' · ')}</div>}
              {payForm.inv?.id === i0.id && (
                <div className="flex flex-wrap items-end gap-2 pt-1 border-t border-slate-200 dark:border-slate-700">
                  <label className="text-[11px] text-slate-500">Tutar<input value={payForm.amount} onChange={e => setPayForm({ ...payForm, amount: e.target.value })} className={`${inp} w-28 block`} /></label>
                  <label className="text-[11px] text-slate-500">Yöntem<select value={payForm.method} onChange={e => setPayForm({ ...payForm, method: e.target.value as typeof payForm.method })} className={`${inp} block`}>{ADMIN_PAY_METHODS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
                  <label className="text-[11px] text-slate-500">Tarih<input type="date" value={payForm.paidAt} onChange={e => setPayForm({ ...payForm, paidAt: e.target.value })} className={`${inp} block`} /></label>
                  <label className="text-[11px] text-slate-500">Referans<input value={payForm.reference} onChange={e => setPayForm({ ...payForm, reference: e.target.value })} className={`${inp} w-32 block`} placeholder="dekont no" /></label>
                  <button disabled={busy || !payForm.amount} onClick={savePayment} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50">Kaydet</button>
                  <button onClick={() => setPayForm({ inv: null, amount: '', method: 'havale', paidAt: '', reference: '' })} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-500">Vazgeç</button>
                </div>
              )}
            </div>
          ))}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">Yeni Fatura Kes</div>
            <div className="flex flex-wrap items-end gap-2">
              <label className="text-[11px] text-slate-500">Tür<select value={invForm.kind} onChange={e => setInvForm({ ...invForm, kind: e.target.value })} className={`${inp} block`}><option value="final">Final</option><option value="proforma">Proforma</option></select></label>
              <label className="text-[11px] text-slate-500">Tutar *<input type="number" step="0.01" min="0" value={invForm.totalAmount} onChange={e => setInvForm({ ...invForm, totalAmount: e.target.value })} className={`${inp} w-28 block`} /></label>
              <label className="text-[11px] text-slate-500">Para Birimi<select value={invForm.currency} onChange={e => setInvForm({ ...invForm, currency: e.target.value })} className={`${inp} block`}><option>USD</option><option>EUR</option><option>TRY</option></select></label>
              <label className="text-[11px] text-slate-500">Vade<input type="date" value={invForm.dueDate} onChange={e => setInvForm({ ...invForm, dueDate: e.target.value })} className={`${inp} block`} /></label>
              <label className="text-[11px] text-slate-500">Not<input value={invForm.note} onChange={e => setInvForm({ ...invForm, note: e.target.value })} className={`${inp} w-40 block`} /></label>
              <button disabled={busy || !invForm.totalAmount} onClick={createInvoice} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">Fatura Kes</button>
            </div>
          </div>
        </div>
      )}

      {tab === 'mesaj' && selPo && (
        <div className="space-y-2">
          <div className="space-y-1.5 max-h-64 overflow-y-auto">
            {msgs.length === 0 && <div className="text-xs text-slate-400">Bu sohbette mesaj yok.</div>}
            {msgs.map(m0 => {
              const mine = m0.sender_side === 'eximera';
              return (
                <div key={m0.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-xs ${mine ? 'bg-[#1F5EFF] text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200'}`}>
                    <div className={`text-[10px] font-bold mb-0.5 ${mine ? 'text-blue-100' : 'text-slate-500'}`}>{m0.sender_name}{mine ? ' · EXIMERA' : ''} · {new Date(m0.created_at).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })}</div>
                    <div className="whitespace-pre-wrap break-words">{m0.body}</div>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex items-end gap-2">
            <textarea value={msgBody} onChange={e => setMsgBody(e.target.value)} rows={2} placeholder="Üretici firmaya mesaj yazın…" className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs" />
            <button disabled={busy || !msgBody.trim()} onClick={sendMsg} className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">Gönder</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── v32: admin 'Üretici Portalı' açılır alt sekmeleri — üretici portalıyla aynı veriyi okur (/admin/* uçları) ── */
type AdminWorkTab = 'ozet' | 'firmalar' | 'urunler' | 'teklifler' | 'siparisler' | 'kalite' | 'faturalar' | 'faaliyetler' | 'ai';
type AggCell = string | number | null | undefined | ReactNode;

const T_OK = 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20';
const T_WARN = 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20';
const T_BAD = 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20';
const T_INFO = 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/10 dark:text-sky-400 dark:border-sky-500/20';
const T_BLUE = 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20';
const T_MUTE = 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';

const ADMIN_PO_STATUS: Record<string, string> = { gonderildi: 'Onay Bekliyor', kabul: 'Kabul Edildi', reddedildi: 'Reddedildi', uretimde: 'Üretimde', hazir: 'Sevkiyata Hazır', sevk: 'Sevk Edildi', tamamlandi: 'Tamamlandı', iptal: 'İptal' };
const ADMIN_PO_TONE: Record<string, string> = { gonderildi: T_WARN, kabul: T_INFO, reddedildi: T_BAD, uretimde: T_BLUE, hazir: T_INFO, sevk: T_INFO, tamamlandi: T_OK, iptal: T_MUTE };
const ADMIN_QUOTE_STATUS: Record<string, string> = { gonderildi: 'Gönderildi', revize: 'Revizyon İstendi', kabul: 'Kabul Edildi', red: 'Reddedildi', cekildi: 'Çekildi' };
const ADMIN_RFQ_STATUS: Record<string, string> = { taslak: 'Taslak', atanmis: 'Atanmış', teklif_alindi: 'Teklif Alındı', tamamlandi: 'Tamamlandı', iptal: 'İptal' };
const ADMIN_PRODUCT_STATUS: Record<string, string> = { taslak: 'Taslak', onay_bekliyor: 'Onay Bekliyor', yayinda: 'Yayında', reddedildi: 'Reddedildi', arsiv: 'Arşiv' };
const ADMIN_NCR_STATUS: Record<string, string> = { acik: 'Açık', kok_neden: 'Kök Neden Analizi', capa_planlandi: 'CAPA Planlandı', capa_uygulaniyor: 'CAPA Uygulanıyor', kapandi: 'Kapandı', iptal: 'İptal' };
const ADMIN_NCR_TONE: Record<string, string> = { acik: T_BAD, kok_neden: T_BAD, capa_planlandi: T_WARN, capa_uygulaniyor: T_WARN, kapandi: T_OK, iptal: T_MUTE };

function AggTable({ cols, rows, empty }: { cols: string[]; rows: AggCell[][]; empty: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 dark:bg-slate-900 text-left text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <tr>{cols.map(c => <th key={c} className="px-4 py-3 whitespace-nowrap">{c}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-950">
          {rows.length === 0 && <tr><td colSpan={cols.length} className="px-4 py-8 text-center text-slate-400">{empty}</td></tr>}
          {rows.map((r, i) => (
            <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-900">
              {r.map((cell, j) => <td key={j} className="px-4 py-3 whitespace-nowrap text-slate-700 dark:text-slate-200">{cell === '' || cell === null || cell === undefined ? '—' : cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function chip(text: string, tone: string): ReactNode {
  return text ? <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${tone}`}>{text}</span> : '—';
}

function StatCard({ label, value, sub, tone }: { label: string; value: string | number; sub?: string; tone: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
      <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</div>
      <div className={`mt-1 text-3xl font-extrabold ${tone}`}>{value}</div>
      {sub && <div className="text-xs text-slate-400 mt-0.5">{sub}</div>}
    </div>
  );
}

function SearchBar({ q, setQ, onSearch, placeholder }: { q: string; setQ: (v: string) => void; onSearch: () => void; placeholder: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="relative flex-1 min-w-[220px]">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') onSearch(); }} placeholder={placeholder} className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm" />
      </div>
      <button onClick={onSearch} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"><RefreshCw size={14} /></button>
    </div>
  );
}

function AdminProductsTab({ apiBase }: { apiBase: string }) {
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [q, setQ] = useState('');
  const load = useCallback(async (query: string) => {
    try { const r = await apiRequest(`${apiBase}/admin/products${query ? `?q=${encodeURIComponent(query)}` : ''}`); setRows(r.products || []); } catch { setRows([]); }
  }, [apiBase]);
  useEffect(() => { load(''); }, [load]);
  return (
    <div className="space-y-4">
      <SearchBar q={q} setQ={setQ} onSearch={() => load(q.trim())} placeholder="Ürün adı / kodu / firma ara…" />
      <AggTable
        cols={['Firma', 'Ürün', 'Kod', 'Kategori', 'MOQ', 'Teslim (gün)', 'Durum', 'v', 'Açılış']}
        rows={(rows || []).map(p => [
          String(p.company_name || '—'),
          <span className="font-bold text-slate-900 dark:text-slate-100">{String(p.name)}</span>,
          String(p.code || '—'), String(p.category_name || '—'),
          p.moq_quantity != null ? `${p.moq_quantity} ${p.unit || ''}` : '—', String(p.lead_time_days ?? '—'),
          chip(ADMIN_PRODUCT_STATUS[String(p.status)] || String(p.status), String(p.status) === 'yayinda' ? T_OK : String(p.status) === 'reddedildi' ? T_BAD : T_MUTE),
          `v${p.version_no}`, fmtDay(String(p.created_at)),
        ])}
        empty="Ürün kaydı yok."
      />
    </div>
  );
}

function AdminRfqTab({ apiBase }: { apiBase: string }) {
  const [data, setData] = useState<{ rfqs: Record<string, unknown>[]; quotes: Record<string, unknown>[] } | null>(null);
  useEffect(() => { (async () => { try { setData(await apiRequest(`${apiBase}/admin/rfq`)); } catch { setData({ rfqs: [], quotes: [] }); } })(); }, [apiBase]);
  return (
    <div className="space-y-4">
      <div className="text-sm font-bold text-slate-700 dark:text-slate-300">RFQ Talepleri ({data?.rfqs.length ?? '…'})</div>
      <AggTable cols={['RFQ No', 'Başlık', 'Durum', 'Son Tarih', 'Teklif', 'Açılış']}
        rows={(data?.rfqs || []).map(r => [String(r.rfq_no), String(r.title), chip(ADMIN_RFQ_STATUS[String(r.status)] || String(r.status), T_MUTE), String(r.deadline || '—'), String(r.quote_count ?? 0), fmtDay(String(r.created_at))])}
        empty="RFQ yok." />
      <div className="text-sm font-bold text-slate-700 dark:text-slate-300 pt-2">Gelen Teklifler ({data?.quotes.length ?? '…'})</div>
      <AggTable cols={['Teklif No', 'RFQ', 'Firma', 'Durum', 'Tutar', 'Teslim (gün)', 'v', 'Karar Notu', 'Tarih']}
        rows={(data?.quotes || []).map(x => [
          String(x.quote_no), String(x.rfq_no || '—'), String(x.company_name || '—'),
          chip(ADMIN_QUOTE_STATUS[String(x.status)] || String(x.status), String(x.status) === 'kabul' ? T_OK : String(x.status) === 'red' ? T_BAD : T_INFO),
          x.price != null ? `${x.price} ${x.currency || ''}` : '—', String(x.lead_time_days ?? '—'), `v${x.version_no}`,
          String(x.decision_note || '—'), fmtDay(String(x.created_at)),
        ])}
        empty="Teklif yok." />
    </div>
  );
}

function AdminOrdersTab({ apiBase }: { apiBase: string }) {
  const [rows, setRows] = useState<Record<string, unknown>[] | null>(null);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const load = useCallback(async (query: string, st: string) => {
    const sp = new URLSearchParams(); if (query) sp.set('q', query); if (st) sp.set('status', st);
    try { const r = await apiRequest(`${apiBase}/admin/orders?${sp.toString()}`); setRows(r.orders || []); } catch { setRows([]); }
  }, [apiBase]);
  useEffect(() => { load('', ''); }, [load]);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') load(q.trim(), status); }} placeholder="PO no / başlık / firma ara…" className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm" />
        </div>
        <select value={status} onChange={e => { setStatus(e.target.value); load(q.trim(), e.target.value); }} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm">
          <option value="">Tüm durumlar</option>
          {Object.entries(ADMIN_PO_STATUS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <button onClick={() => load(q.trim(), status)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"><RefreshCw size={14} /></button>
      </div>
      <AggTable cols={['PO No', 'Başlık', 'Firma', 'Durum', 'Aşama', 'Teslim', 'Gecikme', 'NCR', 'Çıkış', 'Tutar']}
        rows={(rows || []).map(o => [
          String(o.poNo), String(o.baslik).slice(0, 36), String(o.firma || '—'),
          chip(String(o.durum), ADMIN_PO_TONE[String(o.durumKey)] || T_MUTE), String(o.asama), String(o.teslim || '—'),
          o.gecikme ? chip('GECİKTİ', T_BAD) : '—', o.acikNcr ? chip('NCR', T_WARN) : '—',
          o.cikis ? chip(String(o.cikis), String(o.cikis) === 'ONAYLI' ? T_OK : T_WARN) : '—', String(o.tutar || '—'),
        ])}
        empty="Sipariş yok."
      />
    </div>
  );
}

function AdminQualityTab({ apiBase }: { apiBase: string }) {
  const [data, setData] = useState<{ qc: Record<string, unknown>[]; ncrs: Record<string, unknown>[] } | null>(null);
  useEffect(() => { (async () => { try { setData(await apiRequest(`${apiBase}/admin/quality`)); } catch { setData({ qc: [], ncrs: [] }); } })(); }, [apiBase]);
  return (
    <div className="space-y-4">
      <div className="text-sm font-bold text-slate-700 dark:text-slate-300">Kalite Kontrol Kayıtları ({data?.qc.length ?? '…'})</div>
      <AggTable cols={['Firma', 'PO', 'Kontrol', 'Tarih', 'Örneklem', 'Kusur', 'Sonuç', 'Kontrol Eden']}
        rows={(data?.qc || []).map(x => [
          String(x.firma || '—'), String(x.poNo || '—'), String(x.kontrol), String(x.tarih || '—'),
          String(x.orneklem ?? '—'), String(x.kusur ?? 0),
          chip(String(x.sonuc), String(x.sonuc) === 'UYGUN' ? T_OK : String(x.sonuc) === 'UYGUNSUZ' ? T_BAD : T_WARN),
          String(x.kontrolEden || '—'),
        ])}
        empty="QC kaydı yok." />
      <div className="text-sm font-bold text-slate-700 dark:text-slate-300 pt-2">NCR / CAPA ({data?.ncrs.length ?? '…'})</div>
      <AggTable cols={['NCR No', 'Firma', 'PO', 'Başlık', 'Ciddiyet', 'Durum', 'Açılış', 'Kapanış']}
        rows={(data?.ncrs || []).map(x => [
          String(x.ncrNo || '—'), String(x.firma || '—'), String(x.poNo || '—'), String(x.baslik), String(x.ciddiyet),
          chip(ADMIN_NCR_STATUS[String(x.durumKey)] || String(x.durum), ADMIN_NCR_TONE[String(x.durumKey)] || T_MUTE),
          String(x.acilis || '—'), String(x.kapanis || '—'),
        ])}
        empty="NCR yok." />
    </div>
  );
}

function AdminFinanceTab({ apiBase }: { apiBase: string }) {
  const [data, setData] = useState<{ invoices: Record<string, unknown>[]; payments: Record<string, unknown>[] } | null>(null);
  useEffect(() => { (async () => { try { setData(await apiRequest(`${apiBase}/admin/finance`)); } catch { setData({ invoices: [], payments: [] }); } })(); }, [apiBase]);
  return (
    <div className="space-y-4">
      <div className="text-sm font-bold text-slate-700 dark:text-slate-300">Faturalar ({data?.invoices.length ?? '…'})</div>
      <AggTable cols={['Fatura No', 'Firma', 'PO', 'Tür', 'Durum', 'Fatura Tarihi', 'Vade', 'Tutar', 'Ödenen', 'Kalan']}
        rows={(data?.invoices || []).map(i0 => [
          String(i0.faturaNo), String(i0.firma || '—'), String(i0.poNo || '—'), String(i0.tur),
          chip((ADMIN_INV_STATUS[String(i0.durumKey)] || [String(i0.durum), ''])[0], (ADMIN_INV_STATUS[String(i0.durumKey)] || ['', T_MUTE])[1]),
          String(i0.faturaTarihi || '—'), String(i0.vade || '—'), `${i0.tutar} ${i0.para}`, `${i0.odenen} ${i0.para}`, `${i0.kalan} ${i0.para}`,
        ])}
        empty="Fatura yok." />
      <div className="text-sm font-bold text-slate-700 dark:text-slate-300 pt-2">Ödemeler ({data?.payments.length ?? '…'})</div>
      <AggTable cols={['Fatura', 'Firma', 'Tutar', 'Tarih', 'Yöntem', 'Referans', 'Kaydeden']}
        rows={(data?.payments || []).map(x => [
          String(x.faturaNo || '—'), String(x.firma || '—'), `${x.tutar} ${x.para}`, String(x.tarih || '—'),
          String(x.yontem), String(x.referans || '—'), String(x.kaydeden || '—'),
        ])}
        empty="Ödeme yok." />
    </div>
  );
}

function ProducerDetailModal({ apiBase, company, onClose, flash }: { apiBase: string; company: CompanyRow; onClose: () => void; flash: (m: string, err?: boolean) => void }) {
  const [profile, setProfile] = useState<Record<string, unknown> | null>(null);
  const [status, setStatus] = useState('taslak');
  const [factories, setFactories] = useState<ProducerFactoryRow[] | null>(null);
  const [docs, setDocs] = useState<ProducerDocRow[] | null>(null);
  const [audits, setAudits] = useState<ProducerAuditRow[]>([]);
  const [products, setProducts] = useState<ProducerProductRow[]>([]);
  const [categories, setCategories] = useState<ProducerCategoryRow[]>([]);
  const [capacityPlans, setCapacityPlans] = useState<ProducerCapacityRow[]>([]);
  const [quotes, setQuotes] = useState<ProducerQuoteRow[]>([]);
  const [poRows, setPoRows] = useState<ProducerPoRow[]>([]);
  const [sampleRows, setSampleRows] = useState<ProducerSampleRow[]>([]);
  const [newCategory, setNewCategory] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const q = `companyId=${company.id}`;

  useEffect(() => {
    (async () => {
      try {
        const [p, f, d] = await Promise.all([
          apiRequest(`${apiBase}/profile?${q}`),
          apiRequest(`${apiBase}/factories?${q}`),
          apiRequest(`${apiBase}/documents?${q}`),
        ]);
        setProfile(p.profile); if (p.profile?.status) setStatus(String(p.profile.status));
        setFactories(f.factories || []); setDocs(d.documents || []);
        try { const a = await apiRequest(`${apiBase}/audits?${q}`); setAudits(a.audits || []); } catch { setAudits([]); }
        try { const pr = await apiRequest(`${apiBase}/products?${q}`); setProducts(pr.products || []); } catch { setProducts([]); }
        try { const c = await apiRequest(`${apiBase}/product-categories?${q}`); setCategories(c.categories || []); } catch { setCategories([]); }
        try { const cp = await apiRequest(`${apiBase}/capacity-plans?${q}`); setCapacityPlans(cp.plans || []); } catch { setCapacityPlans([]); }
        try { const qt = await apiRequest(`${apiBase}/quotes?${q}`); setQuotes(qt.quotes || []); } catch { setQuotes([]); }
        try { const po = await apiRequest(`${apiBase}/orders?${q}`); setPoRows(po.orders || []); } catch { setPoRows([]); }
        try { const sm = await apiRequest(`${apiBase}/samples?${q}`); setSampleRows(sm.samples || []); } catch { setSampleRows([]); }
      } catch (e) { setError(e instanceof Error ? e.message : 'Detay alınamadı.'); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [company.id]);

  const verifyDoc = async (docId: string, decision: 'onaylandi' | 'reddedildi') => {
    setBusy(true); setError('');
    try { await apiRequest(`${apiBase}/documents/${docId}?${q}`, { method: 'PATCH', body: JSON.stringify({ status: decision }) }); flash(`Belge ${decision === 'onaylandi' ? 'onaylandı' : 'reddedildi'}.`);
      const d = await apiRequest(`${apiBase}/documents?${q}`); setDocs(d.documents || []); }
    catch (e) { flash(e instanceof Error ? e.message : 'Doğrulanamadı.', true); }
    finally { setBusy(false); }
  };

  const decideProduct = async (prodId: string, decision: 'yayinda' | 'reddedildi') => {
    setBusy(true); setError('');
    try {
      const note = decision === 'reddedildi' ? window.prompt('Red gerekçesi (ürün sahibine görünür):') || '' : undefined;
      const body: Record<string, unknown> = { status: decision };
      if (note !== undefined) body.statusNote = note;
      await apiRequest(`${apiBase}/products/${prodId}?${q}`, { method: 'PATCH', body: JSON.stringify(body) });
      flash(decision === 'yayinda' ? 'Ürün yayına alındı.' : 'Ürün yayından reddedildi.');
      const pr = await apiRequest(`${apiBase}/products?${q}`); setProducts(pr.products || []);
    } catch (e) { flash(e instanceof Error ? e.message : 'Karar uygulanamadı.', true); }
    finally { setBusy(false); }
  };
  const addCategory = async () => {
    if (!newCategory.trim()) return;
    setBusy(true);
    try { await apiRequest(`${apiBase}/product-categories`, { method: 'POST', body: JSON.stringify({ name: newCategory.trim() }) }); setNewCategory(''); flash('Kategori eklendi.');
      const c = await apiRequest(`${apiBase}/product-categories?${q}`); setCategories(c.categories || []); }
    catch (e) { flash(e instanceof Error ? e.message : 'Kategori eklenemedi.', true); }
    finally { setBusy(false); }
  };
  const toggleCategory = async (cat: ProducerCategoryRow) => {
    setBusy(true);
    try { await apiRequest(`${apiBase}/product-categories/${cat.id}?${q}`, { method: 'PATCH', body: JSON.stringify({ active: !cat.active }) }); flash(cat.active ? 'Kategori pasifleştirildi.' : 'Kategori aktifleştirildi.');
      const c = await apiRequest(`${apiBase}/product-categories?${q}`); setCategories(c.categories || []); }
    catch (e) { flash(e instanceof Error ? e.message : 'İşlem başarısız.', true); }
    finally { setBusy(false); }
  };
  const deleteCategory = async (cat: ProducerCategoryRow) => {
    if (!window.confirm(`"${cat.name}" kategorisi silinsin mi? (bu kategoriyi kullanan ürünlerin kategorisi boşalır)`)) return;
    setBusy(true);
    try { await apiRequest(`${apiBase}/product-categories/${cat.id}?${q}`, { method: 'DELETE' }); flash('Kategori silindi.');
      const c = await apiRequest(`${apiBase}/product-categories?${q}`); setCategories(c.categories || []); }
    catch (e) { flash(e instanceof Error ? e.message : 'Silinemedi.', true); }
    finally { setBusy(false); }
  };
  const changeStatus = async (next: string) => {
    setBusy(true); setError('');
    try { await apiRequest(`${apiBase}/profile?${q}`, { method: 'PATCH', body: JSON.stringify({ status: next }) }); setStatus(next); flash(`${company.name} durumu: ${STATUS_OPTIONS.find(s => s[0] === next)?.[1] || next}`); }
    catch (e) { flash(e instanceof Error ? e.message : 'Durum değiştirilemedi.', true); }
    finally { setBusy(false); }
  };

  const badge = (s0: string | null) => {
    if (!s0) return null;
    const tone = s0 === 'gecti' ? 'bg-red-50 text-red-700 border-red-200' : s0 === 'kritik_30' ? 'bg-orange-50 text-orange-700 border-orange-200' : s0 === 'uyari_60' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200';
    const label = s0 === 'gecti' ? 'SÜRESİ GEÇTİ' : s0 === 'kritik_30' ? 'KRİTİK ≤30g' : s0 === 'uyari_60' ? 'UYARI ≤60g' : 'Geçerli';
    return <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${tone}`}>{label}</span>;
  };
  const V = ({ label, value }: { label: string; value: unknown }) => (
    <div><div className="text-[11px] uppercase tracking-wide text-slate-400">{label}</div><div className="text-sm font-semibold text-slate-800 dark:text-slate-200">{String(value ?? '—')}</div></div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={onClose}>
      <div className="w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 space-y-5" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-slate-100">{company.name} — Üretici Detayı</h3>
            <p className="text-xs text-slate-500">Profil, fabrika kapasiteleri ve belge süreleri (yönetici görünümü).</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"><X size={16} /></button>
        </div>
        {error && <div className="text-sm text-red-600 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg px-3 py-2">{error}</div>}

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Onay Durumu</span>
              <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${STATUS_TONE[status] || 'bg-slate-100 text-slate-600 border-slate-200'}`}>{STATUS_OPTIONS.find(x => x[0] === status)?.[1] || status}</span>
            </div>
            <select value={status} disabled={busy} onChange={e => changeStatus(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-bold">
              {STATUS_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <V label="Ticari Marka" value={profile?.brand_name} /><V label="Şehir" value={profile?.city} />
            <V label="Ana Sektör" value={profile?.main_sector} /><V label="Çalışan" value={profile?.employee_count} />
            <V label="Kuruluş" value={profile?.founded_year} /><V label="Tesis" value={profile?.facility_count} />
            <div className="sm:col-span-2"><V label="Web" value={profile?.website} /></div>
          </div>
          {profile?.address ? <div className="text-sm text-slate-600 dark:text-slate-300">📍 {String(profile.address)}</div> : null}
          {profile?.presentation ? <div className="text-sm text-slate-500 whitespace-pre-wrap border-t border-slate-100 dark:border-slate-800 pt-2">{String(profile.presentation)}</div> : null}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
          <div className="text-sm font-bold text-slate-700 dark:text-slate-300">Fabrikalar ({factories?.length ?? '…'})</div>
          {factories !== null && factories.length === 0 && <div className="text-sm text-slate-400">Fabrika kaydı yok.</div>}
          {(factories || []).map(f => (
            <div key={f.id} className="rounded-lg bg-slate-50 dark:bg-slate-800/50 px-3 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{f.name} <span className="font-normal text-xs text-slate-500">· {[f.city, f.country].filter(Boolean).join(', ') || '—'}</span></span>
                <span className="text-xs text-slate-500 font-mono">aylık {f.monthly_capacity ?? '—'} {f.capacity_unit} · yıllık {f.annual_capacity ?? '—'} · {f.shift_count ?? '—'} vardiya</span>
              </div>
              {f.lines.length > 0 && <div className="text-xs text-slate-500 mt-1">Hatlar: {f.lines.map(l => `${l.name} (${l.monthly_capacity ?? '—'}, ${l.status})`).join(' · ')}</div>}
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
          <div className="text-sm font-bold text-slate-700 dark:text-slate-300">Belgeler ({docs?.length ?? '…'})</div>
          {docs !== null && docs.length === 0 && <div className="text-sm text-slate-400">Belge kaydı yok.</div>}
          {(docs || []).map(d => (
            <div key={d.id} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-semibold text-slate-800 dark:text-slate-200">{d.title}</span>
              <span className="text-xs text-slate-500">{d.category}{d.doc_no ? ` · ${d.doc_no}` : ''} · v{d.version_no}</span>
              <span className="text-xs text-slate-500">{d.expiry_date ? `geçerlilik: ${fmtDay(d.expiry_date)}` : 'süresiz'}</span>
              {badge(d.expiryState)}
              <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${d.status === 'onaylandi' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : d.status === 'reddedildi' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>{d.status}{d.verified_by ? ` · ${d.verified_by}` : ''}</span>
              <span className="flex gap-1.5 ml-auto">
                <a href={`${apiBase}/documents/${d.id}/file?${q}`} target="_blank" rel="noreferrer" className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-blue-600 hover:bg-blue-50">İndir</a>
                {d.status !== 'onaylandi' && <button disabled={busy} onClick={() => verifyDoc(d.id, 'onaylandi')} className="px-2 py-1 rounded-lg text-xs font-bold text-emerald-600 hover:bg-emerald-50 disabled:opacity-50">Onayla</button>}
                {d.status !== 'reddedildi' && <button disabled={busy} onClick={() => verifyDoc(d.id, 'reddedildi')} className="px-2 py-1 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50">Reddet</button>}
              </span>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
          <div className="text-sm font-bold text-slate-700 dark:text-slate-300">Fabrika Denetimleri ({audits.length})</div>
          {audits.length === 0 && <div className="text-sm text-slate-400">Denetim kaydı yok.</div>}
          {audits.map(a => {
            const pct = a.max_score > 0 ? Math.round((a.total_score / a.max_score) * 100) : 0;
            return (
              <div key={a.id} className="flex flex-wrap items-center gap-3 text-sm">
                <span className={`w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold ${pct >= 80 ? 'bg-emerald-50 text-emerald-700' : pct >= 60 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'}`}>{pct}%</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{fmtDay(a.audit_date)}</span>
                <span className="text-xs text-slate-500">Skor {a.total_score}/{a.max_score} · {a.performed_by}{a.note ? ` · ${a.note}` : ''}</span>
                <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-slate-100 text-slate-600 border-slate-200">{a.status}</span>
              </div>
            );
          })}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
          <div className="text-sm font-bold text-slate-700 dark:text-slate-300">Ürün Kartları ({products.length})</div>
          {products.length === 0 && <div className="text-sm text-slate-400">Ürün kaydı yok.</div>}
          {products.map(p => (
            <div key={p.id} className="rounded-lg bg-slate-50 dark:bg-slate-800/50 px-3 py-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-800 dark:text-slate-200">{p.name} <span className="font-normal text-xs text-slate-500">· {p.code || '—'} · v{p.version_no}</span></div>
                  <div className="text-xs text-slate-500">{p.category_name || 'kategori yok'} · HS {p.hs_code || '—'} · MOQ {p.moq_quantity ?? '—'} {p.unit || ''} · termin {p.lead_time_days ?? '—'}g</div>
                  {p.status_note ? <div className="text-[11px] text-amber-600">Not: {p.status_note}</div> : null}
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${p.status === 'yayinda' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20' : p.status === 'onay_bekliyor' ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20' : p.status === 'reddedildi' ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20' : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'}`}>{p.status === 'yayinda' ? 'YAYINDA ✓' : p.status === 'onay_bekliyor' ? 'ONAY BEKLİYOR' : p.status === 'reddedildi' ? 'REDDEDİLDİ' : p.status === 'arsiv' ? 'ARŞİV' : 'TASLAK'}</span>
                  {p.status !== 'yayinda' && <button disabled={busy} onClick={() => decideProduct(p.id, 'yayinda')} className="px-2 py-1 rounded-lg text-xs font-bold text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 disabled:opacity-50">Yayınla</button>}
                  {p.status !== 'reddedildi' && <button disabled={busy} onClick={() => decideProduct(p.id, 'reddedildi')} className="px-2 py-1 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 disabled:opacity-50">Reddet</button>}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
          <div className="text-sm font-bold text-slate-700 dark:text-slate-300">Kapasite Planları ({capacityPlans.length})</div>
          {capacityPlans.length === 0 && <div className="text-sm text-slate-400">Kapasite planı kaydı yok.</div>}
          {capacityPlans.slice(0, 12).map(cp => (
            <div key={cp.id} className="flex flex-wrap items-center gap-3 text-sm">
              <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">{cp.period}</span>
              <span className="text-slate-600 dark:text-slate-300">{cp.factory_name || '—'}</span>
              <span className="text-xs text-slate-500">plan {cp.planned_monthly ?? '—'} · gerçekleşen {cp.actual_monthly ?? '—'}</span>
              <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${cp.utilization !== null && cp.utilization > 100 ? 'bg-red-50 text-red-700 border-red-200' : cp.utilization !== null && cp.utilization >= 80 ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>{cp.utilization !== null ? `%${cp.utilization}` : '—'}</span>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
          <div className="text-sm font-bold text-slate-700 dark:text-slate-300">Siparişler (EXM-PO) ({poRows.length})</div>
          {poRows.length === 0 && <div className="text-sm text-slate-400">Sipariş kaydı yok.</div>}
          {poRows.map(p0 => (
            <div key={p0.id} className="flex flex-wrap items-center gap-3 text-sm">
              <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">{p0.po_no}</span>
              <span className="text-slate-600 dark:text-slate-300">{p0.title}</span>
              <span className="text-xs text-slate-500">{p0.total_amount !== null ? `${p0.total_amount} ${p0.currency || ''}` : '—'} · aşama {p0.stages_done ?? 0}/12</span>
              <span className="text-xs text-slate-500">teslim: {p0.revised_delivery_date || p0.planned_delivery_date || '—'}</span>
              {p0.isDelayed && <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20">GECİKTİ</span>}
              {Number(p0.open_ncr_count) > 0 && <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/10 dark:text-orange-400 dark:border-orange-500/20">{p0.open_ncr_count} açık NCR</span>}
              {p0.dispatch_status === 'onaylandi' && <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20">ÇIKIŞ ONAYLI ✓</span>}
              {p0.invoice_status === 'odendi' && <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20">ÖDENDİ ✓</span>}
              {p0.invoice_status === 'kismi_odendi' && <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20">KISMİ ÖDENDİ</span>}
              {Number(p0.unread_messages) > 0 && <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-600 text-white">{p0.unread_messages} yeni mesaj</span>}
            </div>
          ))}
          {sampleRows.length > 0 && <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">Numuneler ({sampleRows.length})</div>
            {sampleRows.map(s0 => (
              <div key={s0.id} className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                <span className="font-mono font-bold">{s0.sample_no}</span><span>{s0.title}</span>
                <span className="px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700">{s0.status}</span>
                {s0.decision_note && <span className="text-amber-600">{s0.decision_note}</span>}
              </div>
            ))}
          </div>}
        </div>

        <ProducerFinanceMessagesBlock apiBase={apiBase} companyId={company.id} poRows={poRows} flash={flash} />

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
          <div className="text-sm font-bold text-slate-700 dark:text-slate-300">RFQ Teklifleri ({quotes.length})</div>
          {quotes.length === 0 && <div className="text-sm text-slate-400">Bu firmanın teklifi yok.</div>}
          {quotes.map(q0 => (
            <div key={q0.id} className="flex flex-wrap items-center gap-3 text-sm">
              <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300">{q0.quote_no}</span>
              <span className="text-slate-600 dark:text-slate-300">{q0.rfq_no} — {q0.rfq_title || '—'}</span>
              <span className="text-xs text-slate-500">{q0.price !== null ? `${q0.price} ${q0.currency || ''}` : '—'} · termin {q0.lead_time_days ?? '—'}g · v{q0.version_no}</span>
              <span className={`px-2 py-0.5 rounded-full border text-[11px] font-bold ${q0.status === 'kabul' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20' : q0.status === 'red' ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20' : q0.status === 'revize' ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20' : 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20'}`}>{q0.status === 'gonderildi' ? 'Gönderildi' : q0.status === 'kabul' ? 'KABUL ✓' : q0.status === 'red' ? 'Reddedildi' : q0.status === 'revize' ? 'Revizyon İstendi' : 'Çekildi'}</span>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
          <div className="text-sm font-bold text-slate-700 dark:text-slate-300">Ürün Kategorileri (EXIMERA yönetimi)</div>
          <div className="flex gap-2">
            <input value={newCategory} onChange={e => setNewCategory(e.target.value)} placeholder="yeni kategori adı" className="flex-1 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm" />
            <button disabled={busy || !newCategory.trim()} onClick={addCategory} className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">Ekle</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map(c => (
              <span key={c.id} className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold ${c.active ? 'bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700' : 'bg-slate-100 text-slate-400 border-slate-200 line-through dark:bg-slate-900'}`}>
                {c.name}
                <button onClick={() => toggleCategory(c)} disabled={busy} className="text-[10px] text-blue-600 hover:underline disabled:opacity-50">{c.active ? 'pasifleştir' : 'aktifleştir'}</button>
                <button onClick={() => deleteCategory(c)} disabled={busy} className="text-[10px] text-red-500 hover:underline disabled:opacity-50">sil</button>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function NewCompanyModal({ apiBase, sectors, onClose, onDone, flash }: { apiBase: string; sectors: Array<{ id: string; label: string }>; onClose: () => void; onDone: () => void; flash: (m: string, err?: boolean) => void }) {
  const [form, setForm] = useState({ name: '', sector: sectors[0]?.id || '', taxId: '', country: '', currency: 'USD', ownerUsername: '', ownerPassword: '', ownerEmail: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ username: string; password?: string } | null>(null);

  const submit = async () => {
    setBusy(true); setError('');
    try {
      const r = await apiRequest(`${apiBase}/companies`, { method: 'POST', body: JSON.stringify(form) });
      setCreated({ username: r.ownerUsername, password: r.ownerPassword });
      flash('Firma oluşturuldu.');
      onDone();
    } catch (e) { setError(e instanceof Error ? e.message : 'Firma oluşturulamadı.'); }
    finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-4 max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-2"><Building2 size={16} className="text-blue-500" /> Yeni Firma</h3>
        {error && <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg px-3 py-2">{error}</div>}
        {created ? (
          <div className="space-y-3">
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 p-3 text-sm text-emerald-800 dark:text-emerald-300">Firma ve sahip hesabı oluşturuldu. Parola yalnızca bir kez gösterilir — kaydedin:</div>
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
            <div className="grid grid-cols-2 gap-2">
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Sektör *</span>
                <select value={form.sector} onChange={e => setForm({ ...form, sector: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
                  {sectors.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Para Birimi</span>
                <select value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
                  <option>USD</option><option>EUR</option><option>TRY</option>
                </select></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Vergi No</span>
                <input value={form.taxId} onChange={e => setForm({ ...form, taxId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Ülke</span>
                <input value={form.country} onChange={e => setForm({ ...form, country: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" /></label>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Sahip Hesabı</div>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Kullanıcı Adı *</span>
                <input value={form.ownerUsername} onChange={e => setForm({ ...form, ownerUsername: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Parola <span className="font-normal">(boşsa üretilir)</span></span>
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

export function WorkPortalAdminView({ group, initialTab, onTabChange }: { group: PortalGroup; initialTab?: string; onTabChange?: (t: string) => void }) {
  const apiBase = group === 'uretici' ? '/api/producer' : '/api/service';
  const sectors = sectorsOfGroup(group);
  const roles = ADMIN_WORK_ROLES[group];
  const sectorLabel = (id: string) => sectors.find(s => s.id === id)?.label || id;

  const [tab, setTab] = useState<AdminWorkTab>('ozet');
  const [stats, setStats] = useState<{ companiesTotal: number; portalUsers: number } | null>(null);
  const [error, setError] = useState('');
  const [flashMsg, setFlashMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [cPage, setCPage] = useState(1);
  const [cTotalPages, setCTotalPages] = useState(1);
  const [cQuery, setCQuery] = useState('');
  const [cSector, setCSector] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [usersCompany, setUsersCompany] = useState<CompanyRow | null>(null);
  const [detailCompany, setDetailCompany] = useState<CompanyRow | null>(null);
  const [audit, setAudit] = useState<AuditEntry[]>([]);

  const flash = (m: string, err = false) => { if (err) setError(m); else { setFlashMsg(m); setError(''); setTimeout(() => setFlashMsg(''), 3500); } };
  const switchTab = (t: AdminWorkTab) => { setTab(t); onTabChange?.(t); };

  // Sidebar açılır listesinden gelen alt sekme seçimi
  useEffect(() => {
    if (initialTab && ['ozet', 'firmalar', 'urunler', 'teklifler', 'siparisler', 'kalite', 'faturalar', 'faaliyetler', 'ai'].includes(initialTab)) setTab(initialTab as AdminWorkTab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab]);

  const loadStats = useCallback(async () => {
    try { const d = await apiRequest(`${apiBase}/me`); setStats({ companiesTotal: d.stats?.companiesTotal || 0, portalUsers: d.stats?.portalUsers || 0 }); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'İstatistikler alınamadı.'); }
  }, [apiBase]);
  const loadCompanies = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(page), pageSize: '10', includeInactive: '1' });
      if (cQuery.trim()) sp.set('q', cQuery.trim());
      if (cSector) sp.set('sector', cSector);
      const r = await apiRequest(`${apiBase}/companies?` + sp.toString());
      setCompanies(r.companies || []); setCTotalPages(r.totalPages || 1); setCPage(r.page || page); setError('');
    } catch (e) { setError(e instanceof Error ? e.message : 'Firmalar alınamadı.'); }
    finally { setLoading(false); }
  }, [apiBase, cQuery, cSector]);
  const loadAudit = useCallback(async () => {
    setLoading(true);
    try { const r = await apiRequest(`${apiBase}/audit?limit=150`); setAudit(r.entries || []); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Faaliyetler alınamadı.'); }
    finally { setLoading(false); }
  }, [apiBase]);

  const [ov, setOv] = useState<{ companiesTotal: number; companiesActive: number; portalUsers: number; activePOs?: number; completedPOs?: number; delayedPOs?: number; openNCRs?: number; rfqOpen?: number; quoteTotal?: number; productTotal?: number; qcTotal?: number; invoiceCount?: number; invoiceOpen?: number } | null>(null);
  useEffect(() => {
    if (group !== 'uretici') return;
    (async () => { try { setOv(await apiRequest(`${apiBase}/admin/overview`)); } catch { setOv(null); } })();
  }, [group, apiBase]);
  useEffect(() => { loadStats(); }, [loadStats]);
  useEffect(() => {
    if (tab === 'firmalar') loadCompanies(1);
    else if (tab === 'faaliyetler') loadAudit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const toggleCompany = async (c: CompanyRow) => {
    try {
      await apiRequest(`${apiBase}/companies/${c.id}`, { method: 'PATCH', body: JSON.stringify({ active: c.active === false }) });
      await loadCompanies(); flash(c.active ? `${c.name} pasifleştirildi.` : `${c.name} yeniden açıldı.`);
    } catch (e) { flash(e instanceof Error ? e.message : 'Güncellenemedi.', true); }
  };

  return (
    <div className="space-y-6 select-none">
      <div className="relative overflow-hidden p-8 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 border border-slate-800 text-white shadow-xl shadow-black/30">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="relative z-10 space-y-2 max-w-xl">
          <span className="text-xs font-bold text-blue-400 tracking-[0.2em] uppercase">{adminTitleOf(group)} Yönetimi</span>
          <h1 className="text-2xl font-extrabold tracking-tight">Firmalar · Kullanıcılar · İşlemler</h1>
          <p className="text-sm text-slate-300">{GROUP_LABELS[group]}: 10 sektörlü iş portalı ağı — firma açın, kullanıcıları yönetin, faaliyetleri izleyin.</p>
        </div>
      </div>


      {flashMsg && <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-lg px-3 py-2"><Check size={14} /> {flashMsg}</div>}
      {error && <div className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg px-3 py-2"><AlertTriangle size={14} /> {error}</div>}

      {tab === 'ozet' && group === 'uretici' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Firmalar" value={ov?.companiesTotal ?? '…'} tone="text-blue-500" />
          <StatCard label="Portal Kullanıcıları" value={ov?.portalUsers ?? '…'} tone="text-violet-500" />
          <StatCard label="Aktif Sipariş" value={ov?.activePOs ?? '…'} sub={`tamamlanan: ${ov?.completedPOs ?? '…'}`} tone="text-sky-500" />
          <StatCard label="Geciken Sipariş" value={ov?.delayedPOs ?? '…'} sub="teslim tarihi geçmiş aktif PO" tone="text-red-500" />
          <StatCard label="Açık NCR" value={ov?.openNCRs ?? '…'} tone="text-amber-500" />
          <StatCard label="Açık RFQ" value={ov?.rfqOpen ?? '…'} sub={`gelen teklif: ${ov?.quoteTotal ?? '…'}`} tone="text-blue-500" />
          <StatCard label="Ürünler" value={ov?.productTotal ?? '…'} sub={`QC kaydı: ${ov?.qcTotal ?? '…'}`} tone="text-emerald-500" />
          <StatCard label="Açık Fatura" value={ov?.invoiceOpen ?? '…'} sub={`toplam fatura: ${ov?.invoiceCount ?? '…'}`} tone="text-violet-500" />
        </div>
      )}
      {tab === 'ozet' && group !== 'uretici' && (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"><div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Firmalar</div><div className="mt-1 text-3xl font-extrabold text-blue-500">{stats?.companiesTotal ?? '…'}</div></div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"><div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Portal Kullanıcıları</div><div className="mt-1 text-3xl font-extrabold text-violet-500">{stats?.portalUsers ?? '…'}</div></div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5"><div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Sektörler</div><div className="mt-1 text-3xl font-extrabold text-amber-500">{sectors.length}</div></div>
        </div>
      )}

      {tab === 'firmalar' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={cQuery} onChange={e => setCQuery(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') loadCompanies(1); }}
                placeholder="Firma adı / vergi no ara…" className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm" />
            </div>
            <select value={cSector} onChange={e => { setCSector(e.target.value); }} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm">
              <option value="">{group === 'uretici' ? 'Tüm firma türleri' : 'Tüm sektörler'}</option>
              {sectors.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
            <button onClick={() => loadCompanies(1)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"><RefreshCw size={14} /></button>
            <button onClick={() => setShowNew(true)} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold shadow-md shadow-blue-500/20"><Plus size={15} /> Yeni Firma</button>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-900 text-left text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr><th className="px-4 py-3">Firma</th><th className="px-4 py-3">{group === 'uretici' ? 'Firma Türü' : 'Sektör'}</th><th className="px-4 py-3">Durum</th><th className="px-4 py-3">Kullanıcı</th><th className="px-4 py-3">Açılış</th><th className="px-4 py-3 text-right">İşlemler</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-950">
                {companies.length === 0 && !loading && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Firma yok — "Yeni Firma" ile açın.</td></tr>}
                {companies.map(c => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-900">
                    <td className="px-4 py-3"><div className="font-bold text-slate-900 dark:text-slate-100">{c.name}</div><div className="text-xs text-slate-500">{c.country || '—'} · {c.currency}{c.taxId ? ` · VKN ${c.taxId}` : ''}</div>
                      {group === 'uretici' && (PRODUCER_COMPANY_FIELDS.some(({ key }) => c[key]) || !!c.industrySectors?.length) && <details className="mt-1 max-w-sm text-xs text-slate-600 dark:text-slate-300">
                        <summary className="cursor-pointer font-semibold">Firma Bilgileri</summary>
                        <dl className="mt-2 space-y-1 break-words">{!!c.industrySectors?.length && <div><dt className="font-semibold">Sektör</dt><dd>{c.industrySectors.map(id => PRODUCER_INDUSTRY_SECTORS.find(item => item.id === id)?.label || id).join(', ')}</dd></div>}{PRODUCER_COMPANY_FIELDS.map(({key,label}) => c[key] ? <div key={key}><dt className="font-semibold">{label}</dt><dd className="whitespace-pre-wrap">{c[key]}</dd></div> : null)}</dl>
                      </details>}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{sectorLabel(c.sector)}</td>
                    <td className="px-4 py-3">{c.active
                      ? <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20">Aktif</span>
                      : <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20">Pasif</span>}</td>
                    <td className="px-4 py-3 font-mono">{c.users}</td>
                    <td className="px-4 py-3 text-slate-500">{fmtDay(c.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {group === 'uretici' && <button onClick={() => setDetailCompany(c)} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10"><Building2 size={13} /> Detay</button>}
                        <button onClick={() => setUsersCompany(c)} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"><Users size={13} /> Kullanıcılar</button>
                        <button onClick={() => toggleCompany(c)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${c.active ? 'text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10' : 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10'}`}>
                          {c.active ? 'Pasifleştir' : 'Yeniden Aç'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {cTotalPages > 1 && (
            <div className="flex items-center gap-2 justify-end">
              <button disabled={cPage <= 1} onClick={() => loadCompanies(cPage - 1)} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40"><ChevronLeft size={14} /></button>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">Sayfa {cPage}/{cTotalPages}</span>
              <button disabled={cPage >= cTotalPages} onClick={() => loadCompanies(cPage + 1)} className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 disabled:opacity-40"><ChevronRight size={14} /></button>
            </div>
          )}
        </div>
      )}

      {group === 'uretici' && tab === 'urunler' && <AdminProductsTab apiBase={apiBase} />}
      {group === 'uretici' && tab === 'teklifler' && <AdminRfqTab apiBase={apiBase} />}
      {group === 'uretici' && tab === 'siparisler' && <AdminOrdersTab apiBase={apiBase} />}
      {group === 'uretici' && tab === 'kalite' && <AdminQualityTab apiBase={apiBase} />}
      {group === 'uretici' && tab === 'faturalar' && <AdminFinanceTab apiBase={apiBase} />}
      {group === 'uretici' && tab === 'ai' && <AiRulesTab apiBase={apiBase} flash={flash} />}

      {tab === 'faaliyetler' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500 dark:text-slate-400">{GROUP_LABELS[group]} faaliyet günlüğü (en yeni 150 kayıt).</p>
            <button onClick={loadAudit} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"><RefreshCw size={14} /></button>
          </div>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-950">
            {audit.length === 0 && !loading && <div className="px-4 py-8 text-center text-slate-400">Kayıt yok.</div>}
            {audit.map(a => (
              <div key={a.id + a.createdAt} className="flex items-start gap-3 px-4 py-3">
                <Activity size={15} className="text-blue-500 mt-0.5 flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{a.action}
                    {a.companyName && <span className="ml-2 text-xs font-normal text-slate-500">· {a.companyName}</span>}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">{Object.entries(a.payload).filter(([, v]) => v !== undefined && v !== null).slice(0, 6).map(([k, v]) => `${k}=${String(v).slice(0, 40)}`).join(' · ')}</div>
                </div>
                <span className="text-xs text-slate-400 whitespace-nowrap">{fmtDate(a.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {showNew && (group === 'uretici'
        ? <NewProducerCompanyModal sectors={sectors.map(s => ({ id: s.id, label: s.label }))} onClose={() => setShowNew(false)} onDone={() => { loadCompanies(1); loadStats(); }} flash={flash} />
        : <NewCompanyModal apiBase={apiBase} sectors={sectors.map(s => ({ id: s.id, label: s.label }))} onClose={() => setShowNew(false)} onDone={() => { loadCompanies(1); loadStats(); }} flash={flash} />)}
      {usersCompany && <CompanyUsersModal apiBase={apiBase} sectorLabel={sectorLabel(usersCompany.sector)} company={usersCompany} onClose={() => setUsersCompany(null)} flash={flash} roles={roles} />}
      {detailCompany && <ProducerDetailModal apiBase={apiBase} company={detailCompany} onClose={() => setDetailCompany(null)} flash={flash} />}
    </div>
  );
}

/** Admin panel sekmeleri (Sidebar + index.tsx bu iki bileşeni kullanır) */
export function ProducerPortalView(props: { initialTab?: string; onTabChange?: (t: string) => void } = {}) { return <WorkPortalAdminView group="uretici" {...props} />; }

/* ── P1.8: AI asistan kuralları yönetimi (yalnız EXIMERA iç birımı) ── */
interface AiRuleRow { id: string; rule_key: string; assistant_id: string; pattern: string; reply: string; priority: number; enabled: number; updated_by: string | null; updated_at: string | null }

function AiRulesTab({ apiBase, flash }: { apiBase: string; flash: (m: string, err?: boolean) => void }) {
  const [rules, setRules] = useState<AiRuleRow[] | null>(null);
  const [assistants, setAssistants] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ assistantId: 'orders', pattern: '', reply: '', priority: '100' });
  const inp = 'px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs';

  const load = useCallback(async () => {
    try { const r = await apiRequest(`${apiBase}/ai/rules`); setRules(r.rules || []); setAssistants(r.assistants || []); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Kurallar alınamadı.'); }
  }, [apiBase]);
  useEffect(() => { load(); }, [load]);

  const addRule = async () => {
    if (!form.pattern.trim() || !form.reply.trim()) { setError('Desen ve yanıt zorunludur.'); return; }
    setBusy(true); setError('');
    try {
      await apiRequest(`${apiBase}/ai/rules`, { method: 'POST', body: JSON.stringify({ ...form, priority: Number(form.priority) || 100 }) });
      flash('Kural eklendi — motor bundan sonra öncelikli dener.');
      setForm({ assistantId: form.assistantId, pattern: '', reply: '', priority: '100' });
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Kural eklenemedi.'); }
    finally { setBusy(false); }
  };
  const toggle = async (r0: AiRuleRow) => {
    setBusy(true);
    try { await apiRequest(`${apiBase}/ai/rules/${r0.id}`, { method: 'PATCH', body: JSON.stringify({ enabled: !r0.enabled }) }); await load(); }
    catch (e) { flash(e instanceof Error ? e.message : 'Güncellenemedi.', true); }
    finally { setBusy(false); }
  };
  const remove = async (r0: AiRuleRow) => {
    if (!window.confirm(`"${r0.rule_key}" kuralı silinsin mi?`)) return;
    setBusy(true);
    try { await apiRequest(`${apiBase}/ai/rules/${r0.id}`, { method: 'DELETE' }); flash('Kural silindi.'); await load(); }
    catch (e) { flash(e instanceof Error ? e.message : 'Silinemedi.', true); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500 dark:text-slate-400">DB-backed kurallar: motor, yerleşik intent'lerden <b>önce</b> bu kuralları dener (öncelik sırasıyla). Desen regex olabilir (en fazla 200 karakter). Silmek yerine pasifleştirip kalıcıda tutabilirsiniz.</p>
      {error && <div className="text-sm text-red-600 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg px-3 py-2">{error}</div>}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
        <div className="text-sm font-bold text-slate-700 dark:text-slate-300">Yeni Kural</div>
        <div className="grid gap-2 md:grid-cols-5 items-end">
          <label className="text-[11px] text-slate-500">Asistan<select value={form.assistantId} onChange={e => setForm({ ...form, assistantId: e.target.value })} className={`${inp} w-full mt-0.5`}>{(assistants.length ? assistants : ['orders', 'quality', 'finance', 'rfq', 'capacity', 'documents', 'onboarding', 'general']).map(a0 => <option key={a0} value={a0}>{a0}</option>)}</select></label>
          <label className="text-[11px] text-slate-500 md:col-span-2">Desen (regex)<input value={form.pattern} onChange={e => setForm({ ...form, pattern: e.target.value })} className={`${inp} w-full mt-0.5`} placeholder="örn. indirim|iskonto" /></label>
          <label className="text-[11px] text-slate-500 md:col-span-2">Yanıt<textarea value={form.reply} onChange={e => setForm({ ...form, reply: e.target.value })} rows={2} className={`${inp} w-full mt-0.5`} placeholder="Asistanın vereceği yanıt…" /></label>
          <label className="text-[11px] text-slate-500">Öncelik<input type="number" min={1} max={999} value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })} className={`${inp} w-full mt-0.5`} /></label>
          <div className="flex items-end"><button disabled={busy} onClick={addRule} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">Kural Ekle</button></div>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-950">
        {rules === null && <div className="px-4 py-6 text-center text-slate-400 text-sm">Yükleniyor…</div>}
        {rules !== null && rules.length === 0 && <div className="px-4 py-6 text-center text-slate-400 text-sm">Kural yok — motor yerleşik intent'lerle çalışıyor.</div>}
        {(rules || []).map(r0 => (
          <div key={r0.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2"><Bot size={13} className="text-blue-600" /> <span className="font-mono text-xs text-slate-500">{r0.rule_key}</span> <span className="px-1.5 py-0.5 rounded-full border border-slate-200 dark:border-slate-700 text-[10px] font-bold">{r0.assistant_id}</span> <span className="text-[10px] text-slate-400">öncelik {r0.priority}</span></div>
              <div className="text-xs text-slate-500 mt-0.5 truncate">desen: <span className="font-mono">{r0.pattern}</span></div>
              <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{r0.reply}</div>
            </div>
            <div className="flex items-center gap-2">
              <button disabled={busy} onClick={() => toggle(r0)} className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${r0.enabled ? 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>{r0.enabled ? 'AKTİF — Pasifleştir' : 'PASİF — Aktifleştir'}</button>
              <button disabled={busy} onClick={() => remove(r0)} className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 disabled:opacity-50">Sil</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
