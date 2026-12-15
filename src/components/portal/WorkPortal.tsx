/**
 * EXIMERA — İş Portalı Bileşeni (Talep 28 — P0 iskelet)
 *
 * /uretici/:sektor? ve /hizmet/:sektor? route'larında çalışır. Sektör profili
 * registry'den (sectorProfiles.ts) terminoloji/nav alır; oturum + passkey altyapısı
 * alıcı portalıyla PAYLAŞIKTIR (aynı /api/storage/login + /api/portal/passkey).
 * Sektöre özel iş modülleri P1/P2'de bu iskelete biner.
 */
import { useState, useEffect, useCallback } from 'react';
import { LogOut, ShieldCheck, Fingerprint, Check, X, KeyRound, Building2, Users, LayoutDashboard, Globe2, Package, Gauge, FileText, ClipboardList, ShieldCheck as QualityIcon, ReceiptText, MessageSquareText, Bot, BarChart3 } from 'lucide-react';
import { apiRequest, setStoredAuthToken, clearStoredAuthToken } from '../../utils/databaseState';
import { SECTOR_PROFILES, sectorsOfGroup, GROUP_LABELS, apiBaseOf, type PortalGroup, type SectorProfile } from '../../lib/sectorProfiles';
import { PortalPasskeyModal } from './PortalPasskeyModal';
import { ProducerProfileSection, ProducerFactoriesSection, ProducerProductsSection, ProducerCapacitySection, ProducerRfqSection, ProducerOrdersSection, ProducerQualitySection, ProducerFinanceSection, ProducerMessagesSection, ProducerAiSection, ProducerReportsSection, ProducerDocumentsSection, ProducerAuditsSection, ProducerOnboardingCard, type ProducerPerms } from './ProducerPanel';
import { cn } from '../../utils/cn';

interface WorkMe {
  user: { id: string; username: string; role: string; roleLabel: string; email: string | null };
  company: { id: string; name: string; taxId: string | null; country: string | null; currency: string; sector: string; createdAt: string } | null;
  internal: boolean;
  portal: string;
  stats: { companiesTotal: number; portalUsers: number; activeItems: number; pendingItems: number };
}

interface CompanyUserRow { id: string; username: string; role: string; roleLabel: string; active: boolean; email: string | null; createdAt: string; }

function fmtDay(iso: string | null | undefined) { try { return iso ? new Date(iso).toLocaleDateString('tr-TR') : '—'; } catch { return '—'; } }

/** Route parse: /uretici/fabrika → { group:'uretici', sector:'fabrika' } */
export function parseWorkPortalPath(pathname: string): { group: PortalGroup; sector: string | null } | null {
  const p = pathname.replace(/\/+$/, '');
  if (p === '/uretici' || p.startsWith('/uretici/')) {
    const seg = p.split('/')[2] || '';
    return { group: 'uretici', sector: seg && SECTOR_PROFILES[seg]?.group === 'uretici' ? seg : null };
  }
  if (p === '/hizmet' || p.startsWith('/hizmet/')) {
    const seg = p.split('/')[2] || '';
    return { group: 'hizmet', sector: seg && SECTOR_PROFILES[seg]?.group === 'hizmet' ? seg : null };
  }
  return null;
}

/* ── Sektör seçim ekranı (route /uretici veya /hizmet — sektör verilmemişse) ── */
function SectorLanding({ group, onPick }: { group: PortalGroup; onPick: (sector: string) => void }) {
  const sectors = sectorsOfGroup(group);
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute left-1/2 -translate-x-1/2 top-0 w-[700px] h-[350px] rounded-full blur-[120px] pointer-events-none" style={{ background: 'rgba(31,94,255,0.12)' }} />
      <div className="relative w-full max-w-3xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold tracking-[0.2em] uppercase mb-4">
            <Globe2 size={16} /> EXIMERA SUPPLY CHAIN
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">{GROUP_LABELS[group]}</h1>
          <p className="text-sm text-slate-400 mt-2">Portalınızı seçin — her sektör kendi portalında yönetilir.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {sectors.map(sec => (
            <button key={sec.id} onClick={() => onPick(sec.id)}
              className="flex items-center gap-3 p-4 rounded-2xl border border-slate-800 bg-slate-900/60 hover:border-blue-500/40 hover:bg-slate-900 transition-colors text-left">
              <span className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 flex-shrink-0"><sec.icon size={18} /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-bold text-white">{sec.label}</span>
                <span className="block text-xs text-slate-400 mt-0.5">{sec.tagline}</span>
              </span>
            </button>
          ))}
        </div>
        <p className="text-center text-xs text-slate-500 mt-8">Hesabınız yok mu? EXIMERA iç birimi firma kaydını açar — iletişime geçin.</p>
      </div>
    </div>
  );
}

