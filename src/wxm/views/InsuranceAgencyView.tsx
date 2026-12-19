/**
 * EXIMERA Admin — Sigorta Acenteleri Portalı Yönetimi (v49, S1)
 *
 * Admin panel oturumu insSession köprüsüyle /api/insurance/* uçlarına İÇ BİRİM
 * olarak yetkilidir: acente kaydı + kullanıcıları, anonim sigorta RFQ oluşturma +
 * paralel dağıtım, teklif karşılaştırma (teminat/prim farkları) + SEÇİM (insan
 * kararı — otomatik seçim yok, master §20), poliçe açılış/düzenleme/yürürlük ve
 * faaliyet günlüğü. Acente izolasyonu backend'de zorlanır — bu yüzey tüm acenteleri
 * görür; acente yüzeyi (InsuranceAgencyPortal) yalnız kendi verisini.
 */
import { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck, Building2, Plus, RefreshCw, Users, Activity, Search,
  X, Check, KeyRound, Send, Scale, ScrollText, BadgeCheck,
} from 'lucide-react';
import { apiRequest } from '../../utils/databaseState';
import { cn } from '../../utils/cn';

interface AgencyRow { id: string; code: string | null; name: string; legalName: string | null; country: string | null; city: string | null; taxId: string | null; email: string | null; phone: string | null; contactPerson: string | null; website: string | null; address: string | null; notes: string | null; status: string; active: boolean; createdAt: string; users: number; rfqs: number }
interface AgencyUserRow { id: string; username: string; role: string; roleLabel: string; active: boolean; email: string | null; createdAt: string }
interface RfqRow { id: string; rfqNo: string; title: string; commodity: string | null; transportMode: string | null; originCountry: string | null; originPort: string | null; destCountry: string | null; destPort: string | null; cargoValue: number | null; currency: string; status: string; priority: string; createdAt: string; agenciesCount: number; quotesCount: number; internalNotes?: string | null }
interface AssignmentRow { id: string; agencyId: string; agencyName: string; status: string; statusLabel: string; viewedAt: string | null; respondedAt: string | null; createdAt: string }
interface CoverageRow { id?: string; name: string; description?: string | null; coverageLimit: number | null; deductible: number | null; specialTerms?: string | null }
interface QuoteCompare { id: string; quoteNo: string; revision: number; status: string; agencyId: string; agencyName: string; insurerCompany: string; branch: string; iccClause: string | null; insuredValue: number | null; currency: string; premiumRateBp: number; premiumRatePct: number; rateSource: string; netPremium: number | null; taxBp: number; taxAmount: number | null; chargesAmount: number | null; grossPremium: number | null; deductible: number | null; coverageLimit: number | null; paymentTerms: string | null; underwritingNotes: string | null; validUntil: string; coverages?: CoverageRow[] }
interface MessageRow { id: string; agencyId: string | null; authorSide: string; authorName: string; body: string; createdAt: string }
interface RfqDetail { rfq: RfqRow & { productDesc: string | null; hsCode: string | null; incoterms: string | null; originCountry: string | null; destCountry: string | null; transitRoute: string | null; packingType: string | null; containerType: string | null; quantity: number | null; unit: string | null; weightKg: number | null; coverageRequested: string | null; requestedLimit: number | null; voyageStart: string | null; voyageEnd: string | null; specialNotes: string | null }; assignments: AssignmentRow[]; quotes: QuoteCompare[]; messages: MessageRow[] }
interface PolicyRow { id: string; policyNo: string; rfqNo: string; agencyId: string; agencyName: string; insurerCompany: string; branch: string; iccClause: string | null; insuredValue: number | null; currency: string; premiumRatePct: number; rateSource: string | null; netPremium: number | null; taxAmount: number | null; chargesAmount: number | null; grossPremium: number | null; deductible: number | null; coverageLimit: number | null; startDate: string; endDate: string; status: string; issuedBy: string | null; issuedAt: string | null; notes: string | null; createdAt: string; coverages?: CoverageRow[] }
interface AuditEntry { id: string; action: string; agencyName: string | null; actor: string; payload: Record<string, unknown>; createdAt: string }
interface DashStats { agenciesTotal: number; agenciesActive: number; rfqsOpen: number; rfqsAwarded: number; quotesSubmitted: number; quotesSelected: number; policiesActive: number; policiesIssued: number }

const RFQ_STATUS_LABELS: Record<string, string> = { draft: 'Taslak', sent: 'Gönderildi', viewed: 'Görüntülendi', in_preparation: 'Teklif Hazırlanıyor', quoted: 'Teklif Verildi', under_evaluation: 'Değerlendiriliyor', awarded: 'Seçim Yapıldı', closed: 'Kapandı', expired: 'Süresi Doldu', cancelled: 'İptal Edildi' };
const QUOTE_STATUS_LABELS: Record<string, string> = { draft: 'Taslak', submitted: 'Gönderildi', revision_requested: 'Revizyon İstendi', selected: 'Seçildi', not_selected: 'Seçilmedi', expired: 'Süresi Doldu' };
const POLICY_STATUS_LABELS: Record<string, string> = { draft: 'Taslak', issued: 'Düzenlendi', active: 'Yürürlükte', cancelled: 'İptal Edildi' };
const AGENCY_STATUS_LABELS: Record<string, string> = { draft: 'Taslak', submitted: 'Başvuru', additional_info: 'Ek Bilgi Bekliyor', approved: 'Onaylı', rejected: 'Reddedildi', suspended: 'Askıda', expired: 'Süresi Doldu' };
const INS_ROLES: [string, string][] = [
  ['ins_agency_owner', 'Acente Sahibi'], ['ins_agency_admin', 'Acente Yöneticisi'], ['ins_agency_specialist', 'Sigorta Uzmanı'],
  ['ins_agency_claims', 'Hasar Uzmanı'], ['ins_agency_accounting', 'Muhasebe'], ['ins_agency_docs', 'Doküman Kontrolörü'], ['ins_agency_readonly', 'Salt Okunur'],
];
const BRANCHES: [string, string][] = [
  ['cargo_commodity', 'Nakliyat Emtia'], ['marine_cargo', 'Marine Cargo'], ['icc_a', 'ICC (A)'], ['icc_b', 'ICC (B)'], ['icc_c', 'ICC (C)'],
  ['war_risks', 'War Risks'], ['strikes_risks', 'Strikes Risks'], ['project_cargo', 'Project Cargo'], ['heavy_lift', 'Heavy Lift'],
  ['break_bulk', 'Break Bulk'], ['container_cargo', 'Container Cargo'], ['reefer_cargo', 'Reefer'], ['inland_transit', 'Inland Transit'],
  ['w2w_cover', 'W2W Cover'], ['warehouse', 'Warehouse'], ['depot', 'Depo/Antrepo'], ['machine_transport', 'Makine Taşıma'],
  ['car_er', 'İnşaat/Montaj'], ['stock_throughput', 'Stock Throughput'], ['other_commercial', 'Diğer'],
];
const TRANSPORT_MODES: [string, string][] = [['sea', 'Denizyolu'], ['air', 'Havayolu'], ['road', 'Karayolu'], ['rail', 'Demiryolu'], ['multimodal', 'Multimodal']];
const INCOTERMS = ['EXW', 'FCA', 'CPT', 'CIP', 'DAP', 'DPU', 'DDP', 'FAS', 'FOB', 'CFR', 'CIF'];
const ICC_CLAUSES: [string, string][] = [['icc_a', 'ICC (A)'], ['icc_b', 'ICC (B)'], ['icc_c', 'ICC (C)'], ['war', 'War Clauses'], ['strikes', 'Strikes Clauses'], ['other', 'Diğer']];
const CURRENCIES = ['USD', 'EUR', 'TRY', 'GBP'];

