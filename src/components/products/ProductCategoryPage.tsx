import { ArrowUpRight, ClipboardList } from "lucide-react";
import { ProductSectorIcon } from "../layout/ProductNavigation";
import { ADDITIONAL_PRODUCT_SECTORS } from "../../shared/additionalProductSectors";
import type { ProductSubmenuItem } from "../../wxm/types";
import { useLanguage } from "../../utils/LanguageContext";

/** Category entry pages, not a fabricated inventory or specification sheet. */
export function ProductCategoryPage({
  sector,
}: {
  sector: ProductSubmenuItem;
}) {
  const { language } = useLanguage();
  const tr = language === "tr";
  const requirements = tr
    ? [
        "Ürün adı, çeşit ve kullanım amacı",
        "Talep edilen miktar ve ambalaj",
        "Menşe tercihi ve teknik gereksinimler",
        "Teslimat noktası ve hedef tarih",
      ]
    : [
        "Product name, variety and intended use",
        "Required quantity and packaging",
        "Origin preference and technical requirements",
        "Delivery destination and target date",
      ];
  return (
    <section
      data-product-category={sector.id}
      className="min-h-[65vh] bg-slate-950 px-5 pb-16 pt-32 text-slate-200 sm:px-8"
    >
      <div className="mx-auto max-w-6xl">
        <nav
          aria-label={tr ? "Sayfa yolu" : "Breadcrumb"}
          className="mb-10 flex flex-wrap items-center gap-2 text-xs text-slate-400"
        >
          <a href="/" className="hover:underline">
            {tr ? "Ana Sayfa" : "Home"}
          </a>
          <span aria-hidden="true">/</span>
          <a href="/tum-sektorler" className="hover:underline">
            {tr ? "Tüm Sektörler" : "All Sectors"}
          </a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{tr ? sector.labelTr : sector.label}</span>
        </nav>
        <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <span className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-teal-500/30 bg-teal-500/10 text-teal-600">
              <ProductSectorIcon item={sector} />
            </span>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-teal-600">
              {tr ? "Ürün portföyümüz" : "Our product portfolio"}
            </p>
            <h1 className="break-words text-3xl font-bold leading-tight tracking-tight text-slate-100 md:text-5xl">
              {tr ? sector.labelTr : sector.label}
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-slate-400">
              {tr ? sector.desc : sector.descEn}
            </p>
            <p className="mt-5 max-w-xl text-sm leading-relaxed text-slate-400">
              {tr
                ? "İhtiyacınızı ekibimizle paylaşın. Ürün uygunluğu, teknik özellikler, gerekli belgeler ve teslimat koşulları talebinize göre ayrıca değerlendirilir."
                : "Share your requirements with our team. Product suitability, specifications, required documentation and delivery terms are assessed for each enquiry."}
            </p>
            <a
              href="/iletisim"
              className="mt-8 inline-flex min-h-11 items-center gap-3 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-[#fff] hover:bg-teal-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-500"
            >
              {tr ? "Tedarik talebini paylaş" : "Discuss your sourcing needs"}
              <ArrowUpRight size={18} />
            </a>
          </div>
          <aside className="self-start rounded-3xl border border-slate-800 bg-slate-900 p-7">
            <ClipboardList className="mb-4 text-teal-600" size={24} />
            <h2 className="text-lg font-semibold text-slate-100">
              {tr ? "Talebiniz için hazırlayın" : "Prepare your enquiry"}
            </h2>
            <ul className="mt-5 space-y-4 text-sm text-slate-400">
              {requirements.map((text, index) => (
                <li key={text} className="flex gap-3">
                  <span className="font-mono text-teal-600">0{index + 1}</span>
                  {text}
                </li>
              ))}
            </ul>
            <p className="mt-6 border-t border-slate-800 pt-5 text-xs leading-relaxed text-slate-500">
              {tr
                ? "Bu sayfa kategori tanıtımıdır; stok, fiyat, analiz sonucu veya sertifikasyon taahhüdü içermez."
                : "This is a category overview, not a stock, price, test result or certification commitment."}
            </p>
          </aside>
        </div>
        <nav
          aria-label={
            tr ? "Diğer ürün kategorileri" : "Other product categories"
          }
          className="mt-14 flex flex-wrap gap-3 border-t border-slate-800 pt-7"
        >
          {ADDITIONAL_PRODUCT_SECTORS.filter(
            (item) => item.id !== sector.id,
          ).map((item) => (
            <a
              key={item.id}
              href={item.href}
              className="rounded-full border border-slate-800 px-4 py-2 text-xs text-slate-400 hover:border-teal-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-500"
            >
              {tr ? item.labelTr : item.label}
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}
