import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ProductNavigation } from "../../components/layout/ProductNavigation";
import type { ProductSubmenuItem } from "../types";

/** Isolate public CSS/theme from WXM's global light/dark overrides. No scripts in the frame. */
export function ProductMenuPreview({
  items,
  theme,
  language,
  mobile,
  catalogHref,
  selectedId,
  onSelect,
}: {
  items: ProductSubmenuItem[];
  theme: "dark" | "light";
  language: "tr" | "en";
  mobile: boolean;
  catalogHref: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [target, setTarget] = useState<HTMLDivElement | null>(null);
  const [height, setHeight] = useState(620);
  const initialize = () => {
    const doc = frame.current?.contentDocument;
    if (!doc || doc.getElementById("product-preview-root")) return;
    document
      .querySelectorAll('link[rel="stylesheet"],style')
      .forEach((style) => doc.head.appendChild(style.cloneNode(true)));
    doc.body.style.margin = "0";
    const root = doc.createElement("div");
    root.id = "product-preview-root";
    doc.body.appendChild(root);
    setTarget(root);
  };
  useEffect(initialize, []);
  useEffect(() => {
    if (!target) return;
    const html = target.ownerDocument.documentElement;
    html.setAttribute("data-theme", theme);
    html.classList.toggle("dark", theme === "dark");
    html.lang = language;
    html.style.backgroundColor = theme === "dark" ? "#020617" : "#fff";
  }, [target, theme, language]);
  useEffect(() => {
    if (!target) return;
    const resize = () =>
      setHeight(
        Math.min(
          680,
          Math.max(200, Math.ceil(target.getBoundingClientRect().height) + 2),
        ),
      );
    const observer = new ResizeObserver(resize);
    observer.observe(target);
    resize();
    return () => observer.disconnect();
  }, [target]);
  return (
    <>
      <iframe
        ref={frame}
        title="Ürünlerimiz mega menü önizlemesi"
        sandbox="allow-same-origin"
        onLoad={initialize}
        src="about:blank"
        className={
          mobile
            ? "mx-auto block w-full max-w-sm border-0"
            : "block w-full min-w-[960px] border-0"
        }
        style={{ height }}
      />
      {target &&
        createPortal(
          <ProductNavigation
            items={items}
            theme={theme}
            language={language}
            compact={mobile}
            catalogHref={catalogHref}
            isActive={(item) => item.id === selectedId}
            onNavigate={() => {}}
            onPreviewSelect={onSelect}
          />,
          target,
        )}
    </>
  );
}
