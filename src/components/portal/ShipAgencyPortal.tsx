"use client";

/**
 * EXIMERA Ship Agency Portal — Acente yüzü (v43, S1 Paket 1)
 *
 * /gemiacentesi rotasında çalışır; birleşik giriş (/giris) ship_agency_* rollerini
 * portal-resolve ile buraya yönlenir. Oturum + passkey altyapısı paylaşıktır
 * (/api/storage/login). Veri uçları /api/shipagency/* — acente izolasyonu
 * backend'de zorlanır; EXIMERA iç notları acente yüzeyinde asla görünmez.
 * S1 kapsamı: Dashboard · RFQ Talepleri (+Teklif Hazırla/Revize) · Tekliflerim ·
 * Operasyonlarım (durum/ETA-ETD/timeline) · Şirket Profili. Port Call event'leri,
 * PDA/FDA, belge kasası ve mesajlar S1 Paket 2+ fazlarında eklenir.
 */
import { useState, useEffect, useCallback } from 'react';
import {
  Anchor, Gauge, FileText, ReceiptText, Ship as ShipIcon, Building2, LogOut, Menu, X,
  ChevronRight, Plus, Check, RefreshCw, Send, FileStack, Download, Paperclip, Calculator, Wallet, Trash2, Bell, MessageSquare, Mail,
} from 'lucide-react';
import { apiRequest, setStoredAuthToken, clearStoredAuthToken } from '../../utils/databaseState';
import { cn } from '../../utils/cn';
import { SHIP_SERVICE_LABELS } from '../../shared/shipRfqServices';
import { newShipQuotationTransport, validateShipQuotationTransport, shipTransportLabel, type ShipQuotationTransport } from '../../shared/shipQuotationTransport';
import { ShipQuotationTransportForm, ShipQuotationTransportSummary } from './ShipQuotationTransport';

