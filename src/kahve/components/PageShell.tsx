"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronDown, Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { navGroups, sectionIds } from "../lib/coffee-data";
import { Icon } from "./ui";

export default function PageShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [headerOffset, setHeaderOffset] = useState(74);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(navGroups.map((g) => [g.title, true])),
  );
  const [active, setActive] = useState<string>(sectionIds[0] ?? "");
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const toggleRef = useRef<HTMLButtonElement | null>(null);

  /* Üst sabit site menüsünün yüksekliğini dinamik olarak ölç (hover alt bar açıldığında zıplamaması için ana satırı baz al) */
  useEffect(() => {
    const updateOffset = () => {
      const headerEl = document.querySelector("header");
      if (!headerEl) {
        setHeaderOffset(0);
        return;
      }
      const firstBar = headerEl.firstElementChild as HTMLElement | null;
      const topPos = headerEl.offsetTop || 0;
      const barHeight = firstBar ? firstBar.offsetHeight + 28 : headerEl.offsetHeight;
      setHeaderOffset(Math.max(64, Math.min(112, topPos + barHeight)));
    };
    updateOffset();
    window.addEventListener("resize", updateOffset);
    return () => window.removeEventListener("resize", updateOffset);
  }, []);

  /* Tablet/masaüstü genişliğine geçildiğinde mobil drawer açık kalmamalı. */
  useEffect(() => {
    const desk = window.matchMedia("(min-width: 768px)");
    const close = () => {
      if (desk.matches) setMobileOpen(false);
    };
    close();
    desk.addEventListener("change", close);
    return () => desk.removeEventListener("change", close);
  }, []);

  /* Aktif bölüm takibi */
  useEffect(() => {
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-25% 0px -60% 0px", threshold: [0.05, 0.25, 0.5] },
    );

    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  /* Mobil drawer: Escape + odak yönetimi */
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        toggleRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    const first = drawerRef.current?.querySelector<HTMLElement>(
      "a, button, [tabindex]:not([tabindex='-1'])",
    );
    first?.focus();
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const toggleGroup = useCallback((title: string) => {
    setOpenGroups((prev) => ({ ...prev, [title]: !prev[title] }));
  }, []);

  const mini = collapsed;

  const nav = (
    <nav
      aria-label="Kahve sayfası bölüm navigasyonu"
      className="flex-1 overflow-y-auto px-3 pb-4 [scrollbar-width:thin] [scrollbar-color:rgba(148,163,184,0.45)_transparent]"
    >
      {navGroups.map((group) => {
        const groupId = `grp-${group.title.replace(/\s+/g, "-").toLowerCase()}`;
        const isOpen = openGroups[group.title] ?? true;
        return (
          <div key={group.title} className="mb-3">
            {!mini ? (
              <button
                type="button"
                onClick={() => toggleGroup(group.title)}
                aria-expanded={isOpen}
                aria-controls={groupId}
                className="flex w-full items-center justify-between rounded-lg bg-white/[0.06] px-3 py-2 text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#93C5FD] transition hover:bg-white/[0.12] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5EFF]"
              >
                <span className="text-left leading-snug">{group.title}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#93C5FD] transition-transform duration-200 motion-reduce:transition-none ${
                    isOpen ? "rotate-180" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
            ) : (
              <div className="mx-auto my-2 h-px w-8 bg-white/20" />
            )}
            <ul id={groupId} hidden={!mini && !isOpen} className="mt-1.5 space-y-1">
              {group.items.map((item) => {
                const id = item.href.replace("#", "");
                const isActive = active === id;
                return (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      aria-current={isActive ? "true" : undefined}
                      title={mini ? item.label : undefined}
                      className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] leading-snug transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5EFF] ${
                        mini ? "justify-center" : ""
                      } ${
                        isActive
                          ? "bg-[#1F5EFF] font-semibold text-white shadow-sm"
                          : "font-medium text-[#F1F5F9] hover:bg-white/[0.12] hover:text-white"
                      }`}
                    >
                      <Icon
                        name={item.icon}
                        className={`h-[18px] w-[18px] shrink-0 ${
                          isActive ? "text-white" : "text-[#93C5FD] group-hover:text-white"
                        }`}
                      />
                      {!mini ? <span className="truncate">{item.label}</span> : null}
                      {mini ? (
                        <span
                          role="tooltip"
                          className="pointer-events-none absolute left-full z-50 ml-3 hidden whitespace-nowrap rounded-lg bg-[#0B1F3A] px-3 py-1.5 text-[13px] font-medium text-white shadow-lg ring-1 ring-white/25 group-hover:block group-focus-visible:block"
                        >
                          {item.label}
                        </span>
                      ) : null}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  const brand = (
    <div
      className={`flex items-center gap-3 border-b border-white/15 px-4 py-4 ${
        mini ? "justify-center px-2" : ""
      }`}
    >
      <span
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1F5EFF] text-[14px] font-bold text-white shadow-sm"
        aria-hidden="true"
      >
        EX
      </span>
      {!mini ? (
        <span className="min-w-0">
          <span className="block truncate text-[14px] font-bold tracking-[0.14em] text-white">
            EXIMERA TRADE
          </span>
          <span className="mt-1 inline-block rounded-md bg-[#1F5EFF]/25 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-white ring-1 ring-[#60A5FA]/40">
            Kahve ve Kahve Ürünleri
          </span>
        </span>
      ) : null}
    </div>
  );

  const footerCta = (
    <div className={`border-t border-white/15 p-3 ${mini ? "px-2" : ""}`}>
      <a
        href="#teklif-formu"
        onClick={() => setMobileOpen(false)}
        title={mini ? "Kahve İçin Teklif Talep Et" : undefined}
        className={`flex items-center justify-center gap-2 rounded-xl bg-[#1F5EFF] px-3 py-3 text-[14px] font-semibold text-white shadow-sm transition hover:bg-[#1748c9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
          mini ? "px-0" : ""
        }`}
      >
        <Icon name="ClipboardList" className="h-4 w-4 text-white" />
        {!mini ? <span>Teklif Talep Et</span> : null}
      </a>
      {!mini ? (
        <a
          href="#iletisim"
          onClick={() => setMobileOpen(false)}
          className="mt-2 flex items-center justify-center gap-2 rounded-xl bg-white/[0.08] px-3 py-2.5 text-[13px] font-semibold text-white ring-1 ring-white/25 transition hover:bg-white/[0.16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5EFF]"
        >
          <Icon name="Mail" className="h-4 w-4 text-[#93C5FD]" />
          <span>İletişim</span>
        </a>
      ) : null}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5F7FA]" style={{ paddingTop: `${headerOffset}px` }}>
      {/* Masaüstü sidebar */}
      <aside
        aria-label="Ana navigasyon"
        style={{ top: `${headerOffset}px` }}
        className={`fixed bottom-0 left-0 z-40 hidden flex-col border-r border-white/15 bg-[#0B1F3A] text-white shadow-xl transition-[width] duration-300 motion-reduce:transition-none desk:flex ${
          collapsed ? "w-[82px]" : "w-[288px]"
        }`}
      >
        {brand}
        <div className="pt-3 flex-1 min-h-0 flex flex-col">{nav}</div>
        {footerCta}
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Menüyü genişlet" : "Menüyü daralt"}
          className="m-3 mt-0 flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-3 py-2.5 text-[13px] font-medium text-[#F1F5F9] transition hover:bg-white/[0.14] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5EFF]"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4 text-white" aria-hidden="true" />
          ) : (
            <>
              <PanelLeftClose className="h-4 w-4 text-[#93C5FD]" aria-hidden="true" />
              <span>Menüyü daralt</span>
            </>
          )}
        </button>
      </aside>

      {/* Mobil açma düğmesi */}
      <button
        ref={toggleRef}
        type="button"
        onClick={() => setMobileOpen(true)}
        aria-expanded={mobileOpen}
        aria-controls="mobile-drawer"
        className="fixed bottom-5 left-5 z-40 flex items-center gap-2 rounded-full bg-[#0B1F3A] px-4 py-3 text-[14px] font-semibold text-white shadow-lg ring-1 ring-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5EFF] desk:hidden"
      >
        <Menu className="h-5 w-5 text-white" aria-hidden="true" />
        <span>Menü</span>
      </button>

      {/* Mobil drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 desk:hidden">
          <div
            className="absolute inset-0 bg-[#0B1F3A]/70 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div
            id="mobile-drawer"
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Bölüm navigasyonu"
            className="absolute inset-y-0 left-0 flex w-[86%] max-w-[300px] flex-col bg-[#0B1F3A] text-white shadow-2xl"
          >
            <div className="flex items-start justify-between">
              {brand}
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Menüyü kapat"
                className="m-4 rounded-lg p-2 text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5EFF]"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="pt-3 flex-1 min-h-0 flex flex-col">{nav}</div>
            {footerCta}
          </div>
        </div>
      ) : null}

      {/* Ana içerik */}
      <div
        className={`transition-[padding] duration-300 motion-reduce:transition-none ${
          collapsed ? "desk:pl-[82px]" : "desk:pl-[288px]"
        }`}
      >
        <main id="icerik">{children}</main>
      </div>
    </div>
  );
}
