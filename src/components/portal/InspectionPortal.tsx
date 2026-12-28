"use client";

/** Tenant-scoped company workspace. Presentation only; admin permissions and
 * shared operational modules retain their existing security/workflow boundaries. */
import { InspectionIntelligence } from "./InspectionIntelligence";
import { InspectionIntegration } from "./InspectionIntegration";
import { InspectionTracking } from "./InspectionTracking";
import { InspectionReports } from "./InspectionReports";
import { InspectionQuality } from "./InspectionQuality";
import { InspectionFieldOperations } from "./InspectionFieldOperations";
import { InspectionWorkOrders } from "./InspectionWorkOrders";
import { InspectionQuotes } from "./InspectionQuotes";
import { InspectionRequests } from "./InspectionRequests";
import { useState, useEffect, useCallback, useRef } from "react";
import { InspectionCompanyOverview } from "./InspectionCompanyOverview";
import "./inspection-company.css";
import {
  ClipboardCheck,
  Building2,
  Bell,
  LogOut,
  MapPin,
  ShieldCheck,
  BadgeCheck,
  History,
  Menu,
  X,
  Gauge,
  FileText,
  Users,
  RefreshCw,
  ArrowRight,
  ChevronRight,
  CircleHelp,
  ListTodo,
  ChartNoAxesCombined,
  Layers3,
  FlaskConical,
  PlugZap,
  HardHat,
  HandCoins,
} from "lucide-react";
import { apiRequest, clearStoredAuthToken } from "../../utils/databaseState";
import { cn } from "../../utils/cn";

interface InspMe {
  user: { id: string; username: string; role: string; roleLabel: string };
  internal: boolean;
  companyId: string | null;
  companyName?: string;
}
interface CompanyInfo {
  id: string;
  code: string;
  name: string;
  legal_name: string | null;
  brand_name: string | null;
  country: string | null;
  city: string | null;
  address: string | null;
  website: string | null;
  email: string | null;
  phone: string | null;
  contact_person: string | null;
  tax_no: string | null;
  trade_registry_no: string | null;
  ops_manager: string | null;
  tech_manager: string | null;
  reporting_manager: string | null;
  status: string;
  statusLabel: string;
  services: string[];
  servicesLabel: string[];
}
interface Notice {
  id: string;
  title: string;
  body: string | null;
  read_at: string | null;
  created_at: string;
}
interface CompanyOverview {
  company: CompanyInfo;
  assignedCount: number;
  workOrderCount: number;
  notifications: Notice[];
  notificationUnread: number;
}
interface Onboarding {
  regions: {
    id: string;
    country: string | null;
    city: string | null;
    area_type: string;
    area_name: string;
  }[];
  certificates: {
    id: string;
    cert_no: string | null;
    issuer: string | null;
    scope: string | null;
    valid_until: string | null;
    verified: number;
  }[];
  capabilities: { service_key: string; verified: number }[];
}
interface PortalUser {
  id: string;
  username: string;
  role: string;
  roleLabel: string;
  active: number;
}
interface AuditEntry {
  id: string;
  action: string;
  actor: string;
  created_at: string;
}
type Tab =
  | "ozet"
  | "profil"
  | "yetkinlikler"
  | "bolgeler"
  | "sertifikalar"
  | "talepler"
  | "kullanicilar"
  | "bildirimler"
  | "izler"
  | "teklifler"
  | "isemirleri"
  | "saha"
  | "kalite"
  | "raporlar"
  | "takip"
  | "gorevler"
  | "entegrasyon"
  | "zeka";
