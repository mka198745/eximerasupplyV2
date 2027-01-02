import {
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  Coffee,
  Fish,
  Leaf,
  Nut,
  CookingPot,
  Construction,
  Disc3,
  Factory,
  Flame,
  FlaskConical,
  Landmark,
  Layers,
  Mountain,
  Scissors,
  Sprout,
  Wheat,
  type LucideIcon,
} from "lucide-react";
import type { ProductSubmenuItem } from "../../wxm/types";
import { cn } from "../../utils/cn";

const icons: Record<string, LucideIcon> = {
  "sec-baharatlar": CookingPot,
  "sec-ekstraktlar": Leaf,
  "sec-su-urunleri": Fish,
  "sec-hindistan-cevizi": Nut,
  "sec-tarim-emtialari": Wheat,
  "sec-kahve": Coffee,
  "sec-aktif-karbon": FlaskConical,
  "sec-tarim": Sprout,
  "sec-metal": Flame,
  "sec-chemical": FlaskConical,
  "sec-plastic": Layers,
  "sec-gubre": Wheat,
  "sec-rubber": Disc3,
  "sec-yapi": Construction,
  "sec-cimento": Factory,
  "sec-mermer": Landmark,
  "sec-klinker": Mountain,
  "sec-textile": Scissors,
};

/** Same icon logic for public cards, WXM editor rows and previews. */
export function ProductSectorIcon({ item }: { item: ProductSubmenuItem }) {
  const Icon = item.iconMode !== "custom" ? icons[item.id] : undefined;
  return Icon ? (
    <Icon size={18} strokeWidth={1.6} data-product-icon="auto" />
  ) : item.icon ? (
    <span data-product-icon="custom">{item.icon}</span>
  ) : (
    <Boxes size={18} />
  );
}

