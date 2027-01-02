import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  ArrowDown,
  ArrowUpRight,
  Check,
  ChevronRight,
  ClipboardList,
  FlaskConical,
  Globe2,
  Leaf,
  Sprout,
  Truck,
  X,
} from "lucide-react";
import { useLanguage } from "../../utils/LanguageContext";
import { submitToDatabase } from "../../utils/databaseState";
import { TARIM_PRODUCTS } from "./tarim/tarimData";
import { GROUPS, TARIM_CANONICAL } from "./tarim/tarimCatalog";
import "./tarim/tarim.css";

const GROUP_ICONS = [Sprout, Leaf, FlaskConical];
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
  const [modalOpen, setModalOpen] = useState(false);
  const [rfq, setRfq] = useState({ ...emptyRfq });
  const [sending, setSending] = useState(false);
  const [receipt, setReceipt] = useState("");
  const [error, setError] = useState("");
  const openRfq = (product = "", notes = "") => {
    setRfq((previous) => ({ ...previous, product, notes }));
    setReceipt("");
    setError("");
    setModalOpen(true);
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
      itemListElement: GROUPS.map((group, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: tr ? group.tr : group.en,
        url: `${TARIM_CANONICAL}#tarim-grup-${group.id}`,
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
                <a className="ta-button ta-primary" href="#tarim-urun-gruplari">
                  {copy("Ürün gruplarını keşfedin", "Explore product groups")}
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
                copy("3 ana ürün grubu", "3 ingredient families"),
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
                <article
                  key={group.id}
                  className={`ta-group-card ta-group-${index}`}
                  id={`tarim-grup-${group.id}`}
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
                    {copy("ürün", "ingredients")}
                  </span>
                </article>
              );
            })}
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

      {modalOpen && (
        <Dialog
          title={copy("Tedarik talebiniz", "Your sourcing enquiry")}
          onClose={() => setModalOpen(false)}
          busy={sending}
        >
          {receipt ? (
            <div className="ta-receipt" role="status">
              <span>
                <Check size={28} />
              </span>
              <h3>
                {copy("Talebiniz kaydedildi.", "Your enquiry has been saved.")}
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
                onClick={() => setModalOpen(false)}
              >
                {copy("Sayfaya dön", "Back to page")}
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
          )}
        </Dialog>
      )}
    </div>
  );
}
export default TarimLandingPage;
