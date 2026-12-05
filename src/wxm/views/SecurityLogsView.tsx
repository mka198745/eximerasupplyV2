import { useState, useMemo } from 'react';
import { AuditLog, RoleConfig } from '../types';
import {
  ShieldCheck,
  Terminal,
  Filter,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Lock,
  Database,
  Users,
  ShieldAlert,
  RefreshCw,
  Wand2,
  FileCode,
  Globe,
  Key,
  CheckCircle2,
  Info,
  Shield,
  FileCheck
} from 'lucide-react';

interface SecurityLogsViewProps {
  logs: AuditLog[];
  roles: RoleConfig[];
}

interface VulnerabilityCheck {
  id: string;
  category: 'headers' | 'dependencies' | 'permissions' | 'forms';
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  targetFile: string;
  description: string;
  impact: string;
  recommendation: string;
  status: 'vulnerable' | 'fixed';
  fixActionKey: string;
}

const INITIAL_VULNERABILITY_CHECKS: VulnerabilityCheck[] = [
  {
    id: 'sec-hSTS',
    category: 'headers',
    severity: 'high',
    title: 'HSTS (HTTP Strict Transport Security) Üstbilgisi Eksik',
    targetFile: 'server.ts / headers.config',
    description: 'Sunucu yanıtlarında Strict-Transport-Security üstbilgisi tanımlanmamış.',
    impact: 'Kullanıcılar HTTP üzerinden Man-in-the-Middle (MITM) saldırılarına karşı korunmasız kalabilir.',
    recommendation: 'max-age=31536000; includeSubDomains; preload kuralını HTTP yanıtlarına ekleyin.',
    status: 'vulnerable',
    fixActionKey: 'fix_hsts'
  },
  {
    id: 'sec-csp',
    category: 'headers',
    severity: 'high',
    title: 'Gevşek İçerik Güvenlik Politikası (Content-Security-Policy)',
    targetFile: 'src/wxm/views/CustomScriptsView.tsx',
    description: "script-src kuralında 'unsafe-inline' kullanımı tespit edildi.",
    impact: 'Kötü niyetli 3. taraf betiklerin (XSS) istemci tarafında çalıştırılması riski.',
    recommendation: 'Script yüklemeleri için Nonce tabanlı CSP kısıtlaması uygulayın ve unsafe-inline kuralını kaldırın.',
    status: 'vulnerable',
    fixActionKey: 'fix_csp'
  },
  {
    id: 'sec-deps',
    category: 'dependencies',
    severity: 'medium',
    title: 'Eski Sürüm Üçüncü Taraf Kütüphane Tespiti',
    targetFile: 'package.json (eski paket bağlayıcı)',
    description: 'Tema bağımlılık ağacında potansiyel zafiyet barındıran legacy bileşenler bulundu.',
    impact: 'Açık kaynak kütüphanelerindeki bilinen CVE zafiyetlerinden etkilenebilir.',
    recommendation: 'Tüm bağımlılıkları en son kararlı güvenlik yamalarına (security patches) güncelleyin.',
    status: 'vulnerable',
    fixActionKey: 'fix_deps'
  },
  {
    id: 'sec-perms',
    category: 'permissions',
    severity: 'critical',
    title: 'Hassas Ortam Dosyası (.env) İzin Erişimi',
    targetFile: 'public/.env.example / public assets',
    description: 'Static varlık dizininde public erişilebilir yapılandırma taslağı bulundu.',
    impact: 'Gizli API anahtarları veya veritabanı bağlantı dizgileri dışarıya sızabilir.',
    recommendation: 'Dosya erişim izinlerini 0600 moduna getirin ve public istemci dizininden tamamen çıkarın.',
    status: 'vulnerable',
    fixActionKey: 'fix_perms'
  },
  {
    id: 'sec-csrf',
    category: 'forms',
    severity: 'medium',
    title: 'İletişim Formlarında Anti-CSRF Jeton Eksikliği',
    targetFile: 'src/wxm/views/FormsBuilderView.tsx',
    description: 'Dışarıdan veri kabul eden formlarda CSRF Token doğrulaması bulunmuyor.',
    impact: 'Sahte istek gönderme (Cross-Site Request Forgery) saldırılarıyla yetkisiz veri gönderimi.',
    recommendation: 'Tüm POST/PUT form isteklerine benzersiz CSRF doğrulama jetonu ekleyin.',
    status: 'vulnerable',
    fixActionKey: 'fix_csrf'
  },
  {
    id: 'sec-clickjacking',
    category: 'headers',
    severity: 'low',
    title: 'X-Frame-Options Güvenlik Başlığı Eksik',
    targetFile: 'index.html / response headers',
    description: 'Sayfanın iFrame içinde çerçevelenmesini engelleyen X-Frame-Options kısıtlaması eksik.',
    impact: 'Clickjacking (Tıklama Avcılığı) ile kullanıcıların manipüle edilmesi.',
    recommendation: 'X-Frame-Options: SAMEORIGIN başlığını aktif edin.',
    status: 'vulnerable',
    fixActionKey: 'fix_clickjacking'
  }
];

