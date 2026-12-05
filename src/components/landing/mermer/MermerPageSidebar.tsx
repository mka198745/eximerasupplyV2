import React, { useState } from 'react';
import {
  Layers,
  Sparkles,
  Truck,
  ShieldCheck,
  FileCheck2,
  HelpCircle,
  Send,
  Bot,
  ChevronDown,
  PanelLeftClose,
  PanelLeftOpen,
  CheckCircle2,
  ArrowRight
} from 'lucide-react';

export type MermerSectionId =
  | 'katalog'
  | 'bookmatch'
  | 'surec'
  | 'kalite-risk'
  | 'teknik-bilgi'
  | 'sss'
  | 'teklif';

export interface SidebarNavGroup {
  id: string;
  title: string;
  items: {
    id: MermerSectionId;
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }[];
}

export const MERMER_SIDEBAR_GROUPS: SidebarNavGroup[] = [
  {
    id: 'koleksiyon',
    title: 'Koleksiyon & Mimari',
    items: [
      {
        id: 'katalog',
        label: 'Mermer Kataloğu',
        description: 'Renk, form ve ocak seleksiyonu',
        icon: Layers,
      },
      {
        id: 'bookmatch',
        label: 'Bookmatch Simülatörü',
        description: 'Ardışık plaka & kelebek dizilimi',
        icon: Sparkles,
        badge: 'İnteraktif',
      },
    ],
  },
  {
    id: 'operasyon',
    title: 'Tedarik & Operasyon',
    items: [
      {
        id: 'surec',
        label: '9 Adımda Tedarik Süreci',
        description: 'Ocak aynasından şantiye indirmeye',
        icon: Truck,
      },
      {
        id: 'kalite-risk',
        label: 'Risk Yönetimi & Kalite',
        description: 'Dry-Lay serim ve ISPM-15 kasalama',
        icon: ShieldCheck,
        badge: 'Sertifikalı',
      },
    ],
  },
  {
    id: 'standartlar',
    title: 'Standartlar & Kaynaklar',
    items: [
      {
        id: 'teknik-bilgi',
        label: 'Teknik Şartnameler',
        description: 'Fizikomekanik testler ve toleranslar',
        icon: FileCheck2,
      },
      {
        id: 'sss',
        label: 'Sıkça Sorulan Sorular',
        description: 'Konteyner ve sevkiyat rehberi',
        icon: HelpCircle,
      },
    ],
  },
  {
    id: 'ihracat',
    title: 'B2B İhracat & Teklif',
    items: [
      {
        id: 'teklif',
        label: 'Hemen Teklif Al (RFQ)',
        description: '24 saatte FOB / CIF bağlayıcı proforma',
        icon: Send,
        badge: 'Öncelikli',
      },
    ],
  },
];

interface MermerPageSidebarProps {
  activeSection: MermerSectionId;
  onSelectSection: (sectionId: MermerSectionId) => void;
  onOpenAiBot: () => void;
  onOpenRfq: (target?: string) => void;
  totalProductsCount: number;
}

