import { useId, type ReactNode } from "react";
import {
  SHIP_CONTAINER_TYPES,
  SHIP_CONTAINER_FEATURES,
} from "../../shared/shipRfqContainers";
import {
  SHIP_RFQ_OPERATION_TYPES,
  SHIP_RFQ_PRIORITY_LABELS,
} from "../../shared/shipRfqLabels";
import {
  SHIP_COUNTRIES,
  portsForCountry,
  supportsShipDeliveryAddress,
} from "../../shared/shipRfqRouting";
import { SHIP_SERVICE_LABELS } from "../../shared/shipRfqServices";

/** Agency-visible request fields only. Never spread internal RFQ/customer data. */
export interface ShipRfqRequestData {
  title: string;
  priority: string;
  opType: string | null;
  direction: string;
  currency: string;
  requestDate?: string | null;
  deadline: string | null;
  description: string | null;
  containerType?: string | null;
  containerCount?: number | null;
  containerFeatures?: string[];
  routing?: {
    loadingCountry?: string | null;
    incoterm?: string | null;
    loadingAddress?: string | null;
    loadingPort?: string | null;
    deliveryCountry?: string | null;
    dischargePort?: string | null;
    deliveryAddress?: string | null;
  };
  cargo: {
    description?: string | null;
    hsCode?: string | null;
    quantity?: number | null;
    unit?: string | null;
    packageType?: string | null;
    dangerousGoods?: boolean;
    imoClass?: string | null;
    specialHandling?: string | null;
  };
  services: {
    serviceKey: string;
    description: string | null;
    quantity: number | null;
    unit: string | null;
    required: boolean;
  }[];
  attachmentsNote: string | null;
}
const labelFor = (labels: Record<string, string>, key?: string | null) =>
  key ? (Object.hasOwn(labels, key) ? labels[key] : key) : "—";
const portLabel = (country?: string | null, code?: string | null) =>
  code
    ? `${portsForCountry(country || "").find(([key]) => key === code)?.[1] || code} (${code})`
    : "—";
const operationLabels = Object.fromEntries(SHIP_RFQ_OPERATION_TYPES);
const typeLabels = Object.fromEntries(SHIP_CONTAINER_TYPES);
const featureLabels = Object.fromEntries(SHIP_CONTAINER_FEATURES);
const directionLabels = {
  import: "İthalat",
  export: "İhracat",
  transit: "Transit",
};
// Display date-only business values without browser timezone conversion.
const requestDay = (value?: string | null) => {
  const match = value && /^(\d{4})-(\d{2})-(\d{2})(?:T|$)/.exec(value);
  return match ? `${match[3]}.${match[2]}.${match[1]}` : value || "—";
};
function Field({
  label,
  value,
  wide = false,
}: {
  label: string;
  value?: ReactNode;
  wide?: boolean;
}) {
  return (
    <div
      className={`min-w-0 [overflow-wrap:anywhere] ${wide ? "sm:col-span-2" : ""}`}
    >
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap text-sm font-semibold text-slate-900">
        {value === "" || value == null ? "—" : value}
      </dd>
    </div>
  );
}
function Group({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="min-w-0 space-y-3 rounded-xl border border-slate-200 p-3 sm:p-4"
    >
      <h3
        id={id}
        className="text-xs font-bold uppercase tracking-wider text-slate-600"
      >
        {title}
      </h3>
      {children}
    </section>
  );
}

