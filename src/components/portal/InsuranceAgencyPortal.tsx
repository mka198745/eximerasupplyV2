/**
 * EXIMERA Sigorta Acenteleri Portalı — Acente yüzü (v49, S1)
 *
 * /sigortaacentesi rotasında çalışır; birleşik giriş (/giris) ins_agency_* rollerini
 * portal-resolve ile buraya yönlenir. Oturum altyapısı paylaşıktır (/api/storage/login).
 * Veri uçları /api/insurance/portal/* — acente izolasyonu backend'de zorlanır;
 * EXIMERA iç notları ve başka acentelerin teklifleri bu yüzeyde ASLA görünmez.
 * S1 kapsamı: Dashboard · Sigorta Taleplerim (kabul/reddet/ek bilgi + Teklif Hazırla/
 * Revize) · Tekliflerim · Poliçelerim. Onboarding/KYB, hasar, finans, asistan S2+ fazları.
 */
import { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck, Gauge, FileText, ScrollText, LogOut, Menu, X, Plus, Check,
  Send, Landmark, XCircle, HelpCircle, History,
} from 'lucide-react';
import { apiRequest, setStoredAuthToken, clearStoredAuthToken } from '../../utils/databaseState';
import { cn } from '../../utils/cn';

interface InsMe { user: { id: string; username: string; role: string; roleLabel: string }; internal: boolean; agencyId: string | null; agencyName?: string }
interface QuoteSummary { id: string; quoteNo: string; revision: number; status: string; insurerCompany: string; branch: string; iccClause: string | null; insuredValue: number | null; currency: string; premiumRateBp: number; premiumRatePct: number; netPremium: number | null; taxAmount: number | null; chargesAmount: number | null; grossPremium: number | null; deductible: number | null; coverageLimit: number | null; validUntil: string; createdAt?: string; rfqNo?: string; rfqTitle?: string }
interface RfqRow { id: string; rfqNo: string; title: string; commodity: string | null; transportMode: string | null; incoterms: string | null; originCountry: string | null; originPort: string | null; destCountry: string | null; destPort: string | null; transitRoute: string | null; cargoValue: number | null; currency: string; coverageRequested: string | null; requestedLimit: number | null; voyageStart: string | null; voyageEnd: string | null; specialNotes: string | null; status: string; priority: string; createdAt: string; myStatus: string; myStatusLabel: string; assignedAt?: string; myQuote?: QuoteSummary | null }
interface RfqDetail { rfq: RfqRow & { productDesc: string | null; hsCode: string | null; packingType: string | null; containerType: string | null; quantity: number | null; unit: string | null; weightKg: number | null }; myQuote: (QuoteSummary & { rateSource: string; taxBp: number; paymentTerms: string | null; underwritingNotes: string | null; coverages?: CoverageRow[] }) | null; myQuoteHistory: { id: string; quoteNo: string; revision: number; status: string; statusLabel: string; grossPremium: number | null; currency: string; createdAt: string }[]; messages: { id: string; authorSide: string; authorName: string; body: string; createdAt: string }[] }
interface CoverageRow { name: string; description?: string | null; coverageLimit: number | null; deductible: number | null; specialTerms?: string | null }
interface PolicyRow { id: string; policyNo: string; rfqNo: string; insurerCompany: string; branch: string; iccClause: string | null; insuredValue: number | null; currency: string; premiumRateBp: number; netPremium: number | null; taxAmount: number | null; chargesAmount: number | null; grossPremium: number | null; deductible: number | null; coverageLimit: number | null; startDate: string; endDate: string; status: string; issuedAt: string | null; createdAt: string }
interface Overview { stats: { openAssignments: number; myQuotes: number; mySelected: number; myPolicies: number }; openRfqs: RfqRow[] }

const BRANCHES: [string, string][] = [
  ['cargo_commodity', 'Nakliyat Emtia Sigortası'], ['marine_cargo', 'Marine Cargo Insurance'], ['icc_a', 'Institute Cargo Clauses A'], ['icc_b', 'Institute Cargo Clauses B'], ['icc_c', 'Institute Cargo Clauses C'],
  ['war_risks', 'War Risks'], ['strikes_risks', 'Strikes Risks'], ['project_cargo', 'Project Cargo Insurance'], ['heavy_lift', 'Heavy Lift Cargo Insurance'], ['break_bulk', 'Break Bulk Cargo Insurance'],
  ['container_cargo', 'Container Cargo Insurance'], ['reefer_cargo', 'Reefer Cargo Insurance'], ['inland_transit', 'Inland Transit Insurance'], ['w2w_cover', 'Warehouse to Warehouse Cover'], ['warehouse', 'Warehouse Insurance'],
  ['depot', 'Depo ve Antrepo Sigortası'], ['machine_transport', 'Makine ve Ekipman Taşıma'], ['car_er', 'İnşaat ve Montaj Riskleri'], ['stock_throughput', 'Stock Throughput Insurance'], ['other_commercial', 'Diğer Ticari Emtia'],
];
const ICC_CLAUSES: [string, string][] = [['icc_a', 'ICC (A) — Tüm Riskler'], ['icc_b', 'ICC (B)'], ['icc_c', 'ICC (C)'], ['war', 'Institute War Clauses'], ['strikes', 'Institute Strikes Clauses'], ['other', 'Diğer / Özel Kloz']];
const TRANSPORT_LABELS: Record<string, string> = { sea: 'Denizyolu', air: 'Havayolu', road: 'Karayolu', rail: 'Demiryolu', multimodal: 'Multimodal' };
const RFQ_STATUS_LABELS: Record<string, string> = { sent: 'Gönderildi', viewed: 'Görüntülendi', in_preparation: 'Teklif Hazırlanıyor', quoted: 'Teklif Verildi', under_evaluation: 'Değerlendiriliyor', awarded: 'Seçim Yapıldı', closed: 'Kapandı', cancelled: 'İptal Edildi', expired: 'Süresi Doldu' };
const QUOTE_STATUS_LABELS: Record<string, string> = { submitted: 'Gönderildi', revision_requested: 'Revizyon İstendi', selected: 'Seçildi', not_selected: 'Seçilmedi', expired: 'Süresi Doldu' };
const POLICY_STATUS_LABELS: Record<string, string> = { issued: 'Düzenlendi', active: 'Yürürlükte', cancelled: 'İptal Edildi' };
const CAN_QUOTE_ROLES = new Set(['ins_agency_owner', 'ins_agency_admin', 'ins_agency_specialist']);

