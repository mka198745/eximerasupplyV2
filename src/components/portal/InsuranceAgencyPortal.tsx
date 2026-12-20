/**
 * EXIMERA Sigorta Acenteleri Portalı — Acente yüzü (v50, revize master prompt uyumu)
 *
 * /sigortaacentesi rotasında çalışır; birleşik giriş (/giris) ins_agency_* rollerini
 * portal-resolve ile buraya yönlenir. Oturum altyapısı paylaşıktır (/api/storage/login).
 * Veri uçları /api/insurance/portal/* — acente izolasyonu backend'de zorlanır;
 * EXIMERA iç notları ve başka acentelerin teklifleri bu yüzeyde ASLA görünmez.
 * v50 akışı: Dashboard · Sigorta Taleplerim (kabul + TEKLİF TASLAĞI → gönder →
 * geri çekme talebi) · Tekliflerim (taslak düzenle/gönder/geri çek) · Poliçelerim
 * (POLİÇE TALİMATI: bilgileri gir + belge yükle; EXIMERA onaylar) · Sevkiyatlarım
 * (durum/alan güncelleme + olaylar) · Zeyilnamelerim (bilgi gir + belge yükle) ·
 * Hasarlarım (durum + sigortacı ref + belge) · Belgelerim. AI teklif kabul edemez;
 * prim oranı ve kaynağı acente beyanıdır; sistem uydurmaz.
 */
import { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck, Gauge, FileText, ScrollText, LogOut, Menu, X, Plus, Check,
  Send, Landmark, XCircle, HelpCircle, History, Ship, Waves, PhoneCall, FolderOpen, Undo2, Bell, BadgeCheck, BarChart3, Settings, Fingerprint, Users,
} from 'lucide-react';
import { apiRequest, setStoredAuthToken, clearStoredAuthToken, getStoredAuthToken } from '../../utils/databaseState';
import { PortalPasskeyModal } from './PortalPasskeyModal';
import { cn } from '../../utils/cn';

interface InsMe { user: { id: string; username: string; role: string; roleLabel: string }; internal: boolean; agencyId: string | null; agencyName?: string; sessionExpiresAt?: number | null; mfaEnrollmentRequired?: boolean }
interface QuoteSummary { id: string; quoteNo: string; revision: number; status: string; insurerCompany: string; branch: string; iccClause: string | null; insuredValue: number | null; currency: string; premiumRateBp: number; premiumRatePct: number; netPremium: number | null; taxAmount: number | null; dutyAmount: number | null; chargesAmount: number | null; grossPremium: number | null; deductible: number | null; coverageLimit: number | null; validUntil: string; createdAt?: string; rfqNo?: string; rfqId?: string; rfqTitle?: string }
interface CoverageRow { name: string; description?: string | null; coverageLimit: number | null; deductible: number | null; franchise?: number | null; subLimit?: number | null; clauseRef?: string | null; specialTerms?: string | null; exclusions?: string | null }
interface DocRow { id: string; category: string; title: string; docType: string | null; fileName: string; mimeType: string | null; fileSize: number | null; versionNo: number; docDate: string | null; status: string; reviewNote: string | null; createdAt: string }
interface ShipEvent { event: string; note: string | null; actor: string | null; side: string; createdAt: string }
interface ShipRow { id: string; shipmentRef: string; policyNo: string | null; commodity: string | null; quantity: number | null; unit: string | null; insuredValue: number | null; currency: string | null; transportMode: string | null; originPort: string | null; destPort: string | null; vesselName: string | null; voyageNo: string | null; containerNo: string | null; estLoadDate: string | null; actLoadDate: string | null; estArrivalDate: string | null; actArrivalDate: string | null; insuranceStatus: string; insuranceStatusLabel: string; shipmentStatus: string; shipmentStatusLabel: string; events: ShipEvent[] }
interface EndorsementRow { id: string; endorsementNo: string; policyId: string; policyNo: string; rfqId?: string; type: string; typeLabel: string; reason: string; oldValue: string | null; newValue: string | null; extraPremium: number | null; refundAmount: number | null; currency: string; status: string; statusLabel: string; requestedAt: string; notes: string | null }
interface ClaimRow { id: string; claimNo: string; policyId: string; policyNo: string; shipmentRef: string | null; claimDate: string; description: string; estimatedAmount: number | null; currency: string; status: string; statusLabel: string; insurerFileRef: string | null; createdAt: string }
interface RfqRow { id: string; rfqNo: string; title: string; commodity: string | null; transportMode: string | null; incoterms: string | null; originCountry: string | null; originPort: string | null; destCountry: string | null; destPort: string | null; transitRoute: string | null; cargoValue: number | null; freightValue?: number | null; currency: string; coverageRequested: string | null; requestedLimit: number | null; voyageStart: string | null; voyageEnd: string | null; specialNotes: string | null; status: string; priority: string; createdAt: string; myStatus: string; myStatusLabel: string; assignedAt?: string; myQuote?: QuoteSummary | null }
interface RfqDetail { rfq: RfqRow & { productDesc: string | null; hsCode: string | null; packingType: string | null; containerType: string | null; quantity: number | null; unit: string | null; weightKg: number | null; requestedInsuredValue?: number | null; quoteDeadline?: string | null }; myQuote: (QuoteSummary & { rateSource: string; taxBp: number; paymentTerms: string | null; underwritingNotes: string | null; coverages?: CoverageRow[] }) | null; myQuoteHistory: { id: string; quoteNo: string; revision: number; status: string; statusLabel: string; grossPremium: number | null; currency: string; createdAt: string }[]; messages: { id: string; authorSide: string; authorName: string; body: string; createdAt: string }[]; coverages?: { name: string; description: string | null; requestedLimit: number | null; deductiblePreference: string | null }[]; items?: { id: string; lineNo: number; commodity: string | null; hsCode: string | null; quantity: number | null; unit: string | null; packageCount: number | null; grossWeightKg: number | null; cargoValue: number | null; note: string | null }[]; shipments?: ShipRow[]; documents?: DocRow[] }
interface PolicyDetail { policy: { id: string; policyNo: string; rfqNo: string; insurerCompany: string; branch: string; iccClause: string | null; insuredValue: number | null; currency: string; premiumRateBp: number; netPremium: number | null; taxAmount: number | null; dutyAmount: number | null; chargesAmount: number | null; grossPremium: number | null; deductible: number | null; coverageLimit: number | null; insurerPolicyNo: string | null; policyholder: string | null; insuredParty: string | null; beneficiary: string | null; startDate: string | null; endDate: string | null; status: string; statusLabel: string; notes: string | null; createdAt: string; coverages: CoverageRow[]; documents: DocRow[]; endorsements: { id: string; endorsementNo: string; type: string; typeLabel: string; reason: string; extraPremium: number | null; refundAmount: number | null; currency: string; status: string; statusLabel: string; notes: string | null }[] }; instruction: { quoteNo: string; insuredValue: number; currency: string; premiumRateBp: number; rateSource: string; netPremium: number; grossPremium: number; deductible: number | null; exclusions: string | null; clauseReference: string | null; policyIssueDays: number | null; requiredDocs: string | null; riskTerms: string | null } | null }
interface PolicyRow { id: string; policyNo: string; rfqNo: string; insurerCompany: string; branch: string; iccClause: string | null; insuredValue: number | null; currency: string; premiumRateBp: number; netPremium: number | null; taxAmount: number | null; dutyAmount: number | null; chargesAmount: number | null; grossPremium: number | null; deductible: number | null; coverageLimit: number | null; startDate: string | null; endDate: string | null; status: string; statusLabel?: string; issuedAt: string | null; createdAt: string }
interface Overview { stats: { openAssignments: number; myQuotes: number; mySelected: number; myPolicies: number }; stats2?: { newRequests: number; quotePending: number; quotesDraft: number; quotesSubmitted: number; revisionsPending: number; policiesToPrepare: number; policiesActive: number; policiesExpiring: number; upcomingShipments: number; claimsOpen: number; docsMissing: number }; openRfqs: RfqRow[] }

const BRANCHES: [string, string][] = [
  ['cargo_commodity', 'Nakliyat Emtia Sigortası'], ['marine_cargo', 'Marine Cargo Insurance'], ['icc_a', 'Institute Cargo Clauses A'], ['icc_b', 'Institute Cargo Clauses B'], ['icc_c', 'Institute Cargo Clauses C'],
  ['war_risks', 'War Risks'], ['strikes_risks', 'Strikes Risks'], ['project_cargo', 'Project Cargo Insurance'], ['heavy_lift', 'Heavy Lift Cargo Insurance'], ['break_bulk', 'Break Bulk Cargo Insurance'],
  ['container_cargo', 'Container Cargo Insurance'], ['reefer_cargo', 'Reefer Cargo Insurance'], ['inland_transit', 'Inland Transit Insurance'], ['w2w_cover', 'Warehouse to Warehouse Cover'], ['warehouse', 'Warehouse Insurance'],
  ['depot', 'Depo ve Antrepo Sigortası'], ['machine_transport', 'Makine ve Ekipman Taşıma'], ['car_er', 'İnşaat ve Montaj Riskleri'], ['stock_throughput', 'Stock Throughput Insurance'], ['other_commercial', 'Diğer Ticari Emtia'],
];
const ICC_CLAUSES: [string, string][] = [['icc_a', 'ICC (A) — Tüm Riskler'], ['icc_b', 'ICC (B)'], ['icc_c', 'ICC (C)'], ['war', 'Institute War Clauses'], ['strikes', 'Institute Strikes Clauses'], ['other', 'Diğer / Özel Kloz']];
const TRANSPORT_LABELS: Record<string, string> = { sea: 'Denizyolu', air: 'Havayolu', road: 'Karayolu', rail: 'Demiryolu', multimodal: 'Multimodal' };
const RFQ_STATUS_LABELS: Record<string, string> = { sent: 'Gönderildi', viewed: 'Görüntülendi', in_preparation: 'Teklif Hazırlanıyor', quoted: 'Teklif Gönderildi', under_evaluation: 'Değerlendiriliyor', awarded: 'Seçim Yapıldı', closed: 'Kapandı', cancelled: 'İptal Edildi', expired: 'Süresi Doldu' };
const QUOTE_STATUS_LABELS: Record<string, string> = { draft: 'Taslak', submitted: 'Teklif Gönderildi', revision_requested: 'Revizyon İstendi', selected: 'Kabul Edildi', not_selected: 'Seçilmedi', expired: 'Süresi Doldu', withdraw_requested: 'Geri Çekme Talebi (Bekliyor)', withdrawn: 'Geri Çekildi' };
const POLICY_STATUS_LABELS: Record<string, string> = { preparation: 'Hazırlanıyor — Talimat', pending_insurer: 'Sigortacı Onayı Bekleniyor', pending_documents: 'Belge Bekleniyor', pending_payment: 'Ödeme Bekleniyor', issued: 'Düzenlendi', active: 'Yürürlükte', endorsed: 'Zeyilnameli', expired: 'Süresi Doldu', cancelled: 'İptal Edildi', closed: 'Kapandı' };
const SHIPMENT_STATUS_LABELS: Record<string, string> = { planned: 'Planlandı', loading: 'Yükleniyor', in_transit: 'Yolda', arrived: 'Vardı', delivered: 'Teslim Edildi', closed: 'Kapandı' };
const CLAIM_STATUS_LABELS: Record<string, string> = { reported: 'Bildirildi', submitted_to_insurer: 'Sigortacıya Bildirildi', under_review: 'İnceleniyor', survey_required: 'Eksper Gerekli', documents_required: 'Belge Bekleniyor', assessment_in_progress: 'Değerlendirmede', approved: 'Onaylandı', partially_approved: 'Kısmen Onaylandı', rejected: 'Reddedildi', payment_pending: 'Ödeme Bekleniyor', paid: 'Ödendi', closed: 'Kapandı' };
const ENDORSEMENT_STATUS_LABELS: Record<string, string> = { requested: 'Talep Edildi', insurer_approval: 'Sigortacı Onayı Bekleniyor', document_uploaded: 'Belge Yüklendi — EXIMERA Onayı Bekliyor', approved: 'Onaylandı', rejected: 'Reddedildi', cancelled: 'İptal Edildi' };
const DOC_STATUS_LABELS: Record<string, string> = { pending: 'EXIMERA İncelemesinde', approved: 'Onaylandı', rejected: 'Reddedildi' };
const CAN_QUOTE_ROLES = new Set(['ins_agency_owner', 'ins_agency_admin', 'ins_agency_specialist']);
const CAN_POLICY_ROLES = new Set(['ins_agency_owner', 'ins_agency_admin', 'ins_agency_policy']);
const CAN_CLAIMS_ROLES = new Set(['ins_agency_owner', 'ins_agency_admin', 'ins_agency_claims']);

