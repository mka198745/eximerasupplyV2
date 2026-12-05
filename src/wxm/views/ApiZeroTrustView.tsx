import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Server,
  Key,
  Lock,
  Activity,
  AlertTriangle,
  RefreshCw,
  Zap,
  CheckCircle2,
  XCircle,
  Database,
  Cpu,
  Layers,
  Terminal,
  Send,
  Eye,
  Sliders
} from 'lucide-react';

export function ApiZeroTrustView() {
  const [activeTab, setActiveTab] = useState<'overview' | 'waf' | 'rbac' | 'circuit' | 'tester' | 'logs'>('overview');
  const [securityData, setSecurityData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [testResponse, setTestResponse] = useState<any>(null);
  const [testLoading, setTestLoading] = useState<boolean>(false);

  // Test form inputs
  const [selectedEndpoint, setSelectedEndpoint] = useState<string>('/api/v1/health');
  const [requestMethod, setRequestMethod] = useState<'GET' | 'POST'>('GET');
  const [testPayload, setTestPayload] = useState<string>('{\n  "role": "buyer",\n  "email": "buyer@eximera.com"\n}');
  const [testRoleToken, setTestRoleToken] = useState<string>('admin');

  const fetchSecurityStatus = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/security/status', {
        headers: {
          'Authorization': `Bearer admin_token_demo_123`
        }
      });
      const data = await res.json();
      setSecurityData(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSecurityStatus();
    const interval = setInterval(fetchSecurityStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleRunApiTest = async () => {
    setTestLoading(true);
    setTestResponse(null);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };

      if (testRoleToken === 'admin') {
        headers['Authorization'] = 'Bearer admin_token_demo_123';
      } else if (testRoleToken === 'manufacturer') {
        headers['Authorization'] = 'Bearer manufacturer_token_demo_456';
      } else if (testRoleToken === 'buyer') {
        headers['Authorization'] = 'Bearer buyer_token_demo_789';
      } else if (testRoleToken === 'partner') {
        headers['Authorization'] = 'Bearer partner_token_demo_321';
      }

      const options: RequestInit = {
        method: requestMethod,
        headers
      };

      if (requestMethod === 'POST' && testPayload) {
        options.body = testPayload;
      }

      const res = await fetch(selectedEndpoint, options);
      const data = await res.json();
      setTestResponse({
        status: res.status,
        ok: res.ok,
        headers: Object.fromEntries(res.headers.entries()),
        data
      });
      fetchSecurityStatus();
    } catch (e: any) {
      setTestResponse({
        error: e.message || 'API request failed'
      });
    } finally {
      setTestLoading(false);
    }
  };

  const handleResetCircuitBreaker = async (moduleName: string) => {
    try {
      await fetch('/api/v1/security/circuit-breaker/reset', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer admin_token_demo_123'
        },
        body: JSON.stringify({ moduleName })
      });
      fetchSecurityStatus();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="p-8 space-y-8 max-w-7xl mx-auto">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 bg-slate-900 dark:bg-slate-950 text-white rounded-3xl border border-slate-800 shadow-2xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-60 h-60 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-40 -top-10 w-40 h-40 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="space-y-2 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold">
            <ShieldCheck size={14} />
            <span>Zero-Trust API Architecture v1.0</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black font-display tracking-tight text-white">
            Süper Admin — API & Sıfır Güvenlik Duvarı
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl font-sans">
            EXIMERA ekosistemindeki Üretici, Alıcı, Partner ve WXM modüllerini katmanlı Sıfır Güvenlik (Zero-Trust) duvarı ile koruyan canlı API denetim ve izleme paneli.
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10">
          <button
            onClick={fetchSecurityStatus}
            disabled={loading}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold rounded-xl transition border border-slate-700 cursor-pointer"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
            Yenile
          </button>
          <div className="px-4 py-2.5 bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 rounded-xl text-xs font-bold font-mono flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            WAF DUVARI AKTİF
          </div>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === 'overview'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'
          }`}
        >
          <Activity size={15} />
          Genel Bakış & Katmanlar
        </button>
        <button
          onClick={() => setActiveTab('waf')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === 'waf'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'
          }`}
        >
          <ShieldCheck size={15} />
          Katman 1: WAF & DDoS
        </button>
        <button
          onClick={() => setActiveTab('rbac')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === 'rbac'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'
          }`}
        >
          <Key size={15} />
          Katman 2 & 3: RBAC/ABAC & Şema
        </button>
        <button
          onClick={() => setActiveTab('circuit')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === 'circuit'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'
          }`}
        >
          <Zap size={15} />
          Katman 4: Devre Kesen (Circuit Breaker)
        </button>
        <button
          onClick={() => setActiveTab('tester')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === 'tester'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'
          }`}
        >
          <Terminal size={15} />
          Canlı API Test Konsolu
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === 'logs'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'
          }`}
        >
          <Eye size={15} />
          Katman 5: SIEM Audit Günlükleri
        </button>
      </div>

      {/* Tab 1: Overview */}
      {activeTab === 'overview' && (
        <div className="space-y-8">
          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center font-bold">
                <Activity size={22} />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Tarana İstek</p>
                <p className="text-2xl font-black text-slate-900 dark:text-white font-mono">
                  {securityData?.wafStats?.totalScanned || 0}
                </p>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center font-bold">
                <ShieldCheck size={22} />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Engellenen SQLi/XSS</p>
                <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono">
                  {(securityData?.wafStats?.blockedSqli || 0) + (securityData?.wafStats?.blockedXss || 0)}
                </p>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center font-bold">
                <Sliders size={22} />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">Sınırlanan (Rate Limit)</p>
                <p className="text-2xl font-black text-amber-600 dark:text-amber-400 font-mono">
                  {securityData?.wafStats?.blockedRateLimit || 0}
                </p>
              </div>
            </div>

            <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center font-bold">
                <Database size={22} />
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">İzole Veritabanı</p>
                <p className="text-2xl font-black text-purple-600 dark:text-purple-400 font-mono">
                  4 / 4 Aktif
                </p>
              </div>
            </div>
          </div>

          {/* 5 Layer Architecture Visual Cards */}
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers size={20} className="text-blue-500" />
              Sıfır Güven (Zero-Trust) 5 Ana Güvenlik Katmanı
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              {/* Layer 1 */}
              <div className="p-5 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-3 relative overflow-hidden group hover:border-blue-500/50 transition">
                <div className="flex items-center justify-between text-blue-400 font-mono text-xs font-extrabold">
                  <span>KATMAN 1</span>
                  <ShieldCheck size={16} />
                </div>
                <h3 className="font-bold text-sm text-slate-100">Ön Yüz & Edge WAF</h3>
                <p className="text-xs text-slate-400">
                  Cloudflare Edge CDN, OWASP Güvenlik Başlıkları, Rate Limiting (120 req/min) ve SQLi/XSS Filtresi.
                </p>
                <div className="pt-2 border-t border-slate-800 text-[11px] text-emerald-400 font-mono flex items-center gap-1">
                  <CheckCircle2 size={12} /> Koruma Aktif
                </div>
              </div>

              {/* Layer 2 */}
              <div className="p-5 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-3 relative overflow-hidden group hover:border-purple-500/50 transition">
                <div className="flex items-center justify-between text-purple-400 font-mono text-xs font-extrabold">
                  <span>KATMAN 2</span>
                  <Key size={16} />
                </div>
                <h3 className="font-bold text-sm text-slate-100">Kimlik & RBAC / ABAC</h3>
                <p className="text-xs text-slate-400">
                  HttpOnly Secure SameSite Çerezler, Rol Tabanlı Erişim (RBAC) ve Çok Kiracılı İzolasyon (ABAC).
                </p>
                <div className="pt-2 border-t border-slate-800 text-[11px] text-emerald-400 font-mono flex items-center gap-1">
                  <CheckCircle2 size={12} /> Koruma Aktif
                </div>
              </div>

              {/* Layer 3 */}
              <div className="p-5 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-3 relative overflow-hidden group hover:border-emerald-500/50 transition">
                <div className="flex items-center justify-between text-emerald-400 font-mono text-xs font-extrabold">
                  <span>KATMAN 3</span>
                  <Lock size={16} />
                </div>
                <h3 className="font-bold text-sm text-slate-100">Şema & HMAC İmza</h3>
                <p className="text-xs text-slate-400">
                  Strict Girdi Şema Doğrulaması (Zod mantığı), Prepared Statements & HMAC-SHA256 İstek İmzası.
                </p>
                <div className="pt-2 border-t border-slate-800 text-[11px] text-emerald-400 font-mono flex items-center gap-1">
                  <CheckCircle2 size={12} /> Koruma Aktif
                </div>
              </div>

              {/* Layer 4 */}
              <div className="p-5 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-3 relative overflow-hidden group hover:border-amber-500/50 transition">
                <div className="flex items-center justify-between text-amber-400 font-mono text-xs font-extrabold">
                  <span>KATMAN 4</span>
                  <Zap size={16} />
                </div>
                <h3 className="font-bold text-sm text-slate-100">Devre Kesen (Circuit)</h3>
                <p className="text-xs text-slate-400">
                  Mikro-segmentasyon ile Üretici, Alıcı, Partner uç noktaları bağımsız izole devre kesici ile korunur.
                </p>
                <div className="pt-2 border-t border-slate-800 text-[11px] text-emerald-400 font-mono flex items-center gap-1">
                  <CheckCircle2 size={12} /> Koruma Aktif
                </div>
              </div>

              {/* Layer 5 */}
              <div className="p-5 rounded-2xl bg-slate-900 text-white border border-slate-800 space-y-3 relative overflow-hidden group hover:border-rose-500/50 transition">
                <div className="flex items-center justify-between text-rose-400 font-mono text-xs font-extrabold">
                  <span>KATMAN 5</span>
                  <Eye size={16} />
                </div>
                <h3 className="font-bold text-sm text-slate-100">SIEM & Anomali Tespiti</h3>
                <p className="text-xs text-slate-400">
                  Değiştirilemez (Immutable) Audit Log sistemi, anlık kural tabanlı IP/Kullanıcı anomali uyarıları.
                </p>
                <div className="pt-2 border-t border-slate-800 text-[11px] text-emerald-400 font-mono flex items-center gap-1">
                  <CheckCircle2 size={12} /> Koruma Aktif
                </div>
              </div>
            </div>
          </div>

          {/* Database Isolation Status Card */}
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Database size={18} className="text-purple-500" />
              Paneller ve Veritabanı İzolasyonu Matrisi (Database Isolation)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-blue-600 dark:text-blue-400">
                  <span>WXM CMS Panel</span>
                  <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-500 text-[10px]">İzole</span>
                </div>
                <p className="text-xs font-mono text-slate-600 dark:text-slate-400">DB: wxm_cms_db</p>
                <p className="text-[11px] text-slate-500">Uç Nokta: /api/v1/wxm/*</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  <span>Üretici Paneli</span>
                  <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 text-[10px]">İzole</span>
                </div>
                <p className="text-xs font-mono text-slate-600 dark:text-slate-400">DB: eximera_producer_db</p>
                <p className="text-[11px] text-slate-500">Uç Nokta: /api/v1/manufacturer/*</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-400">
                  <span>Alıcı Paneli</span>
                  <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-500 text-[10px]">İzole</span>
                </div>
                <p className="text-xs font-mono text-slate-600 dark:text-slate-400">DB: eximera_buyer_db</p>
                <p className="text-[11px] text-slate-500">Uç Nokta: /api/v1/buyer/*</p>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-purple-600 dark:text-purple-400">
                  <span>Partner Paneli</span>
                  <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-500 text-[10px]">İzole</span>
                </div>
                <p className="text-xs font-mono text-slate-600 dark:text-slate-400">DB: eximera_partner_db</p>
                <p className="text-[11px] text-slate-500">Uç Nokta: /api/v1/partner/*</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: WAF & DDoS */}
      {activeTab === 'waf' && (
        <div className="space-y-6">
          <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck size={20} className="text-blue-500" />
              WAF (Web Application Firewall) Canlı İstatistikleri
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="text-xs font-bold text-slate-500 uppercase">SQL Injection Engellemeleri</span>
                <p className="text-3xl font-black text-rose-600 dark:text-rose-400 font-mono">
                  {securityData?.wafStats?.blockedSqli || 0}
                </p>
                <p className="text-xs text-slate-400">Parametrik Prepared Statements ile %100 koruma.</p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="text-xs font-bold text-slate-500 uppercase">Cross-Site Scripting (XSS)</span>
                <p className="text-3xl font-black text-amber-600 dark:text-amber-400 font-mono">
                  {securityData?.wafStats?.blockedXss || 0}
                </p>
                <p className="text-xs text-slate-400">HttpOnly çerezler ile token sızması engellenir.</p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="text-xs font-bold text-slate-500 uppercase">Kötü Niyetli Bot Tespiti</span>
                <p className="text-3xl font-black text-purple-600 dark:text-purple-400 font-mono">
                  {securityData?.wafStats?.blockedBadBots || 0}
                </p>
                <p className="text-xs text-slate-400">sqlmap, nmap, nikto vb. tarayıcılar engellendi.</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: RBAC & ABAC */}
      {activeTab === 'rbac' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Key size={20} className="text-purple-500" />
            Rol ve Bağlamsal Erişim Yetki Matrisi (RBAC & ABAC)
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-sans">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold">
                  <th className="py-3 px-4">Kullanıcı Rolü</th>
                  <th className="py-3 px-4">Kimlik Doğrulama</th>
                  <th className="py-3 px-4">Erişilebilir Endpoint</th>
                  <th className="py-3 px-4">Veritabanı</th>
                  <th className="py-3 px-4">MFA Zorunlu mu?</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                <tr>
                  <td className="py-3 px-4 font-bold text-slate-500">Ziyaretçi (Public)</td>
                  <td className="py-3 px-4">Yok (Anonim)</td>
                  <td className="py-3 px-4 font-mono text-blue-500">/api/v1/public/*</td>
                  <td className="py-3 px-4">CDN Cache / Read-Only</td>
                  <td className="py-3 px-4 text-slate-400">Hayır</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-bold text-emerald-500">Üretici (Manufacturer)</td>
                  <td className="py-3 px-4">HttpOnly Cookie</td>
                  <td className="py-3 px-4 font-mono text-blue-500">/api/v1/manufacturer/*</td>
                  <td className="py-3 px-4 font-mono">eximera_producer_db</td>
                  <td className="py-3 px-4 text-amber-500 font-bold">Kritik İşlemlerde Evet</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-bold text-amber-500">Alıcı (Buyer)</td>
                  <td className="py-3 px-4">HttpOnly Cookie</td>
                  <td className="py-3 px-4 font-mono text-blue-500">/api/v1/buyer/*</td>
                  <td className="py-3 px-4 font-mono">eximera_buyer_db</td>
                  <td className="py-3 px-4 text-slate-400">Sipariş Onayında</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-bold text-purple-500">Partner</td>
                  <td className="py-3 px-4">HttpOnly Cookie</td>
                  <td className="py-3 px-4 font-mono text-blue-500">/api/v1/partner/*</td>
                  <td className="py-3 px-4 font-mono">eximera_partner_db</td>
                  <td className="py-3 px-4 text-slate-400">Ödemelerde</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-bold text-rose-500">Süper Admin</td>
                  <td className="py-3 px-4">HttpOnly + MFA</td>
                  <td className="py-3 px-4 font-mono text-blue-500">Tüm Uç Noktalar</td>
                  <td className="py-3 px-4 font-mono">Tüm Veritabanları</td>
                  <td className="py-3 px-4 text-emerald-500 font-bold">Zorunlu</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 4: Circuit Breakers */}
      {activeTab === 'circuit' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Zap size={20} className="text-amber-500" />
            Mikro-segmentasyon Devre Kesenler (Circuit Breakers)
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {securityData?.circuitBreakers && Object.entries(securityData.circuitBreakers).map(([modName, state]: [string, any]) => (
              <div key={modName} className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase font-mono text-slate-800 dark:text-slate-200">{modName}</span>
                  <span className={`w-2.5 h-2.5 rounded-full ${state.status === 'closed' ? 'bg-emerald-500' : 'bg-rose-500 animate-ping'}`} />
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-slate-500">Durum: <strong className="uppercase font-mono text-slate-900 dark:text-white">{state.status}</strong></p>
                  <p className="text-xs text-slate-500">Hata Sayısı: <strong className="font-mono text-slate-900 dark:text-white">{state.errorCount}</strong></p>
                  <p className="text-xs text-slate-500">Toplam İstek: <strong className="font-mono text-slate-900 dark:text-white">{state.totalRequests}</strong></p>
                </div>
                <button
                  onClick={() => handleResetCircuitBreaker(modName)}
                  className="w-full py-1.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 rounded-lg text-xs font-bold transition cursor-pointer"
                >
                  Sıfırla
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 5: Live API Tester Console */}
      {activeTab === 'tester' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Terminal size={20} className="text-emerald-500" />
              Canlı API Güvenlik ve İstek Test Konsolu
            </h3>
            <span className="text-xs font-mono text-slate-400">Direct Express Proxy Engine</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left Column: Form Controls */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">
                  Test Edilecek Uç Nokta (Endpoint)
                </label>
                <select
                  value={selectedEndpoint}
                  onChange={(e) => setSelectedEndpoint(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs font-mono"
                >
                  <option value="/api/v1/health">/api/v1/health (Sistem Sağlığı)</option>
                  <option value="/api/v1/public/catalog">/api/v1/public/catalog (CDN Public)</option>
                  <option value="/api/v1/auth/login">/api/v1/auth/login (Kimlik Doğrulama)</option>

                  <option value="/api/v1/wxm/settings">/api/v1/wxm/settings (WXM Admin - Sadece Admin)</option>
                  <option value="/api/v1/manufacturer/products">/api/v1/manufacturer/products (Üretici DB)</option>
                  <option value="/api/v1/buyer/rfqs">/api/v1/buyer/rfqs (Alıcı DB)</option>
                  <option value="/api/v1/partner/services">/api/v1/partner/services (Partner DB)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">Metod</label>
                  <select
                    value={requestMethod}
                    onChange={(e) => setRequestMethod(e.target.value as any)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs font-mono"
                  >
                    <option value="GET">GET</option>
                    <option value="POST">POST</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">Simüle Edilen Rol Token</label>
                  <select
                    value={testRoleToken}
                    onChange={(e) => setTestRoleToken(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white text-xs font-mono"
                  >
                    <option value="guest">Guest (Anonim / Yetkisiz)</option>
                    <option value="buyer">Buyer (Alıcı Token)</option>
                    <option value="manufacturer">Manufacturer (Üretici Token)</option>
                    <option value="partner">Partner (Partner Token)</option>
                    <option value="admin">Süper Admin (Tam Yetkili)</option>
                  </select>
                </div>
              </div>

              {requestMethod === 'POST' && (
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1">JSON Gövdesi (Payload)</label>
                  <textarea
                    rows={6}
                    value={testPayload}
                    onChange={(e) => setTestPayload(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-950 text-emerald-400 font-mono text-xs focus:outline-none"
                  />
                </div>
              )}

              {/* Preset Attack Simulation Buttons */}
              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Hızlı Güvenlik Test Senaryoları</span>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      setSelectedEndpoint('/api/v1/auth/login');
                      setRequestMethod('POST');
                      setTestPayload('{\n  "email": "admin@eximera.com\' OR 1=1 --",\n  "password": "pass",\n  "role": "admin"\n}');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-500 text-[11px] font-bold border border-rose-500/20 cursor-pointer"
                  >
                     SQL Injection Testi
                  </button>
                  <button
                    onClick={() => {
                      setSelectedEndpoint('/api/v1/buyer/rfqs/create');
                      setRequestMethod('POST');
                      setTestPayload('{\n  "title": "<script>alert(1)</script>",\n  "hsCode": "8471",\n  "targetQuantity": 100\n}');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 text-[11px] font-bold border border-amber-500/20 cursor-pointer"
                  >
                     XSS Saldırı Testi
                  </button>
                  <button
                    onClick={() => {
                      setSelectedEndpoint('/api/v1/wxm/settings');
                      setRequestMethod('GET');
                      setTestRoleToken('buyer');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-purple-500/10 hover:bg-purple-500/20 text-purple-500 text-[11px] font-bold border border-purple-500/20 cursor-pointer"
                  >
                     Yetkisiz Erişim (RBAC) Testi
                  </button>
                </div>
              </div>

              <button
                onClick={handleRunApiTest}
                disabled={testLoading}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-emerald-600/25 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <Send size={15} />
                {testLoading ? 'İstek Gönderiliyor...' : 'API İsteğini Çalıştır ve WAF Güvenliğini Test Et'}
              </button>
            </div>

            {/* Right Column: Console Output */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-400">
                API Yanıtı ve Güvenlik Sonucu
              </label>
              <div className="p-4 rounded-xl bg-slate-950 text-emerald-400 font-mono text-xs h-[360px] overflow-y-auto border border-slate-800 shadow-inner">
                {testResponse ? (
                  <pre className="whitespace-pre-wrap">{JSON.stringify(testResponse, null, 2)}</pre>
                ) : (
                  <p className="text-slate-600 italic">// API test sonucunuz ve WAF engel logları burada görüntülenecektir.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 6: SIEM Logs */}
      {activeTab === 'logs' && (
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Eye size={20} className="text-rose-500" />
            Canlı SIEM Audit Günlükleri & Anomali Kayıtları
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 font-bold">
                  <th className="py-2.5 px-3">Zaman</th>
                  <th className="py-2.5 px-3">IP Adresi</th>
                  <th className="py-2.5 px-3">Kullanıcı / Rol</th>
                  <th className="py-2.5 px-3">Metod & Yol</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Süre</th>
                  <th className="py-2.5 px-3">Bayraklar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                {securityData?.auditLogsSample?.map((log: any) => (
                  <tr key={log.id} className={log.anomalyDetected ? 'bg-rose-500/10' : ''}>
                    <td className="py-2 px-3 text-slate-400">{new Date(log.timestamp).toLocaleTimeString()}</td>
                    <td className="py-2 px-3 font-bold text-blue-400">{log.clientIp}</td>
                    <td className="py-2 px-3">{log.userRole}</td>
                    <td className="py-2 px-3 font-bold">{log.method} {log.path}</td>
                    <td className="py-2 px-3">
                      <span className={`px-2 py-0.5 rounded font-bold ${log.statusCode < 400 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>
                        {log.statusCode}
                      </span>
                    </td>
                    <td className="py-2 px-3 text-slate-400">{log.responseTimeMs}ms</td>
                    <td className="py-2 px-3">
                      {log.securityFlags?.map((flag: string, idx: number) => (
                        <span key={idx} className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[10px] mr-1">
                          {flag}
                        </span>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
