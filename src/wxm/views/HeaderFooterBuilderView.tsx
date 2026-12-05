import { useState, useEffect } from 'react';
import { HeaderConfig, FooterConfig, MediaItem, ProductSubmenuItem, IconEmojiItem, IconEmojiCategory } from '../types';
import { DEFAULT_PRODUCT_SUBMENU_ITEMS, DEFAULT_STICKY_NAV_ITEMS } from '../data/defaultConfig';
import { DEFAULT_ICON_LIBRARY, ICON_LIBRARY_CATEGORIES } from '../data/defaultIconLibrary';
import {
  LayoutGrid,
  Menu,
  ToggleLeft,
  ToggleRight,
  Plus,
  Trash2,
  Check,
  Megaphone,
  Mail,
  Share2,
  Image,
  ArrowUp,
  ArrowDown,
  Globe,
  Sun,
  Moon,
  ChevronDown,
  Boxes,
  RotateCcw,
  Sparkles,
  Smile,
  Search,
  X,
  CheckCircle2,
  Tag
} from 'lucide-react';

// Custom original social media brand icons
interface SocialIconProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
}

const Linkedin = ({ size = 16, ...props }: SocialIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
    <rect x="2" y="9" width="4" height="12" />
    <circle cx="4" cy="4" r="2" />
  </svg>
);

const Youtube = ({ size = 16, ...props }: SocialIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z" />
    <polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02" />
  </svg>
);

const Facebook = ({ size = 16, ...props }: SocialIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
  </svg>
);

const Instagram = ({ size = 16, ...props }: SocialIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
);

const Twitter = ({ size = 16, ...props }: SocialIconProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <path d="M4 4l11.733 16h4.267l-11.733 -16z" />
    <path d="M20 4L4 20" />
  </svg>
);

interface HeaderFooterBuilderViewProps {
  header: HeaderConfig;
  footer: FooterConfig;
  media: MediaItem[];
  onUpdateHeader: (header: Partial<HeaderConfig>) => void;
  onUpdateFooter: (footer: Partial<FooterConfig>) => void;
  iconLibrary?: IconEmojiItem[];
  onUpdateIconLibrary?: (items: IconEmojiItem[]) => void;
  onNavigateToIconLibrary?: () => void;
  initialTab?: 'stickyNav' | 'productSubmenu' | 'footer';
}

