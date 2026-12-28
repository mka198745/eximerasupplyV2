import {
  ArrowRight,
  Building2,
  ChartNoAxesCombined,
  ChevronRight,
  ClipboardCheck,
  FileCheck2,
  FileText,
  FlaskConical,
  History,
  Layers3,
  PlugZap,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react";
import type { InspectionAdminTab } from "./InspectionAdminChrome";
export interface InspectionAdminOverviewData {
  companies: {
    total: number;
    approved: number;
    byStatus: Record<string, number>;
  };
  usersTotal: number;
  requests: { total: number };
  workOrders: { total: number };
  reports: { total: number };
  auditRecent: {
    id: string;
    action: string;
    company_name: string | null;
    actor: string;
    created_at: string;
  }[];
  smtp: boolean;
  selfRegistration: string;
}
const statuses: Record<string, string> = {
  draft: "Taslak",
  submitted: "Başvuru alındı",
  under_review: "İncelemede",
  approved: "Onaylı",
  additional_info_required: "Ek bilgi bekleniyor",
  rejected: "Reddedildi",
  suspended: "Askıda",
  expired: "Süresi dolmuş",
};
/** Display-only administrative summary. Existing overview API is the sole data
 * source. Opening a card never approves, creates or toggles a domain setting. */
export function InspectionAdminOverview({
  data,
  onNavigate,
}: {
  data: InspectionAdminOverviewData;
  onNavigate: (t: InspectionAdminTab) => void;
}) {
  const metrics = [
    {
      label: "Gözetim firması",
      value: data.companies.total,
      note: `${data.companies.approved} onaylı firma`,
      target: "firmalar" as const,
      Icon: Building2,
      tone: "blue",
    },
    {
      label: "Gözetim talebi",
      value: data.requests.total,
      note: "Kayıtlı gözetim talepleri",
      target: "talepler" as const,
      Icon: FileText,
      tone: "violet",
    },
    {
      label: "İş emri",
      value: data.workOrders.total,
      note: "Kayıtlı operasyon iş emirleri",
      target: "isemirleri" as const,
      Icon: ClipboardCheck,
      tone: "teal",
    },
    {
      label: "Rapor kaydı",
      value: data.reports.total,
      note: "Onay durumundan bağımsız toplam",
      target: "raporlar" as const,
      Icon: FileCheck2,
      tone: "amber",
    },
  ];
  const modules = [
    {
      title: "Operasyon Takibi",
      description:
        "Zaman çizelgesi, görevler ve gecikme uyarılarını inceleyin.",
      target: "takip" as const,
      Icon: Layers3,
      tag: "OPERASYON",
    },
    {
      title: "Karar Zekâsı ve Performans",
      description: "Firma performansına ve açıklanabilir kontrollere ulaşın.",
      target: "zeka" as const,
      Icon: ChartNoAxesCombined,
      tag: "ANALİTİK",
    },
    {
      title: "Numune ve Uygunsuzluklar",
      description:
        "Teslim zinciri, laboratuvar ve düzeltici faaliyetleri izleyin.",
      target: "kalite" as const,
      Icon: FlaskConical,
      tag: "KALİTE",
    },
    {
      title: "Raporlar ve Dokümanlar",
      description:
        "Rapor sürümlerini, revizyonları ve onay geçmişini inceleyin.",
      target: "raporlar" as const,
      Icon: FileCheck2,
      tag: "RAPORLAMA",
    },
  ];
  return (
    <div className="ia-overview">
      <section className="ia-hero" aria-labelledby="ia-hero-title">
        <div className="ia-hero-content">
          <p className="ia-eyebrow">
            <span /> EXIMERA İÇ BİRİMİ
          </p>
          <h3 id="ia-hero-title">
            Operasyonun tamamı.
            <br />
            <span>Tek bir yönetim merkezi.</span>
          </h3>
          <p>
            Gözetim ağınızı koordine edin. Talepten saha operasyonuna, kalite
            kayıtlarından rapor incelemesine her aşamayı takip edin.
          </p>
          <div className="ia-hero-actions">
            <button
              className="ia-button ia-button-mint"
              onClick={() => onNavigate("talepler")}
            >
              Gözetim taleplerini aç <ArrowRight size={15} />
            </button>
            <button
              className="ia-hero-link"
              onClick={() => onNavigate("firmalar")}
            >
              Firmaları yönet <ChevronRight size={15} />
            </button>
          </div>
        </div>
        <div className="ia-control-art" aria-hidden="true">
          <div className="ia-art-grid" />
          <span className="ia-art-center">
            <ShieldCheck size={45} strokeWidth={1.3} />
          </span>
          <span className="ia-art-node ia-art-node-one">
            <Building2 size={20} />
          </span>
          <span className="ia-art-node ia-art-node-two">
            <ClipboardCheck size={20} />
          </span>
          <span className="ia-art-caption">INSPECTION CONTROL CENTER</span>
        </div>
      </section>
      <section className="ia-metrics" aria-label="Gözetim yönetimi özeti">
        {metrics.map(({ label, value, note, target, Icon, tone }) => (
          <button
            key={target}
            className={"ia-metric ia-tone-" + tone}
            onClick={() => onNavigate(target)}
          >
            <span className="ia-metric-top">
              <span className="ia-icon-tile">
                <Icon size={19} />
              </span>
              <ArrowRight size={15} />
            </span>
            <strong className="ia-metric-value">
              {value.toLocaleString("tr-TR")}
            </strong>
            <span className="ia-metric-label">{label}</span>
            <span className="ia-metric-note">{note}</span>
          </button>
        ))}
      </section>
      <p className="ia-scope-note" role="note">
        <ShieldCheck size={14} /> Özet, yetkiniz kapsamındaki toplam kayıtları
        gösterir. TEST ONLY kayıtları varsa toplamlara dahildir; işlem öncesi
        kayıt etiketini kontrol edin.
      </p>
      <div className="ia-section-heading">
        <div>
          <p className="ia-kicker">GÜNLÜK ÇALIŞMA ALANINIZ</p>
          <h3>Yönetim araçlarına hızlı erişim</h3>
        </div>
        <span>İnceleyin. Koordine edin. Kararı siz verin.</span>
      </div>
      <section
        className="ia-module-grid"
        aria-label="Gözetim yönetimi kısayolları"
      >
        {modules.map(({ title, description, target, Icon, tag }) => (
          <button
            className="ia-module"
            key={target}
            onClick={() => onNavigate(target)}
          >
            <span className="ia-module-top">
              <Icon size={22} strokeWidth={1.6} />
              <span>{tag}</span>
            </span>
            <strong>{title}</strong>
            <span className="ia-module-description">{description}</span>
            <span className="ia-module-link">
              Yönetim alanını aç <ArrowRight size={15} />
            </span>
          </button>
        ))}
      </section>
      <div className="ia-insights-grid">
        <section className="ia-panel" aria-labelledby="ia-status-title">
          <div className="ia-panel-heading">
            <div>
              <p className="ia-kicker">GÖZETİM AĞINIZ</p>
              <h3 id="ia-status-title">Firma durum dağılımı</h3>
            </div>
            <button
              className="ia-text-link"
              onClick={() => onNavigate("firmalar")}
            >
              Firmalar <ArrowRight size={14} />
            </button>
          </div>
          {Object.keys(data.companies.byStatus).length ? (
            <ul className="ia-status-list">
              {Object.entries(data.companies.byStatus).map(
                ([status, count]) => (
                  <li key={status}>
                    <div>
                      <span className={"ia-status-dot ia-status-" + status} />
                      <span>{statuses[status] || status}</span>
                      <strong>{count.toLocaleString("tr-TR")}</strong>
                    </div>
                    <span className="ia-status-track" aria-hidden="true">
                      <span
                        className={"ia-status-fill ia-status-" + status}
                        style={{
                          width: `${data.companies.total ? Math.min(100, (count / data.companies.total) * 100) : 0}%`,
                        }}
                      />
                    </span>
                  </li>
                ),
              )}
            </ul>
          ) : (
            <div className="ia-empty">
              <Building2 size={26} />
              <strong>Henüz firma kaydı yok</strong>
              <p>Gözetim Firmaları bölümünden kayıt oluşturabilirsiniz.</p>
            </div>
          )}
        </section>
        <section
          className="ia-panel ia-governance"
          aria-labelledby="ia-governance-title"
        >
          <div className="ia-panel-heading">
            <div>
              <p className="ia-kicker">ERİŞİM & YÖNETİŞİM</p>
              <h3 id="ia-governance-title">Kontrol sizde</h3>
            </div>
            <ShieldCheck size={21} />
          </div>
          <div className="ia-governance-row">
            <span className="ia-governance-icon">
              <Users size={18} />
            </span>
            <div>
              <strong>Aktif portal kullanıcıları</strong>
              <p>Gözetim firması rollerine ait hesaplar</p>
            </div>
            <button
              className="ia-user-total"
              onClick={() => onNavigate("kullanicilar")}
            >
              {data.usersTotal.toLocaleString("tr-TR")}
              <ChevronRight size={14} />
              <span className="sr-only"> kullanıcıyı yönet</span>
            </button>
          </div>
          <div className="ia-governance-row">
            <span className="ia-governance-icon">
              <Settings size={18} />
            </span>
            <div>
              <strong>Self-service başvuru kabulü</strong>
              <p>
                {data.selfRegistration === "on"
                  ? "Açık · başvurular otomatik onaylanmaz."
                  : "Kapalı · kayıtlar EXIMERA tarafından eklenir."}
              </p>
            </div>
            <span className="ia-neutral-badge">
              {data.selfRegistration === "on" ? "Açık" : "Kapalı"}
            </span>
          </div>
          <p className="ia-human-note">
            Firma doğrulaması ve nihai rapor onayı yetkili kişinin açık kararını
            gerektirir. Özet ekranı hiçbir onayı otomatik tamamlamaz.
          </p>
          <button
            className="ia-button ia-button-secondary ia-wide"
            onClick={() => onNavigate("ayarlar")}
          >
            Modül ayarlarını görüntüle <ArrowRight size={14} />
          </button>
        </section>
      </div>
      <section
        className="ia-panel ia-audit-panel"
        aria-labelledby="ia-audit-title"
      >
        <div className="ia-panel-heading">
          <div>
            <p className="ia-kicker">İŞLEM GEÇMİŞİ</p>
            <h3 id="ia-audit-title">Son denetim izleri</h3>
          </div>
          <button className="ia-text-link" onClick={() => onNavigate("izler")}>
            Tüm kayıtlar <ArrowRight size={14} />
          </button>
        </div>
        {data.auditRecent.length ? (
          <ul className="ia-audit-list">
            {data.auditRecent.slice(0, 5).map((a) => (
              <li key={a.id}>
                <span className="ia-audit-icon">
                  <History size={16} />
                </span>
                <div>
                  <strong>{a.action}</strong>
                  <p>
                    {a.company_name || "Firma belirtilmemiş"}{" "}
                    <span>· {a.actor}</span>
                  </p>
                </div>
                <time dateTime={a.created_at}>
                  {new Date(a.created_at).toLocaleString("tr-TR", {
                    dateStyle: "short",
                    timeStyle: "short",
                  })}
                </time>
              </li>
            ))}
          </ul>
        ) : (
          <div className="ia-empty">
            <History size={25} />
            <strong>Henüz denetim kaydı yok</strong>
            <p>Kayıtlı işlemler bu alanda görünecek.</p>
          </div>
        )}
      </section>
      <section className="ia-integration-strip">
        <span className="ia-integration-icon">
          <PlugZap size={23} />
        </span>
        <div>
          <h3>EXIMERA API Entegrasyonu</h3>
          <p>
            Sürümlü sözleşme, aktarım kuyruğu ve yetkili entegrasyon kayıtları.
          </p>
        </div>
        <button
          className="ia-button ia-button-secondary"
          onClick={() => onNavigate("entegrasyon")}
        >
          Entegrasyonu aç <ArrowRight size={14} />
        </button>
      </section>
    </div>
  );
}
