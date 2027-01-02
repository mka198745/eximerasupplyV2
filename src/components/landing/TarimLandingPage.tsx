import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  ClipboardList,
  FileText,
  FlaskConical,
  Globe2,
  Leaf,
  Package,
  Search,
  SlidersHorizontal,
  Sparkles,
  Sprout,
  Truck,
  X,
} from "lucide-react";
import { useLanguage } from "../../utils/LanguageContext";
import { submitToDatabase } from "../../utils/databaseState";
import { TARIM_PRODUCTS, type BotanicalSpec } from "./tarim/tarimData";
import {
  EMPTY_FILTERS,
  GROUPS,
  filterBotanicals,
  productText,
  TARIM_CANONICAL,
  type CatalogFilters,
} from "./tarim/tarimCatalog";
import "./tarim/tarim.css";

const GROUP_ICONS = [Sprout, Leaf, FlaskConical];
const comparisonIds = [
  "thyme-med-aromatic",
  "black-seed-oil-cold-pressed",
  "thyme-essential-oil",
  "turmeric-curcumin-extract",
  "rosemary-extract-carnosic",
];
const emptyRfq = {
  company: "",
  name: "",
  email: "",
  phone: "",
  country: "",
  industry: "",
  product: "",
  quantity: "",
  form: "",
  certification: "",
  destination: "",
  incoterm: "CIF",
  notes: "",
};
type Modal =
  | { kind: "detail"; product: BotanicalSpec }
  | { kind: "rfq"; product: string; notes?: string }
  | { kind: "finder" };

/** Local, keyboard-accessible dialog; portal avoids clipping by the page or sticky header. */
function Dialog({
  title,
  onClose,
  children,
  busy = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  busy?: boolean;
}) {
  const titleId = useId();
  const host = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  const blocked = useRef(busy);
  blocked.current = busy;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const siblings = [...document.body.children].filter(
      (node): node is HTMLElement =>
        node instanceof HTMLElement &&
        !node.contains(host.current) &&
        !["SCRIPT", "STYLE", "LINK"].includes(node.tagName),
    );
    const oldInert = siblings.map((node) => node.inert);
    siblings.forEach((node) => {
      node.inert = true;
    });
    const focusable = () =>
      [
        ...(host.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]',
        ) || []),
      ].filter((node) => node.getClientRects().length);
    focusable()[0]?.focus();
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !blocked.current) {
        event.preventDefault();
        close.current();
      }
      if (event.key !== "Tab") return;
      const nodes = focusable(),
        first = nodes[0],
        last = nodes[nodes.length - 1];
      if (!first) {
        event.preventDefault();
        return;
      }
      if (
        event.shiftKey &&
        (document.activeElement === first ||
          !host.current?.contains(document.activeElement))
      ) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last ||
          !host.current?.contains(document.activeElement))
      ) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = overflow;
      siblings.forEach((node, index) => {
        node.inert = oldInert[index];
      });
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  return createPortal(
    <div
      ref={host}
      className="tarim-page ta-modal-backdrop"
      onClick={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="ta-dialog"
        tabIndex={-1}
      >
        <div className="ta-dialog-header">
          <div>
            <p className="ta-eyebrow">EXIMERA / BOTANICALS</p>
            <h2 id={titleId}>{title}</h2>
          </div>
          <button
            className="ta-icon-button"
            onClick={onClose}
            disabled={busy}
            aria-label={
              document.documentElement.lang === "en"
                ? "Close dialog"
                : "Pencereyi kapat"
            }
          >
            <X size={20} />
          </button>
        </div>
        <div className="ta-dialog-content">{children}</div>
      </section>
    </div>,
    document.body,
  );
}

