import { useEffect, useState } from 'react';
import {
  Building2, LogOut, Menu, X, ShieldCheck, Users, Wallet, Globe,
  ClipboardList, ChevronRight, Plus, Check, Clock, Package, FileText,
  RotateCcw, UserCog, Bell, KeyRound, LifeBuoy, Bot, BarChart3, Download, Printer, Ship, FolderOpen, BadgeCheck, Fingerprint, Lightbulb,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip as ReTooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, Legend as ReLegend } from 'recharts';
import { apiRequest, initializeDatabaseState, setStoredAuthToken, clearStoredAuthToken } from '../../utils/databaseState';
import { PortalPasskeyModal } from './PortalPasskeyModal';
import { cn } from '../../utils/cn';

interface PortalMe {
  user: { id: string; username: string; role: string; roleLabel: string; email?: string | null };
  company: { id: string; name: string; taxId: string | null; country: string | null; currency: string; createdAt: string } | null;
  internal?: boolean;
  my?: Record<string, { v: boolean; e: boolean }>;
  stats: { companyUsers?: number; ordersTotal: number; ordersActive: number; requestsTotal: number; requestsPending: number; companiesTotal?: number; portalUsers?: number };
}
interface PortalCompany { id: string; name: string; taxId: string | null; country: string | null; currency: string; createdAt: string; users: number; requests: number; orders: number; }
interface CompanyUser { id: string; username: string; role: string; roleLabel: string; active: boolean; email: string | null; createdAt: string; }
interface QuotationRequest { id: string; productName: string; category: string | null; quantity: number; unit: string; status: string; createdAt: string; updatedAt: string; companyName?: string; }
interface RequestDetail {
  id: string; productName: string; category: string | null; specifications: string | null;
  quantity: number; unit: string; targetPrice: number | null; originPreference: string | null;
  deliveryCountry: string | null; deliveryPoint: string | null; incoterms: string | null;
  deliveryTime: string | null; packaging: string | null; qualityRequirements: string | null;
  notes: string | null; status: string; createdAt: string; companyName?: string;
}
interface Quotation { id: string; quoteNumber: string; quoteDate: string; validUntil: string | null; productName: string; quantity: number; unitPrice: number; totalPrice: number; currency: string; incoterms: string | null; paymentTerms: string | null; deliveryTime: string | null; technicalTerms: string | null; notes: string | null; status: string; createdAt: string; }
interface Order { id: string; orderNumber: string; orderDate: string; productName: string; productCategory?: string | null; lotNumber?: string | null; specification?: string | null; qualityStatus?: string; qualityNote?: string | null; quantity: number; unitPrice?: number; totalPrice: number; currency: string; incoterms: string | null; deliveryAddress?: string | null; originCountry?: string | null; estimatedDelivery?: string | null; status: string; createdAt: string; companyName?: string; }
// M5: Dashboard v2
interface DashboardV2 {
  kpis: { totalOrders: number; activeOrders: number; deliveredOrders: number; inTransitOrders: number; totalVolume: number; paidAmount: number; outstandingAmount: number; pendingPaymentDeclarations: number; openTickets: number; upcomingDeliveries: number };
  currency: string;
  monthlyVolume: Array<{ month: string; count: number; volume: number }>;
  statusDistribution: Array<{ status: string; count: number }>;
  upcomingDeliveries: Array<{ id: string; orderNumber: string; productName: string; estimatedDelivery: string | null; status: string; companyName?: string }>;
  recentDocuments: Array<{ id: string; type: string; typeLabel: string; title: string; isDraft: boolean; currentVersion: number; orderNumber: string; createdAt: string; companyName?: string }>;
}
function useDashboardV2() {
  const [v2, setV2] = useState<DashboardV2 | null>(null);
  useEffect(() => { apiRequest('/api/portal/dashboard-v2').then(d => setV2(d)).catch(() => setV2(null)); }, []);
  return v2;
}

interface ShippingInfo { transportMode: string | null; carrier: string | null; forwarder: string | null; containerNumber: string | null; sealNumber: string | null; vesselName: string | null; bookingNumber: string | null; blNumber: string | null; loadingCountry: string | null; destinationCountry: string | null; loadingPort: string | null; destinationPort: string | null; etd: string | null; eta: string | null; actualDeparture: string | null; actualArrival: string | null; }

// M3: Ödemeler & Finans
interface PaymentEntry { id: string; installmentNo: number | null; amount: number; currency: string; kind: string; kindLabel: string; dueDate: string | null; status: string; statusLabel: string; declaredBy: string | null; declaredAt: string | null; declaredReference: string | null; declaredAmount: number | null; verifiedBy: string | null; verifiedAt: string | null; rejectReason: string | null; paidAt: string | null; note: string | null; createdAt: string; }
interface PaymentsSummary { total: number; paid: number; pending: number; balance: number; currency: string; }
interface InvoiceEntry { id: string; invoiceNumber: string; amount: number; currency: string; kind: string; kindLabel: string; dueDate: string | null; status: string; statusLabel: string; note: string | null; createdBy: string | null; createdAt: string; }
const PAYMENT_KIND_OPTIONS: [string, string][] = [['advance', 'Ön Ödeme'], ['interim', 'Ara Ödeme'], ['final', 'Son Ödeme']];
const PAYMENT_STATUS_TONES: Record<string, string> = {
  planned: 'bg-slate-100 text-slate-700 border-slate-300', awaited: 'bg-blue-50 text-blue-700 border-blue-200',
  declared: 'bg-amber-50 text-amber-800 border-amber-300', in_verification: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200', rejected: 'bg-red-50 text-red-700 border-red-200',
  completed: 'bg-green-100 text-green-800 border-green-300', overdue: 'bg-red-100 text-red-800 border-red-300',
  cancelled: 'bg-slate-200 text-slate-600 border-slate-300',
};

function fmtMoney(n: number, currency: string): string {
  return `${Number(n).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} ${currency}`;
}
interface TimelineEvent { id: string; status: string; note: string | null; createdBy: string | null; createdAt: string; }
interface OperationEntry { id: string; stage: string; status: string; plannedDate: string | null; actualDate: string | null; carrier: string | null; trackingNumber: string | null; location: string | null; note: string | null; createdBy: string | null; createdAt: string; }
interface DocVersion { id: string; versionNo: number; fileName: string | null; mimeType: string | null; sizeBytes: number | null; sizeLabel: string | null; hasFile: boolean; hasText: boolean; note: string | null; createdBy: string | null; createdAt: string; }
interface DocumentEntry { id: string; type: string; typeLabel: string; title: string; isDraft: boolean; validityDate: string | null; currentVersion: number; createdBy: string | null; createdAt: string; versions: DocVersion[]; }
interface NotificationEntry { id: string; orderId: string | null; title: string; message: string; level: string; read: boolean; createdAt: string; }