/** Shared presentation only: Header remains the source for configured links, visibility and active state. */
export function ProductNavigation({
  items,
  language,
  theme,
  isActive,
  onNavigate,
  catalogHref,
  compact = false,
  onPreviewSelect,
}: {
  items: ProductSubmenuItem[];
  language: "tr" | "en";
  theme: "dark" | "light";
  isActive: (item: ProductSubmenuItem) => boolean;
  onNavigate: () => void;
  catalogHref: string;
  compact?: boolean;
  onPreviewSelect?: (id: string) => void;
}) {
  const light = theme === "light";
  const all = items.find((item) => item.id === "sec-all");
  const sectors = items.filter((item) => item.id !== "sec-all");
  const title = (item: ProductSubmenuItem) =>
    language === "tr" ? item.labelTr || item.label : item.label || item.labelTr;
  const focus =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2";
  return (
    <div
      data-product-navigation={compact ? "mobile" : "desktop"}
      className={cn(
        "overflow-hidden rounded-3xl border text-left",
        compact
          ? "mt-3"
          : "grid shadow-[0_28px_80px_-20px_rgba(2,6,23,0.5)] lg:grid-cols-[15.5rem_minmax(0,1fr)]",
        light
          ? "border-slate-200 bg-white text-slate-900"
          : "border-white/10 bg-slate-950 text-slate-100",
      )}
    >
      <div
        className={cn(
          "relative flex flex-col overflow-hidden",
          compact ? "p-5" : "p-6",
          light ? "bg-slate-50" : "bg-slate-900/70",
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-teal-500/10 blur-3xl"
        />
        <div className="relative">
          <span
            className={cn(
              "mb-5 inline-flex h-11 w-11 items-center justify-center rounded-2xl border",
              light
                ? "border-teal-200 bg-teal-50 text-teal-700"
                : "border-teal-400/20 bg-teal-400/10 text-teal-300",
            )}
          >
            <Boxes size={22} aria-hidden="true" />
          </span>
          <p
            className={cn(
              "text-[10px] font-bold uppercase tracking-[0.2em]",
              light ? "text-teal-700" : "text-teal-300",
            )}
          >
            {language === "tr" ? "Ürün portföyümüz" : "Our product portfolio"}
          </p>
          <h2 className="mt-2 text-2xl font-semibold leading-tight tracking-tight">
            {language === "tr"
              ? "İhtiyacınız olan sektörü keşfedin."
              : "Find your industry."}
          </h2>
          <p
            className={cn(
              "mt-3 text-xs leading-relaxed",
              light ? "text-slate-600" : "text-slate-400",
            )}
          >
            {language === "tr"
              ? "Hammadde ve ürün gruplarını inceleyin, işinize uygun seçeneklere ulaşın."
              : "Explore raw materials and product groups to find the right options for your business."}
          </p>
        </div>
        <a
          href={all?.href || catalogHref}
          onClick={(event) => {
            if (onPreviewSelect) {
              event.preventDefault();
              onPreviewSelect(all?.id || "");
            } else onNavigate();
          }}
          aria-current={all && isActive(all) ? "page" : undefined}
          className={cn(
            "relative mt-5 flex min-h-11 items-center justify-between gap-3 rounded-xl bg-teal-700 px-4 py-3 text-xs font-bold text-[#fff] transition-colors hover:bg-teal-800 motion-reduce:transition-none",
            focus,
            light ? "ring-offset-slate-50" : "ring-offset-slate-900",
          )}
        >
          <span>
            {all
              ? title(all)
              : language === "tr"
                ? "Tüm ürünleri incele"
                : "Explore all products"}
          </span>
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
        {!compact && (
          <div
            className={cn(
              "relative mt-auto pt-8",
              light ? "text-slate-500" : "text-slate-400",
            )}
          >
            <span className="flex items-center gap-2 text-xs">
              <span
                className="h-1.5 w-1.5 rounded-full bg-teal-500"
                aria-hidden="true"
              />
              {sectors.length}{" "}
              {language === "tr"
                ? "sektör, tek noktadan erişim"
                : "industries, one place"}
            </span>
            <ArrowDownRight
              size={28}
              strokeWidth={1}
              className="mt-4 opacity-40"
              aria-hidden="true"
            />
          </div>
        )}
      </div>
      <div className={cn("min-w-0", compact ? "p-3" : "p-5")}>
        <div
          className={cn(
            "mb-3 flex items-center justify-between gap-3 px-2 text-[10px] font-semibold uppercase tracking-[0.16em]",
            light ? "text-slate-500" : "text-slate-400",
          )}
        >
          <span>{language === "tr" ? "Sektörler" : "Industries"}</span>
          <span className="font-mono tracking-normal">
            {String(sectors.length).padStart(2, "0")}
          </span>
        </div>
        <div
          className={cn(
            "grid gap-1.5",
            compact ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-3",
          )}
        >
          {sectors.map((sector) => {
            const active = isActive(sector);
            const description =
              language === "tr"
                ? sector.desc || sector.descEn
                : sector.descEn || sector.desc;
            return (
              <a
                key={sector.id}
                href={sector.href}
                onClick={(event) => {
                  if (onPreviewSelect) {
                    event.preventDefault();
                    onPreviewSelect(sector.id);
                  } else onNavigate();
                }}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex min-w-0 items-start gap-3 rounded-2xl border p-3 transition-colors duration-200 motion-reduce:transition-none",
                  focus,
                  light ? "ring-offset-white" : "ring-offset-slate-950",
                  active
                    ? light
                      ? "border-teal-200 bg-teal-50"
                      : "border-teal-400/30 bg-teal-400/10"
                    : light
                      ? "border-transparent hover:border-slate-200 hover:bg-slate-50"
                      : "border-transparent hover:border-white/10 hover:bg-white/[0.04]",
                )}
              >
                <span
                  className={cn(
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors motion-reduce:transition-none",
                    light
                      ? "border-slate-200 bg-white text-slate-600 group-hover:border-teal-200 group-hover:text-teal-700"
                      : "border-white/10 bg-slate-900 text-slate-400 group-hover:border-teal-400/30 group-hover:text-teal-300",
                    active &&
                      (light
                        ? "border-teal-200 text-teal-700"
                        : "border-teal-400/30 text-teal-300"),
                  )}
                  aria-hidden="true"
                >
                  <ProductSectorIcon item={sector} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-start justify-between gap-1.5">
                    <span className="break-words text-xs font-semibold leading-5">
                      {title(sector)}
                    </span>
                    <ArrowUpRight
                      size={13}
                      className={cn(
                        "mt-1 shrink-0 transition-colors motion-reduce:transition-none",
                        light
                          ? "text-slate-400 group-hover:text-teal-700"
                          : "text-slate-600 group-hover:text-teal-300",
                      )}
                      aria-hidden="true"
                    />
                  </span>
                  {description && (
                    <span
                      className={cn(
                        "mt-1 line-clamp-2 text-[11px] leading-[1.6]",
                        light ? "text-slate-500" : "text-slate-400",
                      )}
                    >
                      {description}
                    </span>
                  )}
                  {sector.badge && (
                    <span
                      className={cn(
                        "mt-1.5 inline-flex rounded-md px-1.5 py-0.5 text-[9px] font-bold",
                        light
                          ? "bg-teal-100 text-teal-800"
                          : "bg-teal-400/10 text-teal-300",
                      )}
                    >
                      {sector.badge}
                    </span>
                  )}
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </div>
  );
}