export function TarimLandingPage() {
  const { language } = useLanguage();
  const tr = language === "tr";
  const copy = (turkish: string, english: string) => (tr ? turkish : english);
  const [filters, setFilters] = useState<CatalogFilters>({ ...EMPTY_FILTERS });
  const [modal, setModal] = useState<Modal | null>(null);
  const [finderQuery, setFinderQuery] = useState("");
  const [rfq, setRfq] = useState({ ...emptyRfq });
  const [sending, setSending] = useState(false);
  const [receipt, setReceipt] = useState("");
  const [error, setError] = useState("");
  const products = useMemo(() => filterBotanicals(filters), [filters]);
  const finderResults = useMemo(
    () => filterBotanicals({ ...EMPTY_FILTERS, query: finderQuery }),
    [finderQuery],
  );
  const activeFilters = Object.entries(filters).filter(([key, value]) =>
    key === "query" ? value.trim() : value !== "all",
  ).length;
  const updateFilter = (key: keyof CatalogFilters, value: string) =>
    setFilters((previous) => ({ ...previous, [key]: value }));
  const openRfq = (product = "", notes = "") => {
    setRfq((previous) => ({ ...previous, product, notes }));
    setReceipt("");
    setError("");
    setModal({ kind: "rfq", product, notes });
  };
  const selectGroup = (group: string) => {
    updateFilter("group", group);
    document.getElementById("tarim-urun-katalogu")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  };
  const submitRfq = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (sending) return;
    if (
      ![
        rfq.company,
        rfq.name,
        rfq.email,
        rfq.product,
        rfq.quantity,
        rfq.destination,
      ].every((value) => value.trim())
    ) {
      setError(
        copy(
          "Lütfen zorunlu alanlara geçerli bilgi girin.",
          "Please enter valid information in the required fields.",
        ),
      );
      return;
    }
    setSending(true);
    setError("");
    try {
      const result = await submitToDatabase({
        formId: "form-contact",
        formName: "Endüstriyel Tarım Ürünleri — RFQ",
        data: {
          source: "/endustriyel-tarim-urunleri",
          language,
          company: rfq.company.trim(),
          name: rfq.name.trim(),
          email: rfq.email.trim(),
          phone: rfq.phone.trim(),
          country: rfq.country.trim(),
          industry: rfq.industry.trim(),
          product: rfq.product.trim(),
          quantity: rfq.quantity.trim(),
          productForm: rfq.form.trim(),
          certificationRequest: rfq.certification.trim(),
          destination: rfq.destination.trim(),
          incoterm: rfq.incoterm,
          notes: rfq.notes.trim(),
          privacyAcknowledged: "true",
        },
      });
      if (!result?.ok || typeof result.id !== "string" || !result.id)
        throw new Error("Missing submission receipt");
      setReceipt(result.id);
      setRfq({ ...emptyRfq });
    } catch {
      setError(
        copy(
          "Talep kaydedilemedi. Bilgileriniz korunuyor; tekrar deneyin veya iletişim sayfamızdan bize ulaşın.",
          "Your enquiry could not be saved. Your entries are preserved; please retry or use our contact page.",
        ),
      );
    } finally {
      setSending(false);
    }
  };
  const applications = [
    ["all", "Tüm kullanım alanları", "All applications"],
    ["food-beverage", "Gıda & İçecek", "Food & Beverage"],
    ["nutraceutical", "Takviye Edici Gıdalar", "Nutraceutical"],
    ["cosmetics", "Kozmetik", "Cosmetics"],
    ["aromatherapy", "Aromaterapi", "Aromatherapy"],
    ["pharma", "İlaç & Fitoterapi", "Pharma"],
  ];
  const origins = [
    ["all", "Tüm menşeler", "All origins"],
    ["turkey", "Türkiye", "Türkiye"],
    ["india", "Hindistan", "India"],
    ["egypt", "Mısır", "Egypt"],
    ["vietnam", "Vietnam", "Vietnam"],
  ];
  const certifications = [
    ["all", "Tüm belge etiketleri", "All document tags"],
    ["iso-gmp", "ISO 22000 / GMP", "ISO 22000 / GMP"],
    ["halal-kosher", "Helal / Kosher", "Halal / Kosher"],
    ["organic", "Organik (EU / NOP)", "Organic (EU / NOP)"],
  ];
  const faqs = [
    [
      copy(
        "Minimum sipariş miktarı nasıl belirlenir?",
        "How is the minimum order quantity determined?",
      ),
      copy(
        "Katalogdaki miktarlar referans niteliğindedir. Ürün, ambalaj ve teslimat koşullarına göre geçerli minimum miktar teklif aşamasında teyit edilir.",
        "Catalog quantities are references. The applicable minimum is confirmed at quotation based on the product, packaging and delivery terms.",
      ),
    ],
    [
      copy(
        "Analiz raporu veya sertifika isteyebilir miyim?",
        "Can I request an analysis report or certificate?",
      ),
      copy(
        "Talebinizde ihtiyaç duyduğunuz raporu ve standardı belirtin. Belgenin varlığı, geçerliliği, kapsamı ve ilgili partiyle eşleşmesi ayrıca doğrulanmalıdır; katalogdaki etiketler bir belge onayı değildir.",
        "Specify the report and standard you need. Availability, validity, scope and batch matching must be verified separately; catalog tags do not constitute certification approval.",
      ),
    ],
    [
      copy(
        "Hangi ambalaj ve teslimat seçenekleri değerlendirilebilir?",
        "What packaging and delivery options can be discussed?",
      ),
      copy(
        "Ürüne göre torba, varil veya IBC gibi ambalaj gereksinimlerinizi paylaşın. Varış noktası ve Incoterm tercihiyle birlikte uygun seçenekler talep bazında değerlendirilir.",
        "Share your bag, drum or IBC packaging needs as applicable. Options are assessed for your enquiry together with the destination and preferred Incoterm.",
      ),
    ],
    [
      copy(
        "Özel spesifikasyonla talep oluşturabilir miyim?",
        "Can I submit a custom specification?",
      ),
      copy(
        "Evet. Ürün adı, form, miktar, hedef parametreler ve kullanım amacını talep notlarına ekleyin. Bu sayfada dosya yüklenmez; belge paylaşımı için ekibimizle iletişim kurun.",
        "Yes. Include the product, form, quantity, target parameters and application in your enquiry. This page does not upload files; contact our team to arrange document sharing.",
      ),
    ],
  ];
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: copy(
      "Endüstriyel Tarım Ürünleri",
      "Industrial Agricultural Products",
    ),
    url: TARIM_CANONICAL,
    description: copy(
      "Tıbbi ve aromatik bitkiler, baharatlar, yağlar ve bitkisel ekstraktlar.",
      "Medicinal and aromatic herbs, spices, oils and botanical extracts.",
    ),
    mainEntity: {
      "@type": "ItemList",
      itemListElement: TARIM_PRODUCTS.map((product, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: productText(product, tr).name,
        url: `${TARIM_CANONICAL}#${product.id}`,
      })),
    },
  };

  return (
    <div id="tarim-page-root" className="tarim-page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <section id="sec-hero-tarim" className="ta-hero">
        <div className="ta-container">
          <nav
            className="ta-breadcrumb"
            aria-label={copy("Sayfa yolu", "Breadcrumb")}
          >
            <a href="/">{copy("Ana Sayfa", "Home")}</a>
            <ChevronRight size={12} />
            <a href="/tum-sektorler">{copy("Ürünlerimiz", "Our Products")}</a>
            <ChevronRight size={12} />
            <span aria-current="page">
              {copy("Endüstriyel Tarım", "Industrial Agriculture")}
            </span>
          </nav>
          <div className="ta-hero-grid">
            <div className="ta-hero-copy">
              <p className="ta-eyebrow">
                <span className="ta-dot" />{" "}
                {copy("DOĞADAN ENDÜSTRİYE", "FROM NATURE TO INDUSTRY")}
              </p>
              <h1>
                {copy("Doğanın özünü,", "Nature’s essence.")}
                <br />
                <em>
                  {copy(
                    "işinizin gücüne dönüştürün.",
                    "Your business advantage.",
                  )}
                </em>
              </h1>
              <p className="ta-hero-intro">
                {copy(
                  "Endüstriyel Tarım Ürünleri",
                  "Industrial Agricultural Products",
                )}
              </p>
              <p className="ta-hero-description">
                {copy(
                  "Tıbbi ve aromatik bitkilerden bitkisel ekstraktlara. Üretiminize uygun hammaddeyi, teknik ihtiyaçlarınızı ve teslimat koşullarınızı birlikte netleştirelim.",
                  "From aromatic herbs to botanical extracts. Let’s define the right ingredients, technical requirements and delivery terms for your production.",
                )}
              </p>
              <div className="ta-actions">
                <a className="ta-button ta-primary" href="#tarim-urun-katalogu">
                  {copy("Ürünleri keşfedin", "Explore ingredients")}
                  <ArrowDown size={17} />
                </a>
                <button
                  className="ta-button ta-secondary"
                  onClick={() => openRfq()}
                >
                  {copy("Tedarik talebi oluştur", "Create a sourcing enquiry")}
                  <ArrowUpRight size={17} />
                </button>
              </div>
              <div className="ta-hero-note">
                <Globe2 size={16} />
                <span>
                  {copy(
                    "Bitkisel hammaddeler. İşinize özel tedarik yaklaşımı.",
                    "Botanical ingredients. A sourcing approach built around your needs.",
                  )}
                </span>
              </div>
            </div>
            <figure className="ta-hero-visual">
              <img
                src="/images/tarim-botanical-hero.webp"
                width="1440"
                height="960"
                fetchPriority="high"
                alt={copy(
                  "Kekik, biberiye ve adaçayı ile temsili botanik kompozisyon",
                  "Illustrative botanical composition with oregano, rosemary and sage",
                )}
              />
              <div className="ta-image-top">
                <Leaf size={15} />
                <span>BOTANICAL INGREDIENTS</span>
                <span>01 / 03</span>
              </div>
              <figcaption>
                <span>
                  {copy(
                    "BİTKİSEL KÖKEN. ENDÜSTRİYEL ODAK.",
                    "BOTANICAL ORIGINS. INDUSTRIAL FOCUS.",
                  )}
                </span>
                <p>
                  {copy(
                    "Her yaprakta bir başlangıç.",
                    "Every leaf, a new beginning.",
                  )}
                </p>
                <small>
                  {copy(
                    "Temsili görsel · Yapay zekâ ile oluşturulmuştur.",
                    "Illustrative image · AI-generated.",
                  )}
                </small>
              </figcaption>
            </figure>
          </div>
          <div className="ta-capabilities">
            {[
              [
                Sprout,
                copy("Bitkisel ürün portföyü", "Botanical portfolio"),
                copy(
                  `${TARIM_PRODUCTS.length} katalog kaydı, 3 ürün grubu`,
                  `${TARIM_PRODUCTS.length} catalog entries, 3 product groups`,
                ),
              ],
              [
                ClipboardList,
                copy("Teknik ihtiyacınıza göre", "Led by your requirements"),
                copy(
                  "Form, ambalaj ve belge talepleri",
                  "Form, packaging and document requests",
                ),
              ],
              [
                Truck,
                copy("Teslimat odaklı planlama", "Delivery-focused planning"),
                copy(
                  "Varış noktası ve Incoterm tercihi",
                  "Destination and Incoterm preference",
                ),
              ],
            ].map(([Icon, title, text]) => {
              const Symbol = Icon as typeof Sprout;
              return (
                <div key={String(title)}>
                  <Symbol size={22} />
                  <span>
                    <strong>{String(title)}</strong>
                    <small>{String(text)}</small>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>
      <nav
        className="ta-section-nav"
        aria-label={copy("Sayfa bölümleri", "Page sections")}
      >
        <div className="ta-container">
          <span>
            <Leaf size={16} />
            {copy("Endüstriyel Tarım", "Industrial Agriculture")}
          </span>
          <div>
            <a href="#tarim-urun-gruplari">
              {copy("Ürün grupları", "Product groups")}
            </a>
            <a href="#tarim-urun-katalogu">{copy("Katalog", "Catalog")}</a>
            <a href="#tarim-tedarik-sureci">
              {copy("Tedarik yaklaşımı", "Our approach")}
            </a>
            <a href="#tarim-sss">{copy("Sık sorulanlar", "FAQs")}</a>
          </div>
          <button onClick={() => openRfq()}>
            {copy("Talep oluştur", "Enquire")}
            <ArrowUpRight size={14} />
          </button>
        </div>
      </nav>

      <section id="tarim-urun-gruplari" className="ta-section">
        <div className="ta-container">
          <div className="ta-section-heading">
            <div>
              <p className="ta-eyebrow">
                01 / {copy("ÜRÜN EVRENİ", "PRODUCT FAMILIES")}
              </p>
              <h2>
                {copy("Üç farklı grup.", "Three ingredient families.")}
                <br />
                <span>
                  {copy("Aynı özenli yaklaşım.", "One considered approach.")}
                </span>
              </h2>
            </div>
            <p>
              {copy(
                "İhtiyacınız olan ürün grubuyla başlayın. Formülasyonunuza ve üretim sürecinize uygun seçenekleri inceleyin.",
                "Start with the ingredient family you need. Explore options for your formulation and production process.",
              )}
            </p>
          </div>
          <div className="ta-group-grid">
            {GROUPS.map((group, index) => {
              const Icon = GROUP_ICONS[index];
              return (
                <button
                  key={group.id}
                  className={`ta-group-card ta-group-${index}`}
                  onClick={() => selectGroup(group.id)}
                  aria-pressed={filters.group === group.id}
                >
                  <div className="ta-group-top">
                    <Icon size={28} strokeWidth={1.4} />
                    <span>0{index + 1}</span>
                  </div>
                  <h3>{tr ? group.tr : group.en}</h3>
                  <p>{tr ? group.descTr : group.descEn}</p>
                  <span className="ta-group-bottom">
                    {
                      TARIM_PRODUCTS.filter(
                        (product) => product.group === group.id,
                      ).length
                    }{" "}
                    {copy("ürünü inceleyin", "ingredients to explore")}
                    <ArrowUpRight size={20} />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section
        id="tarim-urun-katalogu"
        className="ta-section ta-catalog-section"
      >
        <div className="ta-container">
          <div className="ta-section-heading">
            <div>
              <p className="ta-eyebrow">
                02 / {copy("HAMMADDE KATALOĞU", "INGREDIENT CATALOG")}
              </p>
              <h2>
                {copy("Üretiminizin bir sonraki", "Find your next")}
                <br />
                <span>
                  {copy("hammaddesini bulun.", "essential ingredient.")}
                </span>
              </h2>
            </div>
            <button
              className="ta-button ta-secondary"
              onClick={() => {
                setFinderQuery("");
                setModal({ kind: "finder" });
              }}
            >
              <Sparkles size={17} />
              {copy("Ürün bulucuyu aç", "Open ingredient finder")}
            </button>
          </div>
          <div className="ta-catalog-layout">
            <aside
              className="ta-filters"
              aria-label={copy("Katalog filtreleri", "Catalog filters")}
            >
              <div className="ta-filter-heading">
                <SlidersHorizontal size={17} />
                <strong>
                  {copy("Aramanızı daraltın", "Refine your search")}
                </strong>
                {activeFilters > 0 && <span>{activeFilters}</span>}
              </div>
              <label className="ta-field">
                <span>{copy("Kullanım alanı", "Application")}</span>
                <select
                  aria-label={copy("Kullanım alanı", "Application")}
                  value={filters.application}
                  onChange={(event) =>
                    updateFilter("application", event.target.value)
                  }
                >
                  {applications.map(([id, turkish, english]) => (
                    <option key={id} value={id}>
                      {copy(turkish, english)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ta-field">
                <span>{copy("Menşe", "Origin")}</span>
                <select
                  aria-label={copy("Menşe", "Origin")}
                  value={filters.origin}
                  onChange={(event) =>
                    updateFilter("origin", event.target.value)
                  }
                >
                  {origins.map(([id, turkish, english]) => (
                    <option key={id} value={id}>
                      {copy(turkish, english)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="ta-field">
                <span>
                  {copy("Katalog belge etiketi", "Catalog document tag")}
                </span>
                <select
                  aria-label={copy(
                    "Katalog belge etiketi",
                    "Catalog document tag",
                  )}
                  value={filters.certification}
                  onChange={(event) =>
                    updateFilter("certification", event.target.value)
                  }
                >
                  {certifications.map(([id, turkish, english]) => (
                    <option key={id} value={id}>
                      {copy(turkish, english)}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="ta-reset"
                onClick={() => setFilters({ ...EMPTY_FILTERS })}
                disabled={!activeFilters}
              >
                {copy("Filtreleri sıfırla", "Reset filters")}
                <X size={14} />
              </button>
              <div className="ta-filter-help">
                <FileText size={20} />
                <p>
                  {copy(
                    "Belge etiketleri katalog bilgisidir. Geçerlilik ve partiye uygunluk talep aşamasında teyit edilir.",
                    "Document tags describe catalog information. Validity and batch applicability must be confirmed for each enquiry.",
                  )}
                </p>
              </div>
            </aside>
            <div className="ta-catalog-main">
              <label className="ta-search">
                <Search size={19} />
                <input
                  type="search"
                  aria-label={copy(
                    "Ürün kataloğunda ara",
                    "Search ingredient catalog",
                  )}
                  placeholder={copy(
                    "Ürün, botanik ad veya HS kodu arayın…",
                    "Search ingredients, botanical names or HS codes…",
                  )}
                  value={filters.query}
                  onChange={(event) =>
                    updateFilter("query", event.target.value)
                  }
                />
              </label>
              <div
                className="ta-group-tabs"
                role="group"
                aria-label={copy("Ürün grubu filtresi", "Product group filter")}
              >
                {[
                  { id: "all", tr: "Tüm ürünler", en: "All ingredients" },
                  ...GROUPS,
                ].map((group) => (
                  <button
                    key={group.id}
                    aria-pressed={filters.group === group.id}
                    onClick={() => updateFilter("group", group.id)}
                  >
                    {tr ? group.tr : group.en}
                  </button>
                ))}
              </div>
              <div className="ta-results-line">
                <p role="status" aria-live="polite">
                  <strong>{products.length}</strong>{" "}
                  {copy("ürün listeleniyor", "ingredients found")}
                </p>
                <span>
                  {copy(
                    "Katalog referansı · Stok taahhüdü değildir",
                    "Catalog reference · Not a stock commitment",
                  )}
                </span>
              </div>
              {products.length ? (
                <div className="ta-products">
                  {products.map((product) => {
                    const text = productText(product, tr),
                      index = GROUPS.findIndex(
                        (group) => group.id === product.group,
                      ),
                      Icon = GROUP_ICONS[index];
                    return (
                      <article
                        id={product.id}
                        key={product.id}
                        className="ta-product"
                        data-tarim-product={product.id}
                      >
                        <div className={`ta-product-art ta-group-${index}`}>
                          <Icon size={58} strokeWidth={0.8} />
                          <span>{product.botanicalName.split(" / ")[0]}</span>
                          <small>0{index + 1} / BOTANICALS</small>
                        </div>
                        <div className="ta-product-body">
                          <p className="ta-product-type">
                            {tr ? GROUPS[index].tr : GROUPS[index].en}
                          </p>
                          <h3>{text.name}</h3>
                          <p className="ta-latin">{product.botanicalName}</p>
                          <p className="ta-product-desc">{text.description}</p>
                          <div className="ta-product-meta">
                            <span>HS {product.hsCode}</span>
                            <Globe2 size={12} />
                            <span>
                              {copy("Menşe seçenekleri", "Origin options")}
                            </span>
                          </div>
                          <div className="ta-product-actions">
                            <button
                              onClick={() =>
                                setModal({ kind: "detail", product })
                              }
                              aria-label={`${text.name} — ${copy("Ürün detayı", "Product details")}`}
                            >
                              {copy("Ürün detayı", "Product details")}
                              <ArrowUpRight size={15} />
                            </button>
                            <button
                              onClick={() => openRfq(text.name)}
                              aria-label={`${text.name} — ${copy("Teklif iste", "Request a quote")}`}
                            >
                              {copy("Teklif iste", "Enquire")}
                              <ArrowRight size={15} />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="ta-empty">
                  <Search size={32} />
                  <h3>
                    {copy(
                      "Bu kriterlerde ürün bulunamadı.",
                      "No ingredients match these criteria.",
                    )}
                  </h3>
                  <p>
                    {copy(
                      "Filtreleri değiştirin veya özel hammadde ihtiyacınızı bize iletin.",
                      "Try adjusting the filters or discuss a custom ingredient requirement.",
                    )}
                  </p>
                  <div className="ta-actions">
                    <button
                      className="ta-button ta-secondary"
                      onClick={() => setFilters({ ...EMPTY_FILTERS })}
                    >
                      {copy("Filtreleri sıfırla", "Reset filters")}
                    </button>
                    <button
                      className="ta-button ta-primary"
                      onClick={() => openRfq()}
                    >
                      {copy("Özel talep oluştur", "Create a custom enquiry")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="ta-section ta-comparison">
        <div className="ta-container">
          <div className="ta-section-heading">
            <div>
              <p className="ta-eyebrow">
                03 / {copy("YAKINDAN BAKIN", "A CLOSER LOOK")}
              </p>
              <h2>
                {copy(
                  "Doğru seçim, doğru bilgilerle.",
                  "A clearer view of your options.",
                )}
              </h2>
            </div>
            <p>
              {copy(
                "Seçili katalog kayıtlarını yan yana inceleyin. Teknik değerler ve belgeler ilgili parti için ayrıca doğrulanır.",
                "Compare selected catalog entries side by side. Specifications and documents must be verified for the relevant batch.",
              )}
            </p>
          </div>
          <div
            className="ta-table-scroll"
            role="region"
            aria-label={copy(
              "Ürün karşılaştırma tablosu",
              "Ingredient comparison table",
            )}
            tabIndex={0}
          >
            <table>
              <caption>
                {copy(
                  "Seçili ürünler — katalog referansı, onaylı COA değildir.",
                  "Selected ingredients — catalog references, not approved COAs.",
                )}
              </caption>
              <thead>
                <tr>
                  <th scope="col">
                    {copy("Katalog bilgisi", "Catalog information")}
                  </th>
                  {comparisonIds.map((id) => {
                    const product = TARIM_PRODUCTS.find(
                      (item) => item.id === id,
                    )!;
                    return (
                      <th key={id} scope="col">
                        {productText(product, tr).name}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {[
                  ["Botanik ad", "Botanical name", "botanicalName"],
                  ["Ürün formu", "Product form", "forms"],
                  ["Ambalaj referansı", "Packaging reference", "packaging"],
                ].map(([turkish, english, key]) => (
                  <tr key={key}>
                    <th scope="row">{copy(turkish, english)}</th>
                    {comparisonIds.map((id) => {
                      const product = TARIM_PRODUCTS.find(
                        (item) => item.id === id,
                      )!;
                      const value = product[key as keyof BotanicalSpec];
                      return (
                        <td key={id}>
                          {Array.isArray(value) ? value.join(" · ") : value}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section
        id="tarim-tedarik-sureci"
        className="ta-section ta-process-section"
      >
        <div className="ta-container ta-process-layout">
          <div>
            <p className="ta-eyebrow">
              04 / {copy("TEDARİK YAKLAŞIMIMIZ", "OUR SOURCING APPROACH")}
            </p>
            <h2>
              {copy("Yalnızca ürün değil,", "More than an ingredient.")}
              <br />
              <span>
                {copy("net bir yol haritası.", "A considered way forward.")}
              </span>
            </h2>
            <p className="ta-process-intro">
              {copy(
                "İlk ihtiyaçtan teslimat planına kadar, doğru sorularla ilerleyelim.",
                "From your first requirement to delivery planning, start with the right questions.",
              )}
            </p>
            <button className="ta-text-link" onClick={() => openRfq()}>
              {copy(
                "İhtiyacınızı konuşalım",
                "Let’s discuss your requirements",
              )}
              <ArrowUpRight size={18} />
            </button>
          </div>
          <ol className="ta-process-list">
            {[
              [
                ClipboardList,
                copy("İhtiyacı tanımlayın", "Define the requirement"),
                copy(
                  "Ürün, kullanım alanı, miktar ve hedef parametreleri paylaşın.",
                  "Share the product, application, quantity and target parameters.",
                ),
              ],
              [
                FlaskConical,
                copy(
                  "Teknik kapsamı netleştirin",
                  "Clarify the technical scope",
                ),
                copy(
                  "Numune, analiz ve belge gereksinimleri ilgili ürün ve parti bazında değerlendirilir.",
                  "Sample, analysis and document requirements are assessed for the product and batch.",
                ),
              ],
              [
                Package,
                copy("Teslimatı planlayın", "Plan the delivery"),
                copy(
                  "Ambalaj, teslimat noktası ve ticari koşullar teklif aşamasında teyit edilir.",
                  "Packaging, delivery point and commercial terms are confirmed at quotation.",
                ),
              ],
            ].map(([Icon, title, description], index) => {
              const Symbol = Icon as typeof Leaf;
              return (
                <li key={String(title)}>
                  <span className="ta-step-number">0{index + 1}</span>
                  <div>
                    <Symbol size={19} />
                    <h3>{String(title)}</h3>
                    <p>{String(description)}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section id="tarim-sss" className="ta-section">
        <div className="ta-container ta-faq-layout">
          <div>
            <p className="ta-eyebrow">
              05 / {copy("MERAK EDİLENLER", "GOOD TO KNOW")}
            </p>
            <h2>{copy("Aklınızdaki sorular.", "Your questions, answered.")}</h2>
            <p>
              {copy(
                "Daha fazlası için ekibimizle iletişime geçin.",
                "For anything else, get in touch with our team.",
              )}
            </p>
            <a className="ta-text-link" href="/iletisim">
              {copy("İletişime geçin", "Contact us")}
              <ArrowUpRight size={17} />
            </a>
          </div>
          <div className="ta-faqs">
            {faqs.map(([question, answer]) => (
              <details key={question}>
                <summary>
                  {question}
                  <span aria-hidden="true">+</span>
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <section className="ta-container ta-final-section">
        <div className="ta-final">
          <div>
            <p className="ta-eyebrow">
              {copy("BİRLİKTE BAŞLAYALIM", "LET’S START A CONVERSATION")}
            </p>
            <h2>
              {copy("İyi bir ürün, doğru", "A better product starts")}
              <br />
              {copy("hammaddeyle başlar.", "with the right ingredient.")}
            </h2>
            <p>
              {copy(
                "Bir sonraki üretiminiz için ihtiyacınızı paylaşın.",
                "Tell us what you need for your next production run.",
              )}
            </p>
          </div>
          <button className="ta-button ta-primary" onClick={() => openRfq()}>
            {copy("Tedarik talebi oluştur", "Create a sourcing enquiry")}
            <ArrowUpRight size={18} />
          </button>
          <Leaf
            className="ta-final-leaf"
            size={230}
            strokeWidth={0.4}
            aria-hidden="true"
          />
        </div>
      </section>

      {modal && (
        <Dialog
          key={modal.kind}
          title={
            modal.kind === "detail"
              ? productText(modal.product, tr).name
              : modal.kind === "finder"
                ? copy(
                    "Birlikte doğru ürünü bulalım.",
                    "Find an ingredient for your needs.",
                  )
                : copy("Tedarik talebiniz", "Your sourcing enquiry")
          }
          onClose={() => setModal(null)}
          busy={sending}
        >
          {modal.kind === "detail" && (
            <>
              <p className="ta-latin">{modal.product.botanicalName}</p>
              <p>{productText(modal.product, tr).description}</p>
              <p className="ta-notice">
                {copy(
                  "Aşağıdaki değerler mevcut katalog referanslarıdır; doğrulanmış ölçüm veya parti analiz sonucu değildir. Sertifika ve uygunluk, ilgili ürün ve parti için teyit edilmelidir.",
                  "The values below are existing catalog references, not verified measurements or batch analysis results. Certification and compliance require product- and batch-specific verification.",
                )}
              </p>
              <dl className="ta-specs">
                {[
                  [
                    copy("Menşe referansı", "Origin reference"),
                    modal.product.origin,
                  ],
                  [
                    copy("Bitki parçası", "Plant part"),
                    modal.product.plantPart,
                  ],
                  [
                    copy("Ürün formları", "Product forms"),
                    modal.product.forms.join(" · "),
                  ],
                  [
                    copy("HS kodu (referans)", "HS code (reference)"),
                    modal.product.hsCode,
                  ],
                  [
                    copy(
                      "Etken madde (katalog)",
                      "Active components (catalog)",
                    ),
                    modal.product.activeComponents,
                  ],
                  [
                    copy("Saflık (katalog)", "Purity (catalog)"),
                    modal.product.purity,
                  ],
                  [
                    copy("Nem (katalog)", "Moisture (catalog)"),
                    modal.product.moisture,
                  ],
                  [
                    copy("DER / solvent (katalog)", "DER / solvent (catalog)"),
                    modal.product.derSolvent || "—",
                  ],
                  [
                    copy("Ambalaj referansı", "Packaging reference"),
                    modal.product.packaging,
                  ],
                  [
                    copy("Miktar referansı", "Quantity reference"),
                    modal.product.moq,
                  ],
                  [
                    copy("Katalog belge etiketleri", "Catalog document tags"),
                    modal.product.certifications.join(" · "),
                  ],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="ta-actions">
                <button
                  className="ta-button ta-primary"
                  onClick={() => openRfq(productText(modal.product, tr).name)}
                >
                  {copy(
                    "Bu ürün için teklif iste",
                    "Enquire about this ingredient",
                  )}
                  <ArrowUpRight size={17} />
                </button>
                <button
                  className="ta-button ta-secondary"
                  onClick={() =>
                    openRfq(
                      productText(modal.product, tr).name,
                      copy(
                        "İlgili parti için COA ve belge uygunluk bilgisi talep ediyorum.",
                        "Please provide the relevant batch COA and documentation details.",
                      ),
                    )
                  }
                >
                  {copy("COA / belge talep et", "Request COA / documents")}
                  <FileText size={17} />
                </button>
              </div>
            </>
          )}
          {modal.kind === "finder" && (
            <>
              <p>
                {copy(
                  "Bu araç yalnızca mevcut katalogda arama yapar. Harici yapay zekâ kullanmaz, analiz sonucu üretmez ve talep kaydetmez.",
                  "This tool only searches the existing catalog. It uses no external AI, produces no test results and does not save enquiries.",
                )}
              </p>
              <label className="ta-search">
                <Search size={18} />
                <input
                  value={finderQuery}
                  onChange={(event) => setFinderQuery(event.target.value)}
                  placeholder={copy(
                    "Örn. kekik, rosemary, kurkumin…",
                    "Try oregano, rosemary, curcumin…",
                  )}
                  aria-label={copy(
                    "Ürün bulucuda ara",
                    "Search ingredient finder",
                  )}
                />
              </label>
              <p role="status">
                {finderResults.length}{" "}
                {copy("katalog eşleşmesi", "catalog matches")}
              </p>
              <div className="ta-finder-results">
                {finderResults.map((product) => (
                  <button
                    key={product.id}
                    onClick={() => setModal({ kind: "detail", product })}
                  >
                    <Leaf size={18} />
                    <span>
                      <strong>{productText(product, tr).name}</strong>
                      <small>{product.botanicalName}</small>
                    </span>
                    <ArrowUpRight size={17} />
                  </button>
                ))}
                {!finderResults.length && (
                  <p>
                    {copy(
                      "Eşleşme yok. Farklı bir ürün veya botanik ad deneyin.",
                      "No matches. Try another ingredient or botanical name.",
                    )}
                  </p>
                )}
              </div>
            </>
          )}
          {modal.kind === "rfq" &&
            (receipt ? (
              <div className="ta-receipt" role="status">
                <span>
                  <Check size={28} />
                </span>
                <h3>
                  {copy(
                    "Talebiniz kaydedildi.",
                    "Your enquiry has been saved.",
                  )}
                </h3>
                <p>
                  {copy(
                    "Ekibimizin değerlendirmesi için iletildi. Bu kayıt, fiyat veya tedarik onayı değildir.",
                    "It has been submitted for our team to review. This receipt is not a price or supply approval.",
                  )}
                </p>
                <p className="ta-reference">
                  {copy("Kayıt no", "Reference")}: {receipt}
                </p>
                <button
                  className="ta-button ta-secondary"
                  onClick={() => setModal(null)}
                >
                  {copy("Kataloğa dön", "Back to catalog")}
                </button>
              </div>
            ) : (
              <form
                onSubmit={submitRfq}
                className="ta-rfq-form"
                aria-busy={sending}
              >
                <p>
                  {copy(
                    "İhtiyacınızı paylaşın; ürün ve teslimat koşulları talebinize göre değerlendirilsin. * alanlar zorunludur.",
                    "Share your requirements so product and delivery terms can be assessed. Fields marked * are required.",
                  )}
                </p>
                <fieldset disabled={sending}>
                  <div className="ta-form-grid">
                    {(
                      [
                        ["company", copy("Firma adı", "Company"), true],
                        ["name", copy("Ad soyad", "Full name"), true],
                        ["email", copy("E-posta", "Email"), true],
                        ["phone", copy("Telefon", "Phone"), false],
                        ["country", copy("Ülke", "Country"), false],
                        [
                          "industry",
                          copy(
                            "Kullanım alanı / sektör",
                            "Application / industry",
                          ),
                          false,
                        ],
                        ["product", copy("Ürün", "Ingredient"), true],
                        [
                          "quantity",
                          copy("Miktar ve birim", "Quantity and unit"),
                          true,
                        ],
                        ["form", copy("Ürün formu", "Product form"), false],
                        [
                          "certification",
                          copy("Gerekli belgeler", "Required documents"),
                          false,
                        ],
                        [
                          "destination",
                          copy("Varış noktası", "Delivery destination"),
                          true,
                        ],
                      ] as const
                    ).map(([key, label, required]) => (
                      <label className="ta-field" key={key}>
                        <span>
                          {label}
                          {required ? " *" : ""}
                        </span>
                        <input
                          name={key}
                          type={
                            key === "email"
                              ? "email"
                              : key === "phone"
                                ? "tel"
                                : "text"
                          }
                          required={required}
                          maxLength={200}
                          value={rfq[key]}
                          onChange={(event) =>
                            setRfq((previous) => ({
                              ...previous,
                              [key]: event.target.value,
                            }))
                          }
                          autoComplete={
                            key === "email"
                              ? "email"
                              : key === "name"
                                ? "name"
                                : key === "company"
                                  ? "organization"
                                  : key === "phone"
                                    ? "tel"
                                    : "off"
                          }
                        />
                      </label>
                    ))}
                    <label className="ta-field">
                      <span>Incoterm</span>
                      <select
                        value={rfq.incoterm}
                        onChange={(event) =>
                          setRfq((previous) => ({
                            ...previous,
                            incoterm: event.target.value,
                          }))
                        }
                      >
                        {["EXW", "FOB", "CFR", "CIF", "DAP", "DDP"].map(
                          (term) => (
                            <option key={term}>{term}</option>
                          ),
                        )}
                      </select>
                    </label>
                  </div>
                  <label className="ta-field">
                    <span>
                      {copy(
                        "Teknik gereksinimler ve notlar",
                        "Technical requirements and notes",
                      )}
                    </span>
                    <textarea
                      rows={3}
                      maxLength={5000}
                      value={rfq.notes}
                      onChange={(event) =>
                        setRfq((previous) => ({
                          ...previous,
                          notes: event.target.value,
                        }))
                      }
                    />
                  </label>
                  <p className="ta-form-hint">
                    {copy(
                      "Bu form dosya yüklemez. Şartname veya COA paylaşımı için ekibimizle iletişime geçin.",
                      "This form does not upload files. Contact our team to arrange specification or COA sharing.",
                    )}
                  </p>
                  <label className="ta-consent">
                    <input type="checkbox" required />
                    <span>
                      {copy(
                        "Talebimin yanıtlanması için bilgilerimin işlenmesine ilişkin",
                        "I have read the",
                      )}{" "}
                      <a
                        href="/gizlilik-politikasi"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {copy("gizlilik politikasını", "privacy policy")}
                      </a>{" "}
                      {copy(
                        "okudum.",
                        "regarding the processing of my enquiry details.",
                      )}{" "}
                      *
                    </span>
                  </label>
                  {error && (
                    <p role="alert" className="ta-form-error">
                      {error}{" "}
                      <a href="/iletisim">{copy("İletişim", "Contact")}</a>
                    </p>
                  )}
                  <button className="ta-button ta-primary" type="submit">
                    {sending
                      ? copy("Kaydediliyor…", "Saving…")
                      : copy("Talebi gönder", "Submit enquiry")}
                    <ArrowUpRight size={17} />
                  </button>
                </fieldset>
              </form>
            ))}
        </Dialog>
      )}
    </div>
  );
}
export default TarimLandingPage;