const branchLabel = (k: string | null | undefined) => BRANCHES.find(([x]) => x === k)?.[1] || k || '—';
const iccLabel = (k: string | null | undefined) => ICC_CLAUSES.find(([x]) => x === k)?.[1] || k || '—';
const amt = (n: number | null | undefined, cur?: string | null) => n === null || n === undefined ? '—' : `${Number(n).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${cur || ''}`;
const dt = (s: string | null | undefined) => !s ? '—' : new Date(s).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' });
const qChipCls = (st: string) => st === 'selected' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : st === 'not_selected' ? 'bg-red-50 text-red-700 border-red-200' : st === 'revision_requested' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-blue-50 text-blue-700 border-blue-200';
const pChipCls = (st: string) => st === 'active' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : st === 'issued' ? 'bg-blue-50 text-blue-700 border-blue-200' : st === 'cancelled' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-slate-100 text-slate-600 border-slate-200';

const emptyCov = (): CoverageRow => ({ name: '', description: '', coverageLimit: null, deductible: null, specialTerms: '' });
const emptyQuoteForm = () => ({
  insurerCompany: '', branch: 'marine_cargo', iccClause: '', insuredValue: '',
  premiumRatePct: '', taxRatePct: '0', chargesAmount: '', deductible: '', coverageLimit: '',
  rateSource: '', paymentTerms: '', underwritingNotes: '', validUntil: '',
  coverages: [] as CoverageRow[],
});

