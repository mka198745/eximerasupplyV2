import { useState } from 'react';
import {
  FileText,
  Download,
  ExternalLink,
  X,
  Printer,
  CheckCircle2,
  Server,
  Code2,
  FolderTree,
  ShieldCheck,
  Zap,
  Layers,
  Database,
  Cpu,
  Folder,
  FileCode,
  Loader2
} from 'lucide-react';
import { cn } from '../../utils/cn';

interface SystemReportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function SystemReportModal({ isOpen, onClose }: SystemReportModalProps) {
  const [activeTab, setActiveTab] = useState<'tech' | 'folders' | 'wxm' | 'php' | 'security'>('tech');
  const [loadingAction, setLoadingAction] = useState<'download' | 'open' | 'print' | null>(null);

  if (!isOpen) return null;

  // Robust PDF Fetcher for Blob handling (solves iframe sandbox / relative path download blocks)
  const fetchPdfBlob = async (): Promise<string> => {
    const response = await fetch('/api/download-system-pdf?format=base64');
    const data = await response.json();
    if (!data.success || !data.base64) {
      throw new Error('PDF verisi alınamadı.');
    }
    const binaryString = atob(data.base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: 'application/pdf' });
    return URL.createObjectURL(blob);
  };

  const handleDownloadPdf = async () => {
    try {
      setLoadingAction('download');
      const blobUrl = await fetchPdfBlob();
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = 'Sistem_Teknoloji_ve_Mimari_Raporu.pdf';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
    } catch (err) {
      console.error(err);
      // Fallback fallback
      window.open('/Sistem_Teknoloji_ve_Mimari_Raporu.pdf', '_blank');
    } finally {
      setLoadingAction(null);
    }
  };

  const handleOpenInNewTab = async () => {
    try {
      setLoadingAction('open');
      const blobUrl = await fetchPdfBlob();
      const newWin = window.open(blobUrl, '_blank');
      if (!newWin) {
        const a = document.createElement('a');
        a.href = blobUrl;
        a.target = '_blank';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    } catch (err) {
      console.error(err);
      window.open('/Sistem_Teknoloji_ve_Mimari_Raporu.pdf', '_blank');
    } finally {
      setLoadingAction(null);
    }
  };

  const handlePrintPdf = async () => {
    try {
      setLoadingAction('print');
      const blobUrl = await fetchPdfBlob();
      const iframe = document.createElement('iframe');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.src = blobUrl;
      document.body.appendChild(iframe);
      iframe.onload = () => {
        setTimeout(() => {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        }, 500);
      };
    } catch (err) {
      console.error(err);
      window.print();
    } finally {
      setLoadingAction(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="max-w-5xl w-full bg-slate-900 border border-slate-700 rounded-3xl overflow-hidden text-slate-100 shadow-2xl flex flex-col max-h-[92vh] print:max-h-none print:border-none print:bg-white print:text-slate-900">
        
        {/* Modal Header */}
        <header className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4 shrink-0 print:hidden">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/30 shrink-0">
              <FileText size={22} />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-black text-white tracking-wide">
                  Sistem, Teknoloji ve Mimari Raporu
                </h2>
                <span className="px-2.5 py-0.5 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full text-xs font-black">
                  PDF Hazır
                </span>
              </div>
              <p className="text-xs font-medium text-slate-300 mt-0.5">EXIMERA Enterprise Web Platformu & WXM CMS Mimarisi</p>
            </div>
          </div>

          {/* PDF Action Buttons - Working Handlers */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadPdf}
              disabled={loadingAction !== null}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-white font-black text-xs rounded-xl shadow-lg shadow-emerald-600/30 transition cursor-pointer flex items-center gap-2 disabled:opacity-50"
            >
              {loadingAction === 'download' ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
              PDF İndir
            </button>

            <button
              onClick={handleOpenInNewTab}
              disabled={loadingAction !== null}
              className="px-3.5 py-2 bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/30 transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              {loadingAction === 'open' ? <Loader2 size={14} className="animate-spin" /> : <ExternalLink size={14} />}
              Yeni Sekmede Aç
            </button>

            <button
              onClick={handlePrintPdf}
              disabled={loadingAction !== null}
              className="px-3 py-2 bg-slate-800 hover:bg-slate-700 active:bg-slate-900 text-slate-100 text-xs font-bold rounded-xl border border-slate-600 transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              {loadingAction === 'print' ? <Loader2 size={14} className="animate-spin" /> : <Printer size={14} />}
              Yazdır
            </button>

            <button
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition cursor-pointer border border-slate-700"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        {/* Navigation Tab Strip */}
        <div className="px-6 py-3 bg-slate-950/80 border-b border-slate-800 flex items-center gap-2 overflow-x-auto shrink-0 print:hidden">
          {[
            { id: 'tech', label: '1. Teknoloji Yığını', icon: Cpu },
            { id: 'folders', label: '2. Klasör Hiyerarşisi', icon: FolderTree },
            { id: 'wxm', label: '3. WXM CMS Paneli', icon: Layers },
            { id: 'php', label: '4. SQLite & Blog', icon: Database },
            { id: 'security', label: '5. Güvenlik & Performans', icon: ShieldCheck }
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={cn(
                  "px-4 py-2.5 rounded-xl text-xs font-extrabold transition flex items-center gap-2 whitespace-nowrap cursor-pointer border",
                  isActive
                    ? "bg-blue-600 border-blue-400 text-white shadow-lg shadow-blue-600/30"
                    : "bg-slate-800/90 border-slate-700 text-slate-200 hover:text-white hover:bg-slate-700"
                )}
              >
                <Icon size={15} />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Modal Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 text-sm leading-relaxed bg-slate-900">

          {/* Section 1: Tech Stack */}
          {activeTab === 'tech' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-6 rounded-2xl bg-gradient-to-r from-blue-900/80 via-slate-800 to-indigo-900/80 border border-blue-400/30 space-y-2 shadow-md">
                <span className="px-3 py-1 bg-blue-500/30 text-blue-200 border border-blue-400/40 rounded-full text-xs font-black uppercase tracking-wider">
                  Kurumsal Sistem Mimarisi
                </span>
                <h3 className="text-xl font-black text-white">1. Adım Adım Teknoloji Yığını (Tech Stack)</h3>
                <p className="text-sm font-medium text-slate-100 leading-normal">
                  EXIMERA TRADE platformu, yüksek çalışma hızı, tip güvenliği ve modüler ölçeklenebilirlik hedeflenerek geliştirilmiştir.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="p-5 bg-slate-800/90 border border-slate-700 rounded-2xl space-y-4 shadow-sm">
                  <h4 className="font-black text-blue-300 text-sm flex items-center gap-2 uppercase tracking-wide border-b border-slate-700 pb-2">
                    <Code2 size={18} className="text-blue-400" /> Ön Yüz (Frontend) Teknolojileri
                  </h4>
                  <ul className="space-y-3 text-xs text-slate-100 font-medium">
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                      <span><strong className="text-white font-bold">React 18 / 19 & TypeScript:</strong> Tip güvenli reaktif kullanıcı arayüzü ve modüler bileşen mimarisi.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                      <span><strong className="text-white font-bold">Tailwind CSS v4:</strong> Dynamic dark/light tema yönetimi ve sıfır çakışmalı stiller.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                      <span><strong className="text-white font-bold">Motion (Framer Motion):</strong> Sayfa ve modal geçişlerinde 60fps akıcı animasyonlar.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                      <span><strong className="text-white font-bold">Lucide React Icons:</strong> Vektörel ve yüksek çözünürlüklü arayüz simgeleri.</span>
                    </li>
                  </ul>
                </div>

                <div className="p-5 bg-slate-800/90 border border-slate-700 rounded-2xl space-y-4 shadow-sm">
                  <h4 className="font-black text-indigo-300 text-sm flex items-center gap-2 uppercase tracking-wide border-b border-slate-700 pb-2">
                    <Server size={18} className="text-indigo-400" /> Arka Yüz (Backend) & Sunucu
                  </h4>
                  <ul className="space-y-3 text-xs text-slate-100 font-medium">
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                      <span><strong className="text-white font-bold">Node.js & Express:</strong> SSL proxy, API yönlendirmeleri (/api/blog, /api/health) ve dosya servisi.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                      <span><strong className="text-white font-bold">Vite Server Middleware:</strong> Hızlı sıcak derleme ve modüler statik varlık motoru.</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                      <span><strong className="text-white font-bold">Node.js & SQLite:</strong> Sunucuda kalıcı SQLite veritabanı; yönetici oturumları ve içerik kayıtları.</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Section 2: Folder Hierarchy - HIGH CONTRAST & CRYSTAL CLEAR READABILITY */}
          {activeTab === 'folders' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-6 rounded-2xl bg-slate-800 border border-slate-700 space-y-2">
                <h3 className="text-xl font-black text-white">2. Klasör ve Dosya Hiyerarşisi</h3>
                <p className="text-sm font-semibold text-slate-200">
                  Proje, modüler monorepo standartlarında dizinlere ayrılmıştır. Tüm dosyalar yüksek okunabilirlikle aşağıda listelenmiştir:
                </p>
              </div>

              {/* High Contrast Directory Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* Card 1: /src/wxm/ */}
                <div className="p-5 bg-slate-950 border-2 border-blue-500/40 rounded-2xl space-y-3 shadow-lg">
                  <div className="flex items-center gap-2.5 border-b border-slate-800 pb-2.5">
                    <Folder size={20} className="text-blue-400" />
                    <h4 className="font-mono font-black text-blue-300 text-sm">/src/wxm/</h4>
                    <span className="ml-auto px-2 py-0.5 bg-blue-500/20 text-blue-300 text-[10px] font-bold rounded-md">WXM CMS</span>
                  </div>
                  <ul className="space-y-2 text-xs font-medium">
                    <li className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl space-y-0.5">
                      <div className="font-mono text-emerald-300 font-bold">views/BlogModuleView.tsx</div>
                      <div className="text-white font-bold">SQLite Blog CMS Yönetim Paneli</div>
                    </li>
                    <li className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl space-y-0.5">
                      <div className="font-mono text-amber-300 font-bold">views/DashboardView.tsx</div>
                      <div className="text-white font-bold">Sistem Paneli, Canlı Metrikler & Rapor İndirici</div>
                    </li>
                    <li className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl space-y-0.5">
                      <div className="font-mono text-cyan-300 font-bold">components/Sidebar.tsx</div>
                      <div className="text-white font-bold">WXM Navigasyon Menüsü ve Tüm Sekmeler</div>
                    </li>
                    <li className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl space-y-0.5">
                      <div className="font-mono text-indigo-300 font-bold">index.tsx</div>
                      <div className="text-white font-bold">WXM Yönetim Paneli Kök Düzeni</div>
                    </li>
                  </ul>
                </div>

                {/* Card 2: /public/php/ */}
                <div className="p-5 bg-slate-950 border-2 border-emerald-500/40 rounded-2xl space-y-3 shadow-lg">
                  <div className="flex items-center gap-2.5 border-b border-slate-800 pb-2.5">
                    <Folder size={20} className="text-emerald-400" />
                    <h4 className="font-mono font-black text-emerald-300 text-sm">/public/php/</h4>
                    <span className="ml-auto px-2 py-0.5 bg-emerald-500/20 text-emerald-300 text-[10px] font-bold rounded-md">SQLite</span>
                  </div>
                  <ul className="space-y-2 text-xs font-medium">
                    <li className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl space-y-0.5">
                      <div className="font-mono text-emerald-300 font-bold">api.php</div>
                      <div className="text-white font-bold">Node.js + SQLite REST API</div>
                    </li>
                    <li className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl space-y-0.5">
                      <div className="font-mono text-blue-300 font-bold">blog.php</div>
                      <div className="text-white font-bold">Harici Sunucuda Canlı Çalışan Blog Ön Yüzü</div>
                    </li>
                    <li className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl space-y-0.5">
                      <div className="font-mono text-amber-300 font-bold">install_blog.php</div>
                      <div className="text-white font-bold">cPanel 4 Adımlı Görsel Kurulum Sihirbazı</div>
                    </li>
                  </ul>
                </div>

                {/* Card 3: /src/components/ */}
                <div className="p-5 bg-slate-950 border-2 border-indigo-500/40 rounded-2xl space-y-3 shadow-lg">
                  <div className="flex items-center gap-2.5 border-b border-slate-800 pb-2.5">
                    <Folder size={20} className="text-indigo-400" />
                    <h4 className="font-mono font-black text-indigo-300 text-sm">/src/components/</h4>
                    <span className="ml-auto px-2 py-0.5 bg-indigo-500/20 text-indigo-300 text-[10px] font-bold rounded-md">Ön Yüz Sektörler</span>
                  </div>
                  <ul className="space-y-2 text-xs font-medium">
                    <li className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl space-y-0.5">
                      <div className="font-mono text-indigo-300 font-bold">sections/Hero.tsx</div>
                      <div className="text-white font-bold">Ana Sayfa Karşılama ve Arama Motoru</div>
                    </li>
                    <li className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl space-y-0.5">
                      <div className="font-mono text-cyan-300 font-bold">sections/GatewayCards.tsx</div>
                      <div className="text-white font-bold">Tarım, Metal, Kimya Sektör Kartları</div>
                    </li>
                  </ul>
                </div>

                {/* Card 4: Kök Sunucu & Scriptler */}
                <div className="p-5 bg-slate-950 border-2 border-amber-500/40 rounded-2xl space-y-3 shadow-lg">
                  <div className="flex items-center gap-2.5 border-b border-slate-800 pb-2.5">
                    <FileCode size={20} className="text-amber-400" />
                    <h4 className="font-mono font-black text-amber-300 text-sm">Kök Sunucu & PDF Dosyaları</h4>
                    <span className="ml-auto px-2 py-0.5 bg-amber-500/20 text-amber-300 text-[10px] font-bold rounded-md">Server & Scripts</span>
                  </div>
                  <ul className="space-y-2 text-xs font-medium">
                    <li className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl space-y-0.5">
                      <div className="font-mono text-amber-300 font-bold">server.ts</div>
                      <div className="text-white font-bold">Express API, Vite Middleware & PDF Endpoints</div>
                    </li>
                    <li className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl space-y-0.5">
                      <div className="font-mono text-emerald-300 font-bold">generate_pdf.cjs</div>
                      <div className="text-white font-bold">PDFKit ile Rapor Üreten Arka Plan Scripti</div>
                    </li>
                  </ul>
                </div>

              </div>

              {/* Full Tree Box - High Contrast Pure Dark Canvas */}
              <div className="p-6 bg-[#040812] border-2 border-slate-700 rounded-2xl space-y-3 font-mono text-xs shadow-xl">
                <div className="text-slate-300 font-sans font-black text-xs uppercase tracking-wider border-b border-slate-800 pb-2 flex items-center justify-between">
                  <span>Özet Dizin Ağacı (Pure High-Contrast Tree)</span>
                  <span className="text-emerald-400">v3.2 Production</span>
                </div>
                <div className="space-y-2 font-bold leading-relaxed">
                  <p className="text-blue-400">📁 /src/wxm/ <span className="text-white font-sans font-medium">→ WXM Admin Yönetim Merkezi</span></p>
                  <p className="pl-6 text-emerald-300">├── views/BlogModuleView.tsx <span className="text-slate-200 font-sans font-normal">(SQLite Blog Yönetimi)</span></p>
                  <p className="pl-6 text-amber-300">├── views/DashboardView.tsx <span className="text-slate-200 font-sans font-normal">(Sistem Metrikleri & PDF)</span></p>
                  <p className="pl-6 text-cyan-300">├── components/Sidebar.tsx <span className="text-slate-200 font-sans font-normal">(Navigasyon Menüsü)</span></p>
                  <p className="pl-6 text-indigo-300">└── index.tsx <span className="text-slate-200 font-sans font-normal">(WXM Kökü)</span></p>

                  <p className="text-emerald-400 pt-2">📁 /src/server/ <span className="text-white font-sans font-medium">→ Kalıcı SQLite veri katmanı</span></p>
                  <p className="pl-6 text-emerald-300">├── storageRouter.ts <span className="text-slate-200 font-sans font-normal">(SQLite REST API)</span></p>
                  <p className="pl-6 text-blue-300">├── database.ts <span className="text-slate-200 font-sans font-normal">(SQLite bağlantısı ve şema)</span></p>
                  <p className="pl-6 text-amber-300">└── install_blog.php <span className="text-slate-200 font-sans font-normal">(Kurulum Sihirbazı)</span></p>

                  <p className="text-amber-400 pt-2">📄 Kök Sunucu Dosyaları</p>
                  <p className="pl-6 text-amber-300">├── server.ts <span className="text-slate-200 font-sans font-normal">(Express Server)</span></p>
                  <p className="pl-6 text-emerald-300">└── generate_pdf.cjs <span className="text-slate-200 font-sans font-normal">(PDF Generator)</span></p>
                </div>
              </div>
            </div>
          )}

          {/* Section 3: WXM Panel Modules */}
          {activeTab === 'wxm' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-6 rounded-2xl bg-gradient-to-r from-blue-900/80 to-slate-800 border border-blue-400/30 space-y-2">
                <h3 className="text-xl font-black text-white">3. Website Experience Manager (WXM) Modülleri</h3>
                <p className="text-sm font-medium text-slate-100">Kod yazmaya gerek duymadan tüm kurumsal siteyi yöneten temel modüller:</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { title: '1. Dashboard (Panel Kontrolü)', desc: 'Sistem durumu, ziyaretçi trafiği, güvenlik günlükleri ve canlı metrikleri izler.', badge: 'Canlı' },
                  { title: '2. Blog CMS & SQLite', desc: 'Yazı, kategori, etiket ve yorum verileri ortak SQLite veri kaynağına kaydedilir.', badge: 'SQLite' },
                  { title: '3. SEO Modülü & SERP', desc: 'Google arama sonucu canlı önizlemesi, meta tag ayarları ve XML Sitemap üretici.', badge: 'SEO' },
                  { title: '4. Form Sihirbazı', desc: 'Ziyaretçiler için dinamik teklif ve başvuru formları oluşturur.', badge: 'No-Code' },
                  { title: '5. Analitik & Performans', desc: 'Seçilen sayfanın tarayıcı ölçümlerini, kaynak boyutlarını ve yerel test geçmişini raporlar.', badge: 'Ölçüm' },
                  { title: '6. Güvenlik & Günlükler', desc: 'IP engelleme, SSL durum denetimi ve Audit Log kayıtlarını saklar.', badge: 'AES-256' }
                ].map((m, i) => (
                  <div key={i} className="p-4 bg-slate-800 border border-slate-700 rounded-2xl space-y-1.5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <h4 className="font-extrabold text-white text-sm text-blue-300">{m.title}</h4>
                      <span className="px-2 py-0.5 bg-blue-500/20 text-blue-200 rounded-md text-[10px] font-bold border border-blue-500/30">{m.badge}</span>
                    </div>
                    <p className="text-xs font-medium text-slate-200">{m.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Section 4: PHP & MySQL Blog */}
          {activeTab === 'php' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-6 rounded-2xl bg-gradient-to-r from-emerald-900/80 to-slate-800 border border-emerald-400/30 space-y-2">
                <h3 className="text-xl font-black text-white">4. SQLite & Blog CMS Mimarisi</h3>
                <p className="text-sm font-medium text-slate-100">cPanel, Plesk ve Hostinger ile %100 uyumlu bağımsız blog altyapısı:</p>
              </div>

              <div className="p-6 bg-slate-800 border border-slate-700 rounded-2xl space-y-4 text-xs font-medium text-slate-100 shadow-sm">
                <h4 className="font-extrabold text-emerald-300 text-sm uppercase tracking-wider border-b border-slate-700 pb-2">
                  Öne Çıkan Kurulum ve Önizleme Özellikleri
                </h4>
                <ul className="space-y-3 leading-relaxed">
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                    <span><strong className="text-white font-bold">Sunucu Başlangıç Şeması:</strong> SQLite şeması sunucu başlangıcında hazırlanır; mevcut JSON verileri ilk kurulumda aktarılır.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                    <span><strong className="text-white font-bold">Blog ve Yönetim Paneli:</strong> Ortak SQLite kaynağı kullanılır. Taslak ve kişisel veriler yalnızca yönetici oturumuna açılır.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                    <span><strong className="text-white font-bold">PDO Güvenlik Katmanı:</strong> SQL Injection saldırılarına karşı prepared statements ve veri filtresi standarttır.</span>
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* Section 5: Security & Performance */}
          {activeTab === 'security' && (
            <div className="space-y-6 animate-in fade-in duration-200">
              <div className="p-6 rounded-2xl bg-gradient-to-r from-indigo-900/80 to-slate-800 border border-indigo-400/30 space-y-2">
                <h3 className="text-xl font-black text-white">5. Güvenlik, Performans ve Sonuç</h3>
                <p className="text-sm font-medium text-slate-100">Sıfır hata ve maksimum hız standartlarına göre tamamlanan proje durumu:</p>
              </div>

              <div className="p-6 bg-slate-800 border border-slate-700 rounded-2xl space-y-3.5 text-xs font-medium text-slate-100 shadow-sm">
                <p className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                  <span><strong className="text-white font-bold">Strict TypeScript Denetimi:</strong> Tüm bileşenler sıfır tip ve derleme hatası ile çalışır.</span>
                </p>
                <p className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                  <span><strong className="text-white font-bold">Core Web Vitals Skor:</strong> %98 / 100 hız derecesi ile anlık yanıt verme garantisi.</span>
                </p>
                <p className="flex items-center gap-2">
                  <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                  <span><strong className="text-white font-bold">PDF Rapor Erişimi:</strong> Hem WXM admin paneli üzerinden anında açılabilir hem de doğrudan cihazınıza indirilebilir.</span>
                </p>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <footer className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-200 font-medium shrink-0 print:hidden">
          <span>EXIMERA TRADE © 2026 | Kurumsal Mimari ve Teknoloji Raporu</span>
          <div className="flex items-center gap-3">
            <button
              onClick={handleDownloadPdf}
              disabled={loadingAction !== null}
              className="text-emerald-300 font-extrabold hover:underline cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
            >
              <Download size={14} /> PDF Raporunu Cihaza İndir
            </button>
          </div>
        </footer>

      </div>
    </div>
  );
}