export function HeaderFooterBuilderView({
  header,
  footer,
  media,
  onUpdateHeader,
  onUpdateFooter,
  iconLibrary,
  onUpdateIconLibrary,
  onNavigateToIconLibrary,
  initialTab
 }: HeaderFooterBuilderViewProps) {
  const [activeTab, setActiveTab] = useState<'stickyNav' | 'productSubmenu' | 'footer'>(initialTab || 'stickyNav');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  const [isResetSubmenuConfirmOpen, setIsResetSubmenuConfirmOpen] = useState(false);
  const [isResetStickyNavConfirmOpen, setIsResetStickyNavConfirmOpen] = useState(false);
  const [newAnnouncementText, setNewAnnouncementText] = useState('');
  const [newItemLabel, setNewItemLabel] = useState('');
  const [newItemHref, setNewItemHref] = useState('');

  // Icon Library integration
  const effectiveIconLibrary: IconEmojiItem[] = (
    iconLibrary && Array.isArray(iconLibrary) && iconLibrary.length > 0
      ? iconLibrary
      : DEFAULT_ICON_LIBRARY
  );

  // Icon Picker Modal State
  const [iconPickerTarget, setIconPickerTarget] = useState<{
    type: 'new' | 'item';
    itemId?: string;
    title?: string;
    currentIcon?: string;
  } | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerCategory, setPickerCategory] = useState<IconEmojiCategory>('all');
  const [showQuickAddInPicker, setShowQuickAddInPicker] = useState(false);
  const [quickAddSymbol, setQuickAddSymbol] = useState('');
  const [quickAddName, setQuickAddName] = useState('');
  const [quickAddCategory, setQuickAddCategory] = useState<IconEmojiCategory>('products_sectors');

  // Sticky Top Nav Editor State Variables
  const [newSNavLabel, setNewSNavLabel] = useState('');
  const [newSNavLabelTr, setNewSNavLabelTr] = useState('');
  const [newSNavHref, setNewSNavHref] = useState('');
  const [newSNavIcon, setNewSNavIcon] = useState('🏢');
  const [newSNavDesc, setNewSNavDesc] = useState('');
  const [newSNavDescEn, setNewSNavDescEn] = useState('');
  const [previewTheme, setPreviewTheme] = useState<'light' | 'dark'>('dark');
  const [previewLanguage, setPreviewLanguage] = useState<'tr' | 'en'>('tr');
  const [expandedElement, setExpandedElement] = useState<string | null>(null);

  // Product Submenu Editor State Variables
  const [newPSubLabel, setNewPSubLabel] = useState('');
  const [newPSubLabelTr, setNewPSubLabelTr] = useState('');
  const [newPSubHref, setNewPSubHref] = useState('');
  const [newPSubIcon, setNewPSubIcon] = useState('📦');
  const [newPSubBadge, setNewPSubBadge] = useState('');
  const [selectedPreviewSubmenuId, setSelectedPreviewSubmenuId] = useState<string | null>(null);

  const rawProductSubmenuItems: ProductSubmenuItem[] = (
    header.productSubmenuItems && Array.isArray(header.productSubmenuItems) && header.productSubmenuItems.length > 0
      ? header.productSubmenuItems
      : DEFAULT_PRODUCT_SUBMENU_ITEMS
  );
  const seenSubIds = new Set<string>();
  const productSubmenuItems: ProductSubmenuItem[] = rawProductSubmenuItems.filter((item: ProductSubmenuItem) => {
    if (!item.id) return true;
    if (seenSubIds.has(item.id)) return false;
    seenSubIds.add(item.id);
    return true;
  });

  const handleAddProductSubmenuItem = () => {
    if (!newPSubLabelTr.trim() || !newPSubHref.trim()) return;
    const newItem: ProductSubmenuItem = {
      id: `psub-${Date.now()}`,
      labelTr: newPSubLabelTr.trim(),
      label: newPSubLabel.trim() || newPSubLabelTr.trim(),
      href: newPSubHref.trim(),
      icon: newPSubIcon.trim() || '📦',
      badge: newPSubBadge.trim() || undefined,
      active: true
    };
    onUpdateHeader({ productSubmenuItems: [...productSubmenuItems, newItem] });
    setNewPSubLabel('');
    setNewPSubLabelTr('');
    setNewPSubHref('');
    setNewPSubIcon('📦');
    setNewPSubBadge('');
  };

  const handleUpdateProductSubmenuItem = (id: string, updates: Partial<ProductSubmenuItem>) => {
    const updated = productSubmenuItems.map(item =>
      item.id === id ? { ...item, ...updates } : item
    );
    onUpdateHeader({ productSubmenuItems: updated });
  };

  const handleDeleteProductSubmenuItem = (id: string) => {
    onUpdateHeader({ productSubmenuItems: productSubmenuItems.filter(item => item.id !== id) });
  };

  const handleToggleProductSubmenuItem = (id: string) => {
    const updated = productSubmenuItems.map(item =>
      item.id === id ? { ...item, active: item.active === false ? true : false } : item
    );
    onUpdateHeader({ productSubmenuItems: updated });
  };

  const handleMoveProductSubmenuItem = (index: number, direction: 'up' | 'down') => {
    const items = [...productSubmenuItems];
    if (direction === 'up' && index > 0) {
      const temp = items[index];
      items[index] = items[index - 1];
      items[index - 1] = temp;
    } else if (direction === 'down' && index < items.length - 1) {
      const temp = items[index];
      items[index] = items[index + 1];
      items[index + 1] = temp;
    }
    onUpdateHeader({ productSubmenuItems: items });
  };

  const handleResetProductSubmenuDefaults = () => {
    setIsResetSubmenuConfirmOpen(true);
  };

  const handleConfirmResetSubmenu = () => {
    onUpdateHeader({ productSubmenuItems: DEFAULT_PRODUCT_SUBMENU_ITEMS });
    setIsResetSubmenuConfirmOpen(false);
  };

  const sNavItems = (
    header.stickyNavItems && Array.isArray(header.stickyNavItems) && header.stickyNavItems.length > 0
      ? header.stickyNavItems
      : DEFAULT_STICKY_NAV_ITEMS
  );

  const handleResetStickyNavDefaults = () => {
    setIsResetStickyNavConfirmOpen(true);
  };

  const handleConfirmResetStickyNav = () => {
    onUpdateHeader({ stickyNavItems: DEFAULT_STICKY_NAV_ITEMS });
    setIsResetStickyNavConfirmOpen(false);
  };

  const handleAddSNav = () => {
    if (!newSNavLabel.trim() || !newSNavLabelTr.trim()) return;
    const newItem = {
      id: `snav-${Date.now()}`,
      label: newSNavLabel.trim(),
      labelTr: newSNavLabelTr.trim(),
      href: newSNavHref.trim() || '#',
      icon: newSNavIcon.trim() || '🏢',
      desc: newSNavDesc.trim(),
      descEn: newSNavDescEn.trim(),
      active: true
    };
    onUpdateHeader({ stickyNavItems: [...sNavItems, newItem] });
    setNewSNavLabel('');
    setNewSNavLabelTr('');
    setNewSNavHref('');
    setNewSNavIcon('🏢');
    setNewSNavDesc('');
    setNewSNavDescEn('');
  };

  const handleUpdateSNav = (id: string, updates: Partial<typeof sNavItems[0]>) => {
    const updated = sNavItems.map(item =>
      item.id === id ? { ...item, ...updates } : item
    );
    onUpdateHeader({ stickyNavItems: updated });
  };

  const handleDeleteSNav = (id: string) => {
    onUpdateHeader({ stickyNavItems: sNavItems.filter(item => item.id !== id) });
  };

  const handleMoveSNav = (index: number, direction: 'up' | 'down') => {
    const items = [...sNavItems];
    if (direction === 'up' && index > 0) {
      const temp = items[index];
      items[index] = items[index - 1];
      items[index - 1] = temp;
    } else if (direction === 'down' && index < items.length - 1) {
      const temp = items[index];
      items[index] = items[index + 1];
      items[index + 1] = temp;
    }
    onUpdateHeader({ stickyNavItems: items });
  };

  // Social media helper functions
  const getSocialValue = (provider: 'linkedin' | 'youtube' | 'twitter' | 'facebook' | 'instagram') => {
    return footer.socials?.find(s => s.provider === provider) || { provider, url: '', active: false };
  };

  const handleUpdateSocial = (provider: 'linkedin' | 'youtube' | 'twitter' | 'facebook' | 'instagram', updates: Partial<{ url: string; active: boolean }>) => {
    const currentSocials = footer.socials || [];
    const exists = currentSocials.some(s => s.provider === provider);
    
    let updated;
    if (exists) {
      updated = currentSocials.map(s =>
        s.provider === provider ? { ...s, ...updates } : s
      );
    } else {
      updated = [...currentSocials, { provider, url: '', active: false, ...updates }];
    }
    onUpdateFooter({ socials: updated });
  };

  // Add menu item helper
  const handleAddMenuItem = () => {
    if (!newItemLabel.trim()) return;
    const newItem = {
      id: `item-${Date.now()}`,
      label: newItemLabel.trim(),
      href: newItemHref.trim() || '#'
    };
    const currentItems = header.menuItems || [];
    onUpdateHeader({ menuItems: [...currentItems, newItem] });
    setNewItemLabel('');
    setNewItemHref('');
  };

  const handleUpdateMenuItem = (id: string, updates: Partial<{ label: string; href: string }>) => {
    const currentItems = header.menuItems || [];
    const updated = currentItems.map(item =>
      item.id === id ? { ...item, ...updates } : item
    );
    onUpdateHeader({ menuItems: updated });
  };

  const handleDeleteMenuItem = (id: string) => {
    const currentItems = header.menuItems || [];
    onUpdateHeader({ menuItems: currentItems.filter(item => item.id !== id) });
  };

  const handleMoveMenuItem = (index: number, direction: 'up' | 'down') => {
    const currentItems = [...(header.menuItems || [])];
    if (direction === 'up' && index > 0) {
      const temp = currentItems[index];
      currentItems[index] = currentItems[index - 1];
      currentItems[index - 1] = temp;
    } else if (direction === 'down' && index < currentItems.length - 1) {
      const temp = currentItems[index];
      currentItems[index] = currentItems[index + 1];
      currentItems[index + 1] = temp;
    }
    onUpdateHeader({ menuItems: currentItems });
  };

  // Add announcement helper
  const handleAddAnnouncement = () => {
    if (!newAnnouncementText.trim()) return;
    const newItem = {
      id: `ann-${Date.now()}`,
      text: newAnnouncementText,
      link: '#',
      active: true,
      bgColor: '#1e40af',
      textColor: '#ffffff'
    };
    onUpdateHeader({ announcements: [...header.announcements, newItem] });
    setNewAnnouncementText('');
  };

  const handleToggleAnnouncement = (id: string) => {
    const updated = header.announcements.map(ann => 
      ann.id === id ? { ...ann, active: !ann.active } : ann
    );
    onUpdateHeader({ announcements: updated });
  };

  const handleDeleteAnnouncement = (id: string) => {
    onUpdateHeader({ announcements: header.announcements.filter(ann => ann.id !== id) });
  };

  return (
    <div className="space-y-8 select-none">
      {/* Visual Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight font-sans">
            Görsel Üst & Alt Bilgi (Header & Footer) Tasarımcısı
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Navigasyon stillerini, yapışkan menü parametrelerini, aktif duyuru barlarını ve site alt bilgi sütunlarını tasarlayın.
          </p>
        </div>

        {/* Builder Toggle */}
        <div className="flex flex-wrap bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200/50 dark:border-slate-800/80 gap-1">
          <button
            onClick={() => setActiveTab('stickyNav')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${activeTab === 'stickyNav' ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'}`}
          >
            Üst Bilgi (Header) Tasarımcısı
          </button>
          <button
            onClick={() => setActiveTab('productSubmenu')}
            className={`flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${activeTab === 'productSubmenu' ? 'bg-white dark:bg-slate-950 text-blue-600 dark:text-blue-400 shadow-sm font-bold' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'}`}
          >
            <Boxes size={14} className="text-blue-500" />
            <span>Ürünlerimiz Alt Sekmeleri</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-bold ml-0.5">
              {productSubmenuItems.filter(i => i.active !== false).length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('footer')}
            className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all cursor-pointer ${activeTab === 'footer' ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'}`}
          >
            Alt Bilgi (Footer) Tasarımcısı
          </button>
        </div>
      </div>

      {activeTab === 'stickyNav' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Editor Side */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Logo & Brand Identity Management */}
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/60 rounded-2xl shadow-sm space-y-6">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                <Image size={16} className="text-blue-500" />
                Logo & Marka Görseli Yönetimi
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Visual Preview Section */}
                <div className="space-y-3">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Aktif Logo Görsel Ön İzleme</span>
                  <div className="relative h-32 rounded-xl bg-slate-950 flex items-center justify-center border border-slate-200 dark:border-slate-800 overflow-hidden bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:12px_12px]">
                    <div className="absolute top-2 left-2 px-1.5 py-0.5 rounded text-[8px] font-mono font-bold bg-slate-800 text-slate-300">
                      {header.logoUrl ? 'Özel Logo Görseli' : 'Varsayılan SVG Emblem'}
                    </div>
                    
                    <div className="flex flex-col items-center gap-2">
                      {header.logoUrl ? (
                        <img 
                          src={header.logoUrl} 
                          alt="Logo Preview" 
                          style={{ height: `${header.logoSize || 44}px` }}
                          className="object-contain max-w-[180px] transition-all"
                        />
                      ) : (
                        <div className="flex items-center gap-2 text-white">
                          <span className="w-8 h-8 rounded bg-blue-500 flex items-center justify-center text-[11px] font-black">EX</span>
                          <span className="text-xs font-bold tracking-wider">EXIMERA</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">Logo Boyutu: {header.logoSize}px</span>
                    {header.logoUrl && (
                      <button
                        onClick={() => onUpdateHeader({ logoUrl: undefined })}
                        className="text-[10px] text-red-500 hover:text-red-400 font-bold transition-colors cursor-pointer"
                      >
                        Logoyu Sıfırla (Varsayılan Emblem)
                      </button>
                    )}
                  </div>
                </div>

                {/* Media Selector Section */}
                <div className="space-y-3">
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Medya Kütüphanesinden Logo Seç</span>
                  <div className="h-32 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl p-3 bg-slate-50 dark:bg-slate-950/50 space-y-2">
                    {media.filter(m => m.type === 'image').length === 0 ? (
                      <div className="h-full flex items-center justify-center text-[10px] text-slate-400">
                        Yüklü resim bulunamadı. Medya Kütüphanesinden görsel yükleyin.
                      </div>
                    ) : (
                      <div className="grid grid-cols-4 gap-2">
                        {media.filter(m => m.type === 'image').map((item) => {
                          const isSelected = header.logoUrl === item.url;
                          return (
                            <button
                              key={item.id}
                              onClick={() => onUpdateHeader({ logoUrl: item.url })}
                              className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all group ${isSelected ? 'border-blue-500 shadow-sm shadow-blue-500/20' : 'border-slate-200 dark:border-slate-800 hover:border-slate-400'}`}
                              title={item.name}
                            >
                              <img src={item.url} alt={item.name} className="w-full h-full object-cover" />
                              {isSelected && (
                                <div className="absolute inset-0 bg-blue-500/10 flex items-center justify-center">
                                  <div className="bg-blue-600 text-white rounded-full p-0.5">
                                    <Check size={8} />
                                  </div>
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <p className="text-[9px] text-slate-400 leading-tight">
                    Logo olarak kullanmak istediğiniz görseli yukarıdan seçin. Yeni görsel eklemek için soldaki <strong>Medya Kütüphanesi</strong> menüsünü kullanabilirsiniz.
                  </p>
                </div>
              </div>
            </div>

            {/* Visual Customizer Options */}
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/60 rounded-2xl shadow-sm space-y-6">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                <Menu size={16} className="text-blue-500" />
                Yapısal Üst Bilgi Parametreleri
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-900">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Yapışkan Menü (Sticky Nav)</span>
                    <p className="text-[10px] text-slate-500 leading-none">Kaydırırken üst menüyü görünür tutar.</p>
                  </div>
                  <button
                    onClick={() => onUpdateHeader({ sticky: !header.sticky })}
                    className="text-blue-600 dark:text-blue-400 cursor-pointer"
                  >
                    {header.sticky ? <ToggleRight size={36} /> : <ToggleLeft size={36} className="text-slate-400" />}
                  </button>
                </div>

                <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-900">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Şeffaf Arka Plan</span>
                    <p className="text-[10px] text-slate-500 leading-none">Menü arka planı ana görselin üzerine biner.</p>
                  </div>
                  <button
                    onClick={() => onUpdateHeader({ transparent: !header.transparent })}
                    className="text-blue-600 dark:text-blue-400 cursor-pointer"
                  >
                    {header.transparent ? <ToggleRight size={36} /> : <ToggleLeft size={36} className="text-slate-400" />}
                  </button>
                </div>

                <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-900">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Eximera Mega Menü</span>
                    <p className="text-[10px] text-slate-500 leading-none">Görsel bento listelerini etkinleştirin.</p>
                  </div>
                  <button
                    onClick={() => onUpdateHeader({ megaMenu: !header.megaMenu })}
                    className="text-blue-600 dark:text-blue-400 cursor-pointer"
                  >
                    {header.megaMenu ? <ToggleRight size={36} /> : <ToggleLeft size={36} className="text-slate-400" />}
                  </button>
                </div>

                <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-900">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Dil Seçici (EN/TR)</span>
                    <p className="text-[10px] text-slate-500 leading-none">Üst barda dil değiştirme seçeneğini göster.</p>
                  </div>
                  <button
                    onClick={() => onUpdateHeader({ showLanguageSelector: !header.showLanguageSelector })}
                    className="text-blue-600 dark:text-blue-400 cursor-pointer"
                  >
                    {header.showLanguageSelector ? <ToggleRight size={36} /> : <ToggleLeft size={36} className="text-slate-400" />}
                  </button>
                </div>

                <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-900 col-span-1 md:col-span-2">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Portallar ve Giriş Butonları</span>
                    <p className="text-[10px] text-slate-500 leading-none">Müşteri Çözümleri, Tedarikçi Ol vb. butonları gösterir.</p>
                  </div>
                  <button
                    onClick={() => onUpdateHeader({ showPortalButtons: !header.showPortalButtons })}
                    className="text-blue-600 dark:text-blue-400 cursor-pointer"
                  >
                    {header.showPortalButtons !== false ? <ToggleRight size={36} /> : <ToggleLeft size={36} className="text-slate-400" />}
                  </button>
                </div>

                <div className="space-y-2 col-span-2">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400">Logo Maksimum Boyutu (px)</label>
                  <input
                    type="range"
                    min="32"
                    max="64"
                    value={header.logoSize}
                    onChange={(e) => onUpdateHeader({ logoSize: parseInt(e.target.value) })}
                    className="w-full h-2 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer"
                  />
                  <div className="flex justify-between text-[10px] font-mono text-slate-400">
                    <span>32px</span>
                    <span className="text-blue-500 font-bold">{header.logoSize}px (Ölçeklendi)</span>
                    <span>64px</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Announcement alerts */}
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/60 rounded-2xl shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                <Megaphone size={16} className="text-blue-500" />
                Aktif Duyuru ve Kampanya Barları Yönetimi
              </h3>

              <div className="space-y-3">
                {header.announcements.map((ann) => (
                  <div
                    key={ann.id}
                    className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-900 rounded-xl flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        onClick={() => handleToggleAnnouncement(ann.id)}
                        className={`w-4 h-4 rounded flex items-center justify-center border transition-all cursor-pointer ${ann.active ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-300 dark:border-slate-800'}`}
                      >
                        {ann.active && <Check size={10} />}
                      </button>
                      <span className={`text-xs truncate ${ann.active ? 'text-slate-800 dark:text-slate-100 font-medium' : 'text-slate-400 line-through'}`}>
                        {ann.text}
                      </span>
                    </div>
                    <button
                      onClick={() => handleDeleteAnnouncement(ann.id)}
                      className="p-1.5 text-slate-400 hover:text-red-500 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>

              {/* Add New announcement */}
              <div className="flex gap-2 pt-2">
                <input
                  type="text"
                  placeholder="Yeni duyuru veya teklif mesajı..."
                  value={newAnnouncementText}
                  onChange={(e) => setNewAnnouncementText(e.target.value)}
                  className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-slate-800 dark:text-slate-200"
                />
                <button
                  onClick={handleAddAnnouncement}
                  className="px-4 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition-all shadow-md cursor-pointer"
                >
                  Duyuru Ekle
                </button>
              </div>
            </div>

            {/* CARD 1: MAIN NAVIGATION BAR ELEMENTS */}
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/60 rounded-2xl shadow-sm space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                  <LayoutGrid size={16} className="text-blue-500" />
                  Ana Üst Navigasyon Bar Elemanları Düzenleyicisi
                </h3>
                <p className="text-[11px] text-slate-500 mt-1">
                  Anasayfada bulunan üst navigasyon barındaki temel öğeleri, portal butonlarını ve işlevsel geçişleri (açık/koyu tema, dil seçeneği) gizleyin, gösterin veya isimlerini ve linklerini özelleştirin.
                </p>
              </div>

              <div className="space-y-3">
                {[
                  {
                    id: 'home',
                    nameTr: 'Anasayfa Butonu (Home)',
                    isActive: header.showHomeLink !== false,
                    onToggle: () => onUpdateHeader({ showHomeLink: header.showHomeLink === false }),
                    hasDetails: true,
                    fields: [
                      { key: 'homeLinkLabelTr', label: 'Türkçe Etiket', value: header.homeLinkLabelTr || 'Anasayfa', placeholder: 'Anasayfa' },
                      { key: 'homeLinkLabel', label: 'İngilizce Etiket', value: header.homeLinkLabel || 'Home', placeholder: 'Home' },
                      { key: 'homeLinkHref', label: 'Hedef URL (Href)', value: header.homeLinkHref || '/', placeholder: '/' }
                    ]
                  },
                  {
                    id: 'explore',
                    nameTr: 'Keşfet Menüsü (Explore Dropdown)',
                    isActive: header.showExploreMenu !== false,
                    onToggle: () => onUpdateHeader({ showExploreMenu: header.showExploreMenu === false }),
                    hasDetails: true,
                    fields: [
                      { key: 'exploreMenuLabelTr', label: 'Türkçe Etiket', value: header.exploreMenuLabelTr || 'Keşfet', placeholder: 'Keşfet' },
                      { key: 'exploreMenuLabel', label: 'İngilizce Etiket', value: header.exploreMenuLabel || 'Explore', placeholder: 'Explore' }
                    ]
                  },
                  {
                    id: 'becomeSupplier',
                    nameTr: 'Tedarikçimiz Ol (Become Our Supplier)',
                    isActive: header.showBecomeSupplier !== false,
                    onToggle: () => onUpdateHeader({ showBecomeSupplier: header.showBecomeSupplier === false }),
                    hasDetails: true,
                    fields: [
                      { key: 'becomeSupplierLabelTr', label: 'Türkçe Etiket', value: header.becomeSupplierLabelTr || 'Tedarikçimiz Ol', placeholder: 'Tedarikçimiz Ol' },
                      { key: 'becomeSupplierLabel', label: 'İngilizce Etiket', value: header.becomeSupplierLabel || 'Become Our Supplier', placeholder: 'Become Our Supplier' },
                      { key: 'becomeSupplierHref', label: 'Hedef URL (Href)', value: header.becomeSupplierHref || '/tedarikci.html', placeholder: '/tedarikci.html' }
                    ]
                  },
                  {
                    id: 'becomeSalesPartner',
                    nameTr: 'Satış Partnerimiz Ol (Become Our Sales Partner)',
                    isActive: header.showBecomeSalesPartner !== false,
                    onToggle: () => onUpdateHeader({ showBecomeSalesPartner: header.showBecomeSalesPartner === false }),
                    hasDetails: true,
                    fields: [
                      { key: 'becomeSalesPartnerLabelTr', label: 'Türkçe Etiket', value: header.becomeSalesPartnerLabelTr || 'Satış Partnerimiz Ol', placeholder: 'Satış Partnerimiz Ol' },
                      { key: 'becomeSalesPartnerLabel', label: 'İngilizce Etiket', value: header.becomeSalesPartnerLabel || 'Become Our Sales Partner', placeholder: 'Become Our Sales Partner' },
                      { key: 'becomeSalesPartnerHref', label: 'Hedef URL (Href)', value: header.becomeSalesPartnerHref || '/satis-partnerimiz-ol', placeholder: '/satis-partnerimiz-ol' }
                    ]
                  },
                  {
                    id: 'ourProducts',
                    nameTr: 'Ürünlerimiz (Our Products)',
                    isActive: header.showOurProducts !== false,
                    onToggle: () => onUpdateHeader({ showOurProducts: header.showOurProducts === false }),
                    hasDetails: true,
                    fields: [
                      { key: 'ourProductsLabelTr', label: 'Türkçe Etiket', value: header.ourProductsLabelTr || 'Ürünlerimiz', placeholder: 'Ürünlerimiz' },
                      { key: 'ourProductsLabel', label: 'İngilizce Etiket', value: header.ourProductsLabel || 'Our Products', placeholder: 'Our Products' },
                      { key: 'ourProductsHref', label: 'Hedef URL (Href)', value: header.ourProductsHref || '/urunlerimiz', placeholder: '/urunlerimiz' }
                    ]
                  },
                  {
                    id: 'buyerPortal',
                    nameTr: 'PORTAL Butonu (Buyer Portal)',
                    isActive: header.showBuyerPortal !== false,
                    onToggle: () => onUpdateHeader({ showBuyerPortal: header.showBuyerPortal === false }),
                    hasDetails: true,
                    fields: [
                      { key: 'buyerPortalLabelTr', label: 'Türkçe Etiket', value: header.buyerPortalLabelTr || 'PORTAL', placeholder: 'PORTAL' },
                      { key: 'buyerPortalLabel', label: 'İngilizce Etiket', value: header.buyerPortalLabel || 'Portal', placeholder: 'Portal' },
                      { key: 'buyerPortalHref', label: 'Hedef URL (Href)', value: header.buyerPortalHref || '/portal', placeholder: '/portal' }
                    ]
                  },
                  {
                    id: 'themeToggle',
                    nameTr: 'Açık / Koyu Tema Değiştirme Butonu',
                    isActive: header.showThemeToggle !== false,
                    onToggle: () => onUpdateHeader({ showThemeToggle: header.showThemeToggle === false }),
                    hasDetails: false
                  },
                  {
                    id: 'langSelector',
                    nameTr: 'Dil Seçeneği Değiştirme Butonu',
                    isActive: header.showLanguageSelector !== false,
                    onToggle: () => onUpdateHeader({ showLanguageSelector: header.showLanguageSelector === false }),
                    hasDetails: false
                  }
                ].map((el) => (
                  <div
                    key={el.id}
                    className="p-3.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200/50 dark:border-slate-800/60"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span className="text-base select-none">
                          {el.id === 'home' && '🏠'}
                          {el.id === 'buyerSolutions' && '💎'}
                          {el.id === 'becomeSupplier' && '🟠'}
                          {el.id === 'becomeSalesPartner' && '🔵'}
                          {el.id === 'ourProducts' && '📦'}
                          {el.id === 'buyerPortal' && '🛡️'}
                          {el.id === 'themeToggle' && '🌓'}
                          {el.id === 'langSelector' && '🌐'}
                        </span>
                        <div>
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                            {el.nameTr}
                          </span>
                          {el.hasDetails && el.isActive && (
                            <button
                              onClick={() => setExpandedElement(expandedElement === el.id ? null : el.id)}
                              className="text-[10px] text-blue-600 dark:text-blue-400 font-bold hover:underline flex items-center gap-0.5 mt-0.5 cursor-pointer"
                            >
                              {expandedElement === el.id ? 'Detayları Gizle ↑' : 'Metin ve Linkleri Düzenle ↓'}
                            </button>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={el.onToggle}
                        className="text-blue-600 dark:text-blue-400 cursor-pointer"
                      >
                        {el.isActive ? <ToggleRight size={36} /> : <ToggleLeft size={36} className="text-slate-400" />}
                      </button>
                    </div>

                    {/* Expandable fields form for customizable details */}
                    {el.hasDetails && el.isActive && expandedElement === el.id && (
                      <div className="mt-4 pt-3 border-t border-slate-200/50 dark:border-slate-800/50 grid grid-cols-1 md:grid-cols-2 gap-3 animate-fade-in">
                        {el.fields?.map((f) => (
                          <div key={f.key} className={f.key.endsWith('Href') ? "md:col-span-2" : ""}>
                            <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block mb-1">
                              {f.label}
                            </label>
                            <input
                              type="text"
                              value={f.value}
                              placeholder={f.placeholder}
                              onChange={(e) => onUpdateHeader({ [f.key]: e.target.value })}
                              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg outline-none focus:border-blue-500 text-slate-800 dark:text-slate-100 font-sans"
                            />
                          </div>
                        ))}

                        {el.id === 'ourProducts' && (
                          <div className="md:col-span-2 pt-2">
                            <button
                              type="button"
                              onClick={() => setActiveTab('productSubmenu')}
                              className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/50 border border-blue-200 dark:border-blue-800/60 rounded-lg transition-all cursor-pointer"
                            >
                              <Boxes size={14} />
                              <span>Ürünlerimiz Alt Sekmelerini Yönet ({productSubmenuItems.filter(i => i.active !== false).length} Aktif Sektör) →</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* CARD 2: STICKY SUB-NAV ITEMS */}
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/60 rounded-2xl shadow-sm space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                    <LayoutGrid size={16} className="text-blue-500" />
                    Yapışkan Alt Menü Bağlantıları (Explore/Keşfet)
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Üst navigasyondaki "Keşfet" menüsünün altında asılı duran yapışkan alt bağlantıları yönetin, düzenleyin ve sıralayın.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleResetStickyNavDefaults}
                    className="flex items-center gap-1 text-[10px] bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-2.5 py-1 rounded-full font-bold transition-all cursor-pointer"
                    title="Varsayılan Bağlantılara Sıfırla"
                  >
                    <RotateCcw size={10} />
                    <span>Varsayılana Sıfırla</span>
                  </button>
                  <span className="text-[10px] bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 px-2.5 py-1 rounded-full font-bold">
                    {sNavItems.length} Eleman
                  </span>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-3">
                {sNavItems.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-400 dark:text-slate-500">
                    Henüz yapışkan navigasyon elemanı tanımlanmamış. Aşağıdaki formdan yeni bir eleman ekleyebilirsiniz.
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                    {sNavItems.map((item, idx) => (
                      <div
                        key={item.id}
                        className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200/60 dark:border-slate-800/60 space-y-3"
                      >
                        <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/50 pb-2">
                          <div className="flex items-center gap-2">
                            {/* Drag / Move Handles */}
                            <button
                              onClick={() => handleMoveSNav(idx, 'up')}
                              disabled={idx === 0}
                              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 disabled:opacity-20 cursor-pointer transition-all"
                              title="Yukarı Taşı"
                            >
                              <ArrowUp size={14} />
                            </button>
                            <button
                              onClick={() => handleMoveSNav(idx, 'down')}
                              disabled={idx === sNavItems.length - 1}
                              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 disabled:opacity-20 cursor-pointer transition-all"
                              title="Aşağı Taşı"
                            >
                              <ArrowDown size={14} />
                            </button>
                            <span className="text-xs font-extrabold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                              <span className="text-base">{item.icon}</span>
                              {item.labelTr} / {item.label}
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            {/* Active Toggle */}
                            <button
                              onClick={() => handleUpdateSNav(item.id, { active: !item.active })}
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold transition-all border ${item.active ? 'bg-green-100 border-green-200 text-green-700 dark:bg-green-950/40 dark:border-green-900/40 dark:text-green-300' : 'bg-slate-100 border-slate-200 text-slate-500 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400'}`}
                            >
                              {item.active ? 'Aktif' : 'Pasif'}
                            </button>
                            <button
                              onClick={() => handleDeleteSNav(item.id)}
                              className="p-1.5 text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900 cursor-pointer"
                              title="Sil"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        {/* Edit fields in 2 columns */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block mb-0.5">Türkçe İsim (labelTr)</label>
                            <input
                              type="text"
                              value={item.labelTr}
                              onChange={(e) => handleUpdateSNav(item.id, { labelTr: e.target.value })}
                              className="w-full px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg outline-none focus:border-blue-500"
                              placeholder="Örn: Hakkımızda"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block mb-0.5">İngilizce İsim (label)</label>
                            <input
                              type="text"
                              value={item.label}
                              onChange={(e) => handleUpdateSNav(item.id, { label: e.target.value })}
                              className="w-full px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg outline-none focus:border-blue-500"
                              placeholder="Örn: About Us"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block mb-0.5">Yönlendirme Linki (Href)</label>
                            <input
                              type="text"
                              value={item.href}
                              onChange={(e) => handleUpdateSNav(item.id, { href: e.target.value })}
                              className="w-full px-2.5 py-1.5 text-xs font-mono text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg outline-none focus:border-blue-500"
                              placeholder="Örn: /#about"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block mb-0.5">İkon Emoji</label>
                            <div className="flex gap-1">
                              <input
                                type="text"
                                value={item.icon}
                                onChange={(e) => handleUpdateSNav(item.id, { icon: e.target.value })}
                                className="w-16 text-center px-2 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg outline-none focus:border-blue-500"
                                maxLength={2}
                              />
                              <div className="flex-1 flex flex-wrap gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg items-center overflow-x-auto">
                                {['🏢', '📝', '📊', '⚙️', '📦', '🤝', '🌐', 'ℹ️', '📞'].map(em => (
                                  <button
                                    key={em}
                                    onClick={() => handleUpdateSNav(item.id, { icon: em })}
                                    className={`w-6 h-6 text-sm flex items-center justify-center rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer ${item.icon === em ? 'bg-blue-100 dark:bg-blue-900/40 border border-blue-300' : ''}`}
                                  >
                                    {em}
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="md:col-span-2">
                            <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block mb-0.5">Türkçe Açıklama (desc)</label>
                            <input
                              type="text"
                              value={item.desc || ''}
                              onChange={(e) => handleUpdateSNav(item.id, { desc: e.target.value })}
                              className="w-full px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg outline-none focus:border-blue-500"
                              placeholder="Açıklama (Mega menü için)"
                            />
                          </div>

                          <div className="md:col-span-2">
                            <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block mb-0.5">İngilizce Açıklama (descEn)</label>
                            <input
                              type="text"
                              value={item.descEn || ''}
                              onChange={(e) => handleUpdateSNav(item.id, { descEn: e.target.value })}
                              className="w-full px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg outline-none focus:border-blue-500"
                              placeholder="Description in English"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Add New Item Form */}
              <div className="p-5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-850 space-y-4">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">Yeni Yapışkan Navigasyon Elemanı Ekle</span>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">Türkçe İsim *</label>
                    <input
                      type="text"
                      value={newSNavLabelTr}
                      onChange={(e) => setNewSNavLabelTr(e.target.value)}
                      placeholder="Örn: Duyurular"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">İngilizce İsim *</label>
                    <input
                      type="text"
                      value={newSNavLabel}
                      onChange={(e) => setNewSNavLabel(e.target.value)}
                      placeholder="Örn: Our Services"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">Yönlendirme Linki (Href) *</label>
                    <input
                      type="text"
                      value={newSNavHref}
                      onChange={(e) => setNewSNavHref(e.target.value)}
                      placeholder="Örn: /#services"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-850 dark:text-slate-100 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none font-mono"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">İkon Emoji</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newSNavIcon}
                        onChange={(e) => setNewSNavIcon(e.target.value)}
                        placeholder="🏢"
                        className="w-16 px-3 py-2 text-xs text-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none"
                        maxLength={2}
                      />
                      <div className="flex-1 flex flex-wrap gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg items-center overflow-x-auto">
                        {['🏢', '📝', '📊', '⚙️', '📦', '🤝', '🌐', 'ℹ️', '📞'].map(em => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => setNewSNavIcon(em)}
                            className={`w-6 h-6 text-sm flex items-center justify-center rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer ${newSNavIcon === em ? 'bg-blue-100 dark:bg-blue-900/40 border border-blue-300' : ''}`}
                          >
                            {em}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">Türkçe Açıklama (desc)</label>
                    <input
                      type="text"
                      value={newSNavDesc}
                      onChange={(e) => setNewSNavDesc(e.target.value)}
                      placeholder="Mega menüde gösterilecek açıklama metni..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">İngilizce Açıklama (descEn)</label>
                    <input
                      type="text"
                      value={newSNavDescEn}
                      onChange={(e) => setNewSNavDescEn(e.target.value)}
                      placeholder="Description in English for mega menu..."
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    onClick={handleAddSNav}
                    disabled={!newSNavLabelTr.trim() || !newSNavLabel.trim() || !newSNavHref.trim()}
                    className="flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:hover:bg-blue-600 transition-all rounded-lg shadow-sm shadow-blue-600/10 cursor-pointer active:scale-95"
                  >
                    <Plus size={14} />
                    Yeni Navigasyon Ekle
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Real Web Site Preview Mockup */}
          <div className="space-y-6">
            <div className="p-6 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl space-y-6 flex flex-col justify-between shadow-sm">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Web Sitesi Önizlemesi</h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed font-sans">Header barının ve yapışkan menüsünün anlık canlı simulasyonu.</p>
                </div>
              </div>

              {/* Web Header Preview exactly as on the live website */}
              <div className={`p-5 rounded-2xl border transition-all duration-300 relative overflow-hidden ${previewTheme === 'light' ? 'bg-slate-100 border-slate-200 text-slate-900' : 'bg-slate-950 border-white/5 text-slate-100'}`}>
                
                {/* Simulated Main Nav Header */}
                <div className="flex flex-col gap-4 border-b border-dashed pb-4 border-slate-400/20">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                    
                    {/* Logo Mock */}
                    <div className="flex items-center gap-1.5 flex-shrink-0 select-none">
                      <div className="w-6 h-6 rounded bg-teal-500 flex items-center justify-center text-[10px] text-slate-900 font-black">EX</div>
                      <span className="text-xs font-black tracking-tight">EXIMERA</span>
                    </div>

                    {/* Desktop Navigation Links Middle */}
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {header.showHomeLink !== false && (
                        <div className={`px-2 py-1 rounded text-[10px] font-bold ${previewTheme === 'light' ? 'bg-slate-200 text-slate-800' : 'bg-white/5 text-white'}`}>
                          {previewLanguage === 'tr' ? (header.homeLinkLabelTr || 'Anasayfa') : (header.homeLinkLabel || 'Home')}
                        </div>
                      )}
                      
                      {header.showExploreMenu !== false && (
                        <div className="flex items-center gap-0.5 px-2 py-1 text-[10px] font-bold opacity-70">
                          <span>
                            {previewLanguage === 'tr'
                              ? (header.exploreMenuLabelTr || 'Keşfet')
                              : (header.exploreMenuLabel || 'Explore')}
                          </span>
                          <ChevronDown size={10} />
                        </div>
                      )}
                    </div>

                    {/* Right Hand interactive toggles */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      
                      {/* Interactive Açık/Koyu Butonu */}
                      {header.showThemeToggle !== false && (
                        <div className={`flex items-center p-0.5 rounded-full border ${previewTheme === 'dark' ? 'bg-slate-900 border-white/10' : 'bg-slate-200 border-slate-300'}`}>
                          <button
                            onClick={() => setPreviewTheme('dark')}
                            className={`p-1 rounded-full ${previewTheme === 'dark' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}
                            title="Dark Mode"
                          >
                            <Moon size={10} />
                          </button>
                          <button
                            onClick={() => setPreviewTheme('light')}
                            className={`p-1 rounded-full ${previewTheme === 'light' ? 'bg-white text-slate-900' : 'text-slate-400'}`}
                            title="Light Mode"
                          >
                            <Sun size={10} />
                          </button>
                        </div>
                      )}

                      {/* Interactive Dil seçeneği butonu */}
                      {header.showLanguageSelector !== false && (
                        <button
                          onClick={() => setPreviewLanguage(previewLanguage === 'tr' ? 'en' : 'tr')}
                          className={`flex items-center gap-1 px-2 py-1 rounded border text-[10px] font-bold ${previewTheme === 'light' ? 'bg-white border-slate-300 hover:bg-slate-50' : 'bg-white/5 border-white/10 hover:bg-white/10'}`}
                          title="Dili Değiştir (TR/EN)"
                        >
                          <Globe size={10} />
                          <span>{previewLanguage.toUpperCase()}</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Portal Buttons Row */}
                  {header.showPortalButtons !== false && (
                    <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                      {header.showBecomeSupplier !== false && (
                        <div className="flex items-center gap-1 px-2 py-1 rounded text-[9px] font-bold text-white bg-orange-600 cursor-pointer">
                          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
                          <span>{previewLanguage === 'tr' ? (header.becomeSupplierLabelTr || 'Tedarikçimiz Ol') : (header.becomeSupplierLabel || 'Become Our Supplier')}</span>
                        </div>
                      )}

                      {header.showBecomeSalesPartner !== false && (
                        <div className={`flex items-center gap-1 px-2 py-1 rounded text-[9px] font-bold border cursor-pointer ${previewTheme === 'light' ? 'bg-slate-900 border-slate-900 text-white' : 'bg-blue-950 border-blue-900 text-blue-50'}`}>
                          <span className="w-1 h-1 rounded-full bg-blue-400"></span>
                          <span>{previewLanguage === 'tr' ? (header.becomeSalesPartnerLabelTr || 'Satış Partnerimiz Ol') : (header.becomeSalesPartnerLabel || 'Become Our Sales Partner')}</span>
                        </div>
                      )}

                      {header.showOurProducts !== false && (
                        <div className={`flex items-center gap-1 px-2 py-1 rounded text-[9px] font-bold border cursor-pointer ${previewTheme === 'light' ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-emerald-950/40 border-emerald-900/40 text-emerald-300'}`}>
                          <span>📦</span>
                          <span>{previewLanguage === 'tr' ? (header.ourProductsLabelTr || 'Ürünlerimiz') : (header.ourProductsLabel || 'Our Products')}</span>
                        </div>
                      )}

                      {header.showBuyerPortal !== false && (
                        <div className={`flex items-center gap-1 px-2 py-1 rounded text-[9px] font-bold border cursor-pointer ${previewTheme === 'light' ? 'bg-[#0B1F3A] text-white' : 'bg-blue-600 text-white'}`}>
                          <span>🛡️</span>
                          <span>{previewLanguage === 'tr' ? (header.buyerPortalLabelTr || 'PORTAL') : (header.buyerPortalLabel || 'Portal')}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* The Sticky Sub-Nav Section (Exactly styled as on eximeratrade.com Header.tsx) */}
                <div className="pt-4 pb-1 text-center">
                  <span className="text-[8px] font-extrabold uppercase tracking-widest text-slate-400 block mb-3">
                    ÜST STICKY NAVİGASYON BAR (KEŞFET)
                  </span>
                  
                  <div className={`flex flex-col gap-2 p-3 rounded-xl border ${previewTheme === 'light' ? 'bg-white border-slate-200/80 shadow-xs' : 'bg-slate-900/60 border-white/5'}`}>
                    {sNavItems.filter((s: any) => s.active).length === 0 ? (
                      <span className="text-[10px] text-slate-400 italic">Aktif yapışkan eleman bulunmuyor</span>
                    ) : (
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        {sNavItems.filter((s: any) => s.active).map((child: any) => (
                          <div
                            key={child.id}
                            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-bold border transition-all cursor-pointer ${
                              previewTheme === 'light'
                                ? "bg-slate-50 border-slate-200 text-slate-700 hover:text-blue-600"
                                : "bg-slate-900 border-white/5 text-slate-300 hover:text-white"
                            }`}
                          >
                            <span className="text-xs select-none" aria-hidden="true">{child.icon}</span>
                            <span>{previewLanguage === 'tr' ? (child.labelTr || child.label) : child.label}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Informational Guidelines Card */}
              <div className="p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-100 dark:border-blue-900/40 rounded-xl space-y-2">
                <span className="text-xs font-extrabold text-blue-900 dark:text-blue-300 flex items-center gap-1.5">
                  ℹ️ Tasarım Prensipleri & Simulasyon
                </span>
                <p className="text-[11px] text-blue-700 dark:text-blue-400 leading-relaxed font-sans">
                  Simulatörün sağ üstündeki <b>Tema (🌓)</b> ve <b>Dil (🌐)</b> butonlarına tıklayarak, yaptığınız düzenlemelerin hem açık/koyu moddaki görünümünü hem de Türkçe ve İngilizce dillerindeki canlı çevirilerini test edebilirsiniz.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PRODUCT SUBMENU ITEMS BUILDER */}
      {activeTab === 'productSubmenu' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Editor Side */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Main Product Submenu Management Card */}
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/60 rounded-2xl shadow-sm space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-150 dark:border-slate-800 pb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                    <Boxes size={18} className="text-blue-500" />
                    Ürünlerimiz Alt Sekmeleri Yönetimi
                  </h3>
                  <p className="text-[11px] text-slate-500 mt-1 max-w-xl">
                    "Ürünlerimiz" sekmesine tıklandığında veya ürün/sektör sayfalarında açılan yatay alt sekmeleri (Tüm Sektörler, Endüstriyel Tarım Ürünleri, Metal ve Metalurji vb.) oluşturun, düzenleyin, aktif/pasif yapın ve sıralayın.
                  </p>
                </div>
                
                <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
                  <span className="text-[10px] bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 px-3 py-1 rounded-full font-bold">
                    {productSubmenuItems.filter(i => i.active !== false).length} / {productSubmenuItems.length} Aktif Sekme
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (onNavigateToIconLibrary) {
                        onNavigateToIconLibrary();
                      }
                    }}
                    className="flex items-center gap-1.5 text-[10px] font-bold text-amber-700 dark:text-amber-400 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/40 px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-800 transition-all cursor-pointer shadow-xs"
                    title="İkon ve Emoji Kütüphanesini Yönet"
                  >
                    <Smile size={13} className="text-amber-600 dark:text-amber-400" />
                    <span>İkon Emoji Kütüphanesi ({effectiveIconLibrary.length})</span>
                  </button>
                  <button
                    onClick={handleResetProductSubmenuDefaults}
                    className="flex items-center gap-1 text-[10px] font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer"
                    title="Varsayılan Sektör Listesini Geri Yükle"
                  >
                    <RotateCcw size={12} />
                    <span>Sıfırla</span>
                  </button>
                </div>
              </div>

              {/* Submenu Items List */}
              <div className="space-y-3">
                {productSubmenuItems.length === 0 ? (
                  <div className="text-center py-10 text-xs text-slate-400 dark:text-slate-500 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                    Henüz ürün alt sekmesi tanımlanmamış. Aşağıdaki formdan yeni sekme ekleyebilir veya "Sıfırla" butonu ile varsayılan sektörleri yükleyebilirsiniz.
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                    {productSubmenuItems.map((item, idx) => {
                      const isActive = item.active !== false;
                      return (
                        <div
                          key={item.id}
                          className={`p-4 rounded-xl border transition-all space-y-3 ${
                            isActive
                              ? 'bg-slate-50 dark:bg-slate-950 border-slate-200/70 dark:border-slate-800/70'
                              : 'bg-slate-100/60 dark:bg-slate-950/40 border-slate-200/40 dark:border-slate-850 opacity-60'
                          }`}
                        >
                          {/* Item Top Bar */}
                          <div className="flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800/50 pb-2.5">
                            <div className="flex items-center gap-2">
                              {/* Reorder Buttons */}
                              <div className="flex items-center">
                                <button
                                  onClick={() => handleMoveProductSubmenuItem(idx, 'up')}
                                  disabled={idx === 0}
                                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 disabled:opacity-20 cursor-pointer transition-all"
                                  title="Yukarı Taşı"
                                >
                                  <ArrowUp size={14} />
                                </button>
                                <button
                                  onClick={() => handleMoveProductSubmenuItem(idx, 'down')}
                                  disabled={idx === productSubmenuItems.length - 1}
                                  className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 disabled:opacity-20 cursor-pointer transition-all"
                                  title="Aşağı Taşı"
                                >
                                  <ArrowDown size={14} />
                                </button>
                              </div>

                              <span className="text-xs font-mono font-bold text-slate-400 w-5">#{idx + 1}</span>
                              
                              <span className="text-base select-none">{item.icon || '📦'}</span>
                              
                              <div>
                                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                                  {item.labelTr || item.label}
                                </span>
                                {item.label && item.label !== item.labelTr && (
                                  <span className="text-[10px] text-slate-400 ml-1.5 font-normal">
                                    ({item.label})
                                  </span>
                                )}
                              </div>

                              {item.badge && (
                                <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 ml-1">
                                  {item.badge}
                                </span>
                              )}
                            </div>

                            {/* Item Actions */}
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleToggleProductSubmenuItem(item.id)}
                                className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer"
                                title={isActive ? "Sekmeyi Pasife Al" : "Sekmeyi Aktife Al"}
                              >
                                {isActive ? (
                                  <>
                                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">Aktif</span>
                                    <ToggleRight size={28} className="text-blue-600 dark:text-blue-400" />
                                  </>
                                ) : (
                                  <>
                                    <span className="text-[10px] text-slate-400">Pasif</span>
                                    <ToggleLeft size={28} className="text-slate-400" />
                                  </>
                                )}
                              </button>

                              <button
                                onClick={() => handleDeleteProductSubmenuItem(item.id)}
                                className="p-1 text-slate-400 hover:text-red-500 dark:hover:text-red-400 transition-colors cursor-pointer ml-1"
                                title="Bu Alt Sekmeyi Sil"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>

                          {/* Item Edit Fields Grid */}
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                            <div>
                              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block mb-1">
                                Türkçe Başlık (labelTr) *
                              </label>
                              <input
                                type="text"
                                value={item.labelTr || ''}
                                onChange={(e) => handleUpdateProductSubmenuItem(item.id, { labelTr: e.target.value })}
                                className="w-full px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg outline-none focus:border-blue-500"
                                placeholder="Örn: Endüstriyel Tarım Ürünleri"
                              />
                            </div>

                            <div>
                              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block mb-1">
                                İngilizce Başlık (label)
                              </label>
                              <input
                                type="text"
                                value={item.label || ''}
                                onChange={(e) => handleUpdateProductSubmenuItem(item.id, { label: e.target.value })}
                                className="w-full px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg outline-none focus:border-blue-500"
                                placeholder="Örn: Industrial Agricultural Products"
                              />
                            </div>

                            <div>
                              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block mb-1">
                                Yönlendirme Linki (Href) *
                              </label>
                              <input
                                type="text"
                                value={item.href || ''}
                                onChange={(e) => handleUpdateProductSubmenuItem(item.id, { href: e.target.value })}
                                className="w-full px-2.5 py-1.5 text-xs font-mono text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg outline-none focus:border-blue-500"
                                placeholder="Örn: /endustriyel-tarim-urunleri"
                              />
                            </div>

                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                                  İkon Emoji *
                                </label>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setIconPickerTarget({
                                      type: 'item',
                                      itemId: item.id,
                                      title: item.labelTr || item.label,
                                      currentIcon: item.icon,
                                    })
                                  }
                                  className="text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
                                >
                                  <Smile size={11} />
                                  <span>Kütüphaneden Seç</span>
                                </button>
                              </div>
                              <div className="flex gap-1.5 items-center">
                                <input
                                  type="text"
                                  value={item.icon || '📦'}
                                  onChange={(e) => handleUpdateProductSubmenuItem(item.id, { icon: e.target.value })}
                                  className="w-11 text-center px-1.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg outline-none focus:border-blue-500"
                                  maxLength={3}
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    setIconPickerTarget({
                                      type: 'item',
                                      itemId: item.id,
                                      title: item.labelTr || item.label,
                                      currentIcon: item.icon,
                                    })
                                  }
                                  className="px-2 py-1.5 text-[11px] font-bold bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800/80 rounded-lg flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                  title="İkon Emoji Kütüphanesini Aç"
                                >
                                  <Smile size={12} />
                                  <span>Kütüphane</span>
                                </button>
                                <div className="flex-1 flex flex-wrap gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg items-center overflow-x-auto max-h-9">
                                  {effectiveIconLibrary.slice(0, 16).map((ico) => (
                                    <button
                                      key={ico.id}
                                      type="button"
                                      onClick={() => handleUpdateProductSubmenuItem(item.id, { icon: ico.symbol })}
                                      className={`w-6 h-6 text-xs flex items-center justify-center rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer ${item.icon === ico.symbol ? 'bg-blue-100 dark:bg-blue-900/40 border border-blue-400 font-bold' : ''}`}
                                      title={ico.name}
                                    >
                                      {ico.symbol}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>

                            <div>
                              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block mb-1">
                                Rozet / Etiket (Opsiyonel)
                              </label>
                              <input
                                type="text"
                                value={item.badge || ''}
                                onChange={(e) => handleUpdateProductSubmenuItem(item.id, { badge: e.target.value })}
                                className="w-full px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg outline-none focus:border-blue-500"
                                placeholder="Örn: YENİ, TREND, POPÜLER"
                              />
                            </div>

                            <div>
                              <label className="text-[10px] font-bold text-slate-400 dark:text-slate-500 block mb-1">
                                Kısa Açıklama (Opsiyonel)
                              </label>
                              <input
                                type="text"
                                value={item.desc || ''}
                                onChange={(e) => handleUpdateProductSubmenuItem(item.id, { desc: e.target.value })}
                                className="w-full px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg outline-none focus:border-blue-500"
                                placeholder="Opsiyonel kategori açıklaması"
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Add New Product Submenu Item Form */}
              <div className="p-5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex items-center gap-2">
                  <Plus size={16} className="text-blue-500" />
                  <span className="text-xs font-bold text-slate-900 dark:text-slate-100">Yeni Ürün Alt Sekmesi Ekle</span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">Türkçe Başlık *</label>
                    <input
                      type="text"
                      value={newPSubLabelTr}
                      onChange={(e) => setNewPSubLabelTr(e.target.value)}
                      placeholder="Örn: Maden & Mermer"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">İngilizce Başlık</label>
                    <input
                      type="text"
                      value={newPSubLabel}
                      onChange={(e) => setNewPSubLabel(e.target.value)}
                      placeholder="Örn: Mining & Marble"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">Hedef URL (Href) *</label>
                    <input
                      type="text"
                      value={newPSubHref}
                      onChange={(e) => setNewPSubHref(e.target.value)}
                      placeholder="Örn: /mermer veya /urunlerimiz?category=maden"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none font-mono"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400">İkon Emoji</label>
                      <button
                        type="button"
                        onClick={() =>
                          setIconPickerTarget({
                            type: 'new',
                            title: newPSubLabelTr || 'Yeni Ürün Alt Sekmesi',
                            currentIcon: newPSubIcon,
                          })
                        }
                        className="text-[10px] font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Smile size={11} />
                        <span>Kütüphaneden Seç</span>
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newPSubIcon}
                        onChange={(e) => setNewPSubIcon(e.target.value)}
                        placeholder="📦"
                        className="w-14 px-2 py-2 text-xs text-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none"
                        maxLength={3}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setIconPickerTarget({
                            type: 'new',
                            title: newPSubLabelTr || 'Yeni Ürün Alt Sekmesi',
                            currentIcon: newPSubIcon,
                          })
                        }
                        className="px-2.5 py-1 text-xs font-bold bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Smile size={13} />
                        <span>Kütüphane</span>
                      </button>
                      <div className="flex-1 flex flex-wrap gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg items-center overflow-x-auto">
                        {['📦', '🌱', '🔥', '🧪', '🥤', '🌾', '💿', '🪵', '🧱', '🏛️', '🪨', '✂️', '⚙️', '💎', '🍎', '⚡'].map(em => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => setNewPSubIcon(em)}
                            className={`w-6 h-6 text-xs flex items-center justify-center rounded hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer ${newPSubIcon === em ? 'bg-blue-100 dark:bg-blue-900/40 border border-blue-400' : ''}`}
                          >
                            {em}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-1">Rozet / Badge (Opsiyonel)</label>
                    <input
                      type="text"
                      value={newPSubBadge}
                      onChange={(e) => setNewPSubBadge(e.target.value)}
                      placeholder="Örn: YENİ, TREND"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 focus:ring-1 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    />
                  </div>

                  <div className="flex items-end">
                    <button
                      onClick={handleAddProductSubmenuItem}
                      disabled={!newPSubLabelTr.trim() || !newPSubHref.trim()}
                      className="w-full flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:hover:bg-blue-600 transition-all rounded-lg shadow-sm shadow-blue-600/10 cursor-pointer active:scale-95 h-[34px]"
                    >
                      <Plus size={14} />
                      <span>Alt Sekmeyi Ekle</span>
                    </button>
                  </div>
                </div>

                {/* Quick Presets for Common Categories */}
                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/60">
                  <span className="text-[10px] font-bold text-slate-400 block mb-1.5">Hızlı Şablonlar:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { icon: '📦', labelTr: 'Tüm Sektörler', label: 'All Sectors', href: '/tum-sektorler' },
                      { icon: '🌱', labelTr: 'Endüstriyel Tarım Ürünleri', label: 'Industrial Agricultural Products', href: '/endustriyel-tarim-urunleri' },
                      { icon: '🔥', labelTr: 'Metal ve Metalurji', label: 'Metal & Metallurgy', href: '/metal-ve-metalurji' },
                      { icon: '🧪', labelTr: 'Kimya', label: 'Chemical', href: '/kimya-urunleri' },
                      { icon: '🥤', labelTr: 'Plastik', label: 'Plastics', href: '/plastik' },
                      { icon: '🌾', labelTr: 'Gübre', label: 'Fertilizers', href: '/gubre' },
                      { icon: '💿', labelTr: 'Kauçuk', label: 'Rubber', href: '/kaucuk' },
                      { icon: '🪵', labelTr: 'Yapı Malzemeleri', label: 'Construction Materials', href: '/yapi-malzemeleri' },
                      { icon: '🧱', labelTr: 'Çimento', label: 'Cement', href: '/cimento' },
                      { icon: '🏛️', labelTr: 'Mermer', label: 'Marble', href: '/mermer' },
                      { icon: '🪨', labelTr: 'Klinker', label: 'Clinker', href: '/klinker' },
                      { icon: '✂️', labelTr: 'Tekstil', label: 'Textile', href: '/urunlerimiz?category=textile' }
                    ].map(preset => (
                      <button
                        key={preset.href}
                        type="button"
                        onClick={() => {
                          setNewPSubIcon(preset.icon);
                          setNewPSubLabelTr(preset.labelTr);
                          setNewPSubLabel(preset.label);
                          setNewPSubHref(preset.href);
                        }}
                        className="text-[10px] flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-400 hover:text-blue-600 transition-all cursor-pointer"
                      >
                        <span>{preset.icon}</span>
                        <span>{preset.labelTr}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Real Web Site Preview Mockup */}
          <div className="space-y-6">
            <div className="p-6 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl space-y-6 flex flex-col justify-between shadow-sm">
              <div className="flex items-center justify-between">
                <div className="space-y-1">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Canlı Ürünler Alt Barı Önizlemesi</h4>
                  <p className="text-[11px] text-slate-500 leading-relaxed font-sans">
                    Ziyaretçilerin web sitesinde göreceği yatay ürün alt sekmelerinin anlık interaktif simulasyonu.
                  </p>
                </div>
              </div>

              {/* Web Header Preview with Product Subbar */}
              <div className={`p-5 rounded-2xl border transition-all duration-300 relative overflow-hidden ${previewTheme === 'light' ? 'bg-slate-100 border-slate-200 text-slate-900' : 'bg-slate-950 border-white/5 text-slate-100'}`}>
                
                {/* Simulated Main Nav Header */}
                <div className="flex flex-col gap-4 border-b border-dashed pb-4 border-slate-400/20">
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                    
                    {/* Logo Mock */}
                    <div className="flex items-center gap-1.5 flex-shrink-0 select-none">
                      <div className="w-6 h-6 rounded bg-teal-500 flex items-center justify-center text-[10px] text-slate-900 font-black">EX</div>
                      <span className="text-xs font-black tracking-tight">EXIMERA</span>
                    </div>

                    {/* Desktop Navigation Links Middle */}
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <div className={`px-2 py-1 rounded text-[10px] font-bold ${previewTheme === 'light' ? 'bg-slate-200 text-slate-800' : 'bg-white/5 text-white'}`}>
                        {previewLanguage === 'tr' ? 'Anasayfa' : 'Home'}
                      </div>
                      
                      {/* Highlighted Products Button */}
                      <div className="flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-extrabold bg-blue-600 text-white shadow-sm shadow-blue-600/30">
                        <span>📦</span>
                        <span>{previewLanguage === 'tr' ? (header.ourProductsLabelTr || 'Ürünlerimiz') : (header.ourProductsLabel || 'Our Products')}</span>
                      </div>
                    </div>

                    {/* Right Hand interactive toggles */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {/* Theme Toggle in preview */}
                      <div className={`flex items-center p-0.5 rounded-full border ${previewTheme === 'dark' ? 'bg-slate-900 border-white/10' : 'bg-slate-200 border-slate-300'}`}>
                        <button
                          onClick={() => setPreviewTheme('dark')}
                          className={`p-1 rounded-full ${previewTheme === 'dark' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}
                          title="Dark Mode"
                        >
                          <Moon size={11} />
                        </button>
                        <button
                          onClick={() => setPreviewTheme('light')}
                          className={`p-1 rounded-full ${previewTheme === 'light' ? 'bg-amber-500 text-white' : 'text-slate-400'}`}
                          title="Light Mode"
                        >
                          <Sun size={11} />
                        </button>
                      </div>

                      {/* Language Switcher in preview */}
                      <button
                        onClick={() => setPreviewLanguage(previewLanguage === 'tr' ? 'en' : 'tr')}
                        className={`flex items-center gap-1 px-2 py-1 rounded text-[9px] font-bold border ${previewTheme === 'light' ? 'bg-white border-slate-200 text-slate-700' : 'bg-slate-900 border-slate-700 text-slate-200'}`}
                      >
                        <Globe size={10} />
                        <span>{previewLanguage.toUpperCase()}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* The Product Subbar Simulator */}
                <div className="pt-4 pb-1">
                  <span className="text-[8px] font-extrabold uppercase tracking-widest text-slate-400 block mb-2 text-center">
                    ÜRÜNLERİMİZ AKTİF ALT SEKME BARI
                  </span>
                  
                  <div className={`flex flex-col gap-2 p-3 rounded-xl border transition-all ${previewTheme === 'light' ? 'bg-white/90 border-slate-200 shadow-xs' : 'bg-slate-900/80 border-white/10'}`}>
                    {productSubmenuItems.filter(s => s.active !== false).length === 0 ? (
                      <span className="text-[10px] text-slate-400 italic text-center py-2">Aktif ürün alt sekmesi bulunmuyor</span>
                    ) : (
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        {productSubmenuItems.filter(s => s.active !== false).map((child) => {
                          const isSelected = selectedPreviewSubmenuId === child.id;
                          const title = previewLanguage === 'tr' ? (child.labelTr || child.label) : (child.label || child.labelTr);
                          return (
                            <button
                              key={child.id}
                              type="button"
                              onClick={() => setSelectedPreviewSubmenuId(isSelected ? null : child.id)}
                              className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all cursor-pointer hover:scale-[1.03] ${
                                isSelected
                                  ? previewTheme === 'light'
                                    ? "bg-blue-600 border-blue-600 text-white shadow-md shadow-blue-600/20"
                                    : "bg-blue-500 border-blue-500 text-white shadow-md shadow-blue-500/30"
                                  : previewTheme === 'light'
                                    ? "bg-slate-50 border-slate-200/80 text-slate-700 hover:text-blue-600 hover:border-blue-300 hover:bg-white"
                                    : "bg-slate-900/60 border-white/5 text-slate-300 hover:text-white hover:border-white/20 hover:bg-slate-900"
                              }`}
                            >
                              <span className="text-xs select-none" aria-hidden="true">{child.icon}</span>
                              <span>{title}</span>
                              {child.badge && (
                                <span className="text-[8px] px-1 py-0.2 rounded-full font-bold bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300 ml-0.5">
                                  {child.badge}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <p className="text-[9px] text-slate-400 text-center mt-2">
                    💡 Önizleme butonlarına tıklayarak aktif durum renklerini ve yazılarını test edebilirsiniz.
                  </p>
                </div>
              </div>

              {/* Informational Guidelines Card */}
              <div className="p-4 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/40 rounded-xl space-y-2">
                <span className="text-xs font-extrabold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                  <Sparkles size={14} className="text-emerald-600 dark:text-emerald-400" />
                  Otomatik Eşzamanlama
                </span>
                <p className="text-[11px] text-emerald-800 dark:text-emerald-400 leading-relaxed font-sans">
                  Burada yaptığınız değişiklikler (yeni sektör ekleme, sıralama, isim ve link güncelleme, aktif/pasif yapma) hem masaüstü yapışkan barda hem de mobil açılır menüde anında geçerli olur.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'footer' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Footer Builder Left */}
          <div className="lg:col-span-2 space-y-6">
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/60 rounded-2xl shadow-sm space-y-6">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                <LayoutGrid size={16} className="text-blue-500" />
                Alt Bilgi Sütun Yapısı ve Bülten Kaydı
              </h3>

              <div className="space-y-4">
                <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-900">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">E-Bülten Kayıt Formunu Göster</span>
                    <p className="text-[10px] text-slate-500 leading-none">Alt bilgide e-posta bülten kaydı toplar.</p>
                  </div>
                  <button
                    onClick={() => onUpdateFooter({ showNewsletter: !footer.showNewsletter })}
                    className="text-blue-600 dark:text-blue-400 cursor-pointer"
                  >
                    {footer.showNewsletter ? <ToggleRight size={36} /> : <ToggleLeft size={36} className="text-slate-400" />}
                  </button>
                </div>

                <div className="flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-900">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Sosyal Medya İkonlarını Göster</span>
                    <p className="text-[10px] text-slate-500 leading-none">LinkedIn, YouTube, Twitter ikonlarını etkinleştirir.</p>
                  </div>
                  <button
                    onClick={() => onUpdateFooter({ showSocialIcons: !footer.showSocialIcons })}
                    className="text-blue-600 dark:text-blue-400 cursor-pointer"
                  >
                    {footer.showSocialIcons ? <ToggleRight size={36} /> : <ToggleLeft size={36} className="text-slate-400" />}
                  </button>
                </div>

                <div className="space-y-2 col-span-2">
                  <label className="text-xs font-bold text-slate-500 dark:text-slate-400">Telif Hakkı (Copyright) Metni</label>
                  <input
                    type="text"
                    value={footer.copyrightText}
                    onChange={(e) => onUpdateFooter({ copyrightText: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-slate-800 dark:text-slate-200"
                  />
                </div>

                {/* Sosyal Medya Bağlantıları ve Yönetimi */}
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-4">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-extrabold text-slate-900 dark:text-slate-50">Sosyal Medya Hesapları & Bağlantıları</span>
                    <p className="text-[10px] text-slate-500">Platform bağlantı adreslerini girin ve aktif etmek istediklerinizi yanlarındaki butonlardan aktif edin.</p>
                  </div>

                  <div className="space-y-3">
                    {[
                      { id: 'linkedin' as const, name: 'LinkedIn', icon: Linkedin, color: 'text-[#0a66c2] bg-[#0a66c2]/10 dark:bg-[#0a66c2]/20', placeholder: 'https://linkedin.com/company/eximera-trade' },
                      { id: 'youtube' as const, name: 'YouTube', icon: Youtube, color: 'text-[#ff0000] bg-[#ff0000]/10 dark:bg-[#ff0000]/20', placeholder: 'https://youtube.com' },
                      { id: 'twitter' as const, name: 'X (Twitter)', icon: Twitter, color: 'text-slate-900 dark:text-white bg-slate-500/10 dark:bg-white/10', placeholder: 'https://x.com' },
                      { id: 'facebook' as const, name: 'Facebook', icon: Facebook, color: 'text-[#1877f2] bg-[#1877f2]/10 dark:bg-[#1877f2]/20', placeholder: 'https://facebook.com' },
                      { id: 'instagram' as const, name: 'Instagram', icon: Instagram, color: 'text-[#e1306c] bg-[#e1306c]/10 dark:bg-[#e1306c]/20', placeholder: 'https://instagram.com' }
                    ].map((platform) => {
                      const social = getSocialValue(platform.id);
                      return (
                        <div key={platform.id} className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800/80 rounded-xl">
                          <div className={`w-8 h-8 rounded-lg ${platform.color} flex items-center justify-center flex-shrink-0`}>
                            <platform.icon size={16} />
                          </div>
                          
                          <div className="flex-1 min-w-0">
                            <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 block mb-0.5">{platform.name}</label>
                            <input
                              type="text"
                              value={social.url}
                              placeholder={platform.placeholder}
                              onChange={(e) => handleUpdateSocial(platform.id, { url: e.target.value })}
                              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg outline-none text-slate-850 dark:text-slate-200 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                            />
                          </div>

                          <div className="flex flex-col items-center justify-center gap-1 flex-shrink-0 px-1">
                            <span className="text-[8px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Durum</span>
                            <button
                              type="button"
                              onClick={() => handleUpdateSocial(platform.id, { active: !social.active })}
                              className={`w-10 h-6 rounded-full transition-colors relative cursor-pointer ${social.active ? 'bg-blue-600' : 'bg-slate-250 dark:bg-slate-800'}`}
                            >
                              <span className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${social.active ? 'translate-x-4' : 'translate-x-0'}`} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Column configuration */}
            <div className="p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800/60 rounded-2xl shadow-sm space-y-4">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">Alt Bilgi Menü Sütunları</span>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {footer.columns.map((col) => (
                  <div key={col.id} className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-900 space-y-3">
                    <span className="text-xs font-bold text-slate-900 dark:text-white block border-b border-slate-200 dark:border-slate-800 pb-1.5">{col.title}</span>
                    <ul className="space-y-1.5 text-[10px] text-slate-400 font-medium">
                      {col.links.slice(0, 3).map((l, idx) => (
                        <li key={idx} className="truncate">• {l.label}</li>
                      ))}
                      {col.links.length > 3 && <li className="text-[9px] text-blue-500">+ {col.links.length - 3} diğer bağlantı</li>}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Staging Footer View */}
          <div className="p-6 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-2xl space-y-6 flex flex-col justify-between">
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest">Aktif Alt Bilgi Önizlemesi</h4>
              <p className="text-xs text-slate-500 leading-relaxed font-sans">Sütunların tasarım prensiplerine uygunluğunu kontrol edin.</p>
            </div>

            <div className="p-4 bg-slate-950 rounded-xl border border-white/5 space-y-4 text-[9px] text-slate-400 shadow-md">
              <div className="grid grid-cols-3 gap-2 border-b border-white/5 pb-3">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-white block">EXIMERA</span>
                  <p className="text-[8px] leading-relaxed opacity-50">Stratejik küresel tedarik yönetimi ortağı.</p>
                </div>
                {footer.columns.slice(0, 2).map((col) => (
                  <div key={col.id} className="space-y-1">
                    <span className="text-[9px] font-bold text-white block">{col.title}</span>
                    <span className="block opacity-60">Bağlantılar</span>
                  </div>
                ))}
              </div>

              {footer.showNewsletter && (
                <div className="flex gap-1 items-center bg-white/5 p-1.5 rounded">
                  <Mail size={10} className="text-blue-500 flex-shrink-0" />
                  <span className="text-[8px] text-slate-500 truncate">{footer.newsletterPlaceholder}</span>
                </div>
              )}

              <div className="flex justify-between items-center text-[7px] opacity-50 pt-1">
                <span>{footer.copyrightText}</span>
                <div className="flex gap-1.5 items-center">
                  {footer.socials.filter(s => s.active).map((s, i) => {
                    const IconComponent = (() => {
                      switch (s.provider) {
                        case 'linkedin': return Linkedin;
                        case 'youtube': return Youtube;
                        case 'twitter': return Twitter;
                        case 'facebook': return Facebook;
                        case 'instagram': return Instagram;
                        default: return null;
                      }
                    })();
                    return (
                      <span key={i} className="text-slate-400">
                        {IconComponent ? <IconComponent size={8} /> : s.provider.slice(0, 2).toUpperCase()}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-400 leading-relaxed font-mono p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-850 rounded-xl">
              Tasarım Düzeni: <span className="text-blue-500 font-bold">{footer.selectedTemplate.toUpperCase()}</span>
            </div>
          </div>
        </div>
      )}

      {/* Central Icon & Emoji Picker Modal for Product Submenu Items */}
      {iconPickerTarget && (
        <div
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setIconPickerTarget(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 relative max-h-[88vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-150 dark:border-slate-800 pb-3 flex-shrink-0">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl">
                  <Smile size={20} />
                </span>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white flex items-center gap-2">
                    İkon & Emoji Kütüphanesinden Seç
                    <span className="text-[10px] bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 font-bold px-2 py-0.5 rounded-full">
                      {effectiveIconLibrary.length} İkon
                    </span>
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {iconPickerTarget.title ? (
                      <>
                        <strong className="text-slate-800 dark:text-slate-200">"{iconPickerTarget.title}"</strong> alt sekmesi için ikon seçiyorsunuz.
                      </>
                    ) : (
                      'Alt sekme için ikon seçiniz.'
                    )}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIconPickerTarget(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Filter & Search Bar */}
            <div className="space-y-2.5 flex-shrink-0">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={pickerSearch}
                    onChange={(e) => setPickerSearch(e.target.value)}
                    placeholder="İkon veya sektör ara (kahve, çelik, tarım, gemi, 📦)..."
                    className="w-full pl-9 pr-8 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-200 outline-none focus:border-blue-500"
                  />
                  {pickerSearch && (
                    <button
                      type="button"
                      onClick={() => setPickerSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                {onNavigateToIconLibrary && (
                  <button
                    type="button"
                    onClick={() => {
                      setIconPickerTarget(null);
                      onNavigateToIconLibrary();
                    }}
                    className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-xl transition-all cursor-pointer whitespace-nowrap"
                    title="İkon Kütüphanesi Modülüne Git"
                  >
                    <Smile size={14} className="text-amber-600 dark:text-amber-400" />
                    <span>Kütüphaneyi Yönet →</span>
                  </button>
                )}
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-thin">
                {ICON_LIBRARY_CATEGORIES.map((cat) => {
                  const isSel = pickerCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setPickerCategory(cat.id as IconEmojiCategory)}
                      className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap transition-all cursor-pointer border ${
                        isSel
                          ? 'bg-blue-600 text-white border-blue-600 font-bold shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>{cat.icon}</span>
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Icons Grid (Scrollable) */}
            <div className="flex-1 overflow-y-auto pr-1 min-h-[220px]">
              {(() => {
                const filtered = effectiveIconLibrary.filter((item) => {
                  if (pickerCategory !== 'all' && item.category !== pickerCategory) return false;
                  if (pickerSearch.trim()) {
                    const q = pickerSearch.toLowerCase().trim();
                    const inName = item.name.toLowerCase().includes(q);
                    const inNameEn = item.nameEn ? item.nameEn.toLowerCase().includes(q) : false;
                    const inSymbol = item.symbol.includes(q);
                    const inCat = item.categoryName.toLowerCase().includes(q);
                    const inKw = item.keywords?.some((k) => k.toLowerCase().includes(q));
                    return inName || inNameEn || inSymbol || inCat || inKw;
                  }
                  return true;
                });

                if (filtered.length === 0) {
                  return (
                    <div className="py-12 text-center text-xs text-slate-400 space-y-2">
                      <Smile size={28} className="mx-auto opacity-40" />
                      <div>Aramanızla eşleşen ikon bulunamadı.</div>
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                    {filtered.map((item) => {
                      const isCurrent = iconPickerTarget.currentIcon === item.symbol;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            if (iconPickerTarget.type === 'item' && iconPickerTarget.itemId) {
                              handleUpdateProductSubmenuItem(iconPickerTarget.itemId, { icon: item.symbol });
                            } else if (iconPickerTarget.type === 'new') {
                              setNewPSubIcon(item.symbol);
                            }
                            setIconPickerTarget(null);
                          }}
                          className={`p-2 rounded-xl border flex flex-col items-center justify-center text-center transition-all cursor-pointer group ${
                            isCurrent
                              ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-400 dark:border-blue-600 ring-2 ring-blue-500/20'
                              : 'bg-slate-50/70 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 hover:bg-blue-50/40 dark:hover:bg-blue-950/30 hover:border-blue-300'
                          }`}
                        >
                          <span className="text-2xl transition-transform duration-150 group-hover:scale-125 select-none my-1">
                            {item.symbol}
                          </span>
                          <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 truncate w-full">
                            {item.name}
                          </span>
                          <span className="text-[9px] text-slate-400 truncate w-full">
                            {item.categoryName}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })()}
            </div>

            {/* Footer */}
            <div className="pt-3 border-t border-slate-150 dark:border-slate-800 flex items-center justify-between flex-shrink-0">
              <span className="text-[11px] text-slate-500">
                Seçtiğiniz ikon anında "Ürünlerimiz" alt sekmesine atanır.
              </span>
              <button
                type="button"
                onClick={() => setIconPickerTarget(null)}
                className="px-4 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Product Submenu Confirmation Modal */}
      {isResetSubmenuConfirmOpen && (
        <div
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setIsResetSubmenuConfirmOpen(false)}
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
                <p className="text-xs text-slate-500">Ürünlerimiz Alt Sekmeleri</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Tüm ürün alt sekmelerini sistemin fabrika varsayılan sektör listesine döndürmek istediğinize emin misiniz? Yapılan özel değişiklikler geri alınacaktır.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsResetSubmenuConfirmOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleConfirmResetSubmenu}
                className="px-4 py-2 text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white rounded-xl shadow-md cursor-pointer"
              >
                Evet, Sıfırla
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Sticky Nav Confirmation Modal */}
      {isResetStickyNavConfirmOpen && (
        <div
          className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setIsResetStickyNavConfirmOpen(false)}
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
                <p className="text-xs text-slate-500">Keşfet Menüsü</p>
              </div>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Keşfet alt menü bağlantılarını varsayılan listeye sıfırlamak istediğinize emin misiniz?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsResetStickyNavConfirmOpen(false)}
                className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl cursor-pointer"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleConfirmResetStickyNav}
                className="px-4 py-2 text-xs font-bold bg-amber-600 hover:bg-amber-500 text-white rounded-xl shadow-md cursor-pointer"
              >
                Evet, Sıfırla
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
