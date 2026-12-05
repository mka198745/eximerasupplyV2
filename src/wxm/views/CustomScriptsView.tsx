import { useState } from 'react';
import { AnalyticsConfig } from '../types';
import {
  Code,
  CheckCircle,
  Eye,
  Sliders,
  Settings2,
  Lock,
  Sparkles
} from 'lucide-react';

interface CustomScriptsViewProps {
  analytics: AnalyticsConfig;
  onUpdateAnalytics: (analytics: Partial<AnalyticsConfig>) => void;
}

export function CustomScriptsView({ analytics, onUpdateAnalytics }: CustomScriptsViewProps) {
  const [activeTab, setActiveTab] = useState<'analytics' | 'css' | 'js'>('analytics');

  return (
    <div className="space-y-8 select-none">
      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight font-sans">
            Kod Enjeksiyonu ve Özel Kontroller
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Arama motoru takip kodlarını, özel CSS stil tanımlarını veya özel JS fonksiyonlarını güvenle entegre edin.
          </p>
        </div>

        {/* Tab Control */}
        <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200/50 dark:border-slate-800/80">
          <button
            onClick={() => setActiveTab('analytics')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${activeTab === 'analytics' ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500'}`}
          >
            Takip Kodları
          </button>
          <button
            onClick={() => setActiveTab('css')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${activeTab === 'css' ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500'}`}
          >
            Özel CSS Stilleri
          </button>
          <button
            onClick={() => setActiveTab('js')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${activeTab === 'js' ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500'}`}
          >
            Özel JS Fonksiyonları
          </button>
        </div>
      </div>

      {activeTab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Tracking pixels left */}
          <div className="lg:col-span-2 p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/60 rounded-2xl shadow-sm space-y-6">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
              <Settings2 size={16} className="text-blue-500" />
              Kurumsal Analitik ve Piksel Kurulumu
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Google Analytics (GA4) ID</label>
                <input
                  type="text"
                  placeholder="G-XXXXXXXXXX"
                  value={analytics.googleAnalyticsId}
                  onChange={(e) => onUpdateAnalytics({ googleAnalyticsId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl outline-none font-mono text-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Google Tag Manager (GTM) Kodu</label>
                <input
                  type="text"
                  placeholder="GTM-XXXXXX"
                  value={analytics.googleTagManagerId}
                  onChange={(e) => onUpdateAnalytics({ googleTagManagerId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl outline-none font-mono text-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">LinkedIn Tag ID</label>
                <input
                  type="text"
                  placeholder="LI-XXXXXXXX"
                  value={analytics.linkedinPixelId}
                  onChange={(e) => onUpdateAnalytics({ linkedinPixelId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl outline-none font-mono text-slate-800 dark:text-slate-200"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500">Meta Pixel Takip Kimliği</label>
                <input
                  type="text"
                  placeholder="PX-XXXXXXXX"
                  value={analytics.metaPixelId}
                  onChange={(e) => onUpdateAnalytics({ metaPixelId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl outline-none font-mono text-slate-800 dark:text-slate-200"
                />
              </div>
            </div>
          </div>

          {/* GDPR Cookies Widget preview */}
          <div className="p-6 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl flex flex-col justify-between space-y-6 h-full">
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-mono">Çerez Politikası Uyumluluğu (GDPR / KVKK)</span>
              <p className="text-xs text-slate-500 leading-relaxed font-sans">KVKK ve GDPR uyumluluğu için çerez onay bildirimini aktif edin.</p>
            </div>

            <div className="p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-xl flex items-center justify-between gap-3 shadow-sm text-xs">
              <div className="space-y-0.5">
                <span className="font-bold text-slate-800 dark:text-slate-200">Çerez Banner'ını Göster</span>
                <span className="text-[9px] text-slate-400 block leading-none">Sayfa altında onay penceresi gösterilir.</span>
              </div>
              <input
                type="checkbox"
                checked={analytics.gdprCookieConsent}
                onChange={(e) => onUpdateAnalytics({ gdprCookieConsent: e.target.checked })}
                className="w-4 h-4 text-blue-600 rounded border-slate-300 outline-none cursor-pointer"
              />
            </div>

            <div className="text-[10px] text-slate-400 leading-relaxed font-mono p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-xl">
              Çerez Sözleşmesi Bağlantısı: <span className="text-blue-500 font-bold">{analytics.cookiePolicyUrl}</span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'css' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono">Genel Stil Ezme Dosyası (Global CSS)</span>
            <span className="text-[10px] font-mono text-slate-400">Doğrudan sayfa başlığına (header) entegre edilerek yüklenir</span>
          </div>
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-850">
            <div className="flex items-center gap-1.5 pb-2.5 text-slate-400 text-xs font-mono select-none">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
              <span className="ml-2">ozel-stiller.css</span>
            </div>
            <textarea
              rows={12}
              value={analytics.customCss}
              onChange={(e) => onUpdateAnalytics({ customCss: e.target.value })}
              className="w-full text-xs font-mono bg-transparent text-emerald-400 outline-none border-0 leading-relaxed resize-y scrollbar-thin"
              style={{ minHeight: '220px' }}
            />
          </div>
        </div>
      )}

      {activeTab === 'js' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-widest font-mono">Özel JavaScript Kontrol Kodları</span>
            <span className="text-[10px] font-mono text-slate-400">Sayfa yüklendiğinde arka planda güvenle çalıştırılır</span>
          </div>
          <div className="bg-slate-950 p-4 rounded-2xl border border-slate-850">
            <div className="flex items-center gap-1.5 pb-2.5 text-slate-400 text-xs font-mono select-none">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
              <span className="ml-2">ozel-fonksiyonlar.js</span>
            </div>
            <textarea
              rows={12}
              value={analytics.customJs}
              onChange={(e) => onUpdateAnalytics({ customJs: e.target.value })}
              className="w-full text-xs font-mono bg-transparent text-sky-400 outline-none border-0 leading-relaxed resize-y scrollbar-thin"
              style={{ minHeight: '220px' }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