const branchLabel = (k: string | null | undefined) => BRANCHES.find(([x]) => x === k)?.[1] || k || '—';
const iccLabel = (k: string | null | undefined) => ICC_CLAUSES.find(([x]) => x === k)?.[1] || k || '—';
const amt = (n: number | null | undefined, cur?: string | null) => n === null || n === undefined ? '—' : `${Number(n).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${cur || ''}`;
const dt = (s: string | null | undefined) => !s ? '—' : new Date(s).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' });
const PREF_EVENT_CATALOG: [string, string][] = [
  ['rfq_sent', 'Yeni sigorta talebi'], ['rfq_updated', 'Talep güncellemesi'], ['rfq_status_changed', 'Talep durumu değişti'],
  ['rfq_accepted', 'Talep kabul edildi'], ['rfq_message', 'Yeni mesaj'], ['quote_revision_requested', 'Teklif revizyonu istendi'],
  ['quote_selected', 'Teklifiniz kabul edildi'], ['quote_rejected', 'Teklifiniz reddedildi'], ['quote_withdraw_decision', 'Geri çekme kararı'],
  ['policy_instruction', 'Poliçe talimatı'], ['policy_status_changed', 'Poliçe durumu değişti'],
  ['document_approved', 'Belgeniz onaylandı'], ['document_rejected', 'Belgeniz reddedildi'],
  ['endorsement_requested', 'Zeyilname talebi'], ['endorsement_updated', 'Zeyilname güncellendi'], ['endorsement_decided', 'Zeyilname kararı'],
  ['certificate_requested', 'Sertifika kaydı açıldı'], ['certificate_approved', 'Sertifika onaylandı'], ['certificate_rejected', 'Sertifika reddedildi'],
  ['shipment_updated', 'Sevkiyat güncellendi'], ['claim_reported', 'Hasar bildirildi'], ['claim_status_changed', 'Hasar durumu değişti'],
];
const qChipCls = (st: string) => st === 'selected' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : st === 'not_selected' || st === 'withdrawn' ? 'bg-red-50 text-red-700 border-red-200' : st === 'revision_requested' || st === 'withdraw_requested' ? 'bg-amber-50 text-amber-700 border-amber-200' : st === 'draft' ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-blue-50 text-blue-700 border-blue-200';
const pChipCls = (st: string) => st === 'active' || st === 'endorsed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : st === 'issued' ? 'bg-blue-50 text-blue-700 border-blue-200' : st === 'cancelled' || st === 'expired' ? 'bg-red-50 text-red-700 border-red-200' : st === 'preparation' || st.startsWith('pending') ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-100 text-slate-600 border-slate-200';

/** Multipart dosya yükleme — dosyalar public'e konmaz; storage/insurance/ altında saklanır. */
async function apiUpload(url: string, form: FormData, purpose?: string): Promise<unknown> {
  const token = getStoredAuthToken();
  let ticket: string | null = null;
  if (purpose) {
    const t = await apiRequest('/api/insurance/uploads/ticket', { method: 'POST', body: JSON.stringify({ purpose }) }) as { ticket: string };
    ticket = t.ticket;
  }
  const res = await fetch(url, { credentials: 'same-origin', method: 'POST', headers: { 'X-WXM-Request': '1', ...(ticket ? { 'X-Upload-Ticket': ticket } : {}), ...(token ? { Authorization: `Bearer ${token}`, 'X-Auth-Token': token } : {}) }, body: form });
  const data = await res.json().catch(() => ({ error: 'Sunucu geçersiz yanıt verdi.' }));
  if (!res.ok) throw new Error((data as { error?: string }).error || `HTTP ${res.status}`);
  return data;
}

interface NotifRow { id: string; event: string; entityType: string; entityId: string | null; title: string; body: string | null; emailStatus: string; readAt: string | null; createdAt: string }
const emptyCov = (): CoverageRow => ({ name: '', description: '', coverageLimit: null, deductible: null, franchise: null, subLimit: null, clauseRef: '', specialTerms: '', exclusions: '' });
const emptyQuoteForm = () => ({
  insurerCompany: '', branch: 'marine_cargo', iccClause: '', insuredValue: '',
  premiumRatePct: '', taxRatePct: '0', dutyAmount: '', chargesAmount: '', extraPremium: '', deductible: '', franchise: '', subLimit: '', coverageLimit: '',
  cargoValue: '', freightValue: '', otherCharges: '', valuationRatioBp: '',
  clauseReference: '', exclusions: '', policyIssueDays: '', requiredDocs: '', riskTerms: '', insuredValueNote: '',
  rateSource: '', paymentTerms: '', underwritingNotes: '', validUntil: '',
  coverages: [] as CoverageRow[],
});

