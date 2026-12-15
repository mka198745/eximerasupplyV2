import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../utils/cn';
import { databaseUser } from '../../utils/databaseState';
import {
  Clock,
  Search
} from 'lucide-react';

/**
 * v34 — Üst header sadeleştirildi: "SQLITE VERİ KAYNAĞI" göstergesi,
 * "Ayarları Kaydet", "Görsel Önizleme / Cihazlar" ve "PDF Raporu" kaldırıldı.
 * Kaydetme arka planda otomatik yürür (startDatabaseSync + çıkışta flush).
 * Kalan: arama, UTC saat, ayraç, profil.
 */
interface TopBarProps {
  onOpenProfile: () => void;
}

export function TopBar({ onOpenProfile }: TopBarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const admin=databaseUser();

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
        {/* Audit Clock (UTC) */}
        <div className="hidden lg:flex items-center gap-1.5 text-slate-400 dark:text-slate-500 text-xs font-mono font-medium">
          <Clock size={12} />
          <span>05:15 UTC</span>
        </div>

        {/* Separator */}
        <span className={cn("h-5 w-[1px] bg-slate-200 dark:bg-slate-800")} />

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
