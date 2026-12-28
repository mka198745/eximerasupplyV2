"use client";

import {
  ArrowDownLeft,
  ArrowRight,
  BadgeCheck,
  Bell,
  Building2,
  CalendarDays,
  ChartNoAxesCombined,
  ChevronRight,
  ClipboardCheck,
  FileCheck2,
  FileText,
  FlaskConical,
  Layers3,
  MapPin,
  PlugZap,
  ShieldCheck,
} from "lucide-react";

/** Presentation only. Every count and notice comes from the current tenant's
 * existing overview/onboarding endpoints. No synthetic trend or progress data. */
export function InspectionCompanyOverview({
  company,
  counts,
  notifications,
  unread,
  onNavigate,
}: {
  company: {
    name: string;
    code: string;
    country: string | null;
    city: string | null;
    statusLabel: string;
    servicesLabel: string[];
  };
  counts: {
    requests: number;
    workOrders: number;
    regions: number;
    certificates: number;
    services: number;
  };
  notifications: {
    id: string;
    title: string;
    body: string | null;
    created_at: string;
    read_at: string | null;
  }[];
  unread: number;
  onNavigate: (
    tab:
      | "talepler"
      | "isemirleri"
      | "bolgeler"
      | "sertifikalar"
      | "yetkinlikler"
      | "takip"
      | "zeka"
      | "kalite"
      | "raporlar"
      | "entegrasyon"
      | "bildirimler"
      | "profil",
  ) => void;
}) {
  const metrics = [
    {
      label: "Atanan talep",
      value: counts.requests,
      target: "talepler" as const,
      Icon: FileText,
      note: "Firmanıza yönlendirilen talepler",
      tone: "blue",
    },
    {
      label: "İş emri",
      value: counts.workOrders,
      target: "isemirleri" as const,
      Icon: ClipboardCheck,
      note: "Yetkiniz kapsamındaki iş emirleri",
      tone: "teal",
    },
    {
      label: "Hizmet bölgesi",
      value: counts.regions,
      target: "bolgeler" as const,
      Icon: MapPin,
      note: "Kayıtlı operasyon bölgeleriniz",
      tone: "violet",
    },
    {
      label: "Doğrulanmış belge",
      value: counts.certificates,
      target: "sertifikalar" as const,
      Icon: BadgeCheck,
      note: "Geçerli ve EXIMERA doğrulamalı",
      tone: "amber",
    },
  ];
  const modules = [
    {
      title: "Operasyon Takibi",
      description:
        "İş emirleri, zaman çizelgesi ve gecikme uyarıları bir arada.",
      target: "takip" as const,
      Icon: Layers3,
      tag: "OPERASYON",
    },
    {
      title: "Karar Zekâsı ve Performans",
      description:
        "Firma performansı ve açıklanabilir rapor / belge kontrolleri.",
      target: "zeka" as const,
      Icon: ChartNoAxesCombined,
      tag: "ANALİTİK",
    },
    {
      title: "Numune ve Uygunsuzluklar",
      description:
        "Numune, teslim zinciri, laboratuvar ve düzeltici faaliyetler.",
      target: "kalite" as const,
      Icon: FlaskConical,
      tag: "KALİTE",
    },
    {
      title: "Raporlar ve Dokümanlar",
      description: "Taslaklar, PDF sürümleri ve EXIMERA inceleme süreçleri.",
      target: "raporlar" as const,
      Icon: FileCheck2,
      tag: "RAPORLAMA",
    },
  ];
  return (
    <div className="ic-overview">
      <section className="ic-welcome" aria-labelledby="ic-welcome-title">
        <div className="ic-welcome-content">
          <p className="ic-eyebrow">
            <span /> GÖZETİM VE SÖRVEY
          </p>
          <h3 id="ic-welcome-title">
            Her aşamada netlik.
            <br />
            <span>Her operasyonda kontrol.</span>
          </h3>
          <p>
            Talepten nihai rapora, firmanızın tüm gözetim süreçlerini tek bir
            çalışma alanından yönetin.
          </p>
          <div className="ic-welcome-actions">
            <button
              className="ic-button ic-button-mint"
              onClick={() => onNavigate("isemirleri")}
            >
              İş emirlerime git <ArrowRight size={16} />
            </button>
            <button
              className="ic-hero-link"
              onClick={() => onNavigate("takip")}
            >
              Operasyon takibini aç <ChevronRight size={16} />
            </button>
          </div>
        </div>
        <div className="ic-orbit" aria-hidden="true">
          <div className="ic-orbit-ring ic-ring-one" />
          <div className="ic-orbit-ring ic-ring-two" />
          <div className="ic-orbit-center">
            <ClipboardCheck size={46} strokeWidth={1.25} />
          </div>
          <span className="ic-orbit-node ic-node-top">
            <ShieldCheck size={20} />
          </span>
          <span className="ic-orbit-node ic-node-bottom">
            <FileCheck2 size={20} />
          </span>
          <span className="ic-orbit-caption">INSPECTION WORKSPACE</span>
        </div>
      </section>

      <section aria-label="Firma özeti" className="ic-metrics">
        {metrics.map(({ label, value, target, Icon, note, tone }) => (
          <button
            key={target}
            className={"ic-metric ic-tone-" + tone}
            onClick={() => onNavigate(target)}
          >
            <span className="ic-metric-top">
              <span className="ic-icon-tile">
                <Icon size={19} />
              </span>
              <ArrowDownLeft size={16} className="ic-metric-arrow" />
            </span>
            <span className="ic-metric-value">
              {value.toLocaleString("tr-TR")}
            </span>
            <span className="ic-metric-label">{label}</span>
            <span className="ic-metric-note">{note}</span>
          </button>
        ))}
      </section>

      <div className="ic-section-heading">
        <div>
          <p className="ic-kicker">ÇALIŞMA ALANINIZ</p>
          <h3>Süreçlerinize hızlı erişim</h3>
        </div>
        <span className="ic-section-caption">
          Size atanan işler. Tek bir merkez.
        </span>
      </div>
      <section className="ic-module-grid" aria-label="Süreç kısayolları">
        {modules.map(({ title, description, target, Icon, tag }) => (
          <button
            key={target}
            className="ic-module"
            onClick={() => onNavigate(target)}
          >
            <span className="ic-module-top">
              <span className="ic-module-icon">
                <Icon size={22} strokeWidth={1.6} />
              </span>
              <span className="ic-module-tag">{tag}</span>
            </span>
            <strong>{title}</strong>
            <span className="ic-module-description">{description}</span>
            <span className="ic-module-link">
              Çalışma alanını aç <ArrowRight size={15} />
            </span>
          </button>
        ))}
      </section>

      <div className="ic-bottom-grid">
        <section
          className="ic-panel ic-notifications"
          aria-labelledby="ic-notices-title"
        >
          <div className="ic-panel-heading">
            <div>
              <span className="ic-kicker">GÜNCEL KAYITLAR</span>
              <h3 id="ic-notices-title">
                Son bildirimler{" "}
                {unread > 0 && (
                  <span className="ic-count">{unread} okunmamış</span>
                )}
              </h3>
            </div>
            <button
              className="ic-text-link"
              onClick={() => onNavigate("bildirimler")}
            >
              Tümü <ArrowRight size={14} />
            </button>
          </div>
          {notifications.length ? (
            <ul className="ic-notice-list">
              {notifications.slice(0, 4).map((n) => (
                <li key={n.id}>
                  <span
                    className={
                      "ic-notice-icon" + (!n.read_at ? " is-unread" : "")
                    }
                  >
                    <Bell size={17} />
                  </span>
                  <div>
                    <button
                      onClick={() => onNavigate("bildirimler")}
                      className="ic-notice-title"
                    >
                      {n.title}
                    </button>
                    {n.body && <p>{n.body}</p>}
                    <time dateTime={n.created_at}>
                      <CalendarDays size={12} />
                      {new Date(n.created_at).toLocaleString("tr-TR", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </time>
                  </div>
                  {!n.read_at && (
                    <span className="ic-unread-dot">
                      <span className="sr-only">Okunmamış</span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <div className="ic-empty-notices">
              <Bell size={25} strokeWidth={1.4} />
              <strong>Henüz bildiriminiz yok</strong>
              <p>Firmanıza ait yeni bildirimler burada görünecek.</p>
            </div>
          )}
        </section>
        <section
          className="ic-panel ic-company-panel"
          aria-labelledby="ic-company-title"
        >
          <div className="ic-panel-heading">
            <div>
              <span className="ic-kicker">KURUMSAL KİMLİK</span>
              <h3 id="ic-company-title">Firma kartınız</h3>
            </div>
            <Building2 size={20} />
          </div>
          <strong className="ic-company-name">{company.name}</strong>
          <div className="ic-company-meta">
            <span>{company.code}</span>
            <span>
              <MapPin size={13} />
              {[company.city, company.country].filter(Boolean).join(", ") ||
                "Konum belirtilmemiş"}
            </span>
          </div>
          <span className="ic-company-status">{company.statusLabel}</span>
          <div className="ic-company-services">
            <span>Beyan edilen hizmet</span>
            <button
              className="ic-text-link"
              onClick={() => onNavigate("yetkinlikler")}
            >
              {counts.services} hizmet <ChevronRight size={14} />
            </button>
          </div>
          <p className="ic-company-scope">
            Hizmet beyanı, doğrulanmış akreditasyon anlamına gelmez.
            Güncellemeler EXIMERA tarafından yönetilir.
          </p>
          <button
            className="ic-button ic-button-secondary ic-profile-button"
            onClick={() => onNavigate("profil")}
          >
            Firma profilini görüntüle <ArrowRight size={14} />
          </button>
        </section>
      </div>

      <section className="ic-integration-strip">
        <span className="ic-integration-icon">
          <PlugZap size={22} />
        </span>
        <div>
          <h3>EXIMERA API Entegrasyonu</h3>
          <p>
            API sözleşmesini ve yetkiniz kapsamındaki aktarım kayıtlarını
            görüntüleyin.
          </p>
        </div>
        <button
          className="ic-button ic-button-secondary"
          onClick={() => onNavigate("entegrasyon")}
        >
          Entegrasyonu aç <ArrowRight size={14} />
        </button>
      </section>
      <p className="ic-overview-footnote">
        <ShieldCheck size={14} /> Yalnız firmanıza ve rolünüze açık kayıtlar
        gösterilir. Nihai rapor onayı EXIMERA yetkilisinin açık kararını
        gerektirir.
      </p>
    </div>
  );
}
