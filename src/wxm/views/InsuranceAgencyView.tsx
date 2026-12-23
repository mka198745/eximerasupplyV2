/**
 * EXIMERA Admin — Sigorta Acenteleri Portalı Yönetimi (v50, revize master prompt uyumu)
 *
 * Admin panel oturumu insSession köprüsüyle /api/insurance/* uçlarına İÇ BİRİM
 * olarak yetkilidir: acente kaydı + kullanıcıları, zengin anonim sigorta RFQ
 * (EXM-INS-2026-NNNNNN) oluşturma + istenen teminat satırları + belge ekleri +
 * paralel dağıtım, teklif karşılaştırma + SEÇİM (insan kararı — otomatik seçim yok,
 * master §20), POLİÇE TALİMATI → acente girer/belge yükler → EXIMERA onaylar
 * (10 durum), sevkiyat bazlı takip (insurance_status ≠ shipment_status + olaylar
 * + 8 uyarı kuralı), zeyilname akışı, hasar dosyaları (12 durum) ve faaliyet
 * günlüğü. Acente izolasyonu backend'de zorlanır — bu yüzey tüm acenteleri görür;
 * acente yüzeyi (InsuranceAgencyPortal) yalnız kendi verisini.
 */
import { useState, useEffect, useCallback } from 'react';
import {
  ShieldCheck, Building2, Plus, RefreshCw, Users, Activity, Search,
  X, Check, KeyRound, Send, Scale, ScrollText, BadgeCheck, FileText, Ship, Waves, AlertTriangle, Bot, Bell, BadgeCheck as CertIcon, Plug, RotateCw, Play, BarChart3, FolderOpen, Server,
} from 'lucide-react';
import { apiRequest, getStoredAuthToken } from '../../utils/databaseState';
import { cn } from '../../utils/cn';

interface AgencyRow { id: string; code: string | null; name: string; legalName: string | null; country: string | null; city: string | null; taxId: string | null; email: string | null; phone: string | null; contactPerson: string | null; website: string | null; address: string | null; notes: string | null; status: string; active: boolean; createdAt: string; users: number; rfqs: number; branches?: string[]; mfaRequired?: boolean }
interface AgencyUserRow { id: string; username: string; role: string; roleLabel: string; active: boolean; email: string | null; createdAt: string }
interface RfqRow { id: string; rfqNo: string; title: string; commodity: string | null; transportMode: string | null; originCountry: string | null; originPort: string | null; destCountry: string | null; destPort: string | null; cargoValue: number | null; currency: string; status: string; priority: string; createdAt: string; agenciesCount: number; quotesCount: number; internalNotes?: string | null }
interface AssignmentRow { id: string; agencyId: string; agencyName: string; status: string; statusLabel: string; viewedAt: string | null; respondedAt: string | null; createdAt: string }
interface CoverageRow { id?: string; name: string; description?: string | null; coverageLimit: number | null; deductible: number | null; franchise?: number | null; subLimit?: number | null; specialTerms?: string | null; clauseRef?: string | null }
interface QuoteCompare { id: string; quoteNo: string; revision: number; status: string; agencyId: string; agencyName: string; insurerCompany: string; branch: string; iccClause: string | null; insuredValue: number | null; currency: string; premiumRateBp: number; premiumRatePct: number; rateSource: string; netPremium: number | null; taxBp: number; taxAmount: number | null; dutyAmount: number | null; chargesAmount: number | null; grossPremium: number | null; deductible: number | null; coverageLimit: number | null; paymentTerms: string | null; underwritingNotes: string | null; validUntil: string; coverages?: CoverageRow[] }
interface MessageRow { id: string; agencyId: string | null; authorSide: string; authorName: string; body: string; createdAt: string }
interface DocRow { id: string; category: string; title: string; docType: string | null; fileName: string; mimeType: string | null; fileSize: number | null; versionNo: number; docDate: string | null; status: string; reviewNote: string | null; uploadedBy?: string | null; uploadedSide?: string; shareWithAgency?: boolean; createdAt: string }
interface ShipEvent { event: string; note: string | null; actor: string | null; side: string; createdAt: string }
interface ShipRow { id: string; shipmentRef: string; commodity: string | null; quantity: number | null; unit: string | null; insuredValue: number | null; currency: string | null; transportMode: string | null; originPort: string | null; destPort: string | null; vesselName: string | null; voyageNo: string | null; containerNo: string | null; estLoadDate: string | null; actLoadDate: string | null; estArrivalDate: string | null; actArrivalDate: string | null; insuranceStatus: string; insuranceStatusLabel: string; shipmentStatus: string; shipmentStatusLabel: string; createdAt: string; events: ShipEvent[] }
interface ReqCovRow { id: string; name: string; description: string | null; specialConditions: string | null; requestedLimit: number | null; deductiblePreference: string | null; seq: number }
interface RfqDetail { rfq: RfqRow & { productDesc: string | null; hsCode: string | null; incoterms: string | null; gtipVerified?: number | null; originCountry: string | null; destCountry: string | null; transitRoute: string | null; packingType: string | null; containerType: string | null; quantity: number | null; unit: string | null; weightKg: number | null; coverageRequested: string | null; requestedLimit: number | null; voyageStart: string | null; voyageEnd: string | null; specialNotes: string | null; eximeraRef?: string | null }; assignments: AssignmentRow[]; quotes: QuoteCompare[]; messages: MessageRow[]; history?: { id: string; fromStatus: string | null; toStatus: string; actor: string | null; note: string | null; createdAt: string }[];
coverages?: ReqCovRow[]; items?: { id: string; lineNo: number; commodity: string | null; hsCode: string | null; quantity: number | null; unit: string | null; packageCount: number | null; grossWeightKg: number | null; cargoValue: number | null; note: string | null }[]; shipments?: ShipRow[]; documents?: DocRow[] }
interface PolicyRow { id: string; policyNo: string; rfqNo: string; agencyId: string; agencyName: string; insurerCompany: string; branch: string; iccClause: string | null; insuredValue: number | null; currency: string; premiumRatePct: number; rateSource: string | null; netPremium: number | null; taxAmount: number | null; dutyAmount: number | null; chargesAmount: number | null; grossPremium: number | null; deductible: number | null; coverageLimit: number | null; startDate: string; endDate: string; status: string; issuedBy: string | null; issuedAt: string | null; notes: string | null; createdAt: string; coverages?: CoverageRow[]; insurerPolicyNo?: string | null }
interface EndorsementRow { id: string; endorsementNo: string; policyId: string; policyNo: string; insurerPolicyNo?: string | null; agencyName: string; type: string; typeLabel: string; reason: string; oldValue: string | null; newValue: string | null; extraPremium: number | null; refundAmount: number | null; currency: string; status: string; statusLabel: string; requestedSource?: string; requestedBy: string | null; requestedAt: string; respondedAt?: string | null; decidedAt?: string | null; notes: string | null }
interface ClaimRow { id: string; claimNo: string; policyId: string; policyNo: string; rfqNo?: string; agencyName?: string; shipmentRef: string | null; claimDate: string; description: string; estimatedAmount: number | null; currency: string; status: string; statusLabel: string; insurerFileRef: string | null; createdAt: string }
interface QuoteRow { id: string; quoteNo: string; rfqId: string; rfqNo: string; revision: number; agencyName: string; insurerCompany: string; branch: string; iccClause: string | null; insuredValue: number | null; currency: string; premiumRateBp: number; rateSource: string; netPremium: number | null; grossPremium: number | null; validUntil: string; status: string; statusLabel: string; createdAt: string }
interface TrackingRow { requestId: string; rfqNo: string; eximeraRef: string | null; title: string; currency: string; agencyName: string | null; quoteNo: string | null; grossPremium: number | null; policyId: string | null; policyNo: string | null; insurerPolicyNo: string | null; policyStatus: string | null; policyStatusLabel: string | null; startDate: string | null; endDate: string | null; policyValue: number | null; shipmentId: string | null; shipmentRef: string | null; shipmentValue: number | null; insuranceStatus: string | null; insuranceStatusLabel: string | null; shipmentStatus: string | null; shipmentStatusLabel: string | null; estLoadDate: string | null; actLoadDate: string | null; estArrivalDate: string | null; actArrivalDate: string | null; claimStatus: string | null; claimStatusLabel: string | null; lastActivity: string }
interface AlertRow { id: string; alertType: string; severity: string; message: string; status: string; rfqNo: string | null; policyNo: string | null; shipmentRef: string | null; createdAt: string; resolvedAt: string | null }
interface PolicyDetail extends PolicyRow { history?: { id: string; fromStatus: string | null; toStatus: string; actor: string | null; note: string | null; createdAt: string }[]; endorsements?: { id: string; endorsementNo: string; type: string; status: string; requestedAt: string; extraPremium: number | null }[]; claims?: { id: string; claimNo: string; status: string; claimDate: string }[]; documents?: DocRow[]; policyholder?: string | null; insuredParty?: string | null; beneficiary?: string | null }
interface AuditEntry { id: string; action: string; agencyName: string | null; actor: string; payload: Record<string, unknown>; createdAt: string }
interface NotifRow { id: string; event: string; entityType: string; entityId: string | null; title: string; body: string | null; emailStatus: string; readAt: string | null; createdAt: string }
interface TaskRow { id: string; assignedTo: string; entityType: string | null; entityId: string | null; title: string; dueAt: string | null; status: string; createdBy: string | null; createdAt: string }
interface IntegOverview {
  settings: { enabled: boolean; mode: 'mock' | 'live'; coreUrl: string; replayWindowSec: number; maxAttempts: number; hasSecret: boolean; secretMasked: string | null };
  inbox: Record<string, number>; outbox: Record<string, number>; jobs: Record<string, number>;
  apiEvents24h: number;
  lastInbound: { at: string; endpoint: string; statusCode: number; eventType: string | null } | null;
  lastOutbound: { at: string; endpoint: string; statusCode: number; eventType: string | null } | null;
  supportedInboundTypes: string[];
}
interface AdminReport { filters: { from: string | null; to: string | null }; requests: { byStatus: { status: string; statusLabel: string; count: number }[]; byPriority: { priority: string; count: number }[] }; quotes: { byStatus: { status: string; statusLabel: string; count: number }[]; submitted: number; selected: number; winRatePct: number | null }; policies: { status: string; statusLabel: string; count: number; premiumTotal: number }[]; premiumByCurrency: { currency: string; total: number; policyCount: number }[]; monthly: { month: string; currency: string; total: number; policyCount: number }[]; claims: { status: string; statusLabel: string; count: number }[]; certificates: { status: string; statusLabel: string; count: number }[]; shipmentsInTransit: number; agencyPerformance: { agencyId: string; agencyName: string; submitted: number; selected: number; winRatePct: number | null; policies: number }[] }
interface AdminDocRow { id: string; category: string; categoryLabel: string; title: string; docType: string | null; fileName: string; mimeType: string; fileSize: number; versionNo: number; docDate: string | null; status: string; reviewNote: string | null; uploadedBy: string; uploadedSide: string; shareWithAgency: boolean; createdAt: string; requestId: string | null; policyId: string | null; claimId: string | null; endorsementId: string | null; rfqNo: string | null; policyNo: string | null; claimNo: string | null }
interface AdminSysInfo { smtp: { enabled: boolean; host: string | null; port: number | null; from: string | null; status: string }; integration: { enabled: boolean; mode: string; hasSecret: boolean; coreUrl: string; replayWindowSec: number; maxAttempts: number }; series: { prefix: string; label: string; issued: number; nextNo: string }[]; counts: { auditEntries: number; notifications: number; schemaVersion: number } }
interface IntegInboxRow { id: string; eventId: string; eventType: string; occurredAt: string | null; signatureValid: boolean; status: string; note: string | null; processedAt: string | null; createdAt: string }
interface IntegOutboxRow { id: string; eventType: string; entityType: string; entityId: string; status: string; attempts: number; lastError: string | null; deliveredAt: string | null; createdAt: string }
interface IntegJobRow { id: string; type: string; status: string; attempts: number; maxAttempts: number; nextRunAt: string | null; lastError: string | null; createdAt: string }
interface IntegEventRow { id: string; direction: string; endpoint: string; eventId: string | null; eventType: string | null; signatureValid: boolean | null; statusCode: number; responseSummary: string | null; error: string | null; createdAt: string }
interface CertRow { id: string; certNo: string; policyNo: string; agencyName: string; shipmentRef: string | null; status: string; statusLabel: string; docId: string | null; reviewedBy: string | null; reviewedAt: string | null; reviewNote: string | null; createdAt: string }
interface AssistTrk { expiringPolicies: { policyNo: string; endDate: string; status: string; agencyName: string }[]; shipmentsWithoutPolicy: { shipmentRef: string; commodity: string | null; insuranceStatus: string; estLoadDate: string | null }[]; missingCertificates: { policyNo: string; status: string; agencyName: string }[]; pendingEndorsements: { endorsementNo: string; status: string; policyNo: string }[]; claimWaiting: { claimNo: string; status: string; daysOpen: number }[]; note: string }
interface DashStats { agenciesTotal: number; agenciesActive: number; rfqsOpen: number; rfqsAwarded: number; quotesSubmitted: number; quotesSelected: number; policiesActive: number; policiesIssued: number; requestsTotal?: number; requestsNew?: number; quotesAwaiting?: number; revisionsPending?: number; policiesPreparation?: number; shipmentsInTransit?: number; policiesExpiring?: number; claimsOpen?: number; missingDocs?: number }