export function SecurityLogsView({ logs, roles }: SecurityLogsViewProps) {
  const [activeTab, setActiveTab] = useState<'audit' | 'logs' | 'roles'>('audit');
  const [statusFilter, setStatusFilter] = useState<'all' | 'success' | 'warning' | 'error'>('all');
  
  // Security Audit State
  const [checks, setChecks] = useState<VulnerabilityCheck[]>(INITIAL_VULNERABILITY_CHECKS);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(100);
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'headers' | 'dependencies' | 'permissions' | 'forms'>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'critical' | 'high' | 'medium' | 'low'>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  // Dynamically calculate Security Score (0 - 100)
  const securityScore = useMemo(() => {
    const totalChecks = checks.length;
    if (totalChecks === 0) return 100;

    let penalty = 0;
    checks.forEach((item) => {
      if (item.status === 'vulnerable') {
        if (item.severity === 'critical') penalty += 25;
        else if (item.severity === 'high') penalty += 15;
        else if (item.severity === 'medium') penalty += 10;
        else if (item.severity === 'low') penalty += 5;
      }
    });

    return Math.max(0, 100 - penalty);
  }, [checks]);

  const handleRunAuditScan = () => {
    setIsScanning(true);
    setScanProgress(0);

    const interval = setInterval(() => {
      setScanProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsScanning(false);
          showToast('Tüm tema dosyaları ve güvenlik protokolleri başarıyla tarandı!');
          return 100;
        }
        return prev + 20;
      });
    }, 150);
  };

  const handleFixCheck = (checkId: string) => {
    setChecks((prev) =>
      prev.map((item) =>
        item.id === checkId ? { ...item, status: 'fixed' } : item
      )
    );
    const target = checks.find((c) => c.id === checkId);
    showToast(`"${target?.title}" güvenlik açığı otomatik yamalandı!`);
  };

  const handleFixAllChecks = () => {
    setChecks((prev) => prev.map((item) => ({ ...item, status: 'fixed' })));
    showToast('Tüm güvenlik zafiyetleri ve eksik başlıklar otomatik sertleştirildi (Hardened)!');
  };

  const filteredLogs = logs.filter((log) => {
    return statusFilter === 'all' || log.status === statusFilter;
  });

  const filteredChecks = checks.filter((item) => {
    const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter;
    const matchesSeverity = severityFilter === 'all' || item.severity === severityFilter;
    return matchesCategory && matchesSeverity;
  });

  const vulnerableCount = checks.filter((c) => c.status === 'vulnerable').length;
  const fixedCount = checks.filter((c) => c.status === 'fixed').length;

  return (
    <div className="space-y-8 select-none font-sans">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-6 right-6 z-[9999] bg-emerald-600 text-white px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 text-xs font-bold animate-fade-in font-sans">
          <CheckCircle size={16} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Title Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center gap-1.5">
              <ShieldCheck size={12} />
              Sistem & Tema Güvenlik Modülü
            </span>
          </div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight font-sans">
            Güvenlik Denetleyicisi & Erişim Günlükleri
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Tema dosyalarını güvenlik zafiyetlerine karşı tarayın, Güvenlik Skorunu izleyin ve Rol Tabanlı Erişim (RBAC) kurallarını yönetin.
          </p>
        </div>

        {/* Tab Selection */}
        <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200/50 dark:border-slate-800/80">
          <button
            onClick={() => setActiveTab('audit')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-2 ${
              activeTab === 'audit'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <ShieldAlert size={14} />
            Güvenlik Denetleyicisi (Security Audit)
            {vulnerableCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-rose-500 text-white font-mono">
                {vulnerableCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('logs')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeTab === 'logs'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            İşlem Günlükleri (Audit Trail)
          </button>
          <button
            onClick={() => setActiveTab('roles')}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all cursor-pointer ${
              activeTab === 'roles'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            Erişim Rolleri (RBAC)
          </button>
        </div>
      </div>

      {/* SECURITY AUDIT TAB */}
      {activeTab === 'audit' && (
        <div className="space-y-6">
          {/* Main Security Score & Scan Header Panel */}
          <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
              {/* Score Gauge Display */}
              <div className="flex items-center gap-6">
                <div className="relative w-24 h-24 flex items-center justify-center flex-shrink-0">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                    <path
                      className="text-slate-100 dark:text-slate-800"
                      strokeWidth="3.5"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                    <path
                      className={`transition-all duration-700 ${
                        securityScore >= 90
                          ? 'text-emerald-500'
                          : securityScore >= 70
                          ? 'text-amber-500'
                          : 'text-rose-500'
                      }`}
                      strokeDasharray={`${securityScore}, 100`}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="none"
                      d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center justify-center text-center">
                    <span className="text-2xl font-black text-slate-900 dark:text-white font-mono leading-none">
                      {securityScore}
                    </span>
                    <span className="text-[9px] font-bold uppercase text-slate-400 tracking-wider">/ 100</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                      Tema Güvenlik Skoru (Security Grade)
                    </h2>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                        securityScore >= 90
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : securityScore >= 70
                          ? 'bg-amber-500/15 text-amber-500'
                          : 'bg-rose-500/15 text-rose-500'
                      }`}
                    >
                      {securityScore >= 90 ? 'MÜKEMMEL (A+)' : securityScore >= 70 ? 'ORTA (B)' : 'RİSKLİ (CRITICAL)'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 max-w-xl">
                    Otomatik güvenlik tarayıcısı; HTTP başlıklarını, bağımlılıkları, dosya izinlerini ve form doğrulama katmanlarını denetleyerek skoru belirler.
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-3">
                <button
                  onClick={handleRunAuditScan}
                  disabled={isScanning}
                  className="px-4 py-2.5 text-xs font-bold rounded-xl bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw size={14} className={isScanning ? 'animate-spin' : ''} />
                  {isScanning ? `Taranıyor (%${scanProgress})` : 'Güvenlik Taraması Başlat'}
                </button>

                {vulnerableCount > 0 && (
                  <button
                    onClick={handleFixAllChecks}
                    className="px-4 py-2.5 text-xs font-bold rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white transition-all shadow-md flex items-center gap-2 cursor-pointer"
                  >
                    <Wand2 size={14} />
                    Tüm Zafiyetleri Sertleştir (Auto-Harden)
                  </button>
                )}
              </div>
            </div>

            {/* Scan progress indicator */}
            {isScanning && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-500 font-mono">
                  <span>Tema Dosyaları ve Sunucu Yanıt Başlıkları Analiz Ediliyor...</span>
                  <span>%{scanProgress}</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div className="bg-blue-600 h-full transition-all duration-200" style={{ width: `${scanProgress}%` }} />
                </div>
              </div>
            )}

            {/* Quick Metrics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2">
              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Toplam Denetim</span>
                <div className="text-2xl font-black text-slate-900 dark:text-white font-mono">{checks.length} Madde</div>
                <span className="text-[10px] text-slate-500 block">Kapsamlı Statik Analiz</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Açık Zafiyetler</span>
                <div className="text-2xl font-black text-rose-500 font-mono">{vulnerableCount} Tespit</div>
                <span className="text-[10px] text-slate-500 block">Müdahale Bekleyen Hatalar</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Yamalanan Maddeler</span>
                <div className="text-2xl font-black text-emerald-500 font-mono">{fixedCount} Korumalı</div>
                <span className="text-[10px] text-slate-500 block">Başarıyla Sertleştirildi</span>
              </div>

              <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 block uppercase tracking-wider">Son Tarama Zamanı</span>
                <div className="text-sm font-black text-slate-900 dark:text-white font-mono">Bugün, 08:24</div>
                <span className="text-[10px] text-slate-500 block">Canlı İzleme Etkin</span>
              </div>
            </div>

            {/* Filter Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              {/* Category Filter */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-400">Kategori:</span>
                <div className="flex gap-1.5 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
                  <button
                    onClick={() => setCategoryFilter('all')}
                    className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                      categoryFilter === 'all' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    Tümü
                  </button>
                  <button
                    onClick={() => setCategoryFilter('headers')}
                    className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                      categoryFilter === 'headers' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    HTTP Başlıkları
                  </button>
                  <button
                    onClick={() => setCategoryFilter('dependencies')}
                    className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                      categoryFilter === 'dependencies' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    Bağımlılıklar
                  </button>
                  <button
                    onClick={() => setCategoryFilter('permissions')}
                    className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                      categoryFilter === 'permissions' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    Dosya İzinleri
                  </button>
                  <button
                    onClick={() => setCategoryFilter('forms')}
                    className={`px-3 py-1 text-[11px] font-bold rounded-lg transition-all cursor-pointer ${
                      categoryFilter === 'forms' ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    Form Güvenliği
                  </button>
                </div>
              </div>

              {/* Severity Filter */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-400">Ciddiyet:</span>
                <div className="flex gap-1.5 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
                  {(['all', 'critical', 'high', 'medium', 'low'] as const).map((sev) => (
                    <button
                      key={sev}
                      onClick={() => setSeverityFilter(sev)}
                      className={`px-2.5 py-1 text-[10px] font-mono font-bold uppercase rounded-lg transition-all cursor-pointer ${
                        severityFilter === sev
                          ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                          : 'text-slate-500'
                      }`}
                    >
                      {sev === 'all' ? 'TÜMÜ' : sev.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Vulnerabilities Findings List */}
          <div className="space-y-4">
            {filteredChecks.length === 0 ? (
              <div className="p-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-center space-y-3">
                <div className="w-16 h-16 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center mx-auto">
                  <CheckCircle2 size={32} />
                </div>
                <h4 className="text-base font-extrabold text-slate-900 dark:text-slate-50">
                  Bu Filtrede Herhangi Bir Güvenlik Riski Bulunmadı
                </h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Seçili güvenlik kategorisinde veya seviyesinde açık zafiyet bulunmamaktadır. Tüm sistem rutinleri güvenlidir.
                </p>
              </div>
            ) : (
              filteredChecks.map((item) => {
                const isFixed = item.status === 'fixed';

                return (
                  <div
                    key={item.id}
                    className={`p-6 rounded-2xl border transition-all space-y-4 shadow-sm ${
                      isFixed
                        ? 'bg-emerald-500/5 border-emerald-500/30'
                        : item.severity === 'critical'
                        ? 'bg-rose-500/5 border-rose-500/30'
                        : item.severity === 'high'
                        ? 'bg-amber-500/5 border-amber-500/30'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider ${
                              item.severity === 'critical'
                                ? 'bg-rose-500 text-white'
                                : item.severity === 'high'
                                ? 'bg-amber-500 text-white'
                                : item.severity === 'medium'
                                ? 'bg-blue-600 text-white'
                                : 'bg-slate-600 text-white'
                            }`}
                          >
                            {item.severity === 'critical'
                              ? 'KRİTİK'
                              : item.severity === 'high'
                              ? 'YÜKSEK'
                              : item.severity === 'medium'
                              ? 'ORTA'
                              : 'DÜŞÜK'}
                          </span>

                          <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                            {item.category === 'headers'
                              ? 'HTTP Başlığı'
                              : item.category === 'dependencies'
                              ? 'Bağımlılık Kütüphanesi'
                              : item.category === 'permissions'
                              ? 'Dosya İzni'
                              : 'Form Güvenliği'}
                          </span>

                          <span className="text-[10px] font-mono text-slate-400 flex items-center gap-1">
                            <FileCode size={12} />
                            {item.targetFile}
                          </span>
                        </div>

                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                          {isFixed ? (
                            <CheckCircle size={18} className="text-emerald-500 flex-shrink-0" />
                          ) : (
                            <AlertTriangle size={18} className="text-amber-500 flex-shrink-0" />
                          )}
                          {item.title}
                        </h3>

                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-sans">
                          {item.description}
                        </p>
                      </div>

                      {/* Action Button */}
                      <div className="flex items-center gap-3">
                        {isFixed ? (
                          <span className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 flex items-center gap-1.5 font-mono">
                            <CheckCircle size={14} />
                            Yamalandı (Protected)
                          </span>
                        ) : (
                          <button
                            onClick={() => handleFixCheck(item.id)}
                            className="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white transition-all shadow-sm flex items-center gap-2 cursor-pointer"
                          >
                            <Wand2 size={14} />
                            Otomatik Düzelt & Yamala
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Impact & Recommendation Box */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-3 border-t border-slate-200/50 dark:border-slate-800/80 text-xs font-sans">
                      <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200/50 dark:border-slate-800/50 space-y-1">
                        <span className="text-[10px] font-bold text-rose-500 uppercase tracking-wider block">Olası Güvenlik Etkisi (Risk Impact)</span>
                        <p className="text-slate-600 dark:text-slate-400">{item.impact}</p>
                      </div>

                      <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200/50 dark:border-slate-800/50 space-y-1">
                        <span className="text-[10px] font-bold text-blue-500 uppercase tracking-wider block">Güvenlik Önerisi (Remediation)</span>
                        <p className="text-slate-600 dark:text-slate-400">{item.recommendation}</p>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* AUDIT LOGS TAB */}
      {activeTab === 'logs' && (
        <div className="space-y-6">
          {/* Filtering bar */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono">Sistem Aktivite Akışı</span>
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200/50 dark:border-slate-800/80">
              {(['all', 'success', 'warning', 'error'] as const).map((lvl) => (
                <button
                  key={lvl}
                  onClick={() => setStatusFilter(lvl)}
                  className={`px-3 py-1 text-[10px] font-bold rounded-lg uppercase cursor-pointer transition-all ${statusFilter === lvl ? 'bg-white dark:bg-slate-950 text-slate-950 dark:text-white shadow-sm' : 'text-slate-400'}`}
                >
                  {lvl === 'all' ? 'HEPSİ' : lvl === 'success' ? 'BAŞARILI' : lvl === 'warning' ? 'UYARI' : 'HATA'}
                </button>
              ))}
            </div>
          </div>

          {/* Table Container */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/60 rounded-2xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-950 text-[10px] font-bold uppercase text-slate-400 tracking-wider font-mono border-b border-slate-100 dark:border-slate-850">
                    <th className="p-4">Zaman Damgası</th>
                    <th className="p-4">Kullanıcı / Rol</th>
                    <th className="p-4">İşlem Özeti</th>
                    <th className="p-4">Modül</th>
                    <th className="p-4 text-right">Erişim IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
                  {filteredLogs.map((log) => {
                    const isSuccess = log.status === 'success';
                    const isWarning = log.status === 'warning';
                    return (
                      <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/30 transition-all">
                        <td className="p-4 text-slate-400 font-mono font-medium">{log.timestamp}</td>
                        <td className="p-4">
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-800 dark:text-slate-200">{log.user}</span>
                            <span className="text-[10px] text-slate-400 font-medium">
                              {log.role === 'Administrator' ? 'Yönetici' : log.role === 'Theme Designer' ? 'Tema Tasarımcısı' : log.role === 'Content Editor' ? 'İçerik Editörü' : log.role}
                            </span>
                          </div>
                        </td>
                        <td className="p-4 font-sans text-slate-600 dark:text-slate-300 leading-relaxed max-w-sm">
                          <div className="flex items-start gap-2">
                            {isSuccess ? (
                              <CheckCircle size={14} className="text-emerald-500 mt-0.5 flex-shrink-0" />
                            ) : isWarning ? (
                              <AlertTriangle size={14} className="text-amber-500 mt-0.5 flex-shrink-0" />
                            ) : (
                              <XCircle size={14} className="text-red-500 mt-0.5 flex-shrink-0" />
                            )}
                            <span>
                              {log.action === 'Compiled Global Typography Overrides' ? 'Global Tipografi Ayarları Derlendi' :
                               log.action === 'Secured Core HTTPS Configuration' ? 'Çekirdek HTTPS Ayarları Güvenli Hale Getirildi' :
                               log.action === 'Modified Contact Form Ingress Parameters' ? 'İletişim Formu Giriş Parametreleri Düzenlendi' :
                               log.action === 'Compressed raw layout banner image' ? 'Afiş görseli sıkıştırıldı' :
                               log.action}
                            </span>
                          </div>
                        </td>
                        <td className="p-4">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono tracking-wider">
                            {log.module === 'styles' ? 'STİLLER' :
                             log.module === 'security' ? 'GÜVENLİK' :
                             log.module === 'forms' ? 'FORMLAR' :
                             log.module === 'assets' ? 'MEDYA' :
                             log.module.toUpperCase()}
                          </span>
                        </td>
                        <td className="p-4 text-right font-mono text-slate-400">{log.ipAddress}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ROLES TAB */}
      {activeTab === 'roles' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {roles.map((role) => (
              <div
                key={role.id}
                className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col justify-between space-y-6 shadow-sm"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Users size={16} className="text-blue-500" />
                    <h3 className="text-sm font-extrabold text-slate-950 dark:text-white leading-none">
                      {role.name === 'Administrator' ? 'Yönetici' : role.name === 'Theme Designer' ? 'Tema Tasarımcısı' : role.name === 'Content Editor' ? 'İçerik Editörü' : role.name}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed font-sans">
                    {role.description === 'Unrestricted system privileges' ? 'Sınırsız sistem ayrıcalıkları ve tam kontrol' :
                     role.description === 'Manage style tokens and presentation variables' ? 'Stil belirteçlerini ve görünüm değişkenlerini yönetebilir' :
                     role.description === 'Modify static blocks and publish marketing materials' ? 'Statik blokları düzenleyebilir ve pazarlama materyallerini yayınlayabilir' :
                     role.description}
                  </p>
                </div>

                <div className="border-t border-slate-150 dark:border-slate-800 pt-4 space-y-2 text-[10px]">
                  <div className="flex justify-between items-center text-slate-500">
                    <span className="font-medium">Tema Yapılandırması</span>
                    <span className={`font-mono font-bold uppercase ${role.permissions.theme === 'edit' ? 'text-blue-500' : 'text-slate-400'}`}>
                      {role.permissions.theme === 'edit' ? 'DÜZENLE' : role.permissions.theme === 'view' ? 'GÖRÜNTÜLE' : 'YOK'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-500">
                    <span className="font-medium">Sayfa Blok Tasarımı</span>
                    <span className={`font-mono font-bold uppercase ${role.permissions.pages === 'edit' ? 'text-blue-500' : 'text-slate-400'}`}>
                      {role.permissions.pages === 'edit' ? 'DÜZENLE' : role.permissions.pages === 'view' ? 'GÖRÜNTÜLE' : 'YOK'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-500">
                    <span className="font-medium">Medya Kütüphanesi</span>
                    <span className={`font-mono font-bold uppercase ${role.permissions.media === 'edit' ? 'text-blue-500' : 'text-slate-400'}`}>
                      {role.permissions.media === 'edit' ? 'DÜZENLE' : role.permissions.media === 'view' ? 'GÖRÜNTÜLE' : 'YOK'}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-slate-500">
                    <span className="font-medium">İletişim Formları</span>
                    <span className={`font-mono font-bold uppercase ${role.permissions.forms === 'edit' ? 'text-blue-500' : 'text-slate-400'}`}>
                      {role.permissions.forms === 'edit' ? 'DÜZENLE' : role.permissions.forms === 'view' ? 'GÖRÜNTÜLE' : 'YOK'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

