import { useEffect, useState } from 'react';
import {
  Building2, LogOut, Menu, X, ShieldCheck, Users, Wallet, Globe,
  ClipboardList, ChevronRight, Plus, Check, Clock, Package, FileText,
  RotateCcw, UserCog, Bell,
} from 'lucide-react';
import { apiRequest, initializeDatabaseState } from '../../utils/databaseState';
import { cn } from '../../utils/cn';

interface PortalMe {
  user: { id: string; username: string; role: string; roleLabel: string };
  company: { id: string; name: string; taxId: string | null; country: string | null; currency: string; createdAt: string };
  stats: { companyUsers: number; ordersTotal: number; ordersActive: number; requestsTotal: number; requestsPending: number };
}
interface CompanyUser { id: string; username: string; role: string; roleLabel: string; active: boolean; createdAt: string; }
interface QuotationRequest { id: string; productName: string; category: string | null; quantity: number; unit: string; status: string; createdAt: string; updatedAt: string; }
interface RequestDetail {
  id: string; productName: string; category: string | null; specifications: string | null;
  quantity: number; unit: string; targetPrice: number | null; originPreference: string | null;
  deliveryCountry: string | null; deliveryPoint: string | null; incoterms: string | null;
  deliveryTime: string | null; packaging: string | null; qualityRequirements: string | null;
  notes: string | null; status: string; createdAt: string;
}
interface Quotation { id: string; quoteNumber: string; quoteDate: string; validUntil: string | null; productName: string; quantity: number; unitPrice: number; totalPrice: number; currency: string; incoterms: string | null; paymentTerms: string | null; deliveryTime: string | null; technicalTerms: string | null; notes: string | null; status: string; createdAt: string; }
interface Order { id: string; orderNumber: string; orderDate: string; productName: string; quantity: number; unitPrice?: number; totalPrice: number; currency: string; incoterms: string | null; deliveryAddress?: string | null; originCountry?: string | null; estimatedDelivery?: string | null; status: string; createdAt: string; }
interface TimelineEvent { id: string; status: string; note: string | null; createdBy: string | null; createdAt: string; }
interface OperationEntry { id: string; stage: string; status: string; plannedDate: string | null; actualDate: string | null; carrier: string | null; trackingNumber: string | null; location: string | null; note: string | null; createdBy: string | null; createdAt: string; }
interface DocumentEntry { id: string; type: string; typeLabel: string; title: string; content: string | null; fileName: string | null; mimeType: string | null; createdBy: string | null; createdAt: string; }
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
const DOCUMENT_ICONS: Record<string, string> = { invoice: '🧾', packing_list: '📦', bill_of_lading: '📄', certificate: '✅', other: '📎' };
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
  const [activeNav, setActiveNav] = useState('dashboard');
  const [toast, setToast] = useState('');

  const isOwner = me?.user.role === 'company_owner';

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

  const loadPortal = async () => {
    try {
      const data = await apiRequest('/api/portal/me');
      setMe(data);
      setAuthed(true);
      await Promise.all([loadUsers(), loadRequests(), loadOrders(), loadNotifications()]);
      return true;
    } catch {
      setAuthed(false);
      return false;
    }
  };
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
  const loadNotifications = async () => {
    try { const r = await apiRequest('/api/portal/notifications'); setNotifications(r.notifications); } catch { setNotifications([]); }
  };
  const markAllNotificationsRead = async () => {
    if (!notifications) return;
    await Promise.all(notifications.filter(n => !n.read).map(n =>
      apiRequest(`/api/portal/notifications/${n.id}/read`, { method: 'PATCH', body: '{}' }).catch(() => {})
    ));
    loadNotifications();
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
    setLoginBusy(true);
    let loginOk = false;
    try {
      await apiRequest('/api/storage/login', { method: 'POST', body: JSON.stringify(password ? { username: username.trim(), password } : { username: username.trim() }) });
      loginOk = true;
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Giriş başarısız.');
      setAuthed(false);
      setMe(null);
      return;
    }
    try {
      const ok = await loadPortal();
      if (!ok) {
        setLoginError('Giriş yapıldı ancak oturum kurulamadı. Sayfayı yeniden yükleyip tekrar deneyin.');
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
          <div className="mt-4 flex items-center gap-3">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-[11px] text-slate-600">Demo hesabı</span>
            <div className="h-px flex-1 bg-white/10" />
          </div>
          <button
            type="button"
            onClick={() => { setUsername('demo'); setPassword(''); }}
            disabled={loginBusy}
            className="w-full py-2.5 rounded-lg border border-blue-500/30 bg-blue-500/10 text-blue-300 text-sm font-bold hover:bg-blue-500/20 transition-colors disabled:opacity-60"
          >
            🔑 Demo Alıcı Hesabıyla Giriş
          </button>
          <p className="mt-5 text-center text-xs text-slate-600">
            Şifresiz giriş — yalnızca kullanıcı adı ile giriş yapabilirsiniz. Panel içerikleri arama motorlarına indeklendirilmez.
          </p>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: 'dashboard', label: 'Ana Dashboard', icon: ClipboardList },
    { id: 'requests', label: 'Teklif Talepleri', icon: FileText },
    { id: 'orders', label: 'Siparişlerim', icon: Package },
    ...(isOwner ? [{ id: 'users', label: 'Kullanıcı Yönetimi', icon: UserCog }] : []),
  ];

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
            <div className="relative">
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
                      <button onClick={markAllNotificationsRead} className="text-xs font-bold text-blue-600 hover:text-blue-700">Tümünü okundu işaretle</button>
                    )}
                  </div>
                  {notifications.length === 0 ? (
                    <p className="px-4 py-8 text-center text-sm text-slate-400">Henüz bildirim yok.</p>
                  ) : (
                    <ul className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
                      {notifications.slice(0, 20).map(n => (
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
              requests={requests ?? []}
              onChanged={() => { void loadRequests(); void loadOrders(); }}
              flash={flash}
            />
          )}
          {activeNav === 'orders' && (
            <OrdersScreen orders={orders ?? []} onChanged={loadOrders} flash={flash} isAdmin={me?.user.role === 'admin'} />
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

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#0B1F3A] text-white text-sm font-semibold px-4 py-3 shadow-2xl flex items-center gap-2">
          <Check size={16} className="text-emerald-400" /> {toast}
        </div>
      )}
    </div>
  );
}

/* ───────────────────────────── FAZ 1: Dashboard ───────────────────────────── */
function Dashboard({ me, orders, requests, notifications }: { me: PortalMe; orders: Order[]; requests: QuotationRequest[]; notifications: NotificationEntry[] }) {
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

  const kpis = [
    { icon: Package, label: 'Toplam Sipariş', value: String(me.stats.ordersTotal), tone: 'blue' },
    { icon: Clock, label: 'Aktif Sipariş', value: String(me.stats.ordersActive), tone: 'emerald' },
    { icon: FileText, label: 'Teklif Bekleyende', value: String(me.stats.requestsPending), tone: 'orange' },
    { icon: Users, label: 'Firma Kullanıcısı', value: String(me.stats.companyUsers), tone: 'slate' },
  ];
  const toneMap: Record<string,string> = { blue: 'bg-blue-50 text-blue-600', emerald: 'bg-emerald-50 text-emerald-600', orange: 'bg-orange-50 text-orange-600', slate: 'bg-slate-100 text-slate-600' };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">{me.company.name}</h1>
        <p className="mt-1 text-sm text-slate-500">Alıcı portalı yönetim merkezi — ticari operasyonlarınızın tek kaynaklı (Single Source of Truth) görünümü.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map(kpi => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className={cn('w-9 h-9 rounded-lg flex items-center justify-center', toneMap[kpi.tone])}>
                <Icon size={18} />
              </div>
              <div className="mt-3 text-2xl font-extrabold text-slate-900">{kpi.value}</div>
              <div className="text-xs text-slate-500 mt-0.5">{kpi.label}</div>
            </div>
          );
        })}
      </div>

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
function RequestsScreen({ requests, onChanged, flash }: { requests: QuotationRequest[]; onChanged: () => void; flash: (m: string) => void }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ request: RequestDetail; quotations: Quotation[] } | null>(null);
  const [detailBusy, setDetailBusy] = useState(false);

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
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Talep Bilgileri</h2>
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

            <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Teklifler</h2>
              {detail.quotations.length === 0 ? <p className="text-sm text-slate-400">Bu talep için henüz teklif yok. EXIMERA satış ekibi teklif hazırladıkça burada görünecek.</p> : (
                <div className="space-y-4">
                  {detail.quotations.map(q => (
                    <div key={q.id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex flex-wrap items-center gap-3 mb-3">
                        <span className="font-mono font-bold text-slate-900">{q.quoteNumber}</span>
                        <span className="text-xs text-slate-500">{formatDate(q.quoteDate)}</span>
                        <span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', statusTone(q.status))}>{STATUS_LABELS[q.status] || q.status}</span>
                        {q.status === 'sent' && (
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
        <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">Teklif Talepleri</h1>
        <p className="mt-1 text-sm text-slate-500">EXIMERA'ya yeni ticari talepler oluşturun. Talebiniz değerlendirilerek teklif getirilecek.</p>
      </div>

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

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">Tarihlerinizdeki Talepler</h2>
        </div>
        {requests.length === 0 ? <p className="px-5 py-8 text-center text-sm text-slate-400">Henüz talep bulunmuyor.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3">Ürün</th>
                  <th className="px-5 py-3">Mıktar</th>
                  <th className="px-5 py-3">Durum</th>
                  <th className="px-5 py-3">Tarih</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map(r => (
                  <tr key={r.id} className="bg-white hover:bg-slate-50 cursor-pointer" onClick={() => openDetail(r.id)}>
                    <td className="px-5 py-3 font-semibold text-slate-900">{r.productName}</td>
                    <td className="px-5 py-3 text-slate-600">{r.quantity} {r.unit}</td>
                    <td className="px-5 py-3"><span className={cn('text-[11px] font-bold px-2 py-0.5 rounded-full border', statusTone(r.status))}>{STATUS_LABELS[r.status] || r.status}</span></td>
                    <td className="px-5 py-3 text-slate-500">{formatDate(r.createdAt)}</td>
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

/* ───────────────────────────── FAZ 2: Siparişlerim ───────────────────────────── */
function OrdersScreen({ orders, onChanged, flash, isAdmin }: { orders: Order[]; onChanged: () => void; flash: (m: string) => void; isAdmin: boolean }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<{ order: Order; timeline: TimelineEvent[] } | null>(null);
  const [operations, setOperations] = useState<OperationEntry[] | null>(null);
  const [documents, setDocuments] = useState<DocumentEntry[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusFilter, setStatusFilter] = useState('');

  const openDetail = async (id: string) => {
    setSelectedId(id);
    setBusy(true);
    setOperations(null);
    setDocuments(null);
    try {
      const [r, ops, docs] = await Promise.all([
        apiRequest(`/api/portal/orders/${id}`),
        apiRequest(`/api/portal/orders/${id}/operations`).catch(() => ({ operations: [] as OperationEntry[] })),
        apiRequest(`/api/portal/orders/${id}/documents`).catch(() => ({ documents: [] as DocumentEntry[] })),
      ]);
      setDetail(r);
      setOperations(ops.operations || []);
      setDocuments(docs.documents || []);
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
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Teslimat onayı başarısız.');
    } finally { setBusy(false); }
  };

  // EXIMERA iç birimi: operasyon/belge yönetim state'leri
  const [opForm, setOpForm] = useState({ stage: 'production', status: 'in_progress', plannedDate: '', actualDate: '', carrier: '', trackingNumber: '', location: '', note: '' });
  const [docForm, setDocForm] = useState({ type: 'invoice', title: '', content: '', fileName: '' });
  const [opSaving, setOpSaving] = useState(false);
  const [docSaving, setDocSaving] = useState(false);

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
    setDocSaving(true);
    try {
      await apiRequest(`/api/portal/orders/${detail.order.id}/documents`, { method: 'POST', body: JSON.stringify(docForm) });
      flash(`Belge eklendi: ${docForm.title}`);
      await openDetail(detail.order.id);
      setDocForm({ type: 'invoice', title: '', content: '', fileName: '' });
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Belge eklenemedi.');
    } finally { setDocSaving(false); }
  };

  const filtered = statusFilter ? orders.filter(o => o.status === statusFilter) : orders;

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
            {documents && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:p-6">
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Teslimat Belgeleri</h2>
                {documents.length === 0 ? (
                  <p className="text-sm text-slate-400">Henüz belge eklenmedi.</p>
                ) : (
                  <ul className="space-y-3">
                    {documents.map(doc => (
                      <li key={doc.id} className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50">
                        <span className="text-lg leading-5">{DOCUMENT_ICONS[doc.type] || '📎'}</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-slate-900">{doc.title}</span>
                            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">{doc.typeLabel}</span>
                          </div>
                          {doc.content && <p className="text-xs text-slate-600 mt-1 whitespace-pre-wrap">{doc.content}</p>}
                          <p className="text-xs text-slate-400 mt-1">
                            {doc.fileName ? `📎 ${doc.fileName}` : ''}
                            {doc.createdBy ? ` · ${doc.createdBy}` : ''}
                            {' · '}{formatDate(doc.createdAt)}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* EXIMERA iç birimi (admin): operasyon & belge yönetim paneli */}
            {isAdmin && (
              <div className="space-y-5">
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

                <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-5 lg:p-6">
                  <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">Belge Ekle (EXIMERA)</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block"><span className="block text-xs text-slate-500 mb-1">Belge Tipi</span>
                      <select value={docForm.type} onChange={e => setDocForm({ ...docForm, type: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
                        <option value="invoice">Fatura</option>
                        <option value="packing_list">Paket Listesi</option>
                        <option value="bill_of_lading">B/L (Tebligat Defteri)</option>
                        <option value="certificate">Sertifika</option>
                        <option value="other">Diğer</option>
                      </select>
                    </label>
                    <label className="block"><span className="block text-xs text-slate-500 mb-1">Başlık</span>
                      <input value={docForm.title} onChange={e => setDocForm({ ...docForm, title: e.target.value })} placeholder="Örn: Fatura #1" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </label>
                    <label className="block"><span className="block text-xs text-slate-500 mb-1">Dosya Adı (isteğe bağlı)</span>
                      <input value={docForm.fileName} onChange={e => setDocForm({ ...docForm, fileName: e.target.value })} placeholder="Örn: invoice-1.pdf" className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </label>
                    <label className="block sm:col-span-2"><span className="block text-xs text-slate-500 mb-1">İçerik</span>
                      <textarea value={docForm.content} onChange={e => setDocForm({ ...docForm, content: e.target.value })} rows={3} className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" />
                    </label>
                  </div>
                  <div className="mt-3 flex justify-end">
                    <button onClick={saveDocument} disabled={docSaving} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-60">
                      {docSaving ? 'Kaydediliyor…' : 'Belge Ekle'}
                    </button>
                  </div>
                </div>
              </div>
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
          <h1 className="text-xl lg:text-2xl font-extrabold text-slate-900 tracking-tight">Siparişlerim</h1>
          <p className="mt-1 text-sm text-slate-500">Tüm siparişlerinizi ve operasyon takvimlerinizi takip edin.</p>
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="ml-auto px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500">
          <option value="">Tümü</option>
          {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden">
        {filtered.length === 0 ? <p className="px-5 py-8 text-center text-sm text-slate-400">Henüz sipariş bulunmuyor. Teklif onaylayarak sipariş oluşturun.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-left text-xs font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3">Sipariş No</th>
                  <th className="px-5 py-3">Ürün</th>
                  <th className="px-5 py-3">Tutar</th>
                  <th className="px-5 py-3">Durum</th>
                  <th className="px-5 py-3">Tahmini Teslim</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map(o => (
                  <tr key={o.id} className="bg-white hover:bg-slate-50 cursor-pointer" onClick={() => openDetail(o.id)}>
                    <td className="px-5 py-3 font-mono font-bold text-slate-900">{o.orderNumber}</td>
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
  const [form, setForm] = useState({ username: '', password: '', role: 'purchasing_manager' });
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!form.username.trim() || !form.password) { setFormError('Kullanıcı adı ve parola zorunlu.'); return; }
    setSubmitting(true);
    try {
      await apiRequest('/api/portal/company-users', { method: 'POST', body: JSON.stringify(form) });
      flash(`Kullanıcı "${form.username}" oluşturuldu.`);
      setForm({ username: '', password: '', role: 'purchasing_manager' });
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
          <p className="mt-1 text-sm text-slate-500">{company.name} firmasına bağlı portal kullanıcıları.</p>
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
                <th className="px-5 py-3">Rol</th>
                <th className="px-5 py-3">Durum</th>
                <th className="px-5 py-3">Oluşturulma</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map(u => (
                <tr key={u.id} className="bg-white">
                  <td className="px-5 py-3 font-semibold text-slate-900">{u.username}</td>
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
                </tr>
              ))}
              {users.length === 0 && <tr><td colSpan={4} className="px-5 py-6 text-center text-slate-400">Kullanıcı yok.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      <p className="text-xs text-slate-500">Pasifleştirilen kullanıcıların açık oturumları kapatılır ve portala yeniden giriş yapamaz.</p>
    </div>
  );
}