const TABS: [Tab, string, typeof Building2][] = [
  ["ozet", "Özet", Gauge],
  ["takip", "Operasyon Takibi", Layers3],
  ["zeka", "Karar Zekâsı ve Performans", ChartNoAxesCombined],
  ["gorevler", "Görevler", ListTodo],
  ["bildirimler", "Bildirimler", Bell],
  ["talepler", "Gözetim Taleplerim", FileText],
  ["teklifler", "Tekliflerim", HandCoins],
  ["isemirleri", "İş Emirlerim", ClipboardCheck],
  ["saha", "Saha Operasyonlarım", HardHat],
  ["kalite", "Numune ve Uygunsuzluklar", FlaskConical],
  ["raporlar", "Raporlar ve Dokümanlar", FileText],
  ["profil", "Firma Profilim", Building2],
  ["yetkinlikler", "Yetkinliklerim", ShieldCheck],
  ["bolgeler", "Hizmet Bölgelerim", MapPin],
  ["sertifikalar", "Sertifikalarım", BadgeCheck],
  ["kullanicilar", "Firma Kullanıcıları", Users],
  ["entegrasyon", "EXIMERA API Entegrasyonu", PlugZap],
  ["izler", "Denetim İzleri", History],
];
const NAV_GROUPS = [
  {
    label: "ÇALIŞMA ALANI",
    keys: ["ozet", "takip", "zeka", "gorevler", "bildirimler"],
  },
  {
    label: "OPERASYON YÖNETİMİ",
    keys: ["talepler", "teklifler", "isemirleri", "saha", "kalite", "raporlar"],
  },
  {
    label: "KURUMSAL",
    keys: [
      "profil",
      "yetkinlikler",
      "bolgeler",
      "sertifikalar",
      "kullanicilar",
      "entegrasyon",
      "izler",
    ],
  },
];
const TAB_DESCRIPTIONS: Record<Tab, string> = {
  ozet: "Firmanızın gözetim süreçlerine genel bir bakış.",
  takip: "İş emirleri, zaman çizelgesi ve operasyon uyarıları.",
  zeka: "Performans göstergeleri ve açıklanabilir karar desteği.",
  gorevler: "Sorumluluklarınızı ve ekibinizin görevlerini takip edin.",
  bildirimler: "Firmanıza ait gelişmeler ve okunmamış bildirimler.",
  talepler: "Firmanıza yönlendirilen gözetim taleplerini inceleyin.",
  teklifler: "Tekliflerinizi hazırlayın ve revizyonları takip edin.",
  isemirleri: "İş emirlerini, ekip atamalarını ve operasyon planını yönetin.",
  saha: "Saha kontrolleri, ölçümler ve yetkili kanıt kayıtları.",
  kalite: "Numune, teslim zinciri, laboratuvar ve düzeltici faaliyetler.",
  raporlar: "Raporlar, değişmez PDF sürümleri ve inceleme geçmişi.",
  profil: "EXIMERA tarafından yönetilen kurumsal bilgileriniz.",
  yetkinlikler: "Hizmet beyanları ve EXIMERA doğrulama durumu.",
  bolgeler: "Firmanızın kayıtlı hizmet bölgeleri.",
  sertifikalar: "Belge beyanları, geçerlilik ve doğrulama bilgileri.",
  kullanicilar: "Firmanıza bağlı kullanıcılar ve erişim rolleri.",
  entegrasyon: "API sözleşmesi ve yetkili aktarım kayıtları.",
  izler: "Firmanızın kayıtlı işlem ve denetim geçmişi.",
};
const AREA_LABELS: Record<string, string> = {
  country: "Ülke",
  city: "Şehir",
  port: "Liman",
  industrial: "Sanayi Bölgesi",
  airport: "Havalimanı",
  warehouse_zone: "Depo Bölgesi",
};
const card =
  "ic-panel rounded-xl border border-slate-200 bg-white p-4 shadow-sm";
const btn =
  "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500";
const dt = (s: string | null | undefined) =>
  !s
    ? "—"
    : new Date(s).toLocaleString("tr-TR", {
        dateStyle: "short",
        timeStyle: "short",
      });

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
      {children}
    </p>
  );
}
function Verification({
  verified,
  expired = false,
}: {
  verified: boolean;
  expired?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold",
        expired
          ? "border-rose-200 bg-rose-50 text-rose-700"
          : verified
            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
            : "border-amber-200 bg-amber-50 text-amber-800",
      )}
    >
      {expired
        ? "Süresi dolmuş"
        : verified
          ? "EXIMERA doğruladı"
          : "Beyan · doğrulama bekliyor"}
    </span>
  );
}