const branchLabel = (k: string | null | undefined) => BRANCHES.find(([x]) => x === k)?.[1] || k || '—';
const amt = (n: number | null | undefined, cur?: string | null) => n === null || n === undefined ? '—' : `${Number(n).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${cur || ''}`;
const dt = (s: string | null | undefined) => !s ? '—' : new Date(s).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' });
const rfqChipCls = (st: string) => st === 'awarded' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : st === 'cancelled' || st === 'expired' ? 'bg-red-50 text-red-700 border-red-200' : st === 'draft' ? 'bg-slate-100 text-slate-600 border-slate-200' : st === 'quoted' || st === 'under_evaluation' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-blue-50 text-blue-700 border-blue-200';
const qChipCls = (st: string) => st === 'selected' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : st === 'not_selected' ? 'bg-red-50 text-red-700 border-red-200' : st === 'revision_requested' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-blue-50 text-blue-700 border-blue-200';
const pChipCls = (st: string) => st === 'active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : st === 'issued' ? 'bg-blue-50 text-blue-700 border-blue-200' : st === 'cancelled' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-slate-100 text-slate-600 border-slate-200';
const agChipCls = (st: string) => st === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : st === 'suspended' || st === 'rejected' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-700 border-amber-200';

const emptyRfqForm = () => ({
  title: '', commodity: '', productDesc: '', hsCode: '', transportMode: 'sea', incoterms: '',
  originCountry: '', originPort: '', destCountry: '', destPort: '', transitRoute: '',
  packingType: '', containerType: '', quantity: '', unit: '', weightKg: '', cargoValue: '', currency: 'USD',
  coverageRequested: '', requestedLimit: '', voyageStart: '', voyageEnd: '', specialNotes: '', internalNotes: '', priority: 'normal',
});
const emptyAgencyForm = () => ({ name: '', code: '', legalName: '', country: '', city: '', taxId: '', email: '', phone: '', contactPerson: '', website: '', address: '', notes: '' });
const emptyUserForm = () => ({ username: '', password: '', role: 'ins_agency_owner', email: '' });