export function InsuranceAgencyPortal() {
  const [me, setMe] = useState<InsMe | null>(null);
  const [booted, setBooted] = useState(false);
  const [tab, setTab] = useState<'ozet' | 'talepler' | 'teklifler' | 'policeler' | 'sevkiyatlar' | 'zeyilnameler' | 'hasarlar' | 'belgeler' | 'bildirimler' | 'sertifikalar' | 'raporlar' | 'ayarlar'>('ozet');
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
  const [ships, setShips] = useState<ShipRow[]>([]);
  const [endorsements, setEndorsements] = useState<EndorsementRow[]>([]);
  const [claims, setClaims] = useState<ClaimRow[]>([]);
  const [docs, setDocs] = useState<DocRow[]>([]);
  const [notifs, setNotifs] = useState<NotifRow[]>([]);
  const [notifUnread, setNotifUnread] = useState(0);
  interface ReportData {
  policies: { status: string; statusLabel: string; count: number; premiumTotal: number }[];
  premiumByCurrency: { currency: string; total: number; policyCount: number }[];
  monthly: { month: string; currency: string; total: number; policyCount: number }[];
  quotes: { byStatus: { status: string; statusLabel: string; count: number }[]; submitted: number; selected: number; winRatePct: number | null };
  claims: { status: string; statusLabel: string; count: number; estimatedTotal: number; currency: string }[];
  certificates: { status: string; statusLabel: string; count: number }[];
  shipmentsInTransit: number;
}
interface ProfileData {
  agency: { id: string; code: string; name: string; legalName: string | null; country: string | null; city: string | null; taxId: string | null; email: string | null; phone: string | null; contactPerson: string | null; website: string | null; address: string | null; status: string; createdAt: string };
  users: { id: string; username: string; email: string | null; role: string; roleLabel: string; active: boolean; createdAt: string }[];
  prefs: { mutedEvents: string[] };
  mfaRequired: boolean;
  mfaEnrollmentRequired: boolean;
}
interface MsgRow { id: string; rfqId: string; rfqNo: string; rfqTitle: string | null; authorSide: string; authorName: string; body: string; createdAt: string }
interface CertRow { id: string; certNo: string; policyId: string; policyNo: string; shipmentRef: string | null; status: string; statusLabel: string; docId: string | null; reviewedBy: string | null; reviewedAt: string | null; reviewNote: string | null; createdAt: string }
  const [certs, setCerts] = useState<CertRow[]>([]);
  /* v53 FAZ C — raporlar + ayarlar */
  const [pkOpen, setPkOpen] = useState(false);
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [reportFrom, setReportFrom] = useState('');
  const [reportTo, setReportTo] = useState('');
  const [reportLoading, setReportLoading] = useState(false);
  const [profileForm, setProfileForm] = useState<{ email: string; phone: string; contactPerson: string; city: string; website: string; address: string } | null>(null);
  const [profileInfo, setProfileInfo] = useState<ProfileData | null>(null);
  const [inviteForm, setInviteForm] = useState({ username: '', password: '', role: 'ins_agency_policy', email: '' });
  const [prefsDirty, setPrefsDirty] = useState<string[] | null>(null);
  const [msgs, setMsgs] = useState<MsgRow[]>([]);
  const [detail, setDetail] = useState<RfqDetail | null>(null);
  const [policyDetail, setPolicyDetail] = useState<PolicyDetail | null>(null);
  const [msgDraft, setMsgDraft] = useState('');
  const [polFile, setPolFile] = useState<File | null>(null);
  const [polDocTitle, setPolDocTitle] = useState('');
  const [endFile, setEndFile] = useState<File | null>(null);
  const [clFile, setClFile] = useState<File | null>(null);

  const load = useCallback(async () => {
    try {
      const o = await apiRequest('/api/insurance/portal/overview'); setOverview(o as Overview);
      const r = await apiRequest('/api/insurance/portal/rfqs?pageSize=50'); setRfqs((r as { rfqs: RfqRow[] }).rfqs || []);
      const q = await apiRequest('/api/insurance/portal/quotes?pageSize=50'); setQuotes((q as { quotes: QuoteSummary[] }).quotes || []);
      const p = await apiRequest('/api/insurance/portal/policies?pageSize=50'); setPolicies((p as { policies: PolicyRow[] }).policies || []);
      const sh = await apiRequest('/api/insurance/portal/shipments'); setShips((sh as { shipments: ShipRow[] }).shipments || []);
      const en = await apiRequest('/api/insurance/portal/endorsements'); setEndorsements((en as { endorsements: EndorsementRow[] }).endorsements || []);
      const cl = await apiRequest('/api/insurance/portal/claims'); setClaims((cl as { claims: ClaimRow[] }).claims || []);
      const dd = await apiRequest('/api/insurance/portal/documents'); setDocs((dd as { documents: DocRow[] }).documents || []);
      const cc = await apiRequest('/api/insurance/portal/certificates'); setCerts((cc as { certificates: CertRow[] }).certificates || []);
      const nn = await apiRequest('/api/insurance/notifications?pageSize=100'); setNotifs((nn as { notifications: NotifRow[] }).notifications || []); setNotifUnread((nn as { unread: number }).unread || 0);
    } catch (e) { notify('err', e instanceof Error ? e.message : 'Yükleme hatası'); }
  }, []);
  useEffect(() => { if (me && !me.internal) void load(); }, [me, load]);

  /* v53 — raporlar + ayarlar yükleyicileri */
  const loadReport = useCallback(async () => {
    setReportLoading(true);
    try {
      const q = new URLSearchParams();
      if (reportFrom) q.set('from', reportFrom);
      if (reportTo) q.set('to', reportTo);
      setReportData(await apiRequest(`/api/insurance/portal/reports?${q.toString()}`) as ReportData);
    } catch (e) { notify('err', e instanceof Error ? e.message : 'Rapor yüklenemedi'); }
    finally { setReportLoading(false); }
  }, [reportFrom, reportTo]);
  useEffect(() => { if (me && !me.internal && tab === 'raporlar') void loadReport(); }, [me, tab, loadReport]);

  const loadSettings = useCallback(async () => {
    try {
      const pr = await apiRequest('/api/insurance/portal/profile') as ProfileData;
      setProfileInfo(pr);
      setProfileForm({ email: pr.agency.email || '', phone: pr.agency.phone || '', contactPerson: pr.agency.contactPerson || '', city: pr.agency.city || '', website: pr.agency.website || '', address: pr.agency.address || '' });
      setPrefsDirty(pr.prefs.mutedEvents);
    } catch (e) { notify('err', e instanceof Error ? e.message : 'Profil yüklenemedi'); }
  }, []);
  useEffect(() => { if (me && !me.internal && tab === 'ayarlar') void loadSettings(); }, [me, tab, loadSettings]);
  useEffect(() => { if (me && !me.internal && tab === 'bildirimler') { void (async () => { try { const mm = await apiRequest('/api/insurance/portal/messages') as { messages: MsgRow[] }; setMsgs(mm.messages || []); } catch { setMsgs([]); } })(); } }, [me, tab]);

  const dlReport = async (format: 'csv' | 'xlsx') => {
    try {
      const q = new URLSearchParams();
      if (reportFrom) q.set('from', reportFrom);
      if (reportTo) q.set('to', reportTo);
      q.set('format', format);
      const token = getStoredAuthToken();
      const res = await fetch(`/api/insurance/portal/reports?${q.toString()}`, { credentials: 'same-origin', headers: { 'X-WXM-Request': '1', ...(token ? { Authorization: `Bearer ${token}`, 'X-Auth-Token': token } : {}) } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `eximera-sigorta-raporu-${reportFrom || 'tum'}.${format}`;
      a.click(); URL.revokeObjectURL(a.href);
      notify('ok', `Rapor indirildi (${format.toUpperCase()})`);
    } catch (e) { notify('err', e instanceof Error ? e.message : 'İndirme hatası'); }
  };

  const openDetail = async (id: string) => {
    try { setDetail(await apiRequest(`/api/insurance/portal/rfqs/${id}`) as RfqDetail); setMsgDraft(''); }
    catch (e) { notify('err', e instanceof Error ? e.message : 'Detay hatası'); }
  };
  const openPolicy = async (id: string) => {
    try { setPolicyDetail(await apiRequest(`/api/insurance/portal/policies/${id}`) as PolicyDetail); }
    catch (e) { notify('err', e instanceof Error ? e.message : 'Poliçe detay hatası'); }
  };

  const act = async (fn: () => Promise<unknown>, okText: string) => {
    try { await fn(); notify('ok', okText); await load(); if (detail) await openDetail(detail.rfq.id); if (policyDetail) await openPolicy(policyDetail.policy.id); }
    catch (e) { notify('err', e instanceof Error ? e.message : 'İşlem hatası'); }
  };

  /* ── Teklif formu ── */
  const [quoteForm, setQuoteForm] = useState(emptyQuoteForm());
  const [quoteTarget, setQuoteTarget] = useState<{ rfqId: string; rfqNo: string; draftQuoteId?: string; draftNo?: string; reviseQuoteId?: string; reviseNo?: string } | null>(null);
  const bp = (pct: string): number | null => {
    const n = Number(String(pct).replace(',', '.'));
    if (!Number.isFinite(n) || pct === '') return null;
    return Math.round(n * 100);
  };
  const fillQuoteFormFromDetail = (d: RfqDetail) => {
    setQuoteForm({
      ...emptyQuoteForm(),
      insuredValue: d.myQuote ? String(d.myQuote.insuredValue ?? '') : (d.rfq.requestedInsuredValue ? String(d.rfq.requestedInsuredValue) : (d.rfq.cargoValue ? String(d.rfq.cargoValue) : '')),
      branch: d.rfq.coverageRequested?.toLowerCase().includes('war') ? 'war_risks' : 'marine_cargo',
    });
  };
  const startQuote = (d: RfqDetail) => {
    fillQuoteFormFromDetail(d);
    setQuoteTarget({ rfqId: d.rfq.id, rfqNo: d.rfq.rfqNo });
    setTab('talepler');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const startEditDraft = (q: QuoteSummary) => {
    setQuoteForm({
      ...emptyQuoteForm(),
      insurerCompany: q.insurerCompany, branch: q.branch, iccClause: q.iccClause || '',
      insuredValue: q.insuredValue ? String(q.insuredValue) : '',
      premiumRatePct: String(q.premiumRatePct ?? ''), dutyAmount: q.dutyAmount ? String(q.dutyAmount) : '', chargesAmount: q.chargesAmount ? String(q.chargesAmount) : '',
      deductible: q.deductible ? String(q.deductible) : '', coverageLimit: q.coverageLimit ? String(q.coverageLimit) : '',
      validUntil: q.validUntil || '',
    });
    setQuoteTarget({ rfqId: (q as unknown as { rfqId?: string }).rfqId || '', rfqNo: q.rfqNo || '', draftQuoteId: q.id, draftNo: q.quoteNo });
    setTab('talepler');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const startRevise = (q: QuoteSummary) => {
    setQuoteForm({
      ...emptyQuoteForm(),
      insurerCompany: q.insurerCompany, branch: q.branch, iccClause: q.iccClause || '',
      insuredValue: q.insuredValue ? String(q.insuredValue) : '',
      premiumRatePct: String(q.premiumRatePct ?? ''), dutyAmount: q.dutyAmount ? String(q.dutyAmount) : '', chargesAmount: q.chargesAmount ? String(q.chargesAmount) : '',
      deductible: q.deductible ? String(q.deductible) : '', coverageLimit: q.coverageLimit ? String(q.coverageLimit) : '',
      validUntil: q.validUntil || '',
    });
    setQuoteTarget({ rfqId: (q as unknown as { rfqId?: string }).rfqId || '', rfqNo: q.rfqNo || '', reviseQuoteId: q.id, reviseNo: q.quoteNo });
    setTab('talepler');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const quoteBody = () => {
    const f = quoteForm;
    return {
      insurerCompany: f.insurerCompany, branch: f.branch, iccClause: f.iccClause || undefined,
      insuredValue: f.insuredValue, currency: detail?.rfq.currency,
      premiumRateBp: bp(f.premiumRatePct), taxBp: bp(f.taxRatePct) ?? 0,
      extraPremium: f.extraPremium || undefined,
      dutyAmount: f.dutyAmount || undefined,
      chargesAmount: f.chargesAmount || undefined, deductible: f.deductible || undefined,
      franchise: f.franchise || undefined, subLimit: f.subLimit || undefined, coverageLimit: f.coverageLimit || undefined,
      clauseReference: f.clauseReference || undefined, exclusions: f.exclusions || undefined,
      policyIssueDays: f.policyIssueDays || undefined, requiredDocs: f.requiredDocs || undefined,
      riskTerms: f.riskTerms || undefined, insuredValueNote: f.insuredValueNote || undefined,
      rateSource: f.rateSource, paymentTerms: f.paymentTerms || undefined,
      underwritingNotes: f.underwritingNotes || undefined, validUntil: f.validUntil,
      cargoValue: f.cargoValue || undefined, freightValue: f.freightValue || undefined, otherCharges: f.otherCharges || undefined,
      valuationRatioBp: f.valuationRatioBp ? Math.round(Number(f.valuationRatioBp) * 100) : undefined,
      coverages: f.coverages.filter(c => c.name.trim()).map(c => ({ name: c.name, description: c.description || undefined, coverageLimit: c.coverageLimit ?? undefined, deductible: c.deductible ?? undefined, franchise: c.franchise ?? undefined, subLimit: c.subLimit ?? undefined, clauseRef: c.clauseRef || undefined, specialTerms: c.specialTerms || undefined, exclusions: c.exclusions || undefined })),
    };
  };
  const [quotePreview, setQuotePreview] = useState<{ premium: { net: number | null; tax: number | null; duty: number | null; charges: number | null; gross: number | null }; coverages: { name: string }[] } | null>(null);
  const saveDraft = () => act(async () => {
    if (quoteTarget?.draftQuoteId) {
      await apiRequest(`/api/insurance/portal/quotes/${quoteTarget.draftQuoteId}`, { method: 'PATCH', body: JSON.stringify(quoteBody()) });
    } else {
      const r = await apiRequest(`/api/insurance/portal/rfqs/${quoteTarget?.rfqId}/quote-draft`, { method: 'POST', body: JSON.stringify(quoteBody()) }) as { id: string; quoteNo: string };
      setQuoteTarget(t => t ? { ...t, draftQuoteId: r.id, draftNo: r.quoteNo } : t);
    }
  }, 'Taslak kaydedildi — gönderebilir veya sonra düzenleyebilirsiniz');
  const submitDraft = () => act(async () => {
    let qid = quoteTarget?.draftQuoteId;
    if (!qid) {
      const r = await apiRequest(`/api/insurance/portal/rfqs/${quoteTarget?.rfqId}/quote-draft`, { method: 'POST', body: JSON.stringify(quoteBody()) }) as { id: string };
      qid = r.id;
    } else {
      await apiRequest(`/api/insurance/portal/quotes/${qid}`, { method: 'PATCH', body: JSON.stringify(quoteBody()) });
    }
    const res = await apiRequest(`/api/insurance/portal/quotes/${qid}/submit`, { method: 'POST', headers: { 'Idempotency-Key': crypto.randomUUID() }, body: '{}' }) as { premium?: { gross: number | null } };
    notify('ok', `Teklif gönderildi — hesaplanan brüt prim ${res.premium?.gross ?? '—'} (deterministik, izlenebilir)`);
    setQuoteTarget(null); setQuoteForm(emptyQuoteForm());
  }, 'Teklif gönderildi');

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
  const canPolicy = CAN_POLICY_ROLES.has(me.user.role);
  const canClaims = CAN_CLAIMS_ROLES.has(me.user.role);
  const inp = 'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none';
  const btn = 'inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold';
  const card = 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm';
  const TABS: [typeof tab, string, typeof Gauge][] = [
    ['ozet', 'Özet', Gauge], ['talepler', 'Sigorta Taleplerim', FileText], ['teklifler', 'Tekliflerim', Landmark], ['policeler', 'Poliçelerim', ScrollText],
    ['sevkiyatlar', 'Sevkiyatlarım', Ship], ['zeyilnameler', 'Zeyilnamelerim', Waves], ['hasarlar', 'Hasarlarım', PhoneCall], ['belgeler', 'Belgelerim', FolderOpen], ['bildirimler', 'Bildirimler', Bell], ['sertifikalar', 'Sertifikalarım', BadgeCheck],
    ['raporlar', 'Raporlar', BarChart3], ['ayarlar', 'Ayarlar', Settings],
  ];

  /* ── Teklif formu (taslak oluştur/düzenle + revize ortak) ── */
  const quoteFormNode = quoteTarget && (
    <div className={cn(card, 'border-blue-200 bg-blue-50/40')}>
      <div className="flex items-start justify-between">
        <h3 className="flex items-center gap-2 font-bold text-slate-900"><FileText className="h-5 w-5 text-blue-700" /> {quoteTarget.reviseQuoteId ? `Teklif Revizyonu — ${quoteTarget.reviseNo}` : quoteTarget.draftQuoteId ? `Taslak Düzenle — ${quoteTarget.draftNo}` : `Teklif Taslağı — ${quoteTarget.rfqNo}`}</h3>
        <button onClick={() => setQuoteTarget(null)}><X className="h-5 w-5 text-slate-400" /></button>
      </div>
      <p className="mt-1 text-xs text-slate-500">Prim oranı ve kaynak bilgisi acente beyanıdır; sistem oranı/teminatı uydurmaz. Net/vergi/brüt prim beyanınızdan deterministik hesaplanır ve izlenebilir saklanır. Gönderilen teklifler geri çekme talebiyle ancak EXIMERA onayıyla çekilir; eski versiyon silinmez.</p>
      <div className="mt-3 grid gap-2.5 md:grid-cols-3">
        <label className="text-xs font-semibold text-slate-600 md:col-span-2">Sigorta Şirketi *<input className={cn(inp, 'mt-0.5')} value={quoteForm.insurerCompany} onChange={e => setQuoteForm({ ...quoteForm, insurerCompany: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Sigorta Branşı *<select className={cn(inp, 'mt-0.5')} value={quoteForm.branch} onChange={e => setQuoteForm({ ...quoteForm, branch: e.target.value })}>{BRANCHES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600">ICC Klozu<select className={cn(inp, 'mt-0.5')} value={quoteForm.iccClause} onChange={e => setQuoteForm({ ...quoteForm, iccClause: e.target.value })}><option value="">—</option>{ICC_CLAUSES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
        <label className="text-xs font-semibold text-slate-600">Sigorta Bedeli ({detail?.rfq.currency || 'USD'}) *<input className={cn(inp, 'mt-0.5')} value={quoteForm.insuredValue} onChange={e => setQuoteForm({ ...quoteForm, insuredValue: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Prim Oranı (%) * — 0,25 = %0,25<input className={cn(inp, 'mt-0.5')} value={quoteForm.premiumRatePct} onChange={e => setQuoteForm({ ...quoteForm, premiumRatePct: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Ek Prim (Risk ek prim)<input className={cn(inp, 'mt-0.5')} value={quoteForm.extraPremium} onChange={e => setQuoteForm({ ...quoteForm, extraPremium: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600 md:col-span-3">Oran Kaynağı * (izlenebilirlik: sigorta şirketi teyidi, anlaşma, tarife…)<textarea className={cn(inp, 'mt-0.5')} rows={2} value={quoteForm.rateSource} onChange={e => setQuoteForm({ ...quoteForm, rateSource: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Vergi Oranı (%)<input className={cn(inp, 'mt-0.5')} value={quoteForm.taxRatePct} onChange={e => setQuoteForm({ ...quoteForm, taxRatePct: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Harç (§8.3 — ayrı kalem)<input className={cn(inp, 'mt-0.5')} value={quoteForm.dutyAmount} onChange={e => setQuoteForm({ ...quoteForm, dutyAmount: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Diğer Masraflar<input className={cn(inp, 'mt-0.5')} value={quoteForm.chargesAmount} onChange={e => setQuoteForm({ ...quoteForm, chargesAmount: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600 md:col-span-3">§8.2 Bedel Kırılımı (opsiyonel — doluysa toplamı sigorta bedeline eşit OLMALI): Mal Bedeli + Navlun + Diğer Masraflar</label>
        <label className="text-xs font-semibold text-slate-600">Mal Bedeli (kırılım)<input className={cn(inp, 'mt-0.5')} value={quoteForm.cargoValue} onChange={e => setQuoteForm({ ...quoteForm, cargoValue: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Navlun (kırılım)<input className={cn(inp, 'mt-0.5')} value={quoteForm.freightValue} onChange={e => setQuoteForm({ ...quoteForm, freightValue: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Diğer Masraflar (kırılım)<input className={cn(inp, 'mt-0.5')} value={quoteForm.otherCharges} onChange={e => setQuoteForm({ ...quoteForm, otherCharges: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Ek Değerleme Oranı (%bp — bilgi)<input className={cn(inp, 'mt-0.5')} value={quoteForm.valuationRatioBp} onChange={e => setQuoteForm({ ...quoteForm, valuationRatioBp: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Muafiyet (Deductible)<input className={cn(inp, 'mt-0.5')} value={quoteForm.deductible} onChange={e => setQuoteForm({ ...quoteForm, deductible: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Franchise (İlk Hasar Payı)<input className={cn(inp, 'mt-0.5')} value={quoteForm.franchise} onChange={e => setQuoteForm({ ...quoteForm, franchise: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Alt Limit (Sub-limit)<input className={cn(inp, 'mt-0.5')} value={quoteForm.subLimit} onChange={e => setQuoteForm({ ...quoteForm, subLimit: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Teminat Limiti<input className={cn(inp, 'mt-0.5')} value={quoteForm.coverageLimit} onChange={e => setQuoteForm({ ...quoteForm, coverageLimit: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Kloz Referansı<input className={cn(inp, 'mt-0.5')} value={quoteForm.clauseReference} onChange={e => setQuoteForm({ ...quoteForm, clauseReference: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Teklif Geçerlilik Tarihi *<input type="date" className={cn(inp, 'mt-0.5')} value={quoteForm.validUntil} onChange={e => setQuoteForm({ ...quoteForm, validUntil: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Poliçe Düzenleme Süresi (gün)<input className={cn(inp, 'mt-0.5')} value={quoteForm.policyIssueDays} onChange={e => setQuoteForm({ ...quoteForm, policyIssueDays: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">İstenen Belgeler (virgülle)<input className={cn(inp, 'mt-0.5')} value={quoteForm.requiredDocs} onChange={e => setQuoteForm({ ...quoteForm, requiredDocs: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600">Ödeme Koşulları<input className={cn(inp, 'mt-0.5')} value={quoteForm.paymentTerms} onChange={e => setQuoteForm({ ...quoteForm, paymentTerms: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600 md:col-span-3">İstisnalar / Özel Şartlar<textarea className={cn(inp, 'mt-0.5')} rows={2} value={quoteForm.exclusions} onChange={e => setQuoteForm({ ...quoteForm, exclusions: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600 md:col-span-3">Risk Koşulları / Notlar<textarea className={cn(inp, 'mt-0.5')} rows={2} value={quoteForm.riskTerms} onChange={e => setQuoteForm({ ...quoteForm, riskTerms: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600 md:col-span-3">Sigorta Bedeli Açıklaması (değerleme yöntemi — CIF+%10 otomatik varsayılmaz)<input className={cn(inp, 'mt-0.5')} value={quoteForm.insuredValueNote} onChange={e => setQuoteForm({ ...quoteForm, insuredValueNote: e.target.value })} /></label>
        <label className="text-xs font-semibold text-slate-600 md:col-span-3">Underwriting Notları<textarea className={cn(inp, 'mt-0.5')} rows={2} value={quoteForm.underwritingNotes} onChange={e => setQuoteForm({ ...quoteForm, underwritingNotes: e.target.value })} /></label>
      </div>
      <div className="mt-3">
        <div className="flex items-center justify-between"><p className="text-sm font-bold text-slate-700">Teminat Satırları ({quoteForm.coverages.length})</p>
          <button className={cn(btn, 'border border-slate-300 bg-white')} onClick={() => setQuoteForm(f => ({ ...f, coverages: [...f.coverages, emptyCov()] }))}><Plus className="h-4 w-4" /> Teminat Ekle</button></div>
        {quoteForm.coverages.map((c, i) => (
          <div key={i} className="mt-2 grid gap-2 rounded-lg border border-slate-200 bg-white p-2 md:grid-cols-12">
            <input className={cn(inp, 'md:col-span-4')} placeholder="Teminat adı (ör. Institute War Clauses)" value={c.name} onChange={e => setQuoteForm(f => ({ ...f, coverages: f.coverages.map((x, j) => j === i ? { ...x, name: e.target.value } : x) }))} />
            <input className={cn(inp, 'md:col-span-3')} placeholder="Açıklama" value={c.description || ''} onChange={e => setQuoteForm(f => ({ ...f, coverages: f.coverages.map((x, j) => j === i ? { ...x, description: e.target.value } : x) }))} />
            <input className={cn(inp, 'md:col-span-1')} placeholder="Limit" value={c.coverageLimit ?? ''} onChange={e => setQuoteForm(f => ({ ...f, coverages: f.coverages.map((x, j) => j === i ? { ...x, coverageLimit: e.target.value === '' ? null : Number(e.target.value) || null } : x) }))} />
            <input className={cn(inp, 'md:col-span-1')} placeholder="Muafiyet" value={c.deductible ?? ''} onChange={e => setQuoteForm(f => ({ ...f, coverages: f.coverages.map((x, j) => j === i ? { ...x, deductible: e.target.value === '' ? null : Number(e.target.value) || null } : x) }))} />
            <input className={cn(inp, 'md:col-span-1')} placeholder="Franchise" value={c.franchise ?? ''} onChange={e => setQuoteForm(f => ({ ...f, coverages: f.coverages.map((x, j) => j === i ? { ...x, franchise: e.target.value === '' ? null : Number(e.target.value) || null } : x) }))} />
            <input className={cn(inp, 'md:col-span-1')} placeholder="Kloz ref" value={c.clauseRef || ''} onChange={e => setQuoteForm(f => ({ ...f, coverages: f.coverages.map((x, j) => j === i ? { ...x, clauseRef: e.target.value } : x) }))} />
            <div className="flex md:col-span-1">
              <input className={cn(inp, 'rounded-r-none')} placeholder="Alt limit" value={c.subLimit ?? ''} onChange={e => setQuoteForm(f => ({ ...f, coverages: f.coverages.map((x, j) => j === i ? { ...x, subLimit: e.target.value === '' ? null : Number(e.target.value) || null } : x) }))} />
              <button className="rounded-r-lg border border-l-0 border-slate-300 px-2 text-red-500 hover:bg-red-50" onClick={() => setQuoteForm(f => ({ ...f, coverages: f.coverages.filter((_, j) => j !== i) }))}><X className="h-4 w-4" /></button>
            </div>
            <input className={cn(inp, 'md:col-span-6')} placeholder="Özel şart" value={c.specialTerms || ''} onChange={e => setQuoteForm(f => ({ ...f, coverages: f.coverages.map((x, j) => j === i ? { ...x, specialTerms: e.target.value } : x) }))} />
            <input className={cn(inp, 'md:col-span-6')} placeholder="İstisnalar (§8.4 satır bazlı)" value={c.exclusions || ''} onChange={e => setQuoteForm(f => ({ ...f, coverages: f.coverages.map((x, j) => j === i ? { ...x, exclusions: e.target.value } : x) }))} />
          </div>
        ))}
      </div>
      {quotePreview && (
        <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50 p-2.5 text-xs text-slate-700">
          <b>§8.7 Teklif Önizleme</b> — net {quotePreview.premium.net} + vergi {quotePreview.premium.tax} + harç {quotePreview.premium.duty ?? 0} + masraf {quotePreview.premium.charges} = <b>brüt {quotePreview.premium.gross}</b> · {quotePreview.coverages.length} teminat satırı · hesap girdilerinizden deterministik (uydurma yok)
        </div>
      )}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        {!quoteTarget.reviseQuoteId && (
          <>
            <button className={cn(btn, 'border border-slate-300')} onClick={() => setQuoteTarget(null)}>Vazgeç</button>
            <button className={cn(btn, 'border border-slate-300 bg-white')} disabled={!quoteTarget.draftQuoteId} onClick={() => act(async () => {
              const r = await apiRequest(`/api/insurance/portal/quotes/${quoteTarget.draftQuoteId}`) as { premium: { net: number | null; tax: number | null; duty: number | null; charges: number | null; gross: number | null }; coverages: { name: string }[] };
              setQuotePreview(r);
            }, '')}>Önizle</button>
            <button className={cn(btn, 'border border-blue-400 text-blue-800 hover:bg-blue-50')} onClick={saveDraft}><FileText className="h-4 w-4" /> Taslak Kaydet</button>
            <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={submitDraft}><Send className="h-4 w-4" /> {quoteTarget.draftQuoteId ? 'Güncelle ve Gönder' : 'Kaydet ve Gönder'}</button>
          </>
        )}
        {quoteTarget.reviseQuoteId && (
          <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => act(async () => { await apiRequest(`/api/insurance/portal/quotes/${quoteTarget.reviseQuoteId}/revise`, { method: 'POST', body: JSON.stringify(quoteBody()) }); setQuoteTarget(null); setQuoteForm(emptyQuoteForm()); }, 'Teklif revizyonu gönderildi — eski versiyon geçmişte korunur')}><Send className="h-4 w-4" /> Revizyonu Gönder</button>
        )}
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
            {TABS.map(([k, l, I]) => (
              <button key={k} className={cn('flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold', tab === k ? 'bg-blue-700' : 'hover:bg-white/10')} onClick={() => { setTab(k); setMenuOpen(false); }}><I className="h-4 w-4" /> {l}</button>
            ))}
          </div>
        )}</div>
      </header>

      {me && !me.internal && me.mfaEnrollmentRequired && <div className="bg-amber-100 px-4 py-2 text-center text-sm font-semibold text-amber-900">MFA zorunlu: acenteniz için çok faktörlü doğrulama açıldı — Ayarlar → Güvenlik bölümünden güvenlik anahtarınızı kaydedin.</div>}
      <div className="mx-auto flex max-w-7xl gap-5 px-4 py-5">
        {/* Sol menü */}
        <aside className="hidden w-56 shrink-0 md:block">
          <nav className="space-y-1">
            {TABS.map(([k, l, I]) => (
              <button key={k} className={cn('flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold', tab === k ? 'bg-blue-700 text-white shadow' : 'text-slate-600 hover:bg-white hover:shadow-sm')} onClick={() => setTab(k)}><I className="h-4 w-4" /> {l}</button>
            ))}
          </nav>
          <p className="mt-4 rounded-lg bg-white/60 p-3 text-[11px] leading-relaxed text-slate-500">Bu portal EXIMERA müşteri kimliğini göstermez; talepler anonimdir. Teklifleriniz yalnız EXIMERA iç birimi tarafından değerlendirilir — başka acentelerin tekliflerini göremezsiniz. Dosyalarınız public'e konmaz.</p>
        </aside>

        {/* İçerik */}
        <main className="min-w-0 flex-1 space-y-4">
          {flash && <div className={cn('rounded-lg border px-4 py-2 text-sm', flash.kind === 'ok' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-800')}>{flash.text}</div>}

          {tab === 'ozet' && overview && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                {([
                  ['Yeni Talep', overview.stats2?.newRequests ?? overview.stats.openAssignments], ['Bekleyen Teklif İşlemi', overview.stats2?.quotePending ?? overview.stats.openAssignments],
                  ['Taslağım', overview.stats2?.quotesDraft ?? 0], ['Gönderilen Teklif', overview.stats.myQuotes], ['Revizyon Bekleyen', overview.stats2?.revisionsPending ?? 0],
                  ['Poliçe Hazırlama', overview.stats2?.policiesToPrepare ?? 0], ['Aktif Poliçe', overview.stats2?.policiesActive ?? overview.stats.myPolicies], ['Süresi Doluyor (30g)', overview.stats2?.policiesExpiring ?? 0],
                  ['Yaklaşan Sevkiyat', overview.stats2?.upcomingShipments ?? 0], ['Açık Hasar', overview.stats2?.claimsOpen ?? 0], ['Eksik Belgeli Dosya', overview.stats2?.docsMissing ?? 0],
                ] as [string, number][]).map(([l, v]) => (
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
                    <div><p className="font-mono text-xs text-slate-500">{detail.rfq.rfqNo} · {dt(detail.rfq.createdAt)} · <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-blue-700">{detail.rfq.myStatusLabel}</span>{detail.rfq.quoteDeadline ? ` · teklif son tarihi: ${detail.rfq.quoteDeadline}` : ''}</p>
                      <h3 className="text-lg font-bold text-slate-900">{detail.rfq.title}</h3></div>
                    <button onClick={() => setDetail(null)}><X className="h-5 w-5 text-slate-400" /></button>
                  </div>
                  <div className="mt-2 grid gap-1.5 text-sm text-slate-700 md:grid-cols-3">
                    <p><b>Emtia:</b> {detail.rfq.commodity || '—'}</p><p><b>GTİP/HS:</b> {detail.rfq.hsCode || '—'}</p><p><b>Taşıma:</b> {TRANSPORT_LABELS[detail.rfq.transportMode || ''] || detail.rfq.transportMode || '—'}</p>
                    <p><b>Incoterms:</b> {detail.rfq.incoterms || '—'}</p><p><b>Çıkış:</b> {detail.rfq.originCountry || '—'} / {detail.rfq.originPort || '—'}</p><p><b>Varış:</b> {detail.rfq.destCountry || '—'} / {detail.rfq.destPort || '—'}</p>
                    <p><b>Rota:</b> {detail.rfq.transitRoute || '—'}</p><p><b>Mal Bedeli:</b> {detail.rfq.cargoValue ? amt(detail.rfq.cargoValue, detail.rfq.currency) : '—'}</p><p><b>Navlun:</b> {detail.rfq.freightValue ? amt(detail.rfq.freightValue, detail.rfq.currency) : '—'}</p>
                    <p><b>İstenen Sigorta Bedeli:</b> {detail.rfq.requestedInsuredValue ? amt(detail.rfq.requestedInsuredValue, detail.rfq.currency) : '— (acente değerlendirir)'}</p><p><b>İstenen Limit:</b> {detail.rfq.requestedLimit ? amt(detail.rfq.requestedLimit, detail.rfq.currency) : '—'}</p><p><b>Ağırlık:</b> {detail.rfq.weightKg ? `${detail.rfq.weightKg.toLocaleString('tr-TR')} kg` : '—'}</p>
                    <p><b>Ambalaj:</b> {detail.rfq.packingType || '—'}</p><p><b>Konteyner:</b> {detail.rfq.containerType || '—'}</p>
                    <p><b>Seyahat:</b> {detail.rfq.voyageStart || '—'} → {detail.rfq.voyageEnd || '—'}</p><p><b>Miktar:</b> {detail.rfq.quantity ?? '—'} {detail.rfq.unit || ''}</p>
                  </div>
                  {detail.rfq.coverageRequested && <p className="mt-2 rounded-lg bg-blue-50 p-2 text-sm text-blue-900"><b>İstenen teminat:</b> {detail.rfq.coverageRequested}</p>}
                  {!!detail.coverages?.length && (
                    <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
                      <p className="text-xs font-bold text-slate-700">İstenen Teminat Satırları</p>
                      {detail.coverages.map((c, i) => <p key={i} className="text-xs text-slate-600">• <b>{c.name}</b>{c.requestedLimit ? ` · limit ${amt(c.requestedLimit, detail.rfq.currency)}` : ''}{c.deductiblePreference ? ` · muafiyet tercihi: ${c.deductiblePreference}` : ''}{c.description ? ` — ${c.description}` : ''}</p>)}
                    </div>
                  )}
                  {detail.rfq.specialNotes && <p className="mt-2 rounded-lg bg-slate-50 p-2 text-sm text-slate-700"><b>Özel riskler/açıklamalar:</b> {detail.rfq.specialNotes}</p>}
                  {!!detail.documents?.length && (
                    <div className="mt-2">
                      <p className="text-xs font-bold text-slate-700">Paylaşılan Talep Belgeleri</p>
                      {detail.documents.map(d => <p key={d.id} className="text-xs text-slate-600">• <a className="text-blue-700 underline" href={`/api/insurance/documents/${d.id}/file`} target="_blank" rel="noreferrer">{d.title}</a> <span className="text-slate-400">[{d.fileName}] {DOC_STATUS_LABELS[d.status] || d.status}</span></p>)}
                    </div>
                  )}
                  {!!detail.items?.length && (
                    <div className="mt-2">
                      <p className="text-xs font-bold text-slate-700">Kalemler (§20 — çok kalemli talep)</p>
                      <div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="border-b border-slate-200 text-left text-slate-500"><th className="py-1 pr-2">#</th><th className="py-1 pr-2">Emtia</th><th className="py-1 pr-2">GTİP</th><th className="py-1 pr-2">Miktar</th><th className="py-1 pr-2">Mal Bedeli</th></tr></thead><tbody>
                        {detail.items.map(it => <tr key={it.id} className="border-b border-slate-100 text-slate-600"><td className="py-1 pr-2">{it.lineNo + 1}</td><td className="py-1 pr-2">{it.commodity || '—'}{it.note ? ` · ${it.note}` : ''}</td><td className="py-1 pr-2 font-mono">{it.hsCode || '—'}</td><td className="py-1 pr-2">{it.quantity ?? '—'} {it.unit || ''}{it.packageCount ? ` · ${it.packageCount} koli` : ''}</td><td className="py-1 pr-2">{it.cargoValue != null ? amt(it.cargoValue, detail.rfq.currency) : '—'}</td></tr>)}
                      </tbody></table></div>
                    </div>
                  )}
                  {!!detail.shipments?.length && (
                    <div className="mt-2">
                      <p className="text-xs font-bold text-slate-700">Sevkiyatlar</p>
                      {detail.shipments.map(sh => <p key={sh.id} className="text-xs text-slate-600">• <span className="font-mono">{sh.shipmentRef}</span> · {sh.originPort || '—'} → {sh.destPort || '—'} · <b>{sh.shipmentStatusLabel}</b> / {sh.insuranceStatusLabel} · yükleme: {sh.estLoadDate || '—'}</p>)}
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap gap-2">
                    {['assigned', 'viewed', 'info_requested'].includes(detail.rfq.myStatus) && !detail.myQuote && (
                      <>
                        <button className={cn(btn, 'bg-emerald-600 text-white hover:bg-emerald-500')} disabled={!canQuote} onClick={() => act(async () => { await apiRequest(`/api/insurance/portal/rfqs/${detail.rfq.id}/accept`, { method: 'POST', body: '{}' }); }, 'Talep kabul edildi — teklif taslağınızı hazırlayabilirsiniz')}><Check className="h-4 w-4" /> Teklif İçin Kabul Et</button>
                        <button className={cn(btn, 'border border-red-200 text-red-700 hover:bg-red-50')} disabled={!canQuote} onClick={() => { const r = window.prompt('Teklif vermememe gerekçesi (EXIMERA ile paylaşılır):'); if (r) void act(async () => { await apiRequest(`/api/insurance/portal/rfqs/${detail.rfq.id}/decline`, { method: 'POST', body: JSON.stringify({ reason: r }) }); }, 'Bilgi kaydedildi'); }}><XCircle className="h-4 w-4" /> Teklif Verme</button>
                        <button className={cn(btn, 'border border-amber-300 text-amber-800 hover:bg-amber-50')} disabled={!canQuote} onClick={() => { const b = window.prompt('Hangi bilgiler eksik?'); if (b) void act(async () => { await apiRequest(`/api/insurance/portal/rfqs/${detail.rfq.id}/info-request`, { method: 'POST', body: JSON.stringify({ body: b }) }); }, 'Ek bilgi talebi gönderildi'); }}><HelpCircle className="h-4 w-4" /> Ek Bilgi İste</button>
                      </>
                    )}
                    {['assigned', 'viewed', 'accepted', 'info_requested'].includes(detail.rfq.myStatus) && !detail.myQuote && canQuote && (
                      <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => startQuote(detail)}><FileText className="h-4 w-4" /> Teklif Taslağı Hazırla</button>
                    )}
                    {detail.myQuote && detail.myQuote.status === 'draft' && canQuote && (
                      <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => startEditDraft(detail.myQuote!)}><FileText className="h-4 w-4" /> Taslağı Düzenle</button>
                    )}
                    {detail.myQuote && detail.myQuote.status === 'draft' && canQuote && (
                      <button className={cn(btn, 'bg-emerald-600 text-white hover:bg-emerald-500')} onClick={() => act(async () => { await apiRequest(`/api/insurance/portal/quotes/${detail.myQuote!.id}/submit`, { method: 'POST', headers: { 'Idempotency-Key': crypto.randomUUID() }, body: '{}' }); }, 'Teklif gönderildi — primler deterministik yeniden hesaplandı')}><Send className="h-4 w-4" /> Taslağı Gönder</button>
                    )}
                    {detail.myQuote && ['submitted', 'revision_requested'].includes(detail.myQuote.status) && ['sent', 'viewed', 'in_preparation', 'quoted', 'under_evaluation'].includes(detail.rfq.status) && canQuote && (
                      <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => startRevise(detail.myQuote!)}><History className="h-4 w-4" /> Teklifi Revize Et</button>
                    )}
                    {detail.myQuote && detail.myQuote.status === 'submitted' && canQuote && (
                      <button className={cn(btn, 'border border-amber-300 text-amber-800 hover:bg-amber-50')} onClick={() => { const r = window.prompt('Geri çekme gerekçesi (EXIMERA onaylar):'); if (r) void act(async () => { await apiRequest(`/api/insurance/portal/quotes/${detail.myQuote!.id}/withdraw-request`, { method: 'POST', body: JSON.stringify({ reason: r }) }); }, 'Geri çekme talebi kaydedildi — EXIMERA onayı bekleniyor'); }}><Undo2 className="h-4 w-4" /> Geri Çekme Talebi</button>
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
                <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase text-slate-500"><th className="px-3 py-2">No</th><th className="px-3 py-2">Talep</th><th className="px-3 py-2">Sigortacı / Branş</th><th className="px-3 py-2">Sigorta Bedeli</th><th className="px-3 py-2">Oran</th><th className="px-3 py-2">Brüt Prim</th><th className="px-3 py-2">Geçerlilik</th><th className="px-3 py-2">Durum</th><th className="px-3 py-2"></th></tr></thead>
                <tbody>
                  {quotes.map(q => (
                    <tr key={q.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="px-3 py-2 font-mono text-xs">{q.quoteNo}<p className="text-slate-400">R{q.revision}</p></td>
                      <td className="px-3 py-2 text-xs">{q.rfqNo || '—'}<p className="text-slate-400">{q.rfqTitle || ''}</p></td>
                      <td className="px-3 py-2">{q.insurerCompany}<p className="text-xs text-slate-400">{branchLabel(q.branch)} {q.iccClause ? `· ${iccLabel(q.iccClause)}` : ''}</p></td>
                      <td className="px-3 py-2">{amt(q.insuredValue, q.currency)}</td>
                      <td className="px-3 py-2">%{q.premiumRatePct}</td>
                      <td className="px-3 py-2 font-bold">{amt(q.grossPremium, q.currency)}</td>
                      <td className="px-3 py-2 text-xs">{q.validUntil}</td>
                      <td className="px-3 py-2"><span className={cn('rounded-full border px-2 py-0.5 text-xs font-semibold', qChipCls(q.status))}>{QUOTE_STATUS_LABELS[q.status] || q.status}</span></td>
                      <td className="px-3 py-2 text-right">
                        {q.status === 'draft' && canQuote && <button className={cn(btn, 'border border-slate-300 bg-white')} onClick={() => { const r = quotes.find(x => x.id === q.id); if (r) { if (r.rfqNo) { void openDetail((r as unknown as { rfqId?: string }).rfqId || ''); } startEditDraft(r); } }}>Düzenle</button>}
                        {q.status === 'draft' && canQuote && <button className={cn(btn, 'bg-emerald-600 text-white')} onClick={() => act(async () => { await apiRequest(`/api/insurance/portal/quotes/${q.id}/submit`, { method: 'POST', body: '{}' }); }, 'Teklif gönderildi')}>Gönder</button>}
                        {q.status === 'submitted' && canQuote && <button className={cn(btn, 'border border-amber-300 text-amber-800')} onClick={() => { const r = window.prompt('Geri çekme gerekçesi:'); if (r) void act(async () => { await apiRequest(`/api/insurance/portal/quotes/${q.id}/withdraw-request`, { method: 'POST', body: JSON.stringify({ reason: r }) }); }, 'Geri çekme talebi kaydedildi'); }}>Geri Çekme Talebi</button>}
                      </td>
                    </tr>
                  ))}
                  {!quotes.length && <tr><td colSpan={9} className="px-3 py-6 text-center text-slate-400">Teklifiniz yok.</td></tr>}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'policeler' && (
            <div className="space-y-3">
              {policyDetail && (
                <div className={cn(card, 'border-blue-200')}>
                  <div className="flex items-start justify-between">
                    <div><p className="font-mono text-xs text-slate-500">{policyDetail.policy.policyNo} · {policyDetail.policy.rfqNo}</p>
                      <h3 className="flex items-center gap-1.5 font-bold text-slate-900"><ScrollText className="h-4 w-4 text-blue-700" /> {policyDetail.policy.insurerCompany} — {branchLabel(policyDetail.policy.branch)}</h3>
                      <span className={cn('mt-1 inline-block rounded-full border px-2 py-0.5 text-xs font-semibold', pChipCls(policyDetail.policy.status))}>{policyDetail.policy.statusLabel}</span></div>
                    <button onClick={() => setPolicyDetail(null)}><X className="h-5 w-5 text-slate-400" /></button>
                  </div>
                  <p className="mt-2 rounded-lg bg-blue-50 p-2 text-xs text-blue-900"><b>İşleyiş:</b> EXIMERA poliçe talimatı açtı → siz (acente) poliçe bilgilerini girer ve belgeleri yüklersiniz → EXIMERA inceler, sigortacı onayı/ödeme aşamalarını işler ve poliçeyi düzenler.</p>
                  {policyDetail.instruction && (
                    <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs text-slate-700">
                      <p className="font-bold">Teklif Talimatı ({policyDetail.instruction.quoteNo})</p>
                      <p>Bedel: {amt(policyDetail.instruction.insuredValue, policyDetail.instruction.currency)} · Oran: %{(Number(policyDetail.instruction.premiumRateBp) / 100).toFixed(2)} · Net: {amt(policyDetail.instruction.netPremium, policyDetail.instruction.currency)} · Brüt: {amt(policyDetail.instruction.grossPremium, policyDetail.instruction.currency)}</p>
                      <p>Kaynak: {policyDetail.instruction.rateSource} · Muafiyet: {amt(policyDetail.instruction.deductible, policyDetail.instruction.currency)}{policyDetail.instruction.policyIssueDays ? ` · düzenleme süresi: ${policyDetail.instruction.policyIssueDays} gün` : ''}</p>
                      {policyDetail.instruction.requiredDocs && <p>İstenen belgeler: {policyDetail.instruction.requiredDocs}</p>}
                      {policyDetail.instruction.riskTerms && <p>Risk koşulları: {policyDetail.instruction.riskTerms}</p>}
                      {policyDetail.instruction.exclusions && <p>İstisnalar: {policyDetail.instruction.exclusions}</p>}
                    </div>
                  )}
                  <div className="mt-2 grid gap-2 md:grid-cols-3">
                    <label className="text-xs font-semibold text-slate-600">Sigorta Şirketi Poliçe No<input className={cn(inp, 'mt-0.5')} defaultValue={policyDetail.policy.insurerPolicyNo || ''} disabled={!canPolicy} onBlur={e => act(async () => { await apiRequest(`/api/insurance/portal/policies/${policyDetail.policy.id}`, { method: 'PATCH', body: JSON.stringify({ insurerPolicyNo: e.target.value }) }); }, 'Kaydedildi')} /></label>
                    <label className="text-xs font-semibold text-slate-600">Sigorta Ettiren<input className={cn(inp, 'mt-0.5')} defaultValue={policyDetail.policy.policyholder || ''} disabled={!canPolicy} onBlur={e => act(async () => { await apiRequest(`/api/insurance/portal/policies/${policyDetail.policy.id}`, { method: 'PATCH', body: JSON.stringify({ policyholder: e.target.value }) }); }, 'Kaydedildi')} /></label>
                    <label className="text-xs font-semibold text-slate-600">Sigortalı<input className={cn(inp, 'mt-0.5')} defaultValue={policyDetail.policy.insuredParty || ''} disabled={!canPolicy} onBlur={e => act(async () => { await apiRequest(`/api/insurance/portal/policies/${policyDetail.policy.id}`, { method: 'PATCH', body: JSON.stringify({ insuredParty: e.target.value }) }); }, 'Kaydedildi')} /></label>
                    <label className="text-xs font-semibold text-slate-600">Lehtar<input className={cn(inp, 'mt-0.5')} defaultValue={policyDetail.policy.beneficiary || ''} disabled={!canPolicy} onBlur={e => act(async () => { await apiRequest(`/api/insurance/portal/policies/${policyDetail.policy.id}`, { method: 'PATCH', body: JSON.stringify({ beneficiary: e.target.value }) }); }, 'Kaydedildi')} /></label>
                    <label className="text-xs font-semibold text-slate-600">Başlangıç<input type="date" className={cn(inp, 'mt-0.5')} defaultValue={policyDetail.policy.startDate || ''} disabled={!canPolicy} onBlur={e => act(async () => { await apiRequest(`/api/insurance/portal/policies/${policyDetail.policy.id}`, { method: 'PATCH', body: JSON.stringify({ startDate: e.target.value }) }); }, 'Kaydedildi')} /></label>
                    <label className="text-xs font-semibold text-slate-600">Bitiş<input type="date" className={cn(inp, 'mt-0.5')} defaultValue={policyDetail.policy.endDate || ''} disabled={!canPolicy} onBlur={e => act(async () => { await apiRequest(`/api/insurance/portal/policies/${policyDetail.policy.id}`, { method: 'PATCH', body: JSON.stringify({ endDate: e.target.value }) }); }, 'Kaydedildi')} /></label>
                  </div>
                  <div className="mt-2 grid gap-1 text-xs text-slate-600 md:grid-cols-4">
                    <p><b>Sigorta Bedeli:</b> {amt(policyDetail.policy.insuredValue, policyDetail.policy.currency)}</p><p><b>Oran:</b> %{(Number(policyDetail.policy.premiumRateBp) / 100).toFixed(2)}</p>
                    <p><b>Net:</b> {amt(policyDetail.policy.netPremium, policyDetail.policy.currency)}</p><p><b>Vergi:</b> {amt(policyDetail.policy.taxAmount || 0, policyDetail.policy.currency)} · <b>Harç:</b> {amt(policyDetail.policy.dutyAmount || 0, policyDetail.policy.currency)} · <b>Masraf:</b> {amt(policyDetail.policy.chargesAmount || 0, policyDetail.policy.currency)}</p><p><b>Brüt Prim:</b> {amt(policyDetail.policy.grossPremium, policyDetail.policy.currency)}</p>
                  </div>
                  {!!policyDetail.policy.coverages.length && <p className="mt-1 text-xs text-slate-600"><b>Teminatlar:</b> {policyDetail.policy.coverages.map(c => c.name).join(' · ')}</p>}
                  <p className="mt-2 text-xs font-bold text-slate-700">Poliçe Belgeleri — belge yükleyin (fatura, packing list, poliçe taslağı…); EXIMERA inceler ve onaylar</p>
                  <div className="space-y-1">{policyDetail.policy.documents.map(d => (
                    <p key={d.id} className="text-xs text-slate-600">• <a className="text-blue-700 underline" href={`/api/insurance/documents/${d.id}/file`} target="_blank" rel="noreferrer">{d.title}</a> <span className="text-slate-400">v{d.versionNo} · {DOC_STATUS_LABELS[d.status] || d.status}{d.reviewNote ? ` · not: ${d.reviewNote}` : ''}</span></p>
                  ))}</div>
                  <div className="mt-1 flex flex-wrap items-end gap-2">
                    <input type="file" className="text-xs" onChange={e => setPolFile(e.target.files?.[0] || null)} />
                    <input className={cn(inp, 'w-48')} placeholder="Belge başlığı" value={polDocTitle} onChange={e => setPolDocTitle(e.target.value)} />
                    <button className={cn(btn, 'bg-blue-700 text-white')} disabled={!canPolicy} onClick={() => act(async () => {
                      if (!polFile) throw new Error('Dosya seçilmedi.');
                      const fd = new FormData(); fd.append('file', polFile); fd.append('title', polDocTitle); fd.append('category', 'policy');
                      await apiUpload(`/api/insurance/portal/policies/${policyDetail.policy.id}/documents`, fd, 'policy');
                      setPolFile(null); setPolDocTitle('');
                    }, 'Belge yüklendi — EXIMERA incelemesine düştü')}>Yükle</button>
                  </div>
                </div>
              )}
              {policies.map(p => (
                <div key={p.id} className={card}>
                  <div className="flex items-start justify-between">
                    <div><p className="font-mono text-xs text-slate-500">{p.policyNo} · {p.rfqNo}</p>
                      <h3 className="flex items-center gap-1.5 font-bold text-slate-900"><ScrollText className="h-4 w-4 text-blue-700" /> {p.insurerCompany} — {branchLabel(p.branch)}</h3></div>
                    <span className={cn('rounded-full border px-2 py-0.5 text-xs font-semibold', pChipCls(p.status))}>{p.statusLabel || POLICY_STATUS_LABELS[p.status] || p.status}</span>
                  </div>
                  <div className="mt-2 grid gap-1 text-sm text-slate-700 md:grid-cols-4">
                    <p><b>Sigorta Bedeli:</b> {amt(p.insuredValue, p.currency)}</p><p><b>Oran:</b> %{(Number(p.premiumRateBp) / 100).toFixed(2)}</p>
                    <p><b>Net:</b> {amt(p.netPremium, p.currency)}</p><p><b>Brüt Prim:</b> {amt(p.grossPremium, p.currency)}</p>
                    <p><b>Kloz:</b> {iccLabel(p.iccClause)}</p><p><b>Muafiyet:</b> {amt(p.deductible, p.currency)}</p>
                    <p><b>Vade:</b> {p.startDate || '—'} → {p.endDate || '—'}</p><p><b>Düzenlenme:</b> {dt(p.issuedAt)}</p>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button className={cn(btn, 'border border-slate-300 bg-white')} onClick={() => void openPolicy(p.id)}>Talimatı / Detayı Aç</button>
                    {['issued', 'active', 'endorsed'].includes(p.status) && (
                      <>
                        <button className={cn(btn, 'border border-slate-300 bg-white')} disabled={!canPolicy} onClick={() => act(async () => {
                          const ref = window.prompt('Sevkiyat referansı (opsiyonel — örn. EXM-SH-2026-900123):', '') || '';
                          const r = await apiRequest(`/api/insurance/portal/policies/${p.id}/certificates`, { method: 'POST', body: JSON.stringify({ shipmentRef: ref || undefined }) }) as { certNo: string };
                          await load();
                          return `Sertifika kaydı açıldı: ${r.certNo} — Belgelerim→Sertifikalar sekmesinden belge yükleyin`;
                        }, 'Sertifika kaydı açıldı')}>Sertifika Aç</button>
                        <button className={cn(btn, 'border border-slate-300 bg-white')} disabled={!canPolicy} onClick={() => act(async () => {
                          const reason = window.prompt('Zeyilname gerekçesi (zorunlu — rota/gemi/tarih/bedel değişikliği…):');
                          if (!reason) throw new Error('Gerekçe zorunlu.');
                          const r = await apiRequest(`/api/insurance/portal/policies/${p.id}/endorsements`, { method: 'POST', body: JSON.stringify({ type: 'route', reason }) }) as { endorsementNo: string };
                          await load();
                          return `Zeyilname talebi ${r.endorsementNo} — EXIMERA iç birimine bildirildi`;
                        }, 'Zeyilname talebi kaydedildi')}>Zeyilname İste</button>
                      </>
                    )}
                  </div>
                </div>
              ))}
              {!policies.length && <div className={card}><p className="text-sm text-slate-400">Poliçeniz yok. Teklifiniz kabul edildiğinde EXIMERA poliçe talimatı açar; bilgileri girip belge yüklersiniz.</p></div>}
            </div>
          )}

          {tab === 'sevkiyatlar' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">Sevkiyat durumu (planlama/yükleme/yolda…) ile sigorta durumu AYRI izlenir. Sigortayı etkileyen alan değişikliklerini güncelleyin — EXIMERA kapsam uyarısı üretir.</p>
              {ships.map(sh => (
                <div key={sh.id} className={card}>
                  <div className="flex items-start justify-between">
                    <div><p className="font-mono text-xs text-slate-500">{sh.shipmentRef} · {sh.policyNo || ''}</p>
                      <h3 className="flex items-center gap-1.5 font-bold text-slate-900"><Ship className="h-4 w-4 text-blue-700" /> {sh.originPort || '—'} → {sh.destPort || '—'}</h3></div>
                    <div className="text-right text-xs"><span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">{sh.shipmentStatusLabel}</span><p className="mt-1 text-slate-500">sigorta: {sh.insuranceStatusLabel}</p></div>
                  </div>
                  <div className="mt-2 grid gap-1 text-xs text-slate-600 md:grid-cols-4">
                    <p><b>Emtia:</b> {sh.commodity || '—'} ({sh.quantity ?? '—'} {sh.unit || ''})</p><p><b>Gemi:</b> {sh.vesselName || '—'} {sh.voyageNo ? `· ${sh.voyageNo}` : ''}</p>
                    <p><b>Konteyner:</b> {sh.containerNo || '—'}</p><p><b>Yükleme:</b> {sh.estLoadDate || '—'} (fiilî: {sh.actLoadDate || '—'})</p>
                  </div>
                  {!!sh.events.length && <details className="mt-1"><summary className="cursor-pointer text-xs font-semibold text-slate-600">Olaylar ({sh.events.length})</summary>{sh.events.map((e, i) => <p key={i} className="text-xs text-slate-500">• {dt(e.createdAt)} [{e.side}] {e.actor}: {e.event} — {e.note}</p>)}</details>}
                  <div className="mt-2 flex flex-wrap gap-2">
                    <select className={cn(inp, 'w-40')} defaultValue="" disabled={!canPolicy} onChange={e => { const to = e.target.value; if (!to) return; void act(async () => { await apiRequest(`/api/insurance/shipments/${sh.id}`, { method: 'PATCH', body: JSON.stringify({ shipmentStatus: to }) }); }, 'Sevkiyat durumu güncellendi'); }}>
                      <option value="">Sevkiyat durumu…</option>{Object.entries(SHIPMENT_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                    <button className={cn(btn, 'border border-slate-300 bg-white')} disabled={!canPolicy} onClick={() => {
                      const ln = window.prompt('Çıkış limanı:', sh.originPort || ''); if (ln === null) return;
                      const dn = window.prompt('Varış limanı:', sh.destPort || ''); if (dn === null) return;
                      void act(async () => { await apiRequest(`/api/insurance/shipments/${sh.id}`, { method: 'PATCH', body: JSON.stringify({ originPort: ln, destPort: dn }) }); }, 'Rota güncellendi — EXIMERA kapsam uyarısı üretebilir');
                    }}>Rota Güncelle</button>
                    <button className={cn(btn, 'border border-slate-300 bg-white')} disabled={!canPolicy} onClick={() => {
                      const q = window.prompt('Emtia miktarı:', String(sh.quantity ?? '')); if (q === null) return;
                      void act(async () => { await apiRequest(`/api/insurance/shipments/${sh.id}`, { method: 'PATCH', body: JSON.stringify({ quantity: Number(q) }) }); }, 'Miktar güncellendi');
                    }}>Miktar Güncelle</button>
                    <button className={cn(btn, 'border border-slate-300 bg-white')} disabled={!canPolicy} onClick={() => {
                      const c = window.prompt('Konteyner no:', sh.containerNo || ''); if (c === null) return;
                      void act(async () => { await apiRequest(`/api/insurance/shipments/${sh.id}`, { method: 'PATCH', body: JSON.stringify({ containerNo: c }) }); }, 'Konteyner güncellendi');
                    }}>Konteyner Güncelle</button>
                    <button className={cn(btn, 'border border-slate-300 bg-white')} disabled={!canPolicy} onClick={() => {
                      const ev = window.prompt('Olay tipi (örn. loading_started, delay, transshipment):'); if (!ev) return;
                      const note = window.prompt('Not:') || '';
                      void act(async () => { await apiRequest(`/api/insurance/shipments/${sh.id}/events`, { method: 'POST', body: JSON.stringify({ event: ev, note }) }); }, 'Olay kaydedildi');
                    }}>Olay Ekle</button>
                  </div>
                </div>
              ))}
              {!ships.length && <div className={card}><p className="text-sm text-slate-400">Sevkiyat kaydı yok — EXIMERA talebe sevkiyat açtığında burada görünür.</p></div>}
            </div>
          )}

          {tab === 'zeyilnameler' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">Akış: EXIMERA zeyilname talebi açar → sigortacı onayı gerekiyorsa işaretlersiniz → poliçe belgesini yüklersiniz → EXIMERA onaylar. Geçmiş korunur.</p>
              {endorsements.map(e => (
                <div key={e.id} className={card}>
                  <div className="flex items-start justify-between">
                    <div><p className="font-mono text-xs text-slate-500">{e.endorsementNo} · {e.policyNo}</p>
                      <h3 className="font-bold text-slate-900">{e.typeLabel}</h3><p className="text-xs text-slate-600">{e.reason}{e.oldValue || e.newValue ? ` (${e.oldValue || '—'} → ${e.newValue || '—'})` : ''}</p></div>
                    <span className={cn('rounded-full border px-2 py-0.5 text-xs font-semibold', e.status === 'approved' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : e.status === 'rejected' || e.status === 'cancelled' ? 'border-red-200 bg-red-50 text-red-700' : 'border-amber-200 bg-amber-50 text-amber-700')}>{e.statusLabel}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-2 text-xs">
                    {(e.extraPremium !== null || e.refundAmount !== null) && <span className="text-slate-600">Ek prim: <b>{amt(e.extraPremium, e.currency)}</b> · İade: <b>{amt(e.refundAmount, e.currency)}</b></span>}
                    {e.notes && <span className="text-slate-400">{e.notes}</span>}
                  </div>
                  {['requested', 'insurer_approval'].includes(e.status) && canPolicy && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {e.status === 'requested' && <button className={cn(btn, 'border border-blue-400 text-blue-800')} onClick={() => act(async () => { const ep = window.prompt('Sigortacıdan gelen ek prim (boş=0):') || undefined; const rf2 = window.prompt('İade tutarı (boş=0):') || undefined; await apiRequest(`/api/insurance/portal/endorsements/${e.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'insurer_approval', extraPremium: ep, refundAmount: rf2 }) }); }, 'Sigortacı onayı bekleniyor durumuna alındı')}>Sigortacıya Bildirdim</button>}
                      {e.status === 'insurer_approval' && (
                        <div className="flex flex-wrap items-end gap-2">
                          <input type="file" className="text-xs" onChange={ev => setEndFile(ev.target.files?.[0] || null)} />
                          <button className={cn(btn, 'bg-blue-700 text-white')} onClick={() => act(async () => {
                            if (!endFile) throw new Error('Zeyilname belgesi seçilmedi.');
                            const fd = new FormData(); fd.append('file', endFile); fd.append('title', `Zeyilname ${e.endorsementNo}`); fd.append('category', 'endorsement');
                            await apiUpload(`/api/insurance/portal/endorsements/${e.id}/documents`, fd, 'endorsement');
                            await apiRequest(`/api/insurance/portal/endorsements/${e.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'document_uploaded' }) });
                            setEndFile(null);
                          }, 'Zeyilname belgesi yüklendi — EXIMERA onayına gönderildi')}>Belge Yükle ve EXIMERA'ya Gönder</button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
              {!endorsements.length && <div className={card}><p className="text-sm text-slate-400">Zeyilname talebi yok.</p></div>}
            </div>
          )}

          {tab === 'hasarlar' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">Hasar dosyalarını EXIMERA açar; durum akışını (sigortacıya bildirim, eksper, belge, karar…) buradan takip eder ve güncellersiniz. Dosya kapatma kararı EXIMERA iç birimindedir. AI tazminat kararı veremez.</p>
              {claims.map(c => (
                <div key={c.id} className={card}>
                  <div className="flex items-start justify-between">
                    <div><p className="font-mono text-xs text-slate-500">{c.claimNo} · {c.policyNo}{c.shipmentRef ? ` · ${c.shipmentRef}` : ''}</p>
                      <p className="text-sm text-slate-700"><b>{c.claimDate}</b> — {c.description}</p>
                      <p className="text-xs text-slate-600">Tahmini tutar: <b>{amt(c.estimatedAmount, c.currency)}</b> · Sigortacı dosya ref: {c.insurerFileRef || '—'}</p></div>
                    <span className={cn('rounded-full border px-2 py-0.5 text-xs font-semibold', c.status === 'closed' ? 'border-slate-200 bg-slate-100 text-slate-600' : c.status === 'rejected' ? 'border-red-200 bg-red-50 text-red-700' : c.status === 'paid' || c.status === 'approved' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700')}>{c.statusLabel}</span>
                  </div>
                  {c.status !== 'closed' && canClaims && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      <select className={cn(inp, 'w-52')} defaultValue="" onChange={e => { const to = e.target.value; if (!to) return; const note = window.prompt('Not (opsiyonel):') || ''; void act(async () => { await apiRequest(`/api/insurance/portal/claims/${c.id}`, { method: 'PATCH', body: JSON.stringify({ status: to, note }) }); }, 'Hasar durumu güncellendi'); }}>
                        <option value="">Durum güncelle…</option>
                        {Object.entries(CLAIM_STATUS_LABELS).filter(([k]) => k !== c.status && k !== 'closed').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                      <button className={cn(btn, 'border border-slate-300 bg-white')} onClick={() => { const r = window.prompt('Sigorta şirketi dosya referansı:', c.insurerFileRef || ''); if (r !== null) void act(async () => { await apiRequest(`/api/insurance/portal/claims/${c.id}`, { method: 'PATCH', body: JSON.stringify({ insurerFileRef: r }) }); }, 'Sigortacı referansı kaydedildi'); }}>Sigortacı Ref Gir</button>
                      <div className="flex items-end gap-1">
                        <input type="file" className="text-xs" onChange={ev => setClFile(ev.target.files?.[0] || null)} />
                        <button className={cn(btn, 'bg-blue-700 text-white')} onClick={() => act(async () => {
                          if (!clFile) throw new Error('Belge seçilmedi.');
                          const fd = new FormData(); fd.append('file', clFile); fd.append('title', `Hasar belgesi — ${c.claimNo}`); fd.append('category', 'claim');
                          await apiUpload(`/api/insurance/portal/claims/${c.id}/documents`, fd, 'claim');
                          setClFile(null);
                        }, 'Hasar belgesi yüklendi')}>Belge Yükle</button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
              {!claims.length && <div className={card}><p className="text-sm text-slate-400">Hasar dosyası yok.</p></div>}
            </div>
          )}

          {tab === 'belgeler' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">Yüklediğiniz ve EXIMERA'nın talep bazında sizinle paylaştığı belgeler. Dosyalar public'e konmaz; yalnız portaldan erişilir.</p>
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase text-slate-500"><th className="px-3 py-2">Başlık</th><th className="px-3 py-2">Kategori</th><th className="px-3 py-2">Dosya</th><th className="px-3 py-2">Sürüm</th><th className="px-3 py-2">Durum</th><th className="px-3 py-2">Tarih</th><th className="px-3 py-2"></th></tr></thead>
                  <tbody>
                    {docs.map(d => (
                      <tr key={d.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="px-3 py-2">{d.title}</td>
                        <td className="px-3 py-2 text-xs text-slate-500">{d.category}</td>
                        <td className="px-3 py-2 font-mono text-xs text-slate-500">{d.fileName}</td>
                        <td className="px-3 py-2 text-center">v{d.versionNo}</td>
                        <td className="px-3 py-2"><span className={cn('rounded-full border px-2 py-0.5 text-xs font-semibold', d.status === 'approved' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : d.status === 'rejected' ? 'border-red-200 bg-red-50 text-red-700' : 'border-amber-200 bg-amber-50 text-amber-700')}>{DOC_STATUS_LABELS[d.status] || d.status}</span>{d.reviewNote ? <p className="text-[11px] text-slate-400">{d.reviewNote}</p> : ''}</td>
                        <td className="px-3 py-2 text-xs">{dt(d.createdAt)}</td>
                        <td className="px-3 py-2 text-right"><a className={cn(btn, 'border border-slate-300 bg-white')} href={`/api/insurance/documents/${d.id}/file`} target="_blank" rel="noreferrer">İndir</a></td>
                      </tr>
                    ))}
                    {!docs.length && <tr><td colSpan={7} className="px-3 py-6 text-center text-slate-400">Belge yok.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'raporlar' && (
        <div className="space-y-4">
          <div className={cn(card, 'flex flex-wrap items-end gap-3')}>
            <label className="text-xs font-semibold text-slate-600">Başlangıç<input type="date" className={cn(inp, 'mt-0.5 w-40')} value={reportFrom} onChange={e => setReportFrom(e.target.value)} /></label>
            <label className="text-xs font-semibold text-slate-600">Bitiş<input type="date" className={cn(inp, 'mt-0.5 w-40')} value={reportTo} onChange={e => setReportTo(e.target.value)} /></label>
            <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => void loadReport()}>Yenile</button>
            <div className="ml-auto flex gap-2">
              <button className={cn(btn, 'border border-slate-300 bg-white')} onClick={() => void dlReport('csv')}>CSV İndir</button>
              <button className={cn(btn, 'border border-slate-300 bg-white')} onClick={() => void dlReport('xlsx')}>Excel İndir</button>
            </div>
          </div>
          {reportLoading && <p className="text-sm text-slate-400">Yükleniyor…</p>}
          {reportData && <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className={card}><p className="text-xs uppercase text-slate-400">Prim Hacmi</p>{reportData.premiumByCurrency.length ? reportData.premiumByCurrency.map(x => <p key={x.currency} className="mt-1 text-lg font-bold text-slate-800">{x.total.toLocaleString('tr-TR')} <span className="text-sm text-slate-500">{x.currency}</span></p>) : <p className="mt-1 text-lg font-bold text-slate-300">—</p>}<p className="mt-0.5 text-xs text-slate-400">{reportData.premiumByCurrency.reduce((a, x) => a + x.policyCount, 0)} düzenlenmiş poliçe</p></div>
              <div className={card}><p className="text-xs uppercase text-slate-400">Teklif Başarısı</p><p className="mt-1 text-lg font-bold text-slate-800">{reportData.quotes.winRatePct === null ? '—' : `%${reportData.quotes.winRatePct}`}</p><p className="mt-0.5 text-xs text-slate-400">{reportData.quotes.submitted} gönderim / {reportData.quotes.selected} kabul</p></div>
              <div className={card}><p className="text-xs uppercase text-slate-400">Yoldaki Sevkiyat</p><p className="mt-1 text-lg font-bold text-slate-800">{reportData.shipmentsInTransit}</p><p className="mt-0.5 text-xs text-slate-400">yükleme/transit/boşaltma</p></div>
              <div className={card}><p className="text-xs uppercase text-slate-400">Açık Hasar</p><p className="mt-1 text-lg font-bold text-slate-800">{reportData.claims.filter(x => !['closed', 'paid'].includes(x.status)).reduce((a, x) => a + x.count, 0)}</p><p className="mt-0.5 text-xs text-slate-400">toplam {reportData.claims.reduce((a, x) => a + x.count, 0)} dosya</p></div>
            </div>
            <div className={card}>
              <h4 className="mb-2 text-sm font-bold text-slate-700">Aylık Prim Dökümü (düzenlenen poliçeler)</h4>
              {reportData.monthly.length ? <table className="w-full text-sm"><thead><tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500"><th className="py-1.5">Ay</th><th>Para Birimi</th><th>Brüt Prim</th><th>Poliçe</th></tr></thead><tbody>
                {reportData.monthly.map((m, i) => <tr key={`${m.month}-${m.currency}-${i}`} className="border-b border-slate-100"><td className="py-1.5">{m.month}</td><td>{m.currency}</td><td className="font-semibold">{m.total.toLocaleString('tr-TR')}</td><td>{m.policyCount}</td></tr>)}
              </tbody></table> : <p className="text-xs text-slate-400">Düzenlenmiş poliçe yok — veri uydurulmaz.</p>}
            </div>
            <div className="grid gap-3 md:grid-cols-3">
              <div className={card}><h4 className="mb-2 text-sm font-bold text-slate-700">Poliçe Durumları</h4>{reportData.policies.length ? reportData.policies.map(x => <p key={x.status} className="flex justify-between text-xs"><span>{x.statusLabel}</span><b>{x.count} · {x.premiumTotal.toLocaleString('tr-TR')}</b></p>) : <p className="text-xs text-slate-400">Kayıt yok.</p>}</div>
              <div className={card}><h4 className="mb-2 text-sm font-bold text-slate-700">Hasarlar</h4>{reportData.claims.length ? reportData.claims.map((x, i) => <p key={`${x.status}-${x.currency}-${i}`} className="flex justify-between text-xs"><span>{x.statusLabel}</span><b>{x.count} · {x.estimatedTotal.toLocaleString('tr-TR')} {x.currency}</b></p>) : <p className="text-xs text-slate-400">Hasar dosyası yok.</p>}</div>
              <div className={card}><h4 className="mb-2 text-sm font-bold text-slate-700">Sertifikalar</h4>{reportData.certificates.length ? reportData.certificates.map(x => <p key={x.status} className="flex justify-between text-xs"><span>{x.statusLabel}</span><b>{x.count}</b></p>) : <p className="text-xs text-slate-400">Sertifika kaydı yok.</p>}</div>
            </div>
          </>}
          <p className="text-xs text-slate-400">Raporlar yalnız gerçek kayıtlardan türetilir — boş dönem uydurma değer göstermez (master §18.2).</p>
        </div>
      )}

      {tab === 'ayarlar' && (
        <div className="space-y-4">
          {profileInfo?.mfaEnrollmentRequired && <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">Acenteniz için MFA (çok faktörlü doğrulama) zorunlu tutuldu — güvenlik anahtarınızı kaydedin.</div>}
          <div className="grid gap-4 md:grid-cols-2">
            <div className={card}>
              <h4 className="mb-3 text-sm font-bold text-slate-700">Profilim — Firma Bilgileri</h4>
              {profileForm && profileInfo ? <>
                <p className="mb-2 text-xs text-slate-400"><b>{profileInfo.agency.name}</b> ({profileInfo.agency.code}) · {profileInfo.agency.status === 'approved' ? 'Onaylı' : profileInfo.agency.status} — ad/vergi no/kod iç birim tarafından yönetilir.</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {([['email', 'E-posta'], ['phone', 'Telefon'], ['contactPerson', 'Yetkili Kişi'], ['city', 'Şehir'], ['website', 'Web Sitesi']] as const).map(([k, l]) => (
                    <label key={k} className="text-xs font-semibold text-slate-600">{l}<input className={cn(inp, 'mt-0.5')} value={profileForm[k]} onChange={e => setProfileForm({ ...profileForm, [k]: e.target.value })} /></label>
                  ))}
                  <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Adres<textarea className={cn(inp, 'mt-0.5')} rows={2} value={profileForm.address} onChange={e => setProfileForm({ ...profileForm, address: e.target.value })} /></label>
                </div>
                <button className={cn(btn, 'mt-3 bg-blue-700 text-white hover:bg-blue-600')} onClick={() => act(async () => { await apiRequest('/api/insurance/portal/profile', { method: 'PATCH', body: JSON.stringify(profileForm) }); void loadSettings(); }, 'Firma bilgileri güncellendi')}>Kaydet</button>
              </> : <p className="text-sm text-slate-400">Yükleniyor…</p>}
            </div>
            <div className={card}>
              <h4 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-slate-700"><Fingerprint className="h-4 w-4" /> Güvenlik — MFA / Passkey</h4>
              <p className="mb-3 text-xs text-slate-500">Güvenlik anahtarınızı kaydedin: bir sonraki girişte parolanızdan sonra ikinci adım olarak doğrulanır (parmak izi, yüz, YubiKey). Anahtar kayıtlıysa 2FA otomatik zorunludur.</p>
              <p className="mb-3 text-xs">Durum: {profileInfo?.mfaRequired ? <b className="text-amber-700">Acente için zorunlu</b> : <span className="text-slate-500">İsteğe bağlı</span>}{profileInfo?.mfaEnrollmentRequired ? ' — kayıt bekleniyor' : ''}</p>
              <button className={cn(btn, 'border border-blue-300 bg-blue-50 text-blue-800')} onClick={() => setPkOpen(true)}><Fingerprint className="h-4 w-4" /> Anahtarları Yönet</button>
            </div>
          </div>
          {profileInfo && (profileInfo.users.find(u => u.username === me?.user.username)?.role === 'ins_agency_owner' || profileInfo.users.find(u => u.username === me?.user.username)?.role === 'ins_agency_admin') && (
            <div className={card}>
              <h4 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-slate-700"><Users className="h-4 w-4" /> Portal Kullanıcıları ({profileInfo.users.length})</h4>
              <table className="w-full text-sm"><thead><tr className="border-b border-slate-200 text-left text-xs uppercase text-slate-500"><th className="py-1.5">Kullanıcı</th><th>Rol</th><th>Durum</th><th></th></tr></thead><tbody>
                {profileInfo.users.map(u => (
                  <tr key={u.username} className="border-b border-slate-100">
                    <td className="py-1.5"><b>{u.username}</b><span className="ml-1 text-xs text-slate-400">{u.email || ''}</span></td>
                    <td className="text-xs">{u.roleLabel}</td>
                    <td><span className={cn('rounded-full border px-2 py-0.5 text-xs font-semibold', u.active ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-red-200 bg-red-50 text-red-700')}>{u.active ? 'Aktif' : 'Kapalı'}</span></td>
                    <td className="py-1 text-right">
                      {u.username !== me?.user.username && <button className={cn(btn, 'mr-1 border border-slate-300 bg-white')} onClick={() => act(async () => { await apiRequest(`/api/insurance/portal/users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ active: !u.active }) }); void loadSettings(); }, u.active ? 'Kullanıcı kapatıldı' : 'Kullanıcı açıldı')}>{u.active ? 'Kapat' : 'Aç'}</button>}
                      {u.username !== me?.user.username && <button className={cn(btn, 'border border-slate-300 bg-white')} onClick={() => act(async () => { const pw = window.prompt(`${u.username} için yeni parola (min 8 karakter):`); if (!pw) return; await apiRequest(`/api/insurance/portal/users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ password: pw }) }); }, 'Parola güncellendi')}>Parola</button>}
                    </td>
                  </tr>
                ))}
              </tbody></table>
              <div className="mt-4 border-t border-slate-200 pt-3">
                <p className="mb-2 text-xs font-bold uppercase text-slate-400">Yeni kullanıcı daveti</p>
                <div className="grid gap-2 sm:grid-cols-5">
                  <input className={inp} placeholder="kullanıcı.adı" value={inviteForm.username} onChange={e => setInviteForm({ ...inviteForm, username: e.target.value })} />
                  <input className={inp} placeholder="Parola (min 8)" type="password" value={inviteForm.password} onChange={e => setInviteForm({ ...inviteForm, password: e.target.value })} />
                  <select className={inp} value={inviteForm.role} onChange={e => setInviteForm({ ...inviteForm, role: e.target.value })}>
                    {[['ins_agency_owner', 'Owner'], ['ins_agency_admin', 'Admin'], ['ins_agency_specialist', 'Teklif Uzmanı'], ['ins_agency_policy', 'Poliçe Uzmanı'], ['ins_agency_claims', 'Hasar Uzmanı']].map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                  </select>
                  <input className={inp} placeholder="E-posta" value={inviteForm.email} onChange={e => setInviteForm({ ...inviteForm, email: e.target.value })} />
                  <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => act(async () => { await apiRequest('/api/insurance/portal/users', { method: 'POST', body: JSON.stringify(inviteForm) }); setInviteForm({ username: '', password: '', role: 'ins_agency_policy', email: '' }); void loadSettings(); }, 'Kullanıcı davet edildi')}>Davet Et</button>
                </div>
                <p className="mt-1 text-xs text-slate-400">Kullanıcı adı/parola buraya girdiğiniz bilgilerle oluşturulur; kullanıcı ilk girişte değiştirebilir. Son aktif yönetici yetkisi sistemce korunur.</p>
              </div>
            </div>
          )}
          <div className={card}>
            <h4 className="mb-3 text-sm font-bold text-slate-700">Bildirim Tercihleri</h4>
            <p className="mb-2 text-xs text-slate-500">İşaretlediğiniz olaylar için portal bildirimi almazsınız (acil olaylar yine de talep geçmişine kaydedilir).</p>
            <div className="grid gap-1.5 sm:grid-cols-3">
              {PREF_EVENT_CATALOG.map(([k, l]) => (
                <label key={k} className={cn('flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs', (prefsDirty || []).includes(k) ? 'border-slate-300 bg-slate-50' : 'border-slate-200')}>
                  <input type="checkbox" checked={(prefsDirty || []).includes(k)} onChange={e => setPrefsDirty(e.target.checked ? [...(prefsDirty || []), k] : (prefsDirty || []).filter(x => x !== k))} />
                  <span>{l}</span>
                </label>
              ))}
            </div>
            <button className={cn(btn, 'mt-3 bg-blue-700 text-white hover:bg-blue-600')} onClick={() => act(async () => { await apiRequest('/api/insurance/portal/prefs', { method: 'PATCH', body: JSON.stringify({ mutedEvents: prefsDirty || [] }) }); }, 'Bildirim tercihleri kaydedildi')}>Tercihleri Kaydet</button>
          </div>
        </div>
      )}

          {tab === 'sertifikalar' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">Sigorta sertifikaları (§10.3/§22.1): düzenlenmiş poliçeniz için sertifika kaydı açar, belgeyi yüklersiniz, EXIMERA onaylar. Onaylanmadan işlem tamamlanmış sayılmaz.</p>
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase text-slate-500"><th className="px-3 py-2">Sertifika No</th><th className="px-3 py-2">Poliçe</th><th className="px-3 py-2">Sevkiyat</th><th className="px-3 py-2">Durum</th><th className="px-3 py-2">Karar</th><th className="px-3 py-2">Tarih</th><th className="px-3 py-2"></th></tr></thead>
                  <tbody>
                    {certs.map(c => (
                      <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="px-3 py-2 font-mono">{c.certNo}</td>
                        <td className="px-3 py-2 font-mono text-xs">{c.policyNo}</td>
                        <td className="px-3 py-2 text-xs">{c.shipmentRef || '—'}</td>
                        <td className="px-3 py-2"><span className={cn('rounded-full border px-2 py-0.5 text-xs font-semibold', c.status === 'approved' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : c.status === 'rejected' ? 'border-red-200 bg-red-50 text-red-700' : 'border-amber-200 bg-amber-50 text-amber-700')}>{c.statusLabel}</span></td>
                        <td className="px-3 py-2 text-xs text-slate-500">{c.reviewedBy ? `${c.reviewedBy}${c.reviewNote ? `: ${c.reviewNote}` : ''}` : '—'}</td>
                        <td className="px-3 py-2 text-xs">{dt(c.createdAt)}</td>
                        <td className="px-3 py-2 text-right">
                          {c.docId && <a className={cn(btn, 'border border-slate-300 bg-white')} href={`/api/insurance/documents/${c.docId}/file`} target="_blank" rel="noreferrer">Belge</a>}
                          {c.status !== 'approved' && (
                            <label className={cn(btn, 'ml-1 inline-block cursor-pointer border border-slate-300 bg-white')} htmlFor={`certfile-${c.id}`}>
                              {c.docId ? 'Belge Güncelle' : 'Belge Yükle'}
                              <input id={`certfile-${c.id}`} type="file" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) void (async () => { try { const fd = new FormData(); fd.append('file', f); fd.append('title', `Sertifika ${c.certNo}`); await apiUpload(`/api/insurance/portal/certificates/${c.id}/documents`, fd, 'certificate'); await load(); notify('ok', 'Sertifika belgesi yüklendi — EXIMERA onayına düştü'); } catch (er) { notify('err', er instanceof Error ? er.message : 'Yükleme hatası'); } })(); }} />
                            </label>
                          )}
                        </td>
                      </tr>
                    ))}
                    {!certs.length && <tr><td colSpan={7} className="px-3 py-6 text-center text-slate-400">Sertifika kaydı yok — Poliçelerim sekmesinden "Sertifika Aç" ile başlatın.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'bildirimler' && (
        <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h4 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-700">Mesajlarım (tüm taleplerdeki konuşmalar — §15)</h4>
          {msgs.length ? <div className="max-h-64 space-y-2 overflow-y-auto">{msgs.map(m => (
            <div key={m.id} className="rounded-lg border border-slate-200 p-2.5 text-sm">
              <p className="text-xs text-slate-400">{m.rfqNo} — {m.rfqTitle || ''} · {m.createdAt?.slice(0, 16).replace('T', ' ')} · {m.authorSide === 'agency' ? `${m.authorName} (siz)` : `EXIMERA (${m.authorName})`}</p>
              <p className="mt-1 text-slate-700">{m.body}</p>
            </div>
          ))}</div> : <p className="text-xs text-slate-400">Henüz mesaj yok — talep detayından iç birime yazabilirsiniz.</p>}
        </div>
      )}

          {tab === 'bildirimler' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-500">EXIMERA iç biriminden ve sistemden bildirimler (master §16). E-posta kanalı SMTP yapılandırılınca otomatik gönderilir; yapılandırma yoksa kuyrukta bekletilir (varsayım yok).</p>
                <button className={cn(btn, 'border border-slate-300 bg-white')} disabled={!notifUnread} onClick={() => act(async () => { await apiRequest('/api/insurance/notifications/read-all', { method: 'POST' }); await load(); }, 'Tüm bildirimler okundu')}>Tümünü okundu işaretle</button>
              </div>
              <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                <table className="w-full text-sm">
                  <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase text-slate-500"><th className="px-3 py-2"></th><th className="px-3 py-2">Bildirim</th><th className="px-3 py-2">Olay</th><th className="px-3 py-2">Zaman</th><th className="px-3 py-2">E-posta</th><th className="px-3 py-2"></th></tr></thead>
                  <tbody>
                    {notifs.map(n => (
                      <tr key={n.id} className={cn('border-b border-slate-100', !n.readAt && 'bg-blue-50/40 font-semibold')}>
                        <td className="px-3 py-2">{!n.readAt ? <span className="inline-block h-2 w-2 rounded-full bg-blue-700" /> : ''}</td>
                        <td className="px-3 py-2">{n.title}{n.body ? <p className="text-xs font-normal text-slate-500">{n.body}</p> : ''}</td>
                        <td className="px-3 py-2 font-mono text-xs text-slate-400">{n.event}</td>
                        <td className="px-3 py-2 text-xs">{dt(n.createdAt)}</td>
                        <td className="px-3 py-2 text-xs">{n.emailStatus === 'sent' ? 'gönderildi' : n.emailStatus === 'pending' ? 'kuyrukta' : n.emailStatus === 'failed' ? 'hata' : 'SMTP kapalı'}</td>
                        <td className="px-3 py-2 text-right">{!n.readAt && <button className={cn(btn, 'border border-slate-300 bg-white')} onClick={() => act(async () => { await apiRequest(`/api/insurance/notifications/${n.id}/read`, { method: 'POST' }); await load(); }, 'Okundu')}>Okundu</button>}</td>
                      </tr>
                    ))}
                    {!notifs.length && <tr><td colSpan={6} className="px-3 py-6 text-center text-slate-400">Bildirim yok.</td></tr>}
                  </tbody>
                </table>
              </div>
              <p className="text-xs text-slate-400">Okunmadı: {notifUnread}</p>
            </div>
          )}

          {tab === 'teklifler' && quoteTarget && <p className="text-xs text-slate-400">Teklif formu "Sigorta Taleplerim" sekmesinde açık — oradan tamamlayın.</p>}
          {!overview && <div className={card}><p className="text-sm text-slate-400">Yükleniyor…</p></div>}
          <PortalPasskeyModal open={pkOpen} onClose={() => { setPkOpen(false); if (tab === 'ayarlar') void loadSettings(); }} flash={m => notify('ok', m)} />
        </main>
      </div>
    </div>
  );
}
