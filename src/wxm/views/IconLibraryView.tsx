import React, { useState, useMemo } from 'react';
import { cn } from '../../utils/cn';
import { IconEmojiItem, IconEmojiCategory, ProductSubmenuItem } from '../types';
import { ICON_LIBRARY_CATEGORIES, DEFAULT_ICON_LIBRARY } from '../data/defaultIconLibrary';
import {
  Smile,
  Plus,
  Search,
  Filter,
  Copy,
  Check,
  Trash2,
  Edit3,
  RotateCcw,
  Boxes,
  ExternalLink,
  Tag,
  Sparkles,
  Layers,
  ArrowRight,
  X,
  Sliders,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

interface IconLibraryViewProps {
  iconLibrary: IconEmojiItem[];
  onUpdateIconLibrary: (items: IconEmojiItem[]) => void;
  productSubmenuItems: ProductSubmenuItem[];
  onUpdateProductSubmenuItems: (items: ProductSubmenuItem[]) => void;
  onNavigateToProductSubmenu: () => void;
  onAddAuditLog: (action: string, module: string, status?: 'success' | 'warning' | 'error') => void;
}

export function IconLibraryView({
  iconLibrary,
  onUpdateIconLibrary,
  productSubmenuItems,
  onUpdateProductSubmenuItems,
  onNavigateToProductSubmenu,
  onAddAuditLog,
}: IconLibraryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<IconEmojiCategory>('all');
  const [onlyUsedInSubmenu, setOnlyUsedInSubmenu] = useState(false);
  
  // Toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Modal States
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<IconEmojiItem | null>(null);
  const [assigningItem, setAssigningItem] = useState<IconEmojiItem | null>(null);
  const [deleteConfirmItem, setDeleteConfirmItem] = useState<IconEmojiItem | null>(null);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);

  // Form states for Add/Edit
  const [formSymbol, setFormSymbol] = useState('📦');
  const [formName, setFormName] = useState('');
  const [formNameEn, setFormNameEn] = useState('');
  const [formCategory, setFormCategory] = useState<IconEmojiCategory>('products_sectors');
  const [formKeywords, setFormKeywords] = useState('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Check if an icon is currently used in Product Submenu items
  const getSubmenuUsage = (symbol: string) => {
    return productSubmenuItems.filter((item) => item.icon === symbol);
  };

  // Filtered Icons
  const filteredIcons = useMemo(() => {
    return iconLibrary.filter((item) => {
      // Category filter
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }

      // Submenu usage filter
      if (onlyUsedInSubmenu) {
        const usage = getSubmenuUsage(item.symbol);
        if (usage.length === 0) return false;
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const inName = item.name.toLowerCase().includes(q);
        const inNameEn = item.nameEn ? item.nameEn.toLowerCase().includes(q) : false;
        const inSymbol = item.symbol.includes(q);
        const inKeywords = item.keywords?.some((k) => k.toLowerCase().includes(q)) ?? false;
        const inCategory = item.categoryName.toLowerCase().includes(q);
        return inName || inNameEn || inSymbol || inKeywords || inCategory;
      }

      return true;
    });
  }, [iconLibrary, selectedCategory, onlyUsedInSubmenu, searchQuery, productSubmenuItems]);

  // Handle Copy Symbol to Clipboard
  const handleCopySymbol = (item: IconEmojiItem) => {
    navigator.clipboard.writeText(item.symbol);
    setCopiedId(item.id);
    showToast(`"${item.symbol}" simgesi panoya kopyalandı.`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Open Add Modal
  const handleOpenAddModal = () => {
    setEditingItem(null);
    setFormSymbol('✨');
    setFormName('');
    setFormNameEn('');
    setFormCategory('products_sectors');
    setFormKeywords('');
    setIsAddModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (item: IconEmojiItem) => {
    setEditingItem(item);
    setFormSymbol(item.symbol);
    setFormName(item.name);
    setFormNameEn(item.nameEn || '');
    setFormCategory(item.category);
    setFormKeywords(item.keywords ? item.keywords.join(', ') : '');
    setIsAddModalOpen(true);
  };

  // Save Icon (Create or Update)
  const handleSaveIcon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formSymbol.trim() || !formName.trim()) {
      showToast('Lütfen ikon sembolü ve adını eksiksiz giriniz.');
      return;
    }

    const catObj = ICON_LIBRARY_CATEGORIES.find((c) => c.id === formCategory);
    const keywordsArray = formKeywords
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);

    if (editingItem) {
      // Update
      const updatedList = iconLibrary.map((item) => {
        if (item.id === editingItem.id) {
          return {
            ...item,
            symbol: formSymbol.trim(),
            name: formName.trim(),
            nameEn: formNameEn.trim() || undefined,
            category: formCategory,
            categoryName: catObj ? catObj.label : 'Özel Eklenenler',
            keywords: keywordsArray,
          };
        }
        return item;
      });

      onUpdateIconLibrary(updatedList);
      onAddAuditLog(`İkon güncellendi: ${formName.trim()}`, 'İkon & Emoji Kütüphanesi');
      showToast(`"${formName.trim()}" ikonu başarıyla güncellendi.`);
    } else {
      // Create new
      const newItem: IconEmojiItem = {
        id: `custom-ico-${Date.now()}`,
        symbol: formSymbol.trim(),
        name: formName.trim(),
        nameEn: formNameEn.trim() || undefined,
        category: formCategory,
        categoryName: catObj ? catObj.label : 'Özel Eklenenler',
        keywords: keywordsArray,
        isCustom: true,
        createdAt: new Date().toISOString().substring(0, 10),
      };

      const updatedList = [newItem, ...iconLibrary];
      onUpdateIconLibrary(updatedList);
      onAddAuditLog(`Yeni ikon eklendi: ${formName.trim()}`, 'İkon & Emoji Kütüphanesi');
      showToast(`"${newItem.name}" kütüphaneye başarıyla eklendi ve kaydedildi.`);
    }

    setIsAddModalOpen(false);
  };

  // Delete Icon
  const handleConfirmDelete = () => {
    if (!deleteConfirmItem) return;
    const filtered = iconLibrary.filter((item) => item.id !== deleteConfirmItem.id);
    onUpdateIconLibrary(filtered);
    onAddAuditLog(`İkon silindi: ${deleteConfirmItem.name}`, 'İkon & Emoji Kütüphanesi', 'warning');
    showToast(`"${deleteConfirmItem.name}" kütüphaneden silindi.`);
    setDeleteConfirmItem(null);
  };

  // Reset to Defaults
  const handleResetDefaults = () => {
    setIsResetConfirmOpen(true);
  };

  const handleConfirmReset = () => {
    onUpdateIconLibrary(DEFAULT_ICON_LIBRARY);
    onAddAuditLog('İkon kütüphanesi varsayılanlara sıfırlandı', 'İkon & Emoji Kütüphanesi');
    showToast('İkon kütüphanesi varsayılan durumuna getirildi.');
    setIsResetConfirmOpen(false);
  };

  // Assign Icon to a Product Submenu Item
  const handleAssignToSubmenu = (submenuId: string) => {
    if (!assigningItem) return;
    const targetSubmenu = productSubmenuItems.find((p) => p.id === submenuId);
    if (!targetSubmenu) return;

    const updated = productSubmenuItems.map((p) => {
      if (p.id === submenuId) {
        return { ...p, icon: assigningItem.symbol, iconMode: 'custom' as const };
      }
      return p;
    });

    onUpdateProductSubmenuItems(updated);
    onAddAuditLog(
      `"${targetSubmenu.labelTr}" alt sekmesinin ikonu "${assigningItem.symbol}" olarak güncellendi`,
      'Ürünlerimiz Alt Sekmeleri Yönetimi'
    );
    showToast(`"${targetSubmenu.labelTr}" sekmesine "${assigningItem.symbol}" ikonu atandı!`);
    setAssigningItem(null);
  };

  // Stats
  const totalIcons = iconLibrary.length;
  const customIconsCount = iconLibrary.filter((i) => i.isCustom).length;
  const usedInSubmenusCount = iconLibrary.filter((i) => getSubmenuUsage(i.symbol).length > 0).length;

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[9999] bg-emerald-600 text-white px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 font-medium text-xs sm:text-sm animate-bounce">
          <CheckCircle2 size={18} />
          {toastMessage}
        </div>
      )}

      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="p-2 bg-gradient-to-tr from-amber-500/20 to-blue-500/20 text-blue-600 dark:text-blue-400 rounded-xl border border-blue-500/20">
              <Smile size={22} className="text-blue-500" />
            </span>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              İkon & Emoji Kütüphanesi
            </h1>
            <span className="bg-blue-600 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase">
              Merkezi Kütüphane
            </span>
            <span className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-extrabold px-2.5 py-0.5 rounded-full flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Ürünlerimiz Alt Sekmeleriyle Bağlantılı
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
            Sistemdeki tüm sektör ve ürün emojilerini görüntüleyin, yeni ikonlar ekleyin ve doğrudan <strong>"Ürünlerimiz Alt Sekmeleri Yönetimi"</strong> ile eşleştirin.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={onNavigateToProductSubmenu}
            className="flex items-center gap-2 px-3.5 py-2 bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/50 dark:hover:bg-blue-900/50 text-blue-700 dark:text-blue-300 rounded-xl text-xs font-bold transition-all border border-blue-200 dark:border-blue-800/80 cursor-pointer shadow-xs"
            title="Ürünlerimiz Alt Sekmeleri Yönetimi bölümüne geç"
          >
            <Boxes size={15} />
            <span>Ürünlerimiz Alt Sekmelerine Git ({productSubmenuItems.length})</span>
          </button>

          <button
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-semibold transition-all border border-slate-200 dark:border-slate-700 cursor-pointer"
            title="Varsayılan kütüphaneyi geri yükle"
          >
            <RotateCcw size={13} />
            <span>Sıfırla</span>
          </button>

          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-600/20 cursor-pointer active:scale-95"
          >
            <Plus size={16} />
            <span>Yeni İkon / Emoji Ekle</span>
          </button>
        </div>
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between shadow-xs">
          <div>
            <div className="text-[11px] font-bold text-slate-400">Toplam Kütüphane</div>
            <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">{totalIcons} İkon</div>
          </div>
          <span className="p-2.5 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl">
            <Layers size={18} />
          </span>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between shadow-xs">
          <div>
            <div className="text-[11px] font-bold text-slate-400">Ürün Sekmelerinde Aktif</div>
            <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5">
              {usedInSubmenusCount} Sektör İkonu
            </div>
          </div>
          <span className="p-2.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl">
            <Boxes size={18} />
          </span>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between shadow-xs">
          <div>
            <div className="text-[11px] font-bold text-slate-400">Özel Eklenenler</div>
            <div className="text-xl font-extrabold text-amber-600 dark:text-amber-400 mt-0.5">
              {customIconsCount} Yeni
            </div>
          </div>
          <span className="p-2.5 bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-xl">
            <Sparkles size={18} />
          </span>
        </div>

        <div className="p-4 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between shadow-xs">
          <div>
            <div className="text-[11px] font-bold text-slate-400">Kategori Grubu</div>
            <div className="text-xl font-extrabold text-purple-600 dark:text-purple-400 mt-0.5">
              {ICON_LIBRARY_CATEGORIES.length - 1} Alan
            </div>
          </div>
          <span className="p-2.5 bg-purple-500/10 text-purple-600 dark:text-purple-400 rounded-xl">
            <Tag size={18} />
          </span>
        </div>
      </div>

      {/* Direct Integration with "Ürünlerimiz Alt Sekmeleri Yönetimi" Quick Showcase */}
      <div className="p-5 bg-gradient-to-r from-blue-50 via-indigo-50/50 to-slate-50 dark:from-blue-950/30 dark:via-slate-900 dark:to-slate-900 rounded-2xl border border-blue-200/80 dark:border-blue-900/50 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="p-2 bg-blue-600 text-white rounded-xl shadow-xs">
              <Boxes size={16} />
            </span>
            <div>
              <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                "Ürünlerimiz Alt Sekmeleri Yönetimi" Bağlantısı
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Aşağıdaki alt sekmeler doğrudan canlı sitede "Ürünlerimiz" menüsü altında listelenmektedir. Buradaki ikonları değiştirebilir veya yeni eklediğiniz emojileri doğrudan atayabilirsiniz.
              </p>
            </div>
          </div>

          <button
            onClick={onNavigateToProductSubmenu}
            className="flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
          >
            <span>Tüm Alt Sekmeleri Düzenle</span>
            <ArrowRight size={14} />
          </button>
        </div>

        {/* Horizontal Mini Submenu Badges Carousel */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-1 scrollbar-thin">
          {productSubmenuItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold flex-shrink-0 shadow-xs"
            >
              <span className="text-base select-none">{item.icon}</span>
              <span className="text-slate-800 dark:text-slate-200">{item.labelTr}</span>
              <span className="text-[10px] text-slate-400 font-mono">#{item.href.replace('/', '')}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Search & Category Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="İkon veya emoji ara... (örn: kahve, çelik, kimya, gemi, gübre, tarım, 📦)"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Submenu-only toggle */}
          <button
            onClick={() => setOnlyUsedInSubmenu(!onlyUsedInSubmenu)}
            className={cn(
              "flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all border cursor-pointer whitespace-nowrap",
              onlyUsedInSubmenu
                ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200"
            )}
          >
            <Boxes size={14} />
            <span>Sadece Ürün Sekmelerindekiler ({usedInSubmenusCount})</span>
          </button>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 scrollbar-thin">
          {ICON_LIBRARY_CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            const count =
              cat.id === 'all'
                ? iconLibrary.length
                : iconLibrary.filter((i) => i.category === cat.id).length;

            return (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id as IconEmojiCategory)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap flex-shrink-0 border",
                  isSelected
                    ? "bg-blue-600 text-white border-blue-600 shadow-xs font-bold"
                    : "bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <span className="text-sm select-none">{cat.icon}</span>
                <span>{cat.label}</span>
                <span
                  className={cn(
                    "text-[10px] px-1.5 py-0.2 rounded-full font-bold ml-0.5",
                    isSelected
                      ? "bg-white/20 text-white"
                      : "bg-slate-200 dark:bg-slate-800 text-slate-500"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Icons Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>Gösterilen: <strong>{filteredIcons.length}</strong> / {totalIcons} ikon</span>
          <span>Herhangi bir karta tıklayarak kopyalayabilir veya doğrudan alt sekmeye atayabilirsiniz.</span>
        </div>

        {filteredIcons.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
            <Smile size={36} className="mx-auto text-slate-400 opacity-50" />
            <div className="text-sm font-bold text-slate-700 dark:text-slate-300">
              Aramanıza uygun ikon veya emoji bulunamadı
            </div>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Farklı bir arama kelimesi deneyebilir veya aşağıdaki butondan yeni bir ikon tanımlayabilirsiniz.
            </p>
            <button
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold shadow-md cursor-pointer hover:bg-blue-500"
            >
              <Plus size={14} />
              Yeni İkon Ekle
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3.5">
            {filteredIcons.map((item) => {
              const isCopied = copiedId === item.id;
              const usedIn = getSubmenuUsage(item.symbol);
              const isUsed = usedIn.length > 0;

              return (
                <div
                  key={item.id}
                  className={cn(
                    "group relative p-3.5 bg-white dark:bg-slate-900 border rounded-2xl transition-all duration-200 hover:shadow-md flex flex-col justify-between space-y-2.5",
                    isUsed
                      ? "border-emerald-300 dark:border-emerald-800/80 ring-1 ring-emerald-500/20"
                      : "border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600"
                  )}
                >
                  {/* Top badges */}
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10px] font-bold text-slate-400 truncate max-w-[80px]">
                      {item.categoryName}
                    </span>
                    {isUsed ? (
                      <span
                        className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 flex items-center gap-0.5"
                        title={usedIn.map((u) => u.labelTr).join(', ')}
                      >
                        <Check size={10} />
                        <span>Kullanımda</span>
                      </span>
                    ) : item.isCustom ? (
                      <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                        Özel
                      </span>
                    ) : null}
                  </div>

                  {/* Main Symbol Display */}
                  <div
                    onClick={() => handleCopySymbol(item)}
                    className="h-20 flex flex-col items-center justify-center rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800/50 cursor-pointer group-hover:bg-blue-50/50 dark:group-hover:bg-blue-950/20 transition-all select-none"
                    title="Kopyalamak için tıklayın"
                  >
                    <span className="text-4xl transition-transform duration-200 group-hover:scale-125">
                      {item.symbol}
                    </span>
                    <span className="text-[10px] text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity mt-1 flex items-center gap-1 font-mono">
                      {isCopied ? (
                        <span className="text-emerald-600 font-bold flex items-center gap-0.5">
                          <Check size={10} /> Kopyalandı
                        </span>
                      ) : (
                        <span>Kopyala</span>
                      )}
                    </span>
                  </div>

                  {/* Title & Info */}
                  <div>
                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate" title={item.name}>
                      {item.name}
                    </h4>
                    {item.nameEn && (
                      <p className="text-[10px] text-slate-400 truncate" title={item.nameEn}>
                        {item.nameEn}
                      </p>
                    )}
                  </div>

                  {/* Quick Action Footer */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-1">
                    {/* Assign to submenu button */}
                    <button
                      type="button"
                      onClick={() => setAssigningItem(item)}
                      className="flex-1 py-1 px-1.5 text-[10px] font-bold bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-blue-600 dark:text-blue-300 rounded-lg border border-blue-200 dark:border-blue-800/60 transition-colors flex items-center justify-center gap-1 cursor-pointer"
                      title="Ürünlerimiz Alt Sekmesine Ata"
                    >
                      <Boxes size={11} />
                      <span>Sekmeye Ata</span>
                    </button>

                    {/* Edit button */}
                    <button
                      type="button"
                      onClick={() => handleOpenEditModal(item)}
                      className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                      title="İkonu Düzenle"
                    >
                      <Edit3 size={12} />
                    </button>

                    {/* Delete button (for custom or any item) */}
                    <button
                      type="button"
                      onClick={() => setDeleteConfirmItem(item)}
                      className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors cursor-pointer"
                      title="İkonu Sil"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ADD / EDIT MODAL */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 relative max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-150 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-blue-500/10 text-blue-600 rounded-xl">
                  <Smile size={20} />
                </span>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                    {editingItem ? 'İkonu Düzenle' : 'Yeni İkon / Emoji Ekle'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Kütüphaneye eklenen ikonlar doğrudan Ürünlerimiz Alt Sekmeleri Yönetimi'nde kullanılabilir.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveIcon} className="space-y-4 text-xs">
              {/* Symbol Input + Quick Picker */}
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  İkon / Emoji Sembolü *
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-2xl bg-slate-50 dark:bg-slate-950 border-2 border-dashed border-blue-400 flex items-center justify-center text-3xl select-none flex-shrink-0 shadow-inner">
                    {formSymbol || '❓'}
                  </div>
                  <div className="flex-1 space-y-2">
                    <input
                      type="text"
                      value={formSymbol}
                      onChange={(e) => setFormSymbol(e.target.value)}
                      placeholder="Emoji yapıştırın veya yazın (örn: 🚢, ☕, ⚡)"
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:border-blue-500"
                      required
                    />
                    {/* Quick suggestion bar */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] text-slate-400 font-bold">Hızlı Seçim:</span>
                      {[
                        '📦', '☕', '🌱', '🔥', '🧪', '🥤', '🌾', '💿', '🪵', '🧱', '🏛️', '🪨', '✂️', '🚢',
                        '⚓', '🚛', '💰', '🔍', '⭐', '🚀', '💡', '💎', '🌿', '🥑', '🍎', '🏭', '🏗️', '⚙️',
                        '⚗️', '🛢️', '🛰️', '🛡️', '🏆', '⚡', '🏢', '🏷️', '🗺️', '🤝'
                      ].map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setFormSymbol(em)}
                          className="w-6 h-6 text-xs flex items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer border border-slate-200/50 dark:border-slate-800 transition-transform hover:scale-110"
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Name (Tr & En) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    İkon Adı (Türkçe) *
                  </label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="Örn: Yeşil Kahve & Çekirdek"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                    İngilizce Adı (Opsiyonel)
                  </label>
                  <input
                    type="text"
                    value={formNameEn}
                    onChange={(e) => setFormNameEn(e.target.value)}
                    placeholder="Örn: Green Coffee & Beans"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Category */}
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Kategori Grubu *
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as IconEmojiCategory)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                >
                  {ICON_LIBRARY_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.icon} {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Keywords */}
              <div>
                <label className="font-bold text-slate-700 dark:text-slate-300 block mb-1">
                  Arama Etiketleri / Anahtar Kelimeler
                </label>
                <input
                  type="text"
                  value={formKeywords}
                  onChange={(e) => setFormKeywords(e.target.value)}
                  placeholder="Virgülle ayırarak yazın (örn: kahve, coffee, gıda, emtia)"
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Live Preview Card */}
              <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200/80 dark:border-slate-800 space-y-1">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  Alt Sekme Canlı Görünüm Simülasyonu:
                </div>
                <div className="flex items-center gap-3 p-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
                  <span className="text-xl select-none">{formSymbol || '❓'}</span>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      {formName || 'Kategori Adı'}
                    </div>
                    <div className="text-[10px] text-slate-400">
                      /{formName ? formName.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'ornek-url'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-150 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl shadow-lg shadow-blue-600/20 transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
                >
                  <Check size={14} />
                  <span>{editingItem ? 'Değişiklikleri Kaydet' : 'Kütüphaneye Ekle'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ASSIGN TO SUBMENU MODAL */}
      {assigningItem && (
        <div
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setAssigningItem(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-150 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center text-xl">
                  {assigningItem.symbol}
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                    Ürünlerimiz Alt Sekmesine Ata
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    "{assigningItem.name}" ikonunu hangi alt sekmeye bağlamak istersiniz?
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAssigningItem(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={16} />
              </button>
            </div>

            <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
              {productSubmenuItems.map((sub) => {
                const isCurrentlyThis = sub.icon === assigningItem.symbol;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => handleAssignToSubmenu(sub.id)}
                    className={cn(
                      "w-full flex items-center justify-between p-3 rounded-xl border text-left text-xs transition-all cursor-pointer",
                      isCurrentlyThis
                        ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 font-bold"
                        : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:bg-blue-50/60 dark:hover:bg-blue-950/30 hover:border-blue-300"
                    )}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-base select-none">{sub.icon}</span>
                      <div>
                        <div className="font-bold text-slate-800 dark:text-slate-200">{sub.labelTr}</div>
                        <div className="text-[10px] text-slate-400 font-mono">/{sub.href.replace('/', '')}</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {isCurrentlyThis ? (
                        <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-0.5">
                          <Check size={12} /> Şu Anki İkon
                        </span>
                      ) : (
                        <span className="text-[10px] text-blue-600 dark:text-blue-400 font-bold">
                          Bu Sekmeye Ata →
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-150 dark:border-slate-800">
              <button
                type="button"
                onClick={onNavigateToProductSubmenu}
                className="text-[11px] font-bold text-blue-600 hover:underline flex items-center gap-1"
              >
                <Boxes size={12} />
                Alt Sekmeler Yönetimi Paneline Git
              </button>

              <button
                type="button"
                onClick={() => setAssigningItem(null)}
                className="px-3.5 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirmItem && (
        <div
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setDeleteConfirmItem(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-3 bg-rose-500/10 rounded-xl">
                <Trash2 size={24} />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white">İkonu Sil</h3>
                <p className="text-xs text-slate-500">Bu işlem ikonu kütüphaneden kaldırır</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong className="text-slate-900 dark:text-white font-bold">
                {deleteConfirmItem.symbol} {deleteConfirmItem.name}
              </strong>{' '}
              ikonunu silmek istediğinize emin misiniz?
            </p>

            {getSubmenuUsage(deleteConfirmItem.symbol).length > 0 && (
              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[11px] text-amber-600 dark:text-amber-400">
                Dikkat: Bu ikon şu anda{' '}
                <strong>
                  {getSubmenuUsage(deleteConfirmItem.symbol)
                    .map((s) => s.labelTr)
                    .join(', ')}
                </strong>{' '}
                alt sekmesinde kullanılmaktadır.
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmItem(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white rounded-xl shadow-lg shadow-rose-600/20 transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 size={14} />
                Evet, İkonu Sil
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RESET TO DEFAULTS CONFIRMATION MODAL */}
      {isResetConfirmOpen && (
        <div
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setIsResetConfirmOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 text-amber-600">
              <div className="p-3 bg-amber-500/10 rounded-xl">
                <RotateCcw size={22} />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-slate-900 dark:text-white">Varsayılana Sıfırla</h3>
                <p className="text-xs text-slate-500">İkon & Emoji Kütüphanesi</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Tüm ikon kütüphanesini sistemin varsayılan listesine sıfırlamak istediğinize emin misiniz? Özel eklediğiniz tüm yeni ikonlar kaldırılacaktır.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsResetConfirmOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-4 py-2 text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white rounded-xl shadow-md transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <RotateCcw size={14} />
                Evet, Sıfırla
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
