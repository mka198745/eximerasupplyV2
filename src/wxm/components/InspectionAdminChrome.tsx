import { useEffect, useRef } from "react";
import {
  ArrowLeft,
  Bell,
  Building2,
  ChartNoAxesCombined,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  FileCheck2,
  FileText,
  FlaskConical,
  Gauge,
  HandCoins,
  HardHat,
  History,
  Layers3,
  ListTodo,
  LogOut,
  Menu,
  PlugZap,
  Settings,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { databaseUser } from "../../utils/databaseState";
import "./inspection-admin.css";

/** This navigation exists only while the internal inspection module is active.
 * The normal WXM sidebar/header remain unchanged for every other admin module. */
export const ADMIN_INSPECTION_TABS = [
  {
    id: "ozet",
    label: "Özet",
    Icon: Gauge,
    group: "ÇALIŞMA ALANI",
    description:
      "Gözetim ağınızı ve operasyon kayıtlarını tek bakışta inceleyin.",
  },
  {
    id: "takip",
    label: "Operasyon Takibi",
    Icon: Layers3,
    group: "ÇALIŞMA ALANI",
    description: "İş emirleri, zaman çizelgesi, gecikmeler ve eksik belgeler.",
  },
  {
    id: "zeka",
    label: "Karar Zekâsı ve Performans",
    Icon: ChartNoAxesCombined,
    group: "ÇALIŞMA ALANI",
    description:
      "Firma performansı ve açıklanabilir rapor / belge kontrolleri.",
  },
  {
    id: "gorevler",
    label: "Görevler",
    Icon: ListTodo,
    group: "ÇALIŞMA ALANI",
    description:
      "İç birim ve firma görevlerini, sorumluları ve terminleri takip edin.",
  },
  {
    id: "bildirimler",
    label: "Bildirimler",
    Icon: Bell,
    group: "ÇALIŞMA ALANI",
    description: "Yetkiniz kapsamındaki gözetim bildirimleri.",
  },
  {
    id: "talepler",
    label: "Gözetim Talepleri",
    Icon: FileText,
    group: "OPERASYON YÖNETİMİ",
    description: "Gözetim talepleri oluşturun ve uygun firmalara yönlendirin.",
  },
  {
    id: "teklifler",
    label: "Teklif Karşılaştırma",
    Icon: HandCoins,
    group: "OPERASYON YÖNETİMİ",
    description:
      "Sunulan teklifleri karşılaştırın; revizyon ve seçim süreçlerini yönetin.",
  },
  {
    id: "isemirleri",
    label: "İş Emirleri",
    Icon: ClipboardCheck,
    group: "OPERASYON YÖNETİMİ",
    description: "İş emirleri, firma atamaları ve operasyon planları.",
  },
  {
    id: "saha",
    label: "Saha Operasyonları",
    Icon: HardHat,
    group: "OPERASYON YÖNETİMİ",
    description: "Saha kayıtları, kontrol listeleri ve yetkili kanıtlar.",
  },
  {
    id: "kalite",
    label: "Numune ve Uygunsuzluklar",
    Icon: FlaskConical,
    group: "OPERASYON YÖNETİMİ",
    description:
      "Numune, teslim zinciri, laboratuvar ve düzeltici faaliyetler.",
  },
  {
    id: "raporlar",
    label: "Raporlar ve Dokümanlar",
    Icon: FileCheck2,
    group: "OPERASYON YÖNETİMİ",
    description: "Rapor sürümleri, inceleme, revizyon ve nihai insan onayı.",
  },
  {
    id: "firmalar",
    label: "Gözetim Firmaları",
    Icon: Building2,
    group: "YÖNETİM & KONTROL",
    description:
      "Firma başvuruları, yetkinlikler, belgeler ve doğrulama durumu.",
  },
  {
    id: "kullanicilar",
    label: "Kullanıcılar",
    Icon: Users,
    group: "YÖNETİM & KONTROL",
    description: "Firmalara bağlı kullanıcı hesapları ve erişim rolleri.",
  },
  {
    id: "entegrasyon",
    label: "EXIMERA API Entegrasyonu",
    Icon: PlugZap,
    group: "YÖNETİM & KONTROL",
    description: "API sözleşmesi ve yetkili aktarım kayıtları.",
  },
  {
    id: "izler",
    label: "Denetim İzleri",
    Icon: History,
    group: "YÖNETİM & KONTROL",
    description: "Firma ve kullanıcı işlemlerinin kayıtlı denetim geçmişi.",
  },
  {
    id: "ayarlar",
    label: "Ayarlar",
    Icon: Settings,
    group: "YÖNETİM & KONTROL",
    description: "Gözetim modülünün izin verilen çalışma ayarları.",
  },
] as const;
export type InspectionAdminTab = (typeof ADMIN_INSPECTION_TABS)[number]["id"];

interface NavigationProps {
  activeTab: string;
  onTab: (tab: string) => void;
  onBack: () => void;
  onExit: () => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}
export function InspectionAdminNavigation({
  activeTab,
  onTab,
  onBack,
  onExit,
  open,
  onOpenChange,
}: NavigationProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => {
    onOpenChange(false);
    requestAnimationFrame(() =>
      document.getElementById("ia-menu-trigger")?.focus(),
    );
  };
  useEffect(() => {
    if (!open) return;
    const d = dialog.current;
    if (!d) return;
    d.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const resize = () => {
      if (innerWidth >= 768) onOpenChange(false);
    };
    window.addEventListener("resize", resize);
    return () => {
      d.close();
      document.body.style.overflow = old;
      window.removeEventListener("resize", resize);
    };
  }, [open, onOpenChange]);
  function contents(mobile: boolean) {
    return (
      <>
        <div className="ia-brand">
          <span className="ia-brand-icon">
            <ClipboardCheck size={25} strokeWidth={1.6} />
          </span>
          <div>
            <strong>EXIMERA</strong>
            <span>YÖNETİM MERKEZİ</span>
          </div>
          {mobile && (
            <button
              autoFocus
              className="ia-drawer-close"
              aria-label="Gözetim admin menüsünü kapat"
              onClick={close}
            >
              <X size={19} />
            </button>
          )}
        </div>
        <button className="ia-platform-back" onClick={onBack}>
          <ArrowLeft size={15} /> Yönetim portalına dön
        </button>
        <div className="ia-side-body">
          <button className="ia-portal-label" onClick={() => onTab("ozet")}>
            <ShieldCheck size={16} />
            <span>Gözetim Portalı</span>
            <ChevronRight size={14} />
          </button>
          <nav
            aria-label={
              mobile ? "Mobil gözetim yönetim menüsü" : "Gözetim yönetim menüsü"
            }
          >
            {["ÇALIŞMA ALANI", "OPERASYON YÖNETİMİ", "YÖNETİM & KONTROL"].map(
              (group) => (
                <div className="ia-nav-group" key={group}>
                  <p>{group}</p>
                  {ADMIN_INSPECTION_TABS.filter((t) => t.group === group).map(
                    ({ id, label, Icon }) => (
                      <button
                        key={id}
                        aria-current={activeTab === id ? "page" : undefined}
                        className={
                          "ia-nav-item" + (activeTab === id ? " is-active" : "")
                        }
                        onClick={() => onTab(id)}
                      >
                        <Icon size={18} strokeWidth={1.7} />
                        <span>{label}</span>
                        {activeTab === id && (
                          <ChevronRight className="ia-nav-arrow" size={14} />
                        )}
                      </button>
                    ),
                  )}
                </div>
              ),
            )}
          </nav>
        </div>
        <div className="ia-sidebar-foot">
          <span>
            <ShieldCheck size={15} /> EXIMERA iç birimi
          </span>
          <button onClick={onExit}>
            <LogOut size={15} /> Yönetimden çık
          </button>
        </div>
      </>
    );
  }
  return (
    <>
      <aside className="ia-sidebar ia-desktop-nav">{contents(false)}</aside>
      {open && (
        <dialog
          ref={dialog}
          className="ia-mobile-drawer"
          aria-label="Gözetim yönetimi gezinme"
          onCancel={(e) => {
            e.preventDefault();
            close();
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) close();
          }}
          onKeyDown={(e) => {
            if (e.key !== "Tab") return;
            const items = Array.from(
                e.currentTarget.querySelectorAll<HTMLButtonElement>(
                  "button:not([disabled])",
                ),
              ).filter((n) => n.getClientRects().length > 0),
              first = items[0],
              last = items.at(-1);
            if (!first || !last) {
              e.preventDefault();
              return;
            }
            if (e.shiftKey && document.activeElement === first) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }}
        >
          <div className="ia-sidebar">{contents(true)}</div>
        </dialog>
      )}
    </>
  );
}
export function InspectionAdminHeader({
  onMenu,
  menuOpen,
  onProfile,
  onNotifications,
}: {
  onMenu: () => void;
  menuOpen: boolean;
  onProfile: () => void;
  onNotifications: () => void;
}) {
  const admin = databaseUser();
  return (
    <header className="ia-topbar">
      <div className="ia-topbar-path">
        <button
          id="ia-menu-trigger"
          className="ia-icon-button ia-menu-trigger"
          aria-label="Gözetim Yönetim Menüsü"
          aria-expanded={menuOpen}
          onClick={onMenu}
        >
          <Menu size={21} />
        </button>
        <span>Yönetim Portalı</span>
        <ChevronRight size={14} />
        <strong>Gözetim</strong>
      </div>
      <div className="ia-topbar-tools">
        <span className="ia-internal-badge">
          <ShieldCheck size={13} /> EXIMERA iç birimi
        </span>
        <button
          className="ia-icon-button"
          aria-label="Gözetim bildirimlerini aç"
          onClick={onNotifications}
        >
          <Bell size={19} />
        </button>
        <span className="ia-topbar-separator" />
        <button
          className="ia-profile"
          aria-label="Admin profilini görüntüle"
          onClick={onProfile}
        >
          <span className="ia-avatar">
            {(admin?.username || "AD").slice(0, 2).toLocaleUpperCase("tr-TR")}
          </span>
          <span className="ia-profile-copy">
            <strong>{admin?.username || "Yönetici"}</strong>
            <span>Yönetici hesabı</span>
          </span>
          <ChevronDown size={14} />
        </button>
      </div>
    </header>
  );
}