export function InsuranceAgencyPortal() {
  const [me, setMe] = useState<InsMe | null>(null);
  const [booted, setBooted] = useState(false);
  const [tab, setTab] = useState<'ozet' | 'talepler' | 'teklifler' | 'policeler'>('ozet');
  const [flash, setFlash] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const notify = (kind: 'ok' | 'err', text: string) => { setFlash({ kind, text }); window.setTimeout(() => setFlash(null), 4200); };

  /* ── Giriş ── */
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    void (async () => {
      try { const r = await apiRequest('/api/insurance/me'); setMe(r as InsMe); }
      catch { setMe(null); }
      finally { setBooted(true); }
    })();
  }, []);

  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginBusy(true); setLoginError('');
    try {
      const data = await apiRequest('/api/storage/login', { method: 'POST', body: JSON.stringify({ username: username.trim(), password }) }) as Record<string, unknown>;
      if (typeof data.token === 'string') setStoredAuthToken(data.token);
      const m = await apiRequest('/api/insurance/me') as InsMe;
      setMe(m);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Giriş başarısız.');
    } finally { setLoginBusy(false); }
  };
  const logout = async () => {
    try { await apiRequest('/api/storage/logout', { method: 'POST', body: '{}' }); } catch { /* yoksay */ }
    clearStoredAuthToken(); setMe(null);
  };

  /* ── Veri ── */
  const [overview, setOverview] = useState<Overview | null>(null);
  const [rfqs, setRfqs] = useState<RfqRow[]>([]);
  const [quotes, setQuotes] = useState<QuoteSummary[]>([]);
  const [policies, setPolicies] = useState<PolicyRow[]>([]);
  const [detail, setDetail] = useState<RfqDetail | null>(null);
  const [msgDraft, setMsgDraft] = useState('');

  const load = useCallback(async () => {
    try {
      const o = await apiRequest('/api/insurance/portal/overview'); setOverview(o as Overview);
      const r = await apiRequest('/api/insurance/portal/rfqs?pageSize=50'); setRfqs((r as { rfqs: RfqRow[] }).rfqs || []);
      const q = await apiRequest('/api/insurance/portal/quotes?pageSize=50'); setQuotes((q as { quotes: QuoteSummary[] }).quotes || []);
      const p = await apiRequest('/api/insurance/portal/policies?pageSize=50'); setPolicies((p as { policies: PolicyRow[] }).policies || []);
    } catch (e) { notify('err', e instanceof Error ? e.message : 'Yükleme hatası'); }
  }, []);
  useEffect(() => { if (me && !me.internal) void load(); }, [me, load]);

  const openDetail = async (id: string) => {
    try { setDetail(await apiRequest(`/api/insurance/portal/rfqs/${id}`) as RfqDetail); setMsgDraft(''); }
    catch (e) { notify('err', e instanceof Error ? e.message : 'Detay hatası'); }
  };

  const act = async (fn: () => Promise<unknown>, okText: string) => {
    try { await fn(); notify('ok', okText); await load(); if (detail) await openDetail(detail.rfq.id); }
    catch (e) { notify('err', e instanceof Error ? e.message : 'İşlem hatası'); }
  };

  /* ── Teklif formu ── */
  const [quoteForm, setQuoteForm] = useState(emptyQuoteForm());
  const [quoteTarget, setQuoteTarget] = useState<{ rfqId: string; rfqNo: string; reviseQuoteId?: string; reviseNo?: string } | null>(null);
  const startQuote = (r: RfqRow) => {
    setQuoteForm({
      ...emptyQuoteForm(),
      insuredValue: r.myQuote ? String(r.myQuote.insuredValue ?? '') : (r.cargoValue ? String(r.cargoValue) : ''),
      branch: r.coverageRequested?.toLowerCase().includes('war') ? 'war_risks' : 'marine_cargo',
    });
    setQuoteTarget({ rfqId: r.id, rfqNo: r.rfqNo });
    setTab('talepler');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const startRevise = (q: QuoteSummary) => {
    setQuoteForm({
      ...emptyQuoteForm(),
      insurerCompany: q.insurerCompany, branch: q.branch, iccClause: q.iccClause || '',
      insuredValue: q.insuredValue ? String(q.insuredValue) : '',
      premiumRatePct: String(q.premiumRatePct ?? ''), chargesAmount: q.chargesAmount ? String(q.chargesAmount) : '',
      deductible: q.deductible ? String(q.deductible) : '', coverageLimit: q.coverageLimit ? String(q.coverageLimit) : '',
      validUntil: q.validUntil || '',
    });
    setQuoteTarget({ rfqId: (q as unknown as { rfqId?: string }).rfqId || '', rfqNo: q.rfqNo || '', reviseQuoteId: q.id, reviseNo: q.quoteNo });
    setTab('teklifler');
  };
  const bp = (pct: string): number | null => {
    const n = Number(pct);
    if (!Number.isFinite(n) || pct === '') return null;
    return Math.round(n * 100);
  };
  const submitQuote = () => act(async () => {
    const f = quoteForm;
    const body = {
      insurerCompany: f.insurerCompany, branch: f.branch, iccClause: f.iccClause || undefined,
      insuredValue: f.insuredValue, currency: detail?.rfq.currency,
      premiumRateBp: bp(f.premiumRatePct), taxBp: bp(f.taxRatePct) ?? 0,
      chargesAmount: f.chargesAmount || undefined, deductible: f.deductible || undefined,
      coverageLimit: f.coverageLimit || undefined,
      rateSource: f.rateSource, paymentTerms: f.paymentTerms || undefined,
      underwritingNotes: f.underwritingNotes || undefined, validUntil: f.validUntil,
      coverages: f.coverages.filter(c => c.name.trim()).map(c => ({ name: c.name, description: c.description || undefined, coverageLimit: c.coverageLimit ?? undefined, deductible: c.deductible ?? undefined, specialTerms: c.specialTerms || undefined })),
    };
    if (quoteTarget?.reviseQuoteId) {
      await apiRequest(`/api/insurance/portal/quotes/${quoteTarget.reviseQuoteId}/revise`, { method: 'POST', body: JSON.stringify(body) });
    } else {
      await apiRequest(`/api/insurance/portal/rfqs/${quoteTarget?.rfqId}/quote`, { method: 'POST', body: JSON.stringify(body) });
    }
    setQuoteTarget(null); setQuoteForm(emptyQuoteForm());
  }, 'Teklif kaydedildi ve gönderildi — hesaplanan primler izlenebilir saklanır');

  if (!booted) return <div className="flex min-h-screen items-center justify-center bg-slate-100"><p className="text-slate-500">Yükleniyor…</p></div>;

  if (!me || me.internal) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#0B1F3A] via-[#122b52] to-[#0E7C7B]/40 px-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-6 text-center shadow-xl">
          <ShieldCheck className="mx-auto h-10 w-10 text-blue-700" />
          <h1 className="mt-2 text-xl font-bold text-slate-900">Sigorta Acenteleri Portalı</h1>
          <p className="mt-1 text-sm text-slate-500">{me?.internal ? 'Bu yüzey sigorta acenteleri içindir. EXIMERA iç birimi admin panelindeki "Sigorta Acentesi" bölümünden yönetir.' : 'Bu portala erişim için Sigorta Acentesi hesabınızla Portal Giriş bölümünden oturum açın.'}</p>
          <a href="/giris" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-bold text-white hover:bg-blue-600">Portal Giriş</a>
          {me?.internal && <button className="mt-3 block w-full text-xs text-slate-400 hover:underline" onClick={logout}>Oturumu kapat</button>}
        </div>
      </div>
    );
  }

  const canQuote = CAN_QUOTE_ROLES.has(me.user.role);
  const inp = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none';
  const btn = 'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold';
  const card = 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm';

  /* ── Teklif formu (oluştur + revize ortak) ── */
  const quoteFormNode = quoteTarget && (
    <div className={cn(card, 'border-blue-200 bg-blue-50/40')}>
      <div className="flex items-start justify-between">
        <h3 className="flex items-center gap-2 font-bold text-slate-900"><FileText className="h-5 w-5 text-blue-700" /> {quoteTarget.reviseQuoteId ? `Teklif Revizyonu — ${quoteTarget.reviseNo}` : `Teklif Hazırla — ${quoteTarget.rfqNo}`}</h3>
        <button onClick={() => setQuoteTarget(null)}><X className="h-5 w-5 text-slate-400" /></button>
      </div>
      <p className="mt-1 text-xs text-slate-500">Prim oranı ve kaynak bilgisi acente beyanıdır; sistem oranı/teminatı uydurmaz. Net/vergi/brüt prim beyanınızdan deterministik hesaplanır ve izlenebilir saklanır.</p>
      <div className="mt-3 grid gap-2.5 md:grid-cols-3">
        <label className="text-xs font-semibold text-slate-600 md:col-span-2">Sigorta Şirketi *<input className={cn(inp, 'mt-0.5')} value={quoteForm.insurerCompany} onChange={e => setQuoteForm({ ...quoteForm, insurerCompany: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Sigorta Branşı *<select className={cn(inp, 'mt-0.5')} value={quoteForm.branch} onChange={e => setQuoteForm({ ...quoteForm, branch: e.target.value })}>{BRANCHES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600">ICC Klozu<select className={cn(inp, 'mt-0.5')} value={quoteForm.iccClause} onChange={e => setQuoteForm({ ...quoteForm, iccClause: e.target.value })}><option value="">—</option>{ICC_CLAUSES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600">Sigorta Bedeli ({detail?.rfq.currency || 'USD'}) *<input className={cn(inp, 'mt-0.5')} value={quoteForm.insuredValue} onChange={e => setQuoteForm({ ...quoteForm, insuredValue: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Prim Oranı (%) * — 0,25 = %0,25<input className={cn(inp, 'mt-0.5')} value={quoteForm.premiumRatePct} onChange={e => setQuoteForm({ ...quoteForm, premiumRatePct: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600 md:col-span-3">Oran Kaynağı * (izlenebilirlik: sigorta şirketi teyidi, anlaşma, tarife…)<textarea className={cn(inp, 'mt-0.5')} rows={2} value={quoteForm.rateSource} onChange={e => setQuoteForm({ ...quoteForm, rateSource: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Vergi/Harç Oranı (%)<input className={cn(inp, 'mt-0.5')} value={quoteForm.taxRatePct} onChange={e => setQuoteForm({ ...quoteForm, taxRatePct: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Ek Masraflar<input className={cn(inp, 'mt-0.5')} value={quoteForm.chargesAmount} onChange={e => setQuoteForm({ ...quoteForm, chargesAmount: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Muafiyet (Deductible)<input className={cn(inp, 'mt-0.5')} value={quoteForm.deductible} onChange={e => setQuoteForm({ ...quoteForm, deductible: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Teminat Limiti<input className={cn(inp, 'mt-0.5')} value={quoteForm.coverageLimit} onChange={e => setQuoteForm({ ...quoteForm, coverageLimit: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Teklif Geçerlilik Tarihi *<input type="date" className={cn(inp, 'mt-0.5')} value={quoteForm.validUntil} onChange={e => setQuoteForm({ ...quoteForm, validUntil: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Ödeme Koşulları<input className={cn(inp, 'mt-0.5')} value={quoteForm.paymentTerms} onChange={e => setQuoteForm({ ...quoteForm, paymentTerms: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600 md:col-span-3">Underwriting Notları<textarea className={cn(inp, 'mt-0.5')} rows={2} value={quoteForm.underwritingNotes} onChange={e => setQuoteForm({ ...quoteForm, underwritingNotes: e.target.value })} /></label>
      </div>
      <div className="mt-3">
        <div className="flex items-center justify-between"><p className="text-sm font-bold text-slate-700">Teminat Satırları ({quoteForm.coverages.length})</p>
          <button className={cn(btn, 'border border-slate-300 bg-white')} onClick={() => setQuoteForm(f => ({ ...f, coverages: [...f.coverages, emptyCov()] }))}><Plus className="h-4 w-4" /> Teminat Ekle</button></div>
        {quoteForm.coverages.map((c, i) => (
          <div key={i} className="mt-2 grid gap-2 rounded-lg border border-slate-200 bg-white p-2 md:grid-cols-12">
            <input className={cn(inp, 'md:col-span-4')} placeholder="Teminat adı (ör. Institute War Clauses)" value={c.name} onChange={e => setQuoteForm(f => ({ ...f, coverages: f.coverages.map((x, j) => j === i ? { ...x, name: e.target.value } : x) }))} />
            <input className={cn(inp, 'md:col-span-4')} placeholder="Açıklama" value={c.description || ''} onChange={e => setQuoteForm(f => ({ ...f, coverages: f.coverages.map((x, j) => j === i ? { ...x, description: e.target.value } : x) }))} />
            <input className={cn(inp, 'md:col-span-2')} placeholder="Limit" value={c.coverageLimit ?? ''} onChange={e => setQuoteForm(f => ({ ...f, coverages: f.coverages.map((x, j) => j === i ? { ...x, coverageLimit: e.target.value === '' ? null : Number(e.target.value) || null } : x) }))} />
            <div className="flex md:col-span-2">
              <input className={cn(inp, 'rounded-r-none')} placeholder="Muafiyet" value={c.deductible ?? ''} onChange={e => setQuoteForm(f => ({ ...f, coverages: f.coverages.map((x, j) => j === i ? { ...x, deductible: e.target.value === '' ? null : Number(e.target.value) || null } : x) }))} />
              <button className="rounded-r-lg border border-l-0 border-slate-300 px-2 text-red-500 hover:bg-red-50" onClick={() => setQuoteForm(f => ({ ...f, coverages: f.coverages.filter((_, j) => j !== i) }))}><X className="h-4 w-4" /></button>
            </div>
            <input className={cn(inp, 'md:col-span-12')} placeholder="Özel şart / istisna" value={c.specialTerms || ''} onChange={e => setQuoteForm(f => ({ ...f, coverages: f.coverages.map((x, j) => j === i ? { ...x, specialTerms: e.target.value } : x) }))} />
          </div>
        ))}
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button className={cn(btn, 'border border-slate-300')} onClick={() => setQuoteTarget(null)}>Vazgeç</button>
        <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={submitQuote}><Send className="h-4 w-4" /> {quoteTarget.reviseQuoteId ? 'Revizyonu Gönder' : 'Teklifi Gönder'}</button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Üst çubuk */}
      <header className="bg-[#0B1F3A] text-white shadow">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <button className="md:hidden" onClick={() => setMenuOpen(o => !o)}>{menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
            <ShieldCheck className="h-7 w-7 text-blue-300" />
            <div>
              <p className="text-sm font-bold leading-tight">EXIMERA · Sigorta Acenteleri Portalı</p>
              <p className="text-xs text-blue-200">{me.agencyName} — {me.user.roleLabel}</p>
            </div>
          </div>
          <button className={cn(btn, 'bg-white/10 text-white hover:bg-white/20')} onClick={logout}><LogOut className="h-4 w-4" /> Çıkış</button>
        </div>
        <div className="mx-auto flex max-w-7xl gap-1 px-4 pb-1 md:hidden">{menuOpen && (
          <div className="flex w-full flex-col">
            {([['ozet', 'Özet', Gauge], ['talepler', 'Sigorta Taleplerim', FileText], ['teklifler', 'Tekliflerim', Landmark], ['policeler', 'Poliçelerim', ScrollText]] as const).map(([k, l, I]) => (
              <button key={k} className={cn('flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold', tab === k ? 'bg-blue-700' : 'hover:bg-white/10')} onClick={() => { setTab(k); setMenuOpen(false); }}><I className="h-4 w-4" /> {l}</button>
            ))}
          </div>
        )}</div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-5 px-4 py-5">
        {/* Sol menü */}
        <aside className="hidden w-56 shrink-0 md:block">
          <nav className="space-y-1">
            {([['ozet', 'Özet', Gauge], ['talepler', 'Sigorta Taleplerim', FileText], ['teklifler', 'Tekliflerim', Landmark], ['policeler', 'Poliçelerim', ScrollText]] as const).map(([k, l, I]) => (
              <button key={k} className={cn('flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold', tab === k ? 'bg-blue-700 text-white shadow' : 'text-slate-600 hover:bg-white hover:shadow-sm')} onClick={() => setTab(k)}><I className="h-4 w-4" /> {l}</button>
            ))}
          </nav>
          <p className="mt-4 rounded-lg bg-white/60 p-3 text-[11px] leading-relaxed text-slate-500">Bu portal EXIMERA müşteri kimliğini göstermez; talepler anonimdir. Teklifleriniz yalnız EXIMERA iç birimi tarafından değerlendirilir — başka acentelerin tekliflerini göremezsiniz.</p>
        </aside>

        {/* İçerik */}
        <main className="min-w-0 flex-1 space-y-4">
          {flash && <div className={cn('rounded-lg border px-4 py-2 text-sm', flash.kind === 'ok' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-800')}>{flash.text}</div>}

          {tab === 'ozet' && overview && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {([['Bekleyen Talep', overview.stats.openAssignments], ['Gönderilen Teklif', overview.stats.myQuotes], ['Seçilen Teklif', overview.stats.mySelected], ['Poliçelerim', overview.stats.myPolicies]] as [string, number][]).map(([l, v]) => (
                  <div key={l} className={card}><p className="text-xs font-medium text-slate-500">{l}</p><p className="mt-1 text-2xl font-bold text-slate-900">{v}</p></div>
                ))}
              </div>
              <div className={card}>
                <p className="mb-2 text-sm font-bold text-slate-700">Yanıt Bekleyen Talepler</p>
                {overview.openRfqs.length ? overview.openRfqs.map(r => (
                  <button key={r.id} className="mb-1.5 block w-full rounded-lg border border-slate-200 p-2.5 text-left hover:bg-slate-50" onClick={() => { setTab('talepler'); void openDetail(r.id); }}>
                    <span className="font-mono text-xs text-slate-500">{r.rfqNo}</span> · <b className="text-slate-800">{r.title}</b>
                    <span className="ml-2 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs text-amber-700">{r.myStatusLabel}</span>
                  </button>
                )) : <p className="text-sm text-slate-400">Bekleyen talep yok.</p>}
              </div>
            </div>
          )}

          {tab === 'talepler' && (
            <div className="space-y-4">
              {quoteFormNode}
              {detail && (
                <div className={card}>
                  <div className="flex items-start justify-between">
                    <div><p className="font-mono text-xs text-slate-500">{detail.rfq.rfqNo} · {dt(detail.rfq.createdAt)} · <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-blue-700">{detail.rfq.myStatusLabel}</span></p>
                      <h3 className="text-lg font-bold text-slate-900">{detail.rfq.title}</h3></div>
                    <button onClick={() => setDetail(null)}><X className="h-5 w-5 text-slate-400" /></button>
                  </div>
                  <div className="mt-2 grid gap-1.5 text-sm text-slate-700 md:grid-cols-3">
                    <p><b>Emtia:</b> {detail.rfq.commodity || '—'}</p><p><b>GTİP/HS:</b> {detail.rfq.hsCode || '—'}</p><p><b>Taşıma:</b> {TRANSPORT_LABELS[detail.rfq.transportMode || ''] || detail.rfq.transportMode || '—'}</p>
                    <p><b>Incoterms:</b> {detail.rfq.incoterms || '—'}</p><p><b>Çıkış:</b> {detail.rfq.originCountry || '—'} / {detail.rfq.originPort || '—'}</p><p><b>Varış:</b> {detail.rfq.destCountry || '—'} / {detail.rfq.destPort || '—'}</p>
                    <p><b>Rota:</b> {detail.rfq.transitRoute || '—'}</p><p><b>Mal Bedeli:</b> {detail.rfq.cargoValue ? amt(detail.rfq.cargoValue, detail.rfq.currency) : '—'}</p><p><b>İstenen Limit:</b> {detail.rfq.requestedLimit ? amt(detail.rfq.requestedLimit, detail.rfq.currency) : '—'}</p>
                    <p><b>Ambalaj:</b> {detail.rfq.packingType || '—'}</p><p><b>Konteyner:</b> {detail.rfq.containerType || '—'}</p><p><b>Ağırlık:</b> {detail.rfq.weightKg ? `${detail.rfq.weightKg.toLocaleString('tr-TR')} kg` : '—'}</p>
                    <p><b>Seyahat:</b> {detail.rfq.voyageStart || '—'} → {detail.rfq.voyageEnd || '—'}</p><p><b>Miktar:</b> {detail.rfq.quantity ?? '—'} {detail.rfq.unit || ''}</p>
                  </div>
                  {detail.rfq.coverageRequested && <p className="mt-2 rounded-lg bg-blue-50 p-2 text-sm text-blue-900"><b>İstenen teminat:</b> {detail.rfq.coverageRequested}</p>}
                  {detail.rfq.specialNotes && <p className="mt-2 rounded-lg bg-slate-50 p-2 text-sm text-slate-700"><b>Özel riskler/açıklamalar:</b> {detail.rfq.specialNotes}</p>}

                  <div className="mt-3 flex flex-wrap gap-2">
                    {['assigned', 'viewed', 'info_requested'].includes(detail.rfq.myStatus) && !detail.myQuote && (
                      <>
                        <button className={cn(btn, 'bg-emerald-600 text-white hover:bg-emerald-500')} disabled={!canQuote} onClick={() => act(async () => { await apiRequest(`/api/insurance/portal/rfqs/${detail.rfq.id}/accept`, { method: 'POST', body: '{}' }); }, 'Talep kabul edildi — teklifinizi hazırlayabilirsiniz')}><Check className="h-4 w-4" /> Teklif İçin Kabul Et</button>
                        <button className={cn(btn, 'border border-red-200 text-red-700 hover:bg-red-50')} disabled={!canQuote} onClick={() => { const r = window.prompt('Teklif vermememe gerekçesi (EXIMERA ile paylaşılır):'); if (r) void act(async () => { await apiRequest(`/api/insurance/portal/rfqs/${detail.rfq.id}/decline`, { method: 'POST', body: JSON.stringify({ reason: r }) }); }, 'Bilgi kaydedildi'); }}><XCircle className="h-4 w-4" /> Teklif Verme</button>
                        <button className={cn(btn, 'border border-amber-300 text-amber-800 hover:bg-amber-50')} disabled={!canQuote} onClick={() => { const b = window.prompt('Hangi bilgiler eksik?'); if (b) void act(async () => { await apiRequest(`/api/insurance/portal/rfqs/${detail.rfq.id}/info-request`, { method: 'POST', body: JSON.stringify({ body: b }) }); }, 'Ek bilgi talebi gönderildi'); }}><HelpCircle className="h-4 w-4" /> Ek Bilgi İste</button>
                      </>
                    )}
                    {['assigned', 'viewed', 'accepted', 'info_requested'].includes(detail.rfq.myStatus) && !detail.myQuote && canQuote && (
                      <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => { setQuoteTarget({ rfqId: detail.rfq.id, rfqNo: detail.rfq.rfqNo }); setQuoteForm({ ...emptyQuoteForm(), insuredValue: detail.rfq.cargoValue ? String(detail.rfq.cargoValue) : '' }); }}><FileText className="h-4 w-4" /> Teklif Hazırla</button>
                    )}
                    {detail.myQuote && ['submitted', 'revision_requested'].includes(detail.myQuote.status) && ['sent', 'viewed', 'in_preparation', 'quoted', 'under_evaluation'].includes(detail.rfq.status) && canQuote && (
                      <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => startRevise(detail.myQuote!)}><History className="h-4 w-4" /> Teklifi Revize Et</button>
                    )}
                  </div>

                  {detail.myQuote && (
                    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-bold text-slate-800">Mevcut Teklifim — {detail.myQuote.quoteNo} (R{detail.myQuote.revision})</p>
                        <span className={cn('rounded-full border px-2 py-0.5 text-xs font-semibold', qChipCls(detail.myQuote.status))}>{QUOTE_STATUS_LABELS[detail.myQuote.status] || detail.myQuote.status}</span>
                      </div>
                      <div className="mt-1.5 grid gap-1 text-xs text-slate-600 md:grid-cols-4">
                        <p><b>Sigortacı:</b> {detail.myQuote.insurerCompany}</p><p><b>Branş:</b> {branchLabel(detail.myQuote.branch)}</p><p><b>Kloz:</b> {iccLabel(detail.myQuote.iccClause)}</p><p><b>Geçerlilik:</b> {detail.myQuote.validUntil}</p>
                        <p><b>Sigorta Bedeli:</b> {amt(detail.myQuote.insuredValue, detail.myQuote.currency)}</p><p><b>Oran:</b> %{detail.myQuote.premiumRatePct}</p><p><b>Net:</b> {amt(detail.myQuote.netPremium, detail.myQuote.currency)}</p><p><b>Brüt Prim:</b> {amt(detail.myQuote.grossPremium, detail.myQuote.currency)}</p>
                        {detail.myQuote.rateSource && <p className="md:col-span-4"><b>Oran kaynağı:</b> {detail.myQuote.rateSource}</p>}
                      </div>
                      {!!detail.myQuote.coverages?.length && <p className="mt-1 text-xs text-slate-600"><b>Teminatlar:</b> {detail.myQuote.coverages.map(c => c.name).join(' · ')}</p>}
                      <div className="mt-2 flex flex-wrap gap-1">
                        {detail.myQuoteHistory.map(h => <span key={h.id} className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] text-slate-500">R{h.revision} · {h.statusLabel} · {amt(h.grossPremium, h.currency)} · {dt(h.createdAt)}</span>)}
                      </div>
                    </div>
                  )}

                  <h4 className="mt-4 mb-1.5 text-sm font-bold text-slate-700">Ek Bilgi / Mesajlar</h4>
                  <div className="space-y-1.5">
                    {detail.messages.map(m => <p key={m.id} className={cn('rounded-lg px-3 py-1.5 text-xs', m.authorSide === 'internal' ? 'bg-indigo-50 text-indigo-900' : 'bg-slate-100 text-slate-700')}><b>{m.authorName}</b> · {dt(m.createdAt)} — {m.body}</p>)}
                    {!detail.messages.length && <p className="text-xs text-slate-400">Mesaj yok.</p>}
                    {['assigned', 'viewed', 'accepted', 'info_requested'].includes(detail.rfq.myStatus) && (
                      <div className="flex gap-2">
                        <input className={cn(inp)} placeholder="EXIMERA'ya mesaj yazın…" value={msgDraft} onChange={e => setMsgDraft(e.target.value)} />
                        <button className={cn(btn, 'bg-slate-700 text-white')} onClick={() => { const v = msgDraft.trim(); if (v) void act(async () => { await apiRequest(`/api/insurance/portal/rfqs/${detail.rfq.id}/info-request`, { method: 'POST', body: JSON.stringify({ body: v }) }); setMsgDraft(''); }, 'Mesaj gönderildi'); }}><Send className="h-4 w-4" /> Gönder</button>
                      </div>
                    )}
                  </div>
                </div>
              )}
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase text-slate-500"><th className="px-3 py-2">No</th><th className="px-3 py-2">Talep</th><th className="px-3 py-2">Rota</th><th className="px-3 py-2">Mal Bedeli</th><th className="px-3 py-2">Durumum</th><th className="px-3 py-2">Teklifim</th><th className="px-3 py-2"></th></tr></thead>
                  <tbody>
                    {rfqs.map(r => (
                      <tr key={r.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="px-3 py-2 font-mono text-xs">{r.rfqNo}</td>
                        <td className="px-3 py-2"><b>{r.title}</b><p className="text-xs text-slate-400">{r.commodity || ''}</p></td>
                        <td className="px-3 py-2 text-xs text-slate-600">{r.originPort || r.originCountry || '—'} → {r.destPort || r.destCountry || '—'}</td>
                        <td className="px-3 py-2">{r.cargoValue ? amt(r.cargoValue, r.currency) : '—'}</td>
                        <td className="px-3 py-2"><span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">{r.myStatusLabel}</span></td>
                        <td className="px-3 py-2 text-xs">{r.myQuote ? <span className={cn('rounded-full border px-2 py-0.5 font-semibold', qChipCls(r.myQuote.status))}>{QUOTE_STATUS_LABELS[r.myQuote.status] || r.myQuote.status}</span> : '—'}</td>
                        <td className="px-3 py-2 text-right"><button className={cn(btn, 'border border-slate-300 bg-white hover:bg-slate-50')} onClick={() => void openDetail(r.id)}>Aç</button></td>
                      </tr>
                    ))}
                    {!rfqs.length && <tr><td colSpan={7} className="px-3 py-6 text-center text-slate-400">Size atanmış talep yok.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'teklifler' && !quoteTarget && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase text-slate-500"><th className="px-3 py-2">No</th><th className="px-3 py-2">Talep</th><th className="px-3 py-2">Sigortacı / Branş</th><th className="px-3 py-2">Sigorta Bedeli</th><th className="px-3 py-2">Oran</th><th className="px-3 py-2">Brüt Prim</th><th className="px-3 py-2">Geçerlilik</th><th className="px-3 py-2">Durum</th></tr></thead>
                <tbody>
                  {quotes.map(q => (
                    <tr key={q.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="px-3 py-2 font-mono text-xs">{q.quoteNo}<p className="text-slate-400">R{q.revision}</p></td>
                      <td className="px-3 py-2 text-xs">{(q as unknown as { rfqNo?: string }).rfqNo || '—'}<p className="text-slate-400">{(q as unknown as { rfqTitle?: string }).rfqTitle || ''}</p></td>
                      <td className="px-3 py-2">{q.insurerCompany}<p className="text-xs text-slate-400">{branchLabel(q.branch)} {q.iccClause ? `· ${iccLabel(q.iccClause)}` : ''}</p></td>
                      <td className="px-3 py-2">{amt(q.insuredValue, q.currency)}</td>
                      <td className="px-3 py-2">%{q.premiumRatePct}</td>
                      <td className="px-3 py-2 font-bold">{amt(q.grossPremium, q.currency)}</td>
                      <td className="px-3 py-2 text-xs">{q.validUntil}</td>
                      <td className="px-3 py-2"><span className={cn('rounded-full border px-2 py-0.5 text-xs font-semibold', qChipCls(q.status))}>{QUOTE_STATUS_LABELS[q.status] || q.status}</span></td>
                    </tr>
                  ))}
                  {!quotes.length && <tr><td colSpan={8} className="px-3 py-6 text-center text-slate-400">Teklifiniz yok.</td></tr>}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'policeler' && (
            <div className="space-y-3">
              {policies.map(p => (
                <div key={p.id} className={card}>
                  <div className="flex items-start justify-between">
                    <div><p className="font-mono text-xs text-slate-500">{p.policyNo} · {p.rfqNo}</p>
                      <h3 className="flex items-center gap-1.5 font-bold text-slate-900"><ScrollText className="h-4 w-4 text-blue-700" /> {p.insurerCompany} — {branchLabel(p.branch)}</h3></div>
                    <span className={cn('rounded-full border px-2 py-0.5 text-xs font-semibold', pChipCls(p.status))}>{POLICY_STATUS_LABELS[p.status] || p.status}</span>
                  </div>
                  <div className="mt-2 grid gap-1 text-sm text-slate-700 md:grid-cols-4">
                    <p><b>Sigorta Bedeli:</b> {amt(p.insuredValue, p.currency)}</p><p><b>Oran:</b> %{(Number(p.premiumRateBp) / 100).toFixed(2)}</p>
                    <p><b>Net:</b> {amt(p.netPremium, p.currency)}</p><p><b>Brüt Prim:</b> {amt(p.grossPremium, p.currency)}</p>
                    <p><b>Kloz:</b> {iccLabel(p.iccClause)}</p><p><b>Muafiyet:</b> {amt(p.deductible, p.currency)}</p>
                    <p><b>Vade:</b> {p.startDate} → {p.endDate}</p><p><b>Düzenlenme:</b> {dt(p.issuedAt)}</p>
                  </div>
                </div>
              ))}
              {!policies.length && <div className={card}><p className="text-sm text-slate-400">Poliçeniz yok. Teklifiniz seçildiğinde EXIMERA poliçe düzenler ve burada görünür.</p></div>}
            </div>
          )}
          {tab === 'teklifler' && quoteTarget && <p className="text-xs text-slate-400">Revizyon formu "Sigorta Taleplerim" sekmesinde açık — oradan tamamlayın.</p>}
          {!overview && <div className={card}><p className="text-sm text-slate-400">Yükleniyor…</p></div>}
        </main>
      </div>
    </div>
  );
}
