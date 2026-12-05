import { AuditLog } from '../types';
import { cn } from '../../utils/cn';
import {
  TrendingUp,
  Layout,
  Globe,
  Settings2,
  FileCheck,
  AlertTriangle,
  History,
  Terminal,
  Zap,
  Lock,
  FileText,
  Download
} from 'lucide-react';

interface DashboardViewProps {
  logs: AuditLog[];
  onQuickAction: (view: string) => void;
}

export function DashboardView({ logs, onQuickAction }: DashboardViewProps) {
  const handleDownloadPdfBanner = async () => {
    try {
      const response = await fetch('/api/download-system-pdf?format=base64');
      const data = await response.json();
      if (data && data.base64) {
        const binaryString = atob(data.base64);
        const bytes = new Uint8Array(binaryString.length);
        for (let i = 0; i < binaryString.length; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: 'application/pdf' });
        const blobUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.download = 'Sistem_Teknoloji_ve_Mimari_Raporu.pdf';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
        return;
      }
    } catch (e) {
      console.error(e);
    }
    window.open('/Sistem_Teknoloji_ve_Mimari_Raporu.pdf', '_blank');
  };

  // Mock performance indicators
  const metrics = [
    { title: 'Aktif Tema Yapısı', value: 'Eximera Kurumsal', desc: '100% Çekirdek Optimize', icon: Layout, color: 'text-blue-500 bg-blue-500/10' },
    { title: 'SEO Sağlık İndeksi', value: '96 / 100', desc: 'Sitemap listesi indekslendi', icon: Globe, color: 'text-emerald-500 bg-emerald-500/10' },
    { title: 'Form Başvuruları', value: '75 Kayıt', desc: 'Geçen haftaya göre +12.4%', icon: FileCheck, color: 'text-indigo-500 bg-indigo-500/10' },
    { title: 'Tedarik Güvenliği', value: 'Sovereign SSL', desc: 'Rol Tabanlı Yetkilendirme', icon: Lock, color: 'text-amber-500 bg-amber-500/10' }
  ];

  return (
    <div className="space-y-8 select-none">
      {/* Visual Welcome Banner */}
      <div className="relative overflow-hidden p-8 rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950 border border-slate-800 text-white shadow-xl shadow-black/30">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl" />
        <div className="relative z-10 space-y-3 max-w-xl">
          <span className="text-xs font-bold text-blue-400 tracking-[0.2em] uppercase">Kurumsal Yönetim Konsolu</span>
          <h1 className="text-3xl font-extrabold tracking-tight font-sans">
            Deneyim Yönetim Paneli (WXM)
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            EXIMERA Tedarik Platformu'nun görsel çekirdeğine hoş geldiniz. Burada, formlar oluşturabilir, SEO etiketlerini yönetebilir ve tüm değişiklikleri canlı olarak izleyebilirsiniz.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={() => onQuickAction('system_pdf')}
              className="px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-all shadow-md shadow-emerald-600/20 cursor-pointer flex items-center gap-1.5"
            >
              <FileText size={14} />
              Sistem & Mimari Raporu (PDF)
            </button>
          </div>
        </div>
      </div>

      {/* System Tech & Architecture Report Banner */}
      <div className="p-6 bg-slate-900 border border-slate-700 rounded-2xl shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shrink-0 shadow-lg shadow-emerald-500/25">
            <FileText size={24} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-white tracking-wide">Sistem, Teknoloji ve Mimari Raporu</h3>
              <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full text-xs font-extrabold">
                PDF Raporu Hazır
              </span>
            </div>
            <p className="text-xs font-medium text-slate-200 mt-1">
              Tüm sistem mimarisini, React, Node.js, Express, SQLite tabanlı kalıcı veri katmanını ve klasör hiyerarşisini detaylandıran yüksek kaliteli rapor.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0 w-full md:w-auto">
          <button
            onClick={() => onQuickAction('system_pdf')}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-extrabold text-xs rounded-xl shadow-md shadow-blue-500/25 transition cursor-pointer flex items-center gap-1.5"
          >
            <FileText size={15} />
            Raporu İncele
          </button>
          <button
            onClick={handleDownloadPdfBanner}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs rounded-xl shadow-md shadow-emerald-600/25 transition cursor-pointer flex items-center gap-1.5"
          >
            <Download size={15} />
            PDF İndir
          </button>
        </div>
      </div>

      {/* Grid of Key Performance Indicators */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {metrics.map((m, i) => {
          const Icon = m.icon;
          return (
            <div
              key={i}
              className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/60 rounded-2xl shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">{m.title}</span>
                <div className={`p-2 rounded-xl ${m.color}`}>
                  <Icon size={16} />
                </div>
              </div>
              <div>
                <div className="text-2xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight font-sans">{m.value}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1">
                  <Zap size={10} className="text-emerald-500" />
                  {m.desc}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Audit Logs & Health Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Core Live Logs */}
        <div className="lg:col-span-2 p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/60 rounded-2xl shadow-sm flex flex-col h-[380px]">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800/80 mb-4 flex-shrink-0">
            <div className="flex items-center gap-2">
              <History size={16} className="text-blue-500" />
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">Güvenlik ve Değişiklik Günlüğü (Audit Log)</h2>
            </div>
            <span className="text-[10px] font-mono bg-blue-500/10 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-full font-bold uppercase">CANLI İZLEME</span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin">
            {logs.map((log) => (
              <div
                key={log.id}
                className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900 rounded-xl flex items-start gap-3.5 hover:border-slate-300 dark:hover:border-slate-800 transition-all group"
              >
                <div className={cn(
                  "p-2 rounded-lg mt-0.5 flex-shrink-0",
                  log.status === 'success' ? "bg-emerald-500/10 text-emerald-500" :
                  log.status === 'warning' ? "bg-amber-500/10 text-amber-500" : "bg-red-500/10 text-red-500"
                )}>
                  <Terminal size={14} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{log.user === 'System Admin' ? 'Sistem Yöneticisi' : log.user}</span>
                    <span className="text-[10px] font-mono text-slate-400 dark:text-slate-500 whitespace-nowrap">{log.timestamp}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {log.action.replace('Updated header layout', 'Üst bilgi şablonu güncellendi')
                              .replace('Activated Modern Tech Slate theme', 'Modern Teknolojik Slate teması etkinleştirildi')
                              .replace('Saved default corporate theme changes', 'Standart kurumsal tema ayarları kaydedildi')
                              .replace('Configured SEO metadata tags', 'SEO meta etiketleri yapılandırıldı')
                              .replace('Modified custom script parameters', 'Özel script parametreleri düzenlendi')
                              .replace('Saved general page builder configurations', 'Genel sayfa yapıcı ayarları kaydedildi')
                              .replace('Exported system configuration JSON', 'Sistem yapılandırma JSON dosyası dışa aktarıldı')
                              .replace('Constructed global contact form', 'Genel iletişim formu oluşturuldu')
                    }
                  </p>
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-slate-200/60 dark:bg-slate-850 text-slate-600 dark:text-slate-400 uppercase font-mono tracking-wider">
                      {log.module.replace('Header', 'Üst Bilgi')
                                 .replace('Theme', 'Tema')
                                 .replace('SEO', 'SEO')
                                 .replace('Scripts', 'Scriptler')
                                 .replace('Pages', 'Sayfalar')
                                 .replace('Backup', 'Yedekleme')
                                 .replace('Forms', 'Formlar')
                      }
                    </span>
                    <span className="text-[9px] font-mono text-slate-400 dark:text-slate-500">IP: {log.ipAddress}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* SEO Score & Performance Widget */}
        <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/60 rounded-2xl shadow-sm flex flex-col h-[380px]">
          <div className="pb-4 border-b border-slate-100 dark:border-slate-800/80 mb-4 flex-shrink-0">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50">Önizleme Sağlık Özeti</h2>
          </div>
          <div className="flex-1 flex flex-col justify-between">
            {/* Big Circular Dial */}
            <div className="flex flex-col items-center justify-center py-4 space-y-2">
              <div className="relative w-28 h-28 flex items-center justify-center">
                {/* SVG Dial Background */}
                <svg className="absolute w-full h-full transform -rotate-90">
                  <circle cx="56" cy="56" r="48" fill="none" stroke="#e2e8f0" strokeWidth="8" className="dark:stroke-slate-800" />
                  <circle cx="56" cy="56" r="48" fill="none" stroke="#2563eb" strokeWidth="8" strokeDasharray="301" strokeDashoffset="12" />
                </svg>
                <div className="text-center">
                  <div className="text-3xl font-extrabold text-slate-900 dark:text-slate-100 leading-none">96%</div>
                  <div className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1">GÜVENLİ</div>
                </div>
              </div>
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Harika SEO & Hız İndeksi</span>
            </div>

            {/* Checklist items */}
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span>Vite Derleyici Uyumluluğu</span>
                <span className="font-bold text-emerald-500">Geçti (100%)</span>
              </div>
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span>Schema Yapısal Veri</span>
                <span className="font-bold text-emerald-500">Aktif</span>
              </div>
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span>Görsel WebP Optimizasyonu</span>
                <span className="font-bold text-emerald-500">88% Opt</span>
              </div>
              <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                <span>Bekleyen Form İncelemesi</span>
                <span className="font-bold text-amber-500">0 Uyarı</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
