/**
 * EXIMERA Admin — Gemi Acentesi Portalı Yönetimi (v43, S1 Paket 1)
 *
 * Admin panel oturumu shipSession köprüsüyle /api/shipagency/* uçlarına İÇ BİRİM
 * olarak yetkilidir: acente kaydı + kullanıcıları, RFQ oluşturma/dağıtım, teklif
 * karşılaştırma + Award (→ operasyon), operasyon takibi (kapatma/iptal + iç notlar)
 * ve faaliyet günlüğü. Acente izolasyonu backend'de zorlanır — bu yüzey tüm
 * acenteleri görür; acente yüzeyi (ShipAgencyPortal) yalnız kendi verisini.
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Anchor, Building2, Plus, RefreshCw, Users, FileText, Package, Activity, Search, Ship,
  X, Check, ChevronLeft, ChevronRight, KeyRound, AlertTriangle, Send, Trophy, ClipboardList,
  Clock, CopyPlus, Files, Download, Paperclip, Wallet, Trash2, Bell, MessageSquare, Mail, Radar, Eye,
} from 'lucide-react';
import { apiRequest, getStoredAuthToken } from '../../utils/databaseState';
import { cn } from '../../utils/cn';
import { SHIP_CONTAINER_TYPES, SHIP_CONTAINER_FEATURES } from '../../shared/shipRfqContainers';
import { RFQ_REQUEST_SERVICES, SHIP_SERVICE_LABELS } from '../../shared/shipRfqServices';
import { SHIP_COUNTRIES, SHIP_INCOTERMS, portsForCountry } from '../../shared/shipRfqRouting';
import { ShipReservationsView } from './ShipReservationsView';

interface AgencyRow { id: string; name: string; legalName?: string | null; country?: string | null; city?: string | null; email?: string | null; phone?: string | null; contactPerson?: string | null; taxId?: string | null; currency: string; ports?: string | null; serviceRegions?: string | null; operationTypes?: string | null; certificates?: string | null; swift?: string | null; bankInfo?: string | null; website?: string | null; address?: string | null; notes?: string | null; active: boolean; createdAt: string; users: number; rfqs: number; operations: number }
interface AgencyUserRow { id: string; username: string; role: string; roleLabel: string; active: boolean; email: string | null; createdAt: string }
interface RfqRow { id: string; rfqNo: string; title: string; priority: string; status: string; vesselName: string | null; portName: string | null; portCountry: string | null; deadline: string | null; createdAt: string; agenciesCount: number; quotesCount: number; minTotal?: number; customer?: string | null }
interface QuoteCompare { id: string; quoteNo: string; revision: number; status: string; currency: string; subtotal: number; taxAmount: number; extraAmount: number; total: number; validity: string | null; paymentTerms: string | null; includedServices: string | null; excludedServices: string | null; notes: string | null; agencyName: string; agencyId: string; items: { serviceKey: string | null; description: string; quantity: number; unit: string | null; unitPrice: number; lineTotal: number }[] }
interface RfqDetail { id: string; rfqNo: string; title: string; status: string; deadline: string | null; currency: string; customer?: string | null; vessel: { name: string | null; imo: string | null }; port: { name: string | null; country: string | null }; agencies?: { agencyId?: string; name: string; status: string }[]; quotations?: QuoteCompare[] }
interface PortCallBox { id: string; portCallNo: string; pilotStation: string | null; prevPort: string | null; nextPort: string | null; cargoOpType: string | null; ata: string | null; atb: string | null; atd: string | null; createdAt: string; events: { event: string; eventAt: string; source: string | null; note: string | null; actor: string; role: string | null; createdAt: string }[] }
interface TaskRow { id: string; title: string; assignedRole: string; dueDate: string | null; status: string; doneAt: string | null; doneBy: string | null; createdBy: string | null; createdAt: string }
interface OpRow { id: string; opNo: string; status: string; vesselName: string | null; portName: string | null; eta: string | null; awardedTotal: number | null; awardedCurrency: string | null; agencyName?: string; internalNotes?: string | null; agencyNotes: string | null; createdAt: string }
interface OpDetail extends OpRow { opType: string | null; direction: string | null; imo: string | null; portCountry: string | null; terminal: string | null; berth: string | null; cargoDesc: string | null; quantity: number | null; unit: string | null; etb: string | null; etd: string | null; ata: string | null; atb: string | null; atd: string | null; responsibleOfficer: string | null; customer?: string | null; timeline: { event: string; note: string | null; actor: string; role: string; createdAt: string }[]; portCalls?: PortCallBox[]; tasks?: TaskRow[]; stages?: string[]; documents?: DocRow[]; docRequirements?: { id: string; category: string; categoryLabel: string; missing: boolean }[] }
interface AuditEntry { id: string; action: string; agencyName: string | null; actor: string; payload: Record<string, unknown>; createdAt: string }

const RFQ_STATUS_LABELS: Record<string, string> = { draft: 'Taslak', published: 'Yayınlandı', sent: 'Gönderildi', viewed: 'Görüntülendi', in_preparation: 'Teklif Hazırlanıyor', quoted: 'Teklif Verildi', partially_quoted: 'Kısmi Teklif', expired: 'Süresi Doldu', under_evaluation: 'Değerlendiriliyor', awarded: 'Seçildi', rejected: 'Reddedildi', cancelled: 'İptal Edildi' };
const OP_STATUS_LABELS: Record<string, string> = { created: 'Oluşturuldu', agency_assigned: 'Acente Atandı', pre_arrival: 'Pre-Arrival', documents_pending: 'Belgeler Bekleniyor', pre_arrival_completed: 'Pre-Arrival Tamam', arrival: 'Gemi Varışı', pilot_boarding: 'Kılavuz/Rıhtım', berthing: 'Yanaşma', cargo_started: 'Yük Başladı', cargo_completed: 'Yük Bitti', documentation_completed: 'Dokümantasyon Tamam', unberthing: 'Sözme', departure: 'Ayrılış', final_accounts: 'Final Hesaplar', settlement: 'Mutabakat', closed: 'Kapandı', cancelled: 'İptal' };
const SHIP_ROLES: [string, string][] = [
  ['ship_agency_admin', 'Acente Yöneticisi'], ['ship_agency_ops', 'Operasyon Müdürü'], ['ship_agency_pricing', 'Fiyatlandırma'],
  ['ship_agency_docs', 'Dokümantasyon'], ['ship_agency_finance', 'Finans'], ['ship_agency_cs', 'Müşteri Temsilcisi'],
];
const OP_TYPES: [string, string][] = [['import_port_agency', 'İthalat Liman Acenteliği'], ['export_port_agency', 'İhracat Liman Acenteliği'], ['transit_port_agency', 'Transit Liman Acenteliği'], ['vessel_husbandry', 'Gemi Destek ve İkmal Hizmetleri'], ['loading_operation', 'Yükleme Operasyonu'], ['discharging_operation', 'Tahliye Operasyonu'], ['project_cargo', 'Proje Yükü'], ['bulk_cargo', 'Dökme Yük'], ['container_cargo', 'Konteyner Yükü'], ['breakbulk_cargo', 'Parça Yük'], ['general_cargo', 'Genel Yük'], ['ro_ro', 'Tekerlekli Yük Taşımacılığı (Ro-Ro)'], ['tanker_operations', 'Tanker Operasyonları']];
const PORT_CALL_EVENTS: [string, string][] = [
  ['nor_tendered', 'NOR Verildi'], ['nor_accepted', 'NOR Kabul'], ['pilot_on_board', 'Pilot Gemiye Geldi'],
  ['first_line', 'İlk Halat'], ['all_fast', 'Tam Bağlandı (All Fast)'], ['gangway_down', 'İskele İndi'],
  ['cargo_commenced', 'Yük Başladı'], ['cargo_completed', 'Yük Bitti'], ['last_line', 'Son Halat'],
  ['pilot_away', 'Pilot Ayrıldı'], ['sailing', 'Gemi Ayrıldı (Sailing)'],
];
const PORT_CALL_EVENT_KEYS = new Set(PORT_CALL_EVENTS.map(([k]) => k));
const TASK_STATUS_LABELS: Record<string, string> = { open: 'Açık', done: 'Tamamlandı', cancelled: 'İptal Edildi' };
const DEFAULT_OP_STAGES = ['created', 'agency_assigned', 'pre_arrival', 'documents_pending', 'pre_arrival_completed', 'arrival', 'pilot_boarding', 'berthing', 'cargo_started', 'cargo_completed', 'documentation_completed', 'unberthing', 'departure', 'final_accounts', 'settlement', 'closed'];
const SHIP_DOC_CATEGORIES: [string, string][] = [
  ['rfq_documents', 'RFQ Belgeleri'], ['vessel_documents', 'Gemi Belgeleri'],
  ['port_documents', 'Liman Belgeleri'], ['cargo_documents', 'Yük Belgeleri'],
  ['shipping_documents', 'Sevkiyat Belgeleri'], ['customs_documents', 'Gümrük Belgeleri'],
  ['agency_documents', 'Acente Belgeleri'], ['insurance_documents', 'Sigorta Belgeleri'],
  ['financial_documents', 'Finansal Belgeler'], ['pda', 'PDA'],
  ['fda', 'FDA'], ['invoices', 'Faturalar'],
  ['payment_receipts', 'Ödeme Makbuzları'], ['inspection_reports', 'Denetim Raporları'],
  ['damage_reports', 'Hasar Raporları'],
];
const DOC_STATUS_LABELS: Record<string, string> = { uploaded: 'Onay Bekliyor', approved: 'Onaylı', rejected: 'Reddedildi' };
interface DocRow { id: string; docNo: string; category: string; categoryLabel: string; title: string; scope: string; versionNo: number; fileName: string | null; mimeType: string | null; fileSize: number | null; sha256: string | null; status: string; ownerSide: string; validUntil: string | null; description: string | null; uploadedBy: string | null; createdAt: string; reviewNote?: string | null; reviewedBy?: string | null }
async function uploadShipDoc(url: string, fields: Record<string, string>, file: File) {
  const fd = new FormData();
  Object.entries(fields).forEach(([k, v]) => fd.set(k, v));
  fd.set('file', file);
  const token = getStoredAuthToken();
  const res = await fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'X-WXM-Request': '1', ...(token ? { Authorization: `Bearer ${token}`, 'X-Auth-Token': token } : {}) }, body: fd });
  const body = await res.json().catch(() => ({} as Record<string, string>));
  if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
  return body as Record<string, string>;
}
const fmtSize = (n: number | null | undefined) => !n ? '—' : n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`;
const opStagesFor = (opType: string | null) => opType === 'vessel_husbandry' ? DEFAULT_OP_STAGES.filter(x => x !== 'cargo_started' && x !== 'cargo_completed') : DEFAULT_OP_STAGES;
const AUDIT_LABELS: Record<string, string> = { 'ship.rfq.expired': 'RFQ süresi dolduruldu', 'ship.operation.extra_created': 'EK operasyon açıldı', 'ship.portcall.created': 'Port Call açıldı', 'ship.portcall.event': 'Port Call olay kaydı', 'ship.portcall.updated': 'Port Call güncellendi', 'ship.task.created': 'Görev eklendi', 'ship.task.updated': 'Görev güncellendi', 'ship.agency.created': 'Acente açıldı', 'ship.agency.updated': 'Acente güncellendi', 'ship.agency.deactivated': 'Acente pasifleştirildi', 'ship.agency.reopened': 'Acente yeniden açıldı', 'ship.agency_user.created': 'Acente kullanıcısı eklendi', 'ship.agency_user.updated': 'Acente kullanıcısı güncellendi', 'ship.rfq.created': 'RFQ oluşturuldu', 'ship.rfq.updated': 'RFQ güncellendi', 'ship.rfq.sent': 'RFQ acentelere gönderildi', 'ship.rfq.cancelled': 'RFQ iptal edildi', 'ship.quotation.created': 'Teklif taslağı', 'ship.quotation.submitted': 'Teklif gönderildi', 'ship.quotation.updated': 'Teklif taslağı güncellendi', 'ship.quotation.revised': 'Teklif revize edildi', 'ship.rfq.awarded': 'Teklif seçildi', 'ship.operation.created': 'Operasyon oluşturuldu', 'ship.operation.updated': 'Operasyon durumu değişti', 'ship.operation.schedule': 'Operasyon tarihleri güncellendi', 'ship.operation.notes': 'Operasyon notları güncellendi', 'ship.document.created': 'Belge yüklendi', 'ship.document.versioned': 'Belgeye yeni versiyon yüklendi', 'ship.document.approved': 'Belge onay kararı', 'ship.document.updated': 'Belge güncellendi', 'ship.document.deleted': 'Belge silindi', 'ship.document.downloaded': 'Belge indirildi', 'ship.docreq.created': 'Belge gereksinimi eklendi', 'ship.docreq.deleted': 'Belge gereksinimi kaldırıldı', 'ship.pda.created': 'PDA oluşturuldu', 'ship.pda.updated': 'PDA güncellendi', 'ship.pda.submitted': 'PDA onaya gönderildi', 'ship.pda.approved': 'PDA onay kararı', 'ship.fda.created': 'FDA açıldı', 'ship.fda.updated': 'FDA güncellendi', 'ship.fda.submitted': 'FDA doğrulamaya gönderildi', 'ship.fda.verified': 'FDA doğrulandı', 'ship.fda.approved': 'FDA onay kararı', 'ship.payment.created': 'Ödeme kaydı eklendi', 'ship.payment.updated': 'Ödeme kaydı güncellendi', 'ship.payment.confirmed': 'Ödeme onaylandı', 'ship.payment.deleted': 'Ödeme kaydı silindi', 'ship.rate.created': 'Kur güncellendi', 'ship.rate.deleted': 'Kur silindi' };
const AI_AGENT_LABELS: Record<string, string> = { pricing: 'Fiyatlandırma', operations: 'Operasyon', documentation: 'Dokümantasyon', finance: 'Finans', performance: 'Performans', risk: 'Risk' };

const fmtDay = (iso: string | null | undefined) => { try { return iso ? new Date(iso).toLocaleDateString('tr-TR') : '—'; } catch { return '—'; } };
const fmtDateTime = (iso: string | null | undefined) => { try { return iso ? new Date(iso).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }) : '—'; } catch { return '—'; } };
const fmtMoney = (n: number | null | undefined, cur: string | null | undefined) => `${Number(n ?? 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${cur || ''}`.trim();
const statusTone = (s0: string) => s0 === 'awarded' || s0 === 'closed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20' : s0 === 'cancelled' || s0 === 'rejected' ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20' : ['draft', 'sent', 'viewed'].includes(s0) ? 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20' : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20';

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

export function ShipAgencyView({ initialTab, onTabChange }: { initialTab?: string; onTabChange?: (t: string) => void } = {}) {
  const [tab, setTab] = useState<'ozet' | 'bildirimler' | 'acenteler' | 'rfq' | 'rfq_olustur' | 'rfq_detay' | 'teklifler' | 'operasyonlar' | 'gemi_rezervasyonlari' | 'belgeler' | 'finans' | 'zeka' | 'faaliyetler'>('ozet');
  const [selectedRfqId, setSelectedRfqId] = useState<string | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [error, setError] = useState('');
  const [flashMsg, setFlashMsg] = useState('');
  const flash = (m: string, err = false) => { if (err) setError(m); else { setFlashMsg(m); setError(''); setTimeout(() => setFlashMsg(''), 3500); } };

  const switchTab = (t: typeof tab) => { setTab(t); onTabChange?.(t); };

  // Sidebar açılır listesinden gelen alt sekme seçimi
  useEffect(() => {
    if (initialTab && ['ozet', 'bildirimler', 'acenteler', 'rfq', 'rfq_olustur', 'rfq_detay', 'teklifler', 'operasyonlar', 'gemi_rezervasyonlari', 'belgeler', 'finans', 'zeka', 'faaliyetler'].includes(initialTab)) setTab(initialTab as typeof tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTab]);

  const [dash, setDash] = useState<{ stats: Record<string, number>; recentRfqs: Record<string, unknown>[]; recentOps: Record<string, unknown>[] } | null>(null);

  const loadDash = useCallback(async () => {
    try { setDash(await apiRequest('/api/shipagency/dashboard')); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Özet alınamadı.'); }
  }, []);
  useEffect(() => { loadDash(); }, [loadDash]);

  return (
    <div className="space-y-6 select-none">
      <div className="relative overflow-hidden p-8 rounded-3xl bg-gradient-to-br from-[#0B1F3A] via-slate-900 to-blue-950 border border-slate-800 text-white shadow-xl shadow-black/30">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="relative z-10 space-y-2 max-w-xl">
          <span className="text-xs font-bold text-blue-400 tracking-[0.2em] uppercase flex items-center gap-2"><Anchor size={14} /> Ship Agency Portal Yönetimi</span>
          <h1 className="text-2xl font-extrabold tracking-tight">Acente Ağı · RFQ · Operasyonlar</h1>
          <p className="text-sm text-slate-300">Uluslararası gemi acentelerini açın, fiyat taleplerini dağıtın, teklifleri karşılaştırın, operasyonları merkezi panelinden izleyin.</p>
        </div>
        <div className="absolute top-5 right-5 z-20">
          <NotificationsBell onOpen={() => setNotifOpen(true)} dark />
        </div>
      </div>
      {notifOpen && <NotificationsModal onClose={() => setNotifOpen(false)} flash={flash} />}

      {flashMsg && <div className="flex items-center gap-2 text-sm text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-lg px-3 py-2"><Check size={14} /> {flashMsg}</div>}
      {error && <div className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg px-3 py-2"><AlertTriangle size={14} /> {error}</div>}

      {tab === 'bildirimler' && <div className="bg-white dark:bg-slate-950 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-3"><NotificationsPanel flash={flash} inline /></div>}

      {tab === 'ozet' && dash && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Aktif Acente" value={dash.stats.agenciesTotal ?? '…'} accent="text-blue-500" />
            <StatCard label="Teklif Bekleyen RFQ" value={dash.stats.rfqsPending ?? '…'} accent="text-amber-500" />
            <StatCard label="Teklif Verilen RFQ" value={dash.stats.rfqsQuoted ?? '…'} accent="text-violet-500" />
            <StatCard label="Değerlendirme Bekleyen Teklif" value={dash.stats.quotesAwaiting ?? '…'} accent="text-orange-500" />
            <StatCard label="Aktif Operasyon" value={dash.stats.opsActive ?? '…'} accent="text-sky-500" />
            <StatCard label="Geciken Operasyon" value={dash.stats.opsLate ?? '…'} accent="text-red-500" />
            <StatCard label="Termin Yakın RFQ (48s)" value={dash.stats.rfqsDueSoon ?? '…'} accent="text-orange-500" />
            <StatCard label="Süresi Dolan RFQ" value={dash.stats.rfqsExpired ?? '…'} accent="text-rose-500" />
            <StatCard label="Belge Onay Kuyruğu" value={dash.stats.docsAwaitingApproval ?? '…'} accent="text-violet-500" />
            <StatCard label="PDA Onay Kuyruğu" value={dash.stats.pdasAwaiting ?? '…'} accent="text-amber-500" />
            <StatCard label="FDA Doğrulama Kuyruğu" value={dash.stats.fdasAwaiting ?? '…'} accent="text-cyan-500" />
            <StatCard label="AI Öngörü (yeni)" value={dash.stats.aiNew ?? '…'} accent="text-fuchsia-500" />
            <StatCard label="Kapanan Operasyon" value={dash.stats.opsClosed ?? '…'} accent="text-emerald-500" />
            <StatCard label="Seçilen Teklif Tutarı" value={fmtMoney(dash.stats.awardedValue, 'USD')} accent="text-emerald-600" />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Seçilen teklif tutarı tüm para birimlerinin toplamıdır (kur dönüşümü P2 Pricing fazında eklenir).</p>
        </div>
      )}

      {tab === 'acenteler' && <AgenciesTab flash={flash} />}
      {tab === 'rfq' && <RfqTab flash={flash} onCreate={() => switchTab('rfq_olustur')} onView={id => { setSelectedRfqId(id); switchTab('rfq_detay'); }} onGoCompare={() => switchTab('teklifler')} />}
      {tab === 'rfq_detay' && <RfqDetailEditor key={selectedRfqId} id={selectedRfqId} onCancel={() => switchTab('rfq')} onDone={() => { switchTab('rfq'); void loadDash(); }} flash={flash} />}
      {tab === 'rfq_olustur' && <NewRfqForm onCancel={() => switchTab('rfq')} onDone={() => { switchTab('rfq'); void loadDash(); }} flash={flash} />}
      {tab === 'teklifler' && <CompareTab flash={flash} />}
      {tab === 'operasyonlar' && <OpsTab flash={flash} />}
      {tab === 'gemi_rezervasyonlari' && <ShipReservationsView onBack={() => switchTab('operasyonlar')} />}
      {tab === 'belgeler' && <DocsTab flash={flash} />}
      {tab === 'finans' && <FinanceTab flash={flash} />}
      {tab === 'zeka' && <IntelligenceTab flash={flash} />}
      {tab === 'faaliyetler' && <AuditTab />}
    </div>
  );
}

/* ── Acenteler ── */
function AgenciesTab({ flash }: { flash: (m: string, err?: boolean) => void }) {
  const [rows, setRows] = useState<AgencyRow[]>([]);
  const [page, setPage] = useState(1); const [totalPages, setTotalPages] = useState(1);
  const [query, setQuery] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [usersOf, setUsersOf] = useState<AgencyRow | null>(null);
  const load = useCallback(async (p = page, q = query) => {
    try {
      const sp = new URLSearchParams({ page: String(p), pageSize: '10', includeInactive: '1' });
      if (q.trim()) sp.set('q', q.trim());
      const r = await apiRequest('/api/shipagency/agencies?' + sp.toString());
      setRows(r.agencies || []); setTotalPages(r.totalPages || 1); setPage(r.page || p); setError0('');
    } catch (e) { flash(e instanceof Error ? e.message : 'Acenteler alınamadı.', true); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, query, flash]);
  useEffect(() => { load(); }, [load]);
  const [, setError0] = useState('');
  const toggle = async (a: AgencyRow) => {
    try {
      await apiRequest(`/api/shipagency/agencies/${a.id}`, { method: 'PATCH', body: JSON.stringify({ active: !a.active }) });
      await load(); flash(a.active ? `${a.name} pasifleştirildi (kullanıcı oturumları kapatıldı).` : `${a.name} yeniden açıldı.`);
    } catch (e) { flash(e instanceof Error ? e.message : 'Güncellenemedi.', true); }
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') load(1, query); }}
            placeholder="Acente adı / ülke / liman ara…" className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm" />
        </div>
        <button onClick={() => load(1, query)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"><RefreshCw size={14} /></button>
        <button onClick={() => setShowNew(true)} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold shadow-md shadow-blue-500/20"><Plus size={15} /> Yeni Acente</button>
      </div>
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-900 text-left text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <tr><th className="px-4 py-3">Acente</th><th className="px-4 py-3">Durum</th><th className="px-4 py-3">Kullanıcı</th><th className="px-4 py-3">RFQ</th><th className="px-4 py-3">Operasyon</th><th className="px-4 py-3">Açılış</th><th className="px-4 py-3 text-right">İşlemler</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-950">
            {rows.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">Acente yok — &quot;Yeni Acente&quot; ile açın.</td></tr>}
            {rows.map(a => (
              <tr key={a.id} className="hover:bg-slate-50 dark:hover:bg-slate-900">
                <td className="px-4 py-3"><div className="font-bold text-slate-900 dark:text-slate-100">{a.name}</div><div className="text-xs text-slate-500">{a.country || '—'} · {a.currency}{a.ports ? ` · ${a.ports}` : ''}</div></td>
                <td className="px-4 py-3">{a.active ? <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20">Aktif</span> : <span className="px-2 py-0.5 rounded-full border text-[11px] font-bold bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20">Pasif</span>}</td>
                <td className="px-4 py-3 font-mono">{a.users}</td><td className="px-4 py-3 font-mono">{a.rfqs}</td><td className="px-4 py-3 font-mono">{a.operations}</td>
                <td className="px-4 py-3 text-slate-500">{fmtDay(a.createdAt)}</td>
                <td className="px-4 py-3"><div className="flex items-center justify-end gap-2">
                  <button onClick={() => setUsersOf(a)} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"><Users size={13} /> Kullanıcılar</button>
                  <button onClick={() => toggle(a)} className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${a.active ? 'text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10' : 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10'}`}>{a.active ? 'Pasifleştir' : 'Yeniden Aç'}</button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} totalPages={totalPages} onPage={p => load(p, query)} />
      {showNew && <NewAgencyModal onClose={() => setShowNew(false)} onDone={() => load(1, query)} flash={flash} />}
      {usersOf && <AgencyUsersModal agency={usersOf} onClose={() => setUsersOf(null)} flash={flash} />}
    </div>
  );
}

function NewAgencyModal({ onClose, onDone, flash }: { onClose: () => void; onDone: () => void; flash: (m: string, err?: boolean) => void }) {
  const [form, setForm] = useState({ name: '', legalName: '', country: '', city: '', ports: '', contactPerson: '', email: '', phone: '', currency: 'USD', swift: '', bankInfo: '', taxId: '', certificates: '', ownerUsername: '', ownerPassword: '', ownerEmail: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ username: string; password?: string } | null>(null);
  const submit = async () => {
    setBusy(true); setError('');
    try {
      const r = await apiRequest('/api/shipagency/agencies', { method: 'POST', body: JSON.stringify(form) });
      setCreated({ username: r.ownerUsername, password: r.ownerPassword });
      flash('Acente ve sahip hesabı oluşturuldu.');
      onDone();
    } catch (e) { setError(e instanceof Error ? e.message : 'Acente oluşturulamadı.'); }
    finally { setBusy(false); }
  };
  const inp = 'w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm';
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-4 max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-2"><Anchor size={16} className="text-blue-500" /> Yeni Gemi Acentesi</h3>
        {error && <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg px-3 py-2">{error}</div>}
        {created ? (
          <div className="space-y-3">
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 p-3 text-sm text-emerald-800 dark:text-emerald-300">Acente ve sahip hesabı oluşturuldu. Parola yalnızca bir kez gösterilir — kaydedin:</div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 text-sm space-y-1 font-mono">
              <div><span className="text-slate-500">kullanıcı:</span> <b>{created.username}</b></div>
              {created.password && <div><span className="text-slate-500">parola:</span> <b>{created.password}</b></div>}
            </div>
            <button onClick={onClose} className="w-full px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold">Tamam</button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Acente Adı *</span><input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className={inp} autoFocus /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Ticari Unvan</span><input value={form.legalName} onChange={e => setForm({ ...form, legalName: e.target.value })} className={inp} /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Ülke</span><input value={form.country} onChange={e => setForm({ ...form, country: e.target.value })} className={inp} placeholder="Vietnam" /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Şehir</span><input value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} className={inp} placeholder="Ho Chi Minh City" /></label>
              <label className="block sm:col-span-2"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Hizmet Verdiği Limanlar (virgülle)</span><input value={form.ports} onChange={e => setForm({ ...form, ports: e.target.value })} className={inp} placeholder="Ho Chi Minh, Hai Phong, Da Nang" /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Yetkili Kişi</span><input value={form.contactPerson} onChange={e => setForm({ ...form, contactPerson: e.target.value })} className={inp} /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">E-posta</span><input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className={inp} /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Telefon</span><input value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} className={inp} /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Para Birimi</span><select value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })} className={inp}><option>USD</option><option>EUR</option><option>TRY</option></select></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">SWIFT/BIC</span><input value={form.swift} onChange={e => setForm({ ...form, swift: e.target.value })} className={inp} /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Banka Bilgileri</span><input value={form.bankInfo} onChange={e => setForm({ ...form, bankInfo: e.target.value })} className={inp} /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Vergi No</span><input value={form.taxId} onChange={e => setForm({ ...form, taxId: e.target.value })} className={inp} /></label>
              <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Sertifikalar</span><input value={form.certificates} onChange={e => setForm({ ...form, certificates: e.target.value })} className={inp} placeholder="FONASBA, ISO 9001…" /></label>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Sahip Hesabı (Acente Yöneticisi)</div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Kullanıcı Adı *</span><input value={form.ownerUsername} onChange={e => setForm({ ...form, ownerUsername: e.target.value })} className={inp} placeholder="örn. vnm_agency_owner" /></label>
                <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Parola <span className="font-normal">(boş bırakılırsa üretilmez — girin)</span></span><input value={form.ownerPassword} onChange={e => setForm({ ...form, ownerPassword: e.target.value })} type="password" className={inp} placeholder="min. 8 karakter" /></label>
                <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">E-posta</span><input value={form.ownerEmail} onChange={e => setForm({ ...form, ownerEmail: e.target.value })} type="email" className={inp} /></label>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-bold">İptal</button>
              <button onClick={submit} disabled={busy || !form.name.trim() || !form.ownerUsername.trim() || !form.ownerPassword} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">{busy ? 'Oluşturuluyor…' : 'Acente Oluştur'}</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function AgencyUsersModal({ agency, onClose, flash }: { agency: AgencyRow; onClose: () => void; flash: (m: string, err?: boolean) => void }) {
  const [users, setUsers] = useState<AgencyUserRow[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ username: '', password: '', role: 'ship_agency_ops', email: '' });
  const load = useCallback(async () => {
    try { const r = await apiRequest(`/api/shipagency/agency-users?agencyId=${agency.id}`); setUsers(r.users); }
    catch (e) { setError(e instanceof Error ? e.message : 'Kullanıcılar alınamadı.'); }
  }, [agency.id]);
  useEffect(() => { load(); }, [load]);
  const addUser = async () => {
    setBusy(true); setError('');
    try { await apiRequest('/api/shipagency/agency-users', { method: 'POST', body: JSON.stringify({ agencyId: agency.id, ...form }) }); setForm({ username: '', password: '', role: 'ship_agency_ops', email: '' }); await load(); flash(`${agency.name}: kullanıcı eklendi.`); }
    catch (e) { setError(e instanceof Error ? e.message : 'Kullanıcı eklenemedi.'); }
    finally { setBusy(false); }
  };
  const patchUser = async (u: AgencyUserRow, body: Record<string, unknown>, msg: string) => {
    setError('');
    try { await apiRequest(`/api/shipagency/agency-users/${u.id}`, { method: 'PATCH', body: JSON.stringify(body) }); await load(); flash(`${u.username}: ${msg}`); }
    catch (e) { setError(e instanceof Error ? e.message : 'Güncellenemedi.'); }
  };
  const resetPassword = (u: AgencyUserRow) => {
    const np = window.prompt(`${u.username} için yeni parola (en az 8 karakter):`);
    if (np) patchUser(u, { newPassword: np }, 'parolası sıfırlandı.');
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-4 max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-2"><Users size={16} className="text-blue-500" /> {agency.name} — Kullanıcılar</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900"><X size={16} /></button>
        </div>
        {error && <div className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg px-3 py-2">{error}</div>}
        <div className="space-y-2">
          {users === null ? <div className="text-sm text-slate-400">Yükleniyor…</div>
            : users.length === 0 ? <div className="text-sm text-slate-500 dark:text-slate-400">Kullanıcı yok.</div>
            : users.map(u => (
              <div key={u.id} className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">{u.username}{!u.active && <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-bold">PASİF</span>}</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{u.roleLabel}{u.email ? ` · ${u.email}` : ''} · Eklendi: {fmtDay(u.createdAt)}</div>
                </div>
                <select value={u.role} onChange={e => patchUser(u, { role: e.target.value }, 'rolü güncellendi.')} className="text-xs rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-slate-700 dark:text-slate-200">
                  {SHIP_ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <button onClick={() => resetPassword(u)} title="Parola sıfırla" className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500"><KeyRound size={14} /></button>
                <button onClick={() => patchUser(u, { active: !u.active }, u.active ? 'pasifleştirildi.' : 'aktifleştirildi.')} className={`text-xs font-bold px-2 py-1 rounded-lg ${u.active ? 'text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10' : 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10'}`}>{u.active ? 'Pasifleştir' : 'Aktifleştir'}</button>
              </div>
            ))}
        </div>
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Yeni Kullanıcı Ekle</div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} placeholder="kullanıcı adı" className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
            <input value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="parola (≥8)" type="password" className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
            <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">{SHIP_ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            <button onClick={addUser} disabled={busy || !form.username.trim() || !form.password} className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">{busy ? 'Ekleniyor…' : 'Kullanıcı Ekle'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── RFQ ── */
function RfqTab({ flash, onCreate, onView, onGoCompare }: { flash: (m: string, err?: boolean) => void; onCreate: () => void; onView: (id: string) => void; onGoCompare: () => void }) {
  const [rows, setRows] = useState<RfqRow[]>([]);
  const [page, setPage] = useState(1); const [totalPages, setTotalPages] = useState(1);
  const [query, setQuery] = useState('');
  const [statusF, setStatusF] = useState('');
  const [sendTo, setSendTo] = useState<RfqRow | null>(null);
  const [extraOp, setExtraOp] = useState<RfqRow | null>(null);
  const load = useCallback(async (p = page, q = query, st = statusF) => {
    try {
      const sp = new URLSearchParams({ page: String(p), pageSize: '10' });
      if (q.trim()) sp.set('q', q.trim());
      if (st) sp.set('status', st);
      const r = await apiRequest('/api/shipagency/rfqs?' + sp.toString());
      setRows(r.rfqs || []); setTotalPages(r.totalPages || 1); setPage(r.page || p);
    } catch (e) { flash(e instanceof Error ? e.message : 'Talepler alınamadı.', true); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, query, statusF, flash]);
  useEffect(() => { load(); }, [load]);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') load(1, query, statusF); }} placeholder="Talep no / gemi / liman ara…" className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm" />
        </div>
        <select value={statusF} onChange={e => { setStatusF(e.target.value); load(1, query, e.target.value); }} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm">
          <option value="">Tüm durumlar</option>
          {Object.entries(RFQ_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button onClick={() => load(1, query, statusF)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"><RefreshCw size={14} /></button>
        <button onClick={onCreate} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold shadow-md shadow-blue-500/20"><Plus size={15} /> Yeni RFQ</button>
      </div>
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-900 text-left text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <tr><th className="px-4 py-3">Talep</th><th className="px-4 py-3">Gemi / Liman</th><th className="px-4 py-3">Son Tarih</th><th className="px-4 py-3">Acente</th><th className="px-4 py-3">Teklif</th><th className="px-4 py-3">Durum</th><th className="px-4 py-3 text-right">İşlem</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-950">
            {rows.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">Talep yok — &quot;Yeni RFQ&quot; ile oluşturun.</td></tr>}
            {rows.map(r => (
              <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-900">
                <td className="px-4 py-3"><div className="font-mono font-bold text-slate-900 dark:text-slate-100">{r.rfqNo}</div><div className="text-xs text-slate-500">{r.title}</div></td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{r.vesselName || '—'}<div className="text-xs text-slate-400">{r.portName || '—'}, {r.portCountry || ''}</div></td>
                <td className="px-4 py-3 text-slate-500">{fmtDay(r.deadline)}</td>
                <td className="px-4 py-3 font-mono">{r.agenciesCount}</td>
                <td className="px-4 py-3 font-mono">{r.quotesCount}{r.minTotal !== undefined ? <div className="text-[10px] text-emerald-600">min {fmtMoney(r.minTotal, '')}</div> : ''}</td>
                <td className="px-4 py-3"><span className={cn('px-2 py-0.5 rounded-full border text-[11px] font-bold whitespace-nowrap', statusTone(r.status))}>{RFQ_STATUS_LABELS[r.status] || r.status}</span></td>
                <td className="px-4 py-3 text-right">
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    <button type="button" onClick={() => onView(r.id)} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"><Eye size={13} /> Görüntüle</button>
                    {['sent', 'viewed', 'in_preparation', 'quoted', 'partially_quoted'].includes(r.status) && (
                      <button title="Süresini doldur (artık teklif alamaz)" onClick={async () => { if (!window.confirm(`${r.rfqNo} süresini doldurulsun mu? Acente teklif veremez.`)) return; try { await apiRequest(`/api/shipagency/rfqs/${r.id}/expire`, { method: 'POST', body: JSON.stringify({}) }); flash(`${r.rfqNo} süresi dolduruldu.`); load(1, query, statusF); } catch (e) { flash(e instanceof Error ? e.message : 'İşlem başarısız.', true); } }} className="flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10"><Clock size={12} /> Süre Doldur</button>
                    )}
                    {r.status === 'awarded' && (
                      <button onClick={() => setExtraOp(r)} className="flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-bold text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-500/10"><CopyPlus size={12} /> Ek Operasyon</button>
                    )}
                    {['draft', 'sent', 'viewed', 'in_preparation', 'quoted', 'partially_quoted'].includes(r.status) && (
                      <button onClick={() => setSendTo(r)} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-bold text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-500/10"><Send size={13} /> Acentelere Gönder</button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between">
        <Pager page={page} totalPages={totalPages} onPage={p => load(p, query, statusF)} />
        <button onClick={onGoCompare} className="text-xs font-bold text-blue-600 hover:text-blue-700">Teklif karşılaştırma ekranı →</button>
      </div>
      {sendTo && <SendRfqModal rfq={sendTo} onClose={() => setSendTo(null)} onDone={() => load(1, query, statusF)} flash={flash} />}
      {extraOp && <ExtraOpModal rfq={extraOp} onClose={() => setExtraOp(null)} onDone={() => load(1, query, statusF)} flash={flash} />}
    </div>
  );
}

interface RfqEditData {
  id: string; rfqNo: string; status: string; editable: boolean; editVersion: string;
  title: string; priority: string; opType: string | null; direction: string; currency: string;
  requestDate: string | null; deadline: string | null; description: string | null;
  containerType: string | null; containerCount: number | null; containerFeatures: string[];
  customer?: string | null; attachmentsNote: string | null;
  vessel: Record<string, unknown>; port: Record<string, unknown>; cargo: Record<string, unknown>; routing?: Record<string, unknown>;
  services: { serviceKey: string; quantity: number | null; unit: string | null; description: string | null; required: boolean }[];
}
const newRfqValues = () => ({
  title: '', priority: 'normal', opType: 'export_port_agency', direction: 'export', currency: 'USD', requestDate: '', deadline: '', description: '',
  containerType: '', containerCount: '', containerFeatures: [] as string[],
  vesselName: '', imo: '', vesselType: '', flag: '', loa: '', beam: '', draft: '', gt: '', dwt: '',
  portCountry: '', portName: '', terminal: '', berth: '', eta: '', etd: '', prevPort: '', nextPort: '',
  loadingCountry: '', incoterm: '', loadingAddress: '', loadingPort: '', transshipmentPort: '', deliveryCountry: '', dischargePort: '', vesselVoyage: '', freeStorageEntry: '', instructionsCutOff: '', customsCutOff: '',
  cargoDesc: '', commodity: '', hsCode: '', quantity: '', unit: 'MT', weight: '', packageType: '', dangerousGoods: false, imoClass: '', specialHandling: '',
  attachmentsNote: '', customer: '',
});
function rfqEditValues(record: RfqEditData) {
  const values = newRfqValues();
  const text = (value: unknown) => value == null ? '' : String(value);
  for (const key of ['title','priority','opType','direction','currency','description','customer','attachmentsNote','containerType','containerCount'] as const) values[key] = text(record[key]);
  values.requestDate = text(record.requestDate).slice(0, 10);
  values.deadline = text(record.deadline).slice(0, 10);
  values.containerFeatures = record.containerFeatures || [];
  for (const [key, source] of Object.entries({ vesselName:'name', imo:'imo', vesselType:'type', flag:'flag', loa:'loa', beam:'beam', draft:'draft', gt:'gt', dwt:'dwt' }))
    (values as unknown as Record<string, unknown>)[key] = text(record.vessel[source]);
  for (const [key, source] of Object.entries({ portCountry:'country', portName:'name', terminal:'terminal', berth:'berth', eta:'eta', etd:'etd', prevPort:'prevPort', nextPort:'nextPort' }))
    (values as unknown as Record<string, unknown>)[key] = text(record.port[source]);
  for (const [key, source] of Object.entries({ cargoDesc:'description', commodity:'commodity', hsCode:'hsCode', quantity:'quantity', unit:'unit', weight:'weight', packageType:'packageType', imoClass:'imoClass', specialHandling:'specialHandling' }))
    (values as unknown as Record<string, unknown>)[key] = text(record.cargo[source]);
  for (const key of ['loadingCountry','incoterm','loadingAddress','loadingPort','transshipmentPort','deliveryCountry','dischargePort','vesselVoyage','freeStorageEntry','instructionsCutOff','customsCutOff'] as const) values[key] = text(record.routing?.[key]);
  // Preserve original persisted strings through partial PATCH; inputs display the
  // stored local wall-clock component without timezone conversion.
  for (const key of ['eta','etd'] as const) values[key] = values[key].slice(0, 16);
  values.dangerousGoods = record.cargo.dangerousGoods === true;
  return values;
}
function RfqDetailEditor({ id, onCancel, onDone, flash }: { id: string | null; onCancel: () => void; onDone: () => void; flash: (m: string, err?: boolean) => void }) {
  const [detail, setDetail] = useState<RfqEditData | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setDetail(null); setError('');
    if (!id) { setError('Görüntülenecek talebi listeden seçin.'); return; }
    apiRequest(`/api/shipagency/rfqs/${encodeURIComponent(id)}`).then(data => { if (active) setDetail(data as RfqEditData); })
      .catch(e => { if (active) setError(e instanceof Error ? e.message : 'Talep alınamadı.'); });
    return () => { active = false; };
  }, [id, attempt]);
  if (detail) return <NewRfqForm key={detail.id + detail.editVersion} record={detail} onCancel={onCancel} onDone={onDone} flash={flash} />;
  return <section aria-label="RFQ talep detayı" className="space-y-3">
    <button type="button" onClick={onCancel} className="text-sm font-bold text-blue-600">RFQ Taleplerine Dön</button>
    {error ? <><p role="alert" className="text-sm text-red-600">{error}</p><button type="button" onClick={() => setAttempt(value => value + 1)} className="text-sm font-bold text-blue-600">Yeniden Dene</button></> : <p role="status">Talep yükleniyor…</p>}
  </section>;
}

function NewRfqForm({ record, onCancel, onDone, flash }: { record?: RfqEditData; onCancel: () => void; onDone: () => void; flash: (m: string, err?: boolean) => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  useEffect(() => { headingRef.current?.focus(); }, []);
  const [form, setForm] = useState(() => record ? rfqEditValues(record) : newRfqValues());
  const initialForm = record ? rfqEditValues(record) : null;
  const [editing, setEditing] = useState(!record);
  const readOnly = !!record && !editing;
  // New forms offer only the current eight services. Existing records also show
  // their stored legacy services so editing cannot silently discard history.
  const serviceOptions: [string, string][] = [...RFQ_REQUEST_SERVICES,
    ...(record?.services.filter(service => !RFQ_REQUEST_SERVICES.some(([key]) => key === service.serviceKey))
      .map(service => [service.serviceKey, SHIP_SERVICE_LABELS[service.serviceKey] || service.serviceKey] as [string, string]) || []),
  ];
  const initialServices = () => Object.fromEntries(serviceOptions.map(([key]) => {
    const stored = record?.services.find(service => service.serviceKey === key);
    return [key, { on: !!stored, quantity: stored?.quantity == null ? '' : String(stored.quantity), unit: stored?.unit || '', description: stored?.description || '', required: stored?.required !== false }];
  }));
  const [services, setServices] = useState<Record<string, { on: boolean; quantity: string; unit: string; description: string; required: boolean }>>(initialServices);
  const [error, setError] = useState('');
  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (readOnly || (record && !record.editable)) return;
    if (form.containerCount && (!/^\d+$/.test(form.containerCount) || Number(form.containerCount) < 1 || Number(form.containerCount) > 2147483647)) {
      setError('Konteyner adedi pozitif bir tam sayı olmalıdır (en fazla 2147483647).'); return;
    }
    setBusy(true); setError('');
    try {
      const selectedServices = Object.entries(services).filter(([, value]) => value.on).map(([serviceKey, value]) => ({ serviceKey, description: value.description || undefined, quantity: value.quantity || undefined, unit: value.unit || undefined, required: value.required }));
      const body = record && initialForm ? {
        ...Object.fromEntries(Object.entries(form).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(initialForm[key as keyof typeof initialForm]))),
        ...(JSON.stringify(services) !== JSON.stringify(initialServices()) ? { services: selectedServices } : {}),
        expectedVersion: record.editVersion,
      } : { ...form, services: selectedServices };
      if (record && Object.keys(body).length === 1) { setError('Kaydedilecek değişiklik yok.'); return; }
      const r = await apiRequest(record ? `/api/shipagency/rfqs/${encodeURIComponent(record.id)}` : '/api/shipagency/rfqs', { method: record ? 'PATCH' : 'POST', body: JSON.stringify(body) });
      flash(record ? `RFQ güncellendi: ${record.rfqNo}` : `RFQ oluşturuldu: ${r.rfqNo} — şimdi acentelere gönderin.`);
      onDone();
    } catch (e) { setError(e instanceof Error ? e.message : record ? 'RFQ güncellenemedi.' : 'RFQ oluşturulamadı.'); }
    finally { setBusy(false); }
  };
  const countryOptions = Object.entries(SHIP_COUNTRIES).sort((a, b) => a[1].localeCompare(b[1], 'tr'));
  const loadingPorts = portsForCountry(form.loadingCountry), dischargePorts = portsForCountry(form.deliveryCountry);
  const inp = 'w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm';
  const lbl = 'block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1';
  return (
    <section aria-labelledby="ship-rfq-create-heading" className="w-full max-w-4xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 sm:p-5 space-y-4">
      <button type="button" onClick={onCancel} disabled={busy} className="inline-flex items-center gap-1 text-sm font-bold text-blue-600 dark:text-blue-400 disabled:opacity-50"><ChevronLeft size={16} /> RFQ Taleplerine Dön</button>
      <h2 id="ship-rfq-create-heading" ref={headingRef} tabIndex={-1} className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2"><FileText size={18} className="text-blue-500" /> {record ? `Talep Detayı · ${record.rfqNo}` : 'Fiyat Teklifi Oluştur'}</h2>
      {record ? <div className="space-y-2">
        <p className="text-sm text-slate-500 dark:text-slate-400">Durum: {RFQ_STATUS_LABELS[record.status] || record.status}. {record.editable ? 'Taslak talebin bilgilerini düzenleyebilirsiniz.' : 'Acentelere gönderilmiş veya işlem görmüş talepler, teklif bütünlüğü için salt okunurdur.'}</p>
        {record.editable && !editing && <button type="button" onClick={() => setEditing(true)} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-bold">Düzenle</button>}
      </div> : <p className="text-sm text-slate-500 dark:text-slate-400">Yeni Fiyat Talebi (RFQ) taslak olarak kaydedilir. Acentelere gönderim RFQ Talepleri ekranından ayrıca yapılır.</p>}
      {error && <div role="alert" ref={errorRef} tabIndex={-1} className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg px-3 py-2">{error}</div>}
      <fieldset disabled={readOnly || busy} className="min-w-0 space-y-4">
      <legend className="sr-only">RFQ talep bilgileri</legend>
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">A. Genel Bilgiler</div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <label className="sm:col-span-2"><span className={lbl}>Talep Başlığı *</span><input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className={inp} placeholder="HCMC port agency — MV.…" /></label>
          <label><span className={lbl}>Öncelik</span><select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })} className={inp}><option value="low">Düşük</option><option value="normal">Normal</option><option value="high">Yüksek</option><option value="urgent">Acil</option></select></label>
          <label><span className={lbl}>Yön</span><select value={form.direction} onChange={e => setForm({ ...form, direction: e.target.value })} className={inp}><option value="export">İhracat</option><option value="import">İthalat</option><option value="transit">Transit</option></select></label>
          <label className="sm:col-span-2"><span className={lbl}>Operasyon Tipi</span><select value={form.opType} onChange={e => setForm({ ...form, opType: e.target.value })} className={inp}>{!OP_TYPES.some(([key]) => key === form.opType) && <option value={form.opType}>{form.opType || 'Belirtilmemiş'}</option>}{OP_TYPES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label><span className={lbl}>Para Birimi</span><select value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })} className={inp}>{!['USD','EUR','TRY'].includes(form.currency) && <option value={form.currency}>{form.currency || 'Belirtilmemiş'}</option>}<option>USD</option><option>EUR</option><option>TRY</option></select></label>
          <label className="min-w-0"><span className={lbl}>Fiyat Talep Tarihi</span><input type="date" value={form.requestDate} onChange={e => setForm({ ...form, requestDate: e.target.value })} className={inp + ' min-w-0'} /></label>
          <label className="min-w-0"><span className={lbl}>Son Teklif Tarihi</span><input type="date" value={form.deadline} onChange={e => setForm({ ...form, deadline: e.target.value })} className={inp + ' min-w-0'} /></label>
          <label className="sm:col-span-2"><span className={lbl}>Müşteri (yalnız iç birim — acente görmez)</span><input value={form.customer} onChange={e => setForm({ ...form, customer: e.target.value })} className={inp} placeholder="EXIMERA müşteri adı (opsiyonel)" /></label>
          <label className="sm:col-span-4"><span className={lbl}>Açıklama (acente görür)</span><textarea value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} rows={2} className={inp} /></label>
        </div>
      </div>
      <section aria-labelledby="ship-rfq-containers-heading" className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-3">
        <h4 id="ship-rfq-containers-heading" className="text-xs font-bold uppercase tracking-wider text-slate-500">B. Konteyner Bilgileri</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label className="min-w-0"><span className={lbl}>Konteyner Türü</span><select value={form.containerType} onChange={e => setForm({ ...form, containerType: e.target.value })} className={inp}><option value="">Seçiniz</option>{SHIP_CONTAINER_TYPES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
          <label className="min-w-0"><span className={lbl}>Konteyner Adedi</span><input type="number" inputMode="numeric" min={1} max={2147483647} step={1} value={form.containerCount} onChange={e => setForm({ ...form, containerCount: e.target.value })} className={inp} /></label>
        </div>
        <fieldset aria-describedby="ship-rfq-container-features-help">
          <legend className={lbl}>Konteyner Özellikleri</legend>
          <p id="ship-rfq-container-features-help" className="text-xs text-slate-500 mb-2">Birden fazla özellik seçebilirsiniz. Seçimler talep edilen özellikleri belirtir; uygunluk veya sertifika onayı değildir.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SHIP_CONTAINER_FEATURES.map(([key, label]) => <label key={key} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer"><input type="checkbox" checked={form.containerFeatures.includes(key)} onChange={e => { const checked = e.target.checked; setForm(prev => ({ ...prev, containerFeatures: checked ? [...prev.containerFeatures, key] : prev.containerFeatures.filter(value => value !== key) })); }} className="shrink-0" /><span>{label}</span></label>)}
          </div>
        </fieldset>
      </section>
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">C. Gemi Bilgileri</div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <label className="sm:col-span-2"><span className={lbl}>Gemi Adı</span><input value={form.vesselName} onChange={e => setForm({ ...form, vesselName: e.target.value })} className={inp} /></label>
          <label><span className={lbl}>IMO Numarası</span><input value={form.imo} onChange={e => setForm({ ...form, imo: e.target.value })} className={inp} /></label>
          <label><span className={lbl}>Gemi Tipi</span><input value={form.vesselType} onChange={e => setForm({ ...form, vesselType: e.target.value })} className={inp} /></label>
          <label><span className={lbl}>Bayrak</span><input value={form.flag} onChange={e => setForm({ ...form, flag: e.target.value })} className={inp} /></label>
          <label><span className={lbl}>Tam Boy (LOA)</span><input value={form.loa} onChange={e => setForm({ ...form, loa: e.target.value })} className={inp} /></label>
          <label><span className={lbl}>Genişlik</span><input value={form.beam} onChange={e => setForm({ ...form, beam: e.target.value })} className={inp} /></label>
          <label><span className={lbl}>Su Çekimi</span><input value={form.draft} onChange={e => setForm({ ...form, draft: e.target.value })} className={inp} /></label>
          <label><span className={lbl}>Gros Tonaj (GT)</span><input value={form.gt} onChange={e => setForm({ ...form, gt: e.target.value })} className={inp} /></label>
          <label><span className={lbl}>Taşıma Kapasitesi (DWT)</span><input value={form.dwt} onChange={e => setForm({ ...form, dwt: e.target.value })} className={inp} /></label>
        </div>
      </div>
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
        <div id="ship-rfq-routing-heading" className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">D. Liman Bilgileri</div>
        <div role="group" aria-labelledby="ship-rfq-routing-heading" className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label className="min-w-0"><span className={lbl}>Yükleme Ülkesi</span><select value={form.loadingCountry} onChange={e => setForm({ ...form, loadingCountry: e.target.value, loadingPort: '' })} className={inp}><option value="">Seçiniz</option>{countryOptions.map(([code, name]) => <option key={code} value={code}>{name}</option>)}</select></label>
          <label className="min-w-0"><span className={lbl}>Teslim Şekli</span><select value={form.incoterm} onChange={e => setForm({ ...form, incoterm: e.target.value })} className={inp}><option value="">Seçiniz</option>{SHIP_INCOTERMS.map(value => <option key={value}>{value}</option>)}</select></label>
          <label className="sm:col-span-2"><span className={lbl}>Yükleme Adresi</span><textarea value={form.loadingAddress} maxLength={2000} onChange={e => setForm({ ...form, loadingAddress: e.target.value })} rows={2} className={inp} /></label>
          <label className="min-w-0"><span className={lbl}>Yükleme Limanı</span><select value={form.loadingPort} onChange={e => setForm({ ...form, loadingPort: e.target.value })} disabled={!form.loadingCountry || !loadingPorts.length} className={inp}><option value="">{!form.loadingCountry ? 'Önce yükleme ülkesi seçin' : !loadingPorts.length ? 'Katalogda liman bulunmuyor' : 'Seçiniz'}</option>{loadingPorts.map(([code, name]) => <option key={code} value={code}>{name} ({code})</option>)}</select></label>
          <label><span className={lbl}>Aktarma Limanı</span><input value={form.transshipmentPort} maxLength={120} onChange={e => setForm({ ...form, transshipmentPort: e.target.value })} className={inp} /></label>
          <label className="min-w-0"><span className={lbl}>Teslim Ülkesi</span><select value={form.deliveryCountry} onChange={e => setForm({ ...form, deliveryCountry: e.target.value, dischargePort: '' })} className={inp}><option value="">Seçiniz</option>{countryOptions.map(([code, name]) => <option key={code} value={code}>{name}</option>)}</select></label>
          <label className="min-w-0"><span className={lbl}>Tahliye Limanı</span><select value={form.dischargePort} onChange={e => setForm({ ...form, dischargePort: e.target.value })} disabled={!form.deliveryCountry || !dischargePorts.length} className={inp}><option value="">{!form.deliveryCountry ? 'Önce teslim ülkesi seçin' : !dischargePorts.length ? 'Katalogda liman bulunmuyor' : 'Seçiniz'}</option>{dischargePorts.map(([code, name]) => <option key={code} value={code}>{name} ({code})</option>)}</select></label>
          <label className="sm:col-span-2"><span className={lbl}>Gemi Adı / Seferi</span><input value={form.vesselVoyage} maxLength={200} onChange={e => setForm({ ...form, vesselVoyage: e.target.value })} className={inp} /></label>
          <label className="min-w-0"><span className={lbl}>Ardiyesiz Giriş</span><input type="datetime-local" value={form.freeStorageEntry} onChange={e => setForm({ ...form, freeStorageEntry: e.target.value })} className={inp + ' min-w-0'} /></label>
          <label className="min-w-0"><span className={lbl}>Talimat Cut Off</span><input type="datetime-local" value={form.instructionsCutOff} onChange={e => setForm({ ...form, instructionsCutOff: e.target.value })} className={inp + ' min-w-0'} /></label>
          <label className="min-w-0"><span className={lbl}>Beyanname Cut Off</span><input type="datetime-local" value={form.customsCutOff} onChange={e => setForm({ ...form, customsCutOff: e.target.value })} className={inp + ' min-w-0'} /></label>
          <label className="min-w-0"><span className={lbl}>ETD</span><input type="datetime-local" value={form.etd} onChange={e => setForm({ ...form, etd: e.target.value })} className={inp + ' min-w-0'} /></label>
          <label className="min-w-0"><span className={lbl}>ETA</span><input type="datetime-local" value={form.eta} onChange={e => setForm({ ...form, eta: e.target.value })} className={inp + ' min-w-0'} /></label>
        </div>
        <p className="mt-2 text-xs text-slate-500">Liman seçenekleri sabit referans katalogdan gelir; sefer veya hizmet uygunluğu garantisi değildir. Tarih ve saatler girildiği yerel değerle saklanır; saat dilimi dönüşümü yapılmaz.</p>
        {record && !record.routing?.loadingCountry && Boolean(record.port.country || record.port.name) && <p className="mt-2 text-xs text-slate-500">Önceki liman kaydı: {String(record.port.country || '—')} / {String(record.port.name || '—')}. Eski terminal, rıhtım ve önceki/sonraki liman bilgileri kayıtta korunur.</p>}
      </div>
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">E. Yük Bilgileri</div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <label className="sm:col-span-2"><span className={lbl}>Yük Açıklaması</span><input value={form.cargoDesc} onChange={e => setForm({ ...form, cargoDesc: e.target.value })} className={inp} /></label>
          <label><span className={lbl}>Emtia</span><input value={form.commodity} onChange={e => setForm({ ...form, commodity: e.target.value })} className={inp} /></label>
          <label><span className={lbl}>Armonize Sistem Kodu (HS Kodu)</span><input value={form.hsCode} onChange={e => setForm({ ...form, hsCode: e.target.value })} className={inp} /></label>
          <label><span className={lbl}>Miktar</span><input value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} className={inp} /></label>
          <label><span className={lbl}>Birim</span><input value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} className={inp} /></label>
          <label><span className={lbl}>Ağırlık</span><input value={form.weight} onChange={e => setForm({ ...form, weight: e.target.value })} className={inp} /></label>
          <label><span className={lbl}>Ambalaj Türü</span><input value={form.packageType} onChange={e => setForm({ ...form, packageType: e.target.value })} className={inp} /></label>
          <label className="flex items-center gap-2 pt-5"><input type="checkbox" checked={form.dangerousGoods} onChange={e => setForm({ ...form, dangerousGoods: e.target.checked })} /> <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Tehlikeli Yük (DG)</span></label>
          {form.dangerousGoods && <label><span className={lbl}>IMO Sınıfı</span><input value={form.imoClass} onChange={e => setForm({ ...form, imoClass: e.target.value })} className={inp} /></label>}
          <label className="sm:col-span-4"><span className={lbl}>Özel Elleçleme Gereksinimleri</span><textarea value={form.specialHandling} onChange={e => setForm({ ...form, specialHandling: e.target.value })} rows={2} className={inp} /></label>
        </div>
      </div>
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
        <div id="ship-rfq-services-heading" className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">F. Talep Edilen Hizmetler</div>
        <div role="group" aria-labelledby="ship-rfq-services-heading" className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {serviceOptions.map(([k, v]) => (
            <div key={k} className={cn('grid grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] items-center gap-2 rounded-lg border px-2.5 py-1.5', services[k].on ? 'border-blue-300 bg-blue-50/50 dark:bg-blue-500/10 dark:border-blue-500/30' : 'border-slate-200 dark:border-slate-800')}>
              <input type="checkbox" aria-label={v} checked={services[k].on} onChange={e => setServices({ ...services, [k]: { ...services[k], on: e.target.checked } })} />
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 col-span-2 min-w-0">{v}</span>
              <input value={services[k].quantity} onChange={e => setServices({ ...services, [k]: { ...services[k], quantity: e.target.value } })} placeholder="miktar" aria-label={`${v} miktar`} className="w-full min-w-0 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
              <input value={services[k].unit} onChange={e => setServices({ ...services, [k]: { ...services[k], unit: e.target.value } })} placeholder="birim" aria-label={`${v} birim`} className="w-full min-w-0 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
              <input value={services[k].description} onChange={e => setServices({ ...services, [k]: { ...services[k], description: e.target.value } })} placeholder="açıklama" aria-label={`${v} açıklama`} className="w-full min-w-0 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
            </div>
          ))}
        </div>
      </div>
      <label className="block"><span className={lbl}>Ek Dosya Notu (dosya yükleme S1 P2'de; şimdilik dosya adlarını not edin)</span><input value={form.attachmentsNote} onChange={e => setForm({ ...form, attachmentsNote: e.target.value })} className={inp} placeholder="cargo manifest, vessel particulars…" /></label>
      </fieldset>
      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onCancel} disabled={busy} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-bold">İptal</button>
        {!readOnly && <button onClick={submit} disabled={busy || !form.title.trim()} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">{busy ? 'Kaydediliyor…' : record ? 'Değişiklikleri Kaydet' : 'RFQ Oluştur (Taslak)'}</button>}
      </div>
    </section>
  );
}


function SendRfqModal({ rfq, onClose, onDone, flash }: { rfq: RfqRow; onClose: () => void; onDone: () => void; flash: (m: string, err?: boolean) => void }) {
  const [agencies, setAgencies] = useState<AgencyRow[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState('');
  const [countryF, setCountryF] = useState('');
  const [portF, setPortF] = useState('');
  const [serviceF, setServiceF] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async (cf = countryF, pf = portF, sf = serviceF) => {
    try {
      const sp = new URLSearchParams({ page: '1', pageSize: '50', includeInactive: '1' });
      if (cf.trim()) sp.set('country', cf.trim());
      if (pf.trim()) sp.set('port', pf.trim());
      if (sf.trim()) sp.set('service', sf.trim());
      const r = await apiRequest('/api/shipagency/agencies?' + sp.toString());
      setAgencies(r.agencies || []);
    }
    catch (e) { flash(e instanceof Error ? e.message : 'Acenteler alınamadı.', true); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flash]);
  useEffect(() => { load(); }, [load]);
  const send = async () => {
    setBusy(true);
    try {
      const r = await apiRequest(`/api/shipagency/rfqs/${rfq.id}/send`, { method: 'POST', body: JSON.stringify({ agencyIds: [...selected] }) });
      flash(`${r.sent} acenteye gönderildi — ${rfq.rfqNo}.`);
      onDone(); onClose();
    } catch (e) { flash(e instanceof Error ? e.message : 'Gönderilemedi.', true); }
    finally { setBusy(false); }
  };
  const f = filter.toLowerCase();
  const list = agencies.filter(a => !f || a.name.toLowerCase().includes(f) || (a.country || '').toLowerCase().includes(f) || (a.ports || '').toLowerCase().includes(f));
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-4 max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-2"><Send size={16} className="text-blue-500" /> {rfq.rfqNo} — Acente Seçimi</h3>
        <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="acente adı filtrele…" className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
        <div className="grid grid-cols-4 gap-1.5">
          <input value={countryF} onChange={e => setCountryF(e.target.value)} placeholder="ülke" className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
          <input value={portF} onChange={e => setPortF(e.target.value)} placeholder="liman" className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
          <input value={serviceF} onChange={e => setServiceF(e.target.value)} placeholder="hizmet/bölge" className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
          <button onClick={() => load(countryF, portF, serviceF)} className="px-2 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300">Filtrele</button>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setSelected(new Set(list.filter(a => a.active).map(a => a.id)))} className="text-[11px] font-bold text-blue-600 hover:text-blue-700">Aktif tümünü seç ({list.filter(a => a.active).length})</button>
          <button onClick={() => setSelected(new Set())} className="text-[11px] font-bold text-slate-400 hover:text-slate-600">Temizle</button>
        </div>
        <div className="space-y-1.5 max-h-72 overflow-y-auto">
          {list.map(a => (
            <label key={a.id} className={cn('flex items-center gap-3 rounded-lg border px-3 py-2 cursor-pointer', selected.has(a.id) ? 'border-blue-400 bg-blue-50/60 dark:bg-blue-500/10' : 'border-slate-200 dark:border-slate-800', !a.active && 'opacity-50')}>
              <input type="checkbox" checked={selected.has(a.id)} onChange={e => { const n = new Set(selected); if (e.target.checked) n.add(a.id); else n.delete(a.id); setSelected(n); }} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{a.name} {!a.active && <span className="text-[10px] text-red-600">(pasif)</span>}</div>
                <div className="text-xs text-slate-500">{a.country || '—'} · {a.ports || 'liman bilgisi yok'}</div>
              </div>
            </label>
          ))}
          {list.length === 0 && <p className="text-sm text-slate-400 py-4 text-center">Acente yok — önce Acenteler sekmesinden açın.</p>}
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500">{selected.size} acente seçildi — her acente yalnız kendi teklifini görür.</span>
          <div className="flex gap-2">
            <button onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-bold">Vazgeç</button>
            <button onClick={send} disabled={busy || selected.size === 0} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">{busy ? 'Gönderiliyor…' : 'Gönder'}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── S2: Ek Operasyon (24.B — yetkili kararı) ── */
function ExtraOpModal({ rfq, onClose, onDone, flash }: { rfq: RfqRow; onClose: () => void; onDone: () => void; flash: (m: string, err?: boolean) => void }) {
  const [agencies, setAgencies] = useState<{ agencyId?: string; name: string; status: string }[]>([]);
  const [agencyId, setAgencyId] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    (async () => {
      try {
        const d = await apiRequest(`/api/shipagency/rfqs/${rfq.id}`);
        const list = (d.agencies || []) as { agencyId?: string; name: string; status: string }[];
        setAgencies(list);
        const awarded = list.find(a => a.status === 'awarded');
        if (awarded?.agencyId) setAgencyId(awarded.agencyId);
      } catch (e) { setError(e instanceof Error ? e.message : 'Dağıtım bilgisi alınamadı.'); }
    })();
  }, [rfq.id]);
  const submit = async () => {
    setBusy(true); setError('');
    try {
      const r = await apiRequest('/api/shipagency/operations', { method: 'POST', body: JSON.stringify({ rfqId: rfq.id, agencyId, note }) });
      flash(`EK operasyon açıldı: ${r.opNo} (${r.portCallNo}) — yetkili kararı audit'e yazıldı.`);
      onDone(); onClose();
    } catch (e) { setError(e instanceof Error ? e.message : 'Ek operasyon açılamadı.'); }
    finally { setBusy(false); }
  };
  const inp = 'w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm';
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-5 space-y-4" onClick={e => e.stopPropagation()}>
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100 flex items-center gap-2"><CopyPlus size={16} className="text-violet-500" /> {rfq.rfqNo} — Ek Operasyon</h3>
        <p className="text-xs text-slate-500">Aynı RFQ&apos;dan birden fazla operasyon açmak <b>yetkili kullanıcı kararıdır</b> (master prompt 24.B). Yeni operasyon + yeni Port Call açılır; karar audit&apos;e yazılır.</p>
        {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
        <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Operasyonu yürütecek acente *</span>
          <select value={agencyId} onChange={e => setAgencyId(e.target.value)} className={inp}>
            <option value="">Seçin…</option>
            {agencies.map((a, i) => <option key={i} value={a.agencyId || ''}>{a.name} ({a.status})</option>)}
          </select></label>
        <label className="block"><span className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Gerekçe / not</span><textarea value={note} onChange={e => setNote(e.target.value)} rows={2} className={inp} placeholder="ör. ikinci ıscaya için ayrı operasyon" /></label>
        <div className="flex gap-2 justify-end">
          <button onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-bold">Vazgeç</button>
          <button onClick={submit} disabled={busy || !agencyId} className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-bold disabled:opacity-50">{busy ? 'Açılıyor…' : 'Ek Operasyon Aç'}</button>
        </div>
      </div>
    </div>
  );
}

/* ── Teklif Karşılaştırma ── */
function CompareTab({ flash }: { flash: (m: string, err?: boolean) => void }) {
  const [rfqs, setRfqs] = useState<RfqRow[]>([]);
  const [rfqId, setRfqId] = useState('');
  const [detail, setDetail] = useState<RfqDetail | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    (async () => {
      try { const r = await apiRequest('/api/shipagency/rfqs?page=1&pageSize=50'); setRfqs(r.rfqs || []); }
      catch (e) { flash(e instanceof Error ? e.message : 'Talepler alınamadı.', true); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const loadDetail = useCallback(async (id: string) => {
    setRfqId(id);
    try { setDetail(await apiRequest(`/api/shipagency/rfqs/${id}`)); }
    catch (e) { flash(e instanceof Error ? e.message : 'Talep detayı alınamadı.', true); }
  }, [flash]);
  const award = async (q: QuoteCompare) => {
    if (!window.confirm(`${q.agencyName} teklifi (${q.quoteNo}, ${fmtMoney(q.total, q.currency)}) seçilecek ve operasyon açılacak. Onaylıyor musunuz?`)) return;
    setBusy(true);
    try {
      const r = await apiRequest(`/api/shipagency/quotations/${q.id}/award`, { method: 'POST', body: JSON.stringify({}) });
      flash(`Operasyon açıldı: ${r.opNo} — diğer teklifler 'Kazanamadı' işaretlendi.`);
      await loadDetail(rfqId);
    } catch (e) { flash(e instanceof Error ? e.message : 'Seçim yapılamadı.', true); }
    finally { setBusy(false); }
  };
  const submitted = (detail?.quotations || []).filter(q => ['submitted', 'awarded'].includes(q.status));
  // karşılaştırma satırları: tüm kalemlerin birleşimi (kalem açıklaması + hizmet)
  const lineKeys: string[] = [];
  const lineMap = new Map<string, Map<string, string>>();
  for (const q of submitted) {
    for (const it of q.items || []) {
      const key = `${it.serviceKey || ''}::${it.description}`;
      if (!lineMap.has(key)) { lineMap.set(key, new Map()); lineKeys.push(key); }
      lineMap.get(key)!.set(q.id, fmtMoney(it.lineTotal, q.currency));
    }
  }
  const minTotal = submitted.length ? Math.min(...submitted.map(q => q.total)) : null;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <select value={rfqId} onChange={e => loadDetail(e.target.value)} className="flex-1 min-w-[280px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm">
          <option value="">Karşılaştırılacak RFQ seçin…</option>
          {rfqs.filter(r => r.quotesCount > 0).map(r => <option key={r.id} value={r.id}>{r.rfqNo} — {r.title} ({r.quotesCount} teklif)</option>)}
        </select>
        <button onClick={() => rfqId && loadDetail(rfqId)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"><RefreshCw size={14} /></button>
      </div>
      {!detail ? <p className="text-sm text-slate-400 py-6 text-center">RFQ seçin — gelen teklifler yan yana karşılaştırılır; en düşük toplam otomatik işaretlenir, SON KARAR sizindir.</p> : (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono font-bold text-slate-900 dark:text-slate-100">{detail.rfqNo}</span>
              <span className={cn('px-2 py-0.5 rounded-full border text-[11px] font-bold', statusTone(detail.status))}>{RFQ_STATUS_LABELS[detail.status] || detail.status}</span>
              <span className="text-sm text-slate-600 dark:text-slate-300">{detail.title}</span>
              <span className="text-xs text-slate-500 ml-auto">{detail.vessel.name || '—'} · {detail.port.name || '—'}, {detail.port.country || ''} · Son tarih {fmtDay(detail.deadline)}</span>
            </div>
          </div>
          {submitted.length === 0 ? <p className="text-sm text-slate-400 py-6 text-center">Bu RFQ için gönderilmiş teklif yok.</p> : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto bg-white dark:bg-slate-950">
              <table className="w-full text-sm min-w-[640px]">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-900 text-left text-xs uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Hizmet / Kalem</th>
                    {submitted.map(q => <th key={q.id} className="px-4 py-3">{q.agencyName}<div className="text-[10px] font-normal normal-case text-slate-400">{q.quoteNo} · rev {q.revision} {q.status === 'awarded' ? '· SEÇİLDİ' : ''}</div></th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {lineKeys.map(key => {
                    const [sk, desc] = key.split('::');
                    return (
                      <tr key={key}>
                        <td className="px-4 py-2 font-semibold text-slate-800 dark:text-slate-200">{desc}{sk && sk !== 'other' ? <span className="ml-2 text-[10px] text-slate-400">{sk}</span> : ''}</td>
                        {submitted.map(q => <td key={q.id} className="px-4 py-2 text-slate-600 dark:text-slate-300 font-mono text-xs">{lineMap.get(key)!.get(q.id) || '—'}</td>)}
                      </tr>
                    );
                  })}
                  <tr className="bg-slate-50 dark:bg-slate-900">
                    <td className="px-4 py-2 text-xs font-bold text-slate-500">Vergi + Ek Masraf</td>
                    {submitted.map(q => <td key={q.id} className="px-4 py-2 text-xs text-slate-500 font-mono">+{fmtMoney(q.taxAmount, q.currency)} / +{fmtMoney(q.extraAmount, q.currency)}</td>)}
                  </tr>
                  <tr className="bg-slate-50 dark:bg-slate-900">
                    <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100">TOPLAM</td>
                    {submitted.map(q => (
                      <td key={q.id} className={cn('px-4 py-3 font-extrabold', q.total === minTotal ? 'text-emerald-600' : 'text-slate-900 dark:text-slate-100')}>
                        {fmtMoney(q.total, q.currency)}
                        {q.total === minTotal && <span className="ml-1.5 text-[10px] font-bold bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded">EN DÜŞÜK</span>}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-2 text-xs font-bold text-slate-500">Geçerlilik / Ödeme</td>
                    {submitted.map(q => <td key={q.id} className="px-4 py-2 text-xs text-slate-500">{q.validity ? `geçerlilik ${fmtDay(q.validity)}` : '—'}<div>{q.paymentTerms || ''}</div></td>)}
                  </tr>
                  <tr>
                    <td className="px-4 py-2 text-xs font-bold text-slate-500">Kapsam Notu</td>
                    {submitted.map(q => <td key={q.id} className="px-4 py-2 text-[11px] text-slate-500">{q.includedServices ? <div>✓ dahil: {q.includedServices}</div> : ''}{q.excludedServices ? <div>✗ hariç: {q.excludedServices}</div> : ''}{q.notes ? <div className="mt-1">{q.notes}</div> : ''}</td>)}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 text-xs font-bold text-slate-500">Karar</td>
                    {submitted.map(q => (
                      <td key={q.id} className="px-4 py-3">
                        {q.status === 'awarded' ? <span className="text-xs font-bold text-emerald-600">Operasyon açıldı</span> : (
                          <button disabled={busy || detail.status === 'awarded'} onClick={() => award(q)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-40"><Trophy size={13} /> Bu Teklifi Seç</button>
                        )}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          )}
          {detail.agencies && detail.agencies.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Dağıtım Durumu</h4>
              <div className="flex flex-wrap gap-2">
                {detail.agencies.map((a, i) => <span key={i} className="text-xs font-bold px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">{a.name} — {a.status === 'sent' ? 'gönderildi' : a.status === 'viewed' ? 'görüntüledi' : a.status === 'quoted' ? 'teklif verdi' : a.status === 'awarded' ? 'seçildi' : a.status}</span>)}
              </div>
              <p className="text-[11px] text-slate-400 mt-2">Acenteler yalnız kendi tekliflerini görür — karşılaştırma bu ekranda iç birıma özeldir.</p>
            </div>
          )}
          {detail.agencies && detail.agencies.length > 0 && (
            <MessagesCard context="rfq" contextId={detail.id} agencies={detail.agencies.filter((a: Record<string, unknown>) => a.agencyId).map((a: Record<string, unknown>) => ({ agencyId: String(a.agencyId), name: String(a.name) }))} flash={flash} />
          )}
        </div>
      )}
    </div>
  );
}

/* ── Operasyonlar ── */
/* ══════════ S3: Belgeler ══════════ */
const DOC_FILE_INPUT_ACCEPT = '.pdf,.png,.jpg,.jpeg,.webp,.zip,.txt,.csv,.doc,.docx,.xls,.xlsx';
const fmtDayS = (v: string | null | undefined) => v ? v.slice(0, 10) : '—';

function DocsTab({ flash }: { flash: (m: string, err?: boolean) => void }) {
  const [rows, setRows] = useState<DocRow[] | null>(null);
  const [fScope, setFScope] = useState(''); const [fCat, setFCat] = useState(''); const [fStatus, setFStatus] = useState(''); const [fRfq, setFRfq] = useState(''); const [q, setQ] = useState('');
  const [page, setPage] = useState(1); const [total, setTotal] = useState(0); const [pageSize] = useState(20);
  const [rfqs, setRfqs] = useState<{ id: string; rfqNo: string; title: string }[]>([]);
  const [showUpload, setShowUpload] = useState(false);
  const [logDoc, setLogDoc] = useState<DocRow | null>(null);
  const load = useCallback(async () => {
    const ps = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (fScope) ps.set('scope', fScope); if (fCat) ps.set('category', fCat); if (fStatus) ps.set('status', fStatus);
    if (fRfq) ps.set('rfqId', fRfq); if (q) ps.set('q', q);
    try { const r = await apiRequest(`/api/shipagency/documents?${ps}`); setRows(r.documents || []); setTotal(r.total || 0); }
    catch { setRows([]); }
  }, [page, pageSize, fScope, fCat, fStatus, fRfq, q]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { apiRequest('/api/shipagency/rfqs?pageSize=100').then(r => setRfqs((r.rfqs || []).map((x: Record<string, string>) => ({ id: x.id, rfqNo: x.rfqNo, title: x.title })))).catch(() => {}); }, []);
  const resetPage = () => { if (page !== 1) setPage(1); };
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <div className="space-y-4 select-none">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold text-slate-900">Doküman Yönetimi</h2>
        <button onClick={() => setShowUpload(true)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"><Plus size={14} /> Belge Yükle</button>
      </div>
      <div className="flex flex-wrap gap-2">
        <select value={fScope} onChange={e => { setFScope(e.target.value); resetPage(); }} className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs">
          <option value="">Tüm kapsamlar</option><option value="rfq">RFQ</option><option value="operation">Operasyon</option><option value="agency">Acente</option>
        </select>
        <select value={fCat} onChange={e => { setFCat(e.target.value); resetPage(); }} className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs">
          <option value="">Tüm kategoriler</option>{SHIP_DOC_CATEGORIES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={fStatus} onChange={e => { setFStatus(e.target.value); resetPage(); }} className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs">
          <option value="">Tüm durumlar</option><option value="uploaded">Onay Bekliyor</option><option value="approved">Onaylı</option><option value="rejected">Reddedildi</option>
        </select>
        <select value={fRfq} onChange={e => { setFRfq(e.target.value); resetPage(); }} className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs">
          <option value="">Tüm RFQ'lar</option>{rfqs.map(x => <option key={x.id} value={x.id}>{x.rfqNo} · {x.title.slice(0, 30)}</option>)}
        </select>
        <input value={q} onChange={e => { setQ(e.target.value); resetPage(); }} placeholder="ara…" className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs w-40" />
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {rows === null ? <p className="px-5 py-10 text-center text-sm text-slate-400">Yükleniyor…</p> : rows.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-400">Belge bulunamadı.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="bg-slate-50 text-left text-xs font-bold uppercase tracking-wider text-slate-500"><th className="px-4 py-3">Belge</th><th className="px-4 py-3">Kapsam</th><th className="px-4 py-3">Kategori</th><th className="px-4 py-3">Versiyon</th><th className="px-4 py-3">Durum</th><th className="px-4 py-3">Geçerlilik</th><th className="px-4 py-3 text-right">İşlem</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(d => (
                  <tr key={d.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3"><div className="font-bold text-slate-900">{d.title}</div><div className="text-xs text-slate-400 font-mono">{d.docNo} · {fmtSize(d.fileSize)}{d.ownerSide === 'agency' ? ' · acente yükledi' : ''}</div></td>
                    <td className="px-4 py-3 text-slate-600">{d.scope === 'rfq' ? 'RFQ' : d.scope === 'operation' ? 'Operasyon' : 'Acente'}</td>
                    <td className="px-4 py-3 text-slate-600">{d.categoryLabel}</td>
                    <td className="px-4 py-3 font-mono text-slate-600">v{d.versionNo}</td>
                    <td className="px-4 py-3"><span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', d.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : d.status === 'rejected' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-700 border-amber-200')}>{DOC_STATUS_LABELS[d.status] || d.status}</span></td>
                    <td className="px-4 py-3 text-slate-600">{fmtDayS(d.validUntil)}</td>
                    <td className="px-4 py-3"><div className="flex items-center justify-end gap-1.5">
                      <a href={`/api/shipagency/documents/${d.id}/file`} className="flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded-md border border-slate-300 text-slate-600 hover:bg-slate-50"><Download size={11} /> İndir</a>
                      <button onClick={() => setLogDoc(d)} className="flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded-md border border-slate-300 text-slate-600 hover:bg-slate-50"><ClipboardList size={11} /> Log</button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {pages > 1 && (
        <div className="flex items-center justify-end gap-2 text-xs">
          <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 font-bold disabled:opacity-40">← Önceki</button>
          <span className="text-slate-500 font-semibold">Sayfa {page}/{pages}</span>
          <button disabled={page >= pages} onClick={() => setPage(p => p + 1)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 font-bold disabled:opacity-40">Sonraki →</button>
        </div>
      )}
      {showUpload && <DocsUploadModal onClose={() => setShowUpload(false)} onDone={() => { setShowUpload(false); load(); }} flash={flash} rfqs={rfqs} />}
      {logDoc && <DownloadLogModal doc={logDoc} onClose={() => setLogDoc(null)} />}
    </div>
  );
}

function DocsUploadModal({ onClose, onDone, flash, rfqs }: { onClose: () => void; onDone: () => void; flash: (m: string, err?: boolean) => void; rfqs: { id: string; rfqNo: string; title: string }[] }) {
  const [scope, setScope] = useState('rfq');
  const [category, setCategory] = useState('rfq_documents');
  const [title, setTitle] = useState(''); const [description, setDescription] = useState(''); const [validUntil, setValidUntil] = useState('');
  const [rfqId, setRfqId] = useState(''); const [operationId, setOperationId] = useState('');
  const [ops, setOps] = useState<{ id: string; opNo: string; vesselName: string | null }[]>([]);
  const [file, setFile] = useState<File | null>(null); const [busy, setBusy] = useState(false);
  useEffect(() => { apiRequest('/api/shipagency/operations?pageSize=100').then(r => setOps((r.operations || []).map((x: Record<string, string>) => ({ id: x.id, opNo: x.opNo, vesselName: x.vesselName })))).catch(() => {}); }, []);
  const submit = async () => {
    if (!file || !title.trim()) { flash('Başlık ve dosya zorunlu.', true); return; }
    if (scope === 'rfq' && !rfqId) { flash('RFQ seçin.', true); return; }
    if (scope === 'operation' && !operationId) { flash('Operasyon seçin.', true); return; }
    setBusy(true);
    try {
      const fields: Record<string, string> = { scope, category, title, description, validUntil, rfqId, operationId };
      const r = await uploadShipDoc('/api/shipagency/documents', fields, file);
      flash(`Belge yüklendi: ${r.docNo}`);
      onDone();
    } catch (e) { flash(e instanceof Error ? e.message : 'Yüklenemedi.', true); }
    finally { setBusy(false); }
  };
  const label = 'block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1';
  const input = 'w-full px-2.5 py-2 rounded-lg border border-slate-300 text-xs';
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-3">
        <div className="flex items-center justify-between"><h3 className="text-base font-extrabold text-slate-900">Belge Yükle</h3><button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={18} /></button></div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className={label}>Kapsam *</label><select value={scope} onChange={e => setScope(e.target.value)} className={input}><option value="rfq">RFQ</option><option value="operation">Operasyon</option><option value="agency">Acente</option></select></div>
          <div><label className={label}>Kategori *</label><select value={category} onChange={e => setCategory(e.target.value)} className={input}>{SHIP_DOC_CATEGORIES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        </div>
        {scope === 'rfq' && <div><label className={label}>RFQ *</label><select value={rfqId} onChange={e => setRfqId(e.target.value)} className={input}><option value="">Seçin…</option>{rfqs.map(x => <option key={x.id} value={x.id}>{x.rfqNo} · {x.title.slice(0, 40)}</option>)}</select></div>}
        {scope === 'operation' && <div><label className={label}>Operasyon *</label><select value={operationId} onChange={e => setOperationId(e.target.value)} className={input}><option value="">Seçin…</option>{ops.map(x => <option key={x.id} value={x.id}>{x.opNo}{x.vesselName ? ` · ${x.vesselName}` : ''}</option>)}</select></div>}
        <div><label className={label}>Başlık *</label><input value={title} onChange={e => setTitle(e.target.value)} className={input} placeholder="belge başlığı" /></div>
        <div className="grid grid-cols-2 gap-2">
          <div><label className={label}>Geçerlilik</label><input type="date" value={validUntil} onChange={e => setValidUntil(e.target.value)} className={input} /></div>
          <div><label className={label}>Dosya *</label><input type="file" onChange={e => setFile(e.target.files?.[0] || null)} accept={DOC_FILE_INPUT_ACCEPT} className="text-xs w-full" /></div>
        </div>
        <div><label className={label}>Açıklama</label><textarea value={description} onChange={e => setDescription(e.target.value)} rows={2} className={input} placeholder="açıklama (opsiyonel)" /></div>
        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-600">İptal</button>
          <button disabled={busy} onClick={submit} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">{busy ? 'Yükleniyor…' : 'Yükle'}</button>
        </div>
      </div>
    </div>
  );
}

function DownloadLogModal({ doc, onClose }: { doc: DocRow; onClose: () => void }) {
  const [rows, setRows] = useState<{ viewer: string; role: string; side: string; ip: string | null; createdAt: string }[] | null>(null);
  useEffect(() => { apiRequest(`/api/shipagency/documents/${doc.id}/downloads?limit=100`).then(r => setRows(r.downloads || [])).catch(() => setRows([])); }, [doc.id]);
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6 space-y-3">
        <div className="flex items-center justify-between"><h3 className="text-base font-extrabold text-slate-900">İndirme Logu — {doc.docNo}</h3><button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={18} /></button></div>
        {rows === null ? <p className="text-sm text-slate-400">Yükleniyor…</p> : rows.length === 0 ? <p className="text-sm text-slate-400">Bu belge henüz indirilmemiş.</p> : (
          <table className="w-full text-xs">
            <thead><tr className="bg-slate-50 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500"><th className="px-3 py-2">Kullanıcı</th><th className="px-3 py-2">Rol</th><th className="px-3 py-2">Taraf</th><th className="px-3 py-2">IP</th><th className="px-3 py-2">Tarih</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((l, i) => <tr key={i}><td className="px-3 py-1.5 font-semibold">{l.viewer}</td><td className="px-3 py-1.5">{l.role}</td><td className="px-3 py-1.5">{l.side}</td><td className="px-3 py-1.5 font-mono text-slate-500">{l.ip || '—'}</td><td className="px-3 py-1.5 text-slate-500">{l.createdAt.slice(0, 16).replace('T', ' ')}</td></tr>)}
            </tbody>
          </table>
        )}
        <div className="flex justify-end"><button onClick={onClose} className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-600">Kapat</button></div>
      </div>
    </div>
  );
}

/* ══════════ S6: Maritime Intelligence (kural tabanlı — harici LLM YASAK) ══════════ */
const AI_SEVERITY_CLS = (sv: string) => sv === 'critical' ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20' : sv === 'warning' ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20' : 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20';
const AI_SEVERITY_LABELS: Record<string, string> = { info: 'Bilgi', warning: 'Uyarı', critical: 'Kritik' };
const AI_STATUS_LABELS: Record<string, string> = { new: 'Yeni', ack: 'İnceleniyor', actioned: 'İşlem yapıldı', dismissed: 'Kapatıldı' };
const AI_QUESTIONS: [string, string][] = [
  ['ops_summary', 'Operasyon özeti'], ['finance_summary', 'Finans özeti'],
  ['agency_performance', 'Acente performansı'], ['risk_operations', 'Riskli operasyonlar'],
  ['document_status', 'Belge durumu'], ['portfolio', 'Portföy özeti'],
];

function IntelligenceTab({ flash }: { flash: (m: string, err?: boolean) => void }) {
  const [insights, setInsights] = useState<Record<string, any>[] | null>(null);
  const [summary, setSummary] = useState<Record<string, number> | null>(null);
  const [rules, setRules] = useState<Record<string, any>[] | null>(null);
  const [editingRule, setEditingRule] = useState<Record<string, any> | null>(null);
  const [stF, setStF] = useState('new');
  const [ask, setAsk] = useState<{ question: string; answer: string } | null>(null);
  const loadInsights = useCallback(async () => {
    try { const r = await apiRequest(`/api/shipagency/ai/insights?status=${stF}`); setInsights(r.insights || []); setSummary(r.summary || null); } catch { setInsights([]); }
  }, [stF]);
  const loadRules = useCallback(async () => {
    try { setRules((await apiRequest('/api/shipagency/ai/rules')).rules || []); } catch { setRules([]); }
  }, []);
  useEffect(() => { loadInsights(); }, [loadInsights]);
  useEffect(() => { loadRules(); }, [loadRules]);
  const act = async (id: string, status: string) => {
    try { await apiRequest(`/api/shipagency/ai/insights/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }); flash(`Öngörü: ${AI_STATUS_LABELS[status]}`); await loadInsights(); }
    catch (e) { flash(e instanceof Error ? e.message : 'İşlem başarısız.', true); }
  };
  const toggleRule = async (rule: Record<string, any>) => {
    try { await apiRequest(`/api/shipagency/ai/rules/${rule.agent}`, { method: 'PATCH', body: JSON.stringify({ active: !rule.active }) }); flash(`${rule.label} ${rule.active ? 'pasifleştirildi — bu ajan artık öngörü üretmez' : 'etkinleştirildi'}`); await loadRules(); }
    catch (e) { flash(e instanceof Error ? e.message : 'İşlem başarısız.', true); }
  };
  const askQ = async (question: string) => {
    try { const r = await apiRequest('/api/shipagency/ai/ask', { method: 'POST', body: JSON.stringify({ question }) }); setAsk({ question, answer: r.answer }); }
    catch (e) { flash(e instanceof Error ? e.message : 'Sorgu başarısız.', true); }
  };
  return (
    <div className="space-y-4 select-none">
      <div className="rounded-2xl border border-fuchsia-200 dark:border-fuchsia-500/20 bg-fuchsia-50/40 dark:bg-fuchsia-500/5 p-4 flex items-start gap-3">
        <Radar size={18} className="text-fuchsia-600 mt-0.5" />
        <div className="text-xs text-slate-600 dark:text-slate-300">
          <p className="font-bold text-slate-800 dark:text-slate-100 mb-0.5">Kural tabanlı ve deterministik — harici yapay zekâ/LLM KULLANILMAZ.</p>
          <p>Altı ajan gerçek kayıtlar üzerinden eşik kurallarıyla öngörü üretir; yetersiz veri varsa öngörü üretilmez (uydurma yok). Öngörüler danışmansaldır — <b>AI asla teklif seçimi (award), ödeme veya silme yapmaz</b>; kararlar her zaman yetkili kullanıcıdadır ve audit'e yazılır.</p>
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-2">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-wider">Ajanlar & Eşik Kuralları</h3>
          {(rules || []).map(r0 => (
            <div key={r0.agent} className={cn('rounded-xl border p-3 space-y-2', r0.active ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950' : 'border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-900/60 opacity-75')}>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-slate-900 dark:text-slate-100">{r0.label}</span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">{AI_AGENT_LABELS[r0.agent] || r0.agent}</span>
                <button onClick={() => toggleRule(r0)} className={cn('ml-auto text-[11px] font-bold px-2.5 py-1 rounded-lg border', r0.active ? 'border-emerald-300 text-emerald-700 hover:bg-emerald-50' : 'border-slate-300 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-900')}>{r0.active ? '● Aktif' : '○ Pasif'}</button>
                <button onClick={() => setEditingRule({ ...r0, paramsText: JSON.stringify(r0.params, null, 2) })} className="text-[11px] font-bold px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300">Eşikler</button>
              </div>
              <p className="text-[11px] text-slate-500">{r0.description}</p>
            </div>
          ))}
        </div>
        <div className="space-y-2">
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-wider">Sor (sabit set → gerçek sorgu)</h3>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {AI_QUESTIONS.map(([k, l]) => <button key={k} onClick={() => askQ(k)} className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900">{l}</button>)}
            </div>
            {ask && (
              <div className="rounded-lg bg-slate-50 dark:bg-slate-900 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">{(AI_QUESTIONS.find(([k]) => k === ask.question) || ['', ask.question])[1]}</p>
                <p className="text-sm text-slate-800 dark:text-slate-200">{ask.answer}</p>
              </div>
            )}
          </div>
          <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100 uppercase tracking-wider pt-2">Öngörüler {summary && <span className="text-xs font-normal text-slate-400">— yeni {summary.new || 0} · incelenen {summary.ack || 0} · işlem {summary.actioned || 0} · kapatılan {summary.dismissed || 0}</span>}</h3>
          <select value={stF} onChange={e => setStF(e.target.value)} className="px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
            <option value="new">Yeni</option><option value="ack">İnceleniyor</option><option value="actioned">İşlem yapıldı</option><option value="dismissed">Kapatıldı</option><option value="">Tümü</option>
          </select>
          <div className="space-y-1.5 max-h-[420px] overflow-y-auto">
            {insights === null ? <p className="text-sm text-slate-400">Yükleniyor…</p> : insights.length === 0 ? <p className="text-sm text-slate-400 py-4 text-center">Bu durumda öngörü yok.</p> : insights.map(i => (
              <div key={i.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3 space-y-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className={cn('text-[10px] font-bold px-1.5 py-0.5 rounded-full border', AI_SEVERITY_CLS(i.severity))}>{AI_SEVERITY_LABELS[i.severity] || i.severity}</span>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500">{AI_AGENT_LABELS[String(i.agent)] || i.agent}</span>
                  {i.refNo && <span className="text-[10px] font-mono text-slate-400">{i.refNo}</span>}
                  <span className="ml-auto text-[10px] text-slate-400">{AI_STATUS_LABELS[String(i.status)] || i.status}{i.statusBy ? ` · ${i.statusBy}` : ''}</span>
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100">{i.title}</p>
                {i.body && <p className="text-xs text-slate-600 dark:text-slate-300">{i.body}</p>}
                {i.suggestion && <p className="text-[11px] text-slate-500 italic">Öneri: {i.suggestion}</p>}
                {['new', 'ack'].includes(String(i.status)) && (
                  <div className="flex gap-1.5 pt-1">
                    {i.status === 'new' && <button onClick={() => act(i.id, 'ack')} className="text-[10px] font-bold px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300">İncelemeye al</button>}
                    <button onClick={() => act(i.id, 'actioned')} className="text-[10px] font-bold px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white">İşlem yapıldı</button>
                    <button onClick={() => act(i.id, 'dismissed')} className="text-[10px] font-bold px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-slate-500">Kapat</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      {editingRule && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-950 rounded-2xl w-full max-w-md p-6 space-y-3">
            <div className="flex items-center justify-between"><h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">{editingRule.label} — eşikler</h3><button onClick={() => setEditingRule(null)} className="text-slate-400"><X size={18} /></button></div>
            <p className="text-[11px] text-slate-500">Parametreler JSON sayı alanları; 0'dan küçük değer reddedilir. Kaydedilen eşik bir sonraki çalıştırmada uygulanır.</p>
            <textarea value={editingRule.paramsText} onChange={e => setEditingRule({ ...editingRule, paramsText: e.target.value })} rows={6} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono" />
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditingRule(null)} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300">Vazgeç</button>
              <button onClick={async () => {
                try {
                  const parsed = JSON.parse(editingRule.paramsText);
                  await apiRequest(`/api/shipagency/ai/rules/${editingRule.agent}`, { method: 'PATCH', body: JSON.stringify({ params: parsed }) });
                  flash('Eşikler kaydedildi.'); setEditingRule(null); loadRules();
                } catch (e) { flash(e instanceof Error ? e.message : 'Geçersiz JSON.', true); }
              }} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold">Kaydet</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ══════════ S5: Bildirimler + Mesajlar ══════════ */
const SEVERITY_LABELS: Record<string, string> = { info: 'Bilgi', warning: 'Uyarı', critical: 'Kritik' };
const severityCls = (sv: string) => sv === 'critical' ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20' : sv === 'warning' ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20' : 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20';

function NotificationsBell({ onOpen, dark = false }: { onOpen: () => void; dark?: boolean }) {
  const [unread, setUnread] = useState(0);
  const load = useCallback(async () => {
    try { setUnread(Number((await apiRequest('/api/shipagency/notifications?limit=5')).unread) || 0); } catch { /* sessiz */ }
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load]);
  return (
    <button onClick={onOpen} className={`relative flex items-center gap-1.5 px-3 py-2 rounded-xl border text-sm font-bold ${dark ? 'border-white/25 bg-white/10 text-white hover:bg-white/20' : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'}`} title="Bildirimler">
      <Bell size={15} /> Bildirimler
      {unread > 0 && <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-red-500 text-white text-[10px] font-extrabold flex items-center justify-center">{unread > 99 ? '99+' : unread}</span>}
    </button>
  );
}

function NotificationsPanel({ onClose, flash, inline = false }: { onClose?: () => void; flash: (m: string, err?: boolean) => void; inline?: boolean }) {
  const [rows, setRows] = useState<Record<string, any>[] | null>(null);
  const [unread, setUnread] = useState(0);
  const [showPrefs, setShowPrefs] = useState(false);
  const [prefs, setPrefs] = useState<Record<string, any>[] | null>(null);
  const load = useCallback(async () => {
    try { const r = await apiRequest('/api/shipagency/notifications?limit=50'); setRows(r.notifications || []); setUnread(Number(r.unread) || 0); } catch { setRows([]); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const loadPrefs = useCallback(async () => {
    try { const r = await apiRequest('/api/shipagency/notification-prefs'); setPrefs(r.catalog || []); } catch { setPrefs([]); }
  }, []);
  const markRead = async (ids?: string[]) => {
    try { await apiRequest('/api/shipagency/notifications/read', { method: 'POST', body: JSON.stringify(ids ? { ids } : {}) }); await load(); } catch (e) { flash(e instanceof Error ? e.message : 'İşlem başarısız.', true); }
  };
  const togglePref = async (event: string, key: 'inApp' | 'email', val: boolean) => {
    try {
      await apiRequest('/api/shipagency/notification-prefs', { method: 'PUT', body: JSON.stringify({ event, [key]: val }) });
      if (prefs) setPrefs(prefs.map(p => p.event === event ? { ...p, [key]: val } : p));
    } catch (e) { flash(e instanceof Error ? e.message : 'Kaydedilemedi.', true); }
  };
  const inner = (
    <>
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">Bildirim Merkezi {unread > 0 && <span className="ml-2 text-xs font-bold px-2 py-0.5 rounded-full bg-red-500 text-white">{unread} okunmamış</span>}</h3>
          {!inline && <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>}
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => markRead()} disabled={unread === 0} className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 disabled:opacity-40">Tümünü okundu işaretle</button>
          <button onClick={() => { setShowPrefs(!showPrefs); if (!showPrefs && !prefs) loadPrefs(); }} className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 flex items-center gap-1"><Mail size={11} /> {showPrefs ? 'Tercihleri kapat' : 'Bildirim tercihleri'}</button>
        </div>
        {showPrefs && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-1.5 max-h-72 overflow-y-auto">
            <p className="text-[11px] text-slate-500 mb-1">Katalog: uygulama içi bildirim varsayılan açık; <b>e-posta kanalı olay bazlı flag ile açılır</b> (SMTP etkinse gönderilir).</p>
            {(prefs || []).map(p => (
              <div key={p.event} className="flex items-center gap-2 text-xs py-1 border-b border-slate-100 dark:border-slate-900 last:border-0">
                <span className="flex-1 font-semibold text-slate-700 dark:text-slate-200">{p.label}</span>
                <label className="flex items-center gap-1 cursor-pointer"><input type="checkbox" checked={p.inApp} onChange={e => togglePref(p.event, 'inApp', e.target.checked)} /> uygulama içi</label>
                <label className="flex items-center gap-1 cursor-pointer text-blue-600"><input type="checkbox" checked={p.email} onChange={e => togglePref(p.event, 'email', e.target.checked)} /> e-posta</label>
              </div>
            ))}
            {prefs === null && <p className="text-xs text-slate-400">Yükleniyor…</p>}
          </div>
        )}
        <div className="space-y-1.5 max-h-80 overflow-y-auto">
          {rows === null ? <p className="text-sm text-slate-400">Yükleniyor…</p> : rows.length === 0 ? <p className="text-sm text-slate-400 py-6 text-center">Bildirim yok — olaylar gerçek kayıtlardan türetilir (mock yok).</p> : rows.map(n => (
            <div key={n.id} className={cn('rounded-xl border p-3 flex items-start gap-2', n.readAt ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950' : 'border-blue-200 bg-blue-50/50 dark:border-blue-500/20 dark:bg-blue-500/5')}>
              <span className={cn('text-[10px] font-bold px-1.5 py-0.5 rounded-full border flex-shrink-0 mt-0.5', severityCls(n.severity))}>{SEVERITY_LABELS[n.severity] || n.severity}</span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{n.title}</div>
                {n.body && <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{n.body}</p>}
                <div className="text-[10px] text-slate-400 mt-1">{n.eventLabel}{n.refNo ? ` · ${n.refNo}` : ''} · {String(n.createdAt || '').slice(0, 16).replace('T', ' ')}{n.emailSent ? ' · e-posta gönderildi' : ''}</div>
              </div>
              {!n.readAt && <button onClick={() => markRead([n.id])} className="text-[10px] font-bold px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-slate-500 flex-shrink-0">Okundu</button>}
            </div>
          ))}
        </div>
        {!inline && <div className="flex justify-end"><button onClick={onClose} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300">Kapat</button></div>}
    </>
  );
  return inner;
}

function NotificationsModal({ onClose, flash }: { onClose: () => void; flash: (m: string, err?: boolean) => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-950 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-3">
        <NotificationsPanel flash={flash} onClose={onClose} />
      </div>
    </div>
  );
}

function MessagesCard({ context, contextId, agencies, title, flash }: {
  context: string; contextId: string; agencies?: { agencyId: string; name: string }[];
  title?: string; flash: (m: string, err?: boolean) => void;
}) {
  const [agencyId, setAgencyId] = useState(agencies && agencies.length ? agencies[0].agencyId : '');
  const [thread, setThread] = useState<{ messages: Record<string, any>[]; refNo?: string } | null>(null);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const effAgency = agencies && agencies.length ? agencyId : undefined;
  const load = useCallback(async () => {
    try {
      const ps = new URLSearchParams({ context, contextId });
      if (effAgency) ps.set('agencyId', effAgency);
      const r = await apiRequest(`/api/shipagency/messages?${ps}`);
      setThread({ messages: r.messages || [], refNo: r.refNo });
    } catch { setThread({ messages: [], refNo: undefined }); }
  }, [context, contextId, effAgency]);
  useEffect(() => { load(); }, [load]);
  const send = async () => {
    if (!body.trim()) return;
    setBusy(true);
    try {
      await apiRequest('/api/shipagency/messages', { method: 'POST', body: JSON.stringify({ context, contextId, body, ...(effAgency ? { agencyId: effAgency } : {}) }) });
      setBody(''); await load();
    } catch (e) { flash(e instanceof Error ? e.message : 'Gönderilemedi.', true); }
    finally { setBusy(false); }
  };
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3">
      <div className="flex items-center gap-2 flex-wrap">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5"><MessageSquare size={14} /> {title || 'Mesajlar'}{thread?.refNo ? ` — ${thread.refNo}` : ''}</h4>
        {agencies && agencies.length > 0 && (
          <select value={agencyId} onChange={e => setAgencyId(e.target.value)} className="ml-auto px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]">
            {agencies.map(a => <option key={a.agencyId} value={a.agencyId}>{a.name}</option>)}
          </select>
        )}
      </div>
      <div className="space-y-1.5 max-h-56 overflow-y-auto">
        {(thread?.messages || []).length === 0 ? <p className="text-xs text-slate-400 py-2">Henüz mesaj yok — karşı tarafla buradan yazışın.</p> : (thread?.messages || []).map(m => (
          <div key={m.id} className={cn('rounded-xl px-3 py-2 text-sm max-w-[85%]', m.fromSide === 'internal' ? 'bg-blue-50 dark:bg-blue-500/10 ml-auto' : 'bg-slate-100 dark:bg-slate-900')}>
            <div className="text-[10px] font-bold text-slate-500 flex items-center gap-1.5">{m.fromSide === 'internal' ? 'EXIMERA' : 'Acente'} · {m.author} · {String(m.createdAt || '').slice(0, 16).replace('T', ' ')}{!m.readAt && m.fromSide !== 'internal' && <span className="text-blue-600">· yeni</span>}</div>
            <p className="text-slate-800 dark:text-slate-200 whitespace-pre-wrap mt-0.5">{m.body}</p>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input value={body} onChange={e => setBody(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } }} placeholder="mesaj yazın…" className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
        <button disabled={busy || !body.trim()} onClick={send} className="flex items-center gap-1 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50"><Send size={13} /> Gönder</button>
      </div>
      <p className="text-[10px] text-slate-400">Mesajlar bağlama (RFQ/Operasyon) bağlıdır; karşı taraf EXIMERA'dır, başka acente bu yazışmayı göremez.</p>
    </div>
  );
}

/* ══════════ S4: Finans — PDA/FDA + Ödemeler + Kur ══════════ */
const FIN_STATUS_LABELS: Record<string, string> = { draft: 'Taslak', submitted: 'Onayda', approved: 'Onaylı', rejected: 'Reddedildi', verified: 'Doğrulandı', recorded: 'Kaydedildi', confirmed: 'Onaylandı', cancelled: 'İptal' };
const PAY_METHOD_LABELS: Record<string, string> = { bank_transfer: 'Banka Transferi', cash: 'Nakit', cheque: 'Çek', other: 'Diğer' };
const PDA_ITEM_CATEGORIES: [string, string][] = [
  ['port_dues', 'Liman Harç ve Vergileri'], ['pilotage', 'Kılavuzluk'],
  ['towage', 'Römorkör'], ['mooring', 'İskele/Palamar Hizmetleri'],
  ['launch_boat', 'Tekne Hizmeti'], ['customs_fees', 'Gümrük Masrafları'],
  ['agency_fee', 'Acente Hizmet Bedeli'], ['crew_matters', 'Mürettebat Masrafları'],
  ['supplies', 'Tedarik ve İkmal'], ['transport', 'Kara Ulaşımı'],
  ['communication', 'Haberleşme'], ['survey', 'Denetim/Survey'],
  ['cash_to_master', 'Master Avansı'], ['waste_disposal', 'Atık/Çöp Tahliyesi'],
  ['others', 'Diğer Masraflar'],
];
const PDA_ITEM_CAT_LABELS: Record<string, string> = Object.fromEntries(PDA_ITEM_CATEGORIES);
const FIN_CURRENCIES = ['USD', 'EUR', 'TRY', 'GBP'];
const finStatusChip = (st: string) => (
  <span className={cn('px-2 py-0.5 rounded-full border text-[11px] font-bold whitespace-nowrap',
    st === 'approved' || st === 'verified' || st === 'confirmed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'
    : st === 'rejected' || st === 'cancelled' ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20'
    : st === 'submitted' ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20'
    : 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20')}>{FIN_STATUS_LABELS[st] || st}</span>
);

function FinanceTab({ flash }: { flash: (m: string, err?: boolean) => void }) {
  const [section, setSection] = useState<'pdas' | 'fdas' | 'payments' | 'rates'>('pdas');
  const [pdas, setPdas] = useState<Record<string, unknown>[] | null>(null);
  const [fdas, setFdas] = useState<Record<string, unknown>[] | null>(null);
  const [pays, setPays] = useState<Record<string, unknown>[] | null>(null);
  const [stF, setStF] = useState('');
  const [openPda, setOpenPda] = useState<string | null>(null);
  const [openFda, setOpenFda] = useState<string | null>(null);
  const [cmpPda, setCmpPda] = useState<string | null>(null);
  const loadPdas = useCallback(async () => {
    const ps = new URLSearchParams({ pageSize: '50' }); if (stF) ps.set('status', stF);
    try { setPdas((await apiRequest(`/api/shipagency/pdas?${ps}`)).pdas || []); } catch { setPdas([]); }
  }, [stF]);
  const loadFdas = useCallback(async () => {
    const ps = new URLSearchParams({ pageSize: '50' }); if (stF) ps.set('status', stF);
    try { setFdas((await apiRequest(`/api/shipagency/fdas?${ps}`)).fdas || []); } catch { setFdas([]); }
  }, [stF]);
  const loadPays = useCallback(async () => {
    const ps = new URLSearchParams({ pageSize: '50' }); if (stF) ps.set('status', stF);
    try { setPays((await apiRequest(`/api/shipagency/payments?${ps}`)).payments || []); } catch { setPays([]); }
  }, [stF]);
  useEffect(() => { setStF(''); }, [section]);
  useEffect(() => {
    if (section === 'pdas') loadPdas();
    if (section === 'fdas') loadFdas();
    if (section === 'payments') loadPays();
  }, [section, loadPdas, loadFdas, loadPays]);
  const reloadAll = () => { loadPdas(); loadFdas(); loadPays(); };
  const th = 'px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400';
  const secs: [typeof section, string][] = [['pdas', 'PDA Kuyruğu'], ['fdas', 'FDA Kuyruğu'], ['payments', 'Ödeme Kayıtları'], ['rates', 'Kur Kütüphanesi']];
  return (
    <div className="space-y-4 select-none">
      <div className="flex flex-wrap items-center gap-2">
        {secs.map(([k, l]) => (
          <button key={k} onClick={() => setSection(k)} className={cn('px-3 py-2 rounded-lg text-xs font-bold border', section === k ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900')}>{l}</button>
        ))}
        {section !== 'rates' && (
          <select value={stF} onChange={e => setStF(e.target.value)} className="ml-auto px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs">
            <option value="">Tüm durumlar</option>
            {section === 'payments'
              ? ['recorded', 'confirmed'].map(x => <option key={x} value={x}>{FIN_STATUS_LABELS[x]}</option>)
              : ['draft', 'submitted', 'approved', 'rejected', 'verified'].map(x => <option key={x} value={x}>{FIN_STATUS_LABELS[x]}</option>)}
          </select>
        )}
      </div>
      {section === 'pdas' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-950">
          {pdas === null ? <p className="px-5 py-10 text-center text-sm text-slate-400">Yükleniyor…</p> : pdas.length === 0 ? <p className="px-5 py-10 text-center text-sm text-slate-400">PDA yok — acente operasyon bazlı proforma masraf hesabı hazırlar.</p> : (
            <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 dark:bg-slate-900"><tr><th className={th}>PDA</th><th className={th}>Operasyon</th><th className={th}>Acente</th><th className={th}>Toplam (USD ≈)</th><th className={th}>Rev</th><th className={th}>Durum</th><th className={th}>Tarih</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {pdas.map((p: Record<string, any>) => (
                <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer" onClick={() => setOpenPda(p.id)}>
                  <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-slate-100">{p.pdaNo}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{p.opNo}<div className="text-xs text-slate-400">{p.vesselName}</div></td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{p.agencyName}</td>
                  <td className="px-4 py-3 font-bold">{fmtMoney(p.subtotal, 'USD')}{p.missingRate ? <span className="ml-1 text-[10px] text-red-600 font-bold">kur eksik</span> : null}</td>
                  <td className="px-4 py-3 font-mono">r{p.revisionNo}</td>
                  <td className="px-4 py-3">{finStatusChip(p.status)}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{String(p.createdAt || '').slice(0, 10)}</td>
                </tr>
              ))}
            </tbody></table></div>
          )}
        </div>
      )}
      {section === 'fdas' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-950">
          {fdas === null ? <p className="px-5 py-10 text-center text-sm text-slate-400">Yükleniyor…</p> : fdas.length === 0 ? <p className="px-5 py-10 text-center text-sm text-slate-400">FDA yok — onaylı PDA üzerine acente açar.</p> : (
            <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 dark:bg-slate-900"><tr><th className={th}>FDA</th><th className={th}>Operasyon</th><th className={th}>PDA</th><th className={th}>Toplam (USD ≈)</th><th className={th}>Durum</th><th className={th}>Tarih</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {fdas.map((f: Record<string, any>) => (
                <tr key={f.id} className="hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer" onClick={() => setOpenFda(f.id)}>
                  <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-slate-100">{f.fdaNo}</td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{f.opNo}<div className="text-xs text-slate-400">{f.vesselName}</div></td>
                  <td className="px-4 py-3 font-mono text-xs">{f.pdaNo}</td>
                  <td className="px-4 py-3 font-bold">{fmtMoney(f.subtotal, 'USD')}{f.missingRate ? <span className="ml-1 text-[10px] text-red-600 font-bold">kur eksik</span> : null}</td>
                  <td className="px-4 py-3">{finStatusChip(f.status)}</td>
                  <td className="px-4 py-3 text-xs text-slate-500">{String(f.createdAt || '').slice(0, 10)}</td>
                </tr>
              ))}
            </tbody></table></div>
          )}
        </div>
      )}
      {section === 'payments' && <PaymentsPanel rows={pays} onChanged={reloadAll} flash={flash} />}
      {section === 'rates' && <RatesPanel flash={flash} />}
      {openPda && <PdaDetailModal id={openPda} onClose={() => setOpenPda(null)} onChanged={() => { setOpenPda(null); reloadAll(); }} flash={flash} onCompare={() => { setCmpPda(openPda); setOpenPda(null); }} />}
      {openFda && <FdaDetailModal id={openFda} onClose={() => setOpenFda(null)} onChanged={() => { setOpenFda(null); reloadAll(); }} flash={flash} />}
      {cmpPda && <CompareModal pdaId={cmpPda} onClose={() => setCmpPda(null)} />}
    </div>
  );
}

function PdaDetailModal({ id, onClose, onChanged, flash, onCompare }: { id: string; onClose: () => void; onChanged: () => void; flash: (m: string, err?: boolean) => void; onCompare: () => void }) {
  const [data, setData] = useState<{ pda: Record<string, any>; items: Record<string, any>[] } | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { apiRequest(`/api/shipagency/pdas/${id}`).then(setData).catch(() => setData(null)); }, [id]);
  const decide = async (decision: string) => {
    setBusy(true);
    try { await apiRequest(`/api/shipagency/pdas/${id}/approve`, { method: 'POST', body: JSON.stringify({ decision, note }) }); flash(`PDA ${decision === 'approved' ? 'onaylandı' : 'reddedildi'}.`); onChanged(); }
    catch (e) { flash(e instanceof Error ? e.message : 'İşlem başarısız.', true); }
    finally { setBusy(false); }
  };
  const th = 'px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500';
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-950 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div><h3 className="font-mono font-extrabold text-slate-900 dark:text-slate-100">{data?.pda?.pdaNo || '…'}</h3><p className="text-xs text-slate-500">{data?.pda?.opNo} · {data?.pda?.vesselName} · {data?.pda?.agencyName}</p></div>
          <div className="flex items-center gap-2">{data && finStatusChip(data.pda.status)}<button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={18} /></button></div>
        </div>
        {data && (
          <>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-2"><span className="text-slate-500">Toplam (USD ≈)</span><div className="font-extrabold text-slate-900 dark:text-slate-100">{fmtMoney(data.pda.subtotal, 'USD')}{data.pda.missingRate ? ' ⚠ kur eksik' : ''}</div></div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-2"><span className="text-slate-500">Revizyon</span><div className="font-extrabold">r{data.pda.revisionNo}</div></div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-2"><span className="text-slate-500">Onaya gönderen</span><div className="font-extrabold">{data.pda.submittedBy || '—'}</div></div>
            </div>
            {data.pda.notes && <p className="text-sm text-slate-600 dark:text-slate-300"><span className="font-bold">Acente notu:</span> {data.pda.notes}</p>}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <table className="w-full text-sm"><thead className="bg-slate-50 dark:bg-slate-900"><tr><th className={th}>Kategori</th><th className={th}>Açıklama</th><th className={th}>Adet</th><th className={th}>Birim</th><th className={th}>Tutar</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.items.map(i => (
                  <tr key={i.id}><td className="px-3 py-1.5 text-xs font-semibold">{i.categoryLabel}</td><td className="px-3 py-1.5">{i.description || '—'}</td><td className="px-3 py-1.5">{i.quantity}</td><td className="px-3 py-1.5 font-mono text-xs">{fmtMoney(i.unitPrice, i.currency)}</td><td className="px-3 py-1.5 font-bold">{fmtMoney(i.amount, i.currency)}</td></tr>
                ))}
              </tbody></table>
            </div>
            {['submitted'].includes(data.pda.status) && (
              <div className="space-y-2">
                <input value={note} onChange={e => setNote(e.target.value)} placeholder="gerekçe (red durumunda acenteye görünür)" className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                <div className="flex justify-end gap-2">
                  <button disabled={busy} onClick={() => decide('rejected')} className="px-3 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold disabled:opacity-50">Reddet</button>
                  <button disabled={busy} onClick={() => decide('approved')} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50">Onayla</button>
                </div>
              </div>
            )}
            <div className="flex justify-between">
              <button onClick={onCompare} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900">Variance Matrisi (FDA karşılaştırma)</button>
              <button onClick={onClose} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300">Kapat</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function FdaDetailModal({ id, onClose, onChanged, flash }: { id: string; onClose: () => void; onChanged: () => void; flash: (m: string, err?: boolean) => void }) {
  const [data, setData] = useState<{ fda: Record<string, any>; items: Record<string, any>[] } | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { apiRequest(`/api/shipagency/fdas/${id}`).then(setData).catch(() => setData(null)); }, [id]);
  const act = async (path: string, decision?: string) => {
    setBusy(true);
    try { await apiRequest(`/api/shipagency/fdas/${id}/${path}`, { method: 'POST', body: JSON.stringify({ decision, note }) }); flash('İşlem tamam.'); onChanged(); }
    catch (e) { flash(e instanceof Error ? e.message : 'İşlem başarısız.', true); }
    finally { setBusy(false); }
  };
  const th = 'px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500';
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-950 rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div><h3 className="font-mono font-extrabold text-slate-900 dark:text-slate-100">{data?.fda?.fdaNo || '…'}</h3><p className="text-xs text-slate-500">{data?.fda?.opNo} · PDA {data?.fda?.pdaNo} · {data?.fda?.agencyName}</p></div>
          <div className="flex items-center gap-2">{data && finStatusChip(data.fda.status)}<button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={18} /></button></div>
        </div>
        {data && (
          <>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-2"><span className="text-slate-500">FDA Toplam (USD ≈)</span><div className="font-extrabold">{fmtMoney(data.fda.subtotal, 'USD')}{data.fda.missingRate ? ' ⚠ kur eksik' : ''}</div></div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-2"><span className="text-slate-500">PDA Toplam (USD ≈)</span><div className="font-extrabold">{fmtMoney(data.fda.pdaSubtotal, data.fda.pdaCurrency)}</div></div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <table className="w-full text-sm"><thead className="bg-slate-50 dark:bg-slate-900"><tr><th className={th}>Kategori</th><th className={th}>Açıklama</th><th className={th}>Adet</th><th className={th}>Tutar</th><th className={th}>Fark Gerekçesi</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.items.map(i => (
                  <tr key={i.id}><td className="px-3 py-1.5 text-xs font-semibold">{i.categoryLabel}</td><td className="px-3 py-1.5">{i.description || '—'}</td><td className="px-3 py-1.5">{i.quantity}</td><td className="px-3 py-1.5 font-bold">{fmtMoney(i.amount, i.currency)}</td><td className="px-3 py-1.5 text-xs text-slate-500">{i.varianceNote || '—'}</td></tr>
                ))}
              </tbody></table>
            </div>
            {data.fda.status === 'submitted' && (
              <div className="space-y-2">
                <input value={note} onChange={e => setNote(e.target.value)} placeholder="not (variance incelemesi)" className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                <div className="flex justify-end gap-2">
                  <button disabled={busy} onClick={() => act('verify', 'rejected')} className="px-3 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold disabled:opacity-50">Reddet</button>
                  <button disabled={busy} onClick={() => act('verify', 'verified')} className="px-4 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold disabled:opacity-50">Doğrula</button>
                </div>
              </div>
            )}
            {data.fda.status === 'verified' && (
              <div className="space-y-2">
                <input value={note} onChange={e => setNote(e.target.value)} placeholder="gerekçe" className="w-full px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                <div className="flex justify-end gap-2">
                  <button disabled={busy} onClick={() => act('approve', 'rejected')} className="px-3 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold disabled:opacity-50">Reddet</button>
                  <button disabled={busy} onClick={() => act('approve', 'approved')} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold disabled:opacity-50">Onayla</button>
                </div>
              </div>
            )}
            <div className="flex justify-end"><button onClick={onClose} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300">Kapat</button></div>
          </>
        )}
      </div>
    </div>
  );
}

function CompareModal({ pdaId, onClose }: { pdaId: string; onClose: () => void }) {
  const [data, setData] = useState<Record<string, any> | null>(null);
  useEffect(() => { apiRequest(`/api/shipagency/pdas/${pdaId}/compare`).then(setData).catch(() => setData(null)); }, [pdaId]);
  const th = 'px-3 py-2 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500';
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-950 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-extrabold text-slate-900 dark:text-slate-100">Variance Matrisi — {data?.pda?.pdaNo || '…'} <span className="text-xs font-normal text-slate-500">(PDA ↔ FDA, USD baz)</span></h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
        </div>
        {data === null ? <p className="text-sm text-slate-400">Yükleniyor…</p> : data.comparisons.length === 0 ? (
          <p className="text-sm text-slate-400">Bu PDA üzerine açılmış FDA yok — variance karşılaştırması FDA açılınca oluşur.</p>
        ) : data.comparisons.map((c: Record<string, any>, ci: number) => (
          <div key={ci} className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <span className="font-mono font-bold">{c.fda.fdaNo}</span>{finStatusChip(c.fda.status)}
              <span className={cn('text-xs font-bold', c.totals.varianceUsd > 0 ? 'text-red-600' : c.totals.varianceUsd < 0 ? 'text-emerald-600' : 'text-slate-500')}>
                {c.totals.missingRate ? '⚠ kur eksik — USD karşılaştırma eksik' : `Variance: ${c.totals.varianceUsd > 0 ? '+' : ''}${fmtMoney(c.totals.varianceUsd, 'USD')} (PDA ${fmtMoney(c.totals.pdaUsd, 'USD')} → FDA ${fmtMoney(c.totals.fdaUsd, 'USD')})`}
              </span>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <table className="w-full text-xs"><thead className="bg-slate-50 dark:bg-slate-900"><tr><th className={th}>Kategori / Kalem</th><th className={th}>PDA</th><th className={th}>FDA (gerçek)</th><th className={th}>Fark</th><th className={th}>Gerekçe</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {c.rows.map((r0: Record<string, any>, ri: number) => {
                  const label = r0.pdaItem ? `${r0.pdaItem.categoryLabel}: ${r0.pdaItem.description || ''}` : `Yeni masraf: ${r0.unmatchedFda.categoryLabel}: ${r0.unmatchedFda.description || ''}`;
                  const pdaAmt = r0.pdaItem ? fmtMoney(r0.pdaItem.amount, r0.pdaItem.currency) : '—';
                  const fdaAmt = r0.fdaItems.length ? fmtMoney(r0.fdaTotal, r0.fdaItems[0].currency) : r0.unmatchedFda ? fmtMoney(r0.unmatchedFda.amount, r0.unmatchedFda.currency) : '—';
                  const vNote = r0.fdaItems[0]?.varianceNote || (r0.pdaItem && !r0.covered ? 'gerçekleşmedi — tasarruf' : '—');
                  return (
                    <tr key={ri}>
                      <td className="px-3 py-1.5">{label}</td>
                      <td className="px-3 py-1.5 font-mono">{pdaAmt}</td>
                      <td className="px-3 py-1.5 font-mono">{fdaAmt}</td>
                      <td className={cn('px-3 py-1.5 font-bold', r0.variance == null ? 'text-slate-400' : r0.variance > 0 ? 'text-red-600' : r0.variance < 0 ? 'text-emerald-600' : '')}>{r0.variance == null ? '—' : `${r0.variance > 0 ? '+' : ''}${r0.variance.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}`}</td>
                      <td className="px-3 py-1.5 text-slate-500">{vNote}</td>
                    </tr>
                  );
                })}
              </tbody></table>
            </div>
          </div>
        ))}
        {data && <p className="text-[11px] text-slate-400">Kur kaynakları: {Object.entries(data.rates || {}).filter(([k]) => k !== 'USD').map(([k, v]: [string, any]) => `1 USD = ${v.rate} ${k} (${v.source || '—'}, ${v.date || '—'})`).join(' · ') || '—'} · USD baz para birimidir.</p>}
        <div className="flex justify-end"><button onClick={onClose} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300">Kapat</button></div>
      </div>
    </div>
  );
}

function PaymentsPanel({ rows, onChanged, flash }: { rows: Record<string, unknown>[] | null; onChanged: () => void; flash: (m: string, err?: boolean) => void }) {
  const confirmPay = async (id: string) => {
    try { await apiRequest(`/api/shipagency/payments/${id}/confirm`, { method: 'POST' }); flash('Ödeme onaylandı.'); onChanged(); }
    catch (e) { flash(e instanceof Error ? e.message : 'Onaylanamadı.', true); }
  };
  const delPay = async (id: string) => {
    try { await apiRequest(`/api/shipagency/payments/${id}`, { method: 'DELETE' }); flash('Ödeme kaydı silindi.'); onChanged(); }
    catch (e) { flash(e instanceof Error ? e.message : 'Silinemedi.', true); }
  };
  const th = 'px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400';
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-950">
      {rows === null ? <p className="px-5 py-10 text-center text-sm text-slate-400">Yükleniyor…</p> : rows.length === 0 ? <p className="px-5 py-10 text-center text-sm text-slate-400">Ödeme kaydı yok — acente/iç birim PDA veya FDA referanslı kayıt açar (gerçek banka transferi burada takip edilmez, yalnız kayıt).</p> : (
        <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 dark:bg-slate-900"><tr><th className={th}>Ödeme</th><th className={th}>Operasyon</th><th className={th}>Referans</th><th className={th}>Tutar</th><th className={th}>Yöntem</th><th className={th}>Durum</th><th className={th}>Onaylayan</th><th className={th + ' text-right'}>İşlem</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">
          {rows.map((p: Record<string, any>) => (
            <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-900">
              <td className="px-4 py-3 font-mono font-bold">{p.paymentNo}</td>
              <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{p.opNo}<div className="text-xs text-slate-400">{p.pdaNo ? `PDA ${p.pdaNo}` : p.fdaNo ? `FDA ${p.fdaNo}` : '—'}</div></td>
              <td className="px-4 py-3 text-xs font-mono">{p.reference || '—'}<div className="text-slate-400">{p.paidAt ? String(p.paidAt).slice(0, 10) : ''}</div></td>
              <td className="px-4 py-3 font-bold">{fmtMoney(p.amount, p.currency)}</td>
              <td className="px-4 py-3 text-xs">{PAY_METHOD_LABELS[String(p.method)] || p.method}</td>
              <td className="px-4 py-3">{finStatusChip(p.status)}</td>
              <td className="px-4 py-3 text-xs">{p.confirmedBy || '—'}</td>
              <td className="px-4 py-3 text-right">
                {p.status === 'recorded' && <button onClick={() => confirmPay(p.id)} className="text-[11px] font-bold px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white">Onayla</button>}
                <button onClick={() => delPay(p.id)} className="ml-1.5 text-[11px] font-bold px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"><Trash2 size={11} /></button>
              </td>
            </tr>
          ))}
        </tbody></table></div>
      )}
    </div>
  );
}

function RatesPanel({ flash }: { flash: (m: string, err?: boolean) => void }) {
  const [rows, setRows] = useState<Record<string, any>[] | null>(null);
  const [currency, setCurrency] = useState('TRY');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [rate, setRate] = useState('');
  const [source, setSource] = useState('manuel');
  const load = useCallback(async () => {
    try { setRows((await apiRequest('/api/shipagency/exchange-rates?limit=100')).rates || []); } catch { setRows([]); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const submit = async () => {
    if (!rate || Number(rate) <= 0) { flash('Kur 0dan büyük olmalı.', true); return; }
    try { await apiRequest('/api/shipagency/exchange-rates', { method: 'POST', body: JSON.stringify({ currency, date, rate: Number(rate), source }) }); flash(`Kur kaydedildi: 1 USD = ${rate} ${currency} (${date})`); setRate(''); load(); }
    catch (e) { flash(e instanceof Error ? e.message : 'Kaydedilemedi.', true); }
  };
  const del = async (id: string) => {
    try { await apiRequest(`/api/shipagency/exchange-rates/${id}`, { method: 'DELETE' }); flash('Kur silindi.'); load(); }
    catch (e) { flash(e instanceof Error ? e.message : 'Silinemedi.', true); }
  };
  const inp = 'px-2.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs';
  const th = 'px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400';
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-2">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">Kur Ekle / Güncelle</h3>
        <p className="text-[11px] text-slate-500">Kur formatı: <b>1 USD = kaç birim yabancı para</b> (TCMB gösterimi). Aynı tarih + para birimi için kayıt güncellenir. USD baz para birimidir (kur = 1).</p>
        <div className="flex flex-wrap gap-2">
          <select value={currency} onChange={e => setCurrency(e.target.value)} className={inp}>{FIN_CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}</select>
          <input type="date" value={date} onChange={e => setDate(e.target.value)} className={inp} />
          <input value={rate} onChange={e => setRate(e.target.value)} placeholder="kur (ör. 42.8)" className={inp + ' w-32'} />
          <input value={source} onChange={e => setSource(e.target.value)} placeholder="kaynak (TCMB…)" className={inp} />
          <button onClick={submit} className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold">Kaydet</button>
        </div>
      </div>
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-950">
        {rows === null ? <p className="px-5 py-10 text-center text-sm text-slate-400">Yükleniyor…</p> : rows.length === 0 ? <p className="px-5 py-10 text-center text-sm text-slate-400">Kur kaydı yok — PDA/FDA'daki yabancı para kalemleri USD'ye çevrilemez.</p> : (
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-slate-50 dark:bg-slate-900"><tr><th className={th}>Para</th><th className={th}>Tarih</th><th className={th}>1 USD =</th><th className={th}>Kaynak</th><th className={th}>Giren</th><th className={th + ' text-right'}>İşlem</th></tr></thead><tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {rows.map(r0 => (
              <tr key={r0.id} className="hover:bg-slate-50 dark:hover:bg-slate-900">
                <td className="px-4 py-3 font-bold">{r0.currency}</td>
                <td className="px-4 py-3">{r0.date}</td>
                <td className="px-4 py-3 font-mono">{r0.rate} {r0.currency}{r0.currency === 'USD' ? ' (baz)' : ''}</td>
                <td className="px-4 py-3 text-xs">{r0.source || '—'}</td>
                <td className="px-4 py-3 text-xs">{r0.createdBy || '—'}</td>
                <td className="px-4 py-3 text-right">{r0.currency !== 'USD' && <button onClick={() => del(r0.id)} className="text-[11px] font-bold px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10"><Trash2 size={11} /></button>}</td>
              </tr>
            ))}
          </tbody></table></div>
        )}
      </div>
    </div>
  );
}

function OpsTab({ flash }: { flash: (m: string, err?: boolean) => void }) {
  const [rows, setRows] = useState<OpRow[]>([]);
  const [page, setPage] = useState(1); const [totalPages, setTotalPages] = useState(1);
  const [query, setQuery] = useState('');
  const [detail, setDetail] = useState<OpDetail | null>(null);
  const [newStatus, setNewStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [pcEdit, setPcEdit] = useState<{ pcId: string; event: string; at: string; note: string } | null>(null);
  const [newPc, setNewPc] = useState({ pilotStation: '', prevPort: '', nextPort: '' });
  const [showNewPc, setShowNewPc] = useState(false);
  const [newTask, setNewTask] = useState({ title: '', assignedRole: 'agency', dueDate: '' });
  const [showNewTask, setShowNewTask] = useState(false);
  const [directionF, setDirectionF] = useState('');
  const [logDoc, setLogDoc] = useState<DocRow | null>(null);
  const [rejecting, setRejecting] = useState<{ id: string; note: string } | null>(null);
  const [newReqCat, setNewReqCat] = useState('');
  const load = useCallback(async (p = page, q = query, dir = directionF) => {
    try {
      const sp = new URLSearchParams({ page: String(p), pageSize: '10' });
      if (q.trim()) sp.set('q', q.trim());
      if (dir) sp.set('direction', dir);
      const r = await apiRequest('/api/shipagency/operations?' + sp.toString());
      setRows(r.operations || []); setTotalPages(r.totalPages || 1); setPage(r.page || p);
    } catch (e) { flash(e instanceof Error ? e.message : 'Operasyonlar alınamadı.', true); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, query, directionF, flash]);
  useEffect(() => { load(); }, [load]);
  const openDetail = async (id: string) => {
    try {
      const r = await apiRequest(`/api/shipagency/operations/${id}`);
      setDetail(r); setNewStatus(r.status); setInternalNotes(r.internalNotes || '');
    } catch (e) { flash(e instanceof Error ? e.message : 'Operasyon açılamadı.', true); }
  };
  const updateStatus = async () => {
    if (!detail || !newStatus) return;
    setBusy(true);
    try {
      await apiRequest(`/api/shipagency/operations/${detail.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: newStatus, note: statusNote }) });
      flash(`Operasyon durumu: ${OP_STATUS_LABELS[newStatus] || newStatus}`);
      setStatusNote('');
      await openDetail(detail.id); await load();
    } catch (e) { flash(e instanceof Error ? e.message : 'Güncellenemedi.', true); }
    finally { setBusy(false); }
  };
  const saveNotes = async () => {
    if (!detail) return;
    setBusy(true);
    try { await apiRequest(`/api/shipagency/operations/${detail.id}/notes`, { method: 'PATCH', body: JSON.stringify({ internalNotes }) }); flash('İç notlar kaydedildi (acente görmez).'); await openDetail(detail.id); }
    catch (e) { flash(e instanceof Error ? e.message : 'Kaydedilemedi.', true); }
    finally { setBusy(false); }
  };
  if (detail) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <button onClick={() => setDetail(null)} className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-bold">← Geri</button>
          <h3 className="font-mono font-bold text-lg text-slate-900 dark:text-slate-100">{detail.opNo}</h3>
          <span className={cn('px-2 py-0.5 rounded-full border text-[11px] font-bold', statusTone(detail.status))}>{OP_STATUS_LABELS[detail.status] || detail.status}</span>
          <span className="ml-auto text-xs text-slate-500">{detail.agencyName}{detail.customer ? ` · Müşteri: ${detail.customer}` : ''}</span>
        </div>
        {detail.stages && detail.stages.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {detail.stages.map(st => (
              <span key={st} className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap',
                st === detail.status ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-400 border-slate-200 dark:bg-slate-950 dark:border-slate-800')}>
                {OP_STATUS_LABELS[st] || st}
              </span>
            ))}
          </div>
        )}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4">
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-3 text-sm">
            <div><dt className="text-xs text-slate-500">Gemi</dt><dd className="font-semibold text-slate-900 dark:text-slate-100">{detail.vesselName || '—'} {detail.imo ? `(IMO ${detail.imo})` : ''}</dd></div>
            <div><dt className="text-xs text-slate-500">Liman</dt><dd className="font-semibold text-slate-900 dark:text-slate-100">{detail.portName || '—'}, {detail.portCountry || ''}</dd></div>
            <div><dt className="text-xs text-slate-500">ETA/ETB/ETD</dt><dd className="font-semibold text-slate-900 dark:text-slate-100">{detail.eta || '—'} / {detail.etb || '—'} / {detail.etd || '—'}</dd></div>
            <div><dt className="text-xs text-slate-500">ATA/ATB/ATD</dt><dd className="font-semibold text-slate-900 dark:text-slate-100">{detail.ata || '—'} / {detail.atb || '—'} / {detail.atd || '—'}</dd></div>
            <div><dt className="text-xs text-slate-500">Yük</dt><dd className="font-semibold text-slate-900 dark:text-slate-100">{detail.cargoDesc || '—'}</dd></div>
            <div><dt className="text-xs text-slate-500">Miktar</dt><dd className="font-semibold text-slate-900 dark:text-slate-100">{detail.quantity ?? '—'} {detail.unit || ''}</dd></div>
            <div><dt className="text-xs text-slate-500">Seçilen Tutar</dt><dd className="font-semibold text-slate-900 dark:text-slate-100">{fmtMoney(detail.awardedTotal, detail.awardedCurrency)}</dd></div>
            <div><dt className="text-xs text-slate-500">Acente Notu</dt><dd className="font-semibold text-slate-900 dark:text-slate-100 whitespace-pre-wrap">{detail.agencyNotes || '—'}</dd></div>
          </dl>
        </div>
        <div className="rounded-2xl border border-blue-200 dark:border-blue-500/20 bg-blue-50/40 dark:bg-blue-500/10 p-4 space-y-3">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">İç Birim Yönetimi</h4>
          <div className="flex flex-wrap items-center gap-2">
            <select value={newStatus} onChange={e => setNewStatus(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs">
              {Object.entries(OP_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <input value={statusNote} onChange={e => setStatusNote(e.target.value)} placeholder="not (opsiyonel)" className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs" />
            <button disabled={busy} onClick={updateStatus} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">Durumu Güncelle</button>
          </div>
          <div>
            <textarea value={internalNotes} onChange={e => setInternalNotes(e.target.value)} rows={2} className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs" placeholder="EXIMERA iç notları — acente bu alanı görmez" />
            <button disabled={busy} onClick={saveNotes} className="mt-1.5 px-3 py-1.5 rounded-lg border border-blue-300 text-blue-700 hover:bg-white text-xs font-bold disabled:opacity-50">İç Notları Kaydet</button>
          </div>
        </div>
        {/* ── S2: Port Call kartları ── */}
        {(detail.portCalls || []).map(pc => (
          <div key={pc.id} className="rounded-2xl border border-teal-200 dark:border-teal-500/20 bg-teal-50/40 dark:bg-teal-500/10 p-4 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-teal-700 dark:text-teal-400 flex items-center gap-1.5"><Ship size={14} /> {pc.portCallNo}</h4>
              <span className="text-xs text-slate-500">ATA {pc.ata || '—'} · ATB {pc.atb || '—'} · ATD {pc.atd || '—'}</span>
              <span className="ml-auto text-[11px] text-slate-400">Pilot Stn {pc.pilotStation || '—'} · Prev {pc.prevPort || '—'} · Next {pc.nextPort || '—'}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
              {PORT_CALL_EVENTS.map(([k, label]) => {
                const ev = pc.events.find(x => x.event === k);
                return (
                  <div key={k} className={cn('flex items-center gap-2 rounded-lg border px-2.5 py-1.5', ev ? 'border-teal-300 bg-white dark:bg-slate-950 dark:border-teal-500/30' : 'border-slate-200 border-dashed dark:border-slate-800')}>
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-bold text-slate-700 dark:text-slate-200">{label}</div>
                      <div className="text-[10px] text-slate-400">{ev ? `${fmtDateTime(ev.eventAt)} · ${ev.source === 'admin' ? 'EXIMERA' : 'acente'}${ev.actor ? ` (${ev.actor})` : ''}` : 'kayıt yok'}</div>
                    </div>
                    {ev && <span className="text-emerald-500"><Check size={13} /></span>}
                    <button onClick={() => setPcEdit({ pcId: pc.id, event: k, at: ev ? String(ev.eventAt).slice(0, 16) : '', note: ev?.note || '' })}
                      className="text-[10px] font-bold px-2 py-1 rounded-md border border-teal-300 text-teal-700 hover:bg-white dark:text-teal-400 dark:border-teal-500/30">
                      {ev ? 'Düzelt' : '+ Gir'}
                    </button>
                  </div>
                );
              })}
            </div>
            {pcEdit && pcEdit.pcId === pc.id && (
              <div className="rounded-xl border border-teal-300 dark:border-teal-500/30 bg-white dark:bg-slate-950 p-3 space-y-2">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-200">{PORT_CALL_EVENTS.find(([k]) => k === pcEdit.event)?.[1]} — kayıt</div>
                <div className="flex flex-wrap gap-2">
                  <input type="datetime-local" value={pcEdit.at} onChange={e => setPcEdit({ ...pcEdit, at: e.target.value })} className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                  <input value={pcEdit.note} onChange={e => setPcEdit({ ...pcEdit, note: e.target.value })} placeholder="not (opsiyonel)" className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                  <button disabled={busy || !pcEdit.at} onClick={async () => {
                    setBusy(true);
                    try { await apiRequest(`/api/shipagency/portcalls/${pc.id}/events`, { method: 'POST', body: JSON.stringify({ event: pcEdit.event, eventAt: pcEdit.at, note: pcEdit.note || undefined }) }); flash('Port Call olayı kaydedildi.'); setPcEdit(null); await openDetail(detail.id); }
                    catch (e) { flash(e instanceof Error ? e.message : 'Kaydedilemedi.', true); }
                    finally { setBusy(false); }
                  }} className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold disabled:opacity-50">Kaydet</button>
                  <button onClick={() => setPcEdit(null)} className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-500">Vazgeç</button>
                </div>
                <p className="text-[10px] text-slate-400">Pilot On Board → ATA, All Fast → ATB, Sailing → ATD alanlarını otomatik doldurur (yalnız boşsa).</p>
              </div>
            )}
          </div>
        ))}
        <div className="flex items-center gap-2">
          <button onClick={() => setShowNewPc(!showNewPc)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-teal-300 dark:border-teal-500/30 text-xs font-bold text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-500/10"><Plus size={12} /> Ek Port Call</button>
        </div>
        {showNewPc && (
          <div className="rounded-xl border border-teal-300 dark:border-teal-500/30 bg-white dark:bg-slate-950 p-3 space-y-2">
            <div className="grid grid-cols-3 gap-2">
              <input value={newPc.pilotStation} onChange={e => setNewPc({ ...newPc, pilotStation: e.target.value })} placeholder="Pilot Station" className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
              <input value={newPc.prevPort} onChange={e => setNewPc({ ...newPc, prevPort: e.target.value })} placeholder="Previous Port" className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
              <input value={newPc.nextPort} onChange={e => setNewPc({ ...newPc, nextPort: e.target.value })} placeholder="Next Port" className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
            </div>
            <button disabled={busy} onClick={async () => {
              setBusy(true);
              try { await apiRequest(`/api/shipagency/operations/${detail.id}/portcall`, { method: 'POST', body: JSON.stringify(newPc) }); flash('Ek Port Call açıldı.'); setNewPc({ pilotStation: '', prevPort: '', nextPort: '' }); setShowNewPc(false); await openDetail(detail.id); }
              catch (e) { flash(e instanceof Error ? e.message : 'Açılamadı.', true); }
              finally { setBusy(false); }
            }} className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold disabled:opacity-50">Port Call Aç</button>
          </div>
        )}
        {/* ── S2: Görevler ── */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5"><ClipboardList size={14} /> Görevler ({(detail.tasks || []).length})</h4>
            <button onClick={() => setShowNewTask(!showNewTask)} className="ml-auto flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300"><Plus size={11} /> Görev Ekle</button>
          </div>
          {showNewTask && (
            <div className="flex flex-wrap gap-2">
              <input value={newTask.title} onChange={e => setNewTask({ ...newTask, title: e.target.value })} placeholder="görev başlığı *" className="flex-1 min-w-[180px] px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
              <select value={newTask.assignedRole} onChange={e => setNewTask({ ...newTask, assignedRole: e.target.value })} className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs">
                <option value="agency">Acente görevi</option>
                <option value="internal">İç birim görevi (acente görmez)</option>
              </select>
              <input type="date" value={newTask.dueDate} onChange={e => setNewTask({ ...newTask, dueDate: e.target.value })} className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
              <button disabled={busy || !newTask.title.trim()} onClick={async () => {
                setBusy(true);
                try { await apiRequest(`/api/shipagency/operations/${detail.id}/tasks`, { method: 'POST', body: JSON.stringify(newTask) }); flash('Görev eklendi.'); setNewTask({ title: '', assignedRole: 'agency', dueDate: '' }); setShowNewTask(false); await openDetail(detail.id); }
                catch (e) { flash(e instanceof Error ? e.message : 'Eklenemedi.', true); }
                finally { setBusy(false); }
              }} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">Ekle</button>
            </div>
          )}
          {(detail.tasks || []).length === 0 ? <p className="text-sm text-slate-400">Görev yok. Pre-arrival, dokümantasyon vb. görevleri buradan takip edin.</p> : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {(detail.tasks || []).map(t => (
                <div key={t.id} className="flex items-center gap-2 py-2">
                  <button title={t.status === 'done' ? 'Geri al' : 'Tamamlandı işaretle'} onClick={async () => {
                    try { await apiRequest(`/api/shipagency/tasks/${t.id}`, { method: 'PATCH', body: JSON.stringify({ status: t.status === 'done' ? 'open' : 'done' }) }); await openDetail(detail.id); }
                    catch (e) { flash(e instanceof Error ? e.message : 'Güncellenemedi.', true); }
                  }} className={cn('w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0', t.status === 'done' ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300 dark:border-slate-700')}>
                    {t.status === 'done' && <Check size={12} />}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className={cn('text-sm font-semibold', t.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-800 dark:text-slate-200')}>{t.title}</div>
                    <div className="text-[10px] text-slate-400">{t.assignedRole === 'internal' ? 'İç birim görevi' : 'Acente görevi'}{t.dueDate ? ` · termin ${fmtDay(t.dueDate)}` : ''}{t.doneAt ? ` · ${fmtDateTime(t.doneAt)} (${t.doneBy})` : ''}</div>
                  </div>
                  <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full border', t.status === 'done' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : t.status === 'cancelled' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-700 border-amber-200')}>{TASK_STATUS_LABELS[t.status] || t.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        {/* ── S3: Operasyon belgeleri + gereksinimler ── */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5"><Files size={14} /> Belgeler ({(detail.documents || []).length})</h4>
            <div className="ml-auto flex items-center gap-1.5">
              <select value={newReqCat} onChange={e => setNewReqCat(e.target.value)} className="px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]">
                <option value="">Gereksinim ekle…</option>
                {SHIP_DOC_CATEGORIES.filter(([k]) => !(detail.docRequirements || []).some(r => r.category === k)).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
              <button disabled={!newReqCat || busy} onClick={async () => {
                setBusy(true);
                try { await apiRequest(`/api/shipagency/operations/${detail.id}/requirements`, { method: 'POST', body: JSON.stringify({ category: newReqCat }) }); flash('Belge gereksinimi eklendi — acente eksik belge uyarısı görür.'); setNewReqCat(''); await openDetail(detail.id); }
                catch (e) { flash(e instanceof Error ? e.message : 'Eklenemedi.', true); }
                finally { setBusy(false); }
              }} className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-[11px] font-bold text-slate-600 dark:text-slate-300 disabled:opacity-40"><Plus size={11} /> Ekle</button>
            </div>
          </div>
          {(detail.docRequirements || []).length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {(detail.docRequirements || []).map(r => (
                <span key={r.id} className={cn('inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full border', r.missing ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20' : 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20')}>
                  {r.categoryLabel} {r.missing ? '· EKSİK' : '· karşılandı'}
                  <button title="Gereksinimi kaldır" onClick={async () => {
                    try { await apiRequest(`/api/shipagency/operations/${detail.id}/requirements/${r.id}`, { method: 'DELETE' }); await openDetail(detail.id); }
                    catch (e) { flash(e instanceof Error ? e.message : 'Kaldırılamadı.', true); }
                  }} className="hover:text-red-600"><X size={10} /></button>
                </span>
              ))}
            </div>
          )}
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {(detail.documents || []).length === 0 && <p className="text-sm text-slate-400">Belge yok — RFQ/operasyon kapsamında yükleme yapın.</p>}
            {(detail.documents || []).map(d => (
              <div key={d.id} className="py-2 space-y-1">
                <div className="flex items-center gap-2">
                  <Paperclip size={13} className="text-slate-400 flex-shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">{d.title}{d.ownerSide === 'agency' && <span className="ml-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">acente</span>}</div>
                    <div className="text-[10px] text-slate-400 font-mono">{d.docNo} · {d.categoryLabel} · v{d.versionNo} · {fmtSize(d.fileSize)} · {fmtDayS(d.createdAt)}</div>
                  </div>
                  <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full border flex-shrink-0', d.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20' : d.status === 'rejected' ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20' : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20')}>{DOC_STATUS_LABELS[d.status] || d.status}</span>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <a href={`/api/shipagency/documents/${d.id}/file`} className="flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"><Download size={11} /> İndir</a>
                    <button onClick={() => setLogDoc(d)} className="text-[11px] font-bold px-2 py-1 rounded-md border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900">Log</button>
                    {d.status === 'uploaded' && (
                      <>
                        <button onClick={async () => {
                          try { await apiRequest(`/api/shipagency/documents/${d.id}/approve`, { method: 'POST', body: JSON.stringify({ decision: 'approved' }) }); flash(`${d.docNo} onaylandı.`); await openDetail(detail.id); }
                          catch (e) { flash(e instanceof Error ? e.message : 'Onaylanamadı.', true); }
                        }} className="flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white"><Check size={11} /> Onayla</button>
                        <button onClick={() => setRejecting({ id: d.id, note: '' })} className="text-[11px] font-bold px-2 py-1 rounded-md bg-red-600 hover:bg-red-500 text-white">Reddet</button>
                      </>
                    )}
                    <label className="cursor-pointer text-[11px] font-bold px-2 py-1 rounded-md border border-blue-300 dark:border-blue-500/30 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-500/10">
                      + Versiyon
                      <input type="file" className="hidden" accept={DOC_FILE_INPUT_ACCEPT} onChange={async e => {
                        const f = e.target.files?.[0]; if (!f) return;
                        try { const r = await uploadShipDoc(`/api/shipagency/documents/${d.id}/versions`, {}, f); flash(`Yeni versiyon yüklendi: ${r.docNo || d.docNo} — onay bekliyor.`); await openDetail(detail.id); }
                        catch (err) { flash(err instanceof Error ? err.message : 'Versiyon yüklenemedi.', true); }
                      }} />
                    </label>
                  </div>
                </div>
                {rejecting?.id === d.id && (
                  <div className="flex items-center gap-2 pl-6">
                    <input value={rejecting.note} onChange={e => setRejecting({ ...rejecting, note: e.target.value })} placeholder="red gerekçesi (acenteye görünür)" className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs" />
                    <button onClick={async () => {
                      setBusy(true);
                      try { await apiRequest(`/api/shipagency/documents/${d.id}/approve`, { method: 'POST', body: JSON.stringify({ decision: 'rejected', note: rejecting.note }) }); flash(`${d.docNo} reddedildi.`); setRejecting(null); await openDetail(detail.id); }
                      catch (e) { flash(e instanceof Error ? e.message : 'Reddedilemedi.', true); }
                      finally { setBusy(false); }
                    }} className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold">Reddi Gönder</button>
                    <button onClick={() => setRejecting(null)} className="px-2 py-1.5 text-xs font-bold text-slate-500">İptal</button>
                  </div>
                )}
                {d.status === 'rejected' && <p className="text-[11px] text-red-600 pl-6">Reddedildi{d.reviewNote ? `: ${d.reviewNote}` : ''}{d.reviewedBy ? ` — ${d.reviewedBy}` : ''}</p>}
              </div>
            ))}
          </div>
        </div>
        <MessagesCard context="operation" contextId={detail.id} flash={flash} />
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Timeline</h4>
          {detail.timeline.length === 0 ? <p className="text-sm text-slate-400">Kronolojik kayıt yok.</p> : (
            <ol className="relative border-l-2 border-slate-200 dark:border-slate-800 ml-2 space-y-4">
              {detail.timeline.map((t, i) => (
                <li key={i} className="ml-4">
                  <span className="absolute -left-[9px] w-3.5 h-3.5 rounded-full bg-blue-600 ring-2 ring-white dark:ring-slate-950" />
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/20">{t.event === 'port_call' ? 'Port Call' : t.event === 'task' ? 'Görev' : t.event === 'finans' ? 'Finans' : OP_STATUS_LABELS[t.event] || t.event}</span>
                    <span className="text-xs text-slate-400">{fmtDateTime(t.createdAt)}</span>
                    <span className="text-[11px] text-slate-400">({t.actor}{t.role === 'admin' ? ' · EXIMERA' : ' · acente'})</span>
                  </div>
                  {t.note && <p className="text-sm text-slate-700 dark:text-slate-300 mt-1">{t.note}</p>}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') load(1, query); }} placeholder="Operasyon no / gemi / liman ara…" className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm" />
        </div>
        <select value={directionF} onChange={e => { setDirectionF(e.target.value); load(1, query, e.target.value); }} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm">
          <option value="">Tüm yönler</option>
          <option value="import">İthalat</option>
          <option value="export">İhracat</option>
          <option value="transit">Transit</option>
        </select>
        <button onClick={() => load(1, query)} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"><RefreshCw size={14} /></button>
      </div>
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 dark:bg-slate-900 text-left text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <tr><th className="px-4 py-3">Operasyon</th><th className="px-4 py-3">Acente</th><th className="px-4 py-3">Gemi / Liman</th><th className="px-4 py-3">ETA</th><th className="px-4 py-3">Tutar</th><th className="px-4 py-3">Durum</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-950">
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Operasyon yok — teklif seçimi (Award) yapıldığında otomatik açılır.</td></tr>}
            {rows.map(o => (
              <tr key={o.id} className="hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer" onClick={() => openDetail(o.id)}>
                <td className="px-4 py-3 font-mono font-bold text-slate-900 dark:text-slate-100">{o.opNo}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{o.agencyName || '—'}</td>
                <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{o.vesselName || '—'}<div className="text-xs text-slate-400">{o.portName || '—'}</div></td>
                <td className="px-4 py-3 text-slate-500">{fmtDay(o.eta)}</td>
                <td className="px-4 py-3 font-bold text-slate-900 dark:text-slate-100">{fmtMoney(o.awardedTotal, o.awardedCurrency)}</td>
                <td className="px-4 py-3"><span className={cn('px-2 py-0.5 rounded-full border text-[11px] font-bold whitespace-nowrap', statusTone(o.status))}>{OP_STATUS_LABELS[o.status] || o.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager page={page} totalPages={totalPages} onPage={p => load(p, query)} />
      {logDoc && <DownloadLogModal doc={logDoc} onClose={() => setLogDoc(null)} />}
    </div>
  );
}

/* ── Faaliyetler ── */
function AuditTab() {
  const [rows, setRows] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true);
    try { const r = await apiRequest('/api/shipagency/audit?limit=150'); setRows(r.entries || []); }
    catch { setRows([]); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500 dark:text-slate-400">Gemi Acentesi portalında yapılan işlemler (en yeni 150 kayıt) — acente faaliyetleri de burada görünür.</p>
        <button onClick={load} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 text-sm font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900"><RefreshCw size={14} /></button>
      </div>
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-950">
        {!loading && rows.length === 0 && <div className="px-4 py-8 text-center text-slate-400">Kayıt yok.</div>}
        {rows.map(a => (
          <div key={a.id} className="flex items-start gap-3 px-4 py-3">
            <Activity size={15} className="text-blue-500 mt-0.5 flex-shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{AUDIT_LABELS[a.action] || a.action}{a.agencyName && <span className="ml-2 text-xs font-normal text-slate-500">· {a.agencyName}</span>}</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate">{Object.entries(a.payload || {}).slice(0, 6).map(([k, v]) => `${k}=${String(v).slice(0, 40)}`).join(' · ')}</div>
            </div>
            <span className="text-xs text-slate-400 whitespace-nowrap">{fmtDateTime(a.createdAt)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