const RFQ_STATUS_LABELS: Record<string, string> = { draft: 'Taslak', sent: 'Gönderildi', viewed: 'Görüntülendi', in_preparation: 'Teklif Hazırlanıyor', quoted: 'Teklif Verildi', under_evaluation: 'Değerlendiriliyor', awarded: 'Seçim Yapıldı', closed: 'Kapandı', expired: 'Süresi Doldu', cancelled: 'İptal Edildi' };
const QUOTE_STATUS_LABELS: Record<string, string> = { draft: 'Taslak', submitted: 'Teklif Gönderildi', revision_requested: 'Revizyon İstendi', selected: 'Kabul Edildi', not_selected: 'Seçilmedi', expired: 'Süresi Doldu', withdraw_requested: 'Geri Çekme Talebi', withdrawn: 'Geri Çekildi' };
const POLICY_STATUS_LABELS: Record<string, string> = { preparation: 'Hazırlanıyor (Talimat)', pending_insurer: 'Sigortacı Onayı Bekliyor', pending_documents: 'Belge Bekleniyor', pending_payment: 'Ödeme Bekleniyor', issued: 'Düzenlendi', active: 'Yürürlükte', endorsed: 'Zeyilnameli', expired: 'Süresi Doldu', cancelled: 'İptal Edildi', closed: 'Kapandı' };
const POLICY_TRANSITIONS: Record<string, string[]> = { preparation: ['pending_insurer', 'pending_documents', 'pending_payment', 'issued', 'cancelled'], pending_insurer: ['pending_documents', 'pending_payment', 'issued', 'cancelled'], pending_documents: ['pending_payment', 'issued', 'cancelled'], pending_payment: ['issued', 'cancelled'], issued: ['active', 'expired', 'cancelled'], active: ['endorsed', 'closed', 'expired'], endorsed: ['active', 'closed', 'expired'], expired: ['active'], cancelled: [], closed: [] };
const AGENCY_STATUS_LABELS: Record<string, string> = { draft: 'Taslak', submitted: 'Başvuru', additional_info: 'Ek Bilgi Bekliyor', approved: 'Onaylı', rejected: 'Reddedildi', suspended: 'Askıda', expired: 'Süresi Doldu' };
const SHIPMENT_STATUS_LABELS: Record<string, string> = { planned: 'Planlandı', loading: 'Yükleniyor', in_transit: 'Yolda', arrived: 'Vardı', delivered: 'Teslim Edildi', closed: 'Kapandı' };
const CLAIM_STATUS_LABELS: Record<string, string> = { reported: 'Bildirildi', submitted_to_insurer: 'Sigortacıya Bildirildi', under_review: 'İnceleniyor', survey_required: 'Eksper Gerekli', documents_required: 'Belge Bekleniyor', assessment_in_progress: 'Değerlendirmede', approved: 'Onaylandı', partially_approved: 'Kısmen Onaylandı', rejected: 'Reddedildi', payment_pending: 'Ödeme Bekleniyor', paid: 'Ödendi', closed: 'Kapandı' };
const ENDORSEMENT_STATUS_LABELS: Record<string, string> = { requested: 'Talep Edildi', insurer_approval: 'Sigortacı Onayı Bekleniyor', document_uploaded: 'Belge Yüklendi', approved: 'Onaylandı', rejected: 'Reddedildi', cancelled: 'İptal Edildi' };
const ENDORSEMENT_TYPES: [string, string][] = [['route', 'Rota Değişikliği'], ['vessel', 'Gemi Değişikliği'], ['container', 'Konteyner Değişikliği'], ['date', 'Sevkiyat Tarihi Değişikliği'], ['value', 'Sigorta Bedeli Değişikliği'], ['quantity', 'Miktar Değişikliği'], ['coverage', 'Teminat Değişikliği'], ['beneficiary', 'Lehtar Değişikliği'], ['cancellation', 'Poliçe İptali'], ['other', 'Diğer']];
const DOC_CATEGORIES: [string, string][] = [['request', 'Talep'], ['cargo', 'Emtia'], ['shipment', 'Sevkiyat'], ['quote', 'Teklif'], ['policy', 'Poliçe'], ['certificate', 'Sertifika'], ['endorsement', 'Zeyilname'], ['claim', 'Hasar'], ['payment', 'Ödeme'], ['other', 'Diğer']];
const DOC_STATUS_LABELS: Record<string, string> = { pending: 'İnceleme Bekliyor', approved: 'Onaylı', rejected: 'Reddedildi' };
const ALERT_TYPE_LABELS: Record<string, string> = { policy_missing: 'Poliçe Eksik', date_mismatch: 'Tarih Uyumsuzluğu', value_mismatch: 'Bedel Uyumsuzluğu', quantity_changed: 'Miktar Değişikliği', route_changed: 'Rota Değişikliği', container_changed: 'Konteyner Değişikliği', scope_change: 'Kapsam Değişikliği', policy_expiring: 'Poliçe Süresi Doluyor' };
const INS_ROLES: [string, string][] = [
  ['ins_agency_owner', 'Acente Sahibi'], ['ins_agency_admin', 'Acente Yöneticisi'], ['ins_agency_specialist', 'Sigorta Uzmanı'],
  ['ins_agency_policy', 'Poliçe Uzmanı'], ['ins_agency_claims', 'Hasar Uzmanı'], ['ins_agency_accounting', 'Muhasebe'], ['ins_agency_docs', 'Doküman Kontrolörü'], ['ins_agency_readonly', 'Salt Okunur'],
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
const qChipCls = (st: string) => st === 'selected' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : st === 'not_selected' || st === 'withdrawn' || st === 'rejected' ? 'bg-red-50 text-red-700 border-red-200' : st === 'revision_requested' || st === 'withdraw_requested' ? 'bg-amber-50 text-amber-700 border-amber-200' : st === 'draft' ? 'bg-slate-100 text-slate-600 border-slate-200' : 'bg-blue-50 text-blue-700 border-blue-200';
const pChipCls = (st: string) => st === 'active' || st === 'endorsed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : st === 'issued' ? 'bg-blue-50 text-blue-700 border-blue-200' : st === 'cancelled' || st === 'expired' ? 'bg-red-50 text-red-700 border-red-200' : st === 'preparation' || st === 'pending_insurer' || st === 'pending_documents' || st === 'pending_payment' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-100 text-slate-600 border-slate-200';
const agChipCls = (st: string) => st === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : st === 'suspended' || st === 'rejected' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-700 border-amber-200';
const sevCls = (s: string) => s === 'critical' ? 'bg-red-50 text-red-800 border-red-200' : s === 'warning' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-blue-50 text-blue-800 border-blue-200';

/** Multipart dosya yükleme — apiRequest JSON Content-Type zorladığından ayrıdır (master §4: dosyalar public'e konmaz). */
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

const emptyRfqForm = () => ({
  title: '', commodity: '', productDesc: '', hsCode: '', transportMode: 'sea', incoterms: '', incotermsNamedPlace: '', productionCountry: '',
  originCountry: '', originPort: '', destCountry: '', destPort: '', transitRoute: '',
  packingType: '', containerType: '', quantity: '', unit: '', weightKg: '', cargoValue: '', currency: 'USD',
  freightValue: '', otherCharges: '', requestedInsuredValue: '', eximeraRef: '', quoteDeadline: '',
  coverageRequested: '', requestedLimit: '', voyageStart: '', voyageEnd: '', specialNotes: '', internalNotes: '', priority: 'normal',
});
const INS_BRANCH_LABELS: Record<string, string> = {
  cargo_commodity: 'Nakliyat Emtia', marine_cargo: 'Marine Cargo', icc_a: 'ICC (A)', icc_b: 'ICC (B)', icc_c: 'ICC (C)',
  war_risks: 'War Risks', strikes_risks: 'Strikes', project_cargo: 'Project Cargo', heavy_lift: 'Heavy Lift',
  break_bulk: 'Break Bulk', container_cargo: 'Container', reefer_cargo: 'Reefer', inland_transit: 'Inland Transit',
  w2w_cover: 'W2W Cover', warehouse: 'Warehouse', depot: 'Depo/Antrepo', machine_transport: 'Makine Taşıma',
  car_er: 'CAR/EAR', stock_throughput: 'Stock Throughput', other_commercial: 'Diğer Ticari',
};
const emptyAgencyForm = () => ({ name: '', code: '', legalName: '', country: '', city: '', taxId: '', email: '', phone: '', contactPerson: '', website: '', address: '', notes: '', branches: '' });
const emptyUserForm = () => ({ username: '', password: '', role: 'ins_agency_owner', email: '' });
const emptyShipForm = () => ({ shipmentRef: '', commodity: '', quantity: '', unit: '', insuredValue: '', currency: 'USD', transportMode: 'sea', originPort: '', destPort: '', vesselName: '', voyageNo: '', containerNo: '', estLoadDate: '', estArrivalDate: '' });
const emptyEndorseForm = () => ({ type: 'route', reason: '', oldValue: '', newValue: '', extraPremium: '' });
const emptyClaimForm = () => ({ claimDate: '', shipmentRef: '', description: '', estimatedAmount: '', currency: 'USD' });

export function InsuranceAgencyView({ initialTab, onTabChange }: { initialTab?: string; onTabChange?: (t: string) => void } = {}) {
  const [tab, setTab] = useState<'ozet' | 'acenteler' | 'talepler' | 'teklifler' | 'policeler' | 'takip' | 'zeyilname' | 'hasar' | 'bildirimler' | 'sertifikalar' | 'entegrasyon' | 'raporlar' | 'belgeler' | 'sistem'>('ozet');

  const switchTab = (t: typeof tab) => { setTab(t); onTabChange?.(t); };

  // Sidebar açılır listesinden gelen alt sekme seçimi
  useEffect(() => {
    if (initialTab && ['ozet', 'acenteler', 'talepler', 'teklifler', 'policeler', 'takip', 'zeyilname', 'hasar', 'bildirimler', 'sertifikalar', 'entegrasyon', 'raporlar', 'belgeler', 'sistem'].includes(initialTab)) setTab(initialTab as typeof tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab]);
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
  const [quoteRows, setQuoteRows] = useState<QuoteRow[]>([]);
  const [quotesStatus, setQuotesStatus] = useState('');
  const [policies, setPolicies] = useState<PolicyRow[]>([]);
  const [endorsements, setEndorsements] = useState<EndorsementRow[]>([]);
  const [claims, setClaims] = useState<ClaimRow[]>([]);
  const [tracking, setTracking] = useState<TrackingRow[]>([]);
  const [alerts, setAlerts] = useState<AlertRow[]>([]);
  const [auditRows, setAuditRows] = useState<AuditEntry[]>([]);
  const [detail, setDetail] = useState<RfqDetail | null>(null);
  const [agencyDetail, setAgencyDetail] = useState<{ agency: AgencyRow; users: AgencyUserRow[] } | null>(null);
  const [policyDetail, setPolicyDetail] = useState<PolicyDetail | null>(null);
  const [assistOut, setAssistOut] = useState<{ title: string; items: { severity: string; message?: string; label?: string }[]; note?: string; completeness?: number } | null>(null);
  const [notifs, setNotifs] = useState<NotifRow[]>([]);
  const [notifUnread, setNotifUnread] = useState(0);
  const [tasks, setTasks] = useState<TaskRow[]>([]);
  const [taskForm, setTaskForm] = useState({ title: '', assignedTo: '', dueAt: '' });
  const [sendNote, setSendNote] = useState('');
  const [assistTrk, setAssistTrk] = useState<AssistTrk | null>(null);
  const [certs, setCerts] = useState<CertRow[]>([]);
  /* v58 FAZ H — admin tamamlama: Raporlar + Belgeler + Sistem Ayarları (§18/§22.2) */
  const [rep, setRep] = useState<AdminReport | null>(null);
  const [repFrom, setRepFrom] = useState('');
  const [repTo, setRepTo] = useState('');
  const [docsRows, setDocsRows] = useState<AdminDocRow[]>([]);
  const [docsTotal, setDocsTotal] = useState(0);
  const [docF, setDocF] = useState({ category: '', status: '', kind: '', q: '', from: '', to: '' });
  const [sysInfo, setSysInfo] = useState<AdminSysInfo | null>(null);
  /* v57 FAZ G — kural tabanlı ayrıştırma (§14.3) + çok kalemli RFQ (§20) */
  const [parseOut, setParseOut] = useState<{ docTitle: string; parsed: boolean; reason: string | null; suggestions: { field: string; label: string; value: string }[]; note: string } | null>(null);
  const [rfqItems, setRfqItems] = useState<{ commodity: string; hsCode: string; quantity: string; unit: string; cargoValue: string; note: string }[]>([]);
  /* v54 FAZ D — Core entegrasyon */
  const [integ, setInteg] = useState<IntegOverview | null>(null);
  const [integForm, setIntegForm] = useState<{ enabled: boolean; mode: 'mock' | 'live'; coreUrl: string; replayWindowSec: number; maxAttempts: number } | null>(null);
  const [integInbox, setIntegInbox] = useState<IntegInboxRow[]>([]);
  const [integOutbox, setIntegOutbox] = useState<IntegOutboxRow[]>([]);
  const [integJobs, setIntegJobs] = useState<IntegJobRow[]>([]);
  const [integEvents, setIntegEvents] = useState<IntegEventRow[]>([]);
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    try {
      const d = await apiRequest('/api/insurance/dashboard');
      setDash(d.stats); setPremium(d.premiumByCurrency || []);
      const a = await apiRequest(`/api/insurance/agencies?pageSize=50&q=${encodeURIComponent(agenciesQ)}`);
      setAgencies(a.agencies || []); setAgenciesTotal(a.total || 0);
      const r = await apiRequest(`/api/insurance/rfqs?pageSize=50&q=${encodeURIComponent(rfqsQ)}${rfqsStatus ? `&status=${rfqsStatus}` : ''}`);
      setRfqs(r.rfqs || []);
      const q = await apiRequest(`/api/insurance/quotes?pageSize=100${quotesStatus ? `&status=${quotesStatus}` : ''}`);
      setQuoteRows(q.quotes || []);
      const p = await apiRequest('/api/insurance/policies?pageSize=50');
      setPolicies(p.policies || []);
      const en = await apiRequest('/api/insurance/endorsements?pageSize=100');
      setEndorsements(en.endorsements || []);
      const cl = await apiRequest('/api/insurance/claims?pageSize=100');
      setClaims(cl.claims || []);
      const tr = await apiRequest('/api/insurance/tracking?pageSize=100');
      setTracking(tr.rows || []);
      const nn = await apiRequest('/api/insurance/notifications?pageSize=100');
      setNotifs(nn.notifications || []); setNotifUnread(nn.unread || 0);
      const tk = await apiRequest('/api/insurance/tasks');
      setTasks(tk.tasks || []);
      const atk = await apiRequest('/api/insurance/assist/tracking');
      setAssistTrk(atk);
      const cts = await apiRequest('/api/insurance/certificates');
      setCerts(cts.certificates || []);
      if (tab === 'entegrasyon') await loadInteg();
      const al = await apiRequest('/api/insurance/tracking/alerts');
      setAlerts(al.alerts || []);
      const au = await apiRequest('/api/insurance/audit?pageSize=40');
      setAuditRows(au.entries || []);
    } catch (e) { notify('err', e instanceof Error ? e.message : 'Yükleme hatası'); }
  }, [agenciesQ, rfqsQ, rfqsStatus, quotesStatus]);

  useEffect(() => { void load(); }, [load]);

  const openDetail = async (id: string) => {
    try { setDetail((await apiRequest(`/api/insurance/rfqs/${id}`)) as RfqDetail); setAssistOut(null); }
    catch (e) { notify('err', e instanceof Error ? e.message : 'Detay hatası'); }
  };
  const openAgency = async (id: string) => {
    try { setAgencyDetail(await apiRequest(`/api/insurance/agencies/${id}`)); }
    catch (e) { notify('err', e instanceof Error ? e.message : 'Acente detay hatası'); }
  };
  const openPolicy = async (id: string) => {
    try { const r = await apiRequest(`/api/insurance/policies/${id}`); setPolicyDetail(r.policy); setAssistOut(null); }
    catch (e) { notify('err', e instanceof Error ? e.message : 'Poliçe detay hatası'); }
  };
  const runAssist = async (kind: 'request' | 'quotes' | 'policy', id: string, title: string) => {
    try { const r = await apiRequest(`/api/insurance/assist/${kind}/${id}`); setAssistOut({ title, items: kind === 'request' ? (r.missing || []) : (r.issues || r.checks?.flatMap((c: { issues?: { severity: string; message: string }[] }) => c.issues || []) || []), note: r.note, completeness: r.completeness }); }
    catch (e) { notify('err', e instanceof Error ? e.message : 'Asistan hatası'); }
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
  const [covRows, setCovRows] = useState<{ name: string; description: string; requestedLimit: string; deductiblePreference: string }[]>([]);
  const [docFile, setDocFile] = useState<File | null>(null);
  const [docForm, setDocForm] = useState({ category: 'request', title: '', shareWithAgency: false });
  const [shipForm, setShipForm] = useState(emptyShipForm());
  const [endorseForm, setEndorseForm] = useState(emptyEndorseForm());
  const [claimForm, setClaimForm] = useState(emptyClaimForm());
  const [endorseModalOpen, setEndorseModalOpen] = useState(false);
  const [claimModalOpen, setClaimModalOpen] = useState(false);

  const act = async (fn: () => Promise<unknown>, okText: string) => {
    try { await fn(); notify('ok', okText); await load(); if (detail) await openDetail(detail.rfq.id); else if (policyDetail) await openPolicy(policyDetail.id); }
    catch (e) { notify('err', e instanceof Error ? e.message : 'İşlem hatası'); }
  };

  /* v54 — Core entegrasyon yükleyici */
  const loadInteg = async () => {
    try {
      const ov = await apiRequest('/api/insurance/integration/overview') as IntegOverview;
      setInteg(ov);
      setIntegForm({ enabled: ov.settings.enabled, mode: ov.settings.mode, coreUrl: ov.settings.coreUrl, replayWindowSec: ov.settings.replayWindowSec, maxAttempts: ov.settings.maxAttempts });
      const [ib, ob, jb, ev] = await Promise.all([
        apiRequest('/api/insurance/integration/inbox') as Promise<{ inbox: IntegInboxRow[] }>,
        apiRequest('/api/insurance/integration/outbox') as Promise<{ outbox: IntegOutboxRow[] }>,
        apiRequest('/api/insurance/integration/jobs') as Promise<{ jobs: IntegJobRow[] }>,
        apiRequest('/api/insurance/integration/events') as Promise<{ events: IntegEventRow[] }>,
      ]);
      setIntegInbox(ib.inbox || []); setIntegOutbox(ob.outbox || []); setIntegJobs(jb.jobs || []); setIntegEvents(ev.events || []);
    } catch (e) { notify('err', e instanceof Error ? e.message : 'Entegrasyon yüklenemedi'); }
  };
  useEffect(() => { if (tab === 'entegrasyon') void loadInteg(); }, [tab]);

  /* v58 FAZ H yükleyicileri */
  const loadReports = async (from = repFrom, to = repTo) => {
    try {
      const q = new URLSearchParams();
      if (from) q.set('from', from); if (to) q.set('to', to);
      setRep(await apiRequest(`/api/insurance/reports?${q.toString()}`) as AdminReport);
    } catch (e) { notify('err', e instanceof Error ? e.message : 'Rapor yüklenemedi'); }
  };
  const dlAdminReport = async (format: 'csv' | 'xlsx') => {
    try {
      const q = new URLSearchParams(); if (repFrom) q.set('from', repFrom); if (repTo) q.set('to', repTo);
      q.set('format', format);
      const token = getStoredAuthToken();
      const res = await fetch(`/api/insurance/reports?${q.toString()}`, { credentials: 'same-origin', headers: { 'X-WXM-Request': '1', ...(token ? { Authorization: `Bearer ${token}`, 'X-Auth-Token': token } : {}) } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `eximera-sigorta-raporu-${repFrom || 'tum'}.${format}`;
      a.click(); URL.revokeObjectURL(a.href);
      notify('ok', `Rapor indirildi (${format.toUpperCase()})`);
    } catch (e) { notify('err', e instanceof Error ? e.message : 'İndirme hatası'); }
  };
  const loadDocs = async (f = docF) => {
    try {
      const q = new URLSearchParams();
      for (const [k, v] of Object.entries(f)) if (v) q.set(k, v);
      const r = await apiRequest(`/api/insurance/documents?${q.toString()}`) as { total: number; documents: AdminDocRow[] };
      setDocsRows(r.documents || []); setDocsTotal(r.total);
    } catch (e) { notify('err', e instanceof Error ? e.message : 'Belgeler yüklenemedi'); }
  };
  const loadSysInfo = async () => {
    try { setSysInfo(await apiRequest('/api/insurance/system-info') as AdminSysInfo); }
    catch (e) { notify('err', e instanceof Error ? e.message : 'Sistem bilgisi yüklenemedi'); }
  };
  useEffect(() => {
    if (tab === 'raporlar' && !rep) void loadReports();
    if (tab === 'belgeler') void loadDocs();
    if (tab === 'sistem') void loadSysInfo();
  }, [tab]);

  const createRfq = () => act(async () => {
    const body = { ...rfqForm, cargoValue: rfqForm.cargoValue || undefined, requestedLimit: rfqForm.requestedLimit || undefined,
      items: rfqItems.filter(it => it.commodity.trim() || it.hsCode.trim()).map(it => ({ commodity: it.commodity || undefined, hsCode: it.hsCode || undefined, quantity: it.quantity || undefined, unit: it.unit || undefined, cargoValue: it.cargoValue || undefined, note: it.note || undefined })) };
    const r = await apiRequest('/api/insurance/rfqs', { method: 'POST', body: JSON.stringify(body) }) as { id: string; itemCount?: number };
    setRfqForm(emptyRfqForm()); setRfqItems([]); setShowRfqForm(false); setSendModal({ rfqId: r.id, selected: [] });
    if (r.itemCount) notify('ok', 'Talep oluşturuldu (' + r.itemCount + ' kalem) — acente seçip dağıtın');
  }, 'Sigorta talebi oluşturuldu — acente seçip dağıtın');
  const createAgency = () => act(async () => {
    const branches = agencyForm.branches.split(',').map(x => x.trim()).filter(Boolean);
    await apiRequest('/api/insurance/agencies', { method: 'POST', body: JSON.stringify({ ...agencyForm, branches }) });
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
          <p className="text-sm text-slate-500">Anonim RFQ → Teklif → Karşılaştırma → Seçim (insan kararı) → Poliçe Talimatı → Sevkiyat/Zeyilname/Hasar · depo: eximera-insurance.db</p>
        </div>
        <button className={cn(btn, 'border border-slate-300 bg-white hover:bg-slate-50')} onClick={() => void load()}><RefreshCw className="h-4 w-4" /> Yenile</button>
      </div>

      {flash && <div className={cn('rounded-lg border px-4 py-2 text-sm', flash.kind === 'ok' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-800')}>{flash.text}</div>}

      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2">
        {([['ozet', 'Özet'], ['acenteler', 'Acenteler'], ['talepler', 'Sigorta Talepleri'], ['teklifler', 'Teklifler'], ['policeler', 'Poliçeler'], ['takip', 'Sigorta Takip'], ['zeyilname', 'Zeyilnameler'], ['hasar', 'Hasarlar'], ['bildirimler', 'Bildirimler'], ['sertifikalar', 'Sertifikalar'], ['entegrasyon', 'Core Entegrasyon'], ['raporlar', 'Raporlar'], ['belgeler', 'Belgeler'], ['sistem', 'Sistem Ayarları']] as const).map(([k, l]) => (
          <button key={k} className={cn('rounded-lg px-3 py-1.5 text-sm font-semibold', tab === k ? 'bg-blue-700 text-white' : 'text-slate-600 hover:bg-slate-100')} onClick={() => switchTab(k)}>{l}</button>
        ))}
      </div>

      {tab === 'ozet' && dash && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {([
              ['Onaylı Acente', dash.agenciesActive, 'toplam ' + dash.agenciesTotal], ['Yeni Talep', dash.requestsNew ?? dash.rfqsOpen, 'toplam ' + (dash.requestsTotal ?? dash.rfqsOpen + dash.rfqsAwarded)],
              ['Bekleyen Teklif', dash.quotesAwaiting ?? dash.quotesSubmitted, dash.quotesSelected + ' kabul edildi'], ['Revizyon Bekleyen', dash.revisionsPending ?? 0, dash.revisionsPending ? 'aksiyon gerekli' : 'yok'],
              ['Poliçe Hazırlama', dash.policiesPreparation ?? 0, dash.policiesIssued + ' düzenlendi'], ['Yoldaki Sevkiyat', dash.shipmentsInTransit ?? 0, 'sigorta takip'],
              ['Süresi Doluyor (30g)', dash.policiesExpiring ?? 0, 'yaklaşan yenileme'], ['Açık Hasar', dash.claimsOpen ?? 0, 'eksik belge: ' + (dash.missingDocs ?? 0)],
            ] as [string, number, string][]).map(([label, v, sub]) => (
              <div key={label} className={card}><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-1 text-2xl font-bold text-slate-900">{v}</p><p className="text-xs text-slate-400">{sub}</p></div>
            ))}
          </div>
          <div className={card}>
            <p className="mb-2 text-sm font-semibold text-slate-700">Prim Hacmi (düzenlenen/yürürlükte/zeyilnameli poliçeler)</p>
            {premium.length ? premium.map(p => <p key={p.currency} className="text-sm text-slate-700">{p.currency}: <b>{p.total.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</b></p>) : <p className="text-sm text-slate-400">Henüz poliçe yok.</p>}
          </div>
          <div className={card}>
            <p className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-slate-700"><Activity className="h-4 w-4" /> Faaliyet Günlüğü (denetim izi — tüm işlemler kaydedilir)</p>
            <div className="max-h-64 overflow-y-auto">
              <table className="w-full text-xs">
                <tbody>
                  {auditRows.map(a => (
                    <tr key={a.id} className="border-b border-slate-50">
                      <td className="py-1 pr-2 font-mono text-slate-400">{dt(a.createdAt)}</td>
                      <td className="py-1 pr-2 font-semibold text-slate-700">{a.action}</td>
                      <td className="py-1 pr-2">{a.agencyName || '—'}</td><td className="py-1 pr-2">{a.actor}</td>
                      <td className="py-1 font-mono text-slate-400">{JSON.stringify(a.payload).slice(0, 110)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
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
                  <p className="font-mono text-xs text-slate-500">{detail.rfq.rfqNo}{detail.rfq.eximeraRef ? ` · EXIMERA ref: ${detail.rfq.eximeraRef}` : ''} · {dt(detail.rfq.createdAt)}</p>
                  <h3 className="text-lg font-bold text-slate-900">{detail.rfq.title}</h3>
                </div>
                <button className={cn(btn, 'border border-slate-300')} onClick={() => setDetail(null)}><X className="h-4 w-4" /> Kapat</button>
              </div>
              <div className="grid gap-2 text-sm text-slate-700 md:grid-cols-3">
                <p><b>Emtia:</b> {detail.rfq.commodity || '—'}</p><p><b>GTİP/HS:</b> {detail.rfq.hsCode || '—'}{detail.rfq.gtipVerified ? ' ✓ (kullanıcı doğruladı)' : ''}</p><p><b>Taşıma:</b> {TRANSPORT_MODES.find(([k]) => k === detail.rfq.transportMode)?.[1] || detail.rfq.transportMode || '—'}</p>
                <p><b>Incoterms:</b> {detail.rfq.incoterms || '—'}</p><p><b>Çıkış:</b> {detail.rfq.originCountry || '—'} / {detail.rfq.originPort || '—'}</p><p><b>Varış:</b> {detail.rfq.destCountry || '—'} / {detail.rfq.destPort || '—'}</p>
                <p><b>Mal Bedeli:</b> {detail.rfq.cargoValue ? amt(detail.rfq.cargoValue, detail.rfq.currency) : '—'}</p><p><b>İstenen Limit:</b> {detail.rfq.requestedLimit ? amt(detail.rfq.requestedLimit, detail.rfq.currency) : '—'}</p><p><b>Ağırlık:</b> {detail.rfq.weightKg ? `${detail.rfq.weightKg.toLocaleString('tr-TR')} kg` : '—'}</p>
                <p><b>Ambalaj:</b> {detail.rfq.packingType || '—'}</p><p><b>Konteyner:</b> {detail.rfq.containerType || '—'}</p><p><b>Seyahat:</b> {detail.rfq.voyageStart || '—'} → {detail.rfq.voyageEnd || '—'}</p>
              </div>
              {!!detail.items?.length && (
                <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-2">
                  <p className="text-xs font-bold text-slate-700">Kalemler (§20 — çok kalemli talep, {detail.items.length} satır)</p>
                  <div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="border-b border-slate-200 text-left text-slate-500"><th className="py-1 pr-2">#</th><th className="py-1 pr-2">Emtia</th><th className="py-1 pr-2">GTİP/HS</th><th className="py-1 pr-2">Miktar</th><th className="py-1 pr-2">Brüt Ağırlık</th><th className="py-1 pr-2">Mal Bedeli</th><th className="py-1 pr-2">Not</th></tr></thead><tbody>
                    {detail.items.map(it => <tr key={it.id} className="border-b border-slate-100 text-slate-600"><td className="py-1 pr-2">{it.lineNo + 1}</td><td className="py-1 pr-2">{it.commodity || '—'}</td><td className="py-1 pr-2 font-mono">{it.hsCode || '—'}</td><td className="py-1 pr-2">{it.quantity ?? '—'} {it.unit || ''}{it.packageCount ? ` · ${it.packageCount} koli` : ''}</td><td className="py-1 pr-2">{it.grossWeightKg != null ? `${it.grossWeightKg.toLocaleString('tr-TR')} kg` : '—'}</td><td className="py-1 pr-2">{it.cargoValue != null ? amt(it.cargoValue, detail.rfq.currency) : '—'}</td><td className="py-1 pr-2">{it.note || ''}</td></tr>)}
                  </tbody></table></div>
                </div>
              )}
              {!!detail.history?.length && (
                <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-2">
                  <p className="text-xs font-bold text-slate-700">Durum Zaman Çizelgesi (§20 — yapılandırılmış geçiş kaydı, v59)</p>
                  {detail.history.map(h => <p key={h.id} className="text-xs text-slate-600">• {dt(h.createdAt)} — <b>{h.fromStatus || 'yeni'}</b> → <b>{h.toStatus}</b> · {h.actor || '—'}{h.note ? ` · ${h.note}` : ''}</p>)}
                </div>
              )}
              {detail.rfq.coverageRequested && <p className="mt-2 rounded-lg bg-blue-50 p-2 text-sm text-blue-900"><b>İstenen teminat:</b> {detail.rfq.coverageRequested}</p>}
              {detail.rfq.internalNotes && <p className="mt-2 rounded-lg bg-amber-50 p-2 text-sm text-amber-900"><b>İç not (acente göremez):</b> {detail.rfq.internalNotes}</p>}

              <div className="mt-4 flex flex-wrap gap-2">
                {detail.rfq.status === 'draft' && <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => setSendModal({ rfqId: detail.rfq.id, selected: detail.assignments.map(a => a.agencyId) })}><Send className="h-4 w-4" /> Acentelere Dağıt</button>}
                {['quoted', 'under_evaluation', 'sent', 'viewed', 'in_preparation'].includes(detail.rfq.status) && <button className={cn(btn, 'border border-amber-300 text-amber-800 hover:bg-amber-50')} onClick={() => act(async () => { await apiRequest(`/api/insurance/rfqs/${detail.rfq.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'under_evaluation' }) }); }, 'Değerlendirmeye alındı')}>Değerlendirmeye Al</button>}
                {['quoted', 'under_evaluation', 'awarded'].includes(detail.rfq.status) && <button className={cn(btn, 'border border-slate-300 text-slate-700 hover:bg-slate-50')} onClick={() => act(async () => { await apiRequest(`/api/insurance/rfqs/${detail.rfq.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'closed' }) }); }, 'Talep kapatıldı')}>Talebi Kapat</button>}
                {!['awarded', 'closed', 'cancelled'].includes(detail.rfq.status) && <button className={cn(btn, 'border border-red-200 text-red-700 hover:bg-red-50')} onClick={() => act(async () => { await apiRequest(`/api/insurance/rfqs/${detail.rfq.id}/cancel`, { method: 'POST', body: '{}' }); }, 'Talep iptal edildi')}>İptal</button>}
                <button className={cn(btn, 'border border-violet-300 text-violet-800 hover:bg-violet-50')} onClick={() => void runAssist('request', detail.rfq.id, 'Talep Eksik Alan Kontrolü')}><Bot className="h-4 w-4" /> Eksik Alan Asistanı</button>
                <button className={cn(btn, 'border border-violet-300 text-violet-800 hover:bg-violet-50')} onClick={() => void runAssist('quotes', detail.rfq.id, 'Teklif Kontrol Asistanı')}><Bot className="h-4 w-4" /> Teklif Kontrol Asistanı</button>
              </div>

              {assistOut && (
                <div className="mt-3 rounded-lg border border-violet-200 bg-violet-50 p-3">
                  <p className="text-sm font-bold text-violet-900">{assistOut.title}{assistOut.completeness !== undefined ? ` — tamamlanma %${assistOut.completeness}` : ''}</p>
                  <p className="mt-0.5 text-xs text-violet-700">Kural tabanlı kontrol; karar yetkili kullanıcıdadır (AI teklif kabul edemez / poliçe onaylayamaz).</p>
                  {assistOut.items.length ? assistOut.items.map((it, i) => <p key={i} className={cn('mt-1 text-xs', it.severity === 'error' ? 'text-red-700' : 'text-amber-800')}>• {it.message || it.label}</p>) : <p className="mt-1 text-xs text-emerald-700">• Sorun bulunmadı.</p>}
                </div>
              )}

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
                    <th className="px-2 py-1.5">Sigorta Bedeli</th><th className="px-2 py-1.5">Oran</th><th className="px-2 py-1.5">Net</th><th className="px-2 py-1.5">Vergi+Harç+Masraf</th><th className="px-2 py-1.5">Brüt Prim</th>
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
                        <td className="px-2 py-1.5">{amt((q.taxAmount || 0) + (q.dutyAmount || 0) + (q.chargesAmount || 0), q.currency)}</td>
                        <td className="px-2 py-1.5 font-bold">{amt(q.grossPremium, q.currency)}</td>
                        <td className="px-2 py-1.5">{amt(q.deductible, q.currency)}</td>
                        <td className="px-2 py-1.5">{q.validUntil}</td>
                        <td className="px-2 py-1.5"><span className={cn('rounded-full border px-2 py-0.5 font-semibold', qChipCls(q.status))}>{QUOTE_STATUS_LABELS[q.status] || q.status}</span></td>
                        <td className="px-2 py-1.5">
                          {q.status === 'submitted' && (
                            <div className="flex flex-col gap-1">
                              <button className={cn(btn, 'bg-emerald-600 text-white hover:bg-emerald-500')} onClick={() => act(async () => { await apiRequest(`/api/insurance/quotes/${q.id}/select`, { method: 'POST', body: '{}' }); }, 'Teklif kabul edildi — diğerleri "Seçilmedi" oldu')}><BadgeCheck className="h-3.5 w-3.5" /> Kabul Et</button>
                              <button className={cn(btn, 'border border-amber-300 text-amber-800 hover:bg-amber-50')} onClick={() => { const note = window.prompt('Revizyon gerekçesi (acente görür):'); if (note) void act(async () => { await apiRequest(`/api/insurance/quotes/${q.id}/revise-request`, { method: 'POST', body: JSON.stringify({ note }) }); }, 'Revizyon istendi'); }}>Revizyon İste</button>
                              <button className={cn(btn, 'border border-red-200 text-red-700 hover:bg-red-50')} onClick={() => act(async () => { await apiRequest(`/api/insurance/quotes/${q.id}/reject`, { method: 'POST', body: '{}' }); }, 'Teklif reddedildi')}>Reddet</button>
                            </div>
                          )}
                          {q.status === 'withdraw_requested' && (
                            <div className="flex flex-col gap-1">
                              <button className={cn(btn, 'bg-red-600 text-white hover:bg-red-500')} onClick={() => act(async () => { await apiRequest(`/api/insurance/quotes/${q.id}/withdraw-decision`, { method: 'POST', body: JSON.stringify({ approve: true }) }); }, 'Geri çekme onaylandı — teklif geri çekildi')}>Geri Çekmeyi Onayla</button>
                              <button className={cn(btn, 'border border-slate-300')} onClick={() => act(async () => { await apiRequest(`/api/insurance/quotes/${q.id}/withdraw-decision`, { method: 'POST', body: JSON.stringify({ approve: false }) }); }, 'Geri çekme reddedildi — teklif geçerli')}>Talebi Reddet</button>
                            </div>
                          )}
                          {q.status === 'selected' && (
                            <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => setPolicyModal({ quote: q, startDate: new Date().toISOString().slice(0, 10), endDate: '' })}><ScrollText className="h-3.5 w-3.5" /> Poliçe Talimatı Aç</button>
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
                      <p className="text-xs font-bold text-slate-700">{q.agencyName} — Teklif Teminatları ({q.coverages!.length})</p>
                      {q.coverages!.map((c, i) => <p key={i} className="text-xs text-slate-600">• <b>{c.name}</b>{c.coverageLimit ? ` · limit ${amt(c.coverageLimit, q.currency)}` : ''}{c.deductible ? ` · muafiyet ${amt(c.deductible, q.currency)}` : ''}{c.franchise ? ` · franchise ${amt(c.franchise, q.currency)}` : ''}{c.description ? ` — ${c.description}` : ''}{c.specialTerms ? ` [${c.specialTerms}]` : ''}{c.clauseRef ? ` (kloz: ${c.clauseRef})` : ''}</p>)}
                    </div>
                  ))}
                </div>
              )}

              <h4 className="mt-5 mb-2 text-sm font-bold text-slate-700">İstenen Teminat Satırları ({detail.coverages?.length || 0})</h4>
              <div className="space-y-1">{(detail.coverages || []).map(c => <p key={c.id} className="text-xs text-slate-700">• <b>{c.name}</b>{c.requestedLimit ? ` · limit ${amt(c.requestedLimit, detail.rfq.currency)}` : ''}{c.deductiblePreference ? ` · muafiyet tercihi: ${c.deductiblePreference}` : ''}{c.description ? ` — ${c.description}` : ''}</p>)}</div>
              <div className="mt-2 space-y-1.5">
                {covRows.map((r, i) => (
                  <div key={i} className="flex flex-wrap gap-1.5">
                    <input className={cn(inp, 'w-56')} placeholder="Teminat adı" value={r.name} onChange={e => setCovRows(rows => rows.map((x, j) => j === i ? { ...x, name: e.target.value } : x))} />
                    <input className={cn(inp, 'w-64')} placeholder="Açıklama" value={r.description} onChange={e => setCovRows(rows => rows.map((x, j) => j === i ? { ...x, description: e.target.value } : x))} />
                    <input className={cn(inp, 'w-40')} placeholder="İstenen limit" value={r.requestedLimit} onChange={e => setCovRows(rows => rows.map((x, j) => j === i ? { ...x, requestedLimit: e.target.value } : x))} />
                    <input className={cn(inp, 'w-44')} placeholder="Muafiyet tercihi" value={r.deductiblePreference} onChange={e => setCovRows(rows => rows.map((x, j) => j === i ? { ...x, deductiblePreference: e.target.value } : x))} />
                    <button className={cn(btn, 'border border-red-200 text-red-700')} onClick={() => setCovRows(rows => rows.filter((_, j) => j !== i))}><X className="h-3.5 w-3.5" /></button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <button className={cn(btn, 'border border-slate-300')} onClick={() => setCovRows(rows => [...rows, { name: '', description: '', requestedLimit: '', deductiblePreference: '' }])}><Plus className="h-3.5 w-3.5" /> Satır Ekle</button>
                  {!!covRows.length && <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => act(async () => { await apiRequest(`/api/insurance/rfqs/${detail.rfq.id}/coverages`, { method: 'POST', body: JSON.stringify({ items: covRows }) }); setCovRows([]); }, 'İstenen teminat satırları kaydedildi')}>Kaydet</button>}
                </div>
              </div>

              <h4 className="mt-5 mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-700"><FileText className="h-4 w-4" /> Talep Belgeleri ({detail.documents?.length || 0}) — dosyalar public'e konmaz</h4>
              <div className="space-y-1">{(detail.documents || []).map(d => (
                <div key={d.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-100 bg-slate-50 px-2 py-1 text-xs">
                  <b className="text-slate-700">{d.title}</b><span className="text-slate-400">[{DOC_CATEGORIES.find(([k]) => k === d.category)?.[1] || d.category}] v{d.versionNo}</span>
                  <span className={cn('rounded-full border px-1.5 font-semibold', d.status === 'approved' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : d.status === 'rejected' ? 'border-red-200 bg-red-50 text-red-700' : 'border-amber-200 bg-amber-50 text-amber-700')}>{DOC_STATUS_LABELS[d.status] || d.status}</span>
                  {d.uploadedSide === 'agency' && <span className="text-slate-400">acente yükledi</span>}
                  {d.shareWithAgency && <span className="text-blue-600">paylaşımlı</span>}
                  <span className="text-slate-400">{dt(d.createdAt)}</span>
                  <a className="text-blue-700 underline" href={`/api/insurance/documents/${d.id}/file`} target="_blank" rel="noreferrer">İndir</a>
                  <button className="font-semibold text-violet-700" onClick={() => void (async () => {
                    try { setParseOut({ docTitle: d.title, ...(await apiRequest(`/api/insurance/documents/${d.id}/parse`, { method: 'POST', body: '{}' }) as { parsed: boolean; reason: string | null; suggestions: { field: string; label: string; value: string }[]; note: string }) }); }
                    catch (e) { notify('err', e instanceof Error ? e.message : 'Ayrıştırma hatası'); }
                  })()}>Ayrıştır</button>
                  {d.status !== 'approved' && <button className="font-semibold text-emerald-700" onClick={() => act(async () => { await apiRequest(`/api/insurance/documents/${d.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'approved' }) }); }, 'Belge onaylandı')}>Onayla</button>}
                  {d.status !== 'rejected' && <button className="font-semibold text-red-700" onClick={() => { const n = window.prompt('Red gerekçesi:'); if (n !== null) void act(async () => { await apiRequest(`/api/insurance/documents/${d.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'rejected', reviewNote: n }) }); }, 'Belge reddedildi'); }}>Reddet</button>}
                  <label className="flex items-center gap-1 text-slate-600"><input type="checkbox" checked={!!d.shareWithAgency} onChange={e => act(async () => { await apiRequest(`/api/insurance/documents/${d.id}`, { method: 'PATCH', body: JSON.stringify({ shareWithAgency: e.target.checked }) }); }, 'Paylaşım güncellendi')} /> acenteye paylaşımlı</label>
                </div>
              ))}
              </div>
              <div className="mt-2 flex flex-wrap items-end gap-2">
                <input type="file" className="text-xs" onChange={e => setDocFile(e.target.files?.[0] || null)} />
                <select className={cn(inp, 'w-36')} value={docForm.category} onChange={e => setDocForm({ ...docForm, category: e.target.value })}>{DOC_CATEGORIES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                <input className={cn(inp, 'w-52')} placeholder="Belge başlığı" value={docForm.title} onChange={e => setDocForm({ ...docForm, title: e.target.value })} />
                <label className="flex items-center gap-1 text-xs text-slate-600"><input type="checkbox" checked={docForm.shareWithAgency} onChange={e => setDocForm({ ...docForm, shareWithAgency: e.target.checked })} /> acenteye paylaşımlı yükle</label>
                <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => act(async () => {
                  if (!docFile) throw new Error('Dosya seçilmedi.');
                  const fd = new FormData(); fd.append('file', docFile); fd.append('category', docForm.category); fd.append('title', docForm.title); fd.append('shareWithAgency', docForm.shareWithAgency ? '1' : '0');
                  await apiUpload(`/api/insurance/rfqs/${detail.rfq.id}/documents`, fd, 'rfq');
                  setDocFile(null); setDocForm({ category: 'request', title: '', shareWithAgency: false });
                }, 'Belge yüklendi')}>Yükle</button>
              </div>

              <h4 className="mt-5 mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-700"><Ship className="h-4 w-4" /> Sevkiyat Takibi ({detail.shipments?.length || 0}) — sigorta durumu ile sevkiyat durumu AYRI izlenir</h4>
              {(detail.shipments || []).map(sh => (
                <div key={sh.id} className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                  <p className="text-xs"><b className="font-mono">{sh.shipmentRef}</b> · {sh.commodity || '—'} · {sh.originPort || '—'} → {sh.destPort || '—'} · <span className="font-semibold">{sh.insuranceStatusLabel}</span> / <span>{sh.shipmentStatusLabel}</span></p>
                  <p className="text-xs text-slate-500">{sh.vesselName || '—'} {sh.voyageNo ? `(${sh.voyageNo})` : ''} · yükleme: {sh.estLoadDate || '—'} (fiilî: {sh.actLoadDate || '—'}) · varış: {sh.estArrivalDate || '—'}</p>
                  {!!sh.events.length && <details className="mt-1"><summary className="cursor-pointer text-xs font-semibold text-slate-600">Olaylar ({sh.events.length})</summary>{sh.events.map((e, i) => <p key={i} className="text-xs text-slate-500">• {dt(e.createdAt)} [{e.side}] {e.actor}: {e.event} — {e.note}</p>)}</details>}
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    <select className={cn(inp, 'w-40')} defaultValue="" onChange={e => { const to = e.target.value; if (!to) return; void act(async () => { await apiRequest(`/api/insurance/shipments/${sh.id}`, { method: 'PATCH', body: JSON.stringify({ shipmentStatus: to }) }); }, 'Sevkiyat durumu güncellendi'); }} >
                      <option value="">Sevkiyat durumu…</option>{Object.entries(SHIPMENT_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                    </select>
                    <button className={cn(btn, 'border border-slate-300 text-xs')} onClick={() => { const ev = window.prompt('Olay tipi (örn. loading_started, delay, transshipment):'); if (ev) void act(async () => { await apiRequest(`/api/insurance/shipments/${sh.id}/events`, { method: 'POST', body: JSON.stringify({ event: ev, note: window.prompt('Not:') || '' }) }); }, 'Olay kaydedildi'); }}>Olay Ekle</button>
                  </div>
                </div>
              ))}
              <div className="mt-2 flex flex-wrap items-end gap-2">
                <input className={cn(inp, 'w-44')} placeholder="EXIMERA sevkiyat ref *" value={shipForm.shipmentRef} onChange={e => setShipForm({ ...shipForm, shipmentRef: e.target.value })} />
                <input className={cn(inp, 'w-40')} placeholder="Emtia" value={shipForm.commodity} onChange={e => setShipForm({ ...shipForm, commodity: e.target.value })} />
                <input className={cn(inp, 'w-28')} placeholder="Miktar" value={shipForm.quantity} onChange={e => setShipForm({ ...shipForm, quantity: e.target.value })} />
                <input className={cn(inp, 'w-24')} placeholder="Birim" value={shipForm.unit} onChange={e => setShipForm({ ...shipForm, unit: e.target.value })} />
                <input className={cn(inp, 'w-32')} placeholder="Sigorta bedeli" value={shipForm.insuredValue} onChange={e => setShipForm({ ...shipForm, insuredValue: e.target.value })} />
                <input className={cn(inp, 'w-32')} placeholder="Çıkış limanı" value={shipForm.originPort} onChange={e => setShipForm({ ...shipForm, originPort: e.target.value })} />
                <input className={cn(inp, 'w-32')} placeholder="Varış limanı" value={shipForm.destPort} onChange={e => setShipForm({ ...shipForm, destPort: e.target.value })} />
                <input className={cn(inp, 'w-36')} placeholder="Gemi adı" value={shipForm.vesselName} onChange={e => setShipForm({ ...shipForm, vesselName: e.target.value })} />
                <label className="text-xs text-slate-500">Yükleme<input type="date" className={cn(inp)} value={shipForm.estLoadDate} onChange={e => setShipForm({ ...shipForm, estLoadDate: e.target.value })} /></label>
                <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => act(async () => { await apiRequest(`/api/insurance/rfqs/${detail.rfq.id}/shipments`, { method: 'POST', body: JSON.stringify(shipForm) }); setShipForm(emptyShipForm()); }, 'Sevkiyat kaydı açıldı')}>Sevkiyat Aç</button>
              </div>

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

      {tab === 'teklifler' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <select className={cn(inp, 'w-52')} value={quotesStatus} onChange={e => setQuotesStatus(e.target.value)}>
              <option value="">Tüm durumlar</option>
              {Object.entries(QUOTE_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <p className="text-xs text-slate-500">{quoteRows.length} teklif · geri çekme talepleri burada karara bağlanır; taslaklar acenteye özeldir (iç birim görebilir, düzenleyemez).</p>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase text-slate-500">
                <th className="px-3 py-2">Teklif No</th><th className="px-3 py-2">Talep</th><th className="px-3 py-2">Acente</th><th className="px-3 py-2">Sigortacı</th><th className="px-3 py-2">Bedel</th><th className="px-3 py-2">Oran</th><th className="px-3 py-2">Brüt Prim</th><th className="px-3 py-2">Geçerlilik</th><th className="px-3 py-2">Durum</th><th className="px-3 py-2"></th>
              </tr></thead>
              <tbody>
                {quoteRows.map(q => (
                  <tr key={q.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono text-xs">{q.quoteNo} R{q.revision}</td>
                    <td className="px-3 py-2 font-mono text-xs text-blue-700">{q.rfqNo}</td>
                    <td className="px-3 py-2">{q.agencyName}</td>
                    <td className="px-3 py-2">{q.insurerCompany}<p className="text-xs text-slate-400">{branchLabel(q.branch)}</p></td>
                    <td className="px-3 py-2">{amt(q.insuredValue, q.currency)}</td>
                    <td className="px-3 py-2">%{(Number(q.premiumRateBp) / 100).toFixed(2)}<p className="text-[11px] text-slate-400">{q.rateSource}</p></td>
                    <td className="px-3 py-2 font-bold">{amt(q.grossPremium, q.currency)}</td>
                    <td className="px-3 py-2 text-xs">{q.validUntil || '—'}</td>
                    <td className="px-3 py-2"><span className={cn('rounded-full border px-2 py-0.5 text-xs font-semibold', qChipCls(q.status))}>{q.statusLabel}</span></td>
                    <td className="px-3 py-2 text-right">
                      {q.status === 'withdraw_requested' && <button className={cn(btn, 'bg-red-600 text-white hover:bg-red-500')} onClick={() => act(async () => { await apiRequest(`/api/insurance/quotes/${q.id}/withdraw-decision`, { method: 'POST', body: JSON.stringify({ approve: true }) }); }, 'Geri çekme onaylandı')}>Geri Çekmeyi Onayla</button>}
                      <button className={cn(btn, 'border border-slate-300 bg-white')} onClick={() => void openDetail(q.rfqId)}>Talebi Aç</button>
                    </td>
                  </tr>
                ))}
                {!quoteRows.length && <tr><td colSpan={10} className="px-3 py-6 text-center text-slate-400">Teklif yok.</td></tr>}
              </tbody>
            </table>
          </div>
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
                {!policies.length && <tr><td colSpan={8} className="px-3 py-6 text-center text-slate-400">Poliçe yok — kabul edilen tekliften "Poliçe Talimatı Aç" ile oluşturun (durum: Hazırlanıyor).</td></tr>}
              </tbody>
            </table>
          </div>
          {policyDetail && (
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between">
                <div><p className="font-mono text-xs text-slate-500">{policyDetail.policyNo} · {policyDetail.rfqNo}{policyDetail.insurerPolicyNo ? ` · sigortacı poliçe no: ${policyDetail.insurerPolicyNo}` : ''}</p><h3 className="text-lg font-bold">{policyDetail.insurerCompany} — {branchLabel(policyDetail.branch)}</h3></div>
                <button className={cn(btn, 'border border-slate-300')} onClick={() => setPolicyDetail(null)}><X className="h-4 w-4" /></button>
              </div>
              <div className="grid gap-1.5 text-sm md:grid-cols-3">
                <p><b>Acente:</b> {policyDetail.agencyName}</p><p><b>Sigorta Bedeli:</b> {amt(policyDetail.insuredValue, policyDetail.currency)}</p><p><b>Oran:</b> %{policyDetail.premiumRatePct} <span className="text-xs text-slate-400">({policyDetail.rateSource || '—'})</span></p>
                <p><b>Net:</b> {amt(policyDetail.netPremium, policyDetail.currency)}</p><p><b>Vergi:</b> {amt(policyDetail.taxAmount || 0, policyDetail.currency)} · <b>Harç:</b> {amt(policyDetail.dutyAmount || 0, policyDetail.currency)} · <b>Masraf:</b> {amt(policyDetail.chargesAmount || 0, policyDetail.currency)}</p><p><b>Brüt Prim:</b> {amt(policyDetail.grossPremium, policyDetail.currency)}</p>
                <p><b>Vade:</b> {policyDetail.startDate} → {policyDetail.endDate}</p><p><b>Durum:</b> {POLICY_STATUS_LABELS[policyDetail.status] || policyDetail.status}</p><p><b>Düzenleyen:</b> {policyDetail.issuedBy || '—'}</p>
                <p><b>Sigorta Ettiren:</b> {policyDetail.policyholder || '—'}</p><p><b>Sigortalı:</b> {policyDetail.insuredParty || '—'}</p><p><b>Lehtar:</b> {policyDetail.beneficiary || '—'}</p>
              </div>
              {!!policyDetail.history?.length && (
                <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-2">
                  <p className="text-xs font-bold text-slate-700">Durum Zaman Çizelgesi (v59)</p>
                  {policyDetail.history.map(h => <p key={h.id} className="text-xs text-slate-600">• {dt(h.createdAt)} — <b>{h.fromStatus || 'yeni'}</b> → <b>{h.toStatus}</b> · {h.actor || '—'}{h.note ? ` · ${h.note}` : ''}</p>)}
                </div>
              )}
              {!!policyDetail.coverages?.length && <div className="mt-2 rounded-lg bg-slate-50 p-2"><p className="text-xs font-bold">Teminatlar</p>{policyDetail.coverages.map((c, i) => <p key={i} className="text-xs text-slate-600">• <b>{c.name}</b>{c.coverageLimit ? ` · ${amt(c.coverageLimit, policyDetail.currency)}` : ''}{c.deductible ? ` · muafiyet ${amt(c.deductible, policyDetail.currency)}` : ''}{c.franchise ? ` · franchise ${amt(c.franchise, policyDetail.currency)}` : ''}{c.clauseRef ? ` · kloz: ${c.clauseRef}` : ''}</p>)}</div>}

              <div className="mt-3 flex flex-wrap gap-2">
                <button className={cn(btn, 'border border-violet-300 text-violet-800 hover:bg-violet-50')} onClick={() => void runAssist('policy', policyDetail.id, 'Teklif–Poliçe Karşılaştırma Asistanı')}><Bot className="h-4 w-4" /> Kontrol Asistanı</button>
                {(POLICY_TRANSITIONS[policyDetail.status] || []).length > 0 && (
                  <select className={cn(inp, 'w-56')} defaultValue="" onChange={e => { const to = e.target.value; if (!to) return; if (!window.confirm(`Durum: ${POLICY_STATUS_LABELS[policyDetail.status]} → ${POLICY_STATUS_LABELS[to]}. Onaylıyor musunuz?`)) { e.target.value = ''; return; } void act(async () => { await apiRequest(`/api/insurance/policies/${policyDetail.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: to }) }); }, 'Poliçe durumu güncellendi'); }}>
                    <option value="">Durumu değiştir…</option>
                    {(POLICY_TRANSITIONS[policyDetail.status] || []).map(st => <option key={st} value={st}>{POLICY_STATUS_LABELS[st] || st}</option>)}
                  </select>
                )}
                {['issued', 'active', 'endorsed'].includes(policyDetail.status) && <button className={cn(btn, 'border border-blue-300 text-blue-800 hover:bg-blue-50')} onClick={() => { setEndorseForm(emptyEndorseForm()); setEndorseModalOpen(true); }}><Waves className="h-4 w-4" /> Zeyilname Talep Et</button>}
                {['issued', 'active', 'endorsed', 'expired'].includes(policyDetail.status) && <button className={cn(btn, 'border border-red-200 text-red-700 hover:bg-red-50')} onClick={() => setClaimModalOpen(true)}>Hasar Bildir</button>}
                {/* v56 FAZ F — yenileme (revizyon) akışı: poliçeden RFQ türet (§2 adım 11; insan kararı — onaylı) */}
                {['issued', 'active', 'endorsed', 'expired', 'closed'].includes(policyDetail.status) && (
                  <button className={cn(btn, 'border border-teal-300 text-teal-800 hover:bg-teal-50')} onClick={() => {
                    if (!window.confirm(`Bu poliçeden yenileme talebi (RFQ) türetilecek. Mevcut talep verileri kopyalanır; yeni dönem başlangıcı poliçe bitiş tarihi olur. Onaylıyor musunuz?`)) return;
                    void (async () => {
                      try {
                        const r = await apiRequest(`/api/insurance/policies/${policyDetail.id}/renew`, { method: 'POST', body: '{}' }) as { id: string; rfqNo: string };
                        notify('ok', `Yenileme talebi açıldı: ${r.rfqNo}`);
                        setPolicyDetail(null); setDetail(null); setTab('talepler');
                        await load(); await openDetail(r.id);
                      } catch (e) { notify('err', e instanceof Error ? e.message : 'Yenileme hatası'); }
                    })();
                  }}><RefreshCw className="h-4 w-4" /> Poliçeden Talep Türet (Yenile)</button>
                )}
              </div>
              {assistOut && (
                <div className="mt-3 rounded-lg border border-violet-200 bg-violet-50 p-3">
                  <p className="text-sm font-bold text-violet-900">{assistOut.title}</p>
                  <p className="mt-0.5 text-xs text-violet-700">Kural tabanlı kontrol; karar yetkili kullanıcıdadır.</p>
                  {assistOut.items.length ? assistOut.items.map((it, i) => <p key={i} className={cn('mt-1 text-xs', it.severity === 'error' ? 'text-red-700' : 'text-amber-800')}>• {it.message || it.label}</p>) : <p className="mt-1 text-xs text-emerald-700">• Sorun bulunmadı.</p>}
                </div>
              )}

              <h4 className="mt-4 mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-700"><FileText className="h-4 w-4" /> Poliçe Belgeleri ({policyDetail.documents?.length || 0}) — acente yükler, EXIMERA inceler/onaylar</h4>
              <div className="space-y-1">{(policyDetail.documents || []).map(d => (
                <div key={d.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-100 bg-slate-50 px-2 py-1 text-xs">
                  <b className="text-slate-700">{d.title}</b><span className="text-slate-400">[{DOC_CATEGORIES.find(([k]) => k === d.category)?.[1] || d.category}]</span>
                  <span className={cn('rounded-full border px-1.5 font-semibold', d.status === 'approved' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : d.status === 'rejected' ? 'border-red-200 bg-red-50 text-red-700' : 'border-amber-200 bg-amber-50 text-amber-700')}>{DOC_STATUS_LABELS[d.status] || d.status}</span>
                  {d.reviewNote && <span className="text-slate-500">not: {d.reviewNote}</span>}
                  <a className="text-blue-700 underline" href={`/api/insurance/documents/${d.id}/file`} target="_blank" rel="noreferrer">İndir</a>
                  <button className="font-semibold text-violet-700" onClick={() => void (async () => {
                    try { setParseOut({ docTitle: d.title, ...(await apiRequest(`/api/insurance/documents/${d.id}/parse`, { method: 'POST', body: '{}' }) as { parsed: boolean; reason: string | null; suggestions: { field: string; label: string; value: string }[]; note: string }) }); }
                    catch (e) { notify('err', e instanceof Error ? e.message : 'Ayrıştırma hatası'); }
                  })()}>Ayrıştır</button>
                  {d.status !== 'approved' && <button className="font-semibold text-emerald-700" onClick={() => act(async () => { await apiRequest(`/api/insurance/documents/${d.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'approved' }) }); }, 'Belge onaylandı')}>Onayla</button>}
                  {d.status !== 'rejected' && <button className="font-semibold text-red-700" onClick={() => { const n = window.prompt('Red gerekçesi:'); if (n !== null) void act(async () => { await apiRequest(`/api/insurance/documents/${d.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'rejected', reviewNote: n }) }); }, 'Belge reddedildi'); }}>Reddet</button>}
                </div>
              ))}
              </div>

              {!!policyDetail.endorsements?.length && <p className="mt-2 text-xs text-slate-600">Zeyilnameler: {policyDetail.endorsements.map(e => `${e.endorsementNo} (${ENDORSEMENT_STATUS_LABELS[e.status] || e.status})`).join(', ')}</p>}
              {!!policyDetail.claims?.length && <p className="text-xs text-slate-600">Hasarlar: {policyDetail.claims.map(c => `${c.claimNo} (${CLAIM_STATUS_LABELS[c.status] || c.status})`).join(', ')}</p>}
            </div>
          )}
        </div>
      )}

      {tab === 'takip' && (
        <div className="space-y-4">
          <div className={cn(card, 'border-amber-200 bg-amber-50')}>
            <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-amber-900"><AlertTriangle className="h-4 w-4" /> Kapsam Uyarıları ({alerts.filter(a => a.status === 'new').length} yeni / {alerts.length} toplam) — 8 kural tabanlı uyarı; AI kararı yoktur</p>
            <div className="max-h-52 space-y-1 overflow-y-auto">
              {alerts.map(a => (
                <div key={a.id} className={cn('flex flex-wrap items-center gap-2 rounded-lg border px-2 py-1 text-xs', sevCls(a.severity), a.status !== 'new' && 'opacity-60')}>
                  <b>{ALERT_TYPE_LABELS[a.alertType] || a.alertType}</b>
                  <span>{a.message}</span>
                  {a.rfqNo && <span className="font-mono text-slate-500">{a.rfqNo}</span>}
                  {a.shipmentRef && <span className="font-mono">{a.shipmentRef}</span>}
                  <span className="text-slate-400">{dt(a.createdAt)}</span>
                  {a.status === 'new' && <>
                    <button className="font-semibold underline" onClick={() => act(async () => { await apiRequest(`/api/insurance/alerts/${a.id}`, { method: 'POST', body: JSON.stringify({ status: 'ack' }) }); }, 'Uyarı fark edildi olarak işaretlendi')}>Fark Edildi</button>
                    <button className="font-semibold underline" onClick={() => act(async () => { await apiRequest(`/api/insurance/alerts/${a.id}`, { method: 'POST', body: JSON.stringify({ status: 'resolved' }) }); }, 'Uyarı çözüldü')}>Çözüldü</button>
                  </>}
                </div>
              ))}
              {!alerts.length && <p className="text-xs text-amber-700">Uyarı yok — "Yenile" ile motoru tekrar çalıştırın.</p>}
            </div>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-slate-200 bg-slate-50 text-left uppercase text-slate-500">
                <th className="px-2 py-1.5">Talep</th><th className="px-2 py-1.5">Acente</th><th className="px-2 py-1.5">Poliçe</th><th className="px-2 py-1.5">Poliçe Durumu</th><th className="px-2 py-1.5">Sigorta Durumu</th><th className="px-2 py-1.5">Sevkiyat Durumu</th><th className="px-2 py-1.5">Sevkiyat</th><th className="px-2 py-1.5">Tarihler</th><th className="px-2 py-1.5">Hasar</th>
              </tr></thead>
              <tbody>
                {tracking.map(t => (
                  <tr key={t.requestId} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-2 py-1.5"><span className="font-mono">{t.rfqNo}</span><p>{t.title}</p></td>
                    <td className="px-2 py-1.5">{t.agencyName || '—'}</td>
                    <td className="px-2 py-1.5 font-mono">{t.policyNo || '—'}</td>
                    <td className="px-2 py-1.5">{t.policyStatusLabel ? <span className={cn('rounded-full border px-1.5 font-semibold', pChipCls(t.policyStatus!))}>{t.policyStatusLabel}</span> : '—'}</td>
                    <td className="px-2 py-1.5">{t.insuranceStatusLabel || '—'}</td>
                    <td className="px-2 py-1.5">{t.shipmentStatusLabel || '—'}</td>
                    <td className="px-2 py-1.5 font-mono">{t.shipmentRef || '—'}</td>
                    <td className="px-2 py-1.5">Y: {t.estLoadDate || '—'} / A: {t.actLoadDate || '—'}<br />V: {t.estArrivalDate || '—'}</td>
                    <td className="px-2 py-1.5">{t.claimStatusLabel || '—'}</td>
                  </tr>
                ))}
                {!tracking.length && <tr><td colSpan={9} className="px-2 py-6 text-center text-slate-400">Takip kaydı yok.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'zeyilname' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-500">Zeyilname akışı: talep → acente bilgiler girer + belge yükler → EXIMERA onaylar. Onaylanan zeyilname poliçeyi "Zeyilnameli" durumuna alır; geçmiş korunur.</p>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase text-slate-500">
                <th className="px-3 py-2">No</th><th className="px-3 py-2">Poliçe</th><th className="px-3 py-2">Acente</th><th className="px-3 py-2">Kaynak</th><th className="px-3 py-2">Tip</th><th className="px-3 py-2">Gerekçe / Değişim</th><th className="px-3 py-2">Ek Prim / İade</th><th className="px-3 py-2">Durum</th><th className="px-3 py-2"></th>
              </tr></thead>
              <tbody>
                {endorsements.map(e => (
                  <tr key={e.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono text-xs">{e.endorsementNo}</td>
                    <td className="px-3 py-2 font-mono text-xs">{e.policyNo}</td>
                    <td className="px-3 py-2 text-xs">{e.agencyName || '—'}</td>
                    <td className="px-3 py-2 text-xs">{e.requestedSource === 'agency' ? <span className="rounded-full border border-blue-200 bg-blue-50 px-1.5 text-blue-700">Acente</span> : <span className="rounded-full border border-slate-200 bg-slate-100 px-1.5 text-slate-600">EXIMERA</span>}</td>
                    <td className="px-3 py-2">{e.agencyName}</td>
                    <td className="px-3 py-2">{e.typeLabel}</td>
                    <td className="px-3 py-2 text-xs">{e.reason}{e.oldValue || e.newValue ? <p className="text-slate-400">{e.oldValue || '—'} → {e.newValue || '—'}</p> : ''}</td>
                    <td className="px-3 py-2 text-xs">{e.extraPremium ? `+${amt(e.extraPremium, e.currency)}` : ''}{e.refundAmount ? ` -${amt(e.refundAmount, e.currency)}` : ''}{!e.extraPremium && !e.refundAmount ? '—' : ''}</td>
                    <td className="px-3 py-2"><span className={cn('rounded-full border px-2 py-0.5 text-xs font-semibold', e.status === 'approved' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : e.status === 'rejected' || e.status === 'cancelled' ? 'border-red-200 bg-red-50 text-red-700' : 'border-amber-200 bg-amber-50 text-amber-700')}>{e.statusLabel}</span></td>
                    <td className="px-3 py-2 text-right">
                      {['document_uploaded', 'insurer_approval', 'requested'].includes(e.status) && (
                        <div className="flex justify-end gap-1">
                          <button className={cn(btn, 'bg-emerald-600 text-white')} onClick={() => act(async () => { await apiRequest(`/api/insurance/endorsements/${e.id}/decide`, { method: 'PATCH', body: JSON.stringify({ decision: 'approved' }) }); }, 'Zeyilname onaylandı')}>Onayla</button>
                          <button className={cn(btn, 'border border-red-200 text-red-700')} onClick={() => act(async () => { await apiRequest(`/api/insurance/endorsements/${e.id}/decide`, { method: 'PATCH', body: JSON.stringify({ decision: 'rejected' }) }); }, 'Zeyilname reddedildi')}>Reddet</button>
                          <button className={cn(btn, 'border border-slate-300')} onClick={() => act(async () => { await apiRequest(`/api/insurance/endorsements/${e.id}/decide`, { method: 'PATCH', body: JSON.stringify({ decision: 'cancelled' }) }); }, 'Zeyilname iptal edildi')}>İptal</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {!endorsements.length && <tr><td colSpan={8} className="px-3 py-6 text-center text-slate-400">Zeyilname yok — Poliçeler sekmesinden talep edin.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'hasar' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-500">Hasar akışı (12 durum): bildirim → sigortacıya bildirim → inceleme/eksper → değerlendirme → karar → ödeme → kapatma. Dosya kapatma kararı EXIMERA iç birimindir.</p>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase text-slate-500">
                <th className="px-3 py-2">No</th><th className="px-3 py-2">Poliçe / Talep</th><th className="px-3 py-2">Acente</th><th className="px-3 py-2">Tarih</th><th className="px-3 py-2">Açıklama</th><th className="px-3 py-2">Tahmini Tutar</th><th className="px-3 py-2">Sigortacı Ref</th><th className="px-3 py-2">Durum</th><th className="px-3 py-2"></th>
              </tr></thead>
              <tbody>
                {claims.map(c => (
                  <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono text-xs">{c.claimNo}</td>
                    <td className="px-3 py-2 font-mono text-xs">{c.policyNo}<p className="text-slate-400">{c.rfqNo || ''}</p></td>
                    <td className="px-3 py-2">{c.agencyName || '—'}</td>
                    <td className="px-3 py-2 text-xs">{c.claimDate}</td>
                    <td className="px-3 py-2 max-w-xs truncate text-xs" title={c.description}>{c.description}</td>
                    <td className="px-3 py-2">{amt(c.estimatedAmount, c.currency)}</td>
                    <td className="px-3 py-2 font-mono text-xs">{c.insurerFileRef || '—'}</td>
                    <td className="px-3 py-2"><span className={cn('rounded-full border px-2 py-0.5 text-xs font-semibold', c.status === 'closed' ? 'border-slate-200 bg-slate-100 text-slate-600' : c.status === 'rejected' ? 'border-red-200 bg-red-50 text-red-700' : c.status === 'paid' || c.status === 'approved' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700')}>{c.statusLabel}</span></td>
                    <td className="px-3 py-2">
                      <select className={cn(inp, 'w-44')} defaultValue="" onChange={e => { const to = e.target.value; if (!to) return; const note = window.prompt('Not (opsiyonel):') || ''; void act(async () => { await apiRequest(`/api/insurance/claims/${c.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: to, note }) }); }, 'Hasar durumu güncellendi'); }}>
                        <option value="">Durumu değiştir…</option>
                        {Object.entries(CLAIM_STATUS_LABELS).filter(([k]) => k !== c.status).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    </td>
                  </tr>
                ))}
                {!claims.length && <tr><td colSpan={9} className="px-3 py-6 text-center text-slate-400">Hasar dosyası yok.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── RFQ oluşturma formu ── */}
      {showRfqForm && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-6" onClick={() => setShowRfqForm(false)}>
          <div className="w-full max-w-3xl rounded-2xl bg-white p-5 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between"><h3 className="text-lg font-bold">Yeni Sigorta Talebi (RFQ — anonim, müşteri bilgisi İÇERMEZ)</h3><button onClick={() => setShowRfqForm(false)}><X className="h-5 w-5" /></button></div>
            <div className="grid gap-2.5 md:grid-cols-3">
              <label className="md:col-span-3 text-xs font-semibold text-slate-600">Başlık *<input className={cn(inp, 'mt-0.5')} value={rfqForm.title} onChange={e => setRfqForm({ ...rfqForm, title: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Emtia<input className={cn(inp, 'mt-0.5')} value={rfqForm.commodity} onChange={e => setRfqForm({ ...rfqForm, commodity: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">GTİP/HS (kullanıcı sağlar)<input className={cn(inp, 'mt-0.5')} value={rfqForm.hsCode} onChange={e => setRfqForm({ ...rfqForm, hsCode: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Taşıma Şekli<select className={cn(inp, 'mt-0.5')} value={rfqForm.transportMode} onChange={e => setRfqForm({ ...rfqForm, transportMode: e.target.value })}>{TRANSPORT_MODES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
              <label className="text-xs font-semibold text-slate-600">Incoterms 2020 (named place rotada)<select className={cn(inp, 'mt-0.5')} value={rfqForm.incoterms} onChange={e => setRfqForm({ ...rfqForm, incoterms: e.target.value })}><option value="">—</option>{INCOTERMS.map(x => <option key={x}>{x}</option>)}</select></label>
              <label className="text-xs font-semibold text-slate-600">Named Place (teslim yeri — §5.5 ayrı kayıt)<input className={cn(inp, 'mt-0.5')} value={rfqForm.incotermsNamedPlace} onChange={e => setRfqForm({ ...rfqForm, incotermsNamedPlace: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Üretim Ülkesi (§5.2 — menşeden ayrı)<input className={cn(inp, 'mt-0.5')} value={rfqForm.productionCountry} onChange={e => setRfqForm({ ...rfqForm, productionCountry: e.target.value })} /></label>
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
              <label className="text-xs font-semibold text-slate-600">Navlun Bedeli<input className={cn(inp, 'mt-0.5')} value={rfqForm.freightValue} onChange={e => setRfqForm({ ...rfqForm, freightValue: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Diğer Masraflar<input className={cn(inp, 'mt-0.5')} value={rfqForm.otherCharges} onChange={e => setRfqForm({ ...rfqForm, otherCharges: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">İstenen Sigorta Bedeli (CIF+%10 otomatik VARDIR denmez — talep sahibi belirtir)<input className={cn(inp, 'mt-0.5')} value={rfqForm.requestedInsuredValue} onChange={e => setRfqForm({ ...rfqForm, requestedInsuredValue: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">İstenen Sigorta Limiti<input className={cn(inp, 'mt-0.5')} value={rfqForm.requestedLimit} onChange={e => setRfqForm({ ...rfqForm, requestedLimit: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">EXIMERA Sevkiyat Referansı<input className={cn(inp, 'mt-0.5')} value={rfqForm.eximeraRef} onChange={e => setRfqForm({ ...rfqForm, eximeraRef: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Teklif Son Tarihi<input type="date" className={cn(inp, 'mt-0.5')} value={rfqForm.quoteDeadline} onChange={e => setRfqForm({ ...rfqForm, quoteDeadline: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Sevkiyat Başlangıcı<input type="date" className={cn(inp, 'mt-0.5')} value={rfqForm.voyageStart} onChange={e => setRfqForm({ ...rfqForm, voyageStart: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Tahmini Teslim<input type="date" className={cn(inp, 'mt-0.5')} value={rfqForm.voyageEnd} onChange={e => setRfqForm({ ...rfqForm, voyageEnd: e.target.value })} /></label>
              <label className="text-xs font-semibold text-slate-600">Öncelik<select className={cn(inp, 'mt-0.5')} value={rfqForm.priority} onChange={e => setRfqForm({ ...rfqForm, priority: e.target.value })}><option value="low">Düşük</option><option value="normal">Normal</option><option value="high">Yüksek</option><option value="urgent">Acil</option></select></label>
              <label className="md:col-span-3 text-xs font-semibold text-slate-600">İstenen Teminat Kapsamı (ICC A/B/C + ek teminatlar; ayrı satırlar için detaydaki formu kullanın)<textarea className={cn(inp, 'mt-0.5')} rows={2} value={rfqForm.coverageRequested} onChange={e => setRfqForm({ ...rfqForm, coverageRequested: e.target.value })} /></label>
              <label className="md:col-span-3 text-xs font-semibold text-slate-600">Özel Riskler / Ek Açıklamalar (acente görür)<textarea className={cn(inp, 'mt-0.5')} rows={2} value={rfqForm.specialNotes} onChange={e => setRfqForm({ ...rfqForm, specialNotes: e.target.value })} /></label>
              <label className="md:col-span-3 text-xs font-semibold text-slate-600">EXIMERA İç Notu (acente ASLA görmez)<textarea className={cn(inp, 'mt-0.5 bg-amber-50')} rows={2} value={rfqForm.internalNotes} onChange={e => setRfqForm({ ...rfqForm, internalNotes: e.target.value })} /></label>
            </div>
            {/* v57 §20 — çok kalemli RFQ: kalemler doluysa başlık mal bedeli kalemlerin TOPLAMIDIR (aritmetik); uyuşmazlıkta 400 */}
            <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-700">Kalem Listesi (§20 — opsiyonel; tek polinomial kargo için boş bırakın)</p>
                <button type="button" className={cn(btn, 'border border-slate-300')} onClick={() => setRfqItems(rows => [...rows, { commodity: '', hsCode: '', quantity: '', unit: '', cargoValue: '', note: '' }])}><Plus className="h-3.5 w-3.5" /> Kalem Ekle</button>
              </div>
              {rfqItems.map((it, i) => (
                <div key={i} className="mt-2 grid grid-cols-1 items-end gap-1.5 md:grid-cols-7">
                  <label className="text-[11px] font-semibold text-slate-600 md:col-span-2">Emtia<input className={cn(inp, 'mt-0.5')} value={it.commodity} onChange={e => setRfqItems(rows => rows.map((r, j) => j === i ? { ...r, commodity: e.target.value } : r))} /></label>
                  <label className="text-[11px] font-semibold text-slate-600">GTİP/HS<input className={cn(inp, 'mt-0.5')} value={it.hsCode} onChange={e => setRfqItems(rows => rows.map((r, j) => j === i ? { ...r, hsCode: e.target.value } : r))} /></label>
                  <label className="text-[11px] font-semibold text-slate-600">Miktar<input className={cn(inp, 'mt-0.5')} value={it.quantity} onChange={e => setRfqItems(rows => rows.map((r, j) => j === i ? { ...r, quantity: e.target.value } : r))} /></label>
                  <label className="text-[11px] font-semibold text-slate-600">Birim<input className={cn(inp, 'mt-0.5')} value={it.unit} onChange={e => setRfqItems(rows => rows.map((r, j) => j === i ? { ...r, unit: e.target.value } : r))} /></label>
                  <label className="text-[11px] font-semibold text-slate-600">Mal Bedeli<input className={cn(inp, 'mt-0.5')} value={it.cargoValue} onChange={e => setRfqItems(rows => rows.map((r, j) => j === i ? { ...r, cargoValue: e.target.value } : r))} /></label>
                  <label className="text-[11px] font-semibold text-slate-600">Not<input className={cn(inp, 'mt-0.5')} value={it.note} onChange={e => setRfqItems(rows => rows.map((r, j) => j === i ? { ...r, note: e.target.value } : r))} /></label>
                  <button type="button" className={cn(btn, 'border border-red-200 text-red-700 hover:bg-red-50')} onClick={() => setRfqItems(rows => rows.filter((_, j) => j !== i))}>Sil</button>
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button className={cn(btn, 'border border-slate-300')} onClick={() => { setShowRfqForm(false); setRfqItems([]); }}>Vazgeç</button>
              <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={createRfq}>Oluştur</button>
            </div>
          </div>
        </div>
      )}

      {/* ── v57 §14.3 — kural tabanlı ayrıştırma sonucu (yalnız ÖNERİ; hiçbir alan otomatik yazılmaz) ── */}
      {parseOut && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6" onClick={() => setParseOut(null)}>
          <div className="max-h-[80vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl" onClick={e => e.stopPropagation()}>
            <div className="mb-3 flex items-start justify-between gap-3">
              <div><h3 className="text-lg font-bold">Kural Tabanlı Ayrıştırma (§14.3 — LLM yok)</h3>
              <p className="text-xs text-slate-500">Belge: {parseOut.docTitle}</p></div>
              <button onClick={() => setParseOut(null)}><X className="h-5 w-5 text-slate-400" /></button>
            </div>
            {parseOut.parsed ? (
              <>
                {parseOut.suggestions.length ? (
                  <div className="space-y-1.5">
                    {parseOut.suggestions.map((sg, i) => (
                      <div key={i} className="flex flex-wrap items-center gap-2 rounded-lg border border-violet-100 bg-violet-50 px-3 py-2 text-sm">
                        <b className="text-violet-900">{sg.label}:</b> <span className="font-mono text-slate-800">{sg.value}</span>
                      </div>
                    ))}
                  </div>
                ) : <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Kural eşleşmesi bulunamadı — öneri üretilmedi (uydurma yok). Belgeyi elle doğrulayın.</p>}
                <p className="mt-3 rounded-lg bg-slate-50 p-2 text-xs text-slate-600">{parseOut.note}</p>
              </>
            ) : <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">{parseOut.reason}</p>}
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
              <input className="mb-3 w-full rounded border border-slate-300 px-2 py-1.5 text-sm" placeholder="Acente notu (isteğe bağlı — §6.1, seçili tüm acentelere yazılır)" value={sendNote} onChange={e => setSendNote(e.target.value)} />
              <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => act(async () => { const r = await apiRequest(`/api/insurance/rfqs/${sendModal.rfqId}/send`, { method: 'POST', body: JSON.stringify({ agencyIds: sendModal.selected, note: sendNote || undefined }) }) as { sent: number }; setSendModal(null); setSendNote(''); notify('ok', `${r.sent} acenteye dağıtıldı`); }, 'Dağıtım tamamlandı')}>Dağıt</button>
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
              <label className="md:col-span-2 text-xs font-semibold text-slate-600">Branş Uzmanlıkları (§6.1 filtre — virgülle: icc_a, war_risks, reefer_cargo…)<input className={cn(inp, 'mt-0.5')} value={agencyForm.branches} onChange={e => setAgencyForm({ ...agencyForm, branches: e.target.value })} /></label>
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
            <p className="mt-2 text-xs text-slate-500"><b>Branş uzmanlıkları:</b> {agencyDetail.agency.branches?.length ? agencyDetail.agency.branches.map(bk => INS_BRANCH_LABELS[bk] || bk).join(', ') : '—'} · <b>MFA:</b> {agencyDetail.agency.mfaRequired ? 'zorunlu' : 'isteğe bağlı'}</p>
            <div className="mt-3 flex gap-2">
              <button className={cn(btn, agencyDetail.agency.mfaRequired ? 'border border-emerald-300 bg-emerald-50 text-emerald-700' : 'border border-slate-300')} onClick={() => act(async () => { await apiRequest(`/api/insurance/agencies/${agencyDetail.agency.id}`, { method: 'PATCH', body: JSON.stringify({ mfaRequired: !agencyDetail.agency.mfaRequired }) }); await openAgency(agencyDetail.agency.id); }, agencyDetail.agency.mfaRequired ? 'MFA isteğe bağlıya alındı' : 'MFA zorunlu tutuldu')}>{agencyDetail.agency.mfaRequired ? 'MFA Zorunlu (kapat)' : 'MFA Zorunlu (aç)'}</button>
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

      {/* ── Poliçe talimatı modalı ── */}
      {policyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6" onClick={() => setPolicyModal(null)}>
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl" onClick={e => e.stopPropagation()}>
            <h3 className="mb-1 text-lg font-bold">Kabul Edilen Tekliften Poliçe Talimatı Aç</h3>
            <p className="mb-3 text-xs text-slate-500">{policyModal.quote.quoteNo} · {policyModal.quote.agencyName} · {policyModal.quote.insurerCompany} · brüt prim {amt(policyModal.quote.grossPremium, policyModal.quote.currency)}</p>
            <p className="mb-2 rounded-lg bg-blue-50 p-2 text-xs text-blue-900">Poliçe talimatı açılır (durum: Hazırlanıyor) → acente poliçe bilgilerini girer ve belgeleri yükler → EXIMERA inceler ve düzenler.</p>
            <label className="block text-xs font-semibold text-slate-600">Başlangıç Tarihi *<input type="date" className={cn(inp, 'mt-0.5')} value={policyModal.startDate} onChange={e => setPolicyModal({ ...policyModal, startDate: e.target.value })} /></label>
            <label className="mt-2 block text-xs font-semibold text-slate-600">Bitiş Tarihi *<input type="date" className={cn(inp, 'mt-0.5')} value={policyModal.endDate} onChange={e => setPolicyModal({ ...policyModal, endDate: e.target.value })} /></label>
            <div className="mt-4 flex justify-end gap-2">
              <button className={cn(btn, 'border border-slate-300')} onClick={() => setPolicyModal(null)}>Vazgeç</button>
              <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => act(async () => { await apiRequest('/api/insurance/policies', { method: 'POST', body: JSON.stringify({ quoteId: policyModal.quote.id, startDate: policyModal.startDate, endDate: policyModal.endDate }) }); setPolicyModal(null); setTab('policeler'); }, 'Poliçe talimatı açıldı — acente bilgileri girecek, EXIMERA düzenleyecek')}>Poliçe Talimatı Aç</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Zeyilname talep modalı ── */}
      {endorseModalOpen && policyDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6" onClick={() => setEndorseModalOpen(false)}>
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl" onClick={e => e.stopPropagation()}>
            <h3 className="mb-1 text-lg font-bold">Zeyilname Talep Et</h3>
            <p className="mb-3 text-xs text-slate-500">{policyDetail.policyNo} — acente bilgileri girip belge yükler; EXIMERA onaylar. Geçmiş korunur.</p>
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-slate-600">Değişiklik Tipi *<select className={cn(inp, 'mt-0.5')} value={endorseForm.type} onChange={e => setEndorseForm({ ...endorseForm, type: e.target.value })}>{ENDORSEMENT_TYPES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
              <label className="block text-xs font-semibold text-slate-600">Değişiklik Gerekçesi *<textarea className={cn(inp, 'mt-0.5')} rows={2} value={endorseForm.reason} onChange={e => setEndorseForm({ ...endorseForm, reason: e.target.value })} /></label>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs font-semibold text-slate-600">Eski Değer<input className={cn(inp, 'mt-0.5')} value={endorseForm.oldValue} onChange={e => setEndorseForm({ ...endorseForm, oldValue: e.target.value })} /></label>
                <label className="text-xs font-semibold text-slate-600">Yeni Değer<input className={cn(inp, 'mt-0.5')} value={endorseForm.newValue} onChange={e => setEndorseForm({ ...endorseForm, newValue: e.target.value })} /></label>
                <label className="text-xs font-semibold text-slate-600">Ek Prim<input className={cn(inp, 'mt-0.5')} value={endorseForm.extraPremium} onChange={e => setEndorseForm({ ...endorseForm, extraPremium: e.target.value })} /></label>
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button className={cn(btn, 'border border-slate-300')} onClick={() => setEndorseModalOpen(false)}>Vazgeç</button>
              <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => act(async () => { await apiRequest(`/api/insurance/policies/${policyDetail.id}/endorsements`, { method: 'POST', body: JSON.stringify({ ...endorseForm, extraPremium: endorseForm.extraPremium || undefined }) }); setEndorseModalOpen(false); setTab('zeyilname'); }, 'Zeyilname talebi kaydedildi — acente belge yükleyecek')}>Zeyilname Talebi Aç</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Hasar bildirim modalı ── */}
      {claimModalOpen && policyDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6" onClick={() => setClaimModalOpen(false)}>
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl" onClick={e => e.stopPropagation()}>
            <h3 className="mb-1 text-lg font-bold">Hasar Bildirimi</h3>
            <p className="mb-3 text-xs text-slate-500">{policyDetail.policyNo} — dosya no EXM-INC-… olarak atanır; durum takibi Hasarlar sekmesinde.</p>
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-slate-600">Hasar Tarihi *<input type="date" className={cn(inp, 'mt-0.5')} value={claimForm.claimDate} onChange={e => setClaimForm({ ...claimForm, claimDate: e.target.value })} /></label>
              <label className="block text-xs font-semibold text-slate-600">Sevkiyat Referansı<input className={cn(inp, 'mt-0.5')} value={claimForm.shipmentRef} onChange={e => setClaimForm({ ...claimForm, shipmentRef: e.target.value })} /></label>
              <label className="block text-xs font-semibold text-slate-600">Hasar Açıklaması *<textarea className={cn(inp, 'mt-0.5')} rows={3} value={claimForm.description} onChange={e => setClaimForm({ ...claimForm, description: e.target.value })} /></label>
              <div className="grid grid-cols-2 gap-2">
                <label className="text-xs font-semibold text-slate-600">Tahmini Hasar Tutarı<input className={cn(inp, 'mt-0.5')} value={claimForm.estimatedAmount} onChange={e => setClaimForm({ ...claimForm, estimatedAmount: e.target.value })} /></label>
                <label className="text-xs font-semibold text-slate-600">Para Birimi<select className={cn(inp, 'mt-0.5')} value={claimForm.currency} onChange={e => setClaimForm({ ...claimForm, currency: e.target.value })}>{CURRENCIES.map(x => <option key={x}>{x}</option>)}</select></label>
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button className={cn(btn, 'border border-slate-300')} onClick={() => setClaimModalOpen(false)}>Vazgeç</button>
              <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => act(async () => { await apiRequest(`/api/insurance/policies/${policyDetail.id}/claims`, { method: 'POST', body: JSON.stringify({ ...claimForm, estimatedAmount: claimForm.estimatedAmount || undefined }) }); setClaimModalOpen(false); setTab('hasar'); }, 'Hasar bildirimi kaydedildi')}>Hasar Bildir</button>
            </div>
          </div>
        </div>
      )}
      {tab === 'bildirimler' && (
        <div className="space-y-4">
          <div className={cn(card, 'p-3')}>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900"><Bell className="h-4 w-4 text-blue-700" /> Bildirimler ({notifUnread} okunmadı) — master §16 olay akışı</h3>
              <button className={cn(btn, 'border border-slate-300 bg-white')} disabled={!notifUnread} onClick={() => act(async () => { await apiRequest('/api/insurance/notifications/read-all', { method: 'POST' }); await load(); }, 'Tüm bildirimler okundu')}>Tümünü okundu işaretle</button>
            </div>
            <div className="max-h-64 space-y-1 overflow-y-auto">
              {notifs.map(n => (
                <div key={n.id} className={cn('flex flex-wrap items-center gap-2 rounded-lg border px-2 py-1 text-xs', !n.readAt ? 'border-blue-200 bg-blue-50/60' : 'border-slate-200 opacity-70')}>
                  {!n.readAt && <span className="inline-block h-2 w-2 rounded-full bg-blue-700" />}
                  <b>{n.title}</b>
                  {n.body && <span className="text-slate-500">{n.body}</span>}
                  <span className="font-mono text-slate-400">{n.event}</span>
                  <span className="text-slate-400">{dt(n.createdAt)}</span>
                  <span className="rounded-full border border-slate-200 px-1.5 text-[10px] text-slate-500">e-posta: {n.emailStatus === 'sent' ? 'gönderildi' : n.emailStatus === 'pending' ? 'kuyrukta' : n.emailStatus === 'failed' ? 'hata' : 'SMTP kapalı'}</span>
                  {!n.readAt && <button className="font-semibold underline" onClick={() => act(async () => { await apiRequest(`/api/insurance/notifications/${n.id}/read`, { method: 'POST' }); await load(); }, 'Okundu')}>Okundu</button>}
                </div>
              ))}
              {!notifs.length && <p className="text-xs text-slate-400">Bildirim yok.</p>}
            </div>
          </div>
          <div className={cn(card, 'p-3')}>
            <h3 className="mb-2 text-sm font-bold text-slate-900">Görevler (master §16 — insan görev takibi; AI görev açamaz)</h3>
            <div className="mb-2 flex flex-wrap items-end gap-2">
              <input className="rounded border border-slate-300 px-2 py-1 text-xs" placeholder="Görev başlığı" value={taskForm.title} onChange={e => setTaskForm({ ...taskForm, title: e.target.value })} />
              <input className="rounded border border-slate-300 px-2 py-1 text-xs" placeholder="Sorumlu kullanıcı adı" value={taskForm.assignedTo} onChange={e => setTaskForm({ ...taskForm, assignedTo: e.target.value })} />
              <input type="date" className="rounded border border-slate-300 px-2 py-1 text-xs" value={taskForm.dueAt} onChange={e => setTaskForm({ ...taskForm, dueAt: e.target.value })} />
              <button className={cn(btn, 'border border-slate-300 bg-white')} onClick={() => act(async () => { await apiRequest('/api/insurance/tasks', { method: 'POST', body: JSON.stringify(taskForm) }); setTaskForm({ title: '', assignedTo: '', dueAt: '' }); await load(); }, 'Görev kaydedildi')}>Görev Aç</button>
            </div>
            <div className="max-h-52 space-y-1 overflow-y-auto">
              {tasks.map(t => (
                <div key={t.id} className={cn('flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 px-2 py-1 text-xs', t.status === 'done' && 'opacity-60')}>
                  <b>{t.title}</b>
                  <span className="text-slate-500">→ {t.assignedTo}</span>
                  {t.dueAt && <span className="text-amber-700">termin: {t.dueAt}</span>}
                  <span className={cn('rounded-full border px-1.5 font-semibold', t.status === 'open' ? 'border-amber-200 bg-amber-50 text-amber-700' : t.status === 'done' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-slate-100 text-slate-500')}>{t.status === 'open' ? 'açık' : t.status === 'done' ? 'tamam' : 'iptal'}</span>
                  {t.status !== 'done' && <button className="font-semibold underline" onClick={() => act(async () => { await apiRequest(`/api/insurance/tasks/${t.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'done' }) }); await load(); }, 'Görev tamamlandı')}>Tamamlandı</button>}
                  {t.status === 'open' && <button className="underline text-slate-400" onClick={() => act(async () => { await apiRequest(`/api/insurance/tasks/${t.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'cancelled' }) }); await load(); }, 'Görev iptal edildi')}>İptal</button>}
                </div>
              ))}
              {!tasks.length && <p className="text-xs text-slate-400">Görev yok.</p>}
            </div>
          </div>
          <div className={cn(card, 'p-3')}>
            <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-900"><Bot className="h-4 w-4 text-blue-700" /> Sigorta Takip Asistanı (master §19.4 — kural tabanlı, LLM yok)</h3>
            {assistTrk && (
              <div className="grid gap-2 text-xs md:grid-cols-2">
                <div className="rounded-lg border border-slate-200 p-2"><b>Poliçe bitişi ≤30 gün:</b> {assistTrk.expiringPolicies.length ? assistTrk.expiringPolicies.map(x => `${x.policyNo} (${x.endDate})`).join(', ') : '—'}</div>
                <div className="rounded-lg border border-slate-200 p-2"><b>Poliçesiz sevkiyat:</b> {assistTrk.shipmentsWithoutPolicy.length ? assistTrk.shipmentsWithoutPolicy.map(x => x.shipmentRef).join(', ') : '—'}</div>
                <div className="rounded-lg border border-slate-200 p-2"><b>Sertifikası eksik poliçe:</b> {assistTrk.missingCertificates.length ? assistTrk.missingCertificates.map(x => `${x.policyNo} (${x.agencyName})`).join(', ') : '—'}</div>
                <div className="rounded-lg border border-slate-200 p-2"><b>Bekleyen zeyilname:</b> {assistTrk.pendingEndorsements.length ? assistTrk.pendingEndorsements.map(x => `${x.endorsementNo} (${x.status})`).join(', ') : '—'}</div>
                <div className="rounded-lg border border-slate-200 p-2 md:col-span-2"><b>Açık hasar bekleme:</b> {assistTrk.claimWaiting.length ? assistTrk.claimWaiting.map(x => `${x.claimNo} (${x.daysOpen} gün)`).join(', ') : '—'}</div>
                <p className="text-[11px] text-slate-400 md:col-span-2">{assistTrk.note}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'entegrasyon' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-500">EXIMERA Core entegrasyon sözleşmesi (§24.14): Core → sigorta webhook'u HMAC imza + timestamp (replay penceresi) + event_id idempotency ile gelir → inbox → iş kuyruğu → işleme → outbox onayı → mock/canlı teslim → API olay günlüğü. Ayarlar yalnız iç birimde.</p>
          {!integ || !integForm ? <div className={card}><p className="text-sm text-slate-400">Yükleniyor…</p></div> : <>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className={card}><p className="text-xs uppercase text-slate-400">Inbox</p>{Object.entries(integ.inbox).map(([k, v]) => <p key={k} className="text-sm">{k}: <b>{v}</b></p>) || null}{!Object.keys(integ.inbox).length && <p className="text-sm text-slate-300">boş</p>}</div>
              <div className={card}><p className="text-xs uppercase text-slate-400">Outbox</p>{Object.entries(integ.outbox).map(([k, v]) => <p key={k} className="text-sm">{k}: <b>{v}</b></p>)}{!Object.keys(integ.outbox).length && <p className="text-sm text-slate-300">boş</p>}</div>
              <div className={card}><p className="text-xs uppercase text-slate-400">İş Kuyruğu</p>{Object.entries(integ.jobs).map(([k, v]) => <p key={k} className="text-sm">{k}: <b>{v}</b></p>)}{!Object.keys(integ.jobs).length && <p className="text-sm text-slate-300">boş</p>}</div>
              <div className={card}><p className="text-xs uppercase text-slate-400">API Olayları (24s)</p><p className="text-lg font-bold text-slate-800">{integ.apiEvents24h}</p><p className="text-xs text-slate-400">son gelen: {integ.lastInbound ? `${integ.lastInbound.eventType || '—'} · ${integ.lastInbound.statusCode}` : '—'}</p></div>
            </div>
            <div className={card}>
              <h4 className="mb-3 flex items-center gap-1.5 text-sm font-bold text-slate-700"><Plug className="h-4 w-4" /> Entegrasyon Ayarları {integ.settings.secretMasked && <span className="ml-2 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-normal">Sır: {integ.settings.secretMasked}</span>}</h4>
              <div className="grid gap-2 sm:grid-cols-5">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" checked={integForm.enabled} onChange={e => setIntegForm({ ...integForm, enabled: e.target.checked })} /> Etkin</label>
                <label className="text-xs font-semibold text-slate-600">Mod<select className={cn(inp, 'mt-0.5')} value={integForm.mode} onChange={e => setIntegForm({ ...integForm, mode: e.target.value as 'mock' | 'live' })}><option value="mock">mock (adapter)</option><option value="live">live (HTTP)</option></select></label>
                <label className="text-xs font-semibold text-slate-600">Core URL<input className={cn(inp, 'mt-0.5')} placeholder="https://core.eximera…" value={integForm.coreUrl} onChange={e => setIntegForm({ ...integForm, coreUrl: e.target.value })} /></label>
                <label className="text-xs font-semibold text-slate-600">Replay Penceresi (sn)<input type="number" min={30} max={3600} className={cn(inp, 'mt-0.5')} value={integForm.replayWindowSec} onChange={e => setIntegForm({ ...integForm, replayWindowSec: Number(e.target.value) })} /></label>
                <label className="text-xs font-semibold text-slate-600">Maks Deneme<input type="number" min={1} max={10} className={cn(inp, 'mt-0.5')} value={integForm.maxAttempts} onChange={e => setIntegForm({ ...integForm, maxAttempts: Number(e.target.value) })} /></label>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => act(async () => { await apiRequest('/api/insurance/integration/settings', { method: 'PATCH', body: JSON.stringify(integForm) }); void loadInteg(); }, 'Entegrasyon ayarları kaydedildi')}>Ayarları Kaydet</button>
                <button className={cn(btn, 'border border-slate-300 bg-white')} onClick={() => act(async () => { const sec = window.prompt('Entegrasyon sırrı (min 16 karakter):'); if (!sec) return; await apiRequest('/api/insurance/integration/settings', { method: 'PATCH', body: JSON.stringify({ secret: sec }) }); void loadInteg(); }, 'Entegrasyon sırrı tanımlandı')}>Sır Tanımla</button>
                <button className={cn(btn, 'border border-amber-300 bg-amber-50 text-amber-800')} onClick={() => act(async () => { const r = await apiRequest('/api/insurance/integration/secret/rotate', { method: 'POST', body: '{}' }) as { secret: string }; window.prompt('Yeni sır (bir kez gösterilir — Core tarafına güvenli kanaldan aktarın):', r.secret); void loadInteg(); }, 'Sır yenilendi')}>Sır Yenile</button>
                <button className={cn(btn, 'border border-blue-300 bg-blue-50 text-blue-800')} onClick={() => act(async () => { await apiRequest('/api/insurance/integration/test-dispatch', { method: 'POST', body: '{}' }); await apiRequest('/api/insurance/integration/jobs/run', { method: 'POST', body: '{}' }); void loadInteg(); }, 'Test olayı kuyruğa alındı ve teslim edildi')}>Test Dispatch</button>
                <button className={cn(btn, 'border border-emerald-300 bg-emerald-50 text-emerald-700')} onClick={() => act(async () => { await apiRequest('/api/insurance/integration/jobs/run', { method: 'POST', body: '{}' }); void loadInteg(); }, 'Bekleyen işler koştu')}>İşleri Çalıştır</button>
              </div>
              <p className="mt-2 text-xs text-slate-400">Desteklenen gelen olay türleri: {integ.supportedInboundTypes.join(', ')} · mod={integ.settings.mode} · pencere={integ.settings.replayWindowSec}sn · maks deneme={integ.settings.maxAttempts}</p>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              <div className={card}>
                <h4 className="mb-2 text-sm font-bold text-slate-700">Inbox — Core → Sigorta (son 100)</h4>
                <div className="max-h-64 overflow-y-auto"><table className="w-full text-xs"><thead><tr className="border-b border-slate-200 text-left uppercase text-slate-400"><th className="py-1.5">Event</th><th>Tür</th><th>Durum</th><th>Not</th></tr></thead><tbody>
                  {integInbox.map(r => <tr key={r.id} className="border-b border-slate-100"><td className="py-1 font-mono">{r.eventId.slice(0, 10)}…</td><td>{r.eventType}</td><td><span className={cn('rounded-full border px-1.5', r.status === 'processed' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : r.status === 'ignored' ? 'border-slate-200 bg-slate-50 text-slate-500' : 'border-amber-200 bg-amber-50 text-amber-700')}>{r.status}</span></td><td className="text-slate-500">{r.note || '—'}</td></tr>)}
                  {!integInbox.length && <tr><td colSpan={4} className="py-3 text-center text-slate-400">Kayıt yok.</td></tr>}
                </tbody></table></div>
              </div>
              <div className={card}>
                <h4 className="mb-2 text-sm font-bold text-slate-700">Outbox — Sigorta → Core (son 100)</h4>
                <div className="max-h-64 overflow-y-auto"><table className="w-full text-xs"><thead><tr className="border-b border-slate-200 text-left uppercase text-slate-400"><th className="py-1.5">Tür</th><th>Durum</th><th>Deneme</th><th></th></tr></thead><tbody>
                  {integOutbox.map(r => <tr key={r.id} className="border-b border-slate-100"><td className="py-1">{r.eventType}</td><td><span className={cn('rounded-full border px-1.5', r.status === 'sent' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : r.status === 'dead' ? 'border-red-200 bg-red-50 text-red-700' : r.status === 'failed' ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-blue-200 bg-blue-50 text-blue-700')}>{r.status}</span></td><td>{r.attempts}</td><td className="text-right">{(r.status === 'failed' || r.status === 'dead') && <button className={cn(btn, 'border border-slate-300')} onClick={() => act(async () => { await apiRequest(`/api/insurance/integration/outbox/${r.id}/requeue`, { method: 'POST', body: '{}' }); void loadInteg(); }, 'Outbox olayı yeniden kuyruğa alındı')}>Yeniden</button>}</td></tr>)}
                  {!integOutbox.length && <tr><td colSpan={4} className="py-3 text-center text-slate-400">Kayıt yok.</td></tr>}
                </tbody></table></div>
              </div>
              <div className={card}>
                <h4 className="mb-2 text-sm font-bold text-slate-700">İş Kuyruğu — retry + dead-letter</h4>
                <div className="max-h-56 overflow-y-auto"><table className="w-full text-xs"><thead><tr className="border-b border-slate-200 text-left uppercase text-slate-400"><th className="py-1.5">Tip</th><th>Durum</th><th>Deneme</th><th>Sonraki</th></tr></thead><tbody>
                  {integJobs.map(r => <tr key={r.id} className="border-b border-slate-100"><td className="py-1">{r.type}</td><td><span className={cn('rounded-full border px-1.5', r.status === 'done' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : r.status === 'dead' ? 'border-red-200 bg-red-50 text-red-700' : r.status === 'queued' ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-amber-200 bg-amber-50 text-amber-700')}>{r.status}</span></td><td>{r.attempts}/{r.maxAttempts}</td><td className="text-slate-500">{r.nextRunAt ? r.nextRunAt.slice(11, 19) : '—'}{r.lastError ? ` · ${r.lastError.slice(0, 40)}` : ''}</td></tr>)}
                  {!integJobs.length && <tr><td colSpan={4} className="py-3 text-center text-slate-400">Kayıt yok.</td></tr>}
                </tbody></table></div>
              </div>
              <div className={card}>
                <h4 className="mb-2 text-sm font-bold text-slate-700">API Olay Günlüğü (son 100)</h4>
                <div className="max-h-56 overflow-y-auto"><table className="w-full text-xs"><thead><tr className="border-b border-slate-200 text-left uppercase text-slate-400"><th className="py-1.5">Yön</th><th>Uç</th><th>HTTP</th><th>Özet</th></tr></thead><tbody>
                  {integEvents.map(r => <tr key={r.id} className="border-b border-slate-100"><td className="py-1">{r.direction === 'inbound' ? '↓' : '↑'}</td><td className="font-mono">{r.endpoint.slice(0, 28)}</td><td className={r.statusCode >= 400 ? 'text-red-600 font-bold' : 'text-emerald-600'}>{r.statusCode}</td><td className="text-slate-500">{r.error || r.responseSummary || '—'}</td></tr>)}
                  {!integEvents.length && <tr><td colSpan={4} className="py-3 text-center text-slate-400">Kayıt yok.</td></tr>}
                </tbody></table></div>
              </div>
            </div>
          </>}
        </div>
      )}

      {tab === 'sertifikalar' && (
        <div className="space-y-4">
          <p className="text-xs text-slate-500">Sertifika defteri (§10.3/§22.1): acente açar → belge yükler → EXIMERA onaylar. Belgesiz karara kapatılmıştır (uydurma yok). Onaylanmayan sertifikalar Takip Asistanında "eksik sertifika" olarak görünür.</p>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-xs uppercase text-slate-500">
                <th className="px-3 py-2">Sertifika No</th><th className="px-3 py-2">Poliçe</th><th className="px-3 py-2">Acente</th><th className="px-3 py-2">Sevkiyat</th><th className="px-3 py-2">Durum</th><th className="px-3 py-2">Karar</th><th className="px-3 py-2">Tarih</th><th className="px-3 py-2"></th>
              </tr></thead>
              <tbody>
                {certs.map(c => (
                  <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="px-3 py-2 font-mono text-xs">{c.certNo}</td>
                    <td className="px-3 py-2 font-mono text-xs">{c.policyNo}</td>
                    <td className="px-3 py-2 text-xs">{c.agencyName}</td>
                    <td className="px-3 py-2 text-xs">{c.shipmentRef || '—'}</td>
                    <td className="px-3 py-2"><span className={cn('rounded-full border px-2 py-0.5 text-xs font-semibold', c.status === 'approved' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : c.status === 'rejected' ? 'border-red-200 bg-red-50 text-red-700' : 'border-amber-200 bg-amber-50 text-amber-700')}>{c.statusLabel}</span></td>
                    <td className="px-3 py-2 text-xs text-slate-500">{c.reviewedBy ? `${c.reviewedBy}${c.reviewNote ? `: ${c.reviewNote}` : ''}` : '—'}</td>
                    <td className="px-3 py-2 text-xs">{c.createdAt?.slice(0, 10)}</td>
                    <td className="px-3 py-2 text-right">
                      {c.docId && <a className={cn(btn, 'border border-slate-300 bg-white')} href={`/api/insurance/documents/${c.docId}/file`} target="_blank" rel="noreferrer">Belge</a>}
                      {c.status !== 'approved' && c.docId && <>
                        <button className={cn(btn, 'ml-1 border border-emerald-300 bg-emerald-50 text-emerald-700')} onClick={() => act(async () => { await apiRequest(`/api/insurance/certificates/${c.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'approved', reviewNote: window.prompt('Karar notu (opsiyonel):') || undefined }) }); }, 'Sertifika onaylandı')}>Onayla</button>
                        <button className={cn(btn, 'ml-1 border border-red-300 bg-red-50 text-red-700')} onClick={() => act(async () => { const note = window.prompt('Red gerekçesi (acente görür):'); if (!note) throw new Error('Gerekçe zorunlu.'); await apiRequest(`/api/insurance/certificates/${c.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'rejected', reviewNote: note }) }); }, 'Sertifika reddedildi')}>Reddet</button>
                      </>}
                    </td>
                  </tr>
                ))}
                {!certs.length && <tr><td colSpan={8} className="px-3 py-6 text-center text-slate-400">Sertifika kaydı yok.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── v58 FAZ H — Raporlar (§18.1/§22.2 Raporlar; portal deseninde, tüm acenteler) ── */}
      {tab === 'raporlar' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-xs font-semibold text-slate-600">Başlangıç<input type="date" className={cn(inp, 'mt-0.5')} value={repFrom} onChange={e => setRepFrom(e.target.value)} /></label>
            <label className="text-xs font-semibold text-slate-600">Bitiş<input type="date" className={cn(inp, 'mt-0.5')} value={repTo} onChange={e => setRepTo(e.target.value)} /></label>
            <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => void loadReports(repFrom, repTo)}><BarChart3 className="h-4 w-4" /> Raporla</button>
            <button className={cn(btn, 'border border-slate-300 bg-white')} onClick={() => void dlAdminReport('csv')}>CSV İndir</button>
            <button className={cn(btn, 'border border-slate-300 bg-white')} onClick={() => void dlAdminReport('xlsx')}>Excel İndir</button>
          </div>
          {rep && (
            <>
              <div className="grid gap-2 md:grid-cols-4">
                <div className={card}><p className="text-xs text-slate-500">Teklif Kazanma</p><p className="text-xl font-bold text-slate-900">{rep.quotes.winRatePct === null ? '—' : `%${rep.quotes.winRatePct}`}<span className="ml-1 text-xs font-normal text-slate-400">({rep.quotes.selected}/{rep.quotes.submitted})</span></p></div>
                <div className={card}><p className="text-xs text-slate-500">Yoldaki Sevkiyat</p><p className="text-xl font-bold text-slate-900">{rep.shipmentsInTransit}</p></div>
                {rep.premiumByCurrency.map(p => <div key={p.currency} className={card}><p className="text-xs text-slate-500">Prim Hacmi ({p.currency})</p><p className="text-xl font-bold text-slate-900">{amt(p.total, p.currency)}</p><p className="text-xs text-slate-400">{p.policyCount} poliçe</p></div>)}
                {rep.requests.byStatus.filter(x => x.status === 'draft').map(x => <div key={x.status} className={card}><p className="text-xs text-slate-500">Taslak Talep</p><p className="text-xl font-bold text-slate-900">{x.count}</p></div>)}
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                <div className={card}>
                  <p className="mb-2 text-sm font-bold text-slate-700">Talepler (durum)</p>
                  <div className="flex flex-wrap gap-1.5">{rep.requests.byStatus.map(x => <span key={x.status} className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-600">{x.statusLabel}: <b>{x.count}</b></span>)}</div>
                  <p className="mb-2 mt-3 text-sm font-bold text-slate-700">Teklifler (durum)</p>
                  <div className="flex flex-wrap gap-1.5">{rep.quotes.byStatus.map(x => <span key={x.status} className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-600">{x.statusLabel}: <b>{x.count}</b></span>)}</div>
                  <p className="mb-2 mt-3 text-sm font-bold text-slate-700">Hasarlar</p>
                  <div className="flex flex-wrap gap-1.5">{rep.claims.length ? rep.claims.map(x => <span key={x.status} className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-600">{x.statusLabel}: <b>{x.count}</b></span>) : <span className="text-xs text-slate-400">Kayıt yok.</span>}</div>
                </div>
                <div className={card}>
                  <p className="mb-2 text-sm font-bold text-slate-700">Poliçeler (durum)</p>
                  <div className="flex flex-wrap gap-1.5">{rep.policies.map(x => <span key={x.status} className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-600">{x.statusLabel}: <b>{x.count}</b> · {amt(x.premiumTotal)}</span>)}</div>
                  <p className="mb-2 mt-3 text-sm font-bold text-slate-700">Aylık Prim</p>
                  {rep.monthly.slice(0, 6).map((m, i) => <p key={i} className="text-xs text-slate-600">{m.month} · {m.currency}: <b>{amt(m.total, m.currency)}</b> · {m.policyCount} poliçe</p>)}
                  <p className="mb-2 mt-3 text-sm font-bold text-slate-700">Sertifikalar</p>
                  <div className="flex flex-wrap gap-1.5">{rep.certificates.length ? rep.certificates.map(x => <span key={x.status} className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-600">{x.statusLabel}: <b>{x.count}</b></span>) : <span className="text-xs text-slate-400">Kayıt yok.</span>}</div>
                </div>
              </div>
              <div className={card}>
                <p className="mb-2 text-sm font-bold text-slate-700">Acente Performansı</p>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead><tr className="border-b border-slate-200 bg-slate-50 text-left uppercase text-slate-500"><th className="px-2 py-1.5">Acente</th><th className="px-2 py-1.5">Gönderilen</th><th className="px-2 py-1.5">Seçilen</th><th className="px-2 py-1.5">Kazanma</th><th className="px-2 py-1.5">Poliçe</th></tr></thead>
                    <tbody>{rep.agencyPerformance.map(r => (
                      <tr key={r.agencyId} className="border-b border-slate-100">
                        <td className="px-2 py-1.5 font-semibold text-slate-700">{r.agencyName}</td>
                        <td className="px-2 py-1.5">{r.submitted}</td><td className="px-2 py-1.5">{r.selected}</td>
                        <td className="px-2 py-1.5">{r.winRatePct === null ? '—' : `%${r.winRatePct}`}</td><td className="px-2 py-1.5">{r.policies}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ── v58 FAZ H — Belgeler (§14/§18: tüm belgeler tek tablo + filtreler) ── */}
      {tab === 'belgeler' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-end gap-2">
            <label className="text-xs font-semibold text-slate-600">Kategori<select className={cn(inp, 'mt-0.5')} value={docF.category} onChange={e => setDocF({ ...docF, category: e.target.value })}><option value="">Tümü</option>{[['request', 'Talep'], ['cargo', 'Emtia'], ['shipment', 'Sevkiyat'], ['quote', 'Teklif'], ['policy', 'Poliçe'], ['certificate', 'Sertifika'], ['endorsement', 'Zeyilname'], ['claim', 'Hasar'], ['payment', 'Ödeme'], ['other', 'Diğer']].map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
            <label className="text-xs font-semibold text-slate-600">Durum<select className={cn(inp, 'mt-0.5')} value={docF.status} onChange={e => setDocF({ ...docF, status: e.target.value })}><option value="">Tümü</option><option value="pending">Beklemede</option><option value="approved">Onaylı</option><option value="rejected">Reddedildi</option></select></label>
            <label className="text-xs font-semibold text-slate-600">Bağlı Kayıt<select className={cn(inp, 'mt-0.5')} value={docF.kind} onChange={e => setDocF({ ...docF, kind: e.target.value })}><option value="">Tümü</option><option value="request">Talep</option><option value="policy">Poliçe</option><option value="claim">Hasar</option><option value="endorsement">Zeyilname</option><option value="standalone">Bağımsız</option></select></label>
            <label className="text-xs font-semibold text-slate-600">Arama<input className={cn(inp, 'mt-0.5')} placeholder="başlık / dosya adı" value={docF.q} onChange={e => setDocF({ ...docF, q: e.target.value })} /></label>
            <button className={cn(btn, 'bg-blue-700 text-white hover:bg-blue-600')} onClick={() => void loadDocs()}><FolderOpen className="h-4 w-4" /> Filtrele</button>
            <span className="pb-1.5 text-xs text-slate-400">{docsTotal} belge (en fazla 500 gösterilir)</span>
          </div>
          <div className={card}>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead><tr className="border-b border-slate-200 bg-slate-50 text-left uppercase text-slate-500"><th className="px-2 py-1.5">Başlık</th><th className="px-2 py-1.5">Kategori</th><th className="px-2 py-1.5">Bağlı Kayıt</th><th className="px-2 py-1.5">Yükleyen</th><th className="px-2 py-1.5">Tarih</th><th className="px-2 py-1.5">Durum</th><th className="px-2 py-1.5">Acente Paylaşımı</th><th className="px-2 py-1.5"></th></tr></thead>
                <tbody>{docsRows.map(d => (
                  <tr key={d.id} className="border-b border-slate-100">
                    <td className="px-2 py-1.5"><b className="text-slate-700">{d.title}</b><span className="ml-1 text-slate-400">v{d.versionNo} · {d.fileName}</span></td>
                    <td className="px-2 py-1.5">{d.categoryLabel}</td>
                    <td className="px-2 py-1.5 font-mono text-slate-500">{d.rfqNo || d.policyNo || d.claimNo || '—'}</td>
                    <td className="px-2 py-1.5">{d.uploadedBy}{d.uploadedSide === 'agency' ? ' (acente)' : ''}</td>
                    <td className="px-2 py-1.5">{dt(d.createdAt)}</td>
                    <td className="px-2 py-1.5"><span className={cn('rounded-full border px-1.5 font-semibold', d.status === 'approved' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : d.status === 'rejected' ? 'border-red-200 bg-red-50 text-red-700' : 'border-amber-200 bg-amber-50 text-amber-700')}>{d.status === 'approved' ? 'Onaylı' : d.status === 'rejected' ? 'Reddedildi' : 'Beklemede'}</span></td>
                    <td className="px-2 py-1.5"><input type="checkbox" checked={d.shareWithAgency} onChange={e => act(async () => { await apiRequest(`/api/insurance/documents/${d.id}`, { method: 'PATCH', body: JSON.stringify({ shareWithAgency: e.target.checked }) }); void loadDocs(); }, 'Paylaşım güncellendi')} /></td>
                    <td className="px-2 py-1.5 text-right">
                      <a className={cn(btn, 'border border-slate-300 bg-white')} href={`/api/insurance/documents/${d.id}/file`} target="_blank" rel="noreferrer">İndir</a>
                      {d.status !== 'approved' && <button className={cn(btn, 'ml-1 border border-emerald-300 bg-emerald-50 text-emerald-700')} onClick={() => act(async () => { await apiRequest(`/api/insurance/documents/${d.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'approved' }) }); void loadDocs(); }, 'Belge onaylandı')}>Onayla</button>}
                      {d.status !== 'rejected' && <button className={cn(btn, 'ml-1 border border-red-300 bg-red-50 text-red-700')} onClick={() => { const n = window.prompt('Red gerekçesi (acente görür):'); if (n !== null) void act(async () => { await apiRequest(`/api/insurance/documents/${d.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'rejected', reviewNote: n }) }); void loadDocs(); }, 'Belge reddedildi'); }}>Reddet</button>}
                    </td>
                  </tr>
                ))}
                {!docsRows.length && <tr><td colSpan={8} className="px-3 py-6 text-center text-slate-400">Filtreye uyan belge yok.</td></tr>}</tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── v58 FAZ H — Sistem Ayarları (§22.2: entegrasyon özeti + SMTP + numara serileri) ── */}
      {tab === 'sistem' && sysInfo && (
        <div className="grid gap-3 lg:grid-cols-2">
          <div className={card}>
            <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-700"><Server className="h-4 w-4" /> E-posta (SMTP) — salt-okunur</p>
            <p className="text-sm text-slate-600"><b>Durum:</b> {sysInfo.smtp.enabled ? 'yapılandırılmış' : 'devre dışı (bildirimler yalnız portal içi)'}</p>
            <p className="text-sm text-slate-600"><b>Sunucu:</b> {sysInfo.smtp.host || '—'} {sysInfo.smtp.port ? `· ${sysInfo.smtp.port}` : ''}</p>
            <p className="text-sm text-slate-600"><b>Gönderen:</b> {sysInfo.smtp.from || '—'}</p>
          </div>
          <div className={card}>
            <p className="mb-2 flex items-center gap-1.5 text-sm font-bold text-slate-700"><Plug className="h-4 w-4" /> Core Entegrasyonu — özet</p>
            <p className="text-sm text-slate-600"><b>Durum:</b> {sysInfo.integration.enabled ? 'açık' : 'kapalı'} · <b>Mod:</b> {sysInfo.integration.mode} · <b>Sır:</b> {sysInfo.integration.hasSecret ? 'tanımlı' : 'yok'}</p>
            <p className="text-sm text-slate-600"><b>Core URL:</b> {sysInfo.integration.coreUrl || '—'} · <b>Replay:</b> {sysInfo.integration.replayWindowSec} sn · <b>Maks deneme:</b> {sysInfo.integration.maxAttempts}</p>
            <button className={cn(btn, 'mt-2 border border-slate-300')} onClick={() => setTab('entegrasyon')}>Entegrasyon sekmesine git</button>
          </div>
          <div className={card}>
            <p className="mb-2 text-sm font-bold text-slate-700">Numara Serileri (deterministik EXM-…-2026-NNNNNN)</p>
            <table className="w-full text-xs">
              <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-slate-500"><th className="py-1 pr-2">Ön Ek</th><th className="py-1 pr-2">Kayıt</th><th className="py-1 pr-2">Verilen</th><th className="py-1 pr-2">Sıradaki</th></tr></thead>
              <tbody>{sysInfo.series.map(sr => (
                <tr key={sr.prefix} className="border-b border-slate-100"><td className="py-1 pr-2 font-mono">{sr.prefix}</td><td className="py-1 pr-2">{sr.label}</td><td className="py-1 pr-2">{sr.issued}</td><td className="py-1 pr-2 font-mono">{sr.nextNo}</td></tr>
              ))}</tbody>
            </table>
          </div>
          <div className={card}>
            <p className="mb-2 text-sm font-bold text-slate-700">Kayıt Sayıları</p>
            <p className="text-sm text-slate-600"><b>Şema sürümü:</b> v{sysInfo.counts.schemaVersion}</p>
            <p className="text-sm text-slate-600"><b>Denetim izi kaydı:</b> {sysInfo.counts.auditEntries.toLocaleString('tr-TR')}</p>
            <p className="text-sm text-slate-600"><b>Bildirim kaydı:</b> {sysInfo.counts.notifications.toLocaleString('tr-TR')}</p>
          </div>
        </div>
      )}

      {tab === 'ozet' && !dash && <div className={card}><p className="text-sm text-slate-400">Yükleniyor…</p></div>}
    </div>
  );
}