export const MermerPageSidebar: React.FC<MermerPageSidebarProps> = ({
  activeSection,
  onSelectSection,
  onOpenAiBot,
  onOpenRfq,
  totalProductsCount,
}) => {
  // Mini-sidebar toggle state (Expanded vs. Mini-Dock mode)
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);

  // Collapsible Accordion Group States (all open by default for clear hierarchy)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    koleksiyon: true,
    operasyon: true,
    standartlar: true,
    ihracat: true,
  });

  const toggleGroup = (groupId: string) => {
    setOpenGroups((prev) => ({
      ...prev,
      [groupId]: !prev[groupId],
    }));
  };

  return (
    <aside
      aria-label="Mermer Sayfa Modül Gezintisi"
      className={`transition-all duration-300 ease-in-out shrink-0 ${
        isCollapsed ? 'w-20' : 'w-full lg:w-72 xl:w-80'
      } self-start lg:sticky lg:top-24 z-20`}
    >
      {/* 
        Glassmorphism Card Container
        - NO title / header block (as requested: "Sol sidebar'da başlık bölümü olmasın. sol sidebar kart gibi olsun")
        - Soft border, rounded-3xl, backdrop-blur-2xl, subtle luxury shadows
        - Glides smoothly down with page scroll
      */}
      <div className="bg-white/85 dark:bg-slate-900/85 backdrop-blur-2xl border border-slate-200/80 dark:border-white/10 rounded-3xl p-3 sm:p-4 shadow-xl shadow-slate-900/5 dark:shadow-slate-950/40 max-h-[calc(100vh-7.5rem)] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700">
        
        {/* Top Minimalist Control Bar (Collapse switch & quick counter, strictly without title block) */}
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-150/80 dark:border-slate-800/80">
          {!isCollapsed ? (
            <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              <span className="w-2 h-2 rounded-full bg-amber-500 ring-4 ring-amber-500/20" />
              <span>Sayfa Bölümleri</span>
            </div>
          ) : (
            <div className="w-full flex justify-center">
              <span className="w-2 h-2 rounded-full bg-amber-500 ring-4 ring-amber-500/20 animate-pulse" />
            </div>
          )}

          {/* Mini-sidebar Mode Toggle */}
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-hidden"
            title={isCollapsed ? 'Sidebarı Genişlet' : 'Sidebarı İkon Moduna Daralt'}
            aria-label={isCollapsed ? 'Sidebarı Genişlet' : 'Sidebarı İkon Moduna Daralt'}
          >
            {isCollapsed ? (
              <PanelLeftOpen className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            ) : (
              <PanelLeftClose className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            )}
          </button>
        </div>

        {/* Navigation Groups with Hierarchy & Accordion Collapse */}
        <div className="space-y-4">
          {MERMER_SIDEBAR_GROUPS.map((group) => {
            const isGroupOpen = openGroups[group.id] ?? true;
            const hasActiveItem = group.items.some((i) => i.id === activeSection);

            return (
              <div key={group.id} className="space-y-1">
                {/* Group Header (Accordion Toggle) */}
                {!isCollapsed ? (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider hover:text-slate-700 dark:hover:text-slate-300 transition-colors cursor-pointer select-none rounded-lg focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-hidden"
                    aria-expanded={isGroupOpen}
                    aria-label={`${group.title} grubunu ${isGroupOpen ? 'kapat' : 'aç'}`}
                  >
                    <span className="flex items-center gap-1.5">
                      {group.title}
                      {hasActiveItem && (
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" title="Aktif bölüm bu grupta" />
                      )}
                    </span>
                    <span className={`text-slate-400 transition-transform duration-200 ${isGroupOpen ? 'rotate-0' : '-rotate-90'}`}>
                      <ChevronDown className="w-3.5 h-3.5" />
                    </span>
                  </button>
                ) : (
                  <div className="h-px bg-slate-200/80 dark:bg-slate-800/80 my-2" />
                )}

                {/* Group Items List (Collapsible Accordion Body) */}
                {(isGroupOpen || isCollapsed) && (
                  <div className="space-y-1.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeSection === item.id;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onSelectSection(item.id)}
                          aria-current={isActive ? 'page' : undefined}
                          className={`w-full text-left transition-all duration-200 ease-out cursor-pointer group relative focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-hidden ${
                            isCollapsed
                              ? 'flex justify-center p-2.5 rounded-2xl'
                              : 'flex items-center gap-3 px-3 py-2.5 rounded-2xl'
                          } ${
                            isActive
                              ? 'bg-amber-500/12 dark:bg-amber-400/15 text-amber-950 dark:text-amber-100 border-l-[3.5px] border-amber-600 dark:border-amber-400 font-bold shadow-xs'
                              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white border-l-[3.5px] border-transparent hover:translate-x-1'
                          }`}
                          title={`${item.label} — ${item.description}`}
                        >
                          {/* Consistent Linear Outline Icon */}
                          <div
                            className={`p-2 rounded-xl shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                              isActive
                                ? 'bg-amber-600 dark:bg-amber-500 text-white dark:text-slate-950 shadow-sm shadow-amber-600/30'
                                : 'bg-slate-100 dark:bg-slate-800/80 text-slate-500 dark:text-slate-400 group-hover:bg-amber-500/15 group-hover:text-amber-600 dark:group-hover:text-amber-400'
                            }`}
                          >
                            <Icon className="w-4 h-4 stroke-[1.75]" />
                          </div>

                          {/* Text & Metadata (Hidden in mini-sidebar mode) */}
                          {!isCollapsed ? (
                            <div className="flex-1 min-w-0 pr-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-bold truncate">
                                  {item.label}
                                </span>
                                {item.badge && (
                                  <span
                                    className={`text-[9px] font-bold px-1.5 py-0.2 rounded-full uppercase tracking-tight ${
                                      isActive
                                        ? 'bg-amber-500/30 text-amber-950 dark:text-amber-200'
                                        : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-400'
                                    }`}
                                  >
                                    {item.badge}
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate mt-0.5 leading-tight font-normal">
                                {item.description}
                              </p>
                            </div>
                          ) : (
                            /* Floating Tooltip in Collapsed Mini-Sidebar Mode */
                            <div className="pointer-events-none fixed ml-14 hidden group-hover:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950 text-white text-xs font-semibold shadow-xl border border-slate-800 z-50 whitespace-nowrap animate-in fade-in zoom-in-95 duration-150">
                              <span>{item.label}</span>
                              {item.badge && (
                                <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500 text-slate-950 font-bold">
                                  {item.badge}
                                </span>
                              )}
                            </div>
                          )}

                          {/* Active Indicator Arrow on right */}
                          {!isCollapsed && isActive && (
                            <div className="w-1.5 h-1.5 rounded-full bg-amber-600 dark:bg-amber-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom Quick Action Section (AI Assistant & Direct RFQ) */}
        <div className="pt-4 mt-4 border-t border-slate-150/80 dark:border-slate-800/80 space-y-2">
          {/* AI Bot Quick Trigger */}
          <button
            type="button"
            onClick={onOpenAiBot}
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center p-2.5' : 'justify-between px-3 py-2'
            } rounded-2xl bg-gradient-to-r from-amber-500/10 to-amber-600/10 hover:from-amber-500/20 hover:to-amber-600/20 border border-amber-300/60 dark:border-amber-500/30 text-amber-900 dark:text-amber-300 transition-all cursor-pointer group focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-hidden`}
            title="AI Mermer Asistanı ile Görüşün"
          >
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-amber-500 text-slate-950">
                <Bot className="w-3.5 h-3.5" />
              </div>
              {!isCollapsed && (
                <div className="text-left">
                  <span className="text-xs font-bold block leading-none">
                    AI Asistan
                  </span>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400">
                    Ocak & Fiyat Sorgula
                  </span>
                </div>
              )}
            </div>
            {!isCollapsed && (
              <ArrowRight className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 group-hover:translate-x-0.5 transition-transform" />
            )}
          </button>

          {/* Quick RFQ Trigger */}
          <button
            type="button"
            onClick={() => onOpenRfq('Mermer Proje Fiyatlandırması')}
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center p-2.5' : 'justify-center gap-2 px-3 py-2.5'
            } rounded-2xl bg-slate-950 hover:bg-slate-900 text-amber-400 font-bold text-xs transition-all shadow-md shadow-slate-950/20 cursor-pointer active:scale-95 focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:outline-hidden`}
            title="Hızlı Fiyat Teklifi (RFQ)"
          >
            <Send className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            {!isCollapsed && <span>Hızlı RFQ İste</span>}
          </button>

          {/* Sourcing Guarantee Footer Badge */}
          {!isCollapsed && (
            <div className="px-2 pt-1 text-[10px] text-slate-400 dark:text-slate-500 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                Dry-Lay Onaylı
              </span>
              <span className="font-mono text-slate-400">
                {totalProductsCount} Ocak Ürünü
              </span>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