export function InsuranceAgencyView() {
  const [tab, setTab] = useState<'ozet' | 'acenteler' | 'talepler' | 'policeler' | 'denetim'>('ozet');
  const [flash, setFlash] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const notify = (kind: 'ok' | 'err', text: string) => { setFlash({ kind, text }); window.setTimeout(() => setFlash(null), 4000); };

  /* ── Veri ── */
  const [dash, setDash] = useState<DashStats | null>(null);
  const [premium, setPremium] = useState<{ currency: string; total: number }[]>([]);
  const [agencies, setAgencies] = useState<AgencyRow[]>([]);
  const [agenciesTotal, setAgenciesTotal] = useState(0);
  const [agenciesQ, setAgenciesQ] = useState('');
  const [rfqs, setRfqs] = useState<RfqRow[]>([]);
  const [rfqsQ, setRfqsQ] = useState('');
  const [rfqsStatus, setRfqsStatus] = useState('');
  const [policies, setPolicies] = useState<PolicyRow[]>([]);
  const [auditRows, setAuditRows] = useState<AuditEntry[]>([]);
  const [detail, setDetail] = useState<RfqDetail | null>(null);
  const [agencyDetail, setAgencyDetail] = useState<{ agency: AgencyRow; users: AgencyUserRow[] } | null>(null);
  const [policyDetail, setPolicyDetail] = useState<PolicyRow | null>(null);
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    try {
      const d = await apiRequest('/api/insurance/dashboard');
      setDash(d.stats); setPremium(d.premiumByCurrency || []);
      const a = await apiRequest(`/api/insurance/agencies?pageSize=50&q=${encodeURIComponent(agenciesQ)}`);
      setAgencies(a.agencies || []); setAgenciesTotal(a.total || 0);
      const r = await apiRequest(`/api/insurance/rfqs?pageSize=50&q=${encodeURIComponent(rfqsQ)}${rfqsStatus ? `&status=${rfqsStatus}` : ''}`);
      setRfqs(r.rfqs || []);
      const p = await apiRequest('/api/insurance/policies?pageSize=50');
      setPolicies(p.policies || []);
      const au = await apiRequest('/api/insurance/audit?pageSize=30');
      setAuditRows(au.entries || []);
    } catch (e) { notify('err', e instanceof Error ? e.message : 'Yükleme hatası'); }
  }, [agenciesQ, rfqsQ, rfqsStatus]);

  useEffect(() => { void load(); }, [load]);

  const openDetail = async (id: string) => {
    try { setDetail((await apiRequest(`/api/insurance/rfqs/${id}`)) as RfqDetail); }
    catch (e) { notify('err', e instanceof Error ? e.message : 'Detay hatası'); }
  };
  const openAgency = async (id: string) => {
    try { setAgencyDetail(await apiRequest(`/api/insurance/agencies/${id}`)); }
    catch (e) { notify('err', e instanceof Error ? e.message : 'Acente detay hatası'); }
  };
  const openPolicy = async (id: string) => {
    try { const r = await apiRequest(`/api/insurance/policies/${id}`); setPolicyDetail(r.policy); }
    catch (e) { notify('err', e instanceof Error ? e.message : 'Poliçe detay hatası'); }
  };

  /* ── Formlar ── */
  const [rfqForm, setRfqForm] = useState(emptyRfqForm());
  const [showRfqForm, setShowRfqForm] = useState(false);
  const [agencyForm, setAgencyForm] = useState(emptyAgencyForm());
  const [showAgencyForm, setShowAgencyForm] = useState(false);
  const [userForm, setUserForm] = useState(emptyUserForm());
  const [showUserForm, setShowUserForm] = useState(false);
  const [sendModal, setSendModal] = useState<{ rfqId: string; selected: string[] } | null>(null);
  const [policyModal, setPolicyModal] = useState<{ quote: QuoteCompare; startDate: string; endDate: string } | null>(null);
  const [msgBody, setMsgBody] = useState('');
  const [msgAgencyId, setMsgAgencyId] = useState('');

  const act = async (fn: () => Promise<unknown>, okText: string) => {
    try { await fn(); notify('ok', okText); await load(); if (detail) await openDetail(detail.rfq.id); }
    catch (e) { notify('err', e instanceof Error ? e.message : 'İşlem hatası'); }
  };

  const createRfq = () => act(async () => {
    const body = { ...rfqForm, cargoValue: rfqForm.cargoValue || undefined, requestedLimit: rfqForm.requestedLimit || undefined };
    const r = await apiRequest('/api/insurance/rfqs', { method: 'POST', body: JSON.stringify(body) }) as { id: string };
    setRfqForm(emptyRfqForm()); setShowRfqForm(false); setSendModal({ rfqId: r.id, selected: [] });
  }, 'Sigorta talebi oluşturuldu — acente seçip dağıtın');
  const createAgency = () => act(async () => {
    await apiRequest('/api/insurance/agencies', { method: 'POST', body: JSON.stringify(agencyForm) });
    setAgencyForm(emptyAgencyForm()); setShowAgencyForm(false);
  }, 'Acente kaydedildi');
  const createUser = () => act(async () => {
    await apiRequest(`/api/insurance/agencies/${agencyDetail?.agency.id}/users`, { method: 'POST', body: JSON.stringify(userForm) });
    setUserForm(emptyUserForm()); setShowUserForm(false);
    if (agencyDetail) await openAgency(agencyDetail.agency.id);
  }, 'Portal kullanıcısı oluşturuldu');

  const card = 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm';
  const inp = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none';
  const btn = 'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold';

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900"><ShieldCheck className="h-6 w-6 text-blue-700" /> Sigorta Acenteleri Portalı</h2>
          <p className="text-sm text-slate-500">Anonim RFQ → Teklif → Karşılaştırma → Seçim (insan kararı) → Poliçe · depo: eximera-insurance.db</p>
        </div>
        <button className={cn(btn, 'border border-slate-300 bg-white hover:bg-slate-50')} onClick={() => void load()}><RefreshCw className="h-4 w-4" /> Yenile</button>
      </div>

      {flash && <div className={cn('rounded-lg border px-4 py-2 text-sm', flash.kind === 'ok' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-800')}>{flash.text}</div>}

      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
        {([['ozet', 'Özet'], ['acenteler', 'Acenteler'], ['talepler', 'Sigorta Talepleri'], ['policeler', 'Poliçeler'], ['denetim', 'Denetim']] as const).map(([k, l]) => (
          <button key={k} className={cn('rounded-lg px-3 py-1.5 text-sm font-semibold', tab === k ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-100')} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === 'ozet' && dash && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {([
              ['Onaylı Acente', dash.agenciesActive, 'toplam ' + dash.agenciesTotal], ['Açık Talep', dash.rfqsOpen, dash.rfqsAwarded + ' seçim yapıldı'],
              ['Bekleyen Teklif', dash.quotesSubmitted, dash.quotesSelected + ' seçildi'], ['Yürürlükte Poliçe', dash.policiesActive, dash.policiesIssued + ' düzenlendi'],
            ] as [string, number, string][]).map(([label, v, sub]) => (
              <div key={label} className={card}><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold text-slate-900">{v}</p><p className="text-xs text-slate-400">{sub}</p></div>
            ))}
          </div>
          <div className={card}>
            <p className="mb-2 text-sm font-semibold text-slate-700">Prim Hacmi (düzenlenen/yürürlükte poliçeler)</p>
            {premium.length ? premium.map(p => <p key={p.currency} className="text-sm text-slate-700">{p.currency}: <b>{p.total.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</b></p>) : <p className="text-sm text-slate-400">Henüz poliçe yok.</p>}
          </div>
          <div className={card}>
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-700"><Activity className="h-4 w-4" /> Son İşlemler</p>
            <div className="space-y-1">{auditRows.slice(0, 8).map(a => <p key={a.id} className="text-xs text-slate-600"><span className="font-mono text-slate-400">{dt(a.createdAt)}</span> · <b>{a.action}</b> {a.agencyName ? `· ${a.agencyName}` : ''} · {a.actor}</p>)}</div>
          </div>
        </div>
      )}

      {tab === 'acenteler' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <input className={cn(inp, 'pl-8')} placeholder="Acente ara (ad/ülke/şehir)" value={agenciesQ} onChange={e => setAgenciesQ(e.target.value)} />
            </div>
            <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => setShowAgencyForm(true)}><Plus className="h-4 w-4" /> Yeni Acente</button>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase text-slate-500">
                <th className="px-3 py-2">Acente</th><th className="px-3 py-2">Ülke/Şehir</th><th className="px-3 py-2">Durum</th><th className="px-3 py-2">Kullanıcı</th><th className="px-3 py-2">RFQ</th><th className="px-3 py-2"></th>
              </tr></thead>
              <tbody>
                {agencies.map(a => (
                  <tr key={a.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-3 py-2"><button className="font-semibold text-blue-700 hover:underline" onClick={() => void openAgency(a.id)}>{a.name}</button><p className="text-xs text-slate-400">{a.contactPerson || a.email || ''}</p></td>
                    <td className="px-3 py-2 text-slate-600">{a.country || '—'} / {a.city || '—'}</td>
                    <td className="px-3 py-2"><span className={cn('rounded-full border px-2 py-0.5 text-xs font-semibold', agChipCls(a.status))}>{AGENCY_STATUS_LABELS[a.status] || a.status}{!a.active ? ' · pasif' : ''}</span></td>
                    <td className="px-3 py-2 text-center">{a.users}</td><td className="px-3 py-2 text-center">{a.rfqs}</td>
                    <td className="px-3 py-2 text-right">
                      {a.status !== 'approved'
                        ? <button className={cn(btn, 'bg-emerald-600 text-white hover:bg-emerald-500')} onClick={() => act(async () => { await apiRequest(`/api/insurance/agencies/${a.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'approved' }) }); }, 'Acente onaylandı — kullanıcıları aktif edildi')}><Check className="h-4 w-4" /> Onayla</button>
                        : <button className={cn(btn, 'border border-red-200 text-red-700 hover:bg-red-50')} onClick={() => act(async () => { await apiRequest(`/api/insurance/agencies/${a.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'suspended' }) }); }, 'Acente askıya alındı — oturumları kapatıldı')}>Askıya Al</button>}
                    </td>
                  </tr>
                ))}
                {!agencies.length && <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-400">Acente yok — "Yeni Acente" ile ekleyin.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'talepler' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="relative"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                <input className={cn(inp, 'w-72 pl-8')} placeholder="Talep ara (no/başlık/emtia)" value={rfqsQ} onChange={e => setRfqsQ(e.target.value)} /></div>
              <select className={cn(inp, 'w-44')} value={rfqsStatus} onChange={e => setRfqsStatus(e.target.value)}>
                <option value="">Tüm durumlar</option>
                {Object.entries(RFQ_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => setShowRfqForm(true)}><Plus className="h-4 w-4" /> Yeni Sigorta Talebi</button>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase text-slate-500">
                <th className="px-3 py-2">No</th><th className="px-3 py-2">Başlık / Emtia</th><th className="px-3 py-2">Rota</th><th className="px-3 py-2">Mal Bedeli</th><th className="px-3 py-2">Durum</th><th className="px-3 py-2">Acente/Teklif</th><th className="px-3 py-2"></th>
              </tr></thead>
              <tbody>
                {rfqs.map(r => (
                  <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono text-xs text-slate-600">{r.rfqNo}</td>
                    <td className="px-3 py-2"><span className="font-semibold text-slate-800">{r.title}</span><p className="text-xs text-slate-400">{r.commodity || ''}</p></td>
                    <td className="px-3 py-2 text-slate-600">{r.originPort || r.originCountry || '—'} → {r.destPort || r.destCountry || '—'}</td>
                    <td className="px-3 py-2 text-slate-600">{r.cargoValue ? amt(r.cargoValue, r.currency) : '—'}</td>
                    <td className="px-3 py-2"><span className={cn('rounded-full border px-2 py-0.5 text-xs font-semibold', rfqChipCls(r.status))}>{RFQ_STATUS_LABELS[r.status] || r.status}</span></td>
                    <td className="px-3 py-2 text-center text-slate-600">{r.agenciesCount} / <b>{r.quotesCount}</b></td>
                    <td className="px-3 py-2 text-right"><button className={cn(btn, 'border border-slate-300 bg-white hover:bg-slate-50')} onClick={() => void openDetail(r.id)}>Aç</button></td>
                  </tr>
                ))}
                {!rfqs.length && <tr><td colSpan={7} className="px-3 py-6 text-center text-slate-400">Talep yok.</td></tr>}
              </tbody>
            </table>
          </div>

          {detail && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="mb-3 flex items-start justify-between">
                <div>
                  <p className="font-mono text-xs text-slate-500">{detail.rfq.rfqNo} · {dt(detail.rfq.createdAt)}</p>
                  <h3 className="text-lg font-bold text-slate-900">{detail.rfq.title}</h3>
                </div>
                <button className={cn(btn, 'border border-slate-300')} onClick={() => setDetail(null)}><X className="h-4 w-4" /> Kapat</button>
              </div>
              <div className="grid gap-2 text-sm text-slate-700 md:grid-cols-3">
                <p><b>Emtia:</b> {detail.rfq.commodity || '—'}</p><p><b>GTİP/HS:</b> {detail.rfq.hsCode || '—'}</p><p><b>Taşıma:</b> {TRANSPORT_MODES.find(([k]) => k === detail.rfq.transportMode)?.[1] || detail.rfq.transportMode || '—'}</p>
                <p><b>Incoterms:</b> {detail.rfq.incoterms || '—'}</p><p><b>Çıkış:</b> {detail.rfq.originCountry || '—'} / {detail.rfq.originPort || '—'}</p><p><b>Varış:</b> {detail.rfq.destCountry || '—'} / {detail.rfq.destPort || '—'}</p>
                <p><b>Mal Bedeli:</b> {detail.rfq.cargoValue ? amt(detail.rfq.cargoValue, detail.rfq.currency) : '—'}</p><p><b>İstenen Limit:</b> {detail.rfq.requestedLimit ? amt(detail.rfq.requestedLimit, detail.rfq.currency) : '—'}</p><p><b>Ağırlık:</b> {detail.rfq.weightKg ? `${detail.rfq.weightKg.toLocaleString('tr-TR')} kg` : '—'}</p>
                <p><b>Ambalaj:</b> {detail.rfq.packingType || '—'}</p><p><b>Konteyner:</b> {detail.rfq.containerType || '—'}</p><p><b>Seyahat:</b> {detail.rfq.voyageStart || '—'} → {detail.rfq.voyageEnd || '—'}</p>
              </div>
              {detail.rfq.coverageRequested && <p className="mt-2 rounded-lg bg-blue-50 p-2 text-sm text-blue-900"><b>İstenen teminat:</b> {detail.rfq.coverageRequested}</p>}
              {detail.rfq.internalNotes && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-900"><b>İç not (acente göremez):</b> {detail.rfq.internalNotes}</p>}

              <div className="mt-4 flex flex-wrap gap-2">
                {detail.rfq.status === 'draft' && <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => setSendModal({ rfqId: detail.rfq.id, selected: detail.assignments.map(a => a.agencyId) })}><Send className="h-4 w-4" /> Acentelere Dağıt</button>}
                {['quoted', 'under_evaluation', 'sent', 'viewed', 'in_preparation'].includes(detail.rfq.status) && <button className={cn(btn, 'border border-amber-300 text-amber-800 hover:bg-amber-50')} onClick={() => act(async () => { await apiRequest(`/api/insurance/rfqs/${detail.rfq.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'under_evaluation' }) }); }, 'Değerlendirmeye alındı')}>Değerlendirmeye Al</button>}
                {['quoted', 'under_evaluation', 'awarded'].includes(detail.rfq.status) && <button className={cn(btn, 'border border-slate-300 text-slate-700 hover:bg-slate-50')} onClick={() => act(async () => { await apiRequest(`/api/insurance/rfqs/${detail.rfq.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'closed' }) }); }, 'Talep kapatıldı')}>Talebi Kapat</button>}
                {!['awarded', 'closed', 'cancelled'].includes(detail.rfq.status) && <button className={cn(btn, 'border border-red-200 text-red-700 hover:bg-red-50')} onClick={() => act(async () => { await apiRequest(`/api/insurance/rfqs/${detail.rfq.id}/cancel`, { method: 'POST', body: '{}' }); }, 'Talep iptal edildi')}>İptal</button>}
              </div>

              <h4 className="mt-5 mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-700"><Building2 className="h-4 w-4" /> Dağıtım ({detail.assignments.length})</h4>
              <div className="flex flex-wrap gap-2">
                {detail.assignments.map(a => (
                  <span key={a.id} className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs"><b>{a.agencyName}</b> · {a.statusLabel}</span>
                ))}
                {!detail.assignments.length && <p className="text-xs text-slate-400">Henüz acente atanmadı.</p>}
              </div>

              <h4 className="mt-5 mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-700"><Scale className="h-4 w-4" /> Teklif Karşılaştırması ({detail.quotes.length}) — seçim insan kararıdır, otomatik seçim yapılmaz</h4>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead><tr className="border-b border-slate-200 bg-slate-50 text-left uppercase text-slate-500">
                    <th className="px-2 py-1.5">Acente</th><th className="px-2 py-1.5">No/Rev</th><th className="px-2 py-1.5">Sigortacı</th><th className="px-2 py-1.5">Branş/Kloz</th>
                    <th className="px-2 py-1.5">Sigorta Bedeli</th><th className="px-2 py-1.5">Oran</th><th className="px-2 py-1.5">Net</th><th className="px-2 py-1.5">Vergi+Masraf</th><th className="px-2 py-1.5">Brüt Prim</th>
                    <th className="px-2 py-1.5">Muafiyet</th><th className="px-2 py-1.5">Geçerlilik</th><th className="px-2 py-1.5">Durum</th><th className="px-2 py-1.5"></th>
                  </tr></thead>
                  <tbody>
                    {detail.quotes.map(q => (
                      <tr key={q.id} className="border-b border-slate-100 align-top">
                        <td className="px-2 py-1.5 font-semibold">{q.agencyName}</td>
                        <td className="px-2 py-1.5 font-mono">{q.quoteNo}<br />R{q.revision}</td>
                        <td className="px-2 py-1.5">{q.insurerCompany}</td>
                        <td className="px-2 py-1.5">{branchLabel(q.branch)}<br />{q.iccClause ? ICC_CLAUSES.find(([k]) => k === q.iccClause)?.[1] : ''}</td>
                        <td className="px-2 py-1.5">{amt(q.insuredValue, q.currency)}</td>
                        <td className="px-2 py-1.5">%{q.premiumRatePct}<br /><span className="text-slate-400">{q.rateSource}</span></td>
                        <td className="px-2 py-1.5">{amt(q.netPremium, q.currency)}</td>
                        <td className="px-2 py-1.5">{amt((q.taxAmount || 0) + (q.chargesAmount || 0), q.currency)}</td>
                        <td className="px-2 py-1.5 font-bold">{amt(q.grossPremium, q.currency)}</td>
                        <td className="px-2 py-1.5">{amt(q.deductible, q.currency)}</td>
                        <td className="px-2 py-1.5">{q.validUntil}</td>
                        <td className="px-2 py-1.5"><span className={cn('rounded-full border px-2 py-0.5 font-semibold', qChipCls(q.status))}>{QUOTE_STATUS_LABELS[q.status] || q.status}</span></td>
                        <td className="px-2 py-1.5">
                          {q.status === 'submitted' && (
                            <div className="flex flex-col gap-1">
                              <button className={cn(btn, 'bg-emerald-600 text-white hover:bg-emerald-500')} onClick={() => act(async () => { await apiRequest(`/api/insurance/quotes/${q.id}/select`, { method: 'POST', body: '{}' }); }, 'Teklif seçildi — diğerleri "Seçilmedi" oldu')}><BadgeCheck className="h-3.5 w-3.5" /> Seç</button>
                              <button className={cn(btn, 'border border-amber-300 text-amber-800 hover:bg-amber-50')} onClick={() => { const note = window.prompt('Revizyon gerekçesi (acente görür):'); if (note) void act(async () => { await apiRequest(`/api/insurance/quotes/${q.id}/revise-request`, { method: 'POST', body: JSON.stringify({ note }) }); }, 'Revizyon istendi'); }}>Revizyon İste</button>
                              <button className={cn(btn, 'border border-red-200 text-red-700 hover:bg-red-50')} onClick={() => act(async () => { await apiRequest(`/api/insurance/quotes/${q.id}/reject`, { method: 'POST', body: '{}' }); }, 'Teklif reddedildi')}>Reddet</button>
                            </div>
                          )}
                          {q.status === 'selected' && (
                            <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => setPolicyModal({ quote: q, startDate: new Date().toISOString().slice(0, 10), endDate: '' })}><ScrollText className="h-3.5 w-3.5" /> Poliçe Aç</button>
                          )}
                        </td>
                      </tr>
                    ))}
                    {!detail.quotes.length && <tr><td colSpan={13} className="px-2 py-4 text-center text-slate-400">Teklif yok.</td></tr>}
                  </tbody>
                </table>
              </div>
              {detail.quotes.some(q => q.coverages?.length) && (
                <div className="mt-3 space-y-2">
                  {detail.quotes.filter(q => q.coverages?.length).map(q => (
                    <div key={q.id} className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                      <p className="text-xs font-bold text-slate-700">{q.agencyName} — Teminatlar ({q.coverages!.length})</p>
                      {q.coverages!.map((c, i) => <p key={i} className="text-xs text-slate-600">• <b>{c.name}</b>{c.coverageLimit ? ` · limit ${amt(c.coverageLimit, q.currency)}` : ''}{c.deductible ? ` · muafiyet ${amt(c.deductible, q.currency)}` : ''}{c.description ? ` — ${c.description}` : ''}{c.specialTerms ? ` [${c.specialTerms}]` : ''}</p>)}
                    </div>
                  ))}
                </div>
              )}

              <h4 className="mt-5 mb-2 text-sm font-bold text-slate-700">Mesajlar</h4>
              <div className="space-y-1.5">
                {detail.messages.map(m => (
                  <p key={m.id} className={cn('rounded-lg px-3 py-1.5 text-xs', m.authorSide === 'internal' && !m.agencyId ? 'bg-amber-50 text-amber-900' : 'bg-slate-50 text-slate-700')}>
                    <b>{m.authorName}</b>{m.agencyId ? ' (acenteye)' : ' (iç not)'} · {dt(m.createdAt)} — {m.body}
                  </p>
                ))}
                {!detail.messages.length && <p className="text-xs text-slate-400">Mesaj yok.</p>}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                <textarea className={cn(inp, 'max-w-xl')} rows={2} placeholder="Mesaj (acenteye veya yalnız iç)" value={msgBody} onChange={e => setMsgBody(e.target.value)} />
                <select className={cn(inp, 'w-48')} value={msgAgencyId} onChange={e => setMsgAgencyId(e.target.value)}>
                  <option value="">— Yalnız iç not —</option>
                  {detail.assignments.map(a => <option key={a.agencyId} value={a.agencyId}>{a.agencyName}</option>)}
                </select>
                <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => act(async () => { await apiRequest(`/api/insurance/rfqs/${detail.rfq.id}/messages`, { method: 'POST', body: JSON.stringify({ body: msgBody, agencyId: msgAgencyId || undefined }) }); setMsgBody(''); }, 'Mesaj kaydedildi')}>Gönder</button>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'policeler' && (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase text-slate-500">
                <th className="px-3 py-2">Poliçe No</th><th className="px-3 py-2">Acente</th><th className="px-3 py-2">Sigortacı / Branş</th><th className="px-3 py-2">Sigorta Bedeli</th><th className="px-3 py-2">Brüt Prim</th><th className="px-3 py-2">Vade</th><th className="px-3 py-2">Durum</th><th className="px-3 py-2"></th>
              </tr></thead>
              <tbody>
                {policies.map(p => (
                  <tr key={p.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono text-xs">{p.policyNo}<p className="text-slate-400">{p.rfqNo}</p></td>
                    <td className="px-3 py-2">{p.agencyName}</td>
                    <td className="px-3 py-2">{p.insurerCompany}<p className="text-xs text-slate-400">{branchLabel(p.branch)}</p></td>
                    <td className="px-3 py-2">{amt(p.insuredValue, p.currency)}</td>
                    <td className="px-3 py-2 font-bold">{amt(p.grossPremium, p.currency)}</td>
                    <td className="px-3 py-2 text-xs">{p.startDate} → {p.endDate}</td>
                    <td className="px-3 py-2"><span className={cn('rounded-full border px-2 py-0.5 text-xs font-semibold', pChipCls(p.status))}>{POLICY_STATUS_LABELS[p.status] || p.status}</span></td>
                    <td className="px-3 py-2 text-right"><button className={cn(btn, 'border border-slate-300 bg-white hover:bg-slate-50')} onClick={() => void openPolicy(p.id)}>Aç</button></td>
                  </tr>
                ))}
                {!policies.length && <tr><td colSpan={8} className="px-3 py-6 text-center text-slate-400">Poliçe yok — seçilen tekliften "Poliçe Aç" ile oluşturun.</td></tr>}
              </tbody>
            </table>
          </div>
          {policyDetail && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between">
                <div><p className="font-mono text-xs text-slate-500">{policyDetail.policyNo} · {policyDetail.rfqNo}</p><h3 className="text-lg font-bold">{policyDetail.insurerCompany} — {branchLabel(policyDetail.branch)}</h3></div>
                <button className={cn(btn, 'border border-slate-300')} onClick={() => setPolicyDetail(null)}><X className="h-4 w-4" /></button>
              </div>
              <div className="grid gap-1.5 text-sm md:grid-cols-3">
                <p><b>Acente:</b> {policyDetail.agencyName}</p><p><b>Sigorta Bedeli:</b> {amt(policyDetail.insuredValue, policyDetail.currency)}</p><p><b>Oran:</b> %{policyDetail.premiumRatePct} <span className="text-xs text-slate-400">({policyDetail.rateSource})</span></p>
                <p><b>Net:</b> {amt(policyDetail.netPremium, policyDetail.currency)}</p><p><b>Vergi+Masraf:</b> {amt((policyDetail.taxAmount || 0) + (policyDetail.chargesAmount || 0), policyDetail.currency)}</p><p><b>Brüt Prim:</b> {amt(policyDetail.grossPremium, policyDetail.currency)}</p>
                <p><b>Vade:</b> {policyDetail.startDate} → {policyDetail.endDate}</p><p><b>Durum:</b> {POLICY_STATUS_LABELS[policyDetail.status]}</p><p><b>Düzenleyen:</b> {policyDetail.issuedBy || '—'}</p>
              </div>
              {!!policyDetail.coverages?.length && <div className="mt-2 rounded-lg bg-slate-50 p-2"><p className="text-xs font-bold">Teminatlar</p>{policyDetail.coverages.map((c, i) => <p key={i} className="text-xs text-slate-600">• <b>{c.name}</b>{c.coverageLimit ? ` · ${amt(c.coverageLimit, policyDetail.currency)}` : ''}{c.deductible ? ` · muafiyet ${amt(c.deductible, policyDetail.currency)}` : ''}</p>)}</div>}
              <div className="mt-3 flex flex-wrap gap-2">
                {policyDetail.status === 'draft' && <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => act(async () => { await apiRequest(`/api/insurance/policies/${policyDetail.id}/issue`, { method: 'PATCH', body: '{}' }); setPolicyDetail(null); }, 'Poliçe düzenlendi')}>Düzenle (Issue)</button>}
                {policyDetail.status === 'issued' && <button className={cn(btn, 'bg-emerald-600 text-white hover:bg-emerald-500')} onClick={() => act(async () => { await apiRequest(`/api/insurance/policies/${policyDetail.id}/activate`, { method: 'PATCH', body: '{}' }); setPolicyDetail(null); }, 'Poliçe yürürlüğe girdi')}>Yürürlüğe Al</button>}
                {['draft', 'issued'].includes(policyDetail.status) && <button className={cn(btn, 'border border-red-200 text-red-700 hover:bg-red-50')} onClick={() => { const r = window.prompt('İptal gerekçesi:'); if (r !== null) void act(async () => { await apiRequest(`/api/insurance/policies/${policyDetail.id}/cancel`, { method: 'PATCH', body: JSON.stringify({ reason: r }) }); setPolicyDetail(null); }, 'Poliçe iptal edildi'); }}>İptal Et</button>}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'denetim' && (
        <div className={card}>
          <table className="w-full text-sm">
            <thead><tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500"><th className="px-3 py-2">Zaman</th><th className="px-3 py-2">Aksiyon</th><th className="px-3 py-2">Acente</th><th className="px-3 py-2">Kullanıcı</th><th className="px-3 py-2">Detay</th></tr></thead>
            <tbody>
              {auditRows.map(a => (
                <tr key={a.id} className="border-b border-slate-100">
                  <td className="px-3 py-1.5 font-mono text-xs text-slate-500">{dt(a.createdAt)}</td>
                  <td className="px-3 py-1.5 font-semibold text-slate-700">{a.action}</td>
                  <td className="px-3 py-1.5">{a.agencyName || '—'}</td><td className="px-3 py-1.5">{a.actor}</td>
                  <td className="px-3 py-1.5 font-mono text-[11px] text-slate-500">{JSON.stringify(a.payload).slice(0, 120)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── RFQ oluşturma formu ── */}
      {showRfqForm && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-6" onClick={() => setShowRfqForm(false)}>
          <div className="w-full max-w-3xl rounded-2xl bg-white p-5 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between"><h3 className="text-lg font-bold">Yeni Sigorta Talebi (RFQ — anonim, müşteri bilgisi içERMEZ)</h3><button onClick={() => setShowRfqForm(false)}><X className="h-5 w-5" /></button></div>
            <div className="grid gap-2.5 md:grid-cols-3">
              <label className="md:col-span-3 text-xs font-semibold text-slate-600">Başlık *<input className={cn(inp, 'mt-0.5')} value={rfqForm.title} onChange={e => setRfqForm({ ...rfqForm, title: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Emtia<input className={cn(inp, 'mt-0.5')} value={rfqForm.commodity} onChange={e => setRfqForm({ ...rfqForm, commodity: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">GTİP/HS<input className={cn(inp, 'mt-0.5')} value={rfqForm.hsCode} onChange={e => setRfqForm({ ...rfqForm, hsCode: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Taşıma Şekli<select className={cn(inp, 'mt-0.5')} value={rfqForm.transportMode} onChange={e => setRfqForm({ ...rfqForm, transportMode: e.target.value })}>{TRANSPORT_MODES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
              <label className="text-xs font-semibold text-slate-600">Incoterms 2020<select className={cn(inp, 'mt-0.5')} value={rfqForm.incoterms} onChange={e => setRfqForm({ ...rfqForm, incoterms: e.target.value })}><option value="">—</option>{INCOTERMS.map(x => <option key={x}>{x}</option>)}</select></label>
              <label className="text-xs font-semibold text-slate-600">Çıkış Ülkesi<input className={cn(inp, 'mt-0.5')} value={rfqForm.originCountry} onChange={e => setRfqForm({ ...rfqForm, originCountry: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Çıkış Limanı/Yeri<input className={cn(inp, 'mt-0.5')} value={rfqForm.originPort} onChange={e => setRfqForm({ ...rfqForm, originPort: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Varış Ülkesi<input className={cn(inp, 'mt-0.5')} value={rfqForm.destCountry} onChange={e => setRfqForm({ ...rfqForm, destCountry: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Varış Limanı/Yeri<input className={cn(inp, 'mt-0.5')} value={rfqForm.destPort} onChange={e => setRfqForm({ ...rfqForm, destPort: e.target.value })} /></label>
              <label className="md:col-span-3 text-xs font-semibold text-slate-600">Taşıma Rotası<input className={cn(inp, 'mt-0.5')} value={rfqForm.transitRoute} onChange={e => setRfqForm({ ...rfqForm, transitRoute: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Ambalaj Türü<input className={cn(inp, 'mt-0.5')} value={rfqForm.packingType} onChange={e => setRfqForm({ ...rfqForm, packingType: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Konteyner Türü<input className={cn(inp, 'mt-0.5')} value={rfqForm.containerType} onChange={e => setRfqForm({ ...rfqForm, containerType: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Ağırlık (kg)<input className={cn(inp, 'mt-0.5')} value={rfqForm.weightKg} onChange={e => setRfqForm({ ...rfqForm, weightKg: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Miktar<input className={cn(inp, 'mt-0.5')} value={rfqForm.quantity} onChange={e => setRfqForm({ ...rfqForm, quantity: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Birim<input className={cn(inp, 'mt-0.5')} value={rfqForm.unit} onChange={e => setRfqForm({ ...rfqForm, unit: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Mal Bedeli<input className={cn(inp, 'mt-0.5')} value={rfqForm.cargoValue} onChange={e => setRfqForm({ ...rfqForm, cargoValue: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Para Birimi<select className={cn(inp, 'mt-0.5')} value={rfqForm.currency} onChange={e => setRfqForm({ ...rfqForm, currency: e.target.value })}>{CURRENCIES.map(x => <option key={x}>{x}</option>)}</select></label>
              <label className="text-xs font-semibold text-slate-600">İstenen Sigorta Limiti<input className={cn(inp, 'mt-0.5')} value={rfqForm.requestedLimit} onChange={e => setRfqForm({ ...rfqForm, requestedLimit: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Sevkiyat Başlangıcı<input type="date" className={cn(inp, 'mt-0.5')} value={rfqForm.voyageStart} onChange={e => setRfqForm({ ...rfqForm, voyageStart: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Tahmini Teslim<input type="date" className={cn(inp, 'mt-0.5')} value={rfqForm.voyageEnd} onChange={e => setRfqForm({ ...rfqForm, voyageEnd: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Öncelik<select className={cn(inp, 'mt-0.5')} value={rfqForm.priority} onChange={e => setRfqForm({ ...rfqForm, priority: e.target.value })}><option value="low">Düşük</option><option value="normal">Normal</option><option value="high">Yüksek</option><option value="urgent">Acil</option></select></label>
              <label className="md:col-span-3 text-xs font-semibold text-slate-600">İstenen Teminat Kapsamı (ICC A/B/C + ek teminatlar)<textarea className={cn(inp, 'mt-0.5')} rows={2} value={rfqForm.coverageRequested} onChange={e => setRfqForm({ ...rfqForm, coverageRequested: e.target.value })} /></label>
              <label className="md:col-span-3 text-xs font-semibold text-slate-600">Özel Riskler / Ek Açıklamalar (acente görür)<textarea className={cn(inp, 'mt-0.5')} rows={2} value={rfqForm.specialNotes} onChange={e => setRfqForm({ ...rfqForm, specialNotes: e.target.value })} /></label>
              <label className="md:col-span-3 text-xs font-semibold text-slate-600">EXIMERA İç Notu (acente ASLA görmez)<textarea className={cn(inp, 'mt-0.5 bg-amber-50')} rows={2} value={rfqForm.internalNotes} onChange={e => setRfqForm({ ...rfqForm, internalNotes: e.target.value })} /></label>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button className={cn(btn, 'border border-slate-300')} onClick={() => setShowRfqForm(false)}>Vazgeç</button>
              <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={createRfq}>Oluştur</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Acente dağıtım modalı ── */}
      {sendModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6" onClick={() => setSendModal(null)}>
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl" onClick={e => e.stopPropagation()}>
            <h3 className="mb-3 text-lg font-bold">Acentelere Dağıt (paralel RFQ)</h3>
            <div className="max-h-72 space-y-1.5 overflow-y-auto">
              {agencies.filter(a => a.status === 'approved' && a.active).map(a => (
                <label key={a.id} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm">
                  <input type="checkbox" checked={sendModal.selected.includes(a.id)} onChange={e => setSendModal(s => s && ({ ...s, selected: e.target.checked ? [...s.selected, a.id] : s.selected.filter(x => x !== a.id) }))} />
                  <span><b>{a.name}</b> <span className="text-slate-400">{a.country || ''}</span></span>
                </label>
              ))}
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button className={cn(btn, 'border border-slate-300')} onClick={() => setSendModal(null)}>Vazgeç</button>
              <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => act(async () => { const r = await apiRequest(`/api/insurance/rfqs/${sendModal.rfqId}/send`, { method: 'POST', body: JSON.stringify({ agencyIds: sendModal.selected }) }) as { sent: number }; setSendModal(null); notify('ok', `${r.sent} acenteye dağıtıldı`); }, 'Dağıtım tamamlandı')}>Dağıt</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Yeni acente modalı ── */}
      {showAgencyForm && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-6" onClick={() => setShowAgencyForm(false)}>
          <div className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between"><h3 className="text-lg font-bold">Yeni Sigorta Acentesi</h3><button onClick={() => setShowAgencyForm(false)}><X className="h-5 w-5" /></button></div>
            <div className="grid gap-2.5 md:grid-cols-2">
              {([['name', 'Ticari Unvan *'], ['code', 'Acente Kodu'], ['legalName', 'Marka Adı'], ['country', 'Ülke'], ['city', 'Şehir'], ['taxId', 'Vergi Numarası'], ['email', 'Kurumsal E-posta'], ['phone', 'Telefon'], ['contactPerson', 'Yetkili Kişi'], ['website', 'Web Sitesi']] as [keyof typeof agencyForm, string][]).map(([k, l]) => (
                <label key={k} className="text-xs font-semibold text-slate-600">{l}<input className={cn(inp, 'mt-0.5')} value={String(agencyForm[k] || '')} onChange={e => setAgencyForm({ ...agencyForm, [k]: e.target.value })} /></label>
              ))}
              <label className="md:col-span-2 text-xs font-semibold text-slate-600">Adres<textarea className={cn(inp, 'mt-0.5')} rows={2} value={agencyForm.address} onChange={e => setAgencyForm({ ...agencyForm, address: e.target.value })} /></label>
              <label className="md:col-span-2 text-xs font-semibold text-slate-600">İç Not (acente göremez)<textarea className={cn(inp, 'mt-0.5 bg-amber-50')} rows={2} value={agencyForm.notes} onChange={e => setAgencyForm({ ...agencyForm, notes: e.target.value })} /></label>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button className={cn(btn, 'border border-slate-300')} onClick={() => setShowAgencyForm(false)}>Vazgeç</button>
              <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={createAgency}>Kaydet (onaylı)</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Acente detay + kullanıcı modalı ── */}
      {agencyDetail && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-6" onClick={() => setAgencyDetail(null)}>
          <div className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <div><h3 className="text-lg font-bold">{agencyDetail.agency.name}</h3><p className="text-xs text-slate-500">{agencyDetail.agency.country || ''} / {agencyDetail.agency.city || ''} · {AGENCY_STATUS_LABELS[agencyDetail.agency.status]}</p></div>
              <button onClick={() => setAgencyDetail(null)}><X className="h-5 w-5" /></button>
            </div>
            <div className="grid gap-2 text-sm md:grid-cols-2">
              <p><b>Unvan:</b> {agencyDetail.agency.legalName || '—'}</p><p><b>Vergi No:</b> {agencyDetail.agency.taxId || '—'}</p>
              <p><b>E-posta:</b> {agencyDetail.agency.email || '—'}</p><p><b>Telefon:</b> {agencyDetail.agency.phone || '—'}</p>
              <p><b>Yetkili:</b> {agencyDetail.agency.contactPerson || '—'}</p><p><b>Web:</b> {agencyDetail.agency.website || '—'}</p>
            </div>
            {agencyDetail.agency.notes && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-900"><b>İç not:</b> {agencyDetail.agency.notes}</p>}
            <div className="mt-3 flex gap-2">
              <button className={cn(btn, 'border border-slate-300')} onClick={() => setShowUserForm(true)}><Users className="h-4 w-4" /> Kullanıcı Ekle</button>
              <button className={cn(btn, 'border border-amber-300 text-amber-800')} onClick={() => act(async () => { await apiRequest(`/api/insurance/agencies/${agencyDetail.agency.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'additional_info' }) }); await openAgency(agencyDetail.agency.id); }, 'Ek bilgi bekleniyor durumuna alındı')}>Ek Bilgi İste</button>
            </div>
            <h4 className="mt-4 mb-1 text-sm font-bold text-slate-700">Portal Kullanıcıları</h4>
            <table className="w-full text-sm">
              <tbody>
                {agencyDetail.users.map(u => (
                  <tr key={u.id} className="border-b border-slate-100">
                    <td className="py-1.5 font-mono">{u.username}</td><td className="py-1.5">{u.roleLabel}</td>
                    <td className="py-1.5">{u.active ? <span className="text-emerald-600">aktif</span> : <span className="text-red-600">pasif</span>}</td>
                    <td className="py-1.5 text-right">
                      <button className={cn(btn, 'border border-slate-300')} onClick={() => { const pw = window.prompt(`${u.username} için yeni parola (min 8):`); if (pw) void act(async () => { await apiRequest(`/api/insurance/agencies/${agencyDetail.agency.id}/users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ password: pw }) }); await openAgency(agencyDetail.agency.id); }, 'Parola güncellendi — oturumlar kapatıldı'); }}><KeyRound className="h-3.5 w-3.5" /></button>
                      <button className={cn(btn, u.active ? 'border border-red-200 text-red-700' : 'border border-emerald-300 text-emerald-700')} onClick={() => act(async () => { await apiRequest(`/api/insurance/agencies/${agencyDetail.agency.id}/users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ active: !u.active }) }); await openAgency(agencyDetail.agency.id); }, u.active ? 'Kullanıcı pasifleştirildi' : 'Kullanıcı aktif edildi')}>{u.active ? 'Pasifleştir' : 'Aktifleştir'}</button>
                    </td>
                  </tr>
                ))}
                {!agencyDetail.users.length && <tr><td className="py-3 text-center text-slate-400">Kullanıcı yok.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showUserForm && agencyDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6" onClick={() => setShowUserForm(false)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl" onClick={e => e.stopPropagation()}>
            <h3 className="mb-3 text-lg font-bold">Yeni Portal Kullanıcısı</h3>
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-slate-600">Kullanıcı Adı *<input className={cn(inp, 'mt-0.5')} value={userForm.username} onChange={e => setUserForm({ ...userForm, username: e.target.value })} /></label>
              <label className="block text-xs font-semibold text-slate-600">Parola * (min 8)<input type="password" className={cn(inp, 'mt-0.5')} value={userForm.password} onChange={e => setUserForm({ ...userForm, password: e.target.value })} /></label>
              <label className="block text-xs font-semibold text-slate-600">Rol<select className={cn(inp, 'mt-0.5')} value={userForm.role} onChange={e => setUserForm({ ...userForm, role: e.target.value })}>{INS_ROLES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
              <label className="block text-xs font-semibold text-slate-600">E-posta<input className={cn(inp, 'mt-0.5')} value={userForm.email} onChange={e => setUserForm({ ...userForm, email: e.target.value })} /></label>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button className={cn(btn, 'border border-slate-300')} onClick={() => setShowUserForm(false)}>Vazgeç</button>
              <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={createUser}>Oluştur</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Poliçe açma modalı ── */}
      {policyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6" onClick={() => setPolicyModal(null)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl" onClick={e => e.stopPropagation()}>
            <h3 className="mb-1 text-lg font-bold">Seçilen Tekliften Poliçe Aç</h3>
            <p className="mb-3 text-xs text-slate-500">{policyModal.quote.quoteNo} · {policyModal.quote.agencyName} · {policyModal.quote.insurerCompany} · brüt prim {amt(policyModal.quote.grossPremium, policyModal.quote.currency)}</p>
            <label className="block text-xs font-semibold text-slate-600">Başlangıç Tarihi *<input type="date" className={cn(inp, 'mt-0.5')} value={policyModal.startDate} onChange={e => setPolicyModal({ ...policyModal, startDate: e.target.value })} /></label>
            <label className="mt-2 block text-xs font-semibold text-slate-600">Bitiş Tarihi *<input type="date" className={cn(inp, 'mt-0.5')} value={policyModal.endDate} onChange={e => setPolicyModal({ ...policyModal, endDate: e.target.value })} /></label>
            <div className="mt-4 flex justify-end gap-2">
              <button className={cn(btn, 'border border-slate-300')} onClick={() => setPolicyModal(null)}>Vazgeç</button>
              <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => act(async () => { await apiRequest('/api/insurance/policies', { method: 'POST', body: JSON.stringify({ quoteId: policyModal.quote.id, startDate: policyModal.startDate, endDate: policyModal.endDate }) }); setPolicyModal(null); setTab('policeler'); }, 'Poliçe taslağı açıldı — Poliçeler sekmesinden düzenleyin')}>Poliçe Aç (Taslak)</button>
            </div>
          </div>
        </div>
      )}
      {tab === 'ozet' && !dash && <div className={card}><p className="text-sm text-slate-400">Yükleniyor…</p></div>}
    </div>
  );
}
