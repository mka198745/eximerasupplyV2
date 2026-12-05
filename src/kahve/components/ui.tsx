import type { ReactNode } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Blend,
  Bot,
  Boxes,
  CalendarDays,
  Check,
  ClipboardCheck,
  ClipboardList,
  Coffee,
  Container,
  CupSoda,
  Droplets,
  Factory,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  Flame,
  Gauge,
  GitCompare,
  Globe2,
  HelpCircle,
  Info,
  Landmark,
  Layers,
  LayoutDashboard,
  Link2,
  Mail,
  MapPin,
  Microscope,
  Package,
  PackageOpen,
  Phone,
  Ruler,
  SearchCheck,
  ShieldCheck,
  ShoppingCart,
  Ship,
  Sprout,
  Sun,
  Tag,
  Truck,
  UtensilsCrossed,
  Warehouse,
  Workflow,
  type LucideIcon,
} from "lucide-react";

export const iconMap: Record<string, LucideIcon> = {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Blend,
  Bot,
  Boxes,
  CalendarDays,
  Check,
  ClipboardCheck,
  ClipboardList,
  Coffee,
  Container,
  CupSoda,
  Droplets,
  Factory,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FlaskConical,
  Flame,
  Gauge,
  GitCompare,
  Globe2,
  HelpCircle,
  Info,
  Landmark,
  Layers,
  LayoutDashboard,
  Link2,
  Mail,
  MapPin,
  Microscope,
  Package,
  PackageOpen,
  Phone,
  Ruler,
  SearchCheck,
  ShieldCheck,
  ShoppingCart,
  Ship,
  Sprout,
  Sun,
  Tag,
  Truck,
  UtensilsCrossed,
  Warehouse,
  Workflow,
};

export function Icon({
  name,
  className = "h-5 w-5",
}: {
  name: string;
  className?: string;
}) {
  const Cmp = iconMap[name] ?? Info;
  return <Cmp className={className} aria-hidden="true" />;
}

export function Section({
  id,
  children,
  className = "",
  tone = "light",
}: {
  id: string;
  children: ReactNode;
  className?: string;
  tone?: "light" | "muted" | "dark";
}) {
  const toneClass =
    tone === "dark"
      ? "bg-[#0B1F3A] text-white"
      : tone === "muted"
        ? "bg-[#F5F7FA]"
        : "bg-white";
  return (
    <section
      id={id}
      className={`scroll-mt-24 border-b border-slate-200/70 ${toneClass} ${className}`}
    >
      <div className="mx-auto w-full max-w-[1320px] px-5 py-14 sm:px-8 desk:py-20">
        {children}
      </div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  level = 2,
  invert = false,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  level?: 1 | 2;
  invert?: boolean;
}) {
  const Tag = level === 1 ? "h1" : "h2";
  return (
    <header className="max-w-3xl">
      {eyebrow ? (
        <p
          className={`mb-3 text-xs font-semibold uppercase tracking-[0.18em] ${
            invert ? "text-[#8FB4FF]" : "text-[#1F5EFF]"
          }`}
        >
          {eyebrow}
        </p>
      ) : null}
      <Tag
        className={`text-balance text-2xl font-semibold leading-tight tracking-tight sm:text-3xl desk:text-[2.1rem] ${
          invert ? "text-white" : "text-[#0B1F3A]"
        }`}
      >
        {title}
      </Tag>
      {description ? (
        <p
          className={`mt-4 text-[0.98rem] leading-relaxed ${
            invert ? "text-slate-200" : "text-[#172033]/80"
          }`}
        >
          {description}
        </p>
      ) : null}
    </header>
  );
}

export function Card({
  children,
  className = "",
  hover = true,
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_1px_2px_rgba(11,31,58,0.04)] transition duration-300 ${
        hover
          ? "hover:-translate-y-0.5 hover:border-[#1F5EFF]/35 hover:shadow-[0_12px_32px_-18px_rgba(11,31,58,0.45)] motion-reduce:transform-none motion-reduce:transition-none"
          : ""
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function InfoCard({
  icon,
  title,
  children,
  subtitle,
}: {
  icon?: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
}) {
  return (
    <Card className="flex h-full flex-col">
      {icon ? (
        <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#1F5EFF]/8 text-[#1F5EFF] ring-1 ring-[#1F5EFF]/15">
          <Icon name={icon} />
        </span>
      ) : null}
      <h3 className="text-base font-semibold text-[#0B1F3A]">{title}</h3>
      {subtitle ? (
        <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-500">
          {subtitle}
        </p>
      ) : null}
      {children ? (
        <div className="mt-3 text-sm leading-relaxed text-[#172033]/80">{children}</div>
      ) : null}
    </Card>
  );
}

export function StatusBadge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "info" | "success" | "warning";
}) {
  const tones: Record<string, string> = {
    neutral: "bg-slate-100 text-slate-700 ring-slate-200",
    info: "bg-[#1F5EFF]/8 text-[#1F5EFF] ring-[#1F5EFF]/20",
    success: "bg-[#00A86B]/10 text-[#047857] ring-[#00A86B]/25",
    warning: "bg-amber-50 text-amber-800 ring-amber-200",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium leading-none ring-1 ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function CtaLink({
  href,
  children,
  variant = "primary",
  className = "",
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "ghost";
  className?: string;
}) {
  const base =
    "inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-[14px] font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F5EFF] focus-visible:ring-offset-2";
  const styles: Record<string, string> = {
    primary: "bg-[#1F5EFF] text-white hover:bg-[#1748c9] shadow-[0_10px_30px_-14px_rgba(31,94,255,0.9)]",
    secondary:
      "bg-white text-[#0B1F3A] ring-1 ring-slate-300 hover:ring-[#1F5EFF]/50 hover:text-[#1F5EFF]",
    ghost:
      "bg-white/15 text-white ring-1 ring-white/35 backdrop-blur-sm hover:bg-white/25",
  };
  return (
    <a href={href} className={`${base} ${styles[variant]} ${className}`}>
      {children}
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </a>
  );
}

export function Notice({
  children,
  tone = "info",
  title,
}: {
  children: ReactNode;
  tone?: "info" | "warning";
  title?: string;
}) {
  const isWarn = tone === "warning";
  return (
    <div
      className={`rounded-2xl border p-5 text-sm leading-relaxed ${
        isWarn
          ? "border-amber-200 bg-amber-50 text-amber-900"
          : "border-[#1F5EFF]/20 bg-[#1F5EFF]/5 text-[#172033]"
      }`}
    >
      {title ? (
        <p className="mb-1 flex items-center gap-2 font-semibold">
          <Icon name={isWarn ? "AlertTriangle" : "Info"} className="h-4 w-4" />
          {title}
        </p>
      ) : null}
      {children}
    </div>
  );
}

export function Grid({
  children,
  cols = 3,
}: {
  children: ReactNode;
  cols?: 2 | 3 | 4;
}) {
  const map = {
    2: "sm:grid-cols-2",
    3: "sm:grid-cols-2 xl:grid-cols-3",
    4: "sm:grid-cols-2 xl:grid-cols-4",
  } as const;
  return <div className={`grid grid-cols-1 gap-5 ${map[cols]}`}>{children}</div>;
}