export function InspectionPortal() {
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const menuDialog = useRef<HTMLDialogElement>(null);
  const contentHeading = useRef<HTMLHeadingElement>(null);
  const [online, setOnline] = useState(true);
  const [helpOpen, setHelpOpen] = useState(false);
  const [me, setMe] = useState<InspMe | null>(null);
  const [ov, setOv] = useState<CompanyOverview | null>(null);
  const [onboarding, setOnboarding] = useState<Onboarding | null>(null);
  const [audit, setAudit] = useState<AuditEntry[]>([]);
  const [users, setUsers] = useState<PortalUser[]>([]);
  const [tab, setTab] = useState<Tab>("ozet");
  const [fieldOperationId, setFieldOperationId] = useState("");
  const [qualityWorkOrderId, setQualityWorkOrderId] = useState("");
  const [reportWorkOrderId, setReportWorkOrderId] = useState("");
  const [trackingWorkOrderId, setTrackingWorkOrderId] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const manager =
    me?.user.role === "insp_owner" || me?.user.role === "insp_admin";
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  useEffect(() => {
    if (!menuOpen) return;
    const dialog = menuDialog.current;
    if (!dialog) return;
    dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onResize = () => {
      if (window.innerWidth >= 768) setMenuOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      window.removeEventListener("resize", onResize);
    };
  }, [menuOpen]);

  const load = useCallback(async () => {
    setRefreshing(true);
    setError("");
    try {
      const m = (await apiRequest("/api/inspection/me")) as InspMe;
      setMe(m);
      // Önceki tenant verisi başarısız yenilemede ekranda kalmaz.
      setOv(null);
      setOnboarding(null);
      setUsers([]);
      setAudit([]);
      if (!m.internal && m.companyId) {
        const [overview, data, logs, directory] = await Promise.all([
          apiRequest(
            "/api/inspection/company/overview",
          ) as Promise<CompanyOverview>,
          apiRequest(
            "/api/inspection/company/onboarding",
          ) as Promise<Onboarding>,
          apiRequest("/api/inspection/company/audit") as Promise<{
            entries: AuditEntry[];
          }>,
          ["insp_owner", "insp_admin"].includes(m.user.role)
            ? (apiRequest("/api/inspection/company/users") as Promise<{
                entries: PortalUser[];
              }>)
            : Promise.resolve({ entries: [] as PortalUser[] }),
        ]);
        setOv(overview);
        setOnboarding(data);
        setAudit(logs.entries);
        setUsers(directory.entries);
      }
    } catch (e) {
      setOv(null);
      setOnboarding(null);
      setError(e instanceof Error ? e.message : "Portal bilgileri alınamadı.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    let alive = true;
    const refresh = () => {
      void apiRequest("/api/inspection/company/overview")
        .then((r) => {
          if (alive) setOv(r as CompanyOverview);
        })
        .catch(() => {});
    };
    window.addEventListener("inspection-notifications-changed", refresh);
    return () => {
      alive = false;
      window.removeEventListener("inspection-notifications-changed", refresh);
    };
  }, []);
  const logout = async () => {
    try {
      await apiRequest("/api/storage/logout", { method: "POST" });
    } catch {
      /* Yerel token yine temizlenir. */
    }
    clearStoredAuthToken();
    window.location.href = "/giris";
  };
  const switchTab = (next: Tab) => {
    setTab(next);
    setMenuOpen(false);
    requestAnimationFrame(() => {
      contentHeading.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    });
  };
  const closeMenu = () => {
    setMenuOpen(false);
    requestAnimationFrame(() => menuTrigger.current?.focus());
  };

  if (loading)
    return (
      <div id="inspection-company" className="ic-loading" role="status">
        <span className="ic-loading-mark">
          <ClipboardCheck size={26} />
        </span>
        <strong>EXIMERA</strong>
        <span>Gözetim Portalı yükleniyor…</span>
        <span className="ic-loading-line" />
      </div>
    );
  if (!me || me.internal)
    return (
      <div id="inspection-company" className="ic-entry-screen">
        <div className="ic-entry-card">
          <ClipboardCheck className="mx-auto h-10 w-10 text-blue-700" />
          <h1 className="mt-2 text-xl font-bold text-slate-900">
            Gözetim ve Sörvey Portalı
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            {me?.internal
              ? "Firma yönetimi admin panelindeki Gözetim Portalı modülündedir. Bu çalışma alanı gözetim firmaları içindir."
              : "Firma hesabınızla birleşik giriş ekranından oturum açın. Hesap erişimi EXIMERA onayına tabidir."}
          </p>
          {error && (
            <p role="alert" className="mt-3 text-sm text-rose-700">
              {error}
            </p>
          )}
          <a
            href="/giris"
            className={cn(btn, "mt-4 bg-blue-700 text-white hover:bg-blue-600")}
          >
            Birleşik Giriş Ekranına Git <ArrowRight className="h-4 w-4" />
          </a>
          {me?.internal && (
            <button
              className="mt-3 block w-full text-xs text-slate-500 hover:underline"
              onClick={logout}
            >
              Oturumu kapat
            </button>
          )}
        </div>
      </div>
    );

  const tabs = TABS.filter(
    ([key]) =>
      (key !== "kullanicilar" || manager) &&
      (key !== "teklifler" || me.user.role !== "insp_surveyor"),
  );
  const activeTab = tab === "kullanicilar" && !manager ? "ozet" : tab;
  const company = ov?.company;
  const today = new Date().toISOString().slice(0, 10);
  const verifiedCount =
    onboarding?.certificates.filter(
      (c) => c.verified === 1 && (!c.valid_until || c.valid_until >= today),
    ).length ?? 0;
  const nav = (mobile: boolean) => (
    <nav
      id={mobile ? "inspection-mobile-menu" : undefined}
      aria-label={mobile ? "Mobil gözetim menüsü" : "Gözetim portalı menüsü"}
      className="ic-nav"
    >
      {NAV_GROUPS.map((group) => (
        <div className="ic-nav-group" key={group.label}>
          <p className="ic-nav-group-label">{group.label}</p>
          {tabs
            .filter(([key]) => group.keys.includes(key))
            .map(([key, label, Icon]) => (
              <button
                key={key}
                aria-current={activeTab === key ? "page" : undefined}
                onClick={() => switchTab(key)}
                className={cn("ic-nav-item", activeTab === key && "is-active")}
              >
                <Icon size={18} strokeWidth={1.7} />
                <span>{label}</span>
                {key === "bildirimler" && !!ov?.notificationUnread && (
                  <span className="ic-nav-count" aria-hidden="true">
                    {ov.notificationUnread}
                  </span>
                )}
                {activeTab === key && (
                  <ChevronRight className="ic-nav-chevron" size={14} />
                )}
              </button>
            ))}
        </div>
      ))}
    </nav>
  );
  const brand = (
    <div className="ic-brand">
      <span className="ic-brand-symbol">
        <ClipboardCheck size={25} strokeWidth={1.7} />
      </span>
      <div>
        <span className="ic-brand-name">EXIMERA</span>
        <span className="ic-brand-subtitle">GÖZETİM & SÖRVEY</span>
      </div>
    </div>
  );
  const identity = (
    <div className="ic-sidebar-identity">
      <span className="ic-identity-avatar">
        <Building2 size={18} />
      </span>
      <div>
        <strong>{me.companyName || "Firma hesabı"}</strong>
        <span>{me.user.roleLabel}</span>
      </div>
    </div>
  );

  return (
    <div id="inspection-company" className="ic-shell">
      <a className="ic-skip-link" href="#inspection-content">
        İçeriğe geç
      </a>
      <aside className="ic-sidebar">
        {brand}
        <div className="ic-sidebar-workspace">
          <span className="ic-workspace-dot" /> Firma çalışma alanı
        </div>
        {nav(false)}
        {identity}
      </aside>
      {menuOpen && (
        <dialog
          ref={menuDialog}
          className="ic-mobile-drawer"
          aria-label="Gözetim portalı gezinme"
          onKeyDown={(e) => {
            if (e.key !== "Tab") return;
            const items = Array.from(
              e.currentTarget.querySelectorAll<HTMLElement>(
                'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]',
              ),
            ).filter((el) => el.getClientRects().length > 0);
            const first = items[0],
              last = items[items.length - 1];
            if (!first) {
              e.preventDefault();
              return;
            }
            if (
              e.shiftKey &&
              (document.activeElement === first ||
                !e.currentTarget.contains(document.activeElement))
            ) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          }}
          onCancel={(e) => {
            e.preventDefault();
            closeMenu();
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeMenu();
          }}
        >
          <div className="ic-drawer-inner">
            <div className="ic-drawer-head">
              {brand}
              <button
                className="ic-drawer-close"
                aria-label="Menüyü kapat"
                onClick={closeMenu}
                autoFocus
              >
                <X size={20} />
              </button>
            </div>
            {nav(true)}
            {identity}
          </div>
        </dialog>
      )}
      <div className="ic-workspace">
        <header className="ic-topbar">
          <div className="ic-topbar-left">
            <button
              ref={menuTrigger}
              className="ic-menu-trigger"
              aria-label="Menüyü aç"
              aria-expanded={menuOpen}
              aria-controls={menuOpen ? "inspection-mobile-menu" : undefined}
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={21} />
            </button>
            <span className="ic-topbar-product">Gözetim Portalı</span>
            <ChevronRight className="ic-topbar-divider" size={14} />
            <span className="ic-topbar-context">Firma Alanı</span>
          </div>
          <div className="ic-topbar-actions">
            <button
              className={cn("ic-header-icon", helpOpen && "is-selected")}
              aria-label="Portal kullanım bilgisi"
              aria-expanded={helpOpen}
              aria-controls="ic-help"
              onClick={() => setHelpOpen((v) => !v)}
            >
              <CircleHelp size={19} />
            </button>
            <button
              className="ic-header-icon ic-bell-button"
              aria-label={
                ov?.notificationUnread
                  ? `Bildirimler, ${ov.notificationUnread} okunmamış`
                  : "Bildirimler"
              }
              onClick={() => switchTab("bildirimler")}
            >
              <Bell size={19} />
              {!!ov?.notificationUnread && <span className="ic-bell-dot" />}
            </button>
            <span className="ic-topbar-separator" />
            <div className="ic-user-summary">
              <span className="ic-user-avatar">
                {me.user.username.slice(0, 2).toLocaleUpperCase("tr-TR")}
              </span>
              <span className="ic-user-copy">
                <strong>{me.user.username}</strong>
                <span>{me.user.roleLabel}</span>
              </span>
            </div>
            <button
              className="ic-header-icon"
              aria-label="Oturumu kapat"
              onClick={logout}
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>
        <main id="inspection-content" tabIndex={-1} className="ic-main">
          <div className="ic-page-heading">
            <div>
              <p className="ic-breadcrumb">
                Çalışma alanı <ChevronRight size={12} />{" "}
                <span>{tabs.find(([key]) => key === activeTab)?.[1]}</span>
              </p>
              <h1 className="ic-page-title">
                EXIMERA · Gözetim ve Sörvey Portalı
              </h1>
              <h2 ref={contentHeading} tabIndex={-1}>
                {tabs.find(([key]) => key === activeTab)?.[1]}
              </h2>
              <p className="ic-page-description">
                {TAB_DESCRIPTIONS[activeTab]}
              </p>
            </div>
            <button
              disabled={refreshing}
              onClick={() => void load()}
              className="ic-button ic-button-secondary"
            >
              <RefreshCw
                size={15}
                className={refreshing ? "animate-spin" : ""}
              />{" "}
              Yenile
            </button>
          </div>
          {helpOpen && (
            <section
              id="ic-help"
              className="ic-help-panel"
              aria-label="Portal kullanım bilgisi"
            >
              <div>
                <CircleHelp size={19} />
                <strong>Çalışma alanınızı tanıyın</strong>
              </div>
              <p>
                Taleplerden iş emirlerine, saha ve kalite kayıtlarından
                raporlara sol menüden ulaşabilirsiniz. Profil, bölge ve
                sertifika değişiklikleri EXIMERA tarafından yönetilir. Yeni
                kayıt yoksa ilgili bölüm boş durumu gösterir.
              </p>
              <p>
                Beyanlar akreditasyon sayılmaz. Nihai rapor onayı EXIMERA
                yetkilisinin açık kararını gerektirir.
              </p>
              <button
                className="ic-text-link"
                onClick={() => {
                  setHelpOpen(false);
                  requestAnimationFrame(() =>
                    document
                      .querySelector<HTMLButtonElement>(
                        '#inspection-company [aria-controls="ic-help"]',
                      )
                      ?.focus(),
                  );
                }}
              >
                Bilgiyi kapat <X size={14} />
              </button>
            </section>
          )}
          {!online && (
            <div className="ic-offline" role="status">
              Çevrimdışısınız. Görünen bilgiler güncel olmayabilir; kayıt
              işlemleri için bağlantınızı kontrol edin.
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error} Yenile düğmesiyle tekrar deneyebilirsiniz.
            </div>
          )}
          {refreshing && (
            <p role="status" className="text-sm text-slate-500">
              Firma bilgileri güncelleniyor…
            </p>
          )}
          {ov && onboarding && company && (
            <>
              {company.name.startsWith("[TEST ONLY / DEMO]") && (
                <p
                  role="note"
                  className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
                >
                  <strong>TEST ONLY / DEMO</strong> — Geçici eğitim firması. Bu
                  firmadaki senaryolar gerçek gözetim, ölçüm, laboratuvar,
                  akreditasyon veya onaylı rapor değildir. Gerçek işlerde
                  kullanmayın.
                </p>
              )}
              {activeTab === "ozet" && (
                <InspectionCompanyOverview
                  company={company}
                  counts={{
                    requests: ov.assignedCount,
                    workOrders: ov.workOrderCount,
                    regions: onboarding.regions.length,
                    certificates: verifiedCount,
                    services: company.services.length,
                  }}
                  notifications={ov.notifications}
                  unread={ov.notificationUnread}
                  onNavigate={switchTab}
                />
              )}
              {activeTab === "profil" && (
                <section className={card}>
                  <h3 className="font-bold">{company.name}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Firma durumu: {company.statusLabel} · Kod: {company.code}
                  </p>
                  <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {(
                      [
                        ["Yasal ad", company.legal_name],
                        ["Marka adı", company.brand_name],
                        ["Ülke", company.country],
                        ["Şehir", company.city],
                        ["Adres", company.address],
                        ["Web sitesi", company.website],
                        ["Kurumsal e-posta", company.email],
                        ["Telefon", company.phone],
                        ["Yetkili kişi", company.contact_person],
                        ["Vergi numarası", company.tax_no],
                        ["Ticaret sicil numarası", company.trade_registry_no],
                        ["Operasyon yöneticisi", company.ops_manager],
                        ["Teknik yönetici", company.tech_manager],
                        ["Raporlama yöneticisi", company.reporting_manager],
                      ] as [string, string | null][]
                    ).map(([label, value]) => (
                      <div key={label}>
                        <dt className="text-xs font-semibold text-slate-500">
                          {label}
                        </dt>
                        <dd className="mt-1 break-words text-sm">
                          {value || "—"}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <p className="mt-5 border-t border-slate-100 pt-3 text-xs text-slate-500">
                    Bilgi güncellemesi için EXIMERA yetkilinizle iletişime
                    geçin.
                  </p>
                </section>
              )}
              {activeTab === "yetkinlikler" && (
                <section className={card}>
                  <p className="mb-4 text-sm text-slate-500">
                    Hizmet beyanları ile EXIMERA doğrulaması ayrı gösterilir.
                    Yetkinlik doğrulaması bir akreditasyon belgesi yerine
                    geçmez.
                  </p>
                  {company.services.length ? (
                    <ul className="divide-y divide-slate-100">
                      {company.services.map((key, index) => (
                        <li
                          key={key}
                          className="flex flex-wrap items-center justify-between gap-2 py-3"
                        >
                          <span className="text-sm font-semibold">
                            {company.servicesLabel[index] || key}
                          </span>
                          <Verification
                            verified={onboarding.capabilities.some(
                              (c) => c.service_key === key && c.verified === 1,
                            )}
                          />
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Empty>Henüz hizmet alanı beyanı kaydedilmemiş.</Empty>
                  )}
                </section>
              )}
              {activeTab === "bolgeler" && (
                <section className={card}>
                  <p className="mb-4 text-sm text-slate-500">
                    EXIMERA tarafından firma kaydınıza eklenen hizmet bölgeleri.
                  </p>
                  {onboarding.regions.length ? (
                    <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                      {onboarding.regions.map((r) => (
                        <li
                          key={r.id}
                          className="rounded-lg border border-slate-200 p-4"
                        >
                          <p className="flex items-start gap-2 font-semibold">
                            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" />
                            {r.area_name}
                          </p>
                          <p className="mt-2 text-xs text-slate-500">
                            {AREA_LABELS[r.area_type] || r.area_type} ·{" "}
                            {r.country || "—"} / {r.city || "—"}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Empty>
                      Henüz hizmet bölgesi kaydedilmemiş. Bölge eklemek için
                      EXIMERA ile iletişime geçin.
                    </Empty>
                  )}
                </section>
              )}
              {activeTab === "sertifikalar" && (
                <section className={card}>
                  <p className="mb-4 text-sm text-slate-500">
                    Doğrulanmamış kayıtlar yalnız firma beyanıdır. Süresi dolmuş
                    belgeler güncel akreditasyon olarak değerlendirilmez.
                  </p>
                  {onboarding.certificates.length ? (
                    <ul className="space-y-3">
                      {onboarding.certificates.map((c) => (
                        <li
                          key={c.id}
                          className="rounded-lg border border-slate-200 p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="font-semibold">
                              {c.issuer || "Düzenleyen kuruluş belirtilmemiş"}
                            </h3>
                            <Verification
                              verified={c.verified === 1}
                              expired={!!c.valid_until && c.valid_until < today}
                            />
                          </div>
                          <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                            <div>
                              <dt className="text-xs text-slate-500">
                                Belge numarası
                              </dt>
                              <dd className="break-words">
                                {c.cert_no || "—"}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs text-slate-500">
                                Geçerlilik sonu
                              </dt>
                              <dd>{c.valid_until || "Belirtilmemiş"}</dd>
                            </div>
                            <div className="sm:col-span-2">
                              <dt className="text-xs text-slate-500">Kapsam</dt>
                              <dd className="break-words">{c.scope || "—"}</dd>
                            </div>
                          </dl>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Empty>
                      Henüz sertifika veya akreditasyon kaydı yok. Doğrulama
                      EXIMERA tarafından yapılır.
                    </Empty>
                  )}
                </section>
              )}
              {activeTab === "talepler" && <InspectionRequests />}
              {activeTab === "raporlar" && (
                <InspectionReports
                  role={me.user.role}
                  initialWorkOrderId={reportWorkOrderId}
                  onWorkOrders={() => switchTab("isemirleri")}
                  onQuality={(id) => {
                    setQualityWorkOrderId(id);
                    switchTab("kalite");
                  }}
                />
              )}
              {activeTab === "kalite" && (
                <InspectionQuality
                  onFieldOperation={(id) => {
                    setFieldOperationId(id);
                    switchTab("saha");
                  }}
                  role={me.user.role}
                  userId={me.user.id}
                  initialWorkOrderId={qualityWorkOrderId}
                  onWorkOrders={() => switchTab("isemirleri")}
                />
              )}
              {activeTab === "saha" && (
                <InspectionFieldOperations
                  role={me.user.role}
                  initialOperationId={fieldOperationId}
                  onWorkOrders={() => switchTab("isemirleri")}
                />
              )}
              {activeTab === "isemirleri" && (
                <InspectionWorkOrders
                  initialWorkOrderId={trackingWorkOrderId}
                  onReports={(id) => {
                    setReportWorkOrderId(id);
                    switchTab("raporlar");
                  }}
                  role={me.user.role}
                  onQualityWorkOrder={(id) => {
                    setQualityWorkOrderId(id);
                    switchTab("kalite");
                  }}
                  onFieldOperation={(id) => {
                    setFieldOperationId(id);
                    switchTab("saha");
                  }}
                />
              )}
              {activeTab === "teklifler" &&
                me.user.role !== "insp_surveyor" && (
                  <InspectionQuotes
                    role={me.user.role}
                    onWorkOrders={() => switchTab("isemirleri")}
                  />
                )}
              {activeTab === "kullanicilar" && manager && (
                <section className={card}>
                  <p className="mb-4 text-sm text-slate-500">
                    Yalnız firmanıza bağlı portal kullanıcıları. Kullanıcı
                    oluşturma, erişim değişikliği ve parola sıfırlama EXIMERA
                    tarafından yönetilir.
                  </p>
                  {users.length ? (
                    <ul className="divide-y divide-slate-100">
                      {users.map((u) => (
                        <li
                          key={u.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-3"
                        >
                          <div>
                            <p className="text-sm font-semibold">
                              {u.username}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {u.roleLabel}
                            </p>
                          </div>
                          <span
                            className={cn(
                              "rounded-full px-2 py-1 text-xs font-semibold",
                              u.active
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-slate-100 text-slate-500",
                            )}
                          >
                            {u.active ? "Erişim açık" : "Erişim kapalı"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Empty>Firma kullanıcı kaydı bulunamadı.</Empty>
                  )}
                </section>
              )}
              {activeTab === "zeka" && (
                <InspectionIntelligence
                  onNavigate={(target, id) => {
                    if (target === "raporlar") {
                      setReportWorkOrderId(id);
                      switchTab("raporlar");
                    } else if (target === "kalite") {
                      setQualityWorkOrderId(id);
                      switchTab("kalite");
                    } else if (target === "gorevler") switchTab("gorevler");
                    else {
                      setTrackingWorkOrderId(id);
                      switchTab("isemirleri");
                    }
                  }}
                />
              )}
              {activeTab === "entegrasyon" && (
                <InspectionIntegration
                  role={me.user.role}
                  onRequest={() => switchTab("talepler")}
                />
              )}
              {["takip", "gorevler", "bildirimler"].includes(activeTab) && (
                <InspectionTracking
                  role={me.user.role}
                  userId={me.user.id}
                  initialView={
                    activeTab === "gorevler"
                      ? "tasks"
                      : activeTab === "bildirimler"
                        ? "notifications"
                        : "dashboard"
                  }
                  onNavigate={(target, id) => {
                    if (target === "raporlar") {
                      setReportWorkOrderId(id);
                      switchTab("raporlar");
                    } else if (target === "kalite") {
                      setQualityWorkOrderId(id);
                      switchTab("kalite");
                    } else if (target === "gorevler") switchTab("gorevler");
                    else {
                      setTrackingWorkOrderId(id);
                      switchTab("isemirleri");
                    }
                  }}
                />
              )}
              {activeTab === "izler" && (
                <section className={card}>
                  {audit.length ? (
                    <ul className="divide-y divide-slate-100">
                      {audit.map((a) => (
                        <li key={a.id} className="py-3">
                          <p className="break-words text-sm font-semibold">
                            {a.action}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {a.actor} · {dt(a.created_at)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <Empty>Firmanıza ait denetim izi yok.</Empty>
                  )}
                </section>
              )}
            </>
          )}
          <footer className="ic-footer">
            <span>
              EXIMERA <span>Gözetim & Sörvey</span>
            </span>
            <span>Firma çalışma alanı · Yetkili erişim</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