interface ShipMe { user: { id: string; username: string; role: string; roleLabel: string }; internal: boolean; agencyId: string | null; agencyName?: string }
interface RfqRow { id: string; rfqNo: string; title: string; priority: string; opType: string; direction: string; currency: string; deadline: string | null; status: string; vesselName: string | null; imo: string | null; portName: string | null; portCountry: string | null; quantity: number | null; unit: string | null; eta: string | null; etd: string | null; createdAt: string; myStatus?: string; myQuote?: { id: string; status: string; total: number; currency: string } | null; agenciesCount?: number; quotesCount?: number; minTotal?: number }
interface RfqDetail {
  id: string; rfqNo: string; title: string; priority: string; opType: string; direction: string; currency: string; deadline: string | null; description: string | null; status: string;
  vessel: { name: string | null; imo: string | null; mmsi: string | null; type: string | null; flag: string | null; loa: number | null; beam: number | null; draft: number | null; gt: number | null; dwt: number | null; callSign: string | null };
  routing?: Partial<ShipQuotationTransport>;
  port: { country: string | null; name: string | null; terminal: string | null; berth: string | null; eta: string | null; etd: string | null; prevPort: string | null; nextPort: string | null };
  cargo: { description: string | null; commodity: string | null; hsCode: string | null; quantity: number | null; unit: string | null; weight: number | null; volume: number | null; packageType: string | null; dangerousGoods: boolean; imoClass: string | null; specialHandling: string | null };
  services: { serviceKey: string; description: string | null; quantity: number | null; unit: string | null; required: boolean }[];
  attachmentsNote: string | null; createdAt: string;
  myQuote?: QuoteRow | null;
  documents?: DocRow[];
}
interface QuoteRow { transportPlan?: ShipQuotationTransport | null; id: string; quoteNo: string; revision: number; status: string; currency: string; subtotal: number; taxAmount: number; extraAmount: number; total: number; validity: string | null; paymentTerms: string | null; includedServices: string | null; excludedServices: string | null; notes: string | null; createdAt?: string; updatedAt?: string; items?: QuoteItem[]; agencyName?: string; rfqNo?: string; rfqTitle?: string; vesselName?: string; portName?: string }
interface QuoteItem { serviceKey: string | null; description: string; quantity: number; unit: string | null; unitPrice: number; lineTotal: number }
interface DocRow { id: string; docNo: string; category: string; categoryLabel: string; title: string; scope: string; versionNo: number; fileName: string | null; mimeType: string | null; fileSize: number | null; sha256: string | null; status: string; ownerSide: string; validUntil: string | null; description: string | null; uploadedBy: string | null; createdAt: string; reviewNote?: string | null; reviewedBy?: string | null }
async function uploadShipDoc(url: string, fields: Record<string, string>, file: File) {
  const fd = new FormData();
  Object.entries(fields).forEach(([k, v]) => fd.set(k, v));
  fd.set('file', file);
  const res = await fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'X-WXM-Request': '1' }, body: fd });
  const body = await res.json().catch(() => ({} as Record<string, string>));
  if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
  return body as Record<string, string>;
}
const fmtSize = (n: number | null | undefined) => !n ? '—' : n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.ceil(n / 1024)} KB`;
interface OpRow { id: string; opNo: string; status: string; opType: string | null; direction: string | null; vesselName: string | null; imo: string | null; portName: string | null; portCountry: string | null; terminal: string | null; berth: string | null; cargoDesc: string | null; quantity: number | null; unit: string | null; eta: string | null; etb: string | null; etd: string | null; ata: string | null; atb: string | null; atd: string | null; awardedTotal: number | null; awardedCurrency: string | null; responsibleOfficer: string | null; agencyNotes: string | null; createdAt: string; updatedAt?: string; agencyName?: string }
interface PcEvent { event: string; eventAt: string; source: string | null; note: string | null; actor: string; role: string | null; createdAt: string }
interface PortCallBox { id: string; portCallNo: string; pilotStation: string | null; prevPort: string | null; nextPort: string | null; cargoOpType: string | null; ata: string | null; atb: string | null; atd: string | null; createdAt: string; events: PcEvent[] }
interface TaskRow { id: string; title: string; assignedRole: string; dueDate: string | null; status: string; doneAt: string | null; doneBy: string | null; createdBy: string | null; createdAt: string }
interface OpDetail extends OpRow { timeline: { event: string; note: string | null; actor: string; role: string; createdAt: string }[]; portCalls?: PortCallBox[]; tasks?: TaskRow[]; stages?: string[]; documents?: DocRow[]; docRequirements?: { category: string; categoryLabel: string; missing: boolean }[]; finance?: { pdas: Record<string, string>[]; fdas: Record<string, string>[]; payments: Record<string, string>[] } }

const RFQ_STATUS_LABELS: Record<string, string> = { draft: 'Taslak', sent: 'Gönderildi', viewed: 'Görüntülendi', in_preparation: 'Teklif Hazırlanıyor', quoted: 'Teklif Verildi', partially_quoted: 'Kısmi Teklif', expired: 'Süresi Doldu', under_evaluation: 'Değerlendiriliyor', awarded: 'Seçildi', rejected: 'Reddedildi', cancelled: 'İptal Edildi' };
const QUOTE_STATUS_LABELS: Record<string, string> = { draft: 'Taslak', submitted: 'Gönderildi', under_evaluation: 'Değerlendiriliyor', awarded: 'Kazandı', rejected: 'Kazanamadı', expired: 'Süresi Doldu' };
const OP_STATUS_LABELS: Record<string, string> = { created: 'Operasyon Oluşturuldu', agency_assigned: 'Acente Atandı', pre_arrival: 'Pre-Arrival Planlama', documents_pending: 'Belgeler Bekleniyor', pre_arrival_completed: 'Pre-Arrival Tamamlandı', arrival: 'Gemi Varışı', pilot_boarding: 'Rıhtım/Kılavuz', berthing: 'Yanaşma', cargo_started: 'Yük Operasyonu Başladı', cargo_completed: 'Yük Operasyonu Bitti', documentation_completed: 'Dokümantasyon Tamamlandı', unberthing: 'Sözme', departure: 'Gemi Ayrılışı', final_accounts: 'Final Hesaplar Bekleniyor', settlement: 'Finansal Mutabakat', closed: 'Operasyon Kapandı', cancelled: 'İptal Edildi' };
const AGENCY_OP_STATUSES = Object.keys(OP_STATUS_LABELS).filter(s => s !== 'closed' && s !== 'cancelled');
const CAN_DOCS = new Set(['ship_agency_admin', 'ship_agency_ops', 'ship_agency_docs']);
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
const CAN_FIN = new Set(['ship_agency_admin', 'ship_agency_finance']);
const FIN_STATUS_LABELS: Record<string, string> = { draft: 'Taslak', submitted: 'Onayda', approved: 'Onaylı', rejected: 'Reddedildi', verified: 'Doğrulandı', recorded: 'Kaydedildi', confirmed: 'Onaylandı' };
const PAY_METHOD_LABELS: Record<string, string> = { bank_transfer: 'Banka Transferi', cash: 'Nakit', cheque: 'Çek', other: 'Diğer' };
const FIN_CURRENCIES = ['USD', 'EUR', 'TRY', 'GBP'];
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
interface FinItemRow { pdaItemId: string | null; category: string; description: string; quantity: string; currency: string; unitPrice: string; varianceNote: string }
const emptyFinItem = (): FinItemRow => ({ pdaItemId: null, category: 'port_dues', description: '', quantity: '1', currency: 'USD', unitPrice: '', varianceNote: '' });
const finStatusChipCls = (st: string) => st === 'approved' || st === 'verified' || st === 'confirmed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : st === 'rejected' ? 'bg-red-50 text-red-700 border-red-200' : st === 'submitted' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-blue-50 text-blue-700 border-blue-200';
const finUsd = (n: number | null | undefined) => n === null || n === undefined ? '—' : `USD ${n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const finAmt = (n: number | null | undefined, cur: string | null | undefined) => n === null || n === undefined ? '—' : `${Number(n).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${cur || ''}`;
const PORT_CALL_EVENTS: [string, string][] = [
  ['nor_tendered', 'NOR Verildi'], ['nor_accepted', 'NOR Kabul'], ['pilot_on_board', 'Pilot Gemiye Geldi'],
  ['first_line', 'İlk Halat'], ['all_fast', 'Tam Bağlandı (All Fast)'], ['gangway_down', 'İskele İndi'],
  ['cargo_commenced', 'Yük Başladı'], ['cargo_completed', 'Yük Bitti'], ['last_line', 'Son Halat'],
  ['pilot_away', 'Pilot Ayrıldı'], ['sailing', 'Gemi Ayrıldı (Sailing)'],
];
const TASK_STATUS_LABELS: Record<string, string> = { open: 'Açık', done: 'Tamamlandı', cancelled: 'İptal Edildi' };
const DEFAULT_OP_STAGES = ['created', 'agency_assigned', 'pre_arrival', 'documents_pending', 'pre_arrival_completed', 'arrival', 'pilot_boarding', 'berthing', 'cargo_started', 'cargo_completed', 'documentation_completed', 'unberthing', 'departure', 'final_accounts', 'settlement', 'closed'];
const opStagesFor = (opType: string | null) => opType === 'vessel_husbandry' ? DEFAULT_OP_STAGES.filter(x => x !== 'cargo_started' && x !== 'cargo_completed') : DEFAULT_OP_STAGES;
const MY_STATUS_LABELS: Record<string, string> = { sent: 'Yeni', viewed: 'Görüntülendi', in_preparation: 'Hazırlanıyor', quoted: 'Teklif Verildi', awarded: 'Kazandınız', declined: 'Vazgeçtiniz' };
const SERVICE_LABELS = SHIP_SERVICE_LABELS;
const CAN_QUOTE = new Set(['ship_agency_admin', 'ship_agency_ops', 'ship_agency_pricing']);
const CAN_OPS = new Set(['ship_agency_admin', 'ship_agency_ops']);

function fmtDay(iso: string | null | undefined) { try { return iso ? new Date(iso).toLocaleDateString('tr-TR') : '—'; } catch { return '—'; } }
function fmtDateTime(iso: string | null | undefined) { try { return iso ? new Date(iso).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' }) : '—'; } catch { return '—'; } }
function fmtMoney(n: number | null | undefined, cur: string | null | undefined) {
  const v = Number(n ?? 0);
  return `${v.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${cur || ''}`.trim();
}
function statusTone(status: string): string {
  if (['awarded', 'closed', 'cargo_completed', 'departure'].includes(status)) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (['cancelled', 'rejected'].includes(status)) return 'bg-red-50 text-red-700 border-red-200';
  if (['sent', 'viewed', 'draft'].includes(status)) return 'bg-blue-50 text-blue-700 border-blue-200';
  return 'bg-amber-50 text-amber-700 border-amber-200';
}

export function ShipAgencyPortal() {
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [me, setMe] = useState<ShipMe | null>(null);
  const [activeNav, setActiveNav] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [flashMsg, setFlashMsg] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);

  const flash = useCallback((m: string, err = false) => {
    setFlashMsg(err ? `⚠ ${m}` : m);
    setTimeout(() => setFlashMsg(''), 4000);
  }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = 'SHIP AGENCY PORTAL — EXIMERA SUPPLY CHAIN';
    let meta = document.head.querySelector('meta[name="robots"]');
    if (!meta) { meta = document.createElement('meta'); meta.setAttribute('name', 'robots'); document.head.appendChild(meta); }
    meta.setAttribute('content', 'noindex, nofollow');
    return () => { meta!.setAttribute('content', 'index, follow'); };
  }, []);

  const loadMe = useCallback(async (): Promise<boolean> => {
    try { const data = await apiRequest('/api/shipagency/me'); setMe(data); setAuthed(true); return true; }
    catch { setAuthed(false); setMe(null); return false; }
  }, []);

  useEffect(() => { (async () => { try { await loadMe(); } finally { setChecking(false); } })(); }, [loadMe]);

  const handleLogin = async (e: React.FormEvent, username: string, password: string, setLoginError: (m: string) => void, setLoginBusy: (b: boolean) => void) => {
    e.preventDefault();
    setLoginError('');
    if (!username.trim() || !password) { setLoginError('Kullanıcı adı ve parola girin.'); return; }
    setLoginBusy(true);
    try {
      const loginData = await apiRequest('/api/storage/login', { method: 'POST', body: JSON.stringify({ username: username.trim(), password }) });
      if (loginData?.passkeyRequired && loginData.challengeId && loginData.options) {
        const { startAuthentication } = await import('@simplewebauthn/browser');
        const assertion = await startAuthentication({ optionsJSON: loginData.options });
        const verifyData = await apiRequest('/api/storage/passkey/portal-verify', { method: 'POST', body: JSON.stringify({ challengeId: loginData.challengeId, assertion }) });
        if (typeof verifyData?.token === 'string') setStoredAuthToken(verifyData.token);
      } else if (typeof loginData?.token === 'string') {
        setStoredAuthToken(loginData.token);
      }
      const ok = await loadMe();
      if (!ok) setLoginError('Portal oturumu kurulamadı — bu hesap Gemi Acentesi Portalı kullanıcısı olmayabilir.');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Giriş başarısız.');
    } finally { setLoginBusy(false); }
  };

  const handleLogout = async () => {
    try { await apiRequest('/api/storage/logout', { method: 'POST' }); } catch { /* ignore */ }
    clearStoredAuthToken();
    window.location.assign('/giris');
  };

  if (checking) {
    return <div className="min-h-screen bg-slate-950 flex items-center justify-center"><div className="text-slate-400 text-sm font-mono">EXIMERA SUPPLY CHAIN — SHIP AGENCY PORTAL</div></div>;
  }

  if (authed && me?.internal) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-slate-800 bg-slate-900/70 p-6 text-center space-y-3">
          <Anchor className="mx-auto text-blue-400" size={32} />
          <h1 className="text-lg font-extrabold text-white">EXIMERA İç Birimi</h1>
          <p className="text-sm text-slate-400">Gemi Acentesi yönetimi admin panelindeki <b className="text-slate-200">Gemi Acentesi</b> modülünden yapılır. Acente portalına acente kullanıcılarıyla giriş yapılır.</p>
          <button onClick={handleLogout} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold">Çıkış</button>
        </div>
      </div>
    );
  }

  if (!authed || !me) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  const canQuote = CAN_QUOTE.has(me.user.role);
  const canOps = CAN_OPS.has(me.user.role);
  const canDocs = CAN_DOCS.has(me.user.role);
  const canFin = CAN_FIN.has(me.user.role);
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Gauge },
    { id: 'rfqs', label: 'RFQ Talepleri', icon: FileText },
    { id: 'quotes', label: 'Tekliflerim', icon: ReceiptText },
    { id: 'operations', label: 'Operasyonlarım', icon: ShipIcon },
    { id: 'pdafda', label: 'PDA/FDA', icon: Calculator },
    { id: 'finance', label: 'Ödemelerim', icon: Wallet },
    { id: 'documents', label: 'Belgelerim', icon: FileStack },
    { id: 'profile', label: 'Şirket Profili', icon: Building2 },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex">
      <aside className={cn('fixed lg:static inset-y-0 left-0 z-40 w-64 bg-[#0B1F3A] border-r border-white/5 flex flex-col transition-transform', sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0')}>
        <div className="h-16 flex items-center gap-2.5 px-5 border-b border-white/5">
          <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white"><Anchor size={18} /></div>
          <div className="leading-tight">
            <div className="text-white text-sm font-bold tracking-wide">EXIMERA</div>
            <div className="text-[10px] text-blue-400 font-mono tracking-[0.15em] uppercase">Ship Agency Portal</div>
          </div>
          <button className="ml-auto lg:hidden text-slate-500" onClick={() => setSidebarOpen(false)} aria-label="Menüyü kapat"><X size={18} /></button>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(item => {
            const Icon = item.icon;
            return (
              <button key={item.id} onClick={() => { setActiveNav(item.id); setSidebarOpen(false); }}
                className={cn('w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors', activeNav === item.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white hover:bg-white/5')}>
                <Icon size={16} /> {item.label}
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-white/5">
          <button onClick={handleLogout} className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-400 hover:text-red-400 hover:bg-white/5 transition-colors"><LogOut size={16} /> Çıkış Yap</button>
        </div>
      </aside>

      {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center gap-3 px-4 lg:px-6 sticky top-0 z-20">
          <button className="lg:hidden text-slate-700" onClick={() => setSidebarOpen(true)} aria-label="Menüyü aç"><Menu size={20} /></button>
          <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <Anchor size={16} className="text-blue-600" />
            <span className="hidden sm:inline">EXIMERA SHIP AGENCY — {me.agencyName}</span>
            <span className="sm:hidden">Ship Agency</span>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold text-slate-800">{me.user.username}</div>
              <div className="text-[11px] text-slate-500">{me.user.roleLabel}</div>
            </div>
            <PortalNotificationsBell onOpen={() => setNotifOpen(true)} />
            <div className="w-9 h-9 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center uppercase">{me.user.username.slice(0, 2)}</div>
          </div>
        </header>
        {notifOpen && <PortalNotificationsPanel onClose={() => setNotifOpen(false)} flash={flash} />}

        <main className="flex-1 p-4 lg:p-6 max-w-[1200px] w-full mx-auto">
          {flashMsg && <div className="mb-4 text-sm text-blue-800 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2">{flashMsg}</div>}
          {activeNav === 'dashboard' && <AgencyDashboard canQuote={canQuote} onGo={setActiveNav} />}
          {activeNav === 'rfqs' && <MyRfqs canQuote={canQuote} flash={flash} onChanged={() => {}} />}
          {activeNav === 'quotes' && <MyQuotes flash={flash} />}
          {activeNav === 'operations' && <MyOperations canOps={canOps} canDocs={canDocs} flash={flash} />}
          {activeNav === 'pdafda' && <PdaFdaScreen canFin={canFin} flash={flash} />}
          {activeNav === 'finance' && <MyFinanceScreen canFin={canFin} flash={flash} />}
          {activeNav === 'documents' && <MyDocuments canDocs={canDocs} flash={flash} />}
          {activeNav === 'profile' && <ProfileScreen />}
        </main>
      </div>
    </div>
  );
}

/* ── Giriş ekranı ── */
function LoginScreen({ onLogin }: { onLogin: (e: React.FormEvent, u: string, p: string, setErr: (m: string) => void, setBusy: (b: boolean) => void) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute left-1/2 -translate-x-1/2 top-0 w-[700px] h-[350px] rounded-full blur-[120px] pointer-events-none" style={{ background: 'rgba(31,94,255,0.12)' }} />
      <div className="relative w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold tracking-[0.2em] uppercase mb-4">
            <Anchor size={16} /> EXIMERA SUPPLY CHAIN
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Gemi Acentesi Portalı</h1>
          <p className="text-sm text-slate-400 mt-2">RFQ · Teklif · Operasyon — tek merkezden yönetilir.</p>
        </div>
        <form onSubmit={e => onLogin(e, username, password, setLoginError, setLoginBusy)} className="rounded-2xl border border-slate-800 bg-slate-900/70 backdrop-blur p-6 space-y-4">
          {loginError && <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{loginError}</div>}
          <label className="block"><span className="block text-xs font-bold text-slate-400 mb-1">Kullanıcı Adı</span>
            <input value={username} onChange={e => setUsername(e.target.value)} autoFocus className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
          <label className="block"><span className="block text-xs font-bold text-slate-400 mb-1">Parola</span>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
          <button type="submit" disabled={loginBusy} className="w-full px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-60">{loginBusy ? 'Giriş yapılıyor…' : 'Giriş Yap'}</button>
          <p className="text-xs text-slate-500 text-center">Hesabınız yok mu? EXIMERA iç birimi acente kaydınızı açar. Passkey kayıtlı hesaplarda güvenlik anahtarı doğrulaması istenir.</p>
        </form>
      </div>
    </div>
  );
}

/* ── Dashboard ── */
function AgencyDashboard({ canQuote, onGo }: { canQuote: boolean; onGo: (nav: string) => void }) {
  const [data, setData] = useState<{ stats: Record<string, number>; upcoming: Record<string, unknown>[]; recentRfqs: Record<string, unknown>[] } | null>(null);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try { setData(await apiRequest('/api/shipagency/dashboard')); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Dashboard alınamadı.'); }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (error) return <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>;
  if (!data) return <p className="text-sm text-slate-400">Yükleniyor…</p>;
  const s = data.stats;
  const cards: [string, number | string, string][] = [
    ['Yeni RFQ', s.rfqsNew ?? 0, 'text-blue-600'],
    ['Teklif Bekleyen', s.rfqsAwaiting ?? 0, 'text-amber-600'],
    ['Gönderilen Teklif', s.quotesSubmitted ?? 0, 'text-slate-700'],
    ['Kazanılan Teklif', s.quotesAwarded ?? 0, 'text-emerald-600'],
    ['Aktif Operasyon', s.opsActive ?? 0, 'text-sky-600'],
    ['Geciken Operasyon', s.opsLate ?? 0, 'text-red-600'],
    ['Bekleyen Belgeler', s.docsMissing ?? 0, s.docsMissing ? 'text-red-600' : 'text-slate-400'],
    ['Taslak/Red PDA', s.pdasAwaiting ?? 0, s.pdasAwaiting ? 'text-amber-600' : 'text-slate-400'],
    ['Taslak/Red FDA', s.fdasAwaiting ?? 0, s.fdasAwaiting ? 'text-amber-600' : 'text-slate-400'],
  ];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">Acente Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">Kendi şirket verileriniz — başka acentelerin kayıtları görünmez.</p>
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map(([label, value, tone]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</div>
            <div className={cn('mt-1 text-3xl font-extrabold', tone)}>{value}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Yaklaşan ETA</h2>
            <button onClick={() => onGo('operations')} className="text-xs font-bold text-blue-600 hover:text-blue-700">Operasyonlarım →</button>
          </div>
          {data.upcoming.length === 0 ? <p className="px-5 py-6 text-sm text-slate-400">Aktif operasyon yok.</p> : (
            <ul className="divide-y divide-slate-100">
              {data.upcoming.map((o, i) => (
                <li key={i} className="px-5 py-3 flex items-center gap-3">
                  <ShipIcon size={15} className="text-slate-400" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-slate-900">{String(o.op_no)}</div>
                    <div className="text-xs text-slate-500">{String(o.vessel_name || '—')} · {String(o.port_name || '—')}</div>
                  </div>
                  <span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', statusTone(String(o.status)))}>{OP_STATUS_LABELS[String(o.status)] || String(o.status)}</span>
                  <span className="text-xs text-slate-500">ETA {fmtDay(String(o.eta || ''))}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Son RFQ Talepleri</h2>
            <button onClick={() => onGo('rfqs')} className="text-xs font-bold text-blue-600 hover:text-blue-700">RFQ Talepleri →</button>
          </div>
          {data.recentRfqs.length === 0 ? <p className="px-5 py-6 text-sm text-slate-400">Henüz size gönderilen talep yok.</p> : (
            <ul className="divide-y divide-slate-100">
              {data.recentRfqs.map((r, i) => (
                <li key={i} className="px-5 py-3 flex items-center gap-3">
                  <FileText size={15} className="text-slate-400" />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-slate-900">{String(r.rfq_no)}</div>
                    <div className="text-xs text-slate-500">{String(r.title || '')}</div>
                  </div>
                  {canQuote && <span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', MY_STATUS_LABELS[String(r.my_status)] ? statusTone(String(r.my_status) === 'sent' ? 'sent' : 'in_preparation') : '')}>{MY_STATUS_LABELS[String(r.my_status)] || String(r.status)}</span>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── RFQ Talepleri + Teklif Hazırla ── */
function MyRfqs({ canQuote, flash, onChanged }: { canQuote: boolean; flash: (m: string, err?: boolean) => void; onChanged: () => void }) {
  const [rows, setRows] = useState<RfqRow[] | null>(null);
  const [listQ, setListQ] = useState('');
  const [detail, setDetail] = useState<RfqDetail | null>(null);
  const [detailBusy, setDetailBusy] = useState(false);
  const [quoteFormOpen, setQuoteFormOpen] = useState(false);
  const [form, setForm] = useState<{ items: { serviceKey: string; description: string; quantity: string; unit: string; unitPrice: string }[]; taxAmount: string; extraAmount: string; currency: string; validity: string; paymentTerms: string; includedServices: string; excludedServices: string; notes: string }>({
    items: [{ serviceKey: 'port_agency', description: '', quantity: '1', unit: '', unitPrice: '' }], taxAmount: '', extraAmount: '', currency: 'USD', validity: '', paymentTerms: '', includedServices: '', excludedServices: '', notes: '',
  });
  const [transportPlan, setTransportPlan] = useState(newShipQuotationTransport);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const sp = new URLSearchParams({ page: '1', pageSize: '20' });
      if (listQ.trim()) sp.set('q', listQ.trim());
      const r = await apiRequest('/api/shipagency/rfqs?' + sp.toString());
      setRows(r.rfqs || []);
    } catch { setRows([]); }
  }, [listQ]);
  useEffect(() => { const t = setTimeout(() => { void load(); }, listQ ? 300 : 0); return () => clearTimeout(t); }, [listQ]);

  const openDetail = async (id: string) => {
    setDetailBusy(true);
    try { const r = await apiRequest(`/api/shipagency/rfqs/${id}`); setDetail(r); setQuoteFormOpen(false); }
    catch (e) { flash(e instanceof Error ? e.message : 'Talep açılamadı.', true); }
    finally { setDetailBusy(false); }
  };

  const fillFromQuote = (q: QuoteRow | null) => {
    // The RFQ's three shared fields are defaults, not a mutable shared booking.
    setTransportPlan(q?.transportPlan ? { ...q.transportPlan } : {
      ...newShipQuotationTransport(), loadingCountry: detail?.routing?.loadingCountry || '',
      incoterm: detail?.routing?.incoterm || '', loadingAddress: detail?.routing?.loadingAddress || '',
    });
    if (q?.items?.length) {
      setForm({ items: q.items.map(it => ({ serviceKey: it.serviceKey || 'other', description: it.description, quantity: String(it.quantity), unit: it.unit || '', unitPrice: String(it.unitPrice) })), taxAmount: String(q.taxAmount || ''), extraAmount: String(q.extraAmount || ''), currency: q.currency, validity: q.validity || '', paymentTerms: q.paymentTerms || '', includedServices: q.includedServices || '', excludedServices: q.excludedServices || '', notes: q.notes || '' });
    } else {
      setForm({ items: [{ serviceKey: detail?.services[0]?.serviceKey || 'port_agency', description: '', quantity: '1', unit: '', unitPrice: '' }], taxAmount: '', extraAmount: '', currency: detail?.currency || 'USD', validity: '', paymentTerms: '', includedServices: '', excludedServices: '', notes: '' });
    }
  };

  const startQuote = (revision = false) => {
    fillFromQuote(detail?.myQuote || null);
    if (revision && detail?.myQuote) {
      // revizyon: eski teklifin kalemleriyle YENİ taslak (eski silinmez)
      void (async () => {
        setBusy(true);
        try {
          const r = await apiRequest(`/api/shipagency/quotations/${detail.myQuote!.id}/revise`, { method: 'POST', body: JSON.stringify({}) });
          flash(`Revizyon taslağı açıldı (rev ${r.revision}).`);
          await openDetail(detail.id);
          await load(); onChanged();
          setQuoteFormOpen(true);
        } catch (e) { flash(e instanceof Error ? e.message : 'Revizyon açılamadı.', true); }
        finally { setBusy(false); }
      })();
    } else {
      setQuoteFormOpen(true);
    }
  };

  const saveQuote = async (submit: boolean) => {
    if (!detail) return;
    const items = form.items.filter(it => it.description.trim()).map(it => ({ serviceKey: it.serviceKey, description: it.description.trim(), quantity: Number(it.quantity) || 1, unit: it.unit || undefined, unitPrice: Number(it.unitPrice) || 0 }));
    if (submit && items.length === 0) { flash('En az bir teklif kalemi girin.', true); return; }
    setBusy(true);
    try {
      const validatedTransport = validateShipQuotationTransport(transportPlan);
      if (detail.myQuote && detail.myQuote.status === 'draft') {
        await apiRequest(`/api/shipagency/quotations/${detail.myQuote.id}`, { method: 'PATCH', body: JSON.stringify({ ...form, items, transportPlan: validatedTransport }) });
        if (submit) await apiRequest(`/api/shipagency/quotations/${detail.myQuote.id}/submit`, { method: 'POST', body: JSON.stringify({}) });
        flash(submit ? 'Teklif gönderildi — EXIMERA değerlendirmeye aldı.' : 'Taslak güncellendi.');
      } else {
        const r = await apiRequest('/api/shipagency/quotations', { method: 'POST', body: JSON.stringify({ rfqId: detail.id, ...form, items, transportPlan: validatedTransport, status: submit ? 'submitted' : 'draft' }) });
        flash(submit ? `Teklif gönderildi: ${r.quoteNo}` : `Taslak kaydedildi: ${r.quoteNo}`);
      }
      setQuoteFormOpen(false);
      await openDetail(detail.id);
      await load(); onChanged();
    } catch (e) { flash(e instanceof Error ? e.message : 'Teklif kaydedilemedi.', true); }
    finally { setBusy(false); }
  };

  const subtotal = form.items.reduce((acc, it) => acc + (Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), 0);
  const grand = subtotal + (Number(form.taxAmount) || 0) + (Number(form.extraAmount) || 0);

  if (detail) {
    const q = detail.myQuote;
    return (
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <button onClick={() => setDetail(null)} className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">← Geri</button>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">{detail.rfqNo}</h1>
          <span className={cn('text-xs font-bold px-2.5 py-1 rounded-full border', statusTone(detail.status))}>{RFQ_STATUS_LABELS[detail.status] || detail.status}</span>
        </div>
        {detailBusy && <p className="text-sm text-slate-500">Yükleniyor…</p>}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">{detail.title}</h2>
          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-8 gap-y-3 text-sm">
            <div><dt className="text-slate-500">Operasyon Tipi</dt><dd className="font-semibold text-slate-900">{detail.opType || '—'}</dd></div>
            <div><dt className="text-slate-500">Yön</dt><dd className="font-semibold text-slate-900">{detail.direction === 'import' ? 'İthalat' : detail.direction === 'transit' ? 'Transit' : 'İhracat'}</dd></div>
            <div><dt className="text-slate-500">Son Teklif</dt><dd className="font-semibold text-slate-900">{fmtDay(detail.deadline)}</dd></div>
            <div><dt className="text-slate-500">Para Birimi</dt><dd className="font-semibold text-slate-900">{detail.currency}</dd></div>
            <div className="sm:col-span-2"><dt className="text-slate-500">EXIMERA Talep Bilgileri — Yükleme Ülkesi / Teslim Şekli / Yükleme Adresi</dt><dd className="font-semibold text-slate-900 whitespace-pre-wrap break-words">{detail.routing?.loadingCountry ? shipTransportLabel('loadingCountry', detail.routing.loadingCountry) : '—'} / {detail.routing?.incoterm || '—'} / {detail.routing?.loadingAddress || '—'}</dd></div>
            <div><dt className="text-slate-500">Gemi</dt><dd className="font-semibold text-slate-900">{detail.vessel.name || '—'} {detail.vessel.imo ? `(IMO ${detail.vessel.imo})` : ''}</dd></div>
            <div><dt className="text-slate-500">Tip/Bayrak</dt><dd className="font-semibold text-slate-900">{detail.vessel.type || '—'} / {detail.vessel.flag || '—'}</dd></div>
            <div><dt className="text-slate-500">LOA / Beam / Draft</dt><dd className="font-semibold text-slate-900">{detail.vessel.loa ?? '—'} / {detail.vessel.beam ?? '—'} / {detail.vessel.draft ?? '—'}</dd></div>
            <div><dt className="text-slate-500">GT / DWT</dt><dd className="font-semibold text-slate-900">{detail.vessel.gt ?? '—'} / {detail.vessel.dwt ?? '—'}</dd></div>
            <div><dt className="text-slate-500">Liman</dt><dd className="font-semibold text-slate-900">{detail.port.name || '—'}, {detail.port.country || '—'}</dd></div>
            <div><dt className="text-slate-500">Terminal / Berth</dt><dd className="font-semibold text-slate-900">{detail.port.terminal || '—'} / {detail.port.berth || '—'}</dd></div>
            <div><dt className="text-slate-500">ETA / ETD</dt><dd className="font-semibold text-slate-900">{detail.port.eta || '—'} / {detail.port.etd || '—'}</dd></div>
            <div><dt className="text-slate-500">Önceki/Sonraki Liman</dt><dd className="font-semibold text-slate-900">{detail.port.prevPort || '—'} → {detail.port.nextPort || '—'}</dd></div>
            <div><dt className="text-slate-500">Yük</dt><dd className="font-semibold text-slate-900">{detail.cargo.description || '—'}</dd></div>
            <div><dt className="text-slate-500">Miktar</dt><dd className="font-semibold text-slate-900">{detail.cargo.quantity ?? '—'} {detail.cargo.unit || ''}</dd></div>
            <div><dt className="text-slate-500">Tehlikeli Yük</dt><dd className="font-semibold text-slate-900">{detail.cargo.dangerousGoods ? `Evet (IMO ${detail.cargo.imoClass || '?'})` : 'Hayır'}</dd></div>
          </dl>
          {detail.description && <p className="text-sm text-slate-600 whitespace-pre-wrap"><span className="font-bold">EXIMERA açıklaması:</span> {detail.description}</p>}
          {detail.attachmentsNote && <p className="text-xs text-slate-500"><span className="font-bold">Ekler:</span> {detail.attachmentsNote}</p>}
          {(detail.documents || []).length > 0 && (
            <div className="rounded-xl border border-teal-200 bg-teal-50/40 overflow-hidden">
              <div className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-teal-700">RFQ Belgeleri ({(detail.documents || []).length})</div>
              <div className="divide-y divide-slate-100 bg-white">
                {(detail.documents || []).map(d => (
                  <div key={d.id} className="flex items-center gap-3 px-4 py-2">
                    <Paperclip size={14} className="text-slate-400 flex-shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-slate-900 truncate">{d.title}</div>
                      <div className="text-[10px] text-slate-400">{d.categoryLabel} · v{d.versionNo} · {fmtSize(d.fileSize)} · {DOC_STATUS_LABELS[d.status] || d.status}</div>
                    </div>
                    <a href={`/api/shipagency/documents/${d.id}/file`} className="flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded-md border border-slate-300 text-slate-600 hover:bg-slate-50"><Download size={11} /> İndir</a>
                  </div>
                ))}
              </div>
            </div>
          )}
          <PortalMessagesCard context="rfq" contextId={detail.id} flash={flash} />
          <div className="rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead><tr className="bg-slate-50 text-left text-xs font-bold uppercase tracking-wider text-slate-500"><th className="px-4 py-2">Hizmet</th><th className="px-4 py-2">Açıklama</th><th className="px-4 py-2">Miktar</th><th className="px-4 py-2">Zorunlu</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {detail.services.length === 0 ? <tr><td colSpan={4} className="px-4 py-3 text-slate-400">Talep edilen hizmet listesi girilmemiş.</td></tr> :
                  detail.services.map((sv, i) => (
                    <tr key={i}><td className="px-4 py-2 font-semibold text-slate-900">{SERVICE_LABELS[sv.serviceKey] || sv.serviceKey}</td><td className="px-4 py-2 text-slate-600">{sv.description || '—'}</td><td className="px-4 py-2 text-slate-600">{sv.quantity ?? '—'} {sv.unit || ''}</td><td className="px-4 py-2">{sv.required ? <Check size={14} className="text-emerald-600" /> : <span className="text-slate-400 text-xs">opsiyonel</span>}</td></tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>

        {q && <div className="rounded-lg border border-slate-200 p-3"><h4 className="mb-2 text-xs font-bold text-slate-700">Teklifinizdeki Gemi ve Liman Planı</h4><ShipQuotationTransportSummary value={q.transportPlan} /></div>}
        {canQuote && !['awarded', 'cancelled', 'rejected', 'expired'].includes(detail.status) && (
          <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Teklifim</h2>
              {q?.status === 'draft' && <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">TASLAK — henüz gönderilmedi</span>}
              {q && q.status !== 'draft' && <span className={cn('text-xs font-bold px-2.5 py-1 rounded-full border', statusTone(q.status))}>{QUOTE_STATUS_LABELS[q.status] || q.status} · rev {q.revision}</span>}
              <div className="flex gap-2">
                {(!q || q.status === 'draft') && (
                  <button onClick={() => { fillFromQuote(q || null); setQuoteFormOpen(o => !o); }} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1">
                    <Plus size={14} /> {q?.status === 'draft' ? 'Taslağı Düzenle' : 'Teklif Hazırla'}
                  </button>
                )}
                {q?.status === 'submitted' && (
                  <button disabled={busy} onClick={() => startQuote(true)} className="px-3 py-1.5 rounded-lg border border-blue-300 text-blue-700 hover:bg-white text-xs font-bold flex items-center gap-1">
                    <RefreshCw size={14} /> Revize Et
                  </button>
                )}
              </div>
            </div>
            {q && q.status !== 'draft' && (
              <div className="text-sm text-slate-700">
                Gönderilen: <b>{fmtMoney(q.total, q.currency)}</b> · Geçerlilik: {q.validity || '—'} · Ödeme: {q.paymentTerms || '—'}
              </div>
            )}
            {quoteFormOpen && (
              <div className="mt-3 space-y-3">
                <ShipQuotationTransportForm value={transportPlan} onChange={setTransportPlan} disabled={busy} />
                {form.items.map((it, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200 bg-white p-3 grid grid-cols-2 sm:grid-cols-6 gap-2 items-end">
                    <label className="text-[11px] text-slate-500 col-span-2">Hizmet
                      <select value={it.serviceKey} onChange={e => { const items = [...form.items]; items[idx].serviceKey = e.target.value; setForm({ ...form, items }); }} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5">
                        {Object.entries(SERVICE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select></label>
                    <label className="text-[11px] text-slate-500 col-span-2">Açıklama
                      <input value={it.description} onChange={e => { const items = [...form.items]; items[idx].description = e.target.value; setForm({ ...form, items }); }} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5" placeholder="hizmet detayı" /></label>
                    <label className="text-[11px] text-slate-500">Miktar
                      <input type="number" min="0" step="any" value={it.quantity} onChange={e => { const items = [...form.items]; items[idx].quantity = e.target.value; setForm({ ...form, items }); }} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5" /></label>
                    <label className="text-[11px] text-slate-500">Birim
                      <input value={it.unit} onChange={e => { const items = [...form.items]; items[idx].unit = e.target.value; setForm({ ...form, items }); }} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5" placeholder="adet/saat/gün" /></label>
                    <label className="text-[11px] text-slate-500">Birim Fiyat
                      <input type="number" min="0" step="any" value={it.unitPrice} onChange={e => { const items = [...form.items]; items[idx].unitPrice = e.target.value; setForm({ ...form, items }); }} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5" /></label>
                    <div className="text-[11px] text-slate-500 col-span-2">Kalem Toplamı: <b className="text-slate-800">{fmtMoney((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), form.currency)}</b></div>
                    {form.items.length > 1 && <button onClick={() => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) })} className="text-[11px] font-bold text-red-600 hover:underline justify-self-end">Kalemi Sil</button>}
                  </div>
                ))}
                <button onClick={() => setForm({ ...form, items: [...form.items, { serviceKey: 'other', description: '', quantity: '1', unit: '', unitPrice: '' }] })} className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"><Plus size={13} /> Kalem Ekle</button>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <label className="text-[11px] text-slate-500">Vergi<input type="number" min="0" step="any" value={form.taxAmount} onChange={e => setForm({ ...form, taxAmount: e.target.value })} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5" /></label>
                  <label className="text-[11px] text-slate-500">Ek Masraf<input type="number" min="0" step="any" value={form.extraAmount} onChange={e => setForm({ ...form, extraAmount: e.target.value })} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5" /></label>
                  <label className="text-[11px] text-slate-500">Geçerlilik<input value={form.validity} onChange={e => setForm({ ...form, validity: e.target.value })} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5" placeholder="2026-02-28" /></label>
                  <label className="text-[11px] text-slate-500">Para Birimi<select value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5"><option>USD</option><option>EUR</option><option>TRY</option></select></label>
                  <label className="text-[11px] text-slate-500 col-span-2 sm:col-span-4">Ödeme Koşulları<input value={form.paymentTerms} onChange={e => setForm({ ...form, paymentTerms: e.target.value })} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5" placeholder="%50 avans / %50 teslimde" /></label>
                  <label className="text-[11px] text-slate-500 col-span-2">Dahil Olan Hizmetler<textarea value={form.includedServices} onChange={e => setForm({ ...form, includedServices: e.target.value })} rows={2} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5" /></label>
                  <label className="text-[11px] text-slate-500 col-span-2">Hariç Tutulan Hizmetler<textarea value={form.excludedServices} onChange={e => setForm({ ...form, excludedServices: e.target.value })} rows={2} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5" /></label>
                  <label className="text-[11px] text-slate-500 col-span-2 sm:col-span-4">Açıklama<textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} className="w-full px-2 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5" /></label>
                </div>
                <div className="flex items-center justify-between">
                  <div className="text-sm font-bold text-slate-900">Ara Toplam {fmtMoney(subtotal, form.currency)} · Genel Toplam <span className="text-blue-700">{fmtMoney(grand, form.currency)}</span></div>
                  <div className="flex gap-2">
                    <button onClick={() => setQuoteFormOpen(false)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 text-xs font-bold">Vazgeç</button>
                    {!q || q.status === 'draft' ? (
                      <>
                        <button disabled={busy} onClick={() => saveQuote(false)} className="px-3 py-1.5 rounded-lg border border-blue-300 text-blue-700 hover:bg-white text-xs font-bold disabled:opacity-50">Taslak Kaydet</button>
                        <button disabled={busy} onClick={() => saveQuote(true)} className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50 flex items-center gap-1"><Send size={13} /> {busy ? 'Gönderiliyor…' : 'Teklifi Gönder'}</button>
                      </>
                    ) : (
                      <button disabled={busy} onClick={() => saveQuote(false)} className="px-3 py-1.5 rounded-lg border border-blue-300 text-blue-700 hover:bg-white text-xs font-bold disabled:opacity-50">Taslağı Kaydet</button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
        {!canQuote && <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-500">Teklif hazırlama rolünüzde değil — görüşmek için acente yöneticinizle iletişime geçin.</div>}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">RFQ Talepleri</h1>
        <p className="mt-1 text-sm text-slate-500">EXIMERA'nın size gönderdiği fiyat talepleri — detaya girip teklif hazırlayın.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input value={listQ} onChange={e => setListQ(e.target.value)} placeholder="Talep no / gemi / liman ara…" className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {rows === null ? <p className="px-5 py-8 text-center text-sm text-slate-400">Yükleniyor…</p> : rows.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-400">Henüz size gönderilen fiyat talebi yok — EXIMERA talep gönderdikçe burada görünür.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="bg-slate-50 text-left text-xs font-bold uppercase tracking-wider text-slate-500"><th className="px-5 py-3">Talep</th><th className="px-5 py-3">Gemi / Liman</th><th className="px-5 py-3">Miktar</th><th className="px-5 py-3">Son Tarih</th><th className="px-5 py-3">Durumum</th><th className="px-5 py-3"></th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(r => (
                  <tr key={r.id} className="bg-white hover:bg-slate-50 cursor-pointer" onClick={() => openDetail(r.id)}>
                    <td className="px-5 py-3"><div className="font-mono font-bold text-slate-900">{r.rfqNo}</div><div className="text-xs text-slate-500">{r.title}</div></td>
                    <td className="px-5 py-3 text-slate-600">{r.vesselName || '—'}<div className="text-xs text-slate-400">{r.portName || '—'}, {r.portCountry || ''}</div></td>
                    <td className="px-5 py-3 text-slate-600">{r.quantity ?? '—'} {r.unit || ''}</td>
                    <td className="px-5 py-3 text-slate-500">{fmtDay(r.deadline)}</td>
                    <td className="px-5 py-3"><span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', statusTone(r.myStatus === 'sent' ? 'sent' : r.myStatus === 'quoted' ? 'cargo_completed' : r.myStatus === 'awarded' ? 'awarded' : r.status))}>{MY_STATUS_LABELS[r.myStatus || ''] || RFQ_STATUS_LABELS[r.status] || r.status}</span></td>
                    <td className="px-5 py-3 text-right"><ChevronRight size={16} className="inline text-slate-400" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Tekliflerim ── */
function MyQuotes({ flash }: { flash: (m: string, err?: boolean) => void }) {
  const [rows, setRows] = useState<QuoteRow[] | null>(null);
  const load = useCallback(async () => {
    try { const r = await apiRequest('/api/shipagency/quotations?page=1&pageSize=30'); setRows(r.quotations || []); }
    catch (e) { flash(e instanceof Error ? e.message : 'Teklifler alınamadı.', true); setRows([]); }
  }, [flash]);
  useEffect(() => { load(); }, [load]);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">Tekliflerim</h1>
        <p className="mt-1 text-sm text-slate-500">Gönderdiğiniz teklifler ve durumları — kalemler RFQ detayından görüntülenir.</p>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {rows === null ? <p className="px-5 py-8 text-center text-sm text-slate-400">Yükleniyor…</p> : rows.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-400">Henüz teklif vermediniz — RFQ Talepleri'nden başlayın.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="bg-slate-50 text-left text-xs font-bold uppercase tracking-wider text-slate-500"><th className="px-5 py-3">Teklif</th><th className="px-5 py-3">RFQ</th><th className="px-5 py-3">Toplam</th><th className="px-5 py-3">Rev</th><th className="px-5 py-3">Durum</th><th className="px-5 py-3">Güncelleme</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(r => (
                  <tr key={r.id} className="bg-white hover:bg-slate-50">
                    <td className="px-5 py-3 font-mono font-bold text-slate-900">{r.quoteNo}</td>
                    <td className="px-5 py-3 text-slate-600">{r.rfqNo || '—'}<div className="text-xs text-slate-400">{r.rfqTitle || ''}</div></td>
                    <td className="px-5 py-3 font-bold text-slate-900">{fmtMoney(r.total, r.currency)}</td>
                    <td className="px-5 py-3 text-slate-500">{r.revision}</td>
                    <td className="px-5 py-3"><span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', statusTone(r.status))}>{QUOTE_STATUS_LABELS[r.status] || r.status}</span></td>
                    <td className="px-5 py-3 text-slate-500">{fmtDateTime(r.updatedAt || r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Operasyonlarım ── */
function MyOperations({ canOps, canDocs, flash }: { canOps: boolean; canDocs: boolean; flash: (m: string, err?: boolean) => void }) {
  const [rows, setRows] = useState<OpRow[] | null>(null);
  const [listQ, setListQ] = useState('');
  const [detail, setDetail] = useState<OpDetail | null>(null);
  const [detailBusy, setDetailBusy] = useState(false);
  const [newStatus, setNewStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [sched, setSched] = useState({ eta: '', etb: '', etd: '' });
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [pcEdit, setPcEdit] = useState<{ pcId: string; event: string; at: string; note: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const sp = new URLSearchParams({ page: '1', pageSize: '20' });
      if (listQ.trim()) sp.set('q', listQ.trim());
      const r = await apiRequest('/api/shipagency/operations?' + sp.toString());
      setRows(r.operations || []);
    } catch { setRows([]); }
  }, [listQ]);
  useEffect(() => { const t = setTimeout(() => { void load(); }, listQ ? 300 : 0); return () => clearTimeout(t); }, [listQ]);

  const openDetail = async (id: string) => {
    setDetailBusy(true);
    try {
      const r = await apiRequest(`/api/shipagency/operations/${id}`);
      setDetail(r); setNewStatus(r.status); setSched({ eta: r.eta || '', etb: r.etb || '', etd: r.etd || '' }); setNotes(r.agencyNotes || '');
    } catch (e) { flash(e instanceof Error ? e.message : 'Operasyon açılamadı.', true); }
    finally { setDetailBusy(false); }
  };

  const updateStatus = async () => {
    if (!detail || !newStatus) return;
    setBusy(true);
    try {
      await apiRequest(`/api/shipagency/operations/${detail.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: newStatus, note: statusNote }) });
      flash(`Operasyon durumu: ${OP_STATUS_LABELS[newStatus] || newStatus}`);
      setStatusNote('');
      await openDetail(detail.id); await load();
    } catch (e) { flash(e instanceof Error ? e.message : 'Durum güncellenemedi.', true); }
    finally { setBusy(false); }
  };
  const saveSchedule = async () => {
    if (!detail) return;
    setBusy(true);
    try {
      const r = await apiRequest(`/api/shipagency/operations/${detail.id}/schedule`, { method: 'PATCH', body: JSON.stringify(sched) });
      flash(`Tarihler güncellendi${r.fields?.length ? `: ${r.fields.join(', ')}` : ''}.`);
      await openDetail(detail.id); await load();
    } catch (e) { flash(e instanceof Error ? e.message : 'Tarih güncellenemedi.', true); }
    finally { setBusy(false); }
  };
  const saveNotes = async () => {
    if (!detail) return;
    setBusy(true);
    try {
      await apiRequest(`/api/shipagency/operations/${detail.id}/notes`, { method: 'PATCH', body: JSON.stringify({ agencyNotes: notes }) });
      flash('Acente notları kaydedildi.');
      await load();
    } catch (e) { flash(e instanceof Error ? e.message : 'Notlar kaydedilemedi.', true); }
    finally { setBusy(false); }
  };

  if (detail) {
    return (
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <button onClick={() => setDetail(null)} className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">← Geri</button>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">{detail.opNo}</h1>
          <span className={cn('text-xs font-bold px-2.5 py-1 rounded-full border', statusTone(detail.status))}>{OP_STATUS_LABELS[detail.status] || detail.status}</span>
        </div>
        {detailBusy && <p className="text-sm text-slate-500">Yükleniyor…</p>}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-x-8 gap-y-3 text-sm">
            <div><dt className="text-slate-500">Gemi</dt><dd className="font-semibold text-slate-900">{detail.vesselName || '—'} {detail.imo ? `(IMO ${detail.imo})` : ''}</dd></div>
            <div><dt className="text-slate-500">Liman</dt><dd className="font-semibold text-slate-900">{detail.portName || '—'}, {detail.portCountry || ''}</dd></div>
            <div><dt className="text-slate-500">Terminal/Berth</dt><dd className="font-semibold text-slate-900">{detail.terminal || '—'} / {detail.berth || '—'}</dd></div>
            <div><dt className="text-slate-500">Yük</dt><dd className="font-semibold text-slate-900">{detail.cargoDesc || '—'}</dd></div>
            <div><dt className="text-slate-500">Miktar</dt><dd className="font-semibold text-slate-900">{detail.quantity ?? '—'} {detail.unit || ''}</dd></div>
            <div><dt className="text-slate-500">Seçilen Teklif Tutarı</dt><dd className="font-semibold text-slate-900">{fmtMoney(detail.awardedTotal, detail.awardedCurrency)}</dd></div>
            <div><dt className="text-slate-500">Sorumlu (EXIMERA)</dt><dd className="font-semibold text-slate-900">{detail.responsibleOfficer || '—'}</dd></div>
            <div><dt className="text-slate-500">Operasyon Tipi</dt><dd className="font-semibold text-slate-900">{detail.opType || '—'}</dd></div>
          </dl>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Tarihler (ETA/ETB/ETD)</h2>
          {canOps ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <label className="text-xs text-slate-500">ETA<input value={sched.eta} onChange={e => setSched({ ...sched, eta: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5" placeholder="2026-01-20T08:00" /></label>
                <label className="text-xs text-slate-500">ETB<input value={sched.etb} onChange={e => setSched({ ...sched, etb: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5" /></label>
                <label className="text-xs text-slate-500">ETD<input value={sched.etd} onChange={e => setSched({ ...sched, etd: e.target.value })} className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs mt-0.5" /></label>
                <div className="flex items-end"><button disabled={busy} onClick={saveSchedule} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">Tarihleri Kaydet</button></div>
              </div>
              <div className="mt-4 border-t border-slate-100 pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Durum Güncelle</h3>
                <div className="flex flex-wrap items-center gap-2">
                  <select value={newStatus} onChange={e => setNewStatus(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs">
                    {AGENCY_OP_STATUSES.map(k => <option key={k} value={k}>{OP_STATUS_LABELS[k]}</option>)}
                  </select>
                  <input value={statusNote} onChange={e => setStatusNote(e.target.value)} placeholder="not (opsiyonel)" className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs" />
                  <button disabled={busy} onClick={updateStatus} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">Durumu Güncelle</button>
                </div>
                <p className="text-[11px] text-slate-400 mt-1.5">Kapatma/iptal EXIMERA iç birımı içindir.</p>
              </div>
            </>
          ) : <p className="text-sm text-slate-500">Operasyon güncelleme rolünüzde değil — salt-okunur görüntülüyorsunuz.</p>}
        </div>

        {(detail.stages || []).length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {(detail.stages || []).map(st => (
              <span key={st} className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap',
                st === detail.status ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-400 border-slate-200')}>{OP_STATUS_LABELS[st] || st}</span>
            ))}
          </div>
        )}

        {(detail.portCalls || []).map(pc => (
          <div key={pc.id} className="rounded-2xl border border-teal-200 bg-teal-50/40 p-5 lg:p-6 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-teal-700 uppercase tracking-wider flex items-center gap-1.5"><ShipIcon size={15} /> {pc.portCallNo}</h2>
              <span className="text-xs text-slate-500">ATA {pc.ata || '—'} · ATB {pc.atb || '—'} · ATD {pc.atd || '—'}</span>
              <span className="ml-auto text-[11px] text-slate-400">Pilot Stn {pc.pilotStation || '—'} · Prev {pc.prevPort || '—'} · Next {pc.nextPort || '—'}</span>
            </div>
            <p className="text-[11px] text-slate-500">Liman uğrağı olayları (NOR → Sailing) — zaman damgasıyla girin; Pilot On Board/All Fast/Sailing ATA/ATB/ATD&apos;yi otomatik doldurur.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
              {PORT_CALL_EVENTS.map(([k, label]) => {
                const ev = pc.events.find(x => x.event === k);
                return (
                  <div key={k} className={cn('flex items-center gap-2 rounded-lg border px-2.5 py-1.5', ev ? 'border-teal-300 bg-white' : 'border-slate-200 border-dashed')}>
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-bold text-slate-700">{label}</div>
                      <div className="text-[10px] text-slate-400">{ev ? `${fmtDateTime(ev.eventAt)}${ev.actor ? ` · ${ev.actor}` : ''}` : 'kayıt yok'}</div>
                    </div>
                    {ev && <span className="text-emerald-500"><Check size={13} /></span>}
                    {canOps && (
                      <button onClick={() => setPcEdit({ pcId: pc.id, event: k, at: ev ? String(ev.eventAt).slice(0, 16) : '', note: ev?.note || '' })}
                        className="text-[10px] font-bold px-2 py-1 rounded-md border border-teal-300 text-teal-700 hover:bg-teal-50">
                        {ev ? 'Düzelt' : '+ Gir'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
            {pcEdit && pcEdit.pcId === pc.id && (
              <div className="rounded-xl border border-teal-300 bg-white p-3 space-y-2">
                <div className="text-xs font-bold text-slate-700">{PORT_CALL_EVENTS.find(([k]) => k === pcEdit.event)?.[1]} — kayıt</div>
                <div className="flex flex-wrap gap-2">
                  <input type="datetime-local" value={pcEdit.at} onChange={e => setPcEdit({ ...pcEdit, at: e.target.value })} className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs" />
                  <input value={pcEdit.note} onChange={e => setPcEdit({ ...pcEdit, note: e.target.value })} placeholder="not (opsiyonel)" className="flex-1 min-w-[140px] px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs" />
                  <button disabled={busy || !pcEdit.at} onClick={async () => {
                    setBusy(true);
                    try { await apiRequest(`/api/shipagency/portcalls/${pc.id}/events`, { method: 'POST', body: JSON.stringify({ event: pcEdit.event, eventAt: pcEdit.at, note: pcEdit.note || undefined }) }); flash('Port Call olayı kaydedildi.'); setPcEdit(null); await openDetail(detail.id); }
                    catch (e) { flash(e instanceof Error ? e.message : 'Kaydedilemedi.', true); }
                    finally { setBusy(false); }
                  }} className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold disabled:opacity-50">Kaydet</button>
                  <button onClick={() => setPcEdit(null)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-bold text-slate-500">Vazgeç</button>
                </div>
              </div>
            )}
          </div>
        ))}

        {(detail.tasks || []).length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">EXIMERA Görevleri ({(detail.tasks || []).filter(t => t.status !== 'done').length} açık)</h2>
            <div className="divide-y divide-slate-100">
              {(detail.tasks || []).map(t => (
                <div key={t.id} className="flex items-center gap-2 py-2">
                  {canOps ? (
                    <button title={t.status === 'done' ? 'Geri al' : 'Tamamlandı işaretle'} onClick={async () => {
                      try { await apiRequest(`/api/shipagency/tasks/${t.id}`, { method: 'PATCH', body: JSON.stringify({ status: t.status === 'done' ? 'open' : 'done' }) }); await openDetail(detail.id); }
                      catch (e) { flash(e instanceof Error ? e.message : 'Görev güncellenemedi.', true); }
                    }} className={cn('w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0', t.status === 'done' ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300')}>
                      {t.status === 'done' && <Check size={12} />}
                    </button>
                  ) : (
                    <span className={cn('w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0', t.status === 'done' ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-300')}>{t.status === 'done' && <Check size={12} />}</span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className={cn('text-sm font-semibold', t.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-800')}>{t.title}</div>
                    <div className="text-[10px] text-slate-400">{t.dueDate ? `termin ${fmtDay(t.dueDate)}` : ''}{t.doneAt ? ` · ${fmtDateTime(t.doneAt)}` : ''}</div>
                  </div>
                  <span className={cn('text-[10px] font-bold px-2 py-0.5 rounded-full border', t.status === 'done' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : t.status === 'cancelled' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-700 border-amber-200')}>{TASK_STATUS_LABELS[t.status] || t.status}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Operasyon Timeline</h2>
          {detail.timeline.length === 0 ? <p className="text-sm text-slate-400">Kronolojik kayıt yok.</p> : (
            <ol className="relative border-l-2 border-slate-200 ml-2 space-y-4">
              {detail.timeline.map((t, i) => (
                <li key={i} className="ml-4">
                  <span className="absolute -left-[9px] w-3.5 h-3.5 rounded-full bg-blue-600 ring-2 ring-white" />
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">{t.event === 'port_call' ? 'Port Call' : t.event === 'task' ? 'Görev' : t.event === 'finans' ? 'Finans' : OP_STATUS_LABELS[t.event] || t.event}</span>
                    <span className="text-xs text-slate-400">{fmtDateTime(t.createdAt)}</span>
                    <span className="text-[11px] text-slate-400">({t.actor}{t.role === 'admin' ? ' · EXIMERA' : ''})</span>
                  </div>
                  {t.note && <p className="text-sm text-slate-700 mt-1">{t.note}</p>}
                </li>
              ))}
            </ol>
          )}
        </div>

        {/* S3: Operasyon belgeleri + gereksinimler */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Operasyon Belgeleri ({(detail.documents || []).length})</h2>
          {(detail.docRequirements || []).length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {(detail.docRequirements || []).map(r => (
                <span key={r.category} className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', r.missing ? 'bg-red-50 text-red-700 border-red-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200')}>
                  {r.categoryLabel} {r.missing ? '· EKSİK' : '· tamam'}
                </span>
              ))}
            </div>
          )}
          <div className="divide-y divide-slate-100">
            {(detail.documents || []).map(d => (
              <div key={d.id} className="flex items-center gap-3 py-2">
                <Paperclip size={14} className="text-slate-400 flex-shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-slate-900 truncate">{d.title}</div>
                  <div className="text-[10px] text-slate-400">{d.docNo} · {d.categoryLabel} · v{d.versionNo} · {fmtSize(d.fileSize)} · {DOC_STATUS_LABELS[d.status] || d.status}</div>
                </div>
                <a href={`/api/shipagency/documents/${d.id}/file`} className="flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded-md border border-slate-300 text-slate-600 hover:bg-slate-50"><Download size={11} /> İndir</a>
              </div>
            ))}
            {(detail.documents || []).length === 0 && <p className="text-sm text-slate-400">Operasyon belgesi yok.</p>}
          </div>
          {canDocs && (
            <OpDocUpload opId={detail.id} missing={((detail.docRequirements || []).find(r => r.missing) || {}).category || ''} onDone={() => openDetail(detail.id)} flash={flash} />
          )}
        </div>

        {/* S4: Finans özeti */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6 space-y-2">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Finans (PDA/FDA)</h2>
          {(detail.finance?.pdas || []).length === 0 && (detail.finance?.fdas || []).length === 0 && (detail.finance?.payments || []).length === 0 ? (
            <p className="text-sm text-slate-400">Finansal kayıt yok — PDA/FDA sekmesinden proforma masraf hesabı hazırlayın.</p>
          ) : (
            <>
              <div className="flex flex-wrap gap-1.5">
                {(detail.finance?.pdas || []).map((p: Record<string, string>) => (
                  <span key={p.id} className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border font-mono', finStatusChipCls(p.status))}>{p.pdaNo} · {finUsd(Number(p.subtotal))} · {FIN_STATUS_LABELS[p.status] || p.status}</span>
                ))}
                {(detail.finance?.fdas || []).map((f: Record<string, string>) => (
                  <span key={f.id} className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border font-mono', finStatusChipCls(f.status))}>{f.fdaNo} · {finUsd(Number(f.subtotal))} · {FIN_STATUS_LABELS[f.status] || f.status}</span>
                ))}
                {(detail.finance?.payments || []).map((y: Record<string, string>) => (
                  <span key={y.id} className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border font-mono', finStatusChipCls(y.status))}>{y.paymentNo} · {finAmt(Number(y.amount), y.currency)} · {FIN_STATUS_LABELS[y.status] || y.status}</span>
                ))}
              </div>
              <p className="text-[11px] text-slate-400">Detay ve işlemler: <b>PDA/FDA</b> ve <b>Ödemelerim</b> sekmeleri.</p>
            </>
          )}
        </div>

        <PortalMessagesCard context="operation" contextId={detail.id} flash={flash} />

        {canOps && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">Acente Notları</h2>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder="operasyon notlarınız…" />
            <button disabled={busy} onClick={saveNotes} className="mt-2 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">Notları Kaydet</button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">Operasyonlarım</h1>
        <p className="mt-1 text-sm text-slate-500">EXIMERA'nın size atadığı operasyonlar — durum ve tarih güncellemelerini sisteme girin.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input value={listQ} onChange={e => setListQ(e.target.value)} placeholder="Operasyon no / gemi / liman ara…" className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {rows === null ? <p className="px-5 py-8 text-center text-sm text-slate-400">Yükleniyor…</p> : rows.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-400">Size atanmış operasyon yok — teklifiniz seçildiğinde operasyon otomatik açılır.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="bg-slate-50 text-left text-xs font-bold uppercase tracking-wider text-slate-500"><th className="px-5 py-3">Operasyon</th><th className="px-5 py-3">Gemi / Liman</th><th className="px-5 py-3">ETA</th><th className="px-5 py-3">Tutar</th><th className="px-5 py-3">Durum</th><th className="px-5 py-3"></th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(r => (
                  <tr key={r.id} className="bg-white hover:bg-slate-50 cursor-pointer" onClick={() => openDetail(r.id)}>
                    <td className="px-5 py-3 font-mono font-bold text-slate-900">{r.opNo}</td>
                    <td className="px-5 py-3 text-slate-600">{r.vesselName || '—'}<div className="text-xs text-slate-400">{r.portName || '—'}, {r.portCountry || ''}</div></td>
                    <td className="px-5 py-3 text-slate-500">{fmtDay(r.eta)}</td>
                    <td className="px-5 py-3 font-bold text-slate-900">{fmtMoney(r.awardedTotal, r.awardedCurrency)}</td>
                    <td className="px-5 py-3"><span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', statusTone(r.status))}>{OP_STATUS_LABELS[r.status] || r.status}</span></td>
                    <td className="px-5 py-3 text-right"><ChevronRight size={16} className="inline text-slate-400" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── Şirket Profili ── */
/* ── S3: Operasyon belgesi yükleme (acente, eksik kategori öndoldurulur) ── */
function OpDocUpload({ opId, missing, onDone, flash }: { opId: string; missing: string; onDone: () => void; flash: (m: string, err?: boolean) => void }) {
  const [cat, setCat] = useState(missing);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const cats = missing ? [missing] : [];
  return (
    <div className="rounded-xl border border-dashed border-slate-300 p-3 space-y-2">
      <div className="text-xs font-bold text-slate-600">Operasyon Belgesi Yükle{missing ? ` — eksik: ${missing}` : ''}</div>
      <div className="flex flex-wrap gap-2">
        {!missing && <select value={cat} onChange={e => setCat(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs">
          <option value="">Kategori seçin…</option>
          {SHIP_DOC_CATEGORIES.filter(([k]) => !cats.length || cats.includes(k)).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>}
        <input value={title} onChange={e => setTitle(e.target.value)} placeholder="belge başlığı *" className="flex-1 min-w-[160px] px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs" />
        <input type="file" onChange={e => setFile(e.target.files?.[0] || null)} className="text-xs" accept=".pdf,.png,.jpg,.jpeg,.webp,.zip,.txt,.csv,.doc,.docx,.xls,.xlsx" />
        <button disabled={busy || !file || !title.trim() || (!missing && !cat)} onClick={async () => {
          if (!file) return;
          setBusy(true);
          try {
            const r = await uploadShipDoc('/api/shipagency/documents', { scope: 'operation', operationId: opId, category: cat, title }, file);
            flash(`Belge yüklendi: ${r.docNo} — EXIMERA onayı için hazır.`);
            setTitle(''); setFile(null); onDone();
          } catch (e) { flash(e instanceof Error ? e.message : 'Yüklenemedi.', true); }
          finally { setBusy(false); }
        }} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">{busy ? 'Yükleniyor…' : 'Yükle'}</button>
      </div>
    </div>
  );
}

/* ── S5: Bildirimler + Mesajlar (acente) ── */
const PORTAL_SEVERITY_CLS = (sv: string) => sv === 'critical' ? 'bg-red-50 text-red-700 border-red-200' : sv === 'warning' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-blue-50 text-blue-700 border-blue-200';
const PORTAL_SEVERITY_LABELS: Record<string, string> = { info: 'Bilgi', warning: 'Uyarı', critical: 'Kritik' };

function PortalNotificationsBell({ onOpen }: { onOpen: () => void }) {
  const [unread, setUnread] = useState(0);
  const load = useCallback(async () => {
    try { setUnread(Number((await apiRequest('/api/shipagency/notifications?limit=5')).unread) || 0); } catch { /* sessiz */ }
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load]);
  return (
    <button onClick={onOpen} className="relative p-2 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-slate-100" title="Bildirimler">
      <Bell size={18} />
      {unread > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-0.5 rounded-full bg-red-500 text-white text-[9px] font-extrabold flex items-center justify-center">{unread > 99 ? '99+' : unread}</span>}
    </button>
  );
}

function PortalNotificationsPanel({ onClose, flash }: { onClose: () => void; flash: (m: string, err?: boolean) => void }) {
  const [rows, setRows] = useState<Record<string, any>[] | null>(null);
  const [unread, setUnread] = useState(0);
  const load = useCallback(async () => {
    try { const r = await apiRequest('/api/shipagency/notifications?limit=50'); setRows(r.notifications || []); setUnread(Number(r.unread) || 0); } catch { setRows([]); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const markRead = async (ids?: string[]) => {
    try { await apiRequest('/api/shipagency/notifications/read', { method: 'POST', body: JSON.stringify(ids ? { ids } : {}) }); await load(); } catch (e) { flash(e instanceof Error ? e.message : 'İşlem başarısız.', true); }
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-extrabold text-slate-900">Bildirimler {unread > 0 && <span className="ml-2 text-xs font-bold px-2 py-0.5 rounded-full bg-red-500 text-white">{unread} okunmamış</span>}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
        </div>
        <button onClick={() => markRead()} disabled={unread === 0} className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-300 text-slate-600 disabled:opacity-40">Tümünü okundu işaretle</button>
        <div className="space-y-1.5 max-h-80 overflow-y-auto">
          {rows === null ? <p className="text-sm text-slate-400">Yükleniyor…</p> : rows.length === 0 ? <p className="text-sm text-slate-400 py-6 text-center">Bildirim yok.</p> : rows.map(n => (
            <div key={n.id} className={cn('rounded-xl border p-3 flex items-start gap-2', n.readAt ? 'border-slate-200 bg-white' : 'border-blue-200 bg-blue-50/50')}>
              <span className={cn('text-[10px] font-bold px-1.5 py-0.5 rounded-full border flex-shrink-0 mt-0.5', PORTAL_SEVERITY_CLS(n.severity))}>{PORTAL_SEVERITY_LABELS[n.severity] || n.severity}</span>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-slate-900">{n.title}</div>
                {n.body && <p className="text-xs text-slate-600 mt-0.5">{n.body}</p>}
                <div className="text-[10px] text-slate-400 mt-1">{n.eventLabel}{n.refNo ? ` · ${n.refNo}` : ''} · {String(n.createdAt || '').slice(0, 16).replace('T', ' ')}</div>
              </div>
              {!n.readAt && <button onClick={() => markRead([n.id])} className="text-[10px] font-bold px-2 py-1 rounded-md border border-slate-300 text-slate-500 flex-shrink-0">Okundu</button>}
            </div>
          ))}
        </div>
        <div className="flex justify-end"><button onClick={onClose} className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-600">Kapat</button></div>
      </div>
    </div>
  );
}

function PortalMessagesCard({ context, contextId, title, flash }: { context: string; contextId: string; title?: string; flash: (m: string, err?: boolean) => void }) {
  const [thread, setThread] = useState<{ messages: Record<string, any>[]; refNo?: string } | null>(null);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try {
      const r = await apiRequest(`/api/shipagency/messages?context=${context}&contextId=${contextId}`);
      setThread({ messages: r.messages || [], refNo: r.refNo });
    } catch { setThread({ messages: [], refNo: undefined }); }
  }, [context, contextId]);
  useEffect(() => { load(); }, [load]);
  const send = async () => {
    if (!body.trim()) return;
    setBusy(true);
    try { await apiRequest('/api/shipagency/messages', { method: 'POST', body: JSON.stringify({ context, contextId, body }) }); setBody(''); await load(); }
    catch (e) { flash(e instanceof Error ? e.message : 'Gönderilemedi.', true); }
    finally { setBusy(false); }
  };
  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-600 border-b border-slate-100 flex items-center gap-1.5"><MessageSquare size={13} /> {title || 'Mesajlar'}{thread?.refNo ? ` — ${thread.refNo}` : ''} <span className="text-[10px] font-normal text-slate-400 normal-case tracking-normal">(EXIMERA ile yazışma — başka acente göremez)</span></div>
      <div className="px-4 py-3 space-y-1.5 max-h-56 overflow-y-auto">
        {(thread?.messages || []).length === 0 ? <p className="text-xs text-slate-400 py-2">Henüz mesaj yok — EXIMERA'ya soru/not gönderebilirsiniz.</p> : (thread?.messages || []).map(m => (
          <div key={m.id} className={cn('rounded-xl px-3 py-2 text-sm max-w-[85%]', m.fromSide === 'agency' ? 'bg-teal-50 ml-auto' : 'bg-slate-100')}>
            <div className="text-[10px] font-bold text-slate-500">{m.fromSide === 'internal' ? 'EXIMERA' : 'Siz'} · {m.author} · {String(m.createdAt || '').slice(0, 16).replace('T', ' ')}</div>
            <p className="text-slate-800 whitespace-pre-wrap mt-0.5">{m.body}</p>
          </div>
        ))}
      </div>
      <div className="px-4 pb-3 flex gap-2">
        <input value={body} onChange={e => setBody(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } }} placeholder="mesaj yazın…" className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm" />
        <button disabled={busy || !body.trim()} onClick={send} className="flex items-center gap-1 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50"><Send size={13} /> Gönder</button>
      </div>
    </div>
  );
}

/* ── S4: PDA/FDA (acente) ── */
function PdaFdaScreen({ canFin, flash }: { canFin: boolean; flash: (m: string, err?: boolean) => void }) {
  const [ops, setOps] = useState<Record<string, string>[]>([]);
  const [opId, setOpId] = useState('');
  const [pdas, setPdas] = useState<Record<string, string>[] | null>(null);
  const [fdas, setFdas] = useState<Record<string, string>[] | null>(null);
  const [editing, setEditing] = useState<{ kind: 'pda' | 'fda'; id: string | null; currency: string; notes: string; items: FinItemRow[]; pdaNo?: string } | null>(null);
  const [cmp, setCmp] = useState<Record<string, any> | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { apiRequest('/api/shipagency/operations?pageSize=50').then(r => setOps(r.operations || [])).catch(() => setOps([])); }, []);
  const loadLists = useCallback(async () => {
    if (!opId) { setPdas(null); setFdas(null); return; }
    try {
      const [a, b] = await Promise.all([
        apiRequest(`/api/shipagency/pdas?operationId=${opId}&pageSize=50`),
        apiRequest(`/api/shipagency/fdas?operationId=${opId}&pageSize=50`),
      ]);
      setPdas(a.pdas || []); setFdas(b.fdas || []);
    } catch { setPdas([]); setFdas([]); }
  }, [opId]);
  useEffect(() => { loadLists(); }, [loadLists]);
  const chip = (st: string) => <span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', finStatusChipCls(st))}>{FIN_STATUS_LABELS[st] || st}</span>;
  const startPda = () => setEditing({ kind: 'pda', id: null, currency: 'USD', notes: '', items: [emptyFinItem()] });
  const editPda = async (id: string) => {
    try {
      const d = await apiRequest(`/api/shipagency/pdas/${id}`);
      setEditing({ kind: 'pda', id, currency: d.pda.currency, notes: d.pda.notes || '', items: (d.items || []).map((i: Record<string, unknown>) => ({ pdaItemId: null, category: String(i.category), description: String(i.description || ''), quantity: String(i.quantity), currency: String(i.currency), unitPrice: String(i.unitPrice), varianceNote: '' })) });
    } catch (e) { flash(e instanceof Error ? e.message : 'PDA açılamadı.', true); }
  };
  const editFda = async (id: string) => {
    try {
      const d = await apiRequest(`/api/shipagency/fdas/${id}`);
      setEditing({ kind: 'fda', id, currency: d.fda.currency, notes: d.fda.notes || '', pdaNo: d.fda.pdaNo, items: (d.items || []).map((i: Record<string, unknown>) => ({ pdaItemId: i.pdaItemId ? String(i.pdaItemId) : null, category: String(i.category), description: String(i.description || ''), quantity: String(i.quantity), currency: String(i.currency), unitPrice: String(i.unitPrice), varianceNote: String(i.varianceNote || '') })) });
    } catch (e) { flash(e instanceof Error ? e.message : 'FDA açılamadı.', true); }
  };
  const save = async () => {
    if (!editing) return;
    const items = editing.items.map(i => ({ pdaItemId: i.pdaItemId, category: i.category, description: i.description, quantity: Number(i.quantity) || 0, currency: i.currency, unitPrice: Number(i.unitPrice) || 0, varianceNote: i.varianceNote || undefined }));
    setBusy(true);
    try {
      if (editing.kind === 'pda') {
        if (editing.id) await apiRequest(`/api/shipagency/pdas/${editing.id}`, { method: 'PATCH', body: JSON.stringify({ notes: editing.notes, items }) });
        else await apiRequest('/api/shipagency/pdas', { method: 'POST', body: JSON.stringify({ operationId: opId, currency: editing.currency, notes: editing.notes, items }) });
        flash('PDA kaydedildi.');
      } else {
        await apiRequest(`/api/shipagency/fdas/${editing.id}`, { method: 'PATCH', body: JSON.stringify({ notes: editing.notes, items }) });
        flash('FDA kaydedildi — variance gerekçelerini eksiksiz doldurun.');
      }
      setEditing(null); await loadLists();
    } catch (e) { flash(e instanceof Error ? e.message : 'Kaydedilemedi.', true); }
    finally { setBusy(false); }
  };
  const submit = async (kind: 'pda' | 'fda', id: string) => {
    setBusy(true);
    try { await apiRequest(`/api/shipagency/${kind}s/${id}/submit`, { method: 'POST' }); flash(`${kind.toUpperCase()} onaya/DOĞRULAMAYA gönderildi.`); await loadLists(); }
    catch (e) { flash(e instanceof Error ? e.message : 'Gönderilemedi.', true); }
    finally { setBusy(false); }
  };
  const openFda = async (pdaId: string) => {
    setBusy(true);
    try { const r = await apiRequest('/api/shipagency/fdas', { method: 'POST', body: JSON.stringify({ operationId: opId, pdaId }) }); flash(`FDA açıldı: ${r.fdaNo} — kalemler PDA'dan kopyalandı, gerçek tutarları güncelleyin.`); await loadLists(); }
    catch (e) { flash(e instanceof Error ? e.message : 'FDA açılamadı.', true); }
    finally { setBusy(false); }
  };
  const showCompare = async (pdaId: string) => {
    try { setCmp(await apiRequest(`/api/shipagency/pdas/${pdaId}/compare`)); }
    catch (e) { flash(e instanceof Error ? e.message : 'Variance alınamadı.', true); }
  };
  const inp = 'px-2 py-1.5 rounded-lg border border-slate-300 text-xs';
  const upd = (idx: number, patch: Partial<FinItemRow>) => {
    if (!editing) return;
    const items = editing.items.map((it, i) => i === idx ? { ...it, ...patch } : it);
    setEditing({ ...editing, items });
  };
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">PDA / FDA</h1>
        <p className="mt-1 text-sm text-slate-500">Proforma (PDA) ve kesin (FDA) masraf hesapları — FDA yalnız onaylı PDA üzerine açılır; EXIMERA onay/red kararı verir.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <select value={opId} onChange={e => setOpId(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-200 text-sm min-w-[260px]">
          <option value="">Operasyon seçin…</option>
          {ops.map(o => <option key={o.id} value={o.id}>{o.opNo} · {o.vesselName || '—'} · {o.portName || '—'}</option>)}
        </select>
        {opId && canFin && <button onClick={startPda} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"><Plus size={14} /> Yeni PDA</button>}
      </div>
      {!opId ? <p className="text-sm text-slate-400">PDA/FDA'ları görmek için bir operasyon seçin.</p> : (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 text-sm font-bold text-slate-900 uppercase tracking-wider">PDA — Proforma Masraf Hesabı</div>
            {pdas === null ? <p className="px-5 py-6 text-sm text-slate-400">Yükleniyor…</p> : pdas.length === 0 ? <p className="px-5 py-6 text-sm text-slate-400">Bu operasyonda PDA yok.</p> : (
              <div className="divide-y divide-slate-100">
                {pdas.map(p => (
                  <div key={p.id} className="px-5 py-3 flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-sm text-slate-900">{p.pdaNo}</span>
                    {chip(p.status)}
                    <span className="text-xs text-slate-500">r{p.revisionNo} · {finUsd(Number(p.subtotal))}{Number(p.missingRate) ? ' ⚠ kur eksik' : ''}</span>
                    {p.reviewNote && p.status === 'rejected' && <span className="text-[11px] text-red-600">Red: {p.reviewNote}</span>}
                    <div className="ml-auto flex items-center gap-1.5">
                      <button onClick={() => showCompare(p.id)} className="text-[11px] font-bold px-2 py-1 rounded-md border border-slate-300 text-slate-600 hover:bg-slate-50">Variance</button>
                      {canFin && (p.status === 'draft' || p.status === 'rejected') && <button onClick={() => editPda(p.id)} className="text-[11px] font-bold px-2 py-1 rounded-md border border-slate-300 text-slate-600 hover:bg-slate-50">Düzenle</button>}
                      {canFin && (p.status === 'draft' || p.status === 'rejected') && <button disabled={busy} onClick={() => submit('pda', p.id)} className="text-[11px] font-bold px-2 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50">Gönder</button>}
                      {canFin && p.status === 'approved' && <button disabled={busy} onClick={() => openFda(p.id)} className="text-[11px] font-bold px-2 py-1 rounded-md bg-teal-600 hover:bg-teal-500 text-white disabled:opacity-50">FDA Aç</button>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 text-sm font-bold text-slate-900 uppercase tracking-wider">FDA — Kesin Masraf Hesabı</div>
            {fdas === null ? <p className="px-5 py-6 text-sm text-slate-400">Yükleniyor…</p> : fdas.length === 0 ? <p className="px-5 py-6 text-sm text-slate-400">Bu operasyonda FDA yok — onaylı PDA'dan açılır.</p> : (
              <div className="divide-y divide-slate-100">
                {fdas.map(f => (
                  <div key={f.id} className="px-5 py-3 flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-sm text-slate-900">{f.fdaNo}</span>
                    {chip(f.status)}
                    <span className="text-xs text-slate-500">PDA {f.pdaNo} · {finUsd(Number(f.subtotal))}{Number(f.missingRate) ? ' ⚠ kur eksik' : ''}</span>
                    {f.reviewNote && f.status === 'rejected' && <span className="text-[11px] text-red-600">Not: {f.reviewNote}</span>}
                    <div className="ml-auto flex items-center gap-1.5">
                      {canFin && (f.status === 'draft' || f.status === 'rejected') && <button onClick={() => editFda(f.id)} className="text-[11px] font-bold px-2 py-1 rounded-md border border-slate-300 text-slate-600 hover:bg-slate-50">Düzenle</button>}
                      {canFin && (f.status === 'draft' || f.status === 'rejected') && <button disabled={busy} onClick={() => submit('fda', f.id)} className="text-[11px] font-bold px-2 py-1 rounded-md bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50">Gönder</button>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">{editing.kind === 'pda' ? (editing.id ? 'PDA Düzenle' : 'Yeni PDA') : `FDA Düzenle (${editing.pdaNo || ''})`}</h3>
              <button onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>
            {editing.kind === 'pda' && (
              <div className="flex gap-2">
                <select value={editing.currency} onChange={e => setEditing({ ...editing, currency: e.target.value })} className={inp}>
                  {FIN_CURRENCIES.map(c => <option key={c} value={c}>Ana para: {c}</option>)}
                </select>
                <input value={editing.notes} onChange={e => setEditing({ ...editing, notes: e.target.value })} placeholder="not (opsiyonel)" className={inp + ' flex-1'} />
              </div>
            )}
            {editing.kind === 'fda' && <input value={editing.notes} onChange={e => setEditing({ ...editing, notes: e.target.value })} placeholder="not (opsiyonel)" className={inp + ' w-full'} />}
            {editing.kind === 'fda' && <p className="text-[11px] text-slate-500">Gerçek tutarları girin; PDA'dan farklı tutarlar için <b>Fark Gerekçesi</b> zorunludur (EXIMERA doğrulaması bu gerekçelerle yapılır).</p>}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-xs">
                <thead><tr className="bg-slate-50 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500"><th className="px-2 py-2">Kategori</th><th className="px-2 py-2">Açıklama</th><th className="px-2 py-2">Adet</th><th className="px-2 py-2">Para</th><th className="px-2 py-2">Birim Fiyat</th>{editing.kind === 'fda' && <th className="px-2 py-2">Fark Gerekçesi</th>}<th className="px-2 py-2">Tutar</th><th /></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {editing.items.map((it, i) => (
                    <tr key={i}>
                      <td className="px-2 py-1.5"><select value={it.category} onChange={e => upd(i, { category: e.target.value })} className={inp}>{PDA_ITEM_CATEGORIES.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></td>
                      <td className="px-2 py-1.5"><input value={it.description} onChange={e => upd(i, { description: e.target.value })} placeholder="açıklama" className={inp + ' w-40'} /></td>
                      <td className="px-2 py-1.5"><input value={it.quantity} onChange={e => upd(i, { quantity: e.target.value })} className={inp + ' w-14'} /></td>
                      <td className="px-2 py-1.5"><select value={it.currency} onChange={e => upd(i, { currency: e.target.value })} className={inp}>{FIN_CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}</select></td>
                      <td className="px-2 py-1.5"><input value={it.unitPrice} onChange={e => upd(i, { unitPrice: e.target.value })} className={inp + ' w-24'} /></td>
                      {editing.kind === 'fda' && <td className="px-2 py-1.5"><input value={it.varianceNote} onChange={e => upd(i, { varianceNote: e.target.value })} placeholder="gerekçe" className={inp + ' w-36'} /></td>}
                      <td className="px-2 py-1.5 font-mono font-bold whitespace-nowrap">{finAmt((Number(it.quantity) || 0) * (Number(it.unitPrice) || 0), it.currency)}</td>
                      <td className="px-2 py-1.5"><button onClick={() => setEditing({ ...editing, items: editing.items.filter((_, j) => j !== i) })} className="text-slate-400 hover:text-red-600"><Trash2 size={12} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between">
              <button onClick={() => setEditing({ ...editing, items: [...editing.items, emptyFinItem()] })} className="flex items-center gap-1 text-xs font-bold text-blue-600"><Plus size={13} /> Kalem Ekle</button>
              <div className="flex gap-2">
                <button onClick={() => setEditing(null)} className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-600">Vazgeç</button>
                <button disabled={busy || editing.items.length === 0} onClick={save} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">{busy ? 'Kaydediliyor…' : 'Kaydet'}</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {cmp && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">Variance Matrisi — {String(cmp.pda?.pdaNo || '')}</h3>
              <button onClick={() => setCmp(null)} className="text-slate-400 hover:text-slate-600"><X size={18} /></button>
            </div>
            {(cmp.comparisons as Record<string, unknown>[]).length === 0 ? <p className="text-sm text-slate-400">Bu PDA üzerine FDA açılmamış.</p> : (cmp.comparisons as Record<string, any>[]).map((c, ci) => (
              <div key={ci} className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm"><span className="font-mono font-bold">{c.fda.fdaNo}</span>{chip(c.fda.status)}<span className={cn('text-xs font-bold', c.totals.varianceUsd > 0 ? 'text-red-600' : c.totals.varianceUsd < 0 ? 'text-emerald-600' : 'text-slate-500')}>{c.totals.missingRate ? '⚠ kur eksik' : `Variance: ${c.totals.varianceUsd > 0 ? '+' : ''}${finUsd(c.totals.varianceUsd)}`}</span></div>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-xs">
                    <thead><tr className="bg-slate-50 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500"><th className="px-2 py-2">Kalem</th><th className="px-2 py-2">PDA</th><th className="px-2 py-2">FDA</th><th className="px-2 py-2">Fark</th><th className="px-2 py-2">Gerekçe</th></tr></thead>
                    <tbody className="divide-y divide-slate-100">
                      {(c.rows as Record<string, any>[]).map((r0, ri) => (
                        <tr key={ri}>
                          <td className="px-2 py-1.5">{r0.pdaItem ? `${r0.pdaItem.categoryLabel}: ${r0.pdaItem.description || ''}` : `Yeni: ${r0.unmatchedFda.categoryLabel}: ${r0.unmatchedFda.description || ''}`}</td>
                          <td className="px-2 py-1.5 font-mono">{r0.pdaItem ? finAmt(r0.pdaItem.amount, r0.pdaItem.currency) : '—'}</td>
                          <td className="px-2 py-1.5 font-mono">{r0.fdaItems.length ? finAmt(r0.fdaTotal, r0.fdaItems[0].currency) : r0.unmatchedFda ? finAmt(r0.unmatchedFda.amount, r0.unmatchedFda.currency) : '—'}</td>
                          <td className={cn('px-2 py-1.5 font-bold', r0.variance == null ? 'text-slate-400' : r0.variance > 0 ? 'text-red-600' : r0.variance < 0 ? 'text-emerald-600' : '')}>{r0.variance == null ? '—' : `${r0.variance > 0 ? '+' : ''}${Number(r0.variance).toLocaleString('tr-TR', { minimumFractionDigits: 2 })}`}</td>
                          <td className="px-2 py-1.5 text-slate-500">{r0.fdaItems[0]?.varianceNote || (r0.pdaItem && !r0.covered ? 'gerçekleşmedi' : '—')}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
            <p className="text-[11px] text-slate-400">Kur: {Object.entries((cmp.rates || {}) as Record<string, any>).filter(([k]) => k !== 'USD').map(([k, v]) => `1 USD = ${v.rate} ${k}`).join(' · ') || '—'} · USD baz.</p>
            <div className="flex justify-end"><button onClick={() => setCmp(null)} className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-bold text-slate-600">Kapat</button></div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── S4: Ödemelerim (acente My Finance) ── */
function MyFinanceScreen({ canFin, flash }: { canFin: boolean; flash: (m: string, err?: boolean) => void }) {
  const [rows, setRows] = useState<Record<string, string>[] | null>(null);
  const [ops, setOps] = useState<Record<string, string>[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ operationId: '', refId: '', amount: '', currency: 'USD', paidAt: '', method: 'bank_transfer', reference: '', notes: '' });
  const [refOpts, setRefOpts] = useState<{ id: string; label: string; kind: 'pda' | 'fda' }[]>([]);
  const load = useCallback(async () => {
    try { setRows((await apiRequest('/api/shipagency/payments?pageSize=50')).payments || []); } catch { setRows([]); }
  }, []);
  useEffect(() => { load(); apiRequest('/api/shipagency/operations?pageSize=50').then(r => setOps(r.operations || [])).catch(() => setOps([])); }, [load]);
  useEffect(() => {
    setRefOpts([]); setForm(f => ({ ...f, refId: '' }));
    if (!form.operationId) return;
    Promise.all([
      apiRequest(`/api/shipagency/pdas?operationId=${form.operationId}&pageSize=50`),
      apiRequest(`/api/shipagency/fdas?operationId=${form.operationId}&pageSize=50`),
    ]).then(([a, b]) => {
      setRefOpts([
        ...(a.pdas || []).map((p: Record<string, string>) => ({ id: p.id, label: `PDA ${p.pdaNo}`, kind: 'pda' as const })),
        ...(b.fdas || []).map((f: Record<string, string>) => ({ id: f.id, label: `FDA ${f.fdaNo}`, kind: 'fda' as const })),
      ]);
    }).catch(() => setRefOpts([]));
  }, [form.operationId]);
  const submit = async () => {
    if (!form.operationId || !form.amount || Number(form.amount) <= 0) { flash('Operasyon ve tutar zorunlu.', true); return; }
    const ref = refOpts.find(r0 => r0.id === form.refId);
    try {
      await apiRequest('/api/shipagency/payments', { method: 'POST', body: JSON.stringify({
        operationId: form.operationId, pdaId: ref?.kind === 'pda' ? ref.id : undefined, fdaId: ref?.kind === 'fda' ? ref.id : undefined,
        amount: Number(form.amount), currency: form.currency, paidAt: form.paidAt || undefined, method: form.method, reference: form.reference || undefined, notes: form.notes || undefined,
      }) });
      flash('Ödeme kaydı eklendi — EXIMERA onayı bekleniyor.');
      setShowForm(false); setForm({ operationId: '', refId: '', amount: '', currency: 'USD', paidAt: '', method: 'bank_transfer', reference: '', notes: '' });
      await load();
    } catch (e) { flash(e instanceof Error ? e.message : 'Kaydedilemedi.', true); }
  };
  const inp = 'px-2.5 py-2 rounded-lg border border-slate-300 text-xs';
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">Ödemelerim</h1>
        <p className="mt-1 text-sm text-slate-500">PDA/FDA referanslı tahsilat/ödeme kayıtları — kayıt + onay takibi; gerçek banka transferi burada yürütülmez.</p>
      </div>
      {canFin && (
        <div className="flex items-center justify-between">
          <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"><Plus size={14} /> Ödeme Kaydı Ekle</button>
        </div>
      )}
      {showForm && canFin && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Yeni Ödeme Kaydı</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <select value={form.operationId} onChange={e => setForm({ ...form, operationId: e.target.value })} className={inp}><option value="">Operasyon…</option>{ops.map(o => <option key={o.id} value={o.id}>{o.opNo} · {o.vesselName || '—'}</option>)}</select>
            <select value={form.refId} onChange={e => setForm({ ...form, refId: e.target.value })} className={inp}><option value="">PDA/FDA referansı (ops.)</option>{refOpts.map(r0 => <option key={r0.id} value={r0.id}>{r0.label}</option>)}</select>
            <select value={form.method} onChange={e => setForm({ ...form, method: e.target.value })} className={inp}>{Object.entries(PAY_METHOD_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            <input value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="tutar *" className={inp} />
            <select value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })} className={inp}>{FIN_CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}</select>
            <input type="date" value={form.paidAt} onChange={e => setForm({ ...form, paidAt: e.target.value })} className={inp} />
            <input value={form.reference} onChange={e => setForm({ ...form, reference: e.target.value })} placeholder="dekont/referans no" className={inp} />
            <input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="not" className={inp} />
            <button onClick={submit} className="px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold">Kaydet</button>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {rows === null ? <p className="px-5 py-8 text-center text-sm text-slate-400">Yükleniyor…</p> : rows.length === 0 ? <p className="px-5 py-8 text-center text-sm text-slate-400">Ödeme kaydı yok.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="bg-slate-50 text-left text-xs font-bold uppercase tracking-wider text-slate-500"><th className="px-4 py-3">Ödeme</th><th className="px-4 py-3">Operasyon</th><th className="px-4 py-3">Referans</th><th className="px-4 py-3">Tutar</th><th className="px-4 py-3">Yöntem</th><th className="px-4 py-3">Durum</th><th className="px-4 py-3">Onaylayan</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(y => (
                  <tr key={y.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900">{y.paymentNo}</td>
                    <td className="px-4 py-3 text-slate-600">{y.opNo}</td>
                    <td className="px-4 py-3 text-xs font-mono">{y.reference || '—'}<div className="text-slate-400">{y.paidAt ? String(y.paidAt).slice(0, 10) : ''}</div></td>
                    <td className="px-4 py-3 font-bold">{finAmt(Number(y.amount), y.currency)}</td>
                    <td className="px-4 py-3 text-xs">{PAY_METHOD_LABELS[String(y.method)] || y.method}</td>
                    <td className="px-4 py-3"><span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', finStatusChipCls(y.status))}>{FIN_STATUS_LABELS[y.status] || y.status}</span></td>
                    <td className="px-4 py-3 text-xs text-slate-500">{y.confirmedBy || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* ── S3: Belgelerim (acente) ── */
function MyDocuments({ canDocs, flash }: { canDocs: boolean; flash: (m: string, err?: boolean) => void }) {
  const [rows, setRows] = useState<DocRow[] | null>(null);
  const [cat, setCat] = useState('');
  const [title, setTitle] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try { const r = await apiRequest('/api/shipagency/documents?scope=agency&page=1&pageSize=50'); setRows(r.documents || []); }
    catch { setRows([]); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const upload = async () => {
    if (!file || !title.trim()) { flash('Başlık ve dosya seçin.', true); return; }
    setBusy(true);
    try {
      const r = await uploadShipDoc('/api/shipagency/documents', { scope: 'agency', category: cat || 'agency_documents', title, validUntil }, file);
      flash(`Belge yüklendi: ${r.docNo}.`);
      setTitle(''); setFile(null); setValidUntil(''); await load();
    } catch (e) { flash(e instanceof Error ? e.message : 'Yüklenemedi.', true); }
    finally { setBusy(false); }
  };
  const uploadVersion = async (docId: string, f: File) => {
    setBusy(true);
    try { await uploadShipDoc(`/api/shipagency/documents/${docId}/versions`, {}, f); flash('Yeni versiyon yüklendi — EXIMERA onayı için hazır.'); await load(); }
    catch (e) { flash(e instanceof Error ? e.message : 'Versiyon yüklenemedi.', true); }
    finally { setBusy(false); }
  };
  const expired = (v: string | null) => v && v < new Date().toISOString().slice(0, 10);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">Belgelerim</h1>
        <p className="mt-1 text-sm text-slate-500">Şirket sertifikaları, lisanslar ve sözleşmeleriniz — yalnız siz ve EXIMERA görür.</p>
      </div>
      {canDocs && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Yeni Belge Yükle</h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <select value={cat} onChange={e => setCat(e.target.value)} className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs">
              <option value="agency_documents">Kategori: Acente Belgesi</option>
              {SHIP_DOC_CATEGORIES.filter(([k]) => k !== 'agency_documents').map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="belge başlığı *" className="sm:col-span-2 px-2.5 py-2 rounded-lg border border-slate-300 text-xs" />
            <input type="date" value={validUntil} onChange={e => setValidUntil(e.target.value)} className="px-2.5 py-2 rounded-lg border border-slate-300 text-xs" title="geçerlilik (opsiyonel)" />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input type="file" onChange={e => setFile(e.target.files?.[0] || null)} accept=".pdf,.png,.jpg,.jpeg,.webp,.zip,.txt,.csv,.doc,.docx,.xls,.xlsx" className="text-xs" />
            <button disabled={busy || !file || !title.trim()} onClick={upload} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">{busy ? 'Yükleniyor…' : 'Yükle'}</button>
            <span className="text-[11px] text-slate-400">pdf/jpg/png/webp/zip/txt/csv/doc/xls — maks 10 MB</span>
          </div>
        </div>
      )}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {rows === null ? <p className="px-5 py-8 text-center text-sm text-slate-400">Yükleniyor…</p> : rows.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-400">Belge yok — yukarıdaki formdan yükleyin.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="bg-slate-50 text-left text-xs font-bold uppercase tracking-wider text-slate-500"><th className="px-5 py-3">Belge</th><th className="px-5 py-3">Kategori</th><th className="px-5 py-3">Versiyon</th><th className="px-5 py-3">Geçerlilik</th><th className="px-5 py-3">Durum</th><th className="px-5 py-3 text-right">İşlem</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(d => (
                  <tr key={d.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3"><div className="font-bold text-slate-900">{d.title}</div><div className="text-xs text-slate-400 font-mono">{d.docNo} · {fmtSize(d.fileSize)}</div></td>
                    <td className="px-5 py-3 text-slate-600">{d.categoryLabel}</td>
                    <td className="px-5 py-3 font-mono text-slate-600">v{d.versionNo}</td>
                    <td className={cn('px-5 py-3 text-sm', expired(d.validUntil) ? 'text-red-600 font-bold' : 'text-slate-600')}>{d.validUntil ? fmtDay(d.validUntil) : '—'}{expired(d.validUntil) ? ' (süresi geçti)' : ''}</td>
                    <td className="px-5 py-3"><span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', d.status === 'approved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : d.status === 'rejected' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-amber-50 text-amber-700 border-amber-200')}>{DOC_STATUS_LABELS[d.status] || d.status}</span></td>
                    <td className="px-5 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <a href={`/api/shipagency/documents/${d.id}/file`} className="flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded-md border border-slate-300 text-slate-600 hover:bg-slate-50"><Download size={11} /> İndir</a>
                        {canDocs && (
                          <label className="cursor-pointer text-[11px] font-bold px-2 py-1 rounded-md border border-slate-300 text-blue-600 hover:bg-blue-50">
                            + Versiyon
                            <input type="file" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) void uploadVersion(d.id, f); }} accept=".pdf,.png,.jpg,.jpeg,.webp,.zip,.txt,.csv,.doc,.docx,.xls,.xlsx" />
                          </label>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function ProfileScreen() {
  const [data, setData] = useState<{ agency: Record<string, string | null> } | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    (async () => {
      try { setData(await apiRequest('/api/shipagency/profile')); }
      catch (e) { setError(e instanceof Error ? e.message : 'Profil alınamadı.'); }
    })();
  }, []);
  if (error) return <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>;
  if (!data) return <p className="text-sm text-slate-400">Yükleniyor…</p>;
  const a = data.agency;
  const rows: [string, string | null][] = [
    ['Acente Adı', a.name], ['Ticari Unvan', a.legal_name], ['Ülke/Şehir', `${a.country || '—'} / ${a.city || '—'}`],
    ['Adres', a.address], ['Web', a.website], ['E-posta', a.email], ['Telefon', a.phone],
    ['Yetkili', a.contact_person], ['Vergi No', a.tax_id], ['Para Birimi', a.currency],
    ['Hizmet Verdiği Limanlar', a.ports], ['Hizmet Bölgeleri', a.service_regions], ['Operasyon Türleri', a.operation_types],
    ['Sertifikalar', a.certificates], ['Banka / SWIFT', `${a.bank_info || '—'} ${a.swift ? `(${a.swift})` : ''}`],
  ];
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">Şirket Profili</h1>
        <p className="mt-1 text-sm text-slate-500">Acente kayıt bilgileriniz — güncelleme taleplerini EXIMERA iç birımına iletin.</p>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
          {rows.map(([k, v]) => <div key={k}><dt className="text-slate-500">{k}</dt><dd className="font-semibold text-slate-900 whitespace-pre-wrap">{v || '—'}</dd></div>)}
        </dl>
      </div>
    </div>
  );
}
