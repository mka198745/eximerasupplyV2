import React, { useState, useRef, useEffect } from 'react';
import { Search, LayoutGrid, ChevronDown, Check, X, FolderTree, Tag, Sparkles } from 'lucide-react';
import { cn } from '../../utils/cn';
import { BlogCategory } from '../../wxm/types';
import { categoryColors } from './categoryColors';

export interface BlogHeaderProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  categories: BlogCategory[];
  categoriesList?: string[];
  totalPostsCount: number;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  t: (text: string) => string;
}

export function BlogHeader({
  searchQuery,
  onSearchChange,
  categories,
  categoriesList,
  totalPostsCount,
  selectedCategory,
  onSelectCategory,
  t,
}: BlogHeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click or escape key
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
      }
    };
    if (dropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [dropdownOpen]);

  // Selected category object
  const activeCategoryObj = categories.find((c) => c.name === selectedCategory);

  return (
    <div className="mt-6 mb-10 space-y-3 relative z-30">
      {/* Primary Navigation Bar */}
      <div className="relative bg-white p-3 sm:p-3.5 md:p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 lg:gap-4">
        
        {/* Left Section: Arama Çubuğu */}
        <div className="relative w-full lg:w-80 shrink-0">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder={t('Makale, konu veya etiket ara...')}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-9 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-100 transition"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer p-0.5 rounded-full hover:bg-slate-200 transition"
              title={t('Aramayı Temizle')}
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Right Section: "Tüm Kategoriler" Butonu & Yatay Kategori Hapları */}
        <div className="flex items-center gap-2.5 flex-1 justify-start lg:justify-end min-w-0">
          
          {/* ========================================================= */}
          {/* 1. "TÜM KATEGORİLER" AÇILIR MENÜ BUTONU (DROPDOWN ANCHOR) */}
          {/* Blog ayarlarında eklenen yeni kategoriler burada listelenir */}
          {/* ========================================================= */}
          <div className="relative shrink-0" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setDropdownOpen((prev) => !prev)}
              className={cn(
                "inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer border shadow-xs select-none",
                dropdownOpen
                  ? "bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/20"
                  : selectedCategory === 'all'
                    ? "bg-slate-900 text-white border-slate-900 hover:bg-slate-800"
                    : "bg-white hover:bg-slate-50 text-slate-800 border-slate-200 hover:border-slate-300"
              )}
              title={t('Tüm Kategorileri Listele')}
            >
              <LayoutGrid size={16} className={dropdownOpen || selectedCategory === 'all' ? "text-white" : "text-blue-600"} />
              <span>{t('Tüm Kategoriler')}</span>
              
              {/* Toplam Kategori Sayısı Rozeti */}
              <span className={cn(
                "px-1.5 py-0.5 rounded-md text-[11px] font-mono font-bold leading-none",
                dropdownOpen || selectedCategory === 'all'
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-slate-600 border border-slate-200"
              )}>
                {categories.length}
              </span>

              <ChevronDown size={14} className={cn("transition-transform duration-200", dropdownOpen ? "rotate-180" : "")} />
            </button>

            {/* "Tüm Kategoriler" Açılır Menüsü */}
            {dropdownOpen && (
              <div className="absolute left-0 lg:left-auto lg:right-0 top-full mt-2 w-[calc(100vw-3rem)] max-w-sm sm:w-96 bg-white rounded-2xl border border-slate-200 shadow-2xl p-3 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                
                {/* Menü Başlığı */}
                <div className="flex items-center justify-between px-3 py-2 border-b border-slate-100 mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-500">
                    <FolderTree size={14} className="text-blue-600" />
                    <span>{t('Kategoriler & Konu Başlıkları')}</span>
                  </div>
                  <span className="text-[11px] font-bold font-mono px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                    {categories.length} Kategori
                  </span>
                </div>

                {/* "Tüm Makaleler" Seçeneği */}
                <button
                  type="button"
                  onClick={() => {
                    onSelectCategory('all');
                    setDropdownOpen(false);
                  }}
                  className={cn(
                    "w-full flex items-center justify-between p-2.5 rounded-xl text-xs sm:text-sm font-bold transition text-left cursor-pointer mb-1",
                    selectedCategory === 'all'
                      ? "bg-blue-600 text-white shadow-sm shadow-blue-600/20"
                      : "bg-slate-50 hover:bg-blue-50 text-slate-800 hover:text-blue-700"
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <span className={cn(
                      "w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0",
                      selectedCategory === 'all' ? "bg-white/20 text-white" : "bg-white border border-slate-200 text-slate-700 shadow-2xs"
                    )}>
                      📚
                    </span>
                    <div>
                      <div className="leading-tight">{t('Tüm Makaleler')}</div>
                      <div className={cn("text-[11px] font-normal", selectedCategory === 'all' ? "text-blue-100" : "text-slate-500")}>
                        {t('Tüm kategorilerdeki yayınlar')}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      "text-[11px] px-2 py-0.5 rounded-md font-mono font-bold",
                      selectedCategory === 'all' ? "bg-white/20 text-white" : "bg-white text-slate-600 border border-slate-200"
                    )}>
                      {totalPostsCount}
                    </span>
                    {selectedCategory === 'all' && <Check size={16} className="text-white" />}
                  </div>
                </button>

                {/* Kategori Listesi (Blog Ayarlarından Eklenenler Dahil) */}
                <div className="max-h-80 overflow-y-auto space-y-1 pr-1 scrollbar-thin">
                  {categories.map((cat) => {
                    const isSelected = selectedCategory === cat.name;
                    const badgeColor = categoryColors[cat.name] || 'text-slate-700 bg-slate-50 border-slate-200';

                    return (
                      <button
                        key={cat.id || cat.slug || cat.name}
                        type="button"
                        onClick={() => {
                          onSelectCategory(cat.name);
                          setDropdownOpen(false);
                        }}
                        className={cn(
                          "w-full flex items-center justify-between p-2.5 rounded-xl text-xs sm:text-sm font-semibold transition text-left cursor-pointer group",
                          isSelected
                            ? "bg-blue-50 text-blue-700 border border-blue-200 shadow-2xs"
                            : "hover:bg-slate-50 text-slate-800"
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 pr-2">
                          <span className="w-7 h-7 rounded-lg bg-slate-100 group-hover:bg-white border border-slate-200/80 flex items-center justify-center text-sm shrink-0">
                            {cat.icon || '📁'}
                          </span>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 group-hover:text-blue-700 truncate flex items-center gap-1.5">
                              <span>{cat.name}</span>
                            </div>
                            {cat.description && (
                              <div className="text-[11px] text-slate-400 group-hover:text-slate-500 truncate max-w-[200px]">
                                {cat.description}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span className={cn(
                            "text-[11px] px-2 py-0.5 rounded-md font-mono font-bold",
                            isSelected
                              ? "bg-blue-600 text-white"
                              : "bg-slate-100 text-slate-600 border border-slate-200"
                          )}>
                            {cat.postCount}
                          </span>
                          {isSelected && <Check size={15} className="text-blue-600" />}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Alt Bilgi */}
                <div className="mt-2 pt-2 border-t border-slate-100 text-center">
                  <span className="text-[10px] text-slate-400">
                    {t('Kategori listesi Blog Ayarlarından otomatik güncellenir.')}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Dikey Ayırıcı Çizgi */}
          <div className="h-6 w-px bg-slate-200 shrink-0 hidden sm:block" />

          {/* ========================================================= */}
          {/* 2. YATAY KATEGORİ HAPLARI (HIZLI FİLTRELEME BAR-SCROLL)   */}
          {/* Blog ayarlarından gelen tüm kategoriler yatayda sıralanır */}
          {/* ========================================================= */}
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none min-w-0">
            
            {/* "Tümü" Hapı */}
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className={cn(
                'px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-200 cursor-pointer shrink-0 border shadow-2xs',
                selectedCategory === 'all'
                  ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-500/25'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900 border-slate-200/70'
              )}
            >
              {t('Tüm Konular')}
            </button>

            {/* Ayarlardan Gelen Her Kategori için Hap */}
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.name;
              return (
                <button
                  key={cat.id || cat.slug || cat.name}
                  type="button"
                  onClick={() => onSelectCategory(cat.name)}
                  className={cn(
                    'px-3 sm:px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all duration-200 cursor-pointer shrink-0 border shadow-2xs flex items-center gap-1.5',
                    isSelected
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-500/25'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900 border-slate-200/70'
                  )}
                >
                  {cat.icon && <span className="text-xs">{cat.icon}</span>}
                  <span>{cat.name}</span>
                  {cat.postCount > 0 && (
                    <span className={cn(
                      "text-[10px] font-mono px-1.5 py-0.2 rounded-md",
                      isSelected ? "bg-white/25 text-white" : "bg-white text-slate-500 border border-slate-200/80"
                    )}>
                      {cat.postCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

        </div>
      </div>

      {/* Aktif Filtre Bilgi Çubuğu (Kategori seçildiğinde kullanıcıya bildirim ve sıfırlama) */}
      {selectedCategory !== 'all' && (
        <div className="flex items-center justify-between bg-blue-50/80 border border-blue-200/80 px-4 py-2 rounded-xl text-xs text-blue-900 animate-in fade-in duration-200">
          <div className="flex items-center gap-2">
            <span className="font-bold">{t('Aktif Kategori:')}</span>
            <span className="px-2.5 py-0.5 rounded-md bg-blue-600 text-white font-bold text-xs shadow-2xs">
              {activeCategoryObj?.icon ? `${activeCategoryObj.icon} ` : ''}{selectedCategory}
            </span>
            {activeCategoryObj?.description && (
              <span className="hidden md:inline text-blue-700/80 text-[11px] truncate max-w-md">
                — {activeCategoryObj.description}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => onSelectCategory('all')}
            className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-950 bg-white hover:bg-blue-100/50 px-2.5 py-1 rounded-lg border border-blue-200 transition cursor-pointer"
          >
            <X size={12} />
            <span>{t('Filtreyi Kaldır')}</span>
          </button>
        </div>
      )}
    </div>
  );
}