/** Read-only view of the persisted admin request, separate from the agency quote plan. */
export function ShipRfqRequestSummary({
  detail,
}: {
  detail: ShipRfqRequestData;
}) {
  const id = useId();
  const grid = "grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2";
  const cargo = detail.cargo;
  return (
    <section aria-labelledby={`${id}-heading`} className="min-w-0 space-y-4">
      <h2
        id={`${id}-heading`}
        className="text-sm font-bold uppercase tracking-wider text-slate-900"
      >
        EXIMERA Talep Bilgileri
      </h2>
      <Group id={`${id}-general`} title="A. Genel Bilgiler">
        <dl className={grid}>
          <Field label="Talep Başlığı" value={detail.title} wide />
          <Field
            label="Öncelik"
            value={labelFor(SHIP_RFQ_PRIORITY_LABELS, detail.priority)}
          />
          <Field
            label="Yön"
            value={labelFor(directionLabels, detail.direction)}
          />
          <Field
            label="Operasyon Tipi"
            value={labelFor(operationLabels, detail.opType)}
          />
          <Field label="Para Birimi" value={detail.currency} />
          <Field
            label="Fiyat Talep Tarihi"
            value={requestDay(detail.requestDate)}
          />
          <Field
            label="Son Teklif Tarihi"
            value={requestDay(detail.deadline)}
          />
          <Field
            label="Açıklama (acente görür)"
            value={detail.description}
            wide
          />
        </dl>
      </Group>
      <Group id={`${id}-containers`} title="B. Konteyner Bilgileri">
        <dl className={grid}>
          <Field
            label="Konteyner Türü"
            value={labelFor(typeLabels, detail.containerType)}
          />
          <Field label="Konteyner Adedi" value={detail.containerCount} />
          <Field
            label="Konteyner Özellikleri"
            wide
            value={
              detail.containerFeatures?.length ? (
                <ul className="space-y-1">
                  {detail.containerFeatures.map((key, index) => (
                    <li key={`${key}-${index}`}>
                      {labelFor(featureLabels, key)}
                    </li>
                  ))}
                </ul>
              ) : (
                "—"
              )
            }
          />
        </dl>
        <p className="text-xs text-slate-500">
          Bunlar talep edilen özelliklerdir; uygunluk veya sertifika onayı
          değildir.
        </p>
      </Group>
      <Group id={`${id}-routing`} title="D. Liman Bilgileri">
        <dl className={grid}>
          <Field
            label="Yükleme Ülkesi"
            value={labelFor(SHIP_COUNTRIES, detail.routing?.loadingCountry)}
          />
          <Field label="Teslim Şekli" value={detail.routing?.incoterm} />
          <Field
            label="Yükleme Adresi"
            value={detail.routing?.loadingAddress}
            wide
          />
          <Field
            label="Yükleme Limanı"
            value={portLabel(
              detail.routing?.loadingCountry,
              detail.routing?.loadingPort,
            )}
          />
          <Field
            label="Teslim Ülkesi"
            value={labelFor(SHIP_COUNTRIES, detail.routing?.deliveryCountry)}
          />
          <Field
            label="Tahliye Limanı"
            value={portLabel(
              detail.routing?.deliveryCountry,
              detail.routing?.dischargePort,
            )}
          />
          <Field
            label="Teslim Adresi"
            value={
              supportsShipDeliveryAddress(detail.routing?.incoterm)
                ? detail.routing?.deliveryAddress
                : "Bu teslim şeklinde kullanılmaz"
            }
            wide
          />
        </dl>
      </Group>
      <Group id={`${id}-cargo`} title="E. Yük Bilgileri">
        <dl className={grid}>
          <Field label="Yük Açıklaması" value={cargo.description} wide />
          <Field label="GTİP Kodu (HS Code)" value={cargo.hsCode} />
          <Field label="Miktar" value={cargo.quantity} />
          <Field label="Birim" value={cargo.unit} />
          <Field label="Ambalaj Türü" value={cargo.packageType} />
          <Field
            label="Tehlikeli Yük (DG)"
            value={
              cargo.dangerousGoods === true
                ? "Evet"
                : cargo.dangerousGoods === false
                  ? "Hayır"
                  : "—"
            }
          />
          {cargo.dangerousGoods && (
            <Field label="IMO Sınıfı" value={cargo.imoClass} />
          )}
          <Field
            label="Özel Elleçleme Gereksinimleri"
            value={cargo.specialHandling}
            wide
          />
        </dl>
      </Group>
      <Group id={`${id}-services`} title="F. Talep Edilen Hizmetler">
        {detail.services.length ? (
          <ul className="space-y-3">
            {detail.services.map((service, index) => (
              <li
                key={`${service.serviceKey}-${index}`}
                className="min-w-0 rounded-lg bg-slate-50 p-3 [overflow-wrap:anywhere]"
              >
                <h4 className="mb-2 text-sm font-bold text-slate-900">
                  {labelFor(SHIP_SERVICE_LABELS, service.serviceKey)}
                </h4>
                <dl className={grid}>
                  <Field label="Miktar" value={service.quantity} />
                  <Field label="Birim" value={service.unit} />
                  <Field label="Açıklama" value={service.description} wide />
                  <Field
                    label="Zorunluluk"
                    value={service.required ? "Zorunlu" : "İsteğe bağlı"}
                  />
                </dl>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-slate-500">
            Talep edilen hizmet listesi girilmemiş.
          </p>
        )}
      </Group>
      <dl className="min-w-0 rounded-xl border border-slate-200 p-3 sm:p-4">
        <Field label="Ek Dosya Notu" value={detail.attachmentsNote} />
      </dl>
    </section>
  );
}