/* ── Firma kullanıcıları modalı (owner — alıcı portalı deseni) ── */
function WorkUsersModal({ apiBase, companyId, onClose, flash, roles }: { apiBase: string; companyId: string; onClose: () => void; flash: (m: string, err?: boolean) => void; roles: [string, string][] }) {
  const [users, setUsers] = useState<CompanyUserRow[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ username: '', password: '', role: roles[roles.length - 1][0], email: '' });

  const load = useCallback(async () => {
    try { const r = await apiRequest(`${apiBase}/company-users?companyId=${companyId}`); setUsers(r.users); }
    catch (e) { setError(e instanceof Error ? e.message : 'Kullanıcılar alınamadı.'); }
  }, [apiBase, companyId]);
  useEffect(() => { load(); }, [load]);

  const addUser = async () => {
    setBusy(true); setError('');
    try {
      await apiRequest(`${apiBase}/company-users`, { method: 'POST', body: JSON.stringify({ companyId, username: form.username.trim(), password: form.password, role: form.role, email: form.email.trim() || undefined }) });
      setForm({ username: '', password: '', role: roles[roles.length - 1][0], email: '' });
      await load(); flash('Kullanıcı eklendi.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Kullanıcı eklenemedi.'); }
    finally { setBusy(false); }
  };

  const patchUser = async (u: CompanyUserRow, body: Record<string, unknown>, msg: string) => {
    setError('');
    try {
      await apiRequest(`${apiBase}/company-users/${u.id}`, { method: 'PATCH', body: JSON.stringify({ companyId, ...body }) });
      await load(); flash(`${u.username}: ${msg}`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Güncellenemedi.'); }
  };

  const resetPassword = (u: CompanyUserRow) => {
    const np = window.prompt(`${u.username} için yeni parola (en az 12 karakter):`);
    if (np) patchUser(u, { newPassword: np }, 'parolası sıfırlandı.');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 space-y-4 max-h-[92vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2"><Users size={16} className="text-blue-500" /> Kullanıcılar</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100"><X size={16} /></button>
        </div>
        {error && <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{error}</div>}
        <div className="space-y-2">
          {users === null ? <div className="text-sm text-slate-400">Yükleniyor…</div>
            : users.length === 0 ? <div className="text-sm text-slate-500">Kullanıcı yok.</div>
            : users.map(u => (
              <div key={u.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold text-slate-900 flex items-center gap-2">{u.username}
                    {!u.active && <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-bold">PASİF</span>}</div>
                  <div className="text-xs text-slate-500">{u.roleLabel}{u.email ? ` · ${u.email}` : ''} · {fmtDay(u.createdAt)}</div>
                </div>
                <select value={u.role} onChange={e => patchUser(u, { role: e.target.value }, 'rolü güncellendi.')} className="text-xs rounded-lg border border-slate-300 bg-white px-2 py-1 text-slate-700">
                  {roles.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
                <button onClick={() => resetPassword(u)} title="Parola sıfırla" className="p-1.5 rounded-lg hover:bg-slate-200 text-slate-500"><KeyRound size={14} /></button>
                <button onClick={() => patchUser(u, { active: !u.active }, u.active ? 'pasifleştirildi.' : 'aktifleştirildi.')}
                  className={`text-xs font-bold px-2 py-1 rounded-lg ${u.active ? 'text-red-600 hover:bg-red-50' : 'text-emerald-600 hover:bg-emerald-50'}`}>
                  {u.active ? 'Pasifleştir' : 'Aktifleştir'}
                </button>
              </div>
            ))}
        </div>
        <div className="pt-3 border-t border-slate-100 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500">Yeni Kullanıcı Ekle</div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
            <input value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} placeholder="kullanıcı adı" className="px-3 py-2 rounded-lg border border-slate-300 text-sm" />
            <input value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="parola (≥12)" type="password" className="px-3 py-2 rounded-lg border border-slate-300 text-sm" />
            <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} className="px-3 py-2 rounded-lg border border-slate-300 text-sm">
              {roles.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <input value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="e-posta (ops.)" className="px-3 py-2 rounded-lg border border-slate-300 text-sm" />
          </div>
          <button onClick={addUser} disabled={busy || !form.username.trim() || form.password.length < 12} className="w-full px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-50">{busy ? 'Ekleniyor…' : 'Kullanıcı Ekle'}</button>
        </div>
      </div>
    </div>
  );
}

/** Rol listesi client registry'den — WORK_ROLE_LABELS server setiyle senkron (P0 sabit) */
const WORK_ROLES: Record<PortalGroup, [string, string][]> = {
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

export function WorkPortal({ group, sector: sectorProp }: { group: PortalGroup; sector: string | null }) {
  const [sector, setSector] = useState<string | null>(sectorProp);
  useEffect(() => { setSector(sectorProp); }, [sectorProp]);

  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [me, setMe] = useState<WorkMe | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginBusy, setLoginBusy] = useState(false);
  const [activeNav, setActiveNav] = useState('dashboard');
  const [usersOpen, setUsersOpen] = useState(false);
  const [pkOpen, setPkOpen] = useState(false);
  const [perms, setPerms] = useState<ProducerPerms | null>(null);
  const [flashMsg, setFlashMsg] = useState('');

  const profile: SectorProfile | null = sector ? SECTOR_PROFILES[sector] : null;
  const apiBase = apiBaseOf(group);

  const flash = useCallback((m: string) => { setFlashMsg(m); setTimeout(() => setFlashMsg(''), 3500); }, []);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.title = `${GROUP_LABELS[group].toUpperCase()} — EXIMERA SUPPLY CHAIN`;
    let meta = document.head.querySelector('meta[name="robots"]');
    if (!meta) { meta = document.createElement('meta'); meta.setAttribute('name', 'robots'); document.head.appendChild(meta); }
    meta.setAttribute('content', 'noindex, nofollow');
    return () => { meta!.setAttribute('content', 'index, follow'); };
  }, [group, sector]);

  const loadMe = useCallback(async (): Promise<boolean> => {
    try {
      const data = await apiRequest(`${apiBase}/me`);
      setMe(data); setAuthed(true); return true;
    } catch { setAuthed(false); setMe(null); return false; }
  }, [apiBase]);

  useEffect(() => {
    (async () => {
      try { await loadMe(); } finally { setChecking(false); }
    })();
  }, [loadMe]);

  // Birleşik girişten /ureteri (sektörsüz) gelen oturumlu kullanıcı kendi
  // sektör portalına otomatik iner (ayrı portal hissi korunur).
  useEffect(() => {
    if (!authed || sector || !me || me.internal) return;
    const s0 = me.company?.sector;
    if (s0 && SECTOR_PROFILES[s0]) { setSector(s0); window.history.replaceState(null, '', `/${group}/${s0}`); }
  }, [authed, sector, me, group]);

  // Üretici portalı: RBAC yetkileri (menü filtresi + modül erişimi)
  useEffect(() => {
    if (!authed || group !== 'uretici') return;
    (async () => {
      try { const r = await apiRequest(`${apiBase}/rbac`); setPerms(r.my || {}); } catch { setPerms({}); }
    })();
  }, [authed, group, apiBase]);

  const handleLogin = async (e: React.FormEvent) => {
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
      if (!ok) setLoginError('Portal oturumu kurulamadı — sayfayı yenileyip tekrar deneyin.');
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Giriş başarısız.');
    } finally { setLoginBusy(false); }
  };

  const handleLogout = async () => {
    try { await apiRequest('/api/storage/logout', { method: 'POST' }); } catch { /* ignore */ }
    clearStoredAuthToken();
    window.location.assign(`/${group}`);
  };

  if (checking) {
    return <div className="min-h-screen bg-slate-950 flex items-center justify-center"><div className="text-slate-400 text-sm font-mono">EXIMERA SUPPLY CHAIN — {GROUP_LABELS[group].toUpperCase()}</div></div>;
  }

  if (!sector) {
    return <SectorLanding group={group} onPick={s => { setSector(s); window.history.replaceState(null, '', `/${group}/${s}`); }} />;
  }

  if (!authed || !me) {
    const Icon = profile!.icon;
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 relative overflow-hidden">
        <div className="absolute left-1/2 -translate-x-1/2 top-0 w-[700px] h-[350px] rounded-full blur-[120px] pointer-events-none" style={{ background: 'rgba(31,94,255,0.12)' }} />
        <div className="relative w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold tracking-[0.2em] uppercase mb-4">
              <ShieldCheck size={16} /> EXIMERA SUPPLY CHAIN
            </div>
            <div className="inline-flex items-center gap-2 mb-3">
              <span className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400"><Icon size={20} /></span>
              <h1 className="text-2xl font-extrabold text-white tracking-tight">{profile!.label} Portalı</h1>
            </div>
            <p className="text-sm text-slate-400">{profile!.tagline} — {GROUP_LABELS[group]}</p>
          </div>
          <form onSubmit={handleLogin} className="rounded-2xl border border-slate-800 bg-slate-900/70 backdrop-blur p-6 space-y-4">
            {loginError && <div className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{loginError}</div>}
            <label className="block"><span className="block text-xs font-bold text-slate-400 mb-1">Kullanıcı Adı</span>
              <input value={username} onChange={e => setUsername(e.target.value)} autoFocus className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
            <label className="block"><span className="block text-xs font-bold text-slate-400 mb-1">Parola</span>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} className="w-full px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500" /></label>
            <button type="submit" disabled={loginBusy} className="w-full px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold disabled:opacity-60">{loginBusy ? 'Giriş yapılıyor…' : 'Giriş Yap'}</button>
            <p className="text-xs text-slate-500 text-center">Passkey kayıtlı hesaplarda paroladan sonra güvenlik anahtarı doğrulaması istenir.</p>
          </form>
        </div>
      </div>
    );
  }

  // ── Uygulama iskeleti (P1/P2 iş modülleri bu viewport'a biner) ──
  const ProfileIcon = profile!.icon;
  const isOwner = me.user.role.endsWith('_owner');
  const isInternal = me.internal;
  const isProducer = group === 'uretici';
  const moduleVisible = (m: string) => !isProducer || !perms || !!perms[m]?.v;
  const navItems = [
    { id: 'dashboard', label: profile!.nav[0]?.label || 'Genel Bakış', icon: LayoutDashboard, show: true },
    ...(isProducer ? [
      { id: 'profile', label: profile!.nav[1]?.label || 'Firma Profilim', icon: Building2, show: moduleVisible('profile') },
      { id: 'factories', label: profile!.nav[2]?.label || 'Fabrikalarım', icon: Building2, show: moduleVisible('factories') },
      { id: 'products', label: profile!.nav[3]?.label || 'Ürünler', icon: Package, show: moduleVisible('products') },
      { id: 'capacity', label: profile!.nav[4]?.label || 'Kapasite', icon: Gauge, show: moduleVisible('capacity') },
      { id: 'rfq', label: profile!.nav[5]?.label || 'Teklifler (RFQ)', icon: FileText, show: moduleVisible('rfq') },
      { id: 'orders', label: profile!.nav[6]?.label || 'Siparişler (EXM-PO)', icon: ClipboardList, show: moduleVisible('orders') },
      { id: 'quality', label: profile!.nav[7]?.label || 'Kalite & Paketleme', icon: QualityIcon, show: moduleVisible('quality') },
      { id: 'finance', label: profile!.nav[8]?.label || 'Fatura & Ödemeler', icon: ReceiptText, show: moduleVisible('finance') },
      { id: 'messages', label: profile!.nav[9]?.label || 'Mesajlar', icon: MessageSquareText, show: moduleVisible('messages') },
      { id: 'ai', label: profile!.nav[10]?.label || 'AI Asistanlar', icon: Bot, show: moduleVisible('ai') },
      { id: 'reports', label: profile!.nav[11]?.label || 'Raporlar', icon: BarChart3, show: moduleVisible('reports') },
      { id: 'documents', label: profile!.nav[12]?.label || 'Belgelerim', icon: Building2, show: moduleVisible('documents') },
      { id: 'audits', label: profile!.nav[13]?.label || 'Denetimler', icon: Building2, show: moduleVisible('audits') },
    ] : [
      { id: 'company', label: profile!.nav[1]?.label || 'Firma Profili', icon: Building2, show: true },
    ]),
    ...((isOwner || isInternal || !!perms?.users?.v) ? [{ id: 'users', label: profile!.nav[isProducer ? 14 : 2]?.label || 'Kullanıcı Yönetimi', icon: Users, show: moduleVisible('users') }] : []),
  ].filter(n => n.show);
  const roleOptions = WORK_ROLES[group];

  return (
    <div className="min-h-screen bg-slate-100 flex">
      <aside className="fixed lg:static inset-y-0 left-0 z-40 w-64 bg-[#0B1F3A] border-r border-white/5 flex flex-col">
        <div className="p-4 border-b border-white/10 flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400"><ProfileIcon size={18} /></span>
          <div className="min-w-0">
            <div className="text-sm font-bold text-white truncate">{profile!.label} Portalı</div>
            <div className="text-[11px] text-slate-400">EXIMERA Supply Chain</div>
          </div>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map(item => (
            <button key={item.id} onClick={() => setActiveNav(item.id)}
              className={cn('w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors',
                activeNav === item.id ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white hover:bg-white/5')}>
              <item.icon size={16} /> {item.label}
            </button>
          ))}
        </nav>
        <div className="p-3 border-t border-white/10">
          <button onClick={handleLogout} className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-400 hover:text-red-400 hover:bg-white/5 transition-colors">
            <LogOut size={16} /> Çıkış Yap
          </button>
        </div>
      </aside>

      <div className="flex-1 min-w-0">
        <header className="h-14 bg-white border-b border-slate-200 flex items-center px-4 lg:px-6 gap-3">
          <div className="flex items-center gap-2 text-[#0B1F3A]">
            <ProfileIcon size={16} className="text-blue-600" />
            <span className="hidden sm:inline text-xs font-bold tracking-wide">EXIMERA — {profile!.label.toUpperCase()} PORTALI</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="text-xs text-slate-500 hidden sm:inline">{me.user.username} · {me.user.roleLabel}</span>
            <button onClick={() => setPkOpen(true)} className="w-9 h-9 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50" title="Güvenlik Anahtarları (Passkey)"><Fingerprint size={16} /></button>
          </div>
        </header>

        <main className="p-6 max-w-6xl mx-auto space-y-5">
          {flashMsg && <div className="flex items-center gap-2 text-sm text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2"><Check size={14} /> {flashMsg}</div>}

          {isProducer && activeNav === 'profile' && (
            <div className="space-y-5">
              {!isInternal && <ProducerOnboardingCard apiBase={apiBase} internal={false} />}
              <ProducerProfileSection apiBase={apiBase} perms={perms || {}} flash={flash} internal={!!isInternal} />
            </div>
          )}
          {isProducer && activeNav === 'factories' && (
            <ProducerFactoriesSection apiBase={apiBase} perms={perms || {}} flash={flash} internal={!!isInternal} />
          )}
          {isProducer && activeNav === 'documents' && (
            <ProducerDocumentsSection apiBase={apiBase} perms={perms || {}} internal={!!isInternal} />
          )}

          {isProducer && activeNav === 'products' && (
            <ProducerProductsSection apiBase={apiBase} perms={perms || {}} flash={flash} internal={!!isInternal} />
          )}
          {isProducer && activeNav === 'capacity' && (
            <ProducerCapacitySection apiBase={apiBase} perms={perms || {}} flash={flash} internal={!!isInternal} />
          )}

          {isProducer && activeNav === 'rfq' && (
            <ProducerRfqSection apiBase={apiBase} perms={perms || {}} flash={flash} internal={!!isInternal} />
          )}

          {isProducer && activeNav === 'orders' && (
            <ProducerOrdersSection apiBase={apiBase} perms={perms || {}} flash={flash} internal={!!isInternal} />
          )}

          {isProducer && activeNav === 'quality' && (
            <ProducerQualitySection apiBase={apiBase} perms={perms || {}} flash={flash} internal={!!isInternal} />
          )}

          {isProducer && activeNav === 'finance' && (
            <ProducerFinanceSection apiBase={apiBase} perms={perms || {}} flash={flash} internal={!!isInternal} />
          )}

          {isProducer && activeNav === 'messages' && (
            <ProducerMessagesSection apiBase={apiBase} perms={perms || {}} flash={flash} internal={!!isInternal} />
          )}

          {isProducer && activeNav === 'ai' && (
            <ProducerAiSection apiBase={apiBase} perms={perms || {}} flash={flash} internal={!!isInternal} onNavigate={nav => setActiveNav(nav)} />
          )}

          {isProducer && activeNav === 'reports' && (
            <ProducerReportsSection apiBase={apiBase} perms={perms || {}} flash={flash} internal={!!isInternal} />
          )}

          {isProducer && activeNav === 'audits' && (
            <ProducerAuditsSection apiBase={apiBase} internal={!!isInternal} />
          )}

          {activeNav === 'dashboard' && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900">Panel</h2>
              {isInternal ? (
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="text-xs font-bold uppercase text-slate-500">Firmalar</div><div className="mt-1 text-3xl font-extrabold text-blue-600">{me.stats.companiesTotal}</div></div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="text-xs font-bold uppercase text-slate-500">Portal Kullanıcıları</div><div className="mt-1 text-3xl font-extrabold text-violet-600">{me.stats.portalUsers}</div></div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="text-xs font-bold uppercase text-slate-500">Aktif İşlem</div><div className="mt-1 text-3xl font-extrabold text-slate-300">—</div><div className="text-xs text-slate-400 mt-1">P1/P2 modülleriyle açılır</div></div>
                  <div className="rounded-2xl border border-slate-200 bg-white p-5"><div className="text-xs font-bold uppercase text-slate-500">Bekleyen</div><div className="mt-1 text-3xl font-extrabold text-slate-300">—</div><div className="text-xs text-slate-400 mt-1">P1/P2 modülleriyle açılır</div></div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <p className="text-sm text-slate-600">{profile!.label} portalınıza hoş geldiniz. Sektöre özel iş modülleri ({profile!.terms.is_emri}, {profile!.terms.uretim} takibi…) bir sonraki fazda bu panele eklenecek.</p>
                </div>
              )}
            </div>
          )}

          {activeNav === 'company' && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900">{profile!.nav[1]?.label || 'Firma Profili'}</h2>
              {me.company ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div><div className="text-xs text-slate-500">Firma</div><div className="font-bold text-slate-900">{me.company.name}</div></div>
                  <div><div className="text-xs text-slate-500">Sektör</div><div className="font-bold text-slate-900">{profile!.label}</div></div>
                  <div><div className="text-xs text-slate-500">Vergi No</div><div className="font-semibold text-slate-900">{me.company.taxId || '—'}</div></div>
                  <div><div className="text-xs text-slate-500">Ülke / Para Birimi</div><div className="font-semibold text-slate-900">{me.company.country || '—'} · {me.company.currency}</div></div>
                  <div><div className="text-xs text-slate-500">Kayıt</div><div className="font-semibold text-slate-900">{fmtDay(me.company.createdAt)}</div></div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">İç birim görünümü — firma profili portal firmana bağlıdır.</div>
              )}
            </div>
          )}

          {activeNav === 'users' && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900">{profile!.nav[isProducer ? 14 : 2]?.label || 'Kullanıcılar'}</h2>
              {me.company ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <button onClick={() => setUsersOpen(true)} className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-bold">Kullanıcı Yönetimini Aç</button>
                  <p className="text-xs text-slate-500 mt-2">Kullanıcı ekleme, rol atama, pasifleştirme ve parola sıfırlama.</p>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">İç birim firma kullanıcılarını Admin Panel → {GROUP_LABELS[group]} bölümünden yönetir.</div>
              )}
            </div>
          )}
        </main>
      </div>

      {usersOpen && me.company && (
        <WorkUsersModal apiBase={apiBase} companyId={me.company.id} onClose={() => setUsersOpen(false)} flash={flash} roles={roleOptions} />
      )}
      <PortalPasskeyModal open={pkOpen} onClose={() => setPkOpen(false)} flash={flash} />
    </div>
  );
}