const STATUS_LABELS: Record<string, string> = {
  new: 'Yeni',
  quoted: 'Teklif Bekliyor',
  ordered: 'Sipariş Oluşturuldu',
  confirmed: 'Onaylandı',
  prepayment_pending: 'Ön Ödeme Bekleniyor',
  in_production: 'Üretimde',
  quality_check: 'Kalite Kontrolü',
  ready_to_ship: 'Sevkiyata Hazır',
  in_transit: 'Transit',
  delivered: 'Teslim Edildi',
  closed: 'Kapalı',
  cancelled: 'İptal Edildi',
};
const OPERATION_LABELS: Record<string, string> = {
  production: 'Üretim',
  quality_check: 'Kalite Kontrol',
  shipping: 'Sevkiyat',
  in_transit: 'Transit',
  delivered: 'Teslimat',
  closed: 'Kapalı',
};
const OPERATION_STATUS_LABELS: Record<string, string> = {
  pending: 'Beklemede',
  in_progress: 'Devam Ediyor',
  completed: 'Tamamlandı',
  delayed: 'Gecikti',
};
const DOCUMENT_ICONS: Record<string, string> = { invoice: '🧾', proforma_invoice: '🧾', commercial_invoice: '🧾', packing_list: '📦', bill_of_lading: '🚢', airway_bill: '✈️', cmr: '🚛', certificate_of_origin: '🌍', eur1: '🌍', atr: '🌍', insurance_certificate: '🛡️', inspection_certificate: '🔍', certificate_of_analysis: '🧪', phytosanitary_certificate: '🌿', fumigation_certificate: '🧯', customs_declaration: '🏛️', delivery_order: '📬', health_certificate: '🏥', certificate_of_free_sale: '🏷️', certificate: '✅', other: '📎' };
// M2: 19 ticari belge kategorisi (master prompt 5.3E)
const DOCUMENT_CATEGORY_OPTIONS: [string, string][] = [['proforma_invoice','Proforma Fatura'],['commercial_invoice','Ticari Fatura (CI)'],['packing_list','Çeki Listesi (PL)'],['bill_of_lading','Konşimento (B/L)'],['airway_bill','Hava Yolu Senedi (AWB)'],['cmr','CMR Karayolu Senedi'],['certificate_of_origin','Menşe Şahadetnamesi (CO)'],['eur1','EUR.1 Dolaşım Belgesi'],['atr','ATR Dolaşım Belgesi'],['insurance_certificate','Sigorta Poliçesi'],['inspection_certificate','Gözetim Raporu'],['certificate_of_analysis','Analiz Sertifikası (CoA)'],['phytosanitary_certificate','Fitosaniter Sertifika'],['fumigation_certificate','Fümigasyon Sertifikası'],['customs_declaration','Gümrük Beyannamesi'],['delivery_order','Teslim Emri (D/O)'],['health_certificate','Sağlık Sertifikası'],['certificate_of_free_sale','Serbest Satış Sertifikası'],['other','Diğer Belge']];
const ROLE_OPTIONS: { value: string; label: string }[] = [
  { value: 'company_owner', label: 'Firma Yöneticisi' },
  { value: 'company_admin', label: 'Firma Administratörü' },
  { value: 'purchasing_manager', label: 'Satın Alma Müdürü' },
  { value: 'finance_manager', label: 'Finans Sorumlusu' },
  { value: 'logistics_manager', label: 'Lojistik Sorumlusu' },
  { value: 'quality_manager', label: 'Kalite Kontrol Sorumlusu' },
  { value: 'viewer', label: 'İzleyici' },
];

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${String(d.getDate()).padStart(2,'0')}.${String(d.getMonth()+1).padStart(2,'0')}.${d.getFullYear()}`;
}
function formatDateTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${formatDate(iso)} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}
function statusTone(status: string): string {
  if (['delivered', 'closed'].includes(status)) return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (['confirmed', 'in_production', 'ready_to_ship', 'in_transit', 'quality_check', 'prepayment_pending'].includes(status)) return 'bg-blue-50 text-blue-700 border-blue-200';
  if (['new', 'quoted', 'ordered'].includes(status)) return 'bg-amber-50 text-amber-700 border-amber-200';
  return 'bg-slate-100 text-slate-600 border-slate-200';
}

/** EXIMERA Buyer Portal — FAZ 1 (temel sistem/RBAC/kullanıcı yönetimi) + FAZ 2 (teklif & sipariş).
 *  Kimlik doğrulama merkezi SQLite sessions; her veri başlatılabilir ve şirket bazlı izolasyonu server'da. */
export function BuyerPortal() {
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [me, setMe] = useState<PortalMe | null>(null);
  const [companyUsers, setCompanyUsers] = useState<CompanyUser[] | null>(null);
  const [requests, setRequests] = useState<QuotationRequest[] | null>(null);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [notifications, setNotifications] = useState<NotificationEntry[] | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [pkOpen, setPkOpen] = useState(false);
  const [activeNav, setActiveNav] = useState('dashboard');
  const [toast, setToast] = useState('');

  const isOwner = me?.user.role === 'company_owner';
  const isAdmin = me?.user.role === 'admin';

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = 'EXIMERA BUYER PORTAL — Giriş';
    let meta = document.head.querySelector('meta[name="robots"]');
    if (!meta) { meta = document.createElement('meta'); meta.setAttribute('name','robots'); document.head.appendChild(meta); }
    meta.setAttribute('content','noindex, nofollow');
    return () => { meta!.setAttribute('content','index, follow'); };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const flash = (msg: string) => setToast(msg);

  const loadPortal = async (): Promise<{ ok: boolean; error?: string }> => {
    try {
      const data = await apiRequest('/api/portal/me');
      setMe(data);
      setAuthed(true);
      await Promise.all([loadUsers(), loadRequests(), loadOrders(), loadNotifications()]);
      return { ok: true };
    } catch (err) {
      setAuthed(false);
      return { ok: false, error: err instanceof Error ? err.message : 'Bilinmeyen hata' };
    }
  };
  // Oturum kurulamadığında anlamlı ipucu: 401 çoğunlukla çerezin kaydedilemediğini/geri gönderilmediğini gösterir
  // (cross-site iframe'de üçüncü taraf çerez engelleme gibi). Tek retry: sunucu restart'ına denk gelen istek kurtarılır.
  const loadPortalWithRetry = async (): Promise<{ ok: boolean; error?: string }> => {
    const first = await loadPortal();
    if (first.ok) return first;
    await new Promise(resolve => setTimeout(resolve, 600));
    return loadPortal();
  };
  const portalLoadHint = (err?: string) => err && err.includes('401')
    ? 'Oturum çerezi kaydedilemedi/geri gönderilmedi (HTTP 401). Tarayıcı bu görünümde çerezleri engelliyor olabilir — sayfayı yeni sekmede açıp tekrar deneyin.'
    : 'Portal oturumu kurulamadı: ' + (err || 'bilinmeyen hata');
  const hasSessionCookie = async () => {
    // HttpOnly cookie JS'ten görünmez; server-side probe ile oturum geçerliliği soruluyor.
    try {
      const probe = await apiRequest('/api/portal/session');
      return !!probe.authenticated;
    } catch { return false; }
  };
  const loadUsers = async () => {
    if (!isOwner) { setCompanyUsers([]); return; }
    try { const r = await apiRequest('/api/portal/company-users'); setCompanyUsers(r.users); } catch { setCompanyUsers([]); }
  };
  const loadRequests = async () => {
    try { const r = await apiRequest('/api/portal/quotation-requests'); setRequests(r.requests); } catch { setRequests([]); }
  };
  const loadOrders = async () => {
    try { const r = await apiRequest('/api/portal/orders'); setOrders(r.orders); } catch { setOrders([]); }
  };
  const [notifMeta, setNotifMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const loadNotifications = async (page = 1, append = false) => {
    try {
      const r = await apiRequest(`/api/portal/notifications?page=${page}&pageSize=20`);
      setNotifications(prev => (append ? [...(prev || []), ...r.notifications] : r.notifications));
      setNotifMeta({ page: r.page, totalPages: r.totalPages, total: r.total });
    } catch { setNotifications([]); }
  };
  const markAllNotificationsRead = async () => {
    if (!notifications) return;
    await Promise.all(notifications.filter(n => !n.read).map(n =>
      apiRequest(`/api/portal/notifications/${n.id}/read`, { method: 'PATCH', body: '{}' }).catch(() => {})
    ));
    await loadNotifications(1);
  };

  useEffect(() => {
    (async () => {
      try {
        await initializeDatabaseState();
        if (await hasSessionCookie()) await loadPortal();
      } catch {
        setAuthed(false);
      } finally {
        setChecking(false);
      }
    })();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!username.trim()) { setLoginError('Kullanıcı adı girin.'); return; }
    if (!password) { setLoginError('Parola girin.'); return; }
    setLoginBusy(true);
    let loginOk = false;
    try {
      const loginData = await apiRequest('/api/storage/login', { method: 'POST', body: JSON.stringify({ username: username.trim(), password }) });
      if (loginData?.passkeyRequired && loginData.challengeId && loginData.options) {
        // Portal 2FA: parola doğru — WebAuthn doğrulaması bekleniyor.
        const { startAuthentication } = await import('@simplewebauthn/browser');
        const assertion = await startAuthentication({ optionsJSON: loginData.options });
        const verifyData = await apiRequest('/api/storage/passkey/portal-verify', { method: 'POST', body: JSON.stringify({ challengeId: loginData.challengeId, assertion }) });
        if (typeof verifyData?.token === 'string') setStoredAuthToken(verifyData.token);
      } else if (typeof loginData?.token === 'string') {
        setStoredAuthToken(loginData.token);
      }
      loginOk = true;
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Giriş başarısız.');
      setAuthed(false);
      setMe(null);
      return;
    }
    try {
      const result = await loadPortalWithRetry();
      if (!result.ok) {
        setLoginError(portalLoadHint(result.error));
        setAuthed(false);
      }
    } catch (err) {
      setLoginError('Giriş yapıldı ancak portal verisi yüklenemedi: ' + (err instanceof Error ? err.message : 'Bilinmeyen hata'));
      setAuthed(false);
      setMe(null);
    } finally {
      setLoginBusy(false);
    }
  };

  const handleLogout = async () => {
    try { await apiRequest('/api/storage/logout', { method: 'POST' }); } catch { /* ignore */ }
    clearStoredAuthToken();
    window.location.assign('/');
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="text-slate-400 text-sm font-mono">EXIMERA SUPPLY CHAIN — BUYER PORTAL</div>
      </div>
    );
  }

  if (!authed || !me) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute left-1/2 -translate-x-1/2 top-0 w-[700px] h-[350px] rounded-full blur-[120px] pointer-events-none" style={{ background: 'rgba(31,94,255,0.12)' }} />
        <div className="relative w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold tracking-[0.2em] uppercase mb-4">
              <ShieldCheck size={16} /> EXIMERA SUPPLY CHAIN
            </div>
            <h1 className="text-2xl font-extrabold text-white tracking-tight">Alıcı Portal Girişi</h1>
            <p className="mt-2 text-sm text-slate-400">Firma hesabınızla güvenli giriş yapın. Tüm ticari operasyonlarınızı tek merkezden yönetin.</p>
          </div>
          <form onSubmit={handleLogin} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 space-y-4 backdrop-blur">
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Kullanıcı Adı</label>
              <input
                value={username}
                onChange={e => setUsername(e.target.value)}
                autoComplete="username"
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-900/70 border border-white/10 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="Kullanıcı adınız"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 mb-1.5 uppercase tracking-wider">Parola <span className="font-normal normal-case text-slate-500">(opsiyonel)</span></label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-900/70 border border-white/10 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="Boş bırakılabilir"
              />
            </div>
            {loginError && (
              <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{loginError}</div>
            )}
            <button
              type="submit"
              disabled={loginBusy}
              className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold transition-colors disabled:opacity-60"
            >
              {loginBusy ? 'Giriş yapılıyor…' : 'Giriş Yap'}
            </button>
          </form>
          <p className="mt-5 text-center text-xs text-slate-600">
            Panel içerikleri arama motorlarına indekslenmez.
          </p>
        </div>
      </div>
    );
  }

  const perms = me?.my;
  const navItems = isAdmin ? [
    { id: 'dashboard', label: 'İç Birim Paneli', icon: ClipboardList },
    { id: 'requests', label: 'Gelen Talepler', icon: FileText },
    { id: 'orders', label: 'Sipariş Yönetimi', icon: Package },
    { id: 'companies', label: 'Alıcı Firmalar', icon: Building2 },
    { id: 'shipments', label: 'Sevkiyat', icon: Ship },
    { id: 'payments', label: 'Ödemeler', icon: Wallet },
    { id: 'documents', label: 'Belgeler', icon: FolderOpen },
    { id: 'quality', label: 'Ürün & Kalite', icon: BadgeCheck },
    { id: 'support', label: 'Destek Talepleri', icon: LifeBuoy },
    { id: 'reports', label: 'Raporlar', icon: BarChart3 },
    { id: 'aikurallari', label: 'AI Kuralları', icon: Bot },
    { id: 'ogrenme', label: 'Öğrenme', icon: Lightbulb },
    { id: 'yetkiler', label: 'Yetki Matrisi', icon: ShieldCheck },
  ] : ([
    { id: 'dashboard', label: 'Ana Dashboard', icon: ClipboardList, module: 'dashboard' },
    { id: 'requests', label: 'Teklif Talepleri', icon: FileText, module: 'requests' },
    { id: 'orders', label: 'Siparişlerim', icon: Package, module: 'orders' },
    { id: 'shipments', label: 'Sevkiyat', icon: Ship, module: 'shipments' },
    { id: 'payments', label: 'Ödemeler', icon: Wallet, module: 'payments' },
    { id: 'documents', label: 'Belgeler', icon: FolderOpen, module: 'documents' },
    { id: 'quality', label: 'Ürün & Kalite', icon: BadgeCheck, module: 'quality' },
    { id: 'support', label: 'Destek Talepleri', icon: LifeBuoy, module: 'support' },
    { id: 'reports', label: 'Raporlarım', icon: BarChart3, module: 'reports' },
    ...(isOwner ? [{ id: 'users', label: 'Kullanıcı Yönetimi', icon: UserCog }] : []),
  ] as Array<{ id: string; label: string; icon: typeof ClipboardList; module?: string }>).filter(item => !item.module || !perms || perms[item.module]?.v !== false);

  return (
    <div className="min-h-screen bg-slate-100 flex">
      {/* Sidebar */}
      <aside className={cn(
        'fixed lg:static inset-y-0 left-0 z-40 w-64 bg-[#0B1F3A] border-r border-white/5 flex flex-col transition-transform',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
      )}>
        <div className="h-16 flex items-center gap-2.5 px-5 border-b border-white/5">
          <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white font-black text-sm">E</div>
          <div className="leading-tight">
            <div className="text-white text-sm font-bold tracking-wide">EXIMERA</div>
            <div className="text-[10px] text-blue-400 font-mono tracking-[0.15em] uppercase">Buyer Portal</div>
          </div>
          <button className="ml-auto lg:hidden text-slate-500" onClick={() => setSidebarOpen(false)} aria-label="Menüyu kapat"><X size={18} /></button>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => { setActiveNav(item.id); setSidebarOpen(false); }}
                className={cn(
                  'w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors',
                  activeNav === item.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white hover:bg-white/5'
                )}
              >
                <Icon size={16} />
                {item.label}
              </button>
            );
          })}
        </nav>
        <div className="p-3 border-t border-white/5">
          <button onClick={handleLogout} className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-400 hover:text-red-400 hover:bg-white/5 transition-colors">
            <LogOut size={16} /> Çıkış Yap
          </button>
        </div>
      </aside>

      {sidebarOpen && <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center gap-3 px-4 lg:px-6 sticky top-0 z-20">
          <button className="lg:hidden text-slate-700" onClick={() => setSidebarOpen(true)} aria-label="Menüyu aç"><Menu size={20} /></button>
          <div className="flex items-center gap-2 text-sm font-bold text-slate-800">
            <Building2 size={16} className="text-blue-600" />
            <span className="hidden sm:inline">EXIMERA SUPPLY CHAIN — BUYER PORTAL</span>
            <span className="sm:hidden">Buyer Portal</span>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <button onClick={() => setPwOpen(true)} className="w-9 h-9 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors flex-shrink-0" aria-label="Parola değiştir" title="Parola Değiştir">
              <KeyRound size={16} />
            </button>
            <button onClick={() => setPkOpen(true)} className="w-9 h-9 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors flex-shrink-0" aria-label="Güvenlik anahtarları" title="Güvenlik Anahtarları (Passkey)">
              <Fingerprint size={16} />
            </button>
            <div className="relative flex-shrink-0">
              <button onClick={() => setNotifOpen(n => !n)} className="relative w-9 h-9 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50 transition-colors" aria-label="Bildirimler">
                <Bell size={16} />
                {notifications && notifications.some(n => !n.read) && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                    {notifications.filter(n => !n.read).length}
                  </span>
                )}
              </button>
              {notifOpen && notifications && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 max-h-96 overflow-auto rounded-xl border border-slate-200 bg-white shadow-lg z-50">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                    <span className="text-sm font-bold text-slate-900">Bildirimler</span>
                    {notifications.some(n => !n.read) && (
                      <div className="flex items-center gap-3">
                      <button onClick={() => { setNotifOpen(false); setPrefsOpen(true); }} className="text-xs font-bold text-slate-600 hover:text-blue-700">Tercihler</button>
                      <button onClick={markAllNotificationsRead} className="text-xs font-bold text-blue-600 hover:text-blue-700">Tümünü okundu işaretle</button>
                    </div>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="px-4 py-8 text-center text-sm text-slate-400">Henüz bildirim yok.</p>
                  ) : (
                    <>
                    <ul className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                      {notifications.map(n => (
                        <li key={n.id} className={cn('px-4 py-3', !n.read && 'bg-blue-50/40')}>
                          <div className="flex items-center gap-2">
                            {!n.read && <span className="w-2 h-2 rounded-full bg-blue-600 flex-shrink-0" />}
                            <span className="text-sm font-bold text-slate-900 flex-1">{n.title}</span>
                            <span className="text-[11px] text-slate-400">{formatDate(n.createdAt)}</span>
                          </div>
                          <p className="text-xs text-slate-600 mt-0.5 ml-3">{n.message}</p>
                        </li>
                      ))}
                    </ul>
                    {notifMeta.page < notifMeta.totalPages && (
                      <button onClick={() => void loadNotifications(notifMeta.page + 1, true)} className="w-full py-2.5 text-xs font-bold text-blue-600 hover:bg-blue-50 border-t border-slate-100">
                        Daha fazla göster ({notifMeta.total - notifications.length} / {notifMeta.total})
                      </button>
                    )}
                    </>
                  )}
                </div>
              )}
            </div>
            <div className="text-right hidden sm:block">
              <div className="text-xs font-bold text-slate-800">{me.user.username}</div>
              <div className="text-[11px] text-slate-500">{me.user.roleLabel}</div>
            </div>
            <div className="w-9 h-9 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center uppercase">
              {me.user.username.slice(0, 2)}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1200px] w-full mx-auto">
          {activeNav === 'dashboard' && (
            <Dashboard me={me} orders={orders ?? []} requests={requests ?? []} notifications={notifications ?? []} />
          )}
          {activeNav === 'requests' && (
            <RequestsScreen
              fetchPage={(sp) => apiRequest('/api/portal/quotation-requests?' + sp.toString())}
              onChanged={() => { void loadRequests(); void loadOrders(); void loadNotifications(1); }}
              flash={flash}
              isAdmin={isAdmin}
            />
          )}
          {activeNav === 'orders' && (
            <OrdersScreen
              fetchPage={(sp) => apiRequest('/api/portal/orders?' + sp.toString())}
              onChanged={() => { void loadOrders(); void loadNotifications(1); }}
              flash={flash}
              isAdmin={isAdmin}
            />
          )}
          {activeNav === 'shipments' && (
            <ShipmentsScreen isAdmin={isAdmin} />
          )}
          {activeNav === 'payments' && (
            <PaymentsOverviewScreen isAdmin={isAdmin} />
          )}
          {activeNav === 'documents' && (
            <DocumentsCenterScreen isAdmin={isAdmin} />
          )}
          {activeNav === 'quality' && (
            <QualityScreen isAdmin={isAdmin} />
          )}
          {activeNav === 'support' && (
            <TicketScreen
              fetchPage={(sp) => apiRequest('/api/portal/tickets?' + sp.toString())}
              orders={(orders ?? []) as Array<{ id: string; orderNumber: string }>}
              onChanged={() => { void loadNotifications(1); }}
              flash={flash}
              isAdmin={isAdmin}
            />
          )}
          {activeNav === 'reports' && (
            <ReportsScreen isAdmin={isAdmin} />
          )}
          {activeNav === 'aikurallari' && isAdmin && (
            <AiRulesPanel flash={flash} />
          )}
          {activeNav === 'ogrenme' && isAdmin && (
            <LearningPanel flash={flash} />
          )}
          {activeNav === 'yetkiler' && isAdmin && (
            <PermMatrixPanel flash={flash} />
          )}
          {activeNav === 'companies' && isAdmin && (
            <CompaniesScreen flash={flash} />
          )}
          {activeNav === 'users' && isOwner && (
            <UsersScreen
              users={companyUsers ?? []}
              onChanged={loadUsers}
              company={me.company}
              flash={flash}
            />
          )}
        </main>
      </div>

      <ChatPanel isAdmin={isAdmin} />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold px-4 py-3 shadow-2xl flex items-center gap-2">
          <Check size={16} className="text-emerald-400" /> {toast}
        </div>
      )}

      <PasswordModal
        open={pwOpen}
        onClose={() => setPwOpen(false)}
        onDone={async () => { setPwOpen(false); flash('Hesap ayarlarınız güncellendi.'); try { const d = await apiRequest('/api/portal/me'); setMe(d); } catch { /* ignore */ } }}
        email={me?.user?.email ?? null}
      />

      <PortalPasskeyModal
        open={pkOpen}
        onClose={() => setPkOpen(false)}
        flash={flash}
      />

      <NotificationPrefsModal
        open={prefsOpen}
        onClose={() => setPrefsOpen(false)}
        flash={flash}
      />
    </div>
  );
}

/* ── v39 P3.4: Bildirim tercihleri (kullanıcı baz; portal + e-posta) ── */
interface NotifEvent { key: string; label: string; group: string }
function NotificationPrefsModal({ open, onClose, flash }: { open: boolean; onClose: () => void; flash: (m: string) => void }) {
  const [events, setEvents] = useState<NotifEvent[]>([]);
  const [groups, setGroups] = useState<Array<{ key: string; label: string }>>([]);
  const [prefs, setPrefs] = useState<Record<string, { inApp: boolean; email: boolean }>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true); setError('');
    apiRequest('/api/portal/notification-preferences')
      .then((d) => { setEvents(d.events || []); setGroups(d.groups || []); setPrefs(d.prefs || {}); })
      .catch((e) => setError(e instanceof Error ? e.message : 'Tercihler yüklenemedi.'))
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  const toggle = (key: string, field: 'inApp' | 'email') => {
    setPrefs(p => ({ ...p, [key]: { inApp: p[key]?.inApp ?? true, email: p[key]?.email ?? true, [field]: !(p[key]?.[field] ?? true) } }));
  };
  const save = async () => {
    setBusy(true); setError('');
    try {
      await apiRequest('/api/portal/notification-preferences', { method: 'PUT', body: JSON.stringify({ prefs }) });
      flash('Bildirim tercihleri kaydedildi.');
      onClose();
    } catch (e) { setError(e instanceof Error ? e.message : 'Kaydedilemedi.'); }
    finally { setBusy(false); }
  };

  const chip = (on: boolean, onCls: string) => `w-9 text-center text-[10px] font-bold rounded-md border py-1 ${on ? onCls : 'bg-slate-100 text-slate-400 border-slate-200 hover:bg-slate-200'}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div className="w-full max-w-xl rounded-2xl bg-white shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="px-5 py-4 bg-[#0B1F3A] text-white flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold">Bildirim Tercihleri</h3>
            <p className="text-[11px] text-slate-300">Olay bazlı: portal bildirimi ve e-posta ayrı ayrı açılır/kapanır (kapatmadığınız takdirde açık varsayılır).</p>
          </div>
          <button onClick={onClose} aria-label="Kapat" className="text-slate-300 hover:text-white"><X size={18} /></button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto px-5 py-4">
          {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2 mb-3">{error}</div>}
          {loading && <p className="text-sm text-slate-400 py-6 text-center">Yükleniyor…</p>}
          {!loading && groups.map(g => (
            <div key={g.key} className="mb-4">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">{g.label}</div>
              <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
                {events.filter(ev => ev.group === g.key).map(ev => {
                  const p = prefs[ev.key] ?? { inApp: true, email: true };
                  return (
                    <div key={ev.key} className="flex items-center justify-between gap-3 px-3 py-2">
                      <span className="text-sm text-slate-700">{ev.label}</span>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button onClick={() => toggle(ev.key, 'inApp')} title="Portal bildirimi" className={chip(p.inApp, 'bg-emerald-50 text-emerald-700 border-emerald-200')}>{p.inApp ? 'Portal ✓' : 'Portal ✗'}</button>
                        <button onClick={() => toggle(ev.key, 'email')} title="E-posta" className={chip(p.email, 'bg-blue-50 text-blue-700 border-blue-200')}>{p.email ? 'E-posta ✓' : 'E-posta ✗'}</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <div className="px-5 py-3 border-t border-slate-200 flex justify-end gap-2 bg-slate-50">
          <button onClick={onClose} className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 text-xs font-bold hover:bg-white">Vazgeç</button>
          <button disabled={busy || loading} onClick={save} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">Tercihleri Kaydet</button>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────────── FAZ 1: Dashboard ───────────────────────────── */
function Dashboard({ me, orders, requests, notifications }: { me: PortalMe; orders: Order[]; requests: QuotationRequest[]; notifications: NotificationEntry[] }) {
  if (!me.company) return <InternalDashboard me={me} />;
  const [editing, setEditing] = useState(false);
  const [companyForm, setCompanyForm] = useState({ name: me.company.name, taxId: me.company.taxId || '', country: me.company.country || '', currency: me.company.currency });
  const [saving, setSaving] = useState(false);

  const saveCompany = async () => {
    setSaving(true);
    try {
      await apiRequest('/api/portal/company', { method: 'POST', body: JSON.stringify(companyForm) });
      setEditing(false);
      window.dispatchEvent(new Event('wxm_data_updated'));
    } catch (e) {
      alert(e instanceof Error ? e.message : 'Kaydedilemedi.');
    } finally { setSaving(false); }
  };

  const v2 = useDashboardV2();
  const toneMap: Record<string,string> = { blue: 'bg-blue-50 text-blue-600', emerald: 'bg-emerald-50 text-emerald-600', orange: 'bg-orange-50 text-orange-600', slate: 'bg-slate-100 text-slate-600' };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">{me.company.name}</h1>
        <p className="mt-1 text-sm text-slate-500">Alıcı portalı yönetim merkezi — ticari operasyonlarınızın tek kaynaklı (Single Source of Truth) görünümü.</p>
      </div>

      {v2 && <DashboardV2Section v2={v2} />}

      {notifications.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Son Bildirimler</h2>
            <span className="text-xs text-slate-500">{notifications.filter(n => !n.read).length} okunmuştur</span>
          </div>
          <ul className="space-y-2">
            {notifications.slice(0, 5).map(n => (
              <li key={n.id} className={cn('flex items-start gap-3 p-3 rounded-xl', !n.read ? 'bg-blue-50/50 border border-blue-100' : 'bg-slate-50 border border-slate-200')}>
                <span className={cn('w-2 h-2 rounded-full mt-1.5 flex-shrink-0', !n.read ? 'bg-blue-600' : 'bg-slate-300')} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">{n.title}</span>
                    <span className="text-[11px] text-slate-400">{formatDate(n.createdAt)}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Firma Profili</h2>
          {me.user.role === 'company_owner' && !editing && (
            <button onClick={() => setEditing(true)} className="text-xs font-bold text-blue-600 hover:text-blue-700">Düzenle</button>
          )}
        </div>
        {editing ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block"><span className="block text-xs text-slate-500 mb-1">Firma Adı</span>
                <input value={companyForm.name} onChange={e => setCompanyForm({ ...companyForm, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
              <label className="block"><span className="block text-xs text-slate-500 mb-1">Vergi Numarası</span>
                <input value={companyForm.taxId} onChange={e => setCompanyForm({ ...companyForm, taxId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
              <label className="block"><span className="block text-xs text-slate-500 mb-1">Ülke</span>
                <input value={companyForm.country} onChange={e => setCompanyForm({ ...companyForm, country: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
              <label className="block"><span className="block text-xs text-slate-500 mb-1">Para Birimi</span>
                <select value={companyForm.currency} onChange={e => setCompanyForm({ ...companyForm, currency: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                  <option value="USD">USD</option><option value="EUR">EUR</option><option value="TRY">TRY</option>
                </select></label>
            </div>
            <div className="flex gap-2">
              <button onClick={saveCompany} disabled={saving} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-bold disabled:opacity-60">{saving ? 'Kaydediliyor…' : 'Kaydet'}</button>
              <button onClick={() => setEditing(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">İptal</button>
            </div>
          </div>
        ) : (
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
            <div><dt className="text-slate-500">Firma</dt><dd className="font-semibold text-slate-900">{me.company.name}</dd></div>
            <div><dt className="text-slate-500">Vergi Numarası</dt><dd className="font-semibold text-slate-900">{me.company.taxId || '—'}</dd></div>
            <div><dt className="text-slate-500">Ülke</dt><dd className="font-semibold text-slate-900">{me.company.country || '—'}</dd></div>
            <div><dt className="text-slate-500">Para Birimi</dt><dd className="font-semibold text-slate-900">{me.company.currency}</dd></div>
            <div><dt className="text-slate-500">Kayıt Tarihi</dt><dd className="font-semibold text-slate-900">{formatDate(me.company.createdAt)}</dd></div>
            <div><dt className="text-slate-500">Portal Kullanıcısı</dt><dd className="font-semibold text-slate-900">{me.user.username} · {me.user.roleLabel}</dd></div>
          </dl>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">Son Siparişler</h2>
          {orders.length === 0 ? <p className="text-sm text-slate-400">Henüz sipariş yok. Teklif taleplerinizi oluşturun.</p> : (
            <ul className="space-y-2">
              {orders.slice(0, 5).map(o => (
                <li key={o.id} className="flex items-center gap-3 text-sm">
                  <span className="font-mono font-bold text-slate-900">{o.orderNumber}</span>
                  <span className="text-slate-500 truncate flex-1">{o.productName}</span>
                  <span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', statusTone(o.status))}>{STATUS_LABELS[o.status] || o.status}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-3">Teklif Talepleri</h2>
          {requests.length === 0 ? <p className="text-sm text-slate-400">Henüz talep yok. "Teklif Talepleri" bölümünden yeni talep oluşturun.</p> : (
            <ul className="space-y-2">
              {requests.slice(0, 5).map(r => (
                <li key={r.id} className="flex items-center gap-3 text-sm">
                  <span className="font-semibold text-slate-900 truncate flex-1">{r.productName}</span>
                  <span className="text-slate-400 text-xs">{r.quantity} {r.unit}</span>
                  <span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', statusTone(r.status))}>{STATUS_LABELS[r.status] || r.status}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5 flex items-start gap-3">
        <ShieldCheck size={20} className="text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-slate-700">
          <p className="font-bold text-slate-900 mb-1">Güvenli Alıcı Ortağı</p>
          <p>Bu portal, EXIMERA'nın yönettiği ticari operasyonlarınızın merkezi yönetim noktası. Teklif taleplerinizi gönderin, teklifleri onaylayın ve siparişlerinizi operation timeline üzerinden takip edin.</p>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────────── FAZ 2: Teklif Talepleri ───────────────────────────── */
function RequestsScreen({ fetchPage, onChanged, flash, isAdmin }: { fetchPage: (sp: URLSearchParams) => Promise<any>; onChanged: () => void; flash: (m: string) => void; isAdmin?: boolean }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ request: RequestDetail; quotations: Quotation[] } | null>(null);
  const [detailBusy, setDetailBusy] = useState(false);

  /* R6: sunucu taraflı liste (arama + durum filtresi + sayfalama) */
  const [list, setList] = useState<QuotationRequest[] | null>(null);
  const [listQ, setListQ] = useState('');
  const [listStatus, setListStatus] = useState('');
  const [listPage, setListPage] = useState(1);
  const [listMeta, setListMeta] = useState({ total: 0, totalPages: 1 });
  const [listLoading, setListLoading] = useState(true);

  const load = async () => {
    setListLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(listPage), pageSize: '10' });
      if (listQ.trim()) sp.set('q', listQ.trim());
      if (listStatus) sp.set('status', listStatus);
      const r = await fetchPage(sp);
      setList(r.requests || []);
      setListMeta({ total: r.total || 0, totalPages: r.totalPages || 1 });
    } catch { setList([]); }
    finally { setListLoading(false); }
  };

  useEffect(() => {
    const t = setTimeout(() => { void load(); }, listQ ? 300 : 0);
    return () => clearTimeout(t);
  }, [listQ, listStatus, listPage]);

  /* EXIMERA iç birimi: talebe teklif oluşturma */
  const [quoteForm, setQuoteForm] = useState({ quantity: '', unitPrice: '', currency: 'USD', validUntil: '', incoterms: 'FOB', paymentTerms: '', deliveryTime: '', technicalTerms: '', notes: '' });
  const [quoteSaving, setQuoteSaving] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);

  const openQuoteForm = () => {
    if (!detail) return;
    setQuoteForm({ quantity: String(detail.request.quantity), unitPrice: '', currency: 'USD', validUntil: '', incoterms: detail.request.incoterms || 'FOB', paymentTerms: '', deliveryTime: detail.request.deliveryTime || '', technicalTerms: '', notes: '' });
    setQuoteOpen(true);
  };

  const submitQuotation = async () => {
    if (!detail) return;
    if (!quoteForm.unitPrice || Number(quoteForm.unitPrice) <= 0) { flash('Birim fiyat girin.'); return; }
    setQuoteSaving(true);
    try {
      const body = {
        requestId: detail.request.id,
        quantity: Number(quoteForm.quantity) || detail.request.quantity,
        unitPrice: Number(quoteForm.unitPrice),
        currency: quoteForm.currency,
        validUntil: quoteForm.validUntil || undefined,
        incoterms: quoteForm.incoterms,
        paymentTerms: quoteForm.paymentTerms || undefined,
        deliveryTime: quoteForm.deliveryTime || undefined,
        technicalTerms: quoteForm.technicalTerms || undefined,
        notes: quoteForm.notes || undefined,
      };
      const r = await apiRequest('/api/portal/quotations', { method: 'POST', body: JSON.stringify(body) });
      flash(`Teklif gönderildi: ${r.quoteNumber}`);
      setQuoteOpen(false);
      await openDetail(detail.request.id);
      await onChanged();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Teklif oluşturulamadı.');
    } finally { setQuoteSaving(false); }
  };

  const [form, setForm] = useState({
    productName: '', category: '', specifications: '', quantity: '', unit: 'MT',
    targetPrice: '', originPreference: '', deliveryCountry: '', deliveryPoint: '',
    incoterms: 'FOB', deliveryTime: '', packaging: '', qualityRequirements: '', notes: '',
  });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!form.productName.trim() || !form.quantity || !form.unit.trim()) { setFormError('Ürün adı, miktar ve birim zorunlu.'); return; }
    setSubmitting(true);
    try {
      const r = await apiRequest('/api/portal/quotation-requests', { method: 'POST', body: JSON.stringify({ ...form, quantity: Number(form.quantity), targetPrice: form.targetPrice || undefined }) });
      flash('Teklif talebiniz gönderildi — EXIMERA satış ekibi değerlendiriyor.');
      setForm({ productName: '', category: '', specifications: '', quantity: '', unit: 'MT', targetPrice: '', originPreference: '', deliveryCountry: '', deliveryPoint: '', incoterms: 'FOB', deliveryTime: '', packaging: '', qualityRequirements: '', notes: '' });
      await onChanged();
      void load();
      if (r.id) { setSelectedId(r.id); }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Talep gönderilemedi.');
    } finally { setSubmitting(false); }
  };

  const openDetail = async (id: string) => {
    setSelectedId(id);
    setDetailBusy(true);
    try {
      const r = await apiRequest(`/api/portal/quotation-requests/${id}`);
      setDetail(r);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Detay açılamadı.');
    } finally { setDetailBusy(false); }
  };

  const approve = async (quoteId: string) => {
    setDetailBusy(true);
    try {
      await apiRequest(`/api/portal/quotations/${quoteId}/approve`, { method: 'POST', body: JSON.stringify({}) });
      flash('Teklif onaylandı — sipariş oluşturuldu.');
      await openDetail(selectedId!);
      await onChanged();
      void load();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Onay başarısız.');
    } finally { setDetailBusy(false); }
  };

  if (selectedId) {
    return (
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <button onClick={() => { setSelectedId(null); setDetail(null); }} className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">← Geri</button>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Talep Detayı</h1>
        </div>
        {detailBusy && <p className="text-sm text-slate-500">Yükleniyor…</p>}
        {detail && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Talep Bilgileri{detail.request.companyName ? ` — ${detail.request.companyName}` : ''}</h2>
                <span className={cn('text-xs font-bold px-2.5 py-1 rounded-full border', statusTone(detail.request.status))}>{STATUS_LABELS[detail.request.status] || detail.request.status}</span>
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
                <div><dt className="text-slate-500">Ürün</dt><dd className="font-semibold text-slate-900">{detail.request.productName}</dd></div>
                <div><dt className="text-slate-500">Kategori</dt><dd className="font-semibold text-slate-900">{detail.request.category || '—'}</dd></div>
                <div><dt className="text-slate-500">Miktar</dt><dd className="font-semibold text-slate-900">{detail.request.quantity} {detail.request.unit}</dd></div>
                <div><dt className="text-slate-500">Hedef Fiyat</dt><dd className="font-semibold text-slate-900">{detail.request.targetPrice ?? '—'}</dd></div>
                <div><dt className="text-slate-500">Menşe Tercihi</dt><dd className="font-semibold text-slate-900">{detail.request.originPreference || '—'}</dd></div>
                <div><dt className="text-slate-500">Teslim Şekli</dt><dd className="font-semibold text-slate-900">{detail.request.incoterms || '—'}</dd></div>
                <div><dt className="text-slate-500">Teslim Ülkesi</dt><dd className="font-semibold text-slate-900">{detail.request.deliveryCountry || '—'}</dd></div>
                <div><dt className="text-slate-500">Teslim Noktası</dt><dd className="font-semibold text-slate-900">{detail.request.deliveryPoint || '—'}</dd></div>
                <div><dt className="text-slate-500">Teslimat Zamanı</dt><dd className="font-semibold text-slate-900">{detail.request.deliveryTime || '—'}</dd></div>
                <div><dt className="text-slate-500">Ambalaj</dt><dd className="font-semibold text-slate-900">{detail.request.packaging || '—'}</dd></div>
                {detail.request.specifications && <div className="sm:col-span-2"><dt className="text-slate-500">Teknik Özellikler</dt><dd className="font-semibold text-slate-900">{detail.request.specifications}</dd></div>}
                {detail.request.qualityRequirements && <div className="sm:col-span-2"><dt className="text-slate-500">Kalite Gereklilikleri</dt><dd className="font-semibold text-slate-900">{detail.request.qualityRequirements}</dd></div>}
                {detail.request.notes && <div className="sm:col-span-2"><dt className="text-slate-500">Ek Notlar</dt><dd className="font-semibold text-slate-900">{detail.request.notes}</dd></div>}
              </dl>
            </div>

            {isAdmin && (
              <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-5 lg:p-6">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Teklif Oluştur (EXIMERA)</h2>
                  <button onClick={() => (quoteOpen ? setQuoteOpen(false) : openQuoteForm())} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1">
                    <Plus size={14} /> {quoteOpen ? 'Formu Kapat' : 'Yeni Teklif'}
                  </button>
                </div>
                {quoteOpen && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <label className="block"><span className="block text-xs text-slate-500 mb-1">Miktar</span>
                        <input type="number" min="0.001" step="any" value={quoteForm.quantity} onChange={e => setQuoteForm({ ...quoteForm, quantity: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
                      <label className="block"><span className="block text-xs text-slate-500 mb-1">Birim Fiyat *</span>
                        <input type="number" min="0" step="any" value={quoteForm.unitPrice} onChange={e => setQuoteForm({ ...quoteForm, unitPrice: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
                      <label className="block"><span className="block text-xs text-slate-500 mb-1">Para Birimi</span>
                        <select value={quoteForm.currency} onChange={e => setQuoteForm({ ...quoteForm, currency: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="USD">USD</option><option value="EUR">EUR</option><option value="TRY">TRY</option>
                        </select></label>
                      <label className="block"><span className="block text-xs text-slate-500 mb-1">Geçerlilik Tarihi</span>
                        <input type="date" value={quoteForm.validUntil} onChange={e => setQuoteForm({ ...quoteForm, validUntil: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
                      <label className="block"><span className="block text-xs text-slate-500 mb-1">Incoterms</span>
                        <select value={quoteForm.incoterms} onChange={e => setQuoteForm({ ...quoteForm, incoterms: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="FOB">FOB</option><option value="CIF">CIF</option><option value="EXW">EXW</option>
                          <option value="DDP">DDP</option><option value="DAP">DAP</option><option value="FCA">FCA</option>
                        </select></label>
                      <label className="block"><span className="block text-xs text-slate-500 mb-1">Teslimat</span>
                        <input value={quoteForm.deliveryTime} onChange={e => setQuoteForm({ ...quoteForm, deliveryTime: e.target.value })} placeholder="Örn: 30 gün içinde" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
                      <label className="block sm:col-span-3"><span className="block text-xs text-slate-500 mb-1">Ödeme Şartları</span>
                        <input value={quoteForm.paymentTerms} onChange={e => setQuoteForm({ ...quoteForm, paymentTerms: e.target.value })} placeholder="Örn: %30 peşin, %70 sevk öncesi" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
                      <label className="block sm:col-span-3"><span className="block text-xs text-slate-500 mb-1">Teknik Şartlar</span>
                        <textarea value={quoteForm.technicalTerms} onChange={e => setQuoteForm({ ...quoteForm, technicalTerms: e.target.value })} rows={2} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
                      <label className="block sm:col-span-3"><span className="block text-xs text-slate-500 mb-1">Not</span>
                        <textarea value={quoteForm.notes} onChange={e => setQuoteForm({ ...quoteForm, notes: e.target.value })} rows={2} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
                    </div>
                    <div className="flex justify-end">
                      <button onClick={submitQuotation} disabled={quoteSaving} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-60">
                        {quoteSaving ? 'Gönderiliyor…' : 'Teklifi Gönder'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Teklifler</h2>
              {detail.quotations.length === 0 ? <p className="text-sm text-slate-400">{isAdmin ? 'Bu talep için henüz teklif yok — yukarıdan teklif oluşturabilirsiniz.' : 'Bu talep için henüz teklif yok. EXIMERA satış ekibi teklif hazırladıkça burada görünecek.'}</p> : (
                <div className="space-y-4">
                  {detail.quotations.map(q => (
                    <div key={q.id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex flex-wrap items-center gap-3 mb-3">
                        <span className="font-mono font-bold text-slate-900">{q.quoteNumber}</span>
                        <span className="text-xs text-slate-500">{formatDate(q.quoteDate)}</span>
                        <span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', statusTone(q.status))}>{STATUS_LABELS[q.status] || q.status}</span>
                        {q.status === 'sent' && !isAdmin && (
                          <button onClick={() => approve(q.id)} disabled={detailBusy} className="ml-auto px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-60 flex items-center gap-1">
                            <Check size={14} /> Teklif Onayla
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm mb-3">
                        <div><div className="text-xs text-slate-500">Birim Fiyat</div><div className="font-bold text-slate-900">{q.unitPrice} {q.currency}</div></div>
                        <div><div className="text-xs text-slate-500">Miktar</div><div className="font-bold text-slate-900">{q.quantity}</div></div>
                        <div><div className="text-xs text-slate-500">Toplam</div><div className="font-bold text-slate-900">{q.totalPrice} {q.currency}</div></div>
                        <div><div className="text-xs text-slate-500">Incoterms</div><div className="font-bold text-slate-900">{q.incoterms || '—'}</div></div>
                      </div>
                      {q.paymentTerms && <p className="text-xs text-slate-600"><span className="font-bold">Ödeme Şartları:</span> {q.paymentTerms}</p>}
                      {q.deliveryTime && <p className="text-xs text-slate-600"><span className="font-bold">Teslimat:</span> {q.deliveryTime}</p>}
                      {q.technicalTerms && <p className="text-xs text-slate-600 mt-1"><span className="font-bold">Teknik Şartlar:</span> {q.technicalTerms}</p>}
                      {q.notes && <p className="text-xs text-slate-600 mt-1"><span className="font-bold">Not:</span> {q.notes}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">{isAdmin ? 'Gelen Teklif Talepleri' : 'Teklif Talepleri'}</h1>
        <p className="mt-1 text-sm text-slate-500">{isAdmin ? 'Tüm alıcı firmaların talepleri — teklif oluşturup yönetin.' : "EXIMERA'ya yeni ticari talepler oluşturun. Talebiniz değerlendirilerek teklif getirilecek."}</p>
      </div>

      {!isAdmin && (
      <form onSubmit={submitRequest} className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Yeni Talep Oluştur</h2>
        {formError && <div className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{formError}</div>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Ürün Adı *</span>
            <input value={form.productName} onChange={e => setForm({ ...form, productName: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder="Örn: Kahve çeşidi" /></label>
          <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Kategori</span>
            <input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
          <label className="block sm:col-span-2"><span className="block text-xs font-bold text-slate-600 mb-1">Teknik Özellikler</span>
            <textarea value={form.specifications} onChange={e => setForm({ ...form, specifications: e.target.value })} rows={2} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
          <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Miktar *</span>
            <input type="number" min="0.001" step="any" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
          <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Birim *</span>
            <input value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder="MT / KG / Adet" /></label>
          <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Hedef Fiyat (isteğinize göre)</span>
            <input type="number" min="0" step="any" value={form.targetPrice} onChange={e => setForm({ ...form, targetPrice: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
          <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Menşe Tercihi</span>
            <input value={form.originPreference} onChange={e => setForm({ ...form, originPreference: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder="Örn: Vietnam" /></label>
          <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Hedef Teslim Ülkesi</span>
            <input value={form.deliveryCountry} onChange={e => setForm({ ...form, deliveryCountry: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
          <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Teslim Noktası</span>
            <input value={form.deliveryPoint} onChange={e => setForm({ ...form, deliveryPoint: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
          <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Teslim Şekli (Incoterms)</span>
            <select value={form.incoterms} onChange={e => setForm({ ...form, incoterms: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
              <option value="FOB">FOB</option><option value="CIF">CIF</option><option value="EXW">EXW</option>
              <option value="DDP">DDP</option><option value="DAP">DAP</option><option value="FCA">FCA</option>
            </select></label>
          <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Teslimat Zamanı</span>
            <input value={form.deliveryTime} onChange={e => setForm({ ...form, deliveryTime: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" placeholder="Örn: 30 gün içinde" /></label>
          <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Ambalaj Gereksinimi</span>
            <input value={form.packaging} onChange={e => setForm({ ...form, packaging: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
          <label className="block sm:col-span-2"><span className="block text-xs font-bold text-slate-600 mb-1">Kalite Sertifika Gereksinimleri</span>
            <textarea value={form.qualityRequirements} onChange={e => setForm({ ...form, qualityRequirements: e.target.value })} rows={2} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
          <label className="block sm:col-span-2"><span className="block text-xs font-bold text-slate-600 mb-1">Ek Açıklamalar</span>
            <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
        </div>
        <button type="submit" disabled={submitting} className="mt-4 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold flex items-center gap-2 disabled:opacity-60">
          <Plus size={16} /> {submitting ? 'Gönderiliyor…' : 'Talep Gönder'}
        </button>
      </form>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center gap-3">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">{isAdmin ? 'Tüm Talepler' : 'Talepleriniz'}</h2>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <input value={listQ} onChange={e => { setListQ(e.target.value); setListPage(1); }} placeholder="Ürün/firma ara…" className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
            <select value={listStatus} onChange={e => { setListStatus(e.target.value); setListPage(1); }} className="px-3 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
              <option value="">Tüm durumlar</option>
              {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
        </div>
        {listLoading ? <p className="px-5 py-8 text-center text-sm text-slate-400">Yükleniyor…</p> : (list || []).length === 0 ? <p className="px-5 py-8 text-center text-sm text-slate-400">{listQ || listStatus ? 'Filtreye uyan talep bulunamadı.' : 'Henüz talep bulunmuyor.'}</p> : (
          <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3">Ürün</th>
                  {isAdmin && <th className="px-5 py-3">Firma</th>}
                  <th className="px-5 py-3">Miktar</th>
                  <th className="px-5 py-3">Durum</th>
                  <th className="px-5 py-3">Tarih</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(list || []).map(r => (
                  <tr key={r.id} className="bg-white hover:bg-slate-50 cursor-pointer" onClick={() => openDetail(r.id)}>
                    <td className="px-5 py-3 font-semibold text-slate-900">{r.productName}</td>
                    {isAdmin && <td className="px-5 py-3 text-slate-600">{r.companyName || '—'}</td>}
                    <td className="px-5 py-3 text-slate-600">{r.quantity} {r.unit}</td>
                    <td className="px-5 py-3"><span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', statusTone(r.status))}>{STATUS_LABELS[r.status] || r.status}</span></td>
                    <td className="px-5 py-3 text-slate-500">{formatDate(r.createdAt)}</td>
                    <td className="px-5 py-3 text-right"><ChevronRight size={16} className="inline text-slate-400" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>{listMeta.total} kayıt · sayfa {listPage}/{listMeta.totalPages}</span>
            <div className="flex gap-2">
              <button onClick={() => setListPage(p => Math.max(1, p - 1))} disabled={listPage <= 1} className="px-3 py-1.5 rounded-lg border border-slate-300 font-bold disabled:opacity-40">← Önceki</button>
              <button onClick={() => setListPage(p => Math.min(listMeta.totalPages, p + 1))} disabled={listPage >= listMeta.totalPages} className="px-3 py-1.5 rounded-lg border border-slate-300 font-bold disabled:opacity-40">Sonraki →</button>
            </div>
          </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ───────────────────────────── FAZ 2: Siparişlerim ───────────────────────────── */
function OrdersScreen({ fetchPage, onChanged, flash, isAdmin }: { fetchPage: (sp: URLSearchParams) => Promise<any>; onChanged: () => void; flash: (m: string) => void; isAdmin: boolean }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ order: Order; shipping: ShippingInfo; timeline: TimelineEvent[] } | null>(null);
  const [operations, setOperations] = useState<OperationEntry[] | null>(null);
  const [documents, setDocuments] = useState<DocumentEntry[] | null>(null);
  const [payments, setPayments] = useState<PaymentEntry[]>([]);
  const [paymentsSummary, setPaymentsSummary] = useState<PaymentsSummary | null>(null);
  const [invoices, setInvoices] = useState<InvoiceEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [detailTab, setDetailTab] = useState<'overview' | 'shipping' | 'timeline' | 'documents' | 'finance' | 'quality' | 'inspections'>('overview');

  /* R6: sunucu taraflı liste (arama + durum filtresi + sayfalama) */
  const [list, setList] = useState<Order[] | null>(null);
  const [listQ, setListQ] = useState('');
  const [listStatus, setListStatus] = useState('');
  const [listPage, setListPage] = useState(1);
  const [listMeta, setListMeta] = useState({ total: 0, totalPages: 1 });
  const [listLoading, setListLoading] = useState(true);

  const load = async () => {
    setListLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(listPage), pageSize: '10' });
      if (listQ.trim()) sp.set('q', listQ.trim());
      if (listStatus) sp.set('status', listStatus);
      const r = await fetchPage(sp);
      setList(r.orders || []);
      setListMeta({ total: r.total || 0, totalPages: r.totalPages || 1 });
    } catch { setList([]); }
    finally { setListLoading(false); }
  };

  useEffect(() => {
    const t = setTimeout(() => { void load(); }, listQ ? 300 : 0);
    return () => clearTimeout(t);
  }, [listQ, listStatus, listPage]);

  const openDetail = async (id: string) => {
    setSelectedId(id);
    setBusy(true);
    setOperations(null);
    setDocuments(null);
    setDetailTab('overview');
    try {
      const [r, ops, docs, pays, invs] = await Promise.all([
        apiRequest(`/api/portal/orders/${id}`),
        apiRequest(`/api/portal/orders/${id}/operations`).catch(() => ({ operations: [] as OperationEntry[] })),
        apiRequest(`/api/portal/orders/${id}/documents`).catch(() => ({ documents: [] as DocumentEntry[] })),
        apiRequest(`/api/portal/orders/${id}/payments`).catch(() => ({ payments: [] as PaymentEntry[], summary: null as PaymentsSummary | null })),
        apiRequest(`/api/portal/orders/${id}/invoices`).catch(() => ({ invoices: [] as InvoiceEntry[] })),
      ]);
      setDetail(r);
      setOperations(ops.operations || []);
      setDocuments(docs.documents || []);
      setPayments(pays.payments || []);
      setPaymentsSummary(pays.summary || null);
      setInvoices(invs.invoices || []);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Detay açılamadı.');
    } finally { setBusy(false); }
  };

  const changeStatus = async (status: string, note: string) => {
    if (!detail) return;
    setBusy(true);
    try {
      await apiRequest(`/api/portal/orders/${detail.order.id}/status`, { method: 'PATCH', body: JSON.stringify({ status, note }) });
      flash(`Durum güncellendi: ${STATUS_LABELS[status] || status}`);
      await openDetail(detail.order.id);
      await onChanged();
      void load();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Güncelleme başarısız.');
    } finally { setBusy(false); }
  };

  const confirmDelivery = async (note: string, location: string) => {
    if (!detail) return;
    setBusy(true);
    try {
      await apiRequest(`/api/portal/orders/${detail.order.id}/confirm-delivery`, { method: 'POST', body: JSON.stringify({ note, location }) });
      flash('Teslimat onaylandı — kargo teslim alındı.');
      await openDetail(detail.order.id);
      await onChanged();
      void load();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Teslimat onayı başarısız.');
    } finally { setBusy(false); }
  };

  // EXIMERA iç birimi: operasyon/belge yönetim state'leri
  const [opForm, setOpForm] = useState({ stage: 'production', status: 'in_progress', plannedDate: '', actualDate: '', carrier: '', trackingNumber: '', location: '', note: '' });
  const [docForm, setDocForm] = useState({ type: 'commercial_invoice', title: '', validityDate: '', note: '', isDraft: false });
  const [docFile, setDocFile] = useState<File | null>(null);
  const [opSaving, setOpSaving] = useState(false);
  const [docSaving, setDocSaving] = useState(false);
  // M2: sürüm yükleme + belge meta düzenleme state'leri
  const [docBusy, setDocBusy] = useState(false);
  const [versionDocId, setVersionDocId] = useState<string | null>(null);
  const [versionFile, setVersionFile] = useState<File | null>(null);
  const [versionNote, setVersionNote] = useState('');
  const [editDocId, setEditDocId] = useState<string | null>(null);
  const [editDocForm, setEditDocForm] = useState({ type: 'other', title: '', validityDate: '', isDraft: false });

  const saveOperation = async () => {
    if (!detail) return;
    setOpSaving(true);
    try {
      await apiRequest(`/api/portal/orders/${detail.order.id}/operations`, { method: 'POST', body: JSON.stringify(opForm) });
      flash(`Operasyon güncellendi: ${OPERATION_LABELS[opForm.stage] || opForm.stage}`);
      await openDetail(detail.order.id);
      setOpForm({ stage: 'production', status: 'in_progress', plannedDate: '', actualDate: '', carrier: '', trackingNumber: '', location: '', note: '' });
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Operasyon eklenemedi.');
    } finally { setOpSaving(false); }
  };

  const saveDocument = async () => {
    if (!detail) return;
    if (!docForm.title.trim()) { flash('Belge başlığı girin.'); return; }
    if (!docFile) { flash('Bir dosya seçin (en fazla 10 MB).'); return; }
    setDocSaving(true);
    try {
      const fd = new FormData();
      fd.set('type', docForm.type);
      fd.set('title', docForm.title);
      fd.set('validityDate', docForm.validityDate);
      fd.set('note', docForm.note);
      fd.set('isDraft', docForm.isDraft ? 'true' : 'false');
      fd.set('file', docFile);
      const res = await fetch(`/api/portal/orders/${detail.order.id}/documents`, { method: 'POST', credentials: 'same-origin', headers: { 'X-WXM-Request': '1' }, body: fd });
      const body = await res.json().catch(() => ({} as Record<string, string>));
      if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
      flash(`Belge yüklendi: ${docForm.title}`);
      await openDetail(detail.order.id);
      setDocForm({ type: 'commercial_invoice', title: '', validityDate: '', note: '', isDraft: false });
      setDocFile(null);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Belge eklenemedi.');
    } finally { setDocSaving(false); }
  };

  // M2: yeni belge sürümü yükle (EXIMERA iç birimi)
  const uploadVersion = async (docId: string) => {
    if (!detail) return;
    if (!versionFile) { flash('Sürüm için bir dosya seçin.'); return; }
    setDocBusy(true);
    try {
      const fd = new FormData();
      fd.set('file', versionFile);
      fd.set('note', versionNote);
      const res = await fetch(`/api/portal/documents/${docId}/versions`, { method: 'POST', credentials: 'same-origin', headers: { 'X-WXM-Request': '1' }, body: fd });
      const body = await res.json().catch(() => ({} as Record<string, string>));
      if (!res.ok) throw new Error(body.error || `HTTP ${res.status}`);
      flash(`Yeni sürüm yüklendi (v${body.versionNo}).`);
      setVersionDocId(null);
      setVersionFile(null);
      setVersionNote('');
      await openDetail(detail.order.id);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Sürüm yüklenemedi.');
    } finally { setDocBusy(false); }
  };

  // M2: belge meta verisi güncelle (EXIMERA iç birimi)
  const saveDocMeta = async (docId: string) => {
    if (!detail) return;
    setDocBusy(true);
    try {
      await apiRequest(`/api/portal/documents/${docId}`, { method: 'PATCH', body: JSON.stringify({ type: editDocForm.type, title: editDocForm.title, isDraft: editDocForm.isDraft, validityDate: editDocForm.validityDate }) });
      flash('Belge güncellendi.');
      setEditDocId(null);
      await openDetail(detail.order.id);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Belge güncellenemedi.');
    } finally { setDocBusy(false); }
  };

  // M2: belge sil (EXIMERA iç birimi)
  const deleteDoc = async (docId: string, title: string) => {
    if (!detail) return;
    if (!window.confirm(`"${title}" belgesini silmek istediğinize emin misiniz?`)) return;
    setDocBusy(true);
    try {
      await apiRequest(`/api/portal/documents/${docId}`, { method: 'DELETE' });
      flash('Belge silindi.');
      await openDetail(detail.order.id);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Belge silinemedi.');
    } finally { setDocBusy(false); }
  };

  // ── M3: Ödemeler & Finans ──
  const [payDeclareId, setPayDeclareId] = useState<string | null>(null);
  const [payDeclareForm, setPayDeclareForm] = useState({ amount: '', reference: '', note: '' });
  const [payPlanForm, setPayPlanForm] = useState({ kind: 'advance', amount: '', dueDate: '', note: '' });
  const [invoiceForm, setInvoiceForm] = useState({ invoiceNumber: '', amount: '', kind: 'final', dueDate: '', note: '' });
  const [finBusy, setFinBusy] = useState(false);
  // M5: Ürün & kalite state
  const [qualityForm, setQualityForm] = useState<{ lotNumber: string; specification: string; qualityStatus: string; qualityNote: string } | null>(null);
  const [qualityBusy, setQualityBusy] = useState(false);

  const saveQuality = async () => {
    if (!detail || !qualityForm) return;
    setQualityBusy(true);
    try {
      await apiRequest(`/api/portal/orders/${detail.order.id}/product-quality`, { method: 'PATCH', body: JSON.stringify(qualityForm) });
      flash('Ürün & kalite bilgileri güncellendi.');
      setQualityForm(null);
      await openDetail(detail.order.id);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Güncellenemedi.');
    } finally { setQualityBusy(false); }
  };

  const refreshFinance = async () => {
    if (!detail) return;
    const [pays, invs] = await Promise.all([
      apiRequest(`/api/portal/orders/${detail.order.id}/payments`),
      apiRequest(`/api/portal/orders/${detail.order.id}/invoices`).catch(() => ({ invoices: [] as InvoiceEntry[] })),
    ]);
    setPayments(pays.payments || []);
    setPaymentsSummary(pays.summary || null);
    setInvoices(invs.invoices || []);
  };

  // Alıcı ödeme bildirimi (bildirim ≠ onay — EXIMERA doğrulayacak)
  const declarePayment = async (paymentId: string) => {
    if (!detail) return;
    setFinBusy(true);
    try {
      await apiRequest(`/api/portal/payments/${paymentId}`, { method: 'PATCH', body: JSON.stringify({ action: 'declare', amount: payDeclareForm.amount || undefined, reference: payDeclareForm.reference, note: payDeclareForm.note }) });
      flash('Ödeme bildiriminiz alındı — EXIMERA doğrulaması sonrası onaylanır.');
      setPayDeclareId(null);
      setPayDeclareForm({ amount: '', reference: '', note: '' });
      await refreshFinance();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Ödeme bildirilemedi.');
    } finally { setFinBusy(false); }
  };

  // EXIMERA iç birimi: ödeme durumu makinesi aksiyonları
  const paymentAction = async (paymentId: string, action: string, reason?: string) => {
    if (!detail) return;
    setFinBusy(true);
    try {
      await apiRequest(`/api/portal/payments/${paymentId}`, { method: 'PATCH', body: JSON.stringify({ action, reason }) });
      flash('Ödeme kaydı güncellendi.');
      await refreshFinance();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Ödeme güncellenemedi.');
    } finally { setFinBusy(false); }
  };

  // EXIMERA iç birimi: taksit/ödeme satırı ekle
  const createPaymentPlan = async () => {
    if (!detail) return;
    if (!payPlanForm.amount || Number(payPlanForm.amount) <= 0) { flash('Geçerli bir tutar girin.'); return; }
    setFinBusy(true);
    try {
      await apiRequest(`/api/portal/orders/${detail.order.id}/payments`, { method: 'POST', body: JSON.stringify({ items: [{ kind: payPlanForm.kind, amount: payPlanForm.amount, dueDate: payPlanForm.dueDate, note: payPlanForm.note }] }) });
      flash('Ödeme kalemi eklendi.');
      setPayPlanForm({ kind: 'advance', amount: '', dueDate: '', note: '' });
      await refreshFinance();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Ödeme kalemi eklenemedi.');
    } finally { setFinBusy(false); }
  };

  // EXIMERA iç birimi: fatura kes
  const createInvoice = async () => {
    if (!detail) return;
    if (!invoiceForm.invoiceNumber.trim()) { flash('Fatura numarası girin.'); return; }
    if (!invoiceForm.amount || Number(invoiceForm.amount) <= 0) { flash('Geçerli bir tutar girin.'); return; }
    setFinBusy(true);
    try {
      await apiRequest(`/api/portal/orders/${detail.order.id}/invoices`, { method: 'POST', body: JSON.stringify(invoiceForm) });
      flash(`Fatura kesildi: ${invoiceForm.invoiceNumber}`);
      setInvoiceForm({ invoiceNumber: '', amount: '', kind: 'final', dueDate: '', note: '' });
      await refreshFinance();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Fatura oluşturulamadı.');
    } finally { setFinBusy(false); }
  };

  // EXIMERA iç birimi: fatura durum güncelle
  const setInvoiceStatus = async (invoiceId: string, status: string) => {
    if (!detail) return;
    setFinBusy(true);
    try {
      await apiRequest(`/api/portal/invoices/${invoiceId}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      flash('Fatura güncellendi.');
      await refreshFinance();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Fatura güncellenemedi.');
    } finally { setFinBusy(false); }
  };

  if (selectedId) {
    return (
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <button onClick={() => { setSelectedId(null); setDetail(null); }} className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">← Geri</button>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Sipariş Detay</h1>
        </div>
        {busy && <p className="text-sm text-slate-500">Yükleniyor…</p>}
        {detail && (
          <div className="space-y-5">
            <div className="flex flex-wrap gap-2">
              {([['overview','Genel Bakış'],['shipping','Sevkiyat Bilgileri'],['timeline','Operasyon Takvimi'],['documents','Belgeler'],['finance','Ödemeler'],['quality','Ürün & Kalite'],['inspections','Gözetim & Numune']] as const).map(([k, label]) => (
                <button key={k} onClick={() => setDetailTab(k)} className={cn('px-4 py-2 rounded-lg text-sm font-bold transition-colors', detailTab === k ? 'bg-blue-600 text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50')}>
                  {label}
                </button>
              ))}
            </div>
            {detailTab === 'overview' && (
            <>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <span className="font-mono font-bold text-lg text-slate-900">{detail.order.orderNumber}</span>
                <span className={cn('text-xs font-bold px-2.5 py-1 rounded-full border', statusTone(detail.order.status))}>{STATUS_LABELS[detail.order.status] || detail.order.status}</span>
                <span className="ml-auto text-xs text-slate-500">{formatDate(detail.order.orderDate)}</span>
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
                <div><dt className="text-slate-500">Ürün</dt><dd className="font-semibold text-slate-900">{detail.order.productName}</dd></div>
                <div><dt className="text-slate-500">Miktar</dt><dd className="font-semibold text-slate-900">{detail.order.quantity}</dd></div>
                <div><dt className="text-slate-500">Birim Fiyat</dt><dd className="font-semibold text-slate-900">{detail.order.unitPrice ?? '—'}</dd></div>
                <div><dt className="text-slate-500">Toplam Tutar</dt><dd className="font-semibold text-slate-900">{detail.order.totalPrice} {detail.order.currency}</dd></div>
                <div><dt className="text-slate-500">Teslim Şekli</dt><dd className="font-semibold text-slate-900">{detail.order.incoterms || '—'}</dd></div>
                <div><dt className="text-slate-500">Menşe Ülkesi</dt><dd className="font-semibold text-slate-900">{detail.order.originCountry || '—'}</dd></div>
                <div><dt className="text-slate-500">Teslimat Adresi</dt><dd className="font-semibold text-slate-900">{detail.order.deliveryAddress || '—'}</dd></div>
                <div><dt className="text-slate-500">Tahmini Teslim</dt><dd className="font-semibold text-slate-900">{detail.order.estimatedDelivery || '—'}</dd></div>
              </dl>
            </div>

            <StatusUpdater order={detail.order} busy={busy} onChange={changeStatus} onConfirmDelivery={confirmDelivery} />
            </>
            )}

            {detailTab === 'shipping' && (
              <ShippingSection
                order={detail.order}
                shipping={detail.shipping}
                isAdmin={isAdmin}
                onChanged={() => { void openDetail(detail.order.id); void onChanged(); }}
                flash={flash}
              />
            )}

            {detailTab === 'timeline' && (
            <>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Operasyon Takvimi</h2>
              {detail.timeline.length === 0 ? <p className="text-sm text-slate-400">Kronolojik kayıt yok.</p> : (
                <ol className="relative border-l-2 border-slate-200 ml-2 space-y-5">
                  {detail.timeline.map(t => (
                    <li key={t.id} className="ml-4">
                      <span className={cn('absolute -left-[9px] w-3.5 h-3.5 rounded-full ring-2 ring-white', statusTone(t.status).split(' ')[0].replace('bg-', 'bg-'))} />
                      <div className="flex items-center gap-2">
                        <span className={cn('text-xs font-bold px-2 py-0.5 rounded-full border', statusTone(t.status))}>{STATUS_LABELS[t.status] || t.status}</span>
                        <span className="text-xs text-slate-400">{formatDateTime(t.createdAt)}</span>
                      </div>
                      {t.note && <p className="text-sm text-slate-700 mt-1">{t.note}</p>}
                      {t.createdBy && <p className="text-xs text-slate-400 mt-0.5">Sorumlu: {t.createdBy}</p>}
                    </li>
                  ))}
                </ol>
              )}
            </div>

            {/* FAZ 3: Operasyon aşamaları — üretim/kalite/sevkiyat/teslimat */}
            {operations && operations.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Operasyon Aşamaları</h2>
                <div className="space-y-3">
                  {operations.map(op => (
                    <div key={op.id} className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-slate-900">{OPERATION_LABELS[op.stage] || op.stage}</span>
                          <span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border',
                            op.status === 'completed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                            op.status === 'delayed' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                            'bg-blue-50 text-blue-700 border-blue-200')}>
                            {OPERATION_STATUS_LABELS[op.status] || op.status}
                          </span>
                        </div>
                        {(op.carrier || op.trackingNumber || op.location) && (
                          <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-1 text-xs text-slate-600">
                            {op.carrier && <div>Taşıyıcı: <span className="font-semibold text-slate-900">{op.carrier}</span></div>}
                            {op.trackingNumber && <div>Takip No: <span className="font-mono font-semibold text-slate-900">{op.trackingNumber}</span></div>}
                            {op.location && <div>Konum: <span className="font-semibold text-slate-900">{op.location}</span></div>}
                          </div>
                        )}
                        {op.note && <p className="text-sm text-slate-700 mt-1.5">{op.note}</p>}
                        <p className="text-xs text-slate-400 mt-1">
                          {op.plannedDate ? `Planlanan: ${formatDate(op.plannedDate)}` : null}
                          {op.plannedDate && op.actualDate ? ' · ' : ''}
                          {op.actualDate ? `Gerçek: ${formatDate(op.actualDate)}` : null}
                          {!op.plannedDate && !op.actualDate ? `Kayıt: ${formatDate(op.createdAt)}` : ''}
                          {op.createdBy ? ` · ${op.createdBy}` : ''}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* FAZ 3: Teslimat belgeleri */}

            {detailTab === 'timeline' && isAdmin && (
                <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-5 lg:p-6">
                  <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Operasyon Ekle / Güncelle (EXIMERA)</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <label className="block"><span className="block text-xs text-slate-500 mb-1">Aşama</span>
                      <select value={opForm.stage} onChange={e => setOpForm({ ...opForm, stage: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        {Object.entries(OPERATION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    </label>
                    <label className="block"><span className="block text-xs text-slate-500 mb-1">Durum</span>
                      <select value={opForm.status} onChange={e => setOpForm({ ...opForm, status: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        {Object.entries(OPERATION_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    </label>
                    <label className="block"><span className="block text-xs text-slate-500 mb-1">Planlanan Tarih</span>
                      <input type="date" value={opForm.plannedDate} onChange={e => setOpForm({ ...opForm, plannedDate: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </label>
                    <label className="block"><span className="block text-xs text-slate-500 mb-1">Gerçek Tarih</span>
                      <input type="date" value={opForm.actualDate} onChange={e => setOpForm({ ...opForm, actualDate: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </label>
                    <label className="block"><span className="block text-xs text-slate-500 mb-1">Taşıyıcı</span>
                      <input value={opForm.carrier} onChange={e => setOpForm({ ...opForm, carrier: e.target.value })} placeholder="Örn: EXIMERA Lojistik" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </label>
                    <label className="block"><span className="block text-xs text-slate-500 mb-1">Takip Numarası</span>
                      <input value={opForm.trackingNumber} onChange={e => setOpForm({ ...opForm, trackingNumber: e.target.value })} placeholder="Örn: TRK-2026-001" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </label>
                    <label className="block"><span className="block text-xs text-slate-500 mb-1">Konum</span>
                      <input value={opForm.location} onChange={e => setOpForm({ ...opForm, location: e.target.value })} placeholder="Örn: Adana Limanı" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </label>
                    <label className="block sm:col-span-2 lg:col-span-3"><span className="block text-xs text-slate-500 mb-1">Not</span>
                      <textarea value={opForm.note} onChange={e => setOpForm({ ...opForm, note: e.target.value })} rows={2} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </label>
                  </div>
                  <div className="mt-3 flex justify-end">
                    <button onClick={saveOperation} disabled={opSaving} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-60">
                      {opSaving ? 'Kaydediliyor…' : 'Operasyon Ekle'}
                    </button>
                  </div>
                </div>
                )}
            </>
            )}
            {detailTab === 'documents' && (
            <>
            {documents && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Belge Merkezi</h2>
                {documents.length === 0 ? (
                  <p className="text-sm text-slate-400">Henüz belge eklenmedi.</p>
                ) : (
                  <ul className="space-y-4">
                    {documents.map(doc => (
                      <li key={doc.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                        <div className="flex items-start gap-3 flex-wrap">
                          <span className="text-xl leading-6">{DOCUMENT_ICONS[doc.type] || '📎'}</span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-bold text-slate-900">{doc.title}</span>
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">{doc.typeLabel}</span>
                              {doc.isDraft && <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">Taslak</span>}
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">v{doc.currentVersion}</span>
                            </div>
                            <p className="text-xs text-slate-500 mt-1">
                              {doc.validityDate ? `Geçerlilik: ${formatDate(doc.validityDate)} · ` : ''}
                              {doc.createdBy ? `${doc.createdBy} · ` : ''}
                              {formatDate(doc.createdAt)}
                            </p>
                          </div>
                          {isAdmin && (
                            <div className="flex items-center gap-2">
                              <button onClick={() => { setVersionDocId(versionDocId === doc.id ? null : doc.id); setEditDocId(null); setVersionFile(null); setVersionNote(''); }} className="text-xs font-bold px-3 py-1.5 rounded-lg border border-blue-300 text-blue-700 bg-white hover:bg-blue-50">Yeni Sürüm</button>
                              <button onClick={() => { setEditDocId(editDocId === doc.id ? null : doc.id); setVersionDocId(null); setEditDocForm({ type: doc.type, title: doc.title, validityDate: doc.validityDate || '', isDraft: doc.isDraft }); }} className="text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 bg-white hover:bg-slate-100">Düzenle</button>
                              <button onClick={() => { void deleteDoc(doc.id, doc.title); }} disabled={docBusy} className="text-xs font-bold px-3 py-1.5 rounded-lg border border-red-300 text-red-700 bg-white hover:bg-red-50 disabled:opacity-50">Sil</button>
                            </div>
                          )}
                        </div>
                        {doc.versions.length > 0 && (
                          <div className="mt-3 space-y-2">
                            {doc.versions.map(v => (
                              <div key={v.id} className="flex items-center gap-3 flex-wrap px-3 py-2 rounded-lg border border-slate-200 bg-white">
                                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">v{v.versionNo}</span>
                                <span className="text-xs font-semibold text-slate-800 truncate max-w-[45%]">{v.fileName || (v.hasText ? 'Metin içerik' : 'İçerik yok')}</span>
                                {v.sizeLabel && <span className="text-xs text-slate-400">{v.sizeLabel}</span>}
                                {v.note && <span className="text-xs text-slate-500 italic truncate max-w-[35%]">{v.note}</span>}
                                <span className="text-xs text-slate-400 ml-auto">{v.createdBy || ''} · {formatDate(v.createdAt)}</span>
                                <a href={`/api/portal/documents/${doc.id}/download?version=${v.versionNo}`} className="text-xs font-bold px-3 py-1.5 rounded-lg bg-slate-800 text-white hover:bg-slate-700">İndir</a>
                              </div>
                            ))}
                          </div>
                        )}
                        {versionDocId === doc.id && isAdmin && (
                          <div className="mt-3 p-3 rounded-lg border border-blue-200 bg-blue-50/60">
                            <p className="text-xs font-bold text-blue-800 mb-2">Yeni sürüm yükle — v{doc.currentVersion + 1} oluşturulacak</p>
                            <input type="file" onChange={e => setVersionFile(e.target.files?.[0] || null)} className="w-full text-xs text-slate-700 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-blue-600 file:text-white file:text-xs file:font-bold" />
                            <input value={versionNote} onChange={e => setVersionNote(e.target.value)} placeholder="Sürüm notu (isteğe bağlı)" className="mt-2 w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                            <div className="mt-2 flex justify-end gap-2">
                              <button onClick={() => setVersionDocId(null)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 text-xs font-bold">İptal</button>
                              <button onClick={() => { void uploadVersion(doc.id); }} disabled={docBusy || !versionFile} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-60">Sürüm Yükle</button>
                            </div>
                          </div>
                        )}
                        {editDocId === doc.id && isAdmin && (
                          <div className="mt-3 p-3 rounded-lg border border-slate-200 bg-white">
                            <p className="text-xs font-bold text-slate-700 mb-2">Belge bilgilerini düzenle</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <label className="block"><span className="block text-xs text-slate-500 mb-1">Kategori</span>
                                <select value={editDocForm.type} onChange={e => setEditDocForm({ ...editDocForm, type: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                                  {DOCUMENT_CATEGORY_OPTIONS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                                </select>
                              </label>
                              <label className="block"><span className="block text-xs text-slate-500 mb-1">Başlık</span>
                                <input value={editDocForm.title} onChange={e => setEditDocForm({ ...editDocForm, title: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                              </label>
                              <label className="block"><span className="block text-xs text-slate-500 mb-1">Geçerlilik Tarihi (isteğe bağlı)</span>
                                <input value={editDocForm.validityDate} onChange={e => setEditDocForm({ ...editDocForm, validityDate: e.target.value })} placeholder="Örn: 31.12.2026" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                              </label>
                              <label className="flex items-center gap-2 mt-5"><input type="checkbox" checked={editDocForm.isDraft} onChange={e => setEditDocForm({ ...editDocForm, isDraft: e.target.checked })} className="w-4 h-4" /><span className="text-xs text-slate-600">Taslak olarak işaretle</span></label>
                            </div>
                            <div className="mt-2 flex justify-end gap-2">
                              <button onClick={() => setEditDocId(null)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 text-xs font-bold">İptal</button>
                              <button onClick={() => { void saveDocMeta(doc.id); }} disabled={docBusy || !editDocForm.title.trim()} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-60">Kaydet</button>
                            </div>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                <p className="text-xs text-slate-400 mt-3">Yükleme sınırı: 10 MB · PDF, görsel, Office belgeleri, ZIP ve metin dosyaları · Sürümler saklanır.</p>
              </div>
            )}
            {isAdmin && (
                <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-5 lg:p-6">
                  <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Belge Yükle (EXIMERA)</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block"><span className="block text-xs text-slate-500 mb-1">Kategori (19 ticari belge)</span>
                      <select value={docForm.type} onChange={e => setDocForm({ ...docForm, type: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        {DOCUMENT_CATEGORY_OPTIONS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                      </select>
                    </label>
                    <label className="block"><span className="block text-xs text-slate-500 mb-1">Başlık</span>
                      <input value={docForm.title} onChange={e => setDocForm({ ...docForm, title: e.target.value })} placeholder="Örn: Ticari Fatura #2026-001" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </label>
                    <label className="block sm:col-span-2"><span className="block text-xs text-slate-500 mb-1">Dosya (en fazla 10 MB)</span>
                      <input type="file" onChange={e => setDocFile(e.target.files?.[0] || null)} className="w-full text-xs text-slate-700 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-blue-600 file:text-white file:text-xs file:font-bold" />
                    </label>
                    <label className="block"><span className="block text-xs text-slate-500 mb-1">Geçerlilik Tarihi (isteğe bağlı)</span>
                      <input value={docForm.validityDate} onChange={e => setDocForm({ ...docForm, validityDate: e.target.value })} placeholder="Örn: 31.12.2026" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </label>
                    <label className="block"><span className="block text-xs text-slate-500 mb-1">Sürüm Notu (isteğe bağlı)</span>
                      <input value={docForm.note} onChange={e => setDocForm({ ...docForm, note: e.target.value })} placeholder="Örn: Gümrük onaylı nüsha" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </label>
                    <label className="flex items-center gap-2"><input type="checkbox" checked={docForm.isDraft} onChange={e => setDocForm({ ...docForm, isDraft: e.target.checked })} className="w-4 h-4" /><span className="text-xs text-slate-600">Taslak olarak işaretle</span></label>
                  </div>
                  <div className="mt-3 flex justify-end">
                    <button onClick={saveDocument} disabled={docSaving} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-60">
                      {docSaving ? 'Yükleniyor…' : 'Belge Yükle'}
                    </button>
                  </div>
                </div>
            )}
            </>
            )}
            {detailTab === 'finance' && (
            <>
            {paymentsSummary && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {([['Toplam Tutar', paymentsSummary.total], ['Ödenen', paymentsSummary.paid], ['Doğrulama Bekleyen', paymentsSummary.pending], ['Bakiye', paymentsSummary.balance]] as [string, number][]).map(([label, val]) => (
                  <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">{label}</p>
                    <p className={cn('text-lg font-extrabold mt-1', label === 'Bakiye' && val > 0 ? 'text-amber-600' : 'text-slate-900')}>{fmtMoney(val, paymentsSummary.currency)}</p>
                  </div>
                ))}
              </div>
            )}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Ödeme Planı &amp; Takip</h2>
              {payments.length === 0 ? (
                <p className="text-sm text-slate-400">Bu sipariş için ödeme kaydı oluşturulmadı.</p>
              ) : (
                <ul className="space-y-3">
                  {payments.map(p => (
                    <li key={p.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50">
                      <div className="flex items-start gap-3 flex-wrap">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-slate-900">{p.installmentNo ? `${p.installmentNo}. Taksit` : 'Ödeme'}</span>
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">{p.kindLabel}</span>
                            <span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', PAYMENT_STATUS_TONES[p.status] || 'bg-slate-100 text-slate-700 border-slate-300')}>{p.statusLabel}</span>
                            <span className="text-sm font-extrabold text-slate-900">{fmtMoney(p.amount, p.currency)}</span>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            {p.dueDate ? `Vade: ${formatDate(p.dueDate)} · ` : ''}
                            {p.paidAt ? `Tamamlandı: ${formatDate(p.paidAt)}` : ''}
                            {p.note ? `Not: ${p.note}` : ''}
                          </p>
                          {p.declaredBy && (
                            <p className="text-xs text-slate-600 mt-1">
                              Bildirim: {p.declaredBy} · {p.declaredAmount != null ? fmtMoney(p.declaredAmount, p.currency) : ''}{p.declaredReference ? ` · Ref: ${p.declaredReference}` : ''}
                              {p.declaredAt ? ` · ${formatDate(p.declaredAt)}` : ''}
                            </p>
                          )}
                          {p.verifiedBy && <p className="text-xs text-emerald-700 mt-0.5">Doğrulayan: {p.verifiedBy} · {formatDate(p.verifiedAt || '')}</p>}
                          {p.rejectReason && <p className="text-xs text-red-700 mt-0.5">Red gerekçesi: {p.rejectReason}</p>}
                        </div>
                        {!isAdmin && ['planned', 'awaited', 'overdue', 'rejected'].includes(p.status) && (
                          <button onClick={() => { setPayDeclareId(payDeclareId === p.id ? null : p.id); setPayDeclareForm({ amount: String(p.amount), reference: '', note: '' }); }} className="text-xs font-bold px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white">
                            Ödemeyi Bildir
                          </button>
                        )}
                        {isAdmin && (
                          <div className="flex items-center gap-2 flex-wrap">
                            {p.status === 'planned' && <button onClick={() => { void paymentAction(p.id, 'activate'); }} disabled={finBusy} className="text-xs font-bold px-3 py-1.5 rounded-lg border border-blue-300 text-blue-700 bg-white hover:bg-blue-50 disabled:opacity-50">Beklemeye Al</button>}
                            {['awaited', 'declared'].includes(p.status) && <button onClick={() => { void paymentAction(p.id, 'start_verification'); }} disabled={finBusy} className="text-xs font-bold px-3 py-1.5 rounded-lg border border-indigo-300 text-indigo-700 bg-white hover:bg-indigo-50 disabled:opacity-50">Doğrulamayı Başlat</button>}
                            {['awaited', 'declared', 'in_verification'].includes(p.status) && <button onClick={() => { void paymentAction(p.id, 'confirm'); }} disabled={finBusy} className="text-xs font-bold px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50">Onayla</button>}
                            {['declared', 'in_verification'].includes(p.status) && <button onClick={() => { const reason = window.prompt('Red gerekçesi:'); if (reason !== null) void paymentAction(p.id, 'reject', reason); }} disabled={finBusy} className="text-xs font-bold px-3 py-1.5 rounded-lg border border-red-300 text-red-700 bg-white hover:bg-red-50 disabled:opacity-50">Reddet</button>}
                            {p.status === 'confirmed' && <button onClick={() => { void paymentAction(p.id, 'complete'); }} disabled={finBusy} className="text-xs font-bold px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-500 text-white disabled:opacity-50">Tamamlandı İşaretle</button>}
                            {['planned', 'awaited', 'rejected', 'overdue'].includes(p.status) && <button onClick={() => { void paymentAction(p.id, 'cancel'); }} disabled={finBusy} className="text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 bg-white hover:bg-slate-100 disabled:opacity-50">İptal</button>}
                          </div>
                        )}
                      </div>
                      {payDeclareId === p.id && !isAdmin && (
                        <div className="mt-3 p-3 rounded-lg border border-blue-200 bg-blue-50/60">
                          <p className="text-xs font-bold text-blue-800 mb-2">Ödeme Bildirimi — EXIMERA doğruladıktan sonra onaylanır</p>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <label className="block"><span className="block text-xs text-slate-500 mb-1">Ödenen Tutar</span>
                              <input value={payDeclareForm.amount} onChange={e => setPayDeclareForm({ ...payDeclareForm, amount: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                            </label>
                            <label className="block"><span className="block text-xs text-slate-500 mb-1">Havale/EFT Referansı</span>
                              <input value={payDeclareForm.reference} onChange={e => setPayDeclareForm({ ...payDeclareForm, reference: e.target.value })} placeholder="İşlem no / açıklama" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                            </label>
                            <label className="block"><span className="block text-xs text-slate-500 mb-1">Not (isteğe bağlı)</span>
                              <input value={payDeclareForm.note} onChange={e => setPayDeclareForm({ ...payDeclareForm, note: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                            </label>
                          </div>
                          <div className="mt-2 flex justify-end gap-2">
                            <button onClick={() => setPayDeclareId(null)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 text-xs font-bold">İptal</button>
                            <button onClick={() => { void declarePayment(p.id); }} disabled={finBusy || !payDeclareForm.reference.trim()} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-60">Bildirimi Gönder</button>
                          </div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {!isAdmin && payments.length > 0 && (
                <p className="text-xs text-slate-400 mt-3">Ödeme bildirimi EXIMERA tarafından doğrulanır; bildirim tek başına ödeme onayı sayılmaz.</p>
              )}
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Faturalar</h2>
              {invoices.length === 0 ? (
                <p className="text-sm text-slate-400">Bu sipariş için fatura kaydı yok.</p>
              ) : (
                <ul className="space-y-2">
                  {invoices.map(inv => (
                    <li key={inv.id} className="flex items-center gap-3 flex-wrap px-3 py-2 rounded-lg border border-slate-200 bg-slate-50">
                      <span className="text-sm font-bold text-slate-900">{inv.invoiceNumber}</span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">{inv.kindLabel}</span>
                      <span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', inv.status === 'paid' ? 'bg-green-100 text-green-800 border-green-300' : inv.status === 'cancelled' ? 'bg-slate-200 text-slate-600 border-slate-300' : 'bg-blue-50 text-blue-700 border-blue-200')}>{inv.statusLabel}</span>
                      <span className="text-sm font-extrabold text-slate-900">{fmtMoney(inv.amount, inv.currency)}</span>
                      {inv.dueDate && <span className="text-xs text-slate-500">Vade: {formatDate(inv.dueDate)}</span>}
                      <span className="text-xs text-slate-400 ml-auto">{inv.createdBy || ''} · {formatDate(inv.createdAt)}</span>
                      {isAdmin && inv.status === 'issued' && (
                        <span className="flex gap-2">
                          <button onClick={() => { void setInvoiceStatus(inv.id, 'paid'); }} disabled={finBusy} className="text-xs font-bold px-3 py-1.5 rounded-lg bg-green-600 hover:bg-green-500 text-white disabled:opacity-50">Ödendi</button>
                          <button onClick={() => { void setInvoiceStatus(inv.id, 'cancelled'); }} disabled={finBusy} className="text-xs font-bold px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 bg-white hover:bg-slate-100 disabled:opacity-50">İptal</button>
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {isAdmin && (
              <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-5 lg:p-6">
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Finans Kaydı Ekle (EXIMERA)</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <label className="block"><span className="block text-xs text-slate-500 mb-1">Ödeme Türü</span>
                    <select value={payPlanForm.kind} onChange={e => setPayPlanForm({ ...payPlanForm, kind: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      {PAYMENT_KIND_OPTIONS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                    </select>
                  </label>
                  <label className="block"><span className="block text-xs text-slate-500 mb-1">Tutar</span>
                    <input type="number" min="0" step="0.01" value={payPlanForm.amount} onChange={e => setPayPlanForm({ ...payPlanForm, amount: e.target.value })} placeholder="Örn: 5000" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </label>
                  <label className="block"><span className="block text-xs text-slate-500 mb-1">Vade</span>
                    <input type="date" value={payPlanForm.dueDate} onChange={e => setPayPlanForm({ ...payPlanForm, dueDate: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </label>
                  <label className="block"><span className="block text-xs text-slate-500 mb-1">Not (isteğe bağlı)</span>
                    <input value={payPlanForm.note} onChange={e => setPayPlanForm({ ...payPlanForm, note: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </label>
                </div>
                <div className="mt-2 flex justify-end">
                  <button onClick={createPaymentPlan} disabled={finBusy} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-60">Ödeme Kalemi Ekle</button>
                </div>
                <hr className="my-4 border-slate-200" />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <label className="block"><span className="block text-xs text-slate-500 mb-1">Fatura No</span>
                    <input value={invoiceForm.invoiceNumber} onChange={e => setInvoiceForm({ ...invoiceForm, invoiceNumber: e.target.value })} placeholder="Örn: INV-2026-001" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </label>
                  <label className="block"><span className="block text-xs text-slate-500 mb-1">Tutar</span>
                    <input type="number" min="0" step="0.01" value={invoiceForm.amount} onChange={e => setInvoiceForm({ ...invoiceForm, amount: e.target.value })} placeholder="Örn: 10000" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </label>
                  <label className="block"><span className="block text-xs text-slate-500 mb-1">Fatura Türü</span>
                    <select value={invoiceForm.kind} onChange={e => setInvoiceForm({ ...invoiceForm, kind: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                      {PAYMENT_KIND_OPTIONS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                    </select>
                  </label>
                  <label className="block"><span className="block text-xs text-slate-500 mb-1">Vade</span>
                    <input type="date" value={invoiceForm.dueDate} onChange={e => setInvoiceForm({ ...invoiceForm, dueDate: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                  </label>
                </div>
                <div className="mt-2 flex justify-end">
                  <button onClick={createInvoice} disabled={finBusy} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-60">Fatura Kes</button>
                </div>
              </div>
            )}
            </>
            )}
            {detailTab === 'quality' && detail && (
            <>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
                <div className="flex items-center gap-3 mb-4">
                  <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Ürün &amp; Kalite Bilgileri</h2>
                  {isAdmin && !qualityForm && (
                    <button onClick={() => setQualityForm({ lotNumber: detail.order.lotNumber || '', specification: detail.order.specification || '', qualityStatus: detail.order.qualityStatus || 'pending', qualityNote: detail.order.qualityNote || '' })} className="ml-auto text-xs font-bold px-3 py-1.5 rounded-lg border border-blue-300 text-blue-700 bg-white hover:bg-blue-50">Düzenle (EXIMERA)</button>
                  )}
                  <span className={cn('ml-auto text-[11px] font-bold px-2.5 py-1 rounded-full border', (detail.order.qualityStatus === 'passed' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : detail.order.qualityStatus === 'failed' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-slate-100 text-slate-600 border-slate-300'), qualityForm && isAdmin && 'hidden')}>
                    Kalite: {detail.order.qualityStatus === 'passed' ? 'Onaylandı' : detail.order.qualityStatus === 'failed' ? 'Uyumsuz' : 'Beklemede'}
                  </span>
                </div>
                {qualityForm && isAdmin ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="block"><span className="block text-xs text-slate-500 mb-1">Lot / Parti No</span>
                        <input value={qualityForm.lotNumber} onChange={e => setQualityForm({ ...qualityForm, lotNumber: e.target.value })} placeholder="Örn: LOT-2026-1123" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </label>
                      <label className="block"><span className="block text-xs text-slate-500 mb-1">Kalite Durumu</span>
                        <select value={qualityForm.qualityStatus} onChange={e => setQualityForm({ ...qualityForm, qualityStatus: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                          <option value="pending">Beklemede</option>
                          <option value="passed">Onaylandı</option>
                          <option value="failed">Uyumsuz</option>
                        </select>
                      </label>
                      <label className="block sm:col-span-2"><span className="block text-xs text-slate-500 mb-1">Spesifikasyon</span>
                        <textarea value={qualityForm.specification} onChange={e => setQualityForm({ ...qualityForm, specification: e.target.value })} rows={2} placeholder="Örn: Cr 18%, Ni 8%, sıcak haddelenmiş…" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </label>
                      <label className="block sm:col-span-2"><span className="block text-xs text-slate-500 mb-1">Kalite Notu</span>
                        <textarea value={qualityForm.qualityNote} onChange={e => setQualityForm({ ...qualityForm, qualityNote: e.target.value })} rows={2} placeholder="Örn: TSE ve EN 10088 kontrolleri olumlu." className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </label>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button onClick={() => setQualityForm(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 text-sm font-bold">İptal</button>
                      <button onClick={saveQuality} disabled={qualityBusy} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-60">Kaydet</button>
                    </div>
                  </div>
                ) : (
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
                    <div><dt className="text-slate-500">Ürün</dt><dd className="font-semibold text-slate-900">{detail.order.productName}</dd></div>
                    <div><dt className="text-slate-500">Kategori</dt><dd className="font-semibold text-slate-900">{detail.order.productCategory || '—'}</dd></div>
                    <div><dt className="text-slate-500">Lot / Parti No</dt><dd className="font-semibold text-slate-900">{detail.order.lotNumber || '—'}</dd></div>
                    <div><dt className="text-slate-500">Kalite Durumu</dt><dd className={cn('font-semibold', detail.order.qualityStatus === 'passed' ? 'text-emerald-700' : detail.order.qualityStatus === 'failed' ? 'text-red-700' : 'text-slate-900')}>{detail.order.qualityStatus === 'passed' ? 'Onaylandı' : detail.order.qualityStatus === 'failed' ? 'Uyumsuz' : 'Beklemede'}</dd></div>
                    <div className="sm:col-span-2"><dt className="text-slate-500">Spesifikasyon</dt><dd className="font-semibold text-slate-900 whitespace-pre-wrap">{detail.order.specification || '—'}</dd></div>
                    <div className="sm:col-span-2"><dt className="text-slate-500">Kalite Notu</dt><dd className="font-semibold text-slate-900 whitespace-pre-wrap">{detail.order.qualityNote || '—'}</dd></div>
                  </dl>
                )}
              </div>
            </>
            )}
            {detailTab === 'inspections' && detail && (
              <QualityInspectionsPanel orderId={detail.order.id} isAdmin={isAdmin} flash={flash} onChanged={onChanged} />
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">{isAdmin ? 'Sipariş Yönetimi' : 'Siparişlerim'}</h1>
          <p className="mt-1 text-sm text-slate-500">{isAdmin ? 'Tüm firmaların siparişleri — durum, operasyon ve belge yönetimi.' : 'Tüm siparişlerinizi ve operasyon takvimlerinizi takip edin.'}</p>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <input value={listQ} onChange={e => { setListQ(e.target.value); setListPage(1); }} placeholder="Sipariş no / ürün ara…" className="px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
          <select value={listStatus} onChange={e => { setListStatus(e.target.value); setListPage(1); }} className="px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
            <option value="">Tüm durumlar</option>
            {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {listLoading ? <p className="px-5 py-8 text-center text-sm text-slate-400">Yükleniyor…</p> : (list || []).length === 0 ? <p className="px-5 py-8 text-center text-sm text-slate-400">{listQ || listStatus ? 'Filtreye uyan sipariş bulunamadı.' : 'Henüz sipariş bulunmuyor. Teklif onaylayarak sipariş oluşturun.'}</p> : (
          <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3">Sipariş No</th>
                  {isAdmin && <th className="px-5 py-3">Firma</th>}
                  <th className="px-5 py-3">Ürün</th>
                  <th className="px-5 py-3">Tutar</th>
                  <th className="px-5 py-3">Durum</th>
                  <th className="px-5 py-3">Tahmini Teslim</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(list || []).map(o => (
                  <tr key={o.id} className="bg-white hover:bg-slate-50 cursor-pointer" onClick={() => openDetail(o.id)}>
                    <td className="px-5 py-3 font-mono font-bold text-slate-900">{o.orderNumber}</td>
                    {isAdmin && <td className="px-5 py-3 text-slate-600">{o.companyName || '—'}</td>}
                    <td className="px-5 py-3 font-semibold text-slate-900">{o.productName}</td>
                    <td className="px-5 py-3 text-slate-600">{o.totalPrice} {o.currency}</td>
                    <td className="px-5 py-3"><span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', statusTone(o.status))}>{STATUS_LABELS[o.status] || o.status}</span></td>
                    <td className="px-5 py-3 text-slate-500">{o.estimatedDelivery ? formatDate(o.estimatedDelivery) : '—'}</td>
                    <td className="px-5 py-3 text-right"><ChevronRight size={16} className="inline text-slate-400" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>{listMeta.total} kayıt · sayfa {listPage}/{listMeta.totalPages}</span>
            <div className="flex gap-2">
              <button onClick={() => setListPage(p => Math.max(1, p - 1))} disabled={listPage <= 1} className="px-3 py-1.5 rounded-lg border border-slate-300 font-bold disabled:opacity-40">← Önceki</button>
              <button onClick={() => setListPage(p => Math.min(listMeta.totalPages, p + 1))} disabled={listPage >= listMeta.totalPages} className="px-3 py-1.5 rounded-lg border border-slate-300 font-bold disabled:opacity-40">Sonraki →</button>
            </div>
          </div>
          </>
        )}
      </div>
    </div>
  );
}

function StatusUpdater({ order, busy, onChange, onConfirmDelivery }: { order: Order; busy: boolean; onChange: (status: string, note: string) => void; onConfirmDelivery?: (note: string, location: string) => void }) {
  const [status, setStatus] = useState(order.status);
  const [note, setNote] = useState('');
  const [delNote, setDelNote] = useState('');
  const [delLocation, setDelLocation] = useState('');
  const [delOpen, setDelOpen] = useState(false);
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
      <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Situasyon Güncelle</h2>
      <div className="flex flex-col sm:flex-row gap-3">
        <select value={status} onChange={e => setStatus(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
          {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <input value={note} onChange={e => setNote(e.target.value)} placeholder="Not (isteğe bağlı)" className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
        <button onClick={() => onChange(status, note)} disabled={busy || status === order.status} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">
          {busy ? 'Güncelleniyor…' : 'Güncelle'}
        </button>
      </div>
      <p className="text-xs text-slate-500 mt-2">Durum değişiklikleri operasyon takvimine kronolojik olarak eklenir.</p>
      {onConfirmDelivery && order.status !== 'delivered' && order.status !== 'closed' && order.status !== 'cancelled' && (
        <div className="mt-4 pt-4 border-t border-slate-100">
          {!delOpen ? (
            <button onClick={() => setDelOpen(true)} disabled={busy} className="px-4 py-2 rounded-lg border border-emerald-300 text-emerald-700 text-sm font-bold hover:bg-emerald-50 disabled:opacity-50">
              📦 Kargoyu Teslim Al (Teslimat Onayı)
            </button>
          ) : (
            <div className="space-y-3">
              <p className="text-sm font-semibold text-slate-700">Teslimat onayı — kargo teslim alındı mı?</p>
              <input value={delLocation} onChange={e => setDelLocation(e.target.value)} placeholder="Teslimat yeri (isteğe bağlı, örn: Adana Depo)" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              <textarea value={delNote} onChange={e => setDelNote(e.target.value)} placeholder="Not (isteğe bağlı)" rows={2} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              <div className="flex gap-2">
                <button onClick={() => onConfirmDelivery(delNote, delLocation)} disabled={busy} className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold disabled:opacity-50">
                  {busy ? 'Onayleniyor…' : 'Teslim Al Onayla'}
                </button>
                <button onClick={() => setDelOpen(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">İptal</button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────────── FAZ 1: Kullanıcı Yönetimi ───────────────────────────── */
function UsersScreen({ users, onChanged, company, flash }: { users: CompanyUser[]; onChanged: () => void; company: PortalMe['company']; flash: (m: string) => void }) {
  const [showForm, setShowForm] = useState(false);
  const [resetFor, setResetFor] = useState<CompanyUser | null>(null);
  const [emailFor, setEmailFor] = useState<CompanyUser | null>(null);
  const [emailValue, setEmailValue] = useState('');
  const [emailBusy, setEmailBusy] = useState(false);

  const submitEmail = async () => {
    if (!emailFor) return;
    setEmailBusy(true);
    try {
      await apiRequest(`/api/portal/company-users/${emailFor.id}`, { method: 'PATCH', body: JSON.stringify({ email: emailValue.trim() || undefined }) });
      flash(`"${emailFor.username}" e-postası güncellendi.`);
      setEmailFor(null);
      await onChanged();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'E-posta güncellenemedi.');
    } finally { setEmailBusy(false); }
  };
  const [resetPassword, setResetPassword] = useState('');
  const [resetBusy, setResetBusy] = useState(false);

  const submitReset = async () => {
    if (!resetFor) return;
    if (resetPassword.length < 12) { flash('Yeni parola en az 12 karakter olmalı.'); return; }
    setResetBusy(true);
    try {
      await apiRequest(`/api/portal/company-users/${resetFor.id}`, { method: 'PATCH', body: JSON.stringify({ newPassword: resetPassword }) });
      flash(`"${resetFor.username}" parolası sıfırlandı — açık oturumları kapatıldı.`);
      setResetFor(null); setResetPassword('');
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Parola sıfırlanamadı.');
    } finally { setResetBusy(false); }
  };
  const [form, setForm] = useState({ username: '', password: '', role: 'purchasing_manager', email: '' });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!form.username.trim() || !form.password) { setFormError('Kullanıcı adı ve parola zorunlu.'); return; }
    setSubmitting(true);
    try {
      await apiRequest('/api/portal/company-users', { method: 'POST', body: JSON.stringify({ username: form.username, password: form.password, role: form.role, email: form.email || undefined }) });
      flash(`Kullanıcı "${form.username}" oluşturuldu.`);
      setForm({ username: '', password: '', role: 'purchasing_manager', email: '' });
      setShowForm(false);
      await onChanged();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Kullanıcı oluşturulamadı.');
    } finally { setSubmitting(false); }
  };

  const updateUser = async (id: string, patch: { role?: string; active?: boolean }) => {
    try {
      await apiRequest(`/api/portal/company-users/${id}`, { method: 'PATCH', body: JSON.stringify(patch) });
      flash('Kullanıcı güncellendi.');
      await onChanged();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Güncelleme başarısız.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">Kullanıcı Yönetimi</h1>
          <p className="mt-1 text-sm text-slate-500">{company?.name} firmasına bağlı portal kullanıcıları.</p>
        </div>
        <button onClick={() => setShowForm(s => !s)} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold flex items-center gap-2">
          <Plus size={16} /> Kullanıcı Ekle
        </button>
      </div>

      {showForm && (
        <form onSubmit={createUser} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Yeni Portal Kullanıcısı</h2>
          {formError && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{formError}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Kullanıcı Adı *</span>
              <input value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Parola * (en az 12 karakter)</span>
              <input type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">E-posta <span className="font-normal text-slate-400">(bildirimler için)</span></span>
              <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Rol *</span>
              <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                {ROLE_OPTIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select></label>
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={submitting} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-bold disabled:opacity-60">{submitting ? 'Oluşturuluyor…' : 'Oluştur'}</button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">İptal</button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Kullanıcı</th>
                <th className="px-5 py-3">E-posta</th>
                <th className="px-5 py-3">Rol</th>
                <th className="px-5 py-3">Durum</th>
                <th className="px-5 py-3">Oluşturulma</th>
                <th className="px-5 py-3">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map(u => (
                <tr key={u.id} className="bg-white">
                  <td className="px-5 py-3">
                    <div className="font-semibold text-slate-900">{u.username}</div>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-slate-600">{u.email || '—'}</span>
                      <button onClick={() => { setEmailFor(u); setEmailValue(u.email || ''); }} className="text-[11px] font-bold text-blue-600 hover:text-blue-700">Düzenle</button>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <select value={u.role} onChange={e => updateUser(u.id, { role: e.target.value })} className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500">
                      {ROLE_OPTIONS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                    </select>
                  </td>
                  <td className="px-5 py-3">
                    {u.active ? (
                      <button onClick={() => updateUser(u.id, { active: false })} className="text-xs font-bold text-red-600 hover:text-red-700 flex items-center gap-1">
                        <RotateCcw size={12} /> Pasifleştir
                      </button>
                    ) : (
                      <button onClick={() => updateUser(u.id, { active: true })} className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1">
                        <Check size={12} /> Aktifleştir
                      </button>
                    )}
                  </td>
                  <td className="px-5 py-3 text-slate-500">{formatDate(u.createdAt)}</td>
                  <td className="px-5 py-3">
                    <button onClick={() => { setResetFor(u); setResetPassword(''); }} className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1">
                      <KeyRound size={12} /> Parola Sıfırla
                    </button>
                  </td>
                </tr>
              ))}
              {users.length === 0 && <tr><td colSpan={6} className="px-5 py-6 text-center text-slate-400">Kullanıcı yok.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs text-slate-500">Pasifleştirilen kullanıcıların açık oturumları kapatılır ve portala yeniden giriş yapamaz.</p>

      {resetFor && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setResetFor(null)}>
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 space-y-4" onClick={e => e.stopPropagation()}>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Parola Sıfırla — {resetFor.username}</h2>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Yeni Parola (en az 12 karakter)</span>
              <input type="password" value={resetPassword} onChange={e => setResetPassword(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" autoFocus /></label>
            <p className="text-xs text-slate-500">Kaydedildiğinde kullanıcının tüm açık oturumları kapatılır; yeni parola ile tekrar giriş yapar.</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setResetFor(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">İptal</button>
              <button onClick={submitReset} disabled={resetBusy || resetPassword.length < 12} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-60">{resetBusy ? 'Sıfırlanıyor…' : 'Sıfırla'}</button>
            </div>
          </div>
        </div>
      )}

      {emailFor && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setEmailFor(null)}>
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 space-y-4" onClick={e => e.stopPropagation()}>
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">E-posta — {emailFor.username}</h2>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Bildirim E-postası <span className="font-normal text-slate-400">(boş = e-posta yok)</span></span>
              <input type="email" value={emailValue} onChange={e => setEmailValue(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" autoFocus /></label>
            <p className="text-xs text-slate-500">SMTP yapılandırıldıysa teklif/sipariş bildirimleri bu adrese gönderilir.</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setEmailFor(null)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">İptal</button>
              <button onClick={submitEmail} disabled={emailBusy} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-60">{emailBusy ? 'Kaydediliyor…' : 'Kaydet'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────────── İç Birim Paneli (EXIMERA admin) ───────────────────────────── */
function InternalDashboard({ me }: { me: PortalMe }) {
  const v2 = useDashboardV2();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">EXIMERA İç Birim Paneli</h1>
        <p className="mt-1 text-sm text-slate-500">Gelen teklif talepleri, sipariş yönetimi ve alıcı firma açma işlemleri sol menüden.</p>
      </div>

      {v2 && <DashboardV2Section v2={v2} isAdmin />}

      <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-5 flex items-start gap-3">
        <ShieldCheck size={20} className="text-blue-600 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-slate-700">
          <p className="font-bold text-slate-900 mb-1">İç birim yetkileri</p>
          <p>Tüm firmaların taleplerini görür, talebe teklif oluşturur, sipariş durumlarını günceller, operasyon ve belge girişi yapar, yeni alıcı firmalar açar. Şirket verileri firma bazında izole kalır; bu panel şirket profili içermez.</p>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────────── Parola Değiştir (tüm kullanıcılar) ───────────────────────────── */
function PasswordModal({ open, onClose, onDone, email: initialEmail }: { open: boolean; onClose: () => void; onDone: () => void; email?: string | null }) {
  const [email, setEmail] = useState('');
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) { setEmail(initialEmail || ''); setCurrent(''); setNext(''); setConfirm(''); setError(''); }
  }, [open, initialEmail]);

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const emailChanged = email.trim().toLowerCase() !== (initialEmail || '').trim().toLowerCase();
    const pwChange = current !== '' || next !== '' || confirm !== '';
    if (!emailChanged && !pwChange) { setError('Değişiklik yok.'); return; }
    if (pwChange) {
      if (next.length < 12) { setError('Yeni parola en az 12 karakter olmalı.'); return; }
      if (next !== confirm) { setError('Yeni parolalar eşleşmiyor.'); return; }
    }
    setBusy(true);
    try {
      if (emailChanged) await apiRequest('/api/portal/me/email', { method: 'POST', body: JSON.stringify({ email: email.trim() }) });
      if (pwChange) await apiRequest('/api/portal/me/password', { method: 'POST', body: JSON.stringify({ currentPassword: current, newPassword: next }) });
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kaydedilemedi.');
    } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <form onSubmit={submit} className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 space-y-4" onClick={e => e.stopPropagation()}>
        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Hesap Ayarları</h2>
        {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
        <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Bildirim E-postası <span className="font-normal text-slate-400">(boş bırakılırsa e-posta gönderilmez)</span></span>
          <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="ornek@firma.com" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" autoFocus /></label>
        <div className="pt-2 border-t border-slate-100 space-y-3">
          <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Mevcut Parola <span className="font-normal text-slate-400">(parola değiştirmek için doldurun)</span></span>
            <input type="password" value={current} onChange={e => setCurrent(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
          <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Yeni Parola (en az 12 karakter)</span>
            <input type="password" value={next} onChange={e => setNext(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
          <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Yeni Parola (tekrar)</span>
            <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
          <p className="text-xs text-slate-500">Parola değişince diğer cihazlardaki oturumlarınız kapatılır; bu oturum açık kalır.</p>
        </div>
        <div className="flex gap-2 justify-end">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">İptal</button>
          <button type="submit" disabled={busy || (next.length > 0 && next.length < 12)} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-60">{busy ? 'Kaydediliyor…' : 'Kaydet'}</button>
        </div>
      </form>
    </div>
  );
}

/* ───────────────────────────── Alıcı Firma Yönetimi (EXIMERA admin) ───────────────────────────── */
/* ── v40 P3.6: Öğrenme adayları — eşleşmeyen soruların onay akışı (yalnız EXIMERA iç birımı) ── */
interface LearningRow { id: string; question: string; assistant: string; count: number; status: 'pending' | 'resolved' | 'rejected'; resolution?: string; resolutionDetail?: string; firstAt: string; lastAt: string; askedBy: string; company: string }
export function LearningPanel({ flash }: { flash: (m: string) => void }) {
  const [status, setStatus] = useState<'pending' | 'resolved' | 'rejected' | 'all'>('pending');
  const [data, setData] = useState<{ candidates: LearningRow[]; total: number; stat: { pending: number; resolved: number; rejected: number; totalAsks: number }; intents: Array<{ intent: string; sample: string }>; assistants: string[] } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [ruleForm, setRuleForm] = useState({ pattern: '', reply: '', priority: '100' });
  const [synIntent, setSynIntent] = useState('');

  const load = async () => {
    try { setData(await apiRequest(`/api/portal/ai/learning?status=${status}`)); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Adaylar alınamadı.'); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [status]);

  const escRe = (q: string) => q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const resolve = async (r0: LearningRow) => {
    if (!ruleForm.reply.trim()) { setError('Yanıt zorunludur.'); return; }
    setBusy(r0.id); setError('');
    try {
      const d = await apiRequest(`/api/portal/ai/learning/${r0.id}/resolve`, { method: 'POST', body: JSON.stringify({ ...ruleForm, priority: Number(ruleForm.priority) || 100 }) });
      flash(`Aday kurala dönüştürüldü (${(d as { ruleKey?: string }).ruleKey}) — motor bundan sonra öncelikli dener.`);
      setExpanded(null); await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'İşlenemedi.'); }
    finally { setBusy(''); }
  };
  const synonym = async (r0: LearningRow) => {
    if (!synIntent) { setError('Eş anlam eklenecek bilgi girdisini seçin.'); return; }
    setBusy(r0.id); setError('');
    try {
      await apiRequest(`/api/portal/ai/learning/${r0.id}/synonym`, { method: 'POST', body: JSON.stringify({ intent: synIntent }) });
      flash('Eş anlam bilgi havuzuna eklendi — artık bu ifade karşılık bulur.');
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Eklenemedi.'); }
    finally { setBusy(''); }
  };
  const reject = async (r0: LearningRow) => {
    setBusy(r0.id); setError('');
    try { await apiRequest(`/api/portal/ai/learning/${r0.id}/reject`, { method: 'POST', body: JSON.stringify({}) }); flash('Aday yok sayıldı.'); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'İşlenemedi.'); }
    finally { setBusy(''); }
  };

  const stat = data?.stat;
  const fmt = (t: string) => (t || '').slice(0, 10);
  const inp = 'px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs';

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">Uydurma yok ilkesi: asistanın karşılık bulamadığı sorular buraya <b>öğrenme adayı</b> olarak düşer. Adayı <b>DB kuralına dönüştürebilir</b> (anında devreye girer), mevcut bilgi girdisine <b>eş anlam</b> ekleyebilir veya <b>yok sayabilirsiniz</b>.</p>
      {stat && (
        <div className="flex flex-wrap gap-2 text-xs font-bold">
          <span className="px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">Bekleyen: {stat.pending}</span>
          <span className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">Çözülen: {stat.resolved}</span>
          <span className="px-3 py-1.5 rounded-full bg-slate-100 text-slate-500 border border-slate-200">Reddedilen: {stat.rejected}</span>
          <span className="px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">Toplam sorulma: {stat.totalAsks}</span>
        </div>
      )}
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
      <div className="flex gap-1.5 text-xs font-bold">
        {([['pending', 'Bekleyen'], ['resolved', 'Çözülen'], ['rejected', 'Reddedilen'], ['all', 'Tümü']] as const).map(([k, l]) => (
          <button key={k} onClick={() => setStatus(k)} className={`px-3 py-1.5 rounded-lg ${status === k ? 'bg-blue-600 text-white' : 'border border-slate-200 text-slate-500 hover:bg-slate-50'}`}>{l}</button>
        ))}
      </div>
      <div className="rounded-2xl border border-slate-200 divide-y divide-slate-100 bg-white">
        {data === null && <div className="px-4 py-6 text-center text-slate-400 text-sm">Yükleniyor…</div>}
        {data !== null && data.candidates.length === 0 && <div className="px-4 py-6 text-center text-slate-400 text-sm">Bu durumda aday yok.</div>}
        {(data?.candidates || []).map(r0 => (
          <div key={r0.id} className="px-4 py-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-bold text-slate-800">"{r0.question}" <span className="ml-1 text-[10px] font-bold text-slate-400">× {r0.count}</span></div>
                <div className="text-[11px] text-slate-500 mt-0.5 flex flex-wrap gap-x-3">
                  <span className="px-1.5 py-0.5 rounded-full border border-slate-200 text-[10px] font-bold">{r0.assistant}</span>
                  <span>son: {fmt(r0.lastAt)}</span>
                  <span>{r0.company}</span>
                  <span>@{r0.askedBy}</span>
                  {r0.status !== 'pending' && (
                    <span className="font-bold text-slate-600">{r0.status === 'rejected' ? 'yok sayıldı' : r0.resolution === 'rule' ? `kural: ${r0.resolutionDetail}` : `eş anlam → ${r0.resolutionDetail}`}</span>
                  )}
                </div>
              </div>
              {r0.status === 'pending' && (
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button onClick={() => { setExpanded(expanded === r0.id ? null : r0.id); setRuleForm({ pattern: escRe(r0.question), reply: '', priority: '100' }); }} className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white disabled:opacity-50" disabled={busy === r0.id}>Kurala Dönüştür</button>
                  <button onClick={() => { setSynIntent(''); synonym(r0); }} className="px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-300 text-slate-600 hover:bg-slate-50 disabled:opacity-50" disabled={busy === r0.id} title="Seçmek için önce açılır listeyi kullanın">Eş Anlam Ekle</button>
                  <select value={synIntent} onChange={e => setSynIntent(e.target.value)} className={`${inp} max-w-40`} title="Eş anlam hedefi">
                    <option value="">— intent seç —</option>
                    {(data?.intents || []).map(i0 => <option key={i0.intent} value={i0.intent}>{i0.intent} ({i0.sample})</option>)}
                  </select>
                  <button onClick={() => reject(r0)} className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50" disabled={busy === r0.id}>Yok Say</button>
                </div>
              )}
            </div>
            {expanded === r0.id && (
              <div className="mt-3 rounded-xl border border-blue-200 bg-blue-50/40 p-3 space-y-2">
                <div className="grid gap-2 md:grid-cols-4 items-end">
                  <label className="text-[11px] text-slate-500 md:col-span-2">Desen (regex, sorudan hazır)<input value={ruleForm.pattern} onChange={e => setRuleForm({ ...ruleForm, pattern: e.target.value })} className={`${inp} w-full mt-0.5 font-mono`} /></label>
                  <label className="text-[11px] text-slate-500">Öncelik<input type="number" min={1} max={999} value={ruleForm.priority} onChange={e => setRuleForm({ ...ruleForm, priority: e.target.value })} className={`${inp} w-full mt-0.5`} /></label>
                  <label className="text-[11px] text-slate-500">Asistan<input disabled value={r0.assistant} className={`${inp} w-full mt-0.5 bg-slate-100`} /></label>
                </div>
                <label className="text-[11px] text-slate-500 block">Yanıt<textarea value={ruleForm.reply} onChange={e => setRuleForm({ ...ruleForm, reply: e.target.value })} rows={2} className={`${inp} w-full mt-0.5`} placeholder="Bu soruya artık verilecek yanıt…" /></label>
                <div className="flex justify-end"><button onClick={() => resolve(r0)} disabled={busy === r0.id} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">Kuralı Oluştur ve Adayı Kapat</button></div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── P3.3: Alıcı AI kuralları yönetimi (yalnız EXIMERA iç birımı) ── */
interface AiRuleRow { id: string; rule_key: string; assistant_id: string; pattern: string; reply: string; priority: number; enabled: number; updated_by: string | null; updated_at: string | null }
export function AiRulesPanel({ flash }: { flash: (m: string) => void }) {
  const [rules, setRules] = useState<AiRuleRow[] | null>(null);
  const [assistants, setAssistants] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ assistantId: 'orders', pattern: '', reply: '', priority: '100' });
  const inp = 'px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs';

  const load = async () => {
    try { const r = await apiRequest('/api/portal/ai/rules'); setRules(r.rules || []); setAssistants(r.assistants || []); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Kurallar alınamadı.'); }
  };
  useEffect(() => { load(); }, []);

  const addRule = async () => {
    if (!form.pattern.trim() || !form.reply.trim()) { setError('Desen ve yanıt zorunludur.'); return; }
    setBusy(true); setError('');
    try {
      await apiRequest('/api/portal/ai/rules', { method: 'POST', body: JSON.stringify({ ...form, priority: Number(form.priority) || 100 }) });
      flash('Kural eklendi — motor bundan sonra öncelikli dener.');
      setForm({ assistantId: form.assistantId, pattern: '', reply: '', priority: '100' });
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Kural eklenemedi.'); }
    finally { setBusy(false); }
  };
  const toggle = async (r0: AiRuleRow) => {
    setBusy(true);
    try { await apiRequest(`/api/portal/ai/rules/${r0.id}`, { method: 'PATCH', body: JSON.stringify({ enabled: !r0.enabled }) }); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Güncellenemedi.'); }
    finally { setBusy(false); }
  };
  const remove = async (r0: AiRuleRow) => {
    if (!window.confirm(`"${r0.rule_key}" kuralı silinsin mi?`)) return;
    setBusy(true);
    try { await apiRequest(`/api/portal/ai/rules/${r0.id}`, { method: 'DELETE' }); flash('Kural silindi.'); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Silinemedi.'); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">DB-backed kurallar: motor, yerleşik intent'lerden <b>önce</b> bu kuralları dener (öncelik sırasıyla). Desen regex olabilir (en fazla 200 karakter).</p>
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
        <div className="text-sm font-bold text-slate-700">Yeni Kural</div>
        <div className="grid gap-2 md:grid-cols-5 items-end">
          <label className="text-[11px] text-slate-500">Asistan<select value={form.assistantId} onChange={e => setForm({ ...form, assistantId: e.target.value })} className={`${inp} w-full mt-0.5`}>{(assistants.length ? assistants : ['orders', 'shipping', 'payments', 'documents', 'support', 'general', 'quality', 'trade']).map(a0 => <option key={a0} value={a0}>{a0}</option>)}</select></label>
          <label className="text-[11px] text-slate-500 md:col-span-2">Desen (regex)<input value={form.pattern} onChange={e => setForm({ ...form, pattern: e.target.value })} className={`${inp} w-full mt-0.5`} placeholder="örn. indirim|iskonto" /></label>
          <label className="text-[11px] text-slate-500 md:col-span-2">Yanıt<textarea value={form.reply} onChange={e => setForm({ ...form, reply: e.target.value })} rows={2} className={`${inp} w-full mt-0.5`} placeholder="Asistanın vereceği yanıt…" /></label>
          <label className="text-[11px] text-slate-500">Öncelik<input type="number" min={1} max={999} value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })} className={`${inp} w-full mt-0.5`} /></label>
          <div className="flex items-end"><button disabled={busy} onClick={addRule} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">Kural Ekle</button></div>
        </div>
      </div>
      <div className="rounded-2xl border border-slate-200 divide-y divide-slate-100 bg-white">
        {rules === null && <div className="px-4 py-6 text-center text-slate-400 text-sm">Yükleniyor…</div>}
        {rules !== null && rules.length === 0 && <div className="px-4 py-6 text-center text-slate-400 text-sm">Kural yok — motor yerleşik intent'lerle çalışıyor.</div>}
        {(rules || []).map(r0 => (
          <div key={r0.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-800 flex items-center gap-2"><Bot size={13} className="text-blue-600" /> <span className="font-mono text-xs text-slate-500">{r0.rule_key}</span> <span className="px-1.5 py-0.5 rounded-full border border-slate-200 text-[10px] font-bold">{r0.assistant_id}</span> <span className="text-[10px] text-slate-400">öncelik {r0.priority}</span></div>
              <div className="text-xs text-slate-500 mt-0.5 truncate">desen: <span className="font-mono">{r0.pattern}</span></div>
              <div className="text-xs text-slate-600 mt-0.5">{r0.reply}</div>
            </div>
            <div className="flex items-center gap-2">
              <button disabled={busy} onClick={() => toggle(r0)} className={`px-2.5 py-1.5 rounded-lg text-xs font-bold ${r0.enabled ? 'text-emerald-600 hover:bg-emerald-50' : 'text-slate-400 hover:bg-slate-100'}`}>{r0.enabled ? 'AKTİF — Pasifleştir' : 'PASİF — Aktifleştir'}</button>
              <button disabled={busy} onClick={() => remove(r0)} className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50">Sil</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── P3.1: Yetki matrisi yönetimi (yalnız EXIMERA iç birımı) ── */
interface PermOverride { role: string; module: string; can_view: number; can_edit: number; updated_by: string | null; updated_at: string | null }
export function PermMatrixPanel({ flash }: { flash: (m: string) => void }) {
  const [data, setData] = useState<{ modules: string[]; moduleLabels: Record<string, string>; roles: string[]; roleLabels: Record<string, string>; defaults: Record<string, Record<string, { v: number; e: number }>>; overrides: PermOverride[] } | null>(null);
  const [busy, setBusy] = useState('');
  const load = async () => { try { setData(await apiRequest('/api/portal/admin/buyer-permissions')); } catch { setData(null); } };
  useEffect(() => { load(); }, []);
  if (!data) return <div className="text-sm text-slate-400">Yükleniyor…</div>;
  const cellOf = (role: string, module: string): { v: boolean; e: boolean } => {
    const ov = data.overrides.find(o => o.role === role && o.module === module);
    if (ov) return { v: ov.can_view === 1, e: ov.can_edit === 1 };
    const d = data.defaults[role]?.[module];
    return { v: d?.v === 1, e: d?.e === 1 };
  };
  const reset = async (role: string, module: string) => {
    setBusy(role + module);
    try { await apiRequest(`/api/portal/admin/buyer-permissions?role=${encodeURIComponent(role)}&module=${encodeURIComponent(module)}`, { method: 'DELETE' }); flash(`${role} × ${module} varsayılana döndürüldü.`); await load(); }
    catch (e) { flash(e instanceof Error ? e.message : 'Sıfırlanamadı.'); }
    finally { setBusy(''); }
  };
  const save = async (role: string, module: string, patch: { v?: boolean; e?: boolean }) => {
    const cur = cellOf(role, module);
    const body = { role, module, canView: patch.v ?? cur.v, canEdit: patch.e ?? cur.e };
    if (body.canEdit && !body.canView) { flash('Düzenleme için önce görüntüleme verin.'); return; }
    setBusy(role + module);
    try { await apiRequest('/api/portal/admin/buyer-permissions', { method: 'POST', body: JSON.stringify(body) }); flash(`${role} × ${module} güncellendi.`); await load(); }
    catch (e) { flash(e instanceof Error ? e.message : 'Güncellenemedi.'); }
    finally { setBusy(''); }
  };
  const isOverridden = (role: string, module: string) => data.overrides.some(o => o.role === role && o.module === module);
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">Rol × modül yetki matrisi. Değişiklikler backend'de zorlanır (yalnız arayüz gizlemesi değildir). Rozetli hücreler override edilmiştir.</p>
      <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500">
            <tr><th className="px-4 py-3">Rol</th>{data.modules.map(m => <th key={m} className="px-3 py-3 whitespace-nowrap">{data.moduleLabels[m] || m}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.roles.map(role => (
              <tr key={role} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-bold text-slate-800 whitespace-nowrap">{data.roleLabels[role] || role}<div className="text-[10px] font-mono text-slate-400">{role}</div></td>
                {data.modules.map(m => {
                  const c = cellOf(role, m);
                  const busyKey = busy === role + m;
                  return (
                    <td key={m} className={`px-3 py-3 ${isOverridden(role, m) ? 'bg-blue-50/60' : ''}`}>
                      <div className="flex items-center gap-1.5">
                        <button disabled={busyKey} onClick={() => save(role, m, { v: !c.v })} title="Görüntüleme"
                          className={`w-9 text-center text-[10px] font-bold rounded-md border py-1 ${c.v ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-400 border-slate-200'} disabled:opacity-50`}>{c.v ? 'G✓' : 'G✗'}</button>
                        <button disabled={busyKey} onClick={() => save(role, m, { e: !c.e })} title="Düzenleme"
                          className={`w-9 text-center text-[10px] font-bold rounded-md border py-1 ${c.e ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-100 text-slate-400 border-slate-200'} disabled:opacity-50`}>{c.e ? 'D✓' : 'D✗'}</button>
                        {isOverridden(role, m) && (
                          <button disabled={busyKey} onClick={() => reset(role, m)} title="Override kaldır — varsayılana dön"
                            className="text-[10px] font-bold text-orange-600 hover:bg-orange-50 rounded-md border border-orange-200 w-6 py-1 disabled:opacity-50">↺</button>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-slate-400">G = görüntüleme · D = düzenleme. company_owner/company_admin matristen bağımsız olarak her modülde tam yetkilidir.</p>
    </div>
  );
}

function CompaniesScreen({ flash }: { flash: (m: string) => void }) {
  const [companies, setCompanies] = useState<PortalCompany[] | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', taxId: '', country: '', currency: 'USD', ownerUsername: '', ownerPassword: '', ownerEmail: '' });
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<{ username: string; password: string } | null>(null);

  const [listQ, setListQ] = useState('');
  const [listPage, setListPage] = useState(1);
  const [listMeta, setListMeta] = useState({ total: 0, totalPages: 1 });
  const [listLoading, setListLoading] = useState(true);

  const load = async () => {
    setListLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(listPage), pageSize: '10' });
      if (listQ.trim()) sp.set('q', listQ.trim());
      const r = await apiRequest('/api/portal/companies?' + sp.toString());
      setCompanies(r.companies);
      setListMeta({ total: r.total || 0, totalPages: r.totalPages || 1 });
    } catch { setCompanies([]); }
    finally { setListLoading(false); }
  };
  useEffect(() => {
    const t = setTimeout(() => { void load(); }, listQ ? 300 : 0);
    return () => clearTimeout(t);
  }, [listQ, listPage]);

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
    let out = '';
    const rnd = new Uint32Array(14);
    crypto.getRandomValues(rnd);
    for (const v of rnd) out += chars[v % chars.length];
    setForm(f => ({ ...f, ownerPassword: out }));
  };

  const createCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!form.name.trim() || !form.ownerUsername.trim()) { setFormError('Firma adı ve owner kullanıcı adı zorunlu.'); return; }
    setBusy(true);
    try {
      const r = await apiRequest('/api/portal/companies', { method: 'POST', body: JSON.stringify({ ...form, ownerPassword: form.ownerPassword || undefined }) });
      setShowForm(false);
      setForm({ name: '', taxId: '', country: '', currency: 'USD', ownerUsername: '', ownerPassword: '', ownerEmail: '' });
      if (r.generated && r.ownerPassword) {
        setCreated({ username: r.ownerUsername, password: r.ownerPassword });
      } else {
        flash(`Firma oluşturuldu — owner: ${r.ownerUsername}`);
      }
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Firma oluşturulamadı.');
    } finally { setBusy(false); }
  };

  const toggle = async (c: PortalCompany, active: boolean) => {
    if (!active && !confirm(`"${c.name}" firması pasifleştirilecek. Firma kullanıcılarının oturumları kapatılacak ve portala girişleri engellenecek. Onaylıyor musunuz?`)) return;
    try {
      await apiRequest(`/api/portal/companies/${c.id}`, { method: 'PATCH', body: JSON.stringify({ active }) });
      flash(active ? `"${c.name}" aktifleştirildi.` : `"${c.name}" pasifleştirildi.`);
      await load();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'İşlem başarısız.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">Alıcı Firmalar</h1>
          <p className="mt-1 text-sm text-slate-500">Portala kayıtlı firmaları yönetin — yeni firma + owner hesabı tek adımda açılır.</p>
        </div>
        <button onClick={() => setShowForm(s => !s)} className="ml-auto px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold flex items-center gap-2">
          <Plus size={16} /> Firma Ekle
        </button>
      </div>

      {created && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 space-y-2">
          <h3 className="text-sm font-bold text-emerald-900">Owner hesabı oluşturuldu — parolayı şimdi kopyalayın</h3>
          <p className="text-sm text-emerald-900 font-mono">Kullanıcı: {created.username} · Parola: {created.password}</p>
          <p className="text-xs text-emerald-800">Bu parola yalnızca bir kez gösterilir. Owner ilk girişten sonra üst barın anahtar simgesinden parolasını değiştirebilir.</p>
          <button onClick={() => { setCreated(null); }} className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold">Tamam, kaydettim</button>
        </div>
      )}

      {showForm && (
        <form onSubmit={createCompany} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Yeni Alıcı Firma</h2>
          {formError && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{formError}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Firma Adı *</span>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Vergi No</span>
              <input value={form.taxId} onChange={e => setForm({ ...form, taxId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Ülke</span>
              <input value={form.country} onChange={e => setForm({ ...form, country: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Para Birimi</span>
              <select value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                <option value="USD">USD</option><option value="EUR">EUR</option><option value="TRY">TRY</option>
              </select></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Owner Kullanıcı Adı *</span>
              <input value={form.ownerUsername} onChange={e => setForm({ ...form, ownerUsername: e.target.value })} placeholder="Örn: acme_owner" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Owner E-postası <span className="font-normal text-slate-400">(bildirimler için)</span></span>
              <input type="email" value={form.ownerEmail} onChange={e => setForm({ ...form, ownerEmail: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-600 mb-1">Owner Parolası (boş bırakılırsa üretilir)</span>
              <div className="flex gap-2">
                <input value={form.ownerPassword} onChange={e => setForm({ ...form, ownerPassword: e.target.value })} className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-blue-500" />
                <button type="button" onClick={generatePassword} className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50">Üret</button>
              </div></label>
          </div>
          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-bold disabled:opacity-60">{busy ? 'Oluşturuluyor…' : 'Firma Oluştur'}</button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">İptal</button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-2">
          <input value={listQ} onChange={e => { setListQ(e.target.value); setListPage(1); }} placeholder="Firma / vergi no ara…" className="ml-auto px-3 py-1.5 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
        </div>
        {listLoading ? (
          <p className="px-5 py-8 text-center text-sm text-slate-400">Yükleniyor…</p>
        ) : (companies || []).length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-slate-400">{listQ ? 'Filtreye uyan firma bulunamadı.' : 'Henüz alıcı firma yok — "Firma Ekle" ile ilk firmayı açın.'}</p>
        ) : (
          <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3">Firma</th>
                  <th className="px-5 py-3">Ülke</th>
                  <th className="px-5 py-3">Kullanıcı</th>
                  <th className="px-5 py-3">Talep</th>
                  <th className="px-5 py-3">Sipariş</th>
                  <th className="px-5 py-3">Kayıt</th>
                  <th className="px-5 py-3">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(companies || []).map(c => (
                  <tr key={c.id} className="bg-white">
                    <td className="px-5 py-3">
                      <div className="font-semibold text-slate-900">{c.name}</div>
                      <div className="text-[11px] text-slate-400">{c.currency}{c.taxId ? ` · VKN: ${c.taxId}` : ''}</div>
                    </td>
                    <td className="px-5 py-3 text-slate-600">{c.country || '—'}</td>
                    <td className="px-5 py-3 text-slate-600">{c.users}</td>
                    <td className="px-5 py-3 text-slate-600">{c.requests}</td>
                    <td className="px-5 py-3 text-slate-600">{c.orders}</td>
                    <td className="px-5 py-3 text-slate-500">{formatDate(c.createdAt)}</td>
                    <td className="px-5 py-3">
                      <button onClick={() => toggle(c, false)} className="text-xs font-bold text-red-600 hover:text-red-700">Pasifleştir</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>{listMeta.total} firma · sayfa {listPage}/{listMeta.totalPages}</span>
            <div className="flex gap-2">
              <button onClick={() => setListPage(p => Math.max(1, p - 1))} disabled={listPage <= 1} className="px-3 py-1.5 rounded-lg border border-slate-300 font-bold disabled:opacity-40">← Önceki</button>
              <button onClick={() => setListPage(p => Math.min(listMeta.totalPages, p + 1))} disabled={listPage >= listMeta.totalPages} className="px-3 py-1.5 rounded-lg border border-slate-300 font-bold disabled:opacity-40">Sonraki →</button>
            </div>
          </div>
          </>
        )}
      </div>
      <p className="text-xs text-slate-500">Pasifleştirilen firmaların kullanıcılarının oturumları kapatılır; firma kaydı arşivde kalır (silinmez).</p>
    </div>
  );
}

/* ───────────────────────── M1: Sevkiyat Bilgileri (master 5.3D) ───────────────────────── */
const TRANSPORT_MODE_LABELS: Record<string, string> = { sea: 'Deniz Yolu', road: 'Kara Yolu', air: 'Hava Yolu', rail: 'Demiryolu' };

function ShippingSection({ order, shipping, isAdmin, onChanged, flash }: { order: Order; shipping: ShippingInfo; isAdmin: boolean; onChanged: () => void; flash: (m: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<ShippingInfo>({ ...shipping });
  const [saving, setSaving] = useState(false);

  useEffect(() => { setForm({ ...shipping }); }, [shipping]);

  const save = async () => {
    setSaving(true);
    try {
      await apiRequest(`/api/portal/orders/${order.id}/shipping`, { method: 'PATCH', body: JSON.stringify(form) });
      flash('Sevkiyat bilgileri güncellendi.');
      setEditing(false);
      onChanged();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Sevkiyat bilgileri kaydedilemedi.');
    } finally { setSaving(false); }
  };

  const rows: [string, string | null][] = [
    ['Taşıma Şekli', shipping.transportMode ? TRANSPORT_MODE_LABELS[shipping.transportMode] || shipping.transportMode : null],
    ['Taşıyıcı Firma', shipping.carrier],
    ['Forwarder', shipping.forwarder],
    ['Konteyner Numarası', shipping.containerNumber],
    ['Mühür Numarası', shipping.sealNumber],
    ['Gemi / Araç', shipping.vesselName],
    ['Booking Numarası', shipping.bookingNumber],
    ['BL / AWB / CMR Numarası', shipping.blNumber],
    ['Yükleme Ülkesi', shipping.loadingCountry],
    ['Varış Ülkesi', shipping.destinationCountry],
    ['Yükleme Limanı / Noktası', shipping.loadingPort],
    ['Varış Limanı / Noktası', shipping.destinationPort],
    ['ETD (Tahmini Çıkış)', shipping.etd ? formatDate(shipping.etd) : null],
    ['ETA (Tahmini Varış)', shipping.eta ? formatDate(shipping.eta) : null],
    ['Fiili Hareket Tarihi', shipping.actualDeparture ? formatDate(shipping.actualDeparture) : null],
    ['Fiili Varış Tarihi', shipping.actualArrival ? formatDate(shipping.actualArrival) : null],
  ];

  const F = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <label className="block"><span className="block text-xs text-slate-500 mb-1">{label}</span>{children}</label>
  );
  const inputCls = "w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500";

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Sevkiyat Bilgileri</h2>
        {shipping.eta && <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">ETA: {formatDate(shipping.eta)}</span>}
        {isAdmin && (
          <button onClick={() => setEditing(e => !e)} className="ml-auto px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold">
            {editing ? 'Düzenlemeyi Kapat' : 'Düzenle (EXIMERA)'}
          </button>
        )}
      </div>

      {!editing ? (
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 text-sm">
          {rows.map(([label, value]) => (
            <div key={label}><dt className="text-slate-500">{label}</dt><dd className="font-semibold text-slate-900">{value || '—'}</dd></div>
          ))}
        </dl>
      ) : (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <F label="Taşıma Şekli">
              <select value={form.transportMode || ''} onChange={e => setForm({ ...form, transportMode: e.target.value })} className={inputCls}>
                <option value="">Seçilmedi</option>
                <option value="sea">Deniz Yolu</option>
                <option value="road">Kara Yolu</option>
                <option value="air">Hava Yolu</option>
                <option value="rail">Demiryolu</option>
              </select>
            </F>
            <F label="Taşıyıcı Firma"><input value={form.carrier || ''} onChange={e => setForm({ ...form, carrier: e.target.value })} className={inputCls} /></F>
            <F label="Forwarder"><input value={form.forwarder || ''} onChange={e => setForm({ ...form, forwarder: e.target.value })} className={inputCls} /></F>
            <F label="Konteyner Numarası"><input value={form.containerNumber || ''} onChange={e => setForm({ ...form, containerNumber: e.target.value })} className={inputCls} /></F>
            <F label="Mühür Numarası"><input value={form.sealNumber || ''} onChange={e => setForm({ ...form, sealNumber: e.target.value })} className={inputCls} /></F>
            <F label="Gemi / Araç"><input value={form.vesselName || ''} onChange={e => setForm({ ...form, vesselName: e.target.value })} className={inputCls} /></F>
            <F label="Booking Numarası"><input value={form.bookingNumber || ''} onChange={e => setForm({ ...form, bookingNumber: e.target.value })} className={inputCls} /></F>
            <F label="BL / AWB / CMR Numarası"><input value={form.blNumber || ''} onChange={e => setForm({ ...form, blNumber: e.target.value })} className={inputCls} /></F>
            <F label="Yükleme Ülkesi"><input value={form.loadingCountry || ''} onChange={e => setForm({ ...form, loadingCountry: e.target.value })} className={inputCls} /></F>
            <F label="Varış Ülkesi"><input value={form.destinationCountry || ''} onChange={e => setForm({ ...form, destinationCountry: e.target.value })} className={inputCls} /></F>
            <F label="Yükleme Limanı / Noktası"><input value={form.loadingPort || ''} onChange={e => setForm({ ...form, loadingPort: e.target.value })} className={inputCls} /></F>
            <F label="Varış Limanı / Noktası"><input value={form.destinationPort || ''} onChange={e => setForm({ ...form, destinationPort: e.target.value })} className={inputCls} /></F>
            <F label="ETD (Tahmini Çıkış)"><input type="date" value={form.etd || ''} onChange={e => setForm({ ...form, etd: e.target.value })} className={inputCls} /></F>
            <F label="ETA (Tahmini Varış)"><input type="date" value={form.eta || ''} onChange={e => setForm({ ...form, eta: e.target.value })} className={inputCls} /></F>
            <F label="Fiili Hareket Tarihi"><input type="date" value={form.actualDeparture || ''} onChange={e => setForm({ ...form, actualDeparture: e.target.value })} className={inputCls} /></F>
            <F label="Fiili Varış Tarihi"><input type="date" value={form.actualArrival || ''} onChange={e => setForm({ ...form, actualArrival: e.target.value })} className={inputCls} /></F>
          </div>
          <p className="text-xs text-slate-500">ETA güncellendiğinde alıcıya bildirim + e-posta gönderilir. Fiili hareket/varış ilk kez girildiğinde sevkiyat bildirimi tetiklenir.</p>
          <div className="flex justify-end gap-2">
            <button onClick={() => { setEditing(false); setForm({ ...shipping }); }} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">İptal</button>
            <button onClick={save} disabled={saving} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-60">{saving ? 'Kaydediliyor…' : 'Kaydet'}</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── M4: Destek Talepleri (ticket sistemi) ─────────────────────────────────
interface TicketSummary { id: string; ticketNumber: string; subject: string; category: string; categoryLabel: string; priority: string; priorityLabel: string; status: string; statusLabel: string; orderId: string | null; createdBy: string | null; messageCount: number; createdAt: string; updatedAt: string; companyName?: string; }
interface TicketMessage { id: string; author: string | null; role: string; message: string; createdAt: string; }
interface TicketDetail extends TicketSummary { companyName?: string; closedAt: string | null; }

const TICKET_STATUS_TONES: Record<string, string> = {
  open: 'bg-blue-50 text-blue-700 border-blue-200', in_progress: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  waiting_buyer: 'bg-amber-50 text-amber-800 border-amber-300', waiting_third_party: 'bg-purple-50 text-purple-700 border-purple-200',
  resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200', closed: 'bg-slate-200 text-slate-600 border-slate-300',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
};
const TICKET_PRIORITY_TONES: Record<string, string> = {
  low: 'bg-slate-100 text-slate-600 border-slate-300', normal: 'bg-slate-100 text-slate-700 border-slate-300',
  high: 'bg-amber-50 text-amber-800 border-amber-300', urgent: 'bg-red-50 text-red-700 border-red-300',
};
const TICKET_CATEGORY_OPTIONS: [string, string][] = [['order', 'Sipariş & Takip'], ['shipment', 'Sevkiyat & Lojistik'], ['payment', 'Ödeme & Finans'], ['document', 'Belge Talebi'], ['quality', 'Kalite & Uyumsuzluk'], ['other', 'Diğer']];
const TICKET_PRIORITY_OPTIONS: [string, string][] = [['low', 'Düşük'], ['normal', 'Normal'], ['high', 'Yüksek'], ['urgent', 'Acil']];

function TicketScreen({ fetchPage, orders, onChanged, flash, isAdmin }: { fetchPage: (sp: URLSearchParams) => Promise<any>; orders: Array<{ id: string; orderNumber: string }>; onChanged: () => void; flash: (m: string) => void; isAdmin: boolean }) {
  const [tickets, setTickets] = useState<TicketSummary[] | null>(null);
  const [listMeta, setListMeta] = useState({ page: 1, totalPages: 1, total: 0 });
  const [listQ, setListQ] = useState('');
  const [listStatus, setListStatus] = useState('');
  const [listPage, setListPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ ticket: TicketDetail; messages: TicketMessage[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [newForm, setNewForm] = useState({ subject: '', category: 'other', priority: 'normal', orderId: '', message: '' });
  const [reply, setReply] = useState('');

  const load = async () => {
    try {
      const sp = new URLSearchParams({ page: String(listPage), pageSize: '10' });
      if (listQ.trim()) sp.set('q', listQ.trim());
      if (listStatus) sp.set('status', listStatus);
      const data = await fetchPage(sp);
      setTickets(data.tickets || []);
      setListMeta({ page: data.page, totalPages: data.totalPages, total: data.total });
    } catch { setTickets([]); }
  };

  useEffect(() => {
    const t = setTimeout(() => { void load(); }, listQ || listStatus ? 300 : 0);
    return () => clearTimeout(t);
  }, [listQ, listStatus, listPage]);

  const openTicket = async (id: string) => {
    setSelectedId(id);
    setBusy(true);
    try {
      const r = await apiRequest(`/api/portal/tickets/${id}`);
      setDetail(r);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Talep açılamadı.');
    } finally { setBusy(false); }
  };

  const refreshDetail = async () => {
    if (!selectedId) return;
    const r = await apiRequest(`/api/portal/tickets/${selectedId}`);
    setDetail(r);
  };

  const createTicket = async () => {
    if (!newForm.subject.trim()) { flash('Konu girin.'); return; }
    if (!newForm.message.trim()) { flash('Talep açıklaması girin.'); return; }
    setBusy(true);
    try {
      const r = await apiRequest('/api/portal/tickets', { method: 'POST', body: JSON.stringify(newForm) });
      flash(`Talep oluşturuldu: ${r.ticketNumber}`);
      setShowNew(false);
      setNewForm({ subject: '', category: 'other', priority: 'normal', orderId: '', message: '' });
      await load();
      onChanged();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Talep oluşturulamadı.');
    } finally { setBusy(false); }
  };

  const sendReply = async () => {
    if (!selectedId) return;
    if (!reply.trim()) { flash('Mesaj girin.'); return; }
    setBusy(true);
    try {
      await apiRequest(`/api/portal/tickets/${selectedId}/messages`, { method: 'POST', body: JSON.stringify({ message: reply }) });
      flash('Mesaj gönderildi.');
      setReply('');
      await refreshDetail();
      await load();
      onChanged();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Mesaj gönderilemedi.');
    } finally { setBusy(false); }
  };

  const ticketAction = async (action: string, extra?: Record<string, unknown>) => {
    if (!selectedId) return;
    setBusy(true);
    try {
      await apiRequest(`/api/portal/tickets/${selectedId}`, { method: 'PATCH', body: JSON.stringify({ action, ...extra }) });
      flash('Talep güncellendi.');
      await refreshDetail();
      await load();
      onChanged();
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Talep güncellenemedi.');
    } finally { setBusy(false); }
  };

  if (selectedId && detail) {
    const t = detail.ticket;
    return (
      <div className="space-y-5">
        <div className="flex items-center gap-3">
          <button onClick={() => { setSelectedId(null); setDetail(null); }} className="px-3 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold">← Geri</button>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">{t.ticketNumber}</h1>
          <span className={cn('text-xs font-bold px-2.5 py-1 rounded-full border', TICKET_STATUS_TONES[t.status] || 'bg-slate-100 text-slate-700 border-slate-300')}>{t.statusLabel}</span>
          <span className={cn('text-xs font-bold px-2.5 py-1 rounded-full border', TICKET_PRIORITY_TONES[t.priority] || 'bg-slate-100 border-slate-300')}>{t.priorityLabel}</span>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">{t.subject}</h2>
          <p className="text-xs text-slate-500 mt-1">
            {t.categoryLabel}
            {isAdmin && t.companyName ? ` · ${t.companyName}` : ''}
            {t.createdBy ? ` · Açan: ${t.createdBy}` : ''}
            {' · '}{formatDate(t.createdAt)}
          </p>
          {isAdmin && (
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              <select value={t.priority} onChange={e => { void ticketAction('set_priority', { priority: e.target.value }); }} disabled={busy} className="px-2 py-1.5 rounded-lg border border-slate-300 text-xs font-bold">
                {TICKET_PRIORITY_OPTIONS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
              </select>
              {t.status === 'open' && <button onClick={() => { void ticketAction('take'); }} disabled={busy} className="text-xs font-bold px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-50">İşleme Al</button>}
              {['open', 'in_progress'].includes(t.status) && <button onClick={() => { void ticketAction('wait_third'); }} disabled={busy} className="text-xs font-bold px-3 py-1.5 rounded-lg border border-purple-300 text-purple-700 bg-white hover:bg-purple-50 disabled:opacity-50">3. Taraf Bekleniyor</button>}
              {['open', 'in_progress', 'waiting_buyer', 'waiting_third_party'].includes(t.status) && <button onClick={() => { void ticketAction('resolve'); }} disabled={busy} className="text-xs font-bold px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50">Çözüldü İşaretle</button>}
              {['resolved'].includes(t.status) && <button onClick={() => { void ticketAction('close'); }} disabled={busy} className="text-xs font-bold px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-white disabled:opacity-50">Kapat</button>}
              {t.status === 'closed' && <button onClick={() => { void ticketAction('reopen'); }} disabled={busy} className="text-xs font-bold px-3 py-1.5 rounded-lg border border-blue-300 text-blue-700 bg-white hover:bg-blue-50 disabled:opacity-50">Yeniden Aç</button>}
              {['open', 'in_progress', 'waiting_buyer', 'waiting_third_party'].includes(t.status) && <button onClick={() => { void ticketAction('cancel'); }} disabled={busy} className="text-xs font-bold px-3 py-1.5 rounded-lg border border-red-300 text-red-700 bg-white hover:bg-red-50 disabled:opacity-50">İptal Et</button>}
            </div>
          )}
          {!isAdmin && (
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              {t.status === 'resolved' && (
                <>
                  <button onClick={() => { void ticketAction('close'); }} disabled={busy} className="text-xs font-bold px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white disabled:opacity-50">Çözümü Onayla &amp; Kapat</button>
                  <button onClick={() => { void ticketAction('reopen'); }} disabled={busy} className="text-xs font-bold px-3 py-1.5 rounded-lg border border-amber-300 text-amber-800 bg-white hover:bg-amber-50 disabled:opacity-50">Memnun Değilim — Yeniden Aç</button>
                </>
              )}
              {t.status === 'closed' && <button onClick={() => { void ticketAction('reopen'); }} disabled={busy} className="text-xs font-bold px-3 py-1.5 rounded-lg border border-blue-300 text-blue-700 bg-white hover:bg-blue-50 disabled:opacity-50">Yeniden Aç</button>}
            </div>
          )}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Mesajlar ({detail.messages.length})</h2>
          <ul className="space-y-3">
            {detail.messages.map(m => (
              <li key={m.id} className={cn('p-3 rounded-xl border', m.role === 'admin' ? 'border-blue-200 bg-blue-50/50' : 'border-slate-200 bg-slate-50')}>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-900">{m.role === 'admin' ? 'EXIMERA' : (m.author || 'Alıcı')}</span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-600">{m.role === 'admin' ? 'İç Birim' : 'Alıcı'}</span>
                  <span className="text-xs text-slate-400 ml-auto">{formatDateTime(m.createdAt)}</span>
                </div>
                <p className="text-sm text-slate-700 mt-1 whitespace-pre-wrap">{m.message}</p>
              </li>
            ))}
          </ul>
          {t.status !== 'cancelled' && (
            <div className="mt-4">
              <textarea value={reply} onChange={e => setReply(e.target.value)} rows={3} placeholder={isAdmin ? 'Alıcıya yanıt yazın — bildirim + e-posta gönderilir.' : 'Yanıtınızı yazın…'} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
              <div className="mt-2 flex justify-end">
                <button onClick={sendReply} disabled={busy || !reply.trim()} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-60">Gönder</button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">Destek Talepleri</h1>
        <button onClick={() => setShowNew(!showNew)} className="ml-auto flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold">
          <Plus size={15} /> Yeni Talep
        </button>
      </div>
      {showNew && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-5 lg:p-6">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Yeni Destek Talebi</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <label className="block sm:col-span-2"><span className="block text-xs text-slate-500 mb-1">Konu</span>
              <input value={newForm.subject} onChange={e => setNewForm({ ...newForm, subject: e.target.value })} placeholder="Örn: Konteyner belgesi eksik" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
            </label>
            <label className="block"><span className="block text-xs text-slate-500 mb-1">Kategori</span>
              <select value={newForm.category} onChange={e => setNewForm({ ...newForm, category: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                {TICKET_CATEGORY_OPTIONS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
              </select>
            </label>
            <label className="block"><span className="block text-xs text-slate-500 mb-1">Öncelik</span>
              <select value={newForm.priority} onChange={e => setNewForm({ ...newForm, priority: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                {TICKET_PRIORITY_OPTIONS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}
              </select>
            </label>
            <label className="block sm:col-span-2 lg:col-span-3"><span className="block text-xs text-slate-500 mb-1">İlgili Sipariş (isteğe bağlı)</span>
              <select value={newForm.orderId} onChange={e => setNewForm({ ...newForm, orderId: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                <option value="">— Genel talep (siparişe bağlı değil) —</option>
                {orders.map(o => <option key={o.id} value={o.id}>{o.orderNumber}</option>)}
              </select>
            </label>
          </div>
          <label className="block mt-3"><span className="block text-xs text-slate-500 mb-1">Açıklama</span>
            <textarea value={newForm.message} onChange={e => setNewForm({ ...newForm, message: e.target.value })} rows={3} placeholder="Sorununuzu detaylı açıklayın…" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
          </label>
          <div className="mt-3 flex justify-end gap-2">
            <button onClick={() => setShowNew(false)} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 text-sm font-bold">İptal</button>
            <button onClick={createTicket} disabled={busy} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-60">Talebi Gönder</button>
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <input value={listQ} onChange={e => { setListQ(e.target.value); setListPage(1); }} placeholder="Konu / talep no ile ara…" className="px-3 py-2 rounded-lg border border-slate-300 text-sm w-full sm:w-64 focus:outline-none focus:ring-1 focus:ring-blue-500" />
        <select value={listStatus} onChange={e => { setListStatus(e.target.value); setListPage(1); }} className="px-3 py-2 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700">
          <option value="">Tüm durumlar</option>
          {(['open', 'in_progress', 'waiting_buyer', 'waiting_third_party', 'resolved', 'closed', 'cancelled'] as const).map(st => <option key={st} value={st}>{(['Yeni', 'İşlemde', 'Alıcı Yanıtı Bekleniyor', 'Üçüncü Taraf Bekleniyor', 'Çözüldü', 'Kapandı', 'İptal'] as const)[(['open', 'in_progress', 'waiting_buyer', 'waiting_third_party', 'resolved', 'closed', 'cancelled'] as const).indexOf(st)]}</option>)}
        </select>
      </div>
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {tickets === null ? (
          <p className="text-sm text-slate-400 p-5">Yükleniyor…</p>
        ) : tickets.length === 0 ? (
          <p className="text-sm text-slate-400 p-5">Destek talebi bulunamadı.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {tickets.map(t => (
              <li key={t.id}>
                <button onClick={() => { void openTicket(t.id); }} className="w-full text-left p-4 lg:p-5 hover:bg-slate-50 transition-colors flex items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-slate-500">{t.ticketNumber}</span>
                      <span className="text-sm font-bold text-slate-900 truncate">{t.subject}</span>
                      <span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', TICKET_STATUS_TONES[t.status] || 'bg-slate-100 border-slate-300')}>{t.statusLabel}</span>
                      <span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', TICKET_PRIORITY_TONES[t.priority] || 'bg-slate-100 border-slate-300')}>{t.priorityLabel}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {t.categoryLabel}
                      {isAdmin && t.companyName ? ` · ${t.companyName}` : ''}
                      {' · '}{t.messageCount} mesaj · Son güncelleme: {formatDate(t.updatedAt)}
                    </p>
                  </div>
                  <ChevronRight size={16} className="text-slate-400 mt-1" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {listMeta.totalPages > 1 && (
        <div className="flex items-center gap-2">
          <button onClick={() => setListPage(Math.max(1, listPage - 1))} disabled={listPage <= 1} className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 text-xs font-bold disabled:opacity-40">← Önceki</button>
          <span className="text-xs text-slate-500">Sayfa {listPage} / {listMeta.totalPages} — {listMeta.total} talep</span>
          <button onClick={() => setListPage(Math.min(listMeta.totalPages, listPage + 1))} disabled={listPage >= listMeta.totalPages} className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 text-xs font-bold disabled:opacity-40">Sonraki →</button>
        </div>
      )}
    </div>
  );
}

// ── M5: Dashboard v2 — 10 KPI + grafikler + listeler ──────────────────────
const DASH_STATUS_COLORS: Record<string, string> = {
  confirmed: '#2563eb', prepayment_pending: '#f59e0b', in_production: '#7c3aed', quality_check: '#0ea5e9',
  ready_to_ship: '#10b981', in_transit: '#f97316', delivered: '#22c55e', closed: '#64748b', cancelled: '#ef4444',
};

function DashboardV2Section({ v2, isAdmin }: { v2: DashboardV2; isAdmin?: boolean }) {
  const k = v2.kpis;
  const fmtMoney = (n: number) => `${Number(n).toLocaleString('tr-TR', { maximumFractionDigits: 0 })} ${v2.currency}`;
  const kpiCards: Array<{ label: string; value: string; accent: string }> = [
    { label: 'Toplam Sipariş', value: String(k.totalOrders), accent: 'text-blue-600' },
    { label: 'Aktif Sipariş', value: String(k.activeOrders), accent: 'text-indigo-600' },
    { label: 'Transitte', value: String(k.inTransitOrders), accent: 'text-orange-600' },
    { label: 'Teslim Edilen', value: String(k.deliveredOrders), accent: 'text-emerald-600' },
    { label: 'Yaklaşan Teslimat (30 gün)', value: String(k.upcomingDeliveries), accent: 'text-amber-600' },
    { label: 'Toplam Hacim', value: fmtMoney(k.totalVolume), accent: 'text-slate-900' },
    { label: 'Ödenen', value: fmtMoney(k.paidAmount), accent: 'text-green-700' },
    { label: 'Kalan Bakiye', value: fmtMoney(k.outstandingAmount), accent: k.outstandingAmount > 0 ? 'text-amber-700' : 'text-green-700' },
    { label: 'Doğrulama Bekleyen Ödeme', value: String(k.pendingPaymentDeclarations), accent: 'text-purple-600' },
    { label: 'Açık Destek Talebi', value: String(k.openTickets), accent: 'text-red-600' },
  ];
  const distData = v2.statusDistribution.map(d => ({ name: STATUS_LABELS[d.status] || d.status, value: d.count, status: d.status }));
  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {kpiCards.map(c => (
          <div key={c.label} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className={cn('text-xl font-extrabold', c.accent)}>{c.value}</div>
            <div className="text-[11px] text-slate-500 mt-1 font-semibold">{c.label}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-2">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Aylık Hacim (son 6 ay)</h2>
          {v2.monthlyVolume.length === 0 ? (
            <p className="text-sm text-slate-400">Henüz sipariş verisi yok.</p>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={v2.monthlyVolume}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <ReTooltip formatter={(value) => fmtMoney(Number(value)) as never} />
                  <Bar dataKey="volume" fill="#2563eb" radius={[6, 6, 0, 0]} name="Hacim" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Durum Dağılımı</h2>
          {distData.length === 0 ? (
            <p className="text-sm text-slate-400">Henüz sipariş verisi yok.</p>
          ) : (
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={distData} dataKey="value" nameKey="name" innerRadius={40} outerRadius={70} paddingAngle={2}>
                    {distData.map(d => <Cell key={d.status} fill={DASH_STATUS_COLORS[d.status] || '#94a3b8'} />)}
                  </Pie>
                  <ReTooltip />
                  <ReLegend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Yaklaşan Teslimatlar</h2>
          {v2.upcomingDeliveries.length === 0 ? (
            <p className="text-sm text-slate-400">Önümüzdeki 30 günde teslimat yok.</p>
          ) : (
            <ul className="space-y-2">
              {v2.upcomingDeliveries.map(o => (
                <li key={o.id} className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-slate-500">{o.orderNumber}</span>
                      <span className="text-sm font-semibold text-slate-900 truncate">{o.productName}</span>
                    </div>
                    {isAdmin && o.companyName && <p className="text-xs text-slate-500">{o.companyName}</p>}
                  </div>
                  <span className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-1 rounded-lg">{o.estimatedDelivery}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Son Belgeler</h2>
          {v2.recentDocuments.length === 0 ? (
            <p className="text-sm text-slate-400">Henüz belge yüklenmedi.</p>
          ) : (
            <ul className="space-y-2">
              {v2.recentDocuments.map(d => (
                <li key={d.id} className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50">
                  <span className="text-lg">{DOCUMENT_ICONS[d.type] || '📎'}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 truncate">{d.title}</span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">v{d.currentVersion}</span>
                      {d.isDraft && <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">Taslak</span>}
                    </div>
                    <p className="text-xs text-slate-500">{d.orderNumber}{isAdmin && d.companyName ? ` · ${d.companyName}` : ''} · {formatDate(d.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}

// ── M6: Portal AI Asistanları — sohbet paneli (sağ panel / mobil tam ekran) ─
interface AiAssistantDef { id: string; name: string; description: string; greeting: string; suggestions: string[]; }
interface AiChatMessage { id: string; role: 'user' | 'assistant'; content: string; intent?: string | null; createdAt?: string; feedback?: 'up' | 'down' | null; }
interface AiSessionSummary { id: string; assistant: string; title: string; messageCount: number; updatedAt: string; }

function ChatPanel({ isAdmin }: { isAdmin: boolean }) {
  const [open, setOpen] = useState(false);
  const [assistants, setAssistants] = useState<AiAssistantDef[]>([]);
  const [assistant, setAssistant] = useState('general');
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [sessions, setSessions] = useState<AiSessionSummary[]>([]);

  useEffect(() => {
    if (!open || assistants.length) return;
    apiRequest('/api/portal/ai/assistants').then(r => setAssistants(r.assistants || [])).catch(() => {});
  }, [open, assistants.length]);

  const loadSessions = async () => {
    try {
      const r = await apiRequest(`/api/portal/ai/sessions${assistant ? `?assistant=${assistant}` : ''}`);
      setSessions(r.sessions || []);
    } catch { setSessions([]); }
  };

  const switchAssistant = async (id: string) => {
    setAssistant(id);
    setMessages([]);
    setSessionId(null);
    setSuggestions([]);
    setShowHistory(false);
    const def = assistants.find(a => a.id === id);
    if (def) {
      setMessages([{ id: 'greet', role: 'assistant', content: def.greeting, feedback: null }]);
      setSuggestions(def.suggestions);
    }
  };

  useEffect(() => {
    if (open && assistants.length && !sessionId && messages.length === 0) {
      void switchAssistant(assistant);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, assistants.length]);

  const send = async (text: string) => {
    if (!text.trim() || busy) return;
    setBusy(true);
    const userMsg: AiChatMessage = { id: `u-${Date.now()}`, role: 'user', content: text, feedback: null };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    try {
      const r = await apiRequest('/api/portal/ai/chat', { method: 'POST', body: JSON.stringify({ assistant, sessionId, message: text }) });
      setSessionId(r.sessionId);
      setMessages(prev => [...prev, { id: r.messageId || `a-${Date.now()}`, role: 'assistant', content: r.reply, intent: r.intent, feedback: null }]);
      setSuggestions(r.suggestions || []);
    } catch (err) {
      setMessages(prev => [...prev, { id: `e-${Date.now()}`, role: 'assistant', content: err instanceof Error ? err.message : 'Yanıt alınamadı.', feedback: null }]);
    } finally { setBusy(false); }
  };

  const openSession = async (id: string) => {
    setShowHistory(false);
    setBusy(true);
    try {
      const r = await apiRequest(`/api/portal/ai/sessions/${id}`);
      setSessionId(r.session.id);
      setMessages((r.messages || []).map((m: any) => ({ id: m.id, role: m.role, content: m.content, intent: m.intent, feedback: null })));
      setSuggestions([]);
    } catch (err) {
      setMessages([{ id: `e-${Date.now()}`, role: 'assistant', content: err instanceof Error ? err.message : 'Konuşma açılamadı.', feedback: null }]);
    } finally { setBusy(false); }
  };

  const sendFeedback = async (messageId: string, helpful: 'up' | 'down') => {
    setMessages(prev => prev.map(m => (m.id === messageId ? { ...m, feedback: helpful } : m)));
    try {
      await apiRequest('/api/portal/ai/feedback', { method: 'POST', body: JSON.stringify({ messageId, helpful: helpful === 'up' }) });
    } catch { /* sessiz — geri bildirim opsiyonel */ }
  };

  const current = assistants.find(a => a.id === assistant);

  return (
    <>
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-5 right-5 z-40 w-12 h-12 rounded-full bg-blue-600 hover:bg-blue-500 text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105"
        aria-label="AI Asistan"
      >
        {open ? <X size={20} /> : <Bot size={22} />}
      </button>
      {open && (
        <div className="fixed inset-0 lg:inset-y-0 lg:right-0 lg:left-auto lg:w-[420px] z-30 bg-slate-100 shadow-2xl border-l border-slate-200 flex flex-col">
          <div className="bg-slate-900 text-white p-4">
            <div className="flex items-center gap-2">
              <Bot size={18} className="text-blue-400" />
              <h2 className="text-sm font-bold">EXIMERA AI Asistanları</h2>
              <button onClick={() => setShowHistory(!showHistory)} className="ml-auto text-xs text-slate-300 hover:text-white flex items-center gap-1"><Clock size={13} /> Geçmiş</button>
              <button onClick={() => setOpen(false)} className="lg:hidden text-slate-300 hover:text-white" aria-label="Kapat"><X size={16} /></button>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-1.5">
              {assistants.map(a => (
                <button key={a.id} onClick={() => { void switchAssistant(a.id); }} className={cn('text-[10px] font-bold px-2 py-1.5 rounded-lg truncate transition-colors', assistant === a.id ? 'bg-blue-600 text-white' : 'bg-white/10 text-slate-300 hover:bg-white/20')}>
                  {a.name.replace(' Asistanı', '')}
                </button>
              ))}
            </div>
          </div>
          {showHistory ? (
            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Konuşma Geçmişi</p>
              {sessions.length === 0 ? (
                <p className="text-sm text-slate-400">Kayıtlı konuşma yok.</p>
              ) : sessions.map(s => (
                <button key={s.id} onClick={() => { void openSession(s.id); }} className="w-full text-left p-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">{assistants.find(a => a.id === s.assistant)?.name || s.assistant}</span>
                    <span className="text-xs text-slate-400 ml-auto">{s.messageCount} mesaj</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-800 truncate mt-1">{s.title}</p>
                  <p className="text-[11px] text-slate-400">{formatDate(s.updatedAt)}</p>
                </button>
              ))}
            </div>
          ) : (
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {current && messages.length <= 1 && (
                  <div className="text-xs text-slate-500 bg-white border border-slate-200 rounded-xl p-3">{current.description}</div>
                )}
                {messages.map(m => (
                  <div key={m.id} className={cn('flex', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                    <div className={cn('max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm whitespace-pre-wrap', m.role === 'user' ? 'bg-blue-600 text-white rounded-br-md' : 'bg-white border border-slate-200 text-slate-800 rounded-bl-md')}>
                      {m.content}
                      {m.role === 'assistant' && m.intent && (
                        <div className="flex items-center gap-2 mt-2 pt-2 border-t border-slate-100">
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-mono">{m.intent}</span>
                          <span className="ml-auto flex gap-1">
                            <button onClick={() => { void sendFeedback(m.id, 'up'); }} className={cn('text-xs', m.feedback === 'up' ? 'text-emerald-600' : 'text-slate-300 hover:text-emerald-600')} aria-label="Faydalı">👍</button>
                            <button onClick={() => { void sendFeedback(m.id, 'down'); }} className={cn('text-xs', m.feedback === 'down' ? 'text-red-600' : 'text-slate-300 hover:text-red-600')} aria-label="Faydasız">👎</button>
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
                {busy && <div className="text-xs text-slate-400 px-2">Yanıt hazırlanıyor…</div>}
              </div>
              {suggestions.length > 0 && (
                <div className="px-4 pb-2 flex flex-wrap gap-1.5">
                  {suggestions.slice(0, 3).map(sg => (
                    <button key={sg} onClick={() => { void send(sg); }} disabled={busy} className="text-[11px] font-semibold px-2.5 py-1.5 rounded-full border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-50">{sg}</button>
                  ))}
                </div>
              )}
              <div className="p-4 pt-0">
                <div className="flex gap-2">
                  <input
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(input); } }}
                    placeholder="Sorunuzu yazın…"
                    className="flex-1 px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                  <button onClick={() => { void send(input); }} disabled={busy || !input.trim()} className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold disabled:opacity-50" aria-label="Gönder"><ChevronRight size={16} /></button>
                </div>
                <p className="text-[10px] text-slate-400 mt-2">Kural tabanlı asistan — yanıtlar yalnızca kayıtlı verilerden üretilir, uydurma yapılmaz. {isAdmin ? 'İç birim görünümü: tüm firmalar.' : ''}</p>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}


// ── M8: Genel ekranlar — Sevkiyat / Ödemeler / Belgeler / Ürün & Kalite ────
const M8_TRANSPORT_MODES: Record<string, string> = { sea: 'Deniz', road: 'Karayolu', air: 'Hava', rail: 'Demiryolu' };
function fmtMoneyVal(n: number, cur: string) { return `${Number(n).toLocaleString('tr-TR', { maximumFractionDigits: 0 })} ${cur}`; }
function fmtBytes(b?: number) { if (!b && b !== 0) return '—'; if (b < 1024) return `${b} B`; if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`; return `${(b / 1024 / 1024).toFixed(2)} MB`; }
function StatusChip({ tone, children }: { tone: 'emerald' | 'blue' | 'amber' | 'red' | 'slate'; children: React.ReactNode }) {
  const tones: Record<string, string> = {
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200', blue: 'bg-blue-50 text-blue-700 border-blue-200',
    amber: 'bg-amber-50 text-amber-700 border-amber-200', red: 'bg-red-50 text-red-700 border-red-200', slate: 'bg-slate-100 text-slate-600 border-slate-200',
  };
  return <span className={`inline-flex px-2 py-0.5 rounded-full border text-[11px] font-bold whitespace-nowrap ${tones[tone]}`}>{children}</span>;
}

interface ShipmentRow { orderId: string; orderNumber: string; productName: string; quantity: number; currency: string; status: string; transportMode: string | null; carrier: string | null; forwarder: string | null; containerNumber: string | null; vesselName: string | null; bookingNumber: string | null; blNumber: string | null; loadingPort: string | null; destinationPort: string | null; destinationCountry: string | null; etd: string | null; eta: string | null; actualDeparture: string | null; actualArrival: string | null; companyName?: string }

function ShipmentsScreen({ isAdmin }: { isAdmin: boolean }) {
  const [rows, setRows] = useState<ShipmentRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { apiRequest('/api/portal/shipments').then(d => setRows(d.shipments)).catch(e => setError(e instanceof Error ? e.message : 'Sevkiyat listesi alınamadı.')); }, []);
  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!rows) return <p className="text-sm text-slate-400">Yükleniyor…</p>;
  const header = isAdmin ? 'Sevkiyat — Tüm Firmalar' : 'Sevkiyat — Firmanız';
  return (
    <div className="space-y-5">
      <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">{header}</h1>
      {rows.length === 0 ? <p className="text-sm text-slate-400">Henüz sevkiyat kaydı yok.</p> : (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 lg:p-5 overflow-x-auto">
          <table className="w-full text-sm min-w-[900px]">
            <thead><tr className="text-left text-xs text-slate-500 border-b border-slate-200">
              <th className="py-2 font-bold">Sipariş</th>{isAdmin && <th className="py-2 font-bold">Firma</th>}
              <th className="py-2 font-bold">Mod / Taşıyıcı</th><th className="py-2 font-bold">Konteyner / Gemi</th>
              <th className="py-2 font-bold">Güzergâh</th><th className="py-2 font-bold">ETD</th><th className="py-2 font-bold">ETA</th>
              <th className="py-2 font-bold">Fiili</th><th className="py-2 font-bold text-right">Durum</th>
            </tr></thead>
            <tbody>
              {rows.map(r => {
                const tone: 'emerald' | 'blue' | 'slate' = r.actualArrival ? 'emerald' : r.actualDeparture ? 'blue' : 'slate';
                const label = r.actualArrival ? 'Teslim Edildi' : r.actualDeparture ? 'Yolda' : 'Hazırlanıyor';
                return (
                  <tr key={r.orderId} className="border-b border-slate-100">
                    <td className="py-2"><span className="font-mono font-semibold text-slate-800">{r.orderNumber}</span><div className="text-xs text-slate-500">{r.productName} · {r.quantity}</div></td>
                    {isAdmin && <td className="py-2 text-slate-600">{r.companyName || '—'}</td>}
                    <td className="py-2">{r.transportMode ? M8_TRANSPORT_MODES[r.transportMode] || r.transportMode : '—'}{r.carrier ? <div className="text-xs text-slate-500">{r.carrier}</div> : null}</td>
                    <td className="py-2 font-mono text-xs">{r.containerNumber || r.vesselName || '—'}{r.blNumber ? <div className="text-slate-500">B/L: {r.blNumber}</div> : null}</td>
                    <td className="py-2 text-xs">{r.loadingPort || '—'} → {r.destinationPort || r.destinationCountry || '—'}</td>
                    <td className="py-2">{r.etd || '—'}</td>
                    <td className="py-2 font-semibold">{r.eta || '—'}</td>
                    <td className="py-2 text-xs">{r.actualDeparture ? <div>Çıkış: {r.actualDeparture}</div> : null}{r.actualArrival ? <div>Varış: {r.actualArrival}</div> : '—'}</td>
                    <td className="py-2 text-right"><StatusChip tone={tone}>{label}</StatusChip></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

interface PaymentOverviewRow { orderId: string; orderNumber: string; contractTotal: number; currency: string; status: string; paid: number; upcoming: number; invoiced: number; nextDue?: string; paymentCount: number; balance: number; companyName?: string }

function PaymentsOverviewScreen({ isAdmin }: { isAdmin: boolean }) {
  const [rows, setRows] = useState<PaymentOverviewRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { apiRequest('/api/portal/payments-overview').then(d => setRows(d.overview)).catch(e => setError(e instanceof Error ? e.message : 'Ödeme özeti alınamadı.')); }, []);
  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!rows) return <p className="text-sm text-slate-400">Yükleniyor…</p>;
  const header = isAdmin ? 'Ödemeler — Tüm Firmalar' : 'Ödemeler — Firmanız';
  const today = new Date().toISOString().slice(0, 10);
  const parseDate = (s: string) => /^\d{2}\.\d{2}\.\d{4}$/.test(s) ? s.split('.').reverse().join('-') : s;
  return (
    <div className="space-y-5">
      <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">{header}</h1>
      {rows.length === 0 ? <p className="text-sm text-slate-400">Henüz sipariş yok.</p> : (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 lg:p-5 overflow-x-auto">
          <table className="w-full text-sm min-w-[800px]">
            <thead><tr className="text-left text-xs text-slate-500 border-b border-slate-200">
              <th className="py-2 font-bold">Sipariş</th>{isAdmin && <th className="py-2 font-bold">Firma</th>}
              <th className="py-2 font-bold text-right">Sözleşme</th><th className="py-2 font-bold text-right">Fatura</th>
              <th className="py-2 font-bold text-right">Ödenen</th><th className="py-2 font-bold text-right">Bakiye</th>
              <th className="py-2 font-bold">Sonraki Vade</th><th className="py-2 font-bold text-right">Durum</th>
            </tr></thead>
            <tbody>
              {rows.map(r => {
                const overdue = r.balance > 0 && r.nextDue && parseDate(r.nextDue) < today;
                const tone = r.balance <= 0 ? 'emerald' : overdue ? 'red' : r.upcoming > 0 ? 'amber' : 'slate';
                const label = r.balance <= 0 ? 'Tamamlandı' : overdue ? 'Vadesi Geçti' : r.upcoming > 0 ? 'Planlandı' : r.paymentCount > 0 ? 'Bekliyor' : 'Planlanmadı';
                return (
                  <tr key={r.orderId} className="border-b border-slate-100">
                    <td className="py-2"><span className="font-mono font-semibold text-slate-800">{r.orderNumber}</span></td>
                    {isAdmin && <td className="py-2 text-slate-600">{r.companyName || '—'}</td>}
                    <td className="py-2 text-right font-semibold">{fmtMoneyVal(r.contractTotal, r.currency)}</td>
                    <td className="py-2 text-right">{r.invoiced > 0 ? fmtMoneyVal(r.invoiced, r.currency) : '—'}</td>
                    <td className="py-2 text-right font-semibold text-emerald-700">{fmtMoneyVal(r.paid, r.currency)}</td>
                    <td className={`py-2 text-right font-bold ${r.balance > 0 ? 'text-slate-900' : 'text-emerald-600'}`}>{fmtMoneyVal(r.balance, r.currency)}</td>
                    <td className="py-2">{r.nextDue || '—'}{r.paymentCount > 0 ? <div className="text-xs text-slate-500">{r.paymentCount} taksit</div> : null}</td>
                    <td className="py-2 text-right"><StatusChip tone={tone}>{label}</StatusChip></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

interface DocumentCenterRow { id: string; orderId: string; category: string; title: string; isDraft: boolean; currentVersion: number; createdAt: string; orderNumber: string | null; productName: string | null; fileName?: string; sizeBytes?: number; companyName?: string }

function DocumentsCenterScreen({ isAdmin }: { isAdmin: boolean }) {
  const [rows, setRows] = useState<DocumentCenterRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { apiRequest('/api/portal/documents').then(d => setRows(d.documents)).catch(e => setError(e instanceof Error ? e.message : 'Belge listesi alınamadı.')); }, []);
  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!rows) return <p className="text-sm text-slate-400">Yükleniyor…</p>;
  const header = isAdmin ? 'Belge Merkezi — Tüm Firmalar' : 'Belge Merkezi — Firmanız';
  return (
    <div className="space-y-5">
      <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">{header}</h1>
      {rows.length === 0 ? <p className="text-sm text-slate-400">Henüz belge yüklenmemiş.</p> : (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 lg:p-5 overflow-x-auto">
          <table className="w-full text-sm min-w-[800px]">
            <thead><tr className="text-left text-xs text-slate-500 border-b border-slate-200">
              <th className="py-2 font-bold">Sipariş</th>{isAdmin && <th className="py-2 font-bold">Firma</th>}
              <th className="py-2 font-bold">Kategori</th><th className="py-2 font-bold">Belge</th>
              <th className="py-2 font-bold">Dosya</th><th className="py-2 font-bold">Sürüm</th>
              <th className="py-2 font-bold">Tarih</th><th className="py-2 font-bold text-right">İşlem</th>
            </tr></thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id} className="border-b border-slate-100">
                  <td className="py-2"><span className="font-mono font-semibold text-slate-800">{r.orderNumber || '—'}</span></td>
                  {isAdmin && <td className="py-2 text-slate-600">{r.companyName || '—'}</td>}
                  <td className="py-2">{DOCUMENT_CATEGORY_OPTIONS.find(([k]) => k === r.category)?.[1] || r.category}</td>
                  <td className="py-2 font-semibold text-slate-800">{r.title}{r.isDraft ? <span className="ml-2"><StatusChip tone="amber">Taslak</StatusChip></span> : null}</td>
                  <td className="py-2 text-xs">{r.fileName || '—'}{r.sizeBytes !== undefined ? <div className="text-slate-500">{fmtBytes(r.sizeBytes)}</div> : null}</td>
                  <td className="py-2">v{r.currentVersion}</td>
                  <td className="py-2 text-xs">{(r.createdAt || '').slice(0, 10)}</td>
                  <td className="py-2 text-right"><a href={`/api/portal/documents/${r.id}/download`} className="text-blue-600 hover:text-blue-800 font-bold text-xs">İndir</a></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/* ── v41 P3.8: Gözetim & numune kayıtları (sipariş detayı sekmesi; v42: admin panel yüzeyinden de kullanılır) ── */
interface InspectionRow { id: string; inspectionType: string; status: string; inspector?: string; agency?: string; scheduledAt?: string; performedAt?: string; aqlLevel?: string; sampleSize?: number; passedQty?: number; failedQty?: number; result?: string; findings?: string; attachmentsNote?: string; sampleCount?: number; companyName?: string; createdBy?: string; createdAt: string }
interface SampleRow { id: string; inspectionId: string; sampleCode: string; sampleType: string; sizeQty?: string; drawnAt?: string; location?: string; labName?: string; testMethod?: string; result: string; resultNote?: string; createdAt: string }
const INSP_TYPE_LABELS: Record<string, string> = { pre_production: 'Üretim Öncesi', during_production: 'Üretim Sırasında', pre_shipment: 'Sevkiyat Öncesi', container_loading: 'Konteyner Yükleme' };
const INSP_STATUS_LABELS: Record<string, string> = { scheduled: 'Planlandı', in_progress: 'Sürüyor', passed: 'Uygun', partial: 'Şartlı Uygun', failed: 'Uygun Değil', cancelled: 'İptal' };
const SAMPLE_TYPE_LABELS: Record<string, string> = { retained: 'Arşiv Numunesi', lab_test: 'Laboratuvar Testi', witness: 'Tanık Numunesi' };
const SAMPLE_RESULT_LABELS: Record<string, string> = { pending: 'Beklemede', pass: 'Uygun', fail: 'Uygun Değil', conditional: 'Şartlı' };
const inspTone = (st: string) => st === 'passed' ? 'emerald' : st === 'failed' ? 'red' : st === 'partial' ? 'amber' : st === 'cancelled' ? 'slate' : 'blue';
const sampleTone = (r0: string) => r0 === 'pass' ? 'emerald' : r0 === 'fail' ? 'red' : r0 === 'conditional' ? 'amber' : 'blue';

export function QualityInspectionsPanel({ orderId, isAdmin, flash, onChanged }: { orderId: string; isAdmin: boolean; flash: (m: string) => void; onChanged: () => void }) {
  const [data, setData] = useState<{ inspections: InspectionRow[]; samples: SampleRow[] } | null>(null);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [openInsp, setOpenInsp] = useState<string | null>(null);
  const [form, setForm] = useState({ inspectionType: 'pre_shipment', status: 'scheduled', inspector: '', agency: '', scheduledAt: '', performedAt: '', aqlLevel: '', sampleSize: '', passedQty: '', failedQty: '', result: '', findings: '', attachmentsNote: '' });
  const [sampleForm, setSampleForm] = useState({ sampleCode: '', sampleType: 'retained', sizeQty: '', drawnAt: '', location: '', labName: '', testMethod: '', result: 'pending', resultNote: '' });
  const [busy, setBusy] = useState(false);
  const inp = 'px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs';

  const load = async () => {
    try { setData(await apiRequest(`/api/portal/orders/${orderId}/inspections`)); setError(''); }
    catch (e) { setError(e instanceof Error ? e.message : 'Gözetim kayıtları alınamadı.'); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [orderId]);

  const addInspection = async () => {
    setBusy(true); setError('');
    try {
      await apiRequest(`/api/portal/orders/${orderId}/inspections`, { method: 'POST', body: JSON.stringify(form) });
      flash('Gözetim kaydı eklendi.');
      setShowForm(false); setForm({ inspectionType: 'pre_shipment', status: 'scheduled', inspector: '', agency: '', scheduledAt: '', performedAt: '', aqlLevel: '', sampleSize: '', passedQty: '', failedQty: '', result: '', findings: '', attachmentsNote: '' });
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Kaydedilemedi.'); }
    finally { setBusy(false); }
  };
  const addSample = async (inspectionId: string) => {
    if (!sampleForm.sampleCode.trim()) { setError('Numune kodu zorunludur.'); return; }
    setBusy(true); setError('');
    try {
      await apiRequest(`/api/portal/inspections/${inspectionId}/samples`, { method: 'POST', body: JSON.stringify(sampleForm) });
      flash('Numune kaydı eklendi.');
      setSampleForm({ sampleCode: '', sampleType: 'retained', sizeQty: '', drawnAt: '', location: '', labName: '', testMethod: '', result: 'pending', resultNote: '' });
      await load();
    } catch (e) { setError(e instanceof Error ? e.message : 'Numune kaydedilemedi.'); }
    finally { setBusy(false); }
  };
  const quickStatus = async (insp: InspectionRow, status: string) => {
    setBusy(true); setError('');
    try { await apiRequest(`/api/portal/inspections/${insp.id}`, { method: 'PATCH', body: JSON.stringify({ status }) }); flash(`Gözetim durumu: ${INSP_STATUS_LABELS[status] || status}`); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Güncellenemedi.'); }
    finally { setBusy(false); }
  };
  const quickSampleResult = async (s0: SampleRow, result: string) => {
    setBusy(true); setError('');
    try { await apiRequest(`/api/portal/samples/${s0.id}`, { method: 'PATCH', body: JSON.stringify({ result }) }); flash(`Numune sonucu: ${SAMPLE_RESULT_LABELS[result] || result}`); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Güncellenemedi.'); }
    finally { setBusy(false); }
  };

  const statusChip = (st: string) => {
    const tone = inspTone(st);
    const cls: Record<string, string> = { emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200', red: 'bg-red-50 text-red-700 border-red-200', amber: 'bg-amber-50 text-amber-700 border-amber-200', blue: 'bg-blue-50 text-blue-700 border-blue-200', slate: 'bg-slate-100 text-slate-500 border-slate-300' };
    return <span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', cls[tone])}>{INSP_STATUS_LABELS[st] || st}</span>;
  };

  return (
    <div className="space-y-4">
      {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-3 mb-3">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Gözetim Kayıtları</h2>
          <span className="text-[11px] text-slate-400">gözetim firması raporları EXIMERA iç birimi tarafından işlenir — kayıt yoksa gösterilmez</span>
          {isAdmin && (
            <button onClick={() => setShowForm(s0 => !s0)} className="ml-auto text-xs font-bold px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white">+ Gözetim Ekle</button>
          )}
        </div>
        {showForm && isAdmin && (
          <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50/40 p-3 space-y-2">
            <div className="grid gap-2 md:grid-cols-4">
              <label className="text-[11px] text-slate-500">Tip<select value={form.inspectionType} onChange={e => setForm({ ...form, inspectionType: e.target.value })} className={`${inp} w-full mt-0.5`}>{Object.entries(INSP_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
              <label className="text-[11px] text-slate-500">Durum<select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })} className={`${inp} w-full mt-0.5`}>{Object.entries(INSP_STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
              <label className="text-[11px] text-slate-500">Denetçi<input value={form.inspector} onChange={e => setForm({ ...form, inspector: e.target.value })} className={`${inp} w-full mt-0.5`} /></label>
              <label className="text-[11px] text-slate-500">Kurum (agency)<input value={form.agency} onChange={e => setForm({ ...form, agency: e.target.value })} className={`${inp} w-full mt-0.5`} /></label>
              <label className="text-[11px] text-slate-500">Planlanan<input value={form.scheduledAt} onChange={e => setForm({ ...form, scheduledAt: e.target.value })} className={`${inp} w-full mt-0.5`} placeholder="2026-01-20" /></label>
              <label className="text-[11px] text-slate-500">Gerçekleşen<input value={form.performedAt} onChange={e => setForm({ ...form, performedAt: e.target.value })} className={`${inp} w-full mt-0.5`} placeholder="2026-01-20" /></label>
              <label className="text-[11px] text-slate-500">AQL Seviyesi<input value={form.aqlLevel} onChange={e => setForm({ ...form, aqlLevel: e.target.value })} className={`${inp} w-full mt-0.5`} placeholder="II / 2.5" /></label>
              <label className="text-[11px] text-slate-500">Numune Adedi<input value={form.sampleSize} onChange={e => setForm({ ...form, sampleSize: e.target.value })} className={`${inp} w-full mt-0.5`} /></label>
              <label className="text-[11px] text-slate-500">Uygun Adet<input value={form.passedQty} onChange={e => setForm({ ...form, passedQty: e.target.value })} className={`${inp} w-full mt-0.5`} /></label>
              <label className="text-[11px] text-slate-500">Uygunsuz Adet<input value={form.failedQty} onChange={e => setForm({ ...form, failedQty: e.target.value })} className={`${inp} w-full mt-0.5`} /></label>
              <label className="text-[11px] text-slate-500">Sonuç<input value={form.result} onChange={e => setForm({ ...form, result: e.target.value })} className={`${inp} w-full mt-0.5`} placeholder="kısa sonuç" /></label>
            </div>
            <label className="text-[11px] text-slate-500 block">Bulgular<textarea value={form.findings} onChange={e => setForm({ ...form, findings: e.target.value })} rows={2} className={`${inp} w-full mt-0.5`} placeholder="gözetim bulguları…" /></label>
            <label className="text-[11px] text-slate-500 block">Rapor/ek notu<input value={form.attachmentsNote} onChange={e => setForm({ ...form, attachmentsNote: e.target.value })} className={`${inp} w-full mt-0.5`} placeholder="resmi rapor belge merkezinde: …" /></label>
            <div className="flex justify-end gap-2">
              <button onClick={() => setShowForm(false)} className="px-3 py-1.5 rounded-lg border border-slate-300 text-slate-600 text-xs font-bold hover:bg-white">Vazgeç</button>
              <button disabled={busy} onClick={addInspection} className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold disabled:opacity-50">Kaydet</button>
            </div>
          </div>
        )}
        {data === null ? <p className="text-sm text-slate-400 py-4 text-center">Yükleniyor…</p> : data.inspections.length === 0 ? (
          <p className="text-sm text-slate-400 py-4 text-center">Bu siparişte kayıtlı gözetim yok — uydurma kayıt gösterilmez; gözetim firması raporu EXIMERA tarafından işlendiğinde burada görünür.</p>
        ) : (
          <div className="space-y-3">
            {data.inspections.map(i0 => (
              <div key={i0.id} className="rounded-xl border border-slate-200 overflow-hidden">
                <div className="flex flex-wrap items-center gap-3 px-4 py-2.5 bg-slate-50 cursor-pointer" onClick={() => setOpenInsp(openInsp === i0.id ? null : i0.id)}>
                  <span className="text-sm font-bold text-slate-800">{INSP_TYPE_LABELS[i0.inspectionType] || i0.inspectionType}</span>
                  {statusChip(i0.status)}
                  <span className="text-xs text-slate-500">{i0.inspector || 'denetçi —'}{i0.agency ? ` · ${i0.agency}` : ''}</span>
                  <span className="text-xs text-slate-400">{i0.performedAt || i0.scheduledAt || ''}</span>
                  <span className="text-[11px] text-slate-400">numune: {i0.sampleCount ?? 0}</span>
                  {isAdmin && (
                    <span className="ml-auto flex gap-1.5" onClick={e => e.stopPropagation()}>
                      {i0.status !== 'passed' && <button disabled={busy} onClick={() => quickStatus(i0, 'passed')} className="text-[10px] font-bold px-2 py-1 rounded-md border border-emerald-200 text-emerald-700 hover:bg-emerald-50">Uygun</button>}
                      {i0.status !== 'partial' && <button disabled={busy} onClick={() => quickStatus(i0, 'partial')} className="text-[10px] font-bold px-2 py-1 rounded-md border border-amber-200 text-amber-700 hover:bg-amber-50">Şartlı</button>}
                      {i0.status !== 'failed' && <button disabled={busy} onClick={() => quickStatus(i0, 'failed')} className="text-[10px] font-bold px-2 py-1 rounded-md border border-red-200 text-red-700 hover:bg-red-50">Uygunsuz</button>}
                    </span>
                  )}
                </div>
                {openInsp === i0.id && (
                  <div className="px-4 py-3 border-t border-slate-100 space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-2 text-xs">
                      <div><span className="text-slate-400">AQL:</span> <b className="text-slate-700">{i0.aqlLevel || '—'}</b></div>
                      <div><span className="text-slate-400">Numune adedi:</span> <b className="text-slate-700">{i0.sampleSize ?? '—'}</b></div>
                      <div><span className="text-slate-400">Uygun/Uygunsuz:</span> <b className="text-slate-700">{i0.passedQty ?? '—'} / {i0.failedQty ?? '—'}</b></div>
                      <div><span className="text-slate-400">Sonuç:</span> <b className="text-slate-700">{i0.result || '—'}</b></div>
                      {i0.findings && <div className="col-span-2 sm:col-span-4"><span className="text-slate-400">Bulgular:</span> <span className="text-slate-700 whitespace-pre-wrap">{i0.findings}</span></div>}
                      {i0.attachmentsNote && <div className="col-span-2 sm:col-span-4"><span className="text-slate-400">Rapor/ek:</span> <span className="text-slate-700">{i0.attachmentsNote}</span></div>}
                      <div className="col-span-2 sm:col-span-4 text-[10px] text-slate-400">kayıt: {i0.createdBy || '—'} · {i0.createdAt?.slice(0, 10)}</div>
                    </div>
                    {/* Numuneler */}
                    <div className="rounded-lg border border-slate-200">
                      <div className="px-3 py-1.5 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500">Numuneler ({(data.samples || []).filter(s0 => s0.inspectionId === i0.id).length})</div>
                      {(data.samples || []).filter(s0 => s0.inspectionId === i0.id).length === 0 ? (
                        <p className="px-3 py-2 text-xs text-slate-400">Numune kaydı yok.</p>
                      ) : (
                        <ul className="divide-y divide-slate-100">
                          {(data.samples || []).filter(s0 => s0.inspectionId === i0.id).map(s0 => (
                            <li key={s0.id} className="flex flex-wrap items-center gap-2 px-3 py-2 text-xs">
                              <span className="font-mono font-bold text-slate-700">{s0.sampleCode}</span>
                              <span className="text-slate-500">{SAMPLE_TYPE_LABELS[s0.sampleType] || s0.sampleType}</span>
                              {s0.labName && <span className="text-slate-400">lab: {s0.labName}</span>}
                              {s0.testMethod && <span className="text-slate-400">yöntem: {s0.testMethod}</span>}
                              <span className={cn('ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full border', { emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200', red: 'bg-red-50 text-red-700 border-red-200', amber: 'bg-amber-50 text-amber-700 border-amber-200', blue: 'bg-blue-50 text-blue-700 border-blue-200' }[sampleTone(s0.result)])}>{SAMPLE_RESULT_LABELS[s0.result] || s0.result}</span>
                              {isAdmin && s0.result !== 'pass' && <button disabled={busy} onClick={() => quickSampleResult(s0, 'pass')} className="text-[10px] font-bold px-2 py-0.5 rounded-md border border-emerald-200 text-emerald-700 hover:bg-emerald-50">Uygun</button>}
                              {isAdmin && s0.result !== 'fail' && <button disabled={busy} onClick={() => quickSampleResult(s0, 'fail')} className="text-[10px] font-bold px-2 py-0.5 rounded-md border border-red-200 text-red-700 hover:bg-red-50">Uygunsuz</button>}
                              {s0.resultNote && <div className="w-full text-slate-500">{s0.resultNote}</div>}
                            </li>
                          ))}
                        </ul>
                      )}
                      {isAdmin && (
                        <div className="px-3 py-2 border-t border-slate-100 grid gap-2 md:grid-cols-4 items-end">
                          <label className="text-[10px] text-slate-500 md:col-span-2">Numune kodu *<input value={sampleForm.sampleCode} onChange={e => setSampleForm({ ...sampleForm, sampleCode: e.target.value })} className={`${inp} w-full mt-0.5`} placeholder="SMP-2026-001" /></label>
                          <label className="text-[10px] text-slate-500">Tip<select value={sampleForm.sampleType} onChange={e => setSampleForm({ ...sampleForm, sampleType: e.target.value })} className={`${inp} w-full mt-0.5`}>{Object.entries(SAMPLE_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
                          <label className="text-[10px] text-slate-500">Lab<input value={sampleForm.labName} onChange={e => setSampleForm({ ...sampleForm, labName: e.target.value })} className={`${inp} w-full mt-0.5`} /></label>
                          <label className="text-[10px] text-slate-500 md:col-span-2">Test yöntemi<input value={sampleForm.testMethod} onChange={e => setSampleForm({ ...sampleForm, testMethod: e.target.value })} className={`${inp} w-full mt-0.5`} placeholder="ISO / ASTM…" /></label>
                          <label className="text-[10px] text-slate-500">Sonuç<select value={sampleForm.result} onChange={e => setSampleForm({ ...sampleForm, result: e.target.value })} className={`${inp} w-full mt-0.5`}>{Object.entries(SAMPLE_RESULT_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
                          <button disabled={busy} onClick={() => addSample(i0.id)} className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold disabled:opacity-50">+ Numune Ekle</button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface QualityRow { orderId: string; orderNumber: string; productName: string; quantity: number; lotNumber?: string; specification?: string; qualityStatus: string; qualityNote?: string; companyName?: string }

function QualityScreen({ isAdmin }: { isAdmin: boolean }) {
  const [rows, setRows] = useState<QualityRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { apiRequest('/api/portal/quality').then(d => setRows(d.quality)).catch(e => setError(e instanceof Error ? e.message : 'Kalite listesi alınamadı.')); }, []);
  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!rows) return <p className="text-sm text-slate-400">Yükleniyor…</p>;
  const header = isAdmin ? 'Ürün & Kalite — Tüm Firmalar' : 'Ürün & Kalite — Firmanız';
  return (
    <div className="space-y-5">
      <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">{header}</h1>
      {rows.length === 0 ? <p className="text-sm text-slate-400">Henüz sipariş yok.</p> : (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 lg:p-5 overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead><tr className="text-left text-xs text-slate-500 border-b border-slate-200">
              <th className="py-2 font-bold">Sipariş</th>{isAdmin && <th className="py-2 font-bold">Firma</th>}
              <th className="py-2 font-bold">Ürün</th><th className="py-2 font-bold">Lot</th>
              <th className="py-2 font-bold">Şartname</th><th className="py-2 font-bold text-right">Kalite Durumu</th>
            </tr></thead>
            <tbody>
              {rows.map(r => {
                const tone = r.qualityStatus === 'passed' ? 'emerald' : r.qualityStatus === 'failed' ? 'red' : 'amber';
                const label = r.qualityStatus === 'passed' ? 'Kalite Onaylandı' : r.qualityStatus === 'failed' ? 'Uyumsuzluk' : 'Beklemede';
                return (
                  <tr key={r.orderId} className="border-b border-slate-100">
                    <td className="py-2"><span className="font-mono font-semibold text-slate-800">{r.orderNumber}</span></td>
                    {isAdmin && <td className="py-2 text-slate-600">{r.companyName || '—'}</td>}
                    <td className="py-2">{r.productName} · {r.quantity}</td>
                    <td className="py-2 font-mono text-xs">{r.lotNumber || '—'}</td>
                    <td className="py-2 text-xs max-w-[260px] truncate">{r.specification || '—'}{r.qualityNote ? <div className="text-slate-500">{r.qualityNote}</div> : null}</td>
                    <td className="py-2 text-right"><StatusChip tone={tone}>{label}</StatusChip></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── M7: Raporlar ekranı (JSON tablolar + Excel/CSV/PDF-print) ─────────────
interface ReportsData {
  scope: 'all' | 'company';
  currency: string;
  summary: { totalOrders: number; totalVolume: number; deliveryEvaluated: number; onTime: number; late: number; punctualityRate: number | null };
  monthly: Array<{ month: string; ym: string; orderCount: number; volume: number }>;
  yearly: Array<{ year: string; orderCount: number; volume: number }>;
  byProduct: Array<{ productName: string; orderCount: number; quantity: number; volume: number }>;
  byCountry: Array<{ country: string; orderCount: number; volume: number }>;
  lateDeliveries: Array<{ orderNumber: string; eta: string; actualArrival: string; diffDays: number }>;
}

function ReportsScreen({ isAdmin }: { isAdmin: boolean }) {
  const [data, setData] = useState<ReportsData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest('/api/portal/reports').then(d => setData(d)).catch(e => setError(e instanceof Error ? e.message : 'Rapor yüklenemedi.'));
  }, []);

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (!data) return <p className="text-sm text-slate-400">Rapor hazırlanıyor…</p>;

  const money = (n: number) => `${Number(n).toLocaleString('tr-TR', { maximumFractionDigits: 0 })} ${data.currency}`;

  return (
    <div className="space-y-5 print:space-y-4">
      <div className="flex flex-wrap items-center gap-3 print:mb-2">
        <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">{isAdmin ? 'Raporlar' : 'Raporlarım'}</h1>
        <span className="text-xs text-slate-500">{isAdmin ? 'Kapsam: tüm firmalar' : 'Kapsam: firmanız'}</span>
        <div className="ml-auto flex items-center gap-2 print:hidden">
          <a href="/api/portal/reports/export.xlsx" className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold"><Download size={15} /> Excel</a>
          <a href="/api/portal/reports/export.xlsx" className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold hover:bg-slate-50"><Download size={15} /> Excel</a>
          <a href="/api/portal/reports/export.csv" className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold hover:bg-slate-50"><Download size={15} /> CSV</a>
          <a href="/api/portal/reports/export.pdf?type=summary" className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold"><FileText size={15} /> PDF — Özet</a>
          <a href="/api/portal/reports/export.pdf?type=orders" className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-blue-300 text-blue-700 text-sm font-bold hover:bg-blue-50"><FileText size={15} /> PDF — Sipariş Listesi</a>
          <a href="/api/portal/reports/export.pdf?type=late" className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-orange-300 text-orange-700 text-sm font-bold hover:bg-orange-50"><FileText size={15} /> PDF — Gecikenler</a>
          <button onClick={() => window.print()} className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-bold hover:bg-slate-50"><Printer size={15} /> Yazdır</button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {([
          ['Toplam Sipariş', String(data.summary.totalOrders)],
          ['Toplam Hacim', money(data.summary.totalVolume)],
          ['Değerlendirilen Teslimat', String(data.summary.deliveryEvaluated)],
          ['Zamanında', String(data.summary.onTime)],
          ['Zamanında Oranı', data.summary.punctualityRate === null ? '—' : `${data.summary.punctualityRate}%`],
        ] as [string, string][]).map(([label, value]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="text-lg font-extrabold text-slate-900">{value}</div>
            <div className="text-[11px] text-slate-500 mt-1 font-semibold">{label}</div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Aylık Özet (son 12 ay)</h2>
        {data.monthly.length === 0 ? <p className="text-sm text-slate-400">Veri yok.</p> : (
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-slate-500 border-b border-slate-200"><th className="py-2 font-bold">Ay</th><th className="py-2 font-bold">Sipariş</th><th className="py-2 font-bold text-right">Hacim</th></tr></thead>
            <tbody>
              {data.monthly.map(m => (
                <tr key={m.ym} className="border-b border-slate-100">
                  <td className="py-2 font-semibold text-slate-800">{m.month}</td>
                  <td className="py-2">{m.orderCount}</td>
                  <td className="py-2 text-right font-semibold">{money(m.volume)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Ürün Bazlı Hacim</h2>
          {data.byProduct.length === 0 ? <p className="text-sm text-slate-400">Veri yok.</p> : (
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-slate-500 border-b border-slate-200"><th className="py-2 font-bold">Ürün</th><th className="py-2 font-bold">Adet</th><th className="py-2 font-bold text-right">Hacim</th></tr></thead>
              <tbody>
                {data.byProduct.map(p => (
                  <tr key={p.productName} className="border-b border-slate-100">
                    <td className="py-2 font-semibold text-slate-800 truncate max-w-[220px]">{p.productName}</td>
                    <td className="py-2">{p.orderCount} · {p.quantity}</td>
                    <td className="py-2 text-right font-semibold">{money(p.volume)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Ülke Bazlı Hacim</h2>
          {data.byCountry.length === 0 ? <p className="text-sm text-slate-400">Veri yok.</p> : (
            <table className="w-full text-sm">
              <thead><tr className="text-left text-xs text-slate-500 border-b border-slate-200"><th className="py-2 font-bold">Ülke</th><th className="py-2 font-bold">Sipariş</th><th className="py-2 font-bold text-right">Hacim</th></tr></thead>
              <tbody>
                {data.byCountry.map(c => (
                  <tr key={c.country} className="border-b border-slate-100">
                    <td className="py-2 font-semibold text-slate-800">{c.country}</td>
                    <td className="py-2">{c.orderCount}</td>
                    <td className="py-2 text-right font-semibold">{money(c.volume)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
        <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Teslimat Performansı — Geciken Siparişler</h2>
        {data.lateDeliveries.length === 0 ? <p className="text-sm text-slate-400">Gecikmiş teslimat kaydı yok {data.summary.deliveryEvaluated > 0 ? `— ${data.summary.deliveryEvaluated} teslimatın tümü zamanında.` : '(ETA + fiili varış girilmiş sipariş yok).'}</p> : (
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs text-slate-500 border-b border-slate-200"><th className="py-2 font-bold">Sipariş</th><th className="py-2 font-bold">ETA</th><th className="py-2 font-bold">Fiili Varış</th><th className="py-2 font-bold text-right">Gecikme</th></tr></thead>
            <tbody>
              {data.lateDeliveries.map(l => (
                <tr key={l.orderNumber} className="border-b border-slate-100">
                  <td className="py-2 font-mono font-semibold text-slate-800">{l.orderNumber}</td>
                  <td className="py-2">{l.eta}</td>
                  <td className="py-2">{l.actualArrival}</td>
                  <td className="py-2 text-right font-bold text-red-600">+{l.diffDays} gün</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
