import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';
import { databaseUser } from '../../utils/databaseState';
import {
  Bell,
  CheckCircle,
  Clock,
  Eye,
  RefreshCw,
  Search,
  User,
  ExternalLink,
  FileText
} from 'lucide-react';

interface TopBarProps {
  onPreviewToggle: () => void;
  isSaving: boolean;
  onManualSave: () => void;
  onOpenProfile: () => void;
}

export function TopBar({ onPreviewToggle, isSaving, onManualSave, onOpenProfile }: TopBarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const admin=databaseUser();

  const handleOpenPdfTopBar = async () => {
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
        const newWin = window.open(blobUrl, '_blank');
        if (!newWin) {
          const a = document.createElement('a');
          a.href = blobUrl;
          a.target = '_blank';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }
        return;
      }
    } catch (e) {
      console.error(e);
    }
    window.open('/Sistem_Teknoloji_ve_Mimari_Raporu.pdf', '_blank');
  };

  return (
    <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md flex items-center justify-between px-8 select-none flex-shrink-0 z-10">
      {/* Search Bar / Fast Navigate */}
      <div className="flex items-center gap-4 flex-1 max-w-md">
        <div className="relative w-full">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            placeholder="Bileşenleri, şablonları, SEO denetimlerini arayın..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 text-sm bg-slate-100 dark:bg-slate-900 border border-transparent hover:border-slate-300 dark:hover:border-slate-800 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-950 rounded-xl outline-none transition-all text-slate-800 dark:text-slate-200"
          />
        </div>
      </div>

      {/* Right Side Info & Utility */}
      <div className="flex items-center gap-6">
        {/* Save Indicators */}
        <div className="flex items-center gap-2">
          {isSaving ? (
            <span className="flex items-center gap-1.5 text-xs text-blue-500 font-medium">
              <RefreshCw size={12} className="animate-spin" />
              Değişiklikler kaydediliyor...
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-xs text-emerald-500 font-medium font-mono">
              <CheckCircle size={12} />
              SQLITE VERİ KAYNAĞI
            </span>
          )}
          <button
            onClick={onManualSave}
            disabled={isSaving}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
          >
            Ayarları Kaydet
          </button>
        </div>

        {/* Live Staging preview */}
        <button
          onClick={onPreviewToggle}
          className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg text-white bg-blue-600 hover:bg-blue-500 shadow-md shadow-blue-500/20 active:scale-95 transition-all cursor-pointer"
        >
          <Eye size={12} />
          Görsel Önizleme / Cihazlar
        </button>

        {/* PDF Report Quick Link */}
        <button
          onClick={handleOpenPdfTopBar}
          className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-lg text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 transition-all cursor-pointer"
          title="Sistem, Teknoloji ve Mimari Raporu PDF"
        >
          <FileText size={12} />
          <span>PDF Raporu</span>
        </button>

        {/* Audit Clock (UTC) */}
        <div className="hidden lg:flex items-center gap-1.5 text-slate-400 dark:text-slate-500 text-xs font-mono font-medium">
          <Clock size={12} />
          <span>05:15 UTC</span>
        </div>

        {/* Separator */}
        <span className="h-5 w-[1px] bg-slate-200 dark:bg-slate-800" />

        {/* Profile */}
        <button
          type="button"
          onClick={onOpenProfile}
          className="flex items-center gap-3 rounded-xl pl-2 pr-1 py-1 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-[0.98] transition-all cursor-pointer"
          title="Admin profilini görüntüle"
        >
          <div className="flex flex-col text-right">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-50">Yönetici</span>
            <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono break-all">{admin?.username || 'admin'}</span>
          </div>
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold shadow-lg shadow-indigo-500/10 border border-indigo-400/20">
            {(admin?.username || 'AD').slice(0,2).toUpperCase()}
          </div>
          <ChevronDown size={15} className="text-slate-400" />
        </button>
      </div>
    </header>
  );
}
