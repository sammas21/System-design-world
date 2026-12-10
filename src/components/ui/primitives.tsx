"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { Icon, type IconName } from "./Icon";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

type BtnProps = {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "md" | "lg";
  icon?: IconName;
  full?: boolean;
} & React.ButtonHTMLAttributes<HTMLButtonElement>;

const btnBase = "tap inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none";
const btnVariant = {
  primary: "gradient-primary text-white shadow-lg shadow-primary/25",
  secondary: "bg-surface-2 text-ink border border-line hover:border-line-strong",
  ghost: "text-muted hover:text-ink hover:bg-surface-2",
  danger: "bg-danger-soft text-danger border border-danger/30",
};
const btnSize = { md: "px-4 py-2.5 text-sm", lg: "px-5 py-3.5 text-base" };

export function Button({ variant = "primary", size = "md", icon, full, className, children, ...rest }: BtnProps) {
  return (
    <button className={cx(btnBase, btnVariant[variant], btnSize[size], full && "w-full", className)} {...rest}>
      {icon && <Icon name={icon} size={18} />}
      {children}
    </button>
  );
}

export function ButtonLink({ href, variant = "primary", size = "md", icon, full, className, children }: { href: string; children: React.ReactNode } & Omit<BtnProps, "onClick">) {
  return (
    <Link href={href} className={cx(btnBase, btnVariant[variant], btnSize[size], full && "w-full", className)}>
      {icon && <Icon name={icon} size={18} />}
      {children}
    </Link>
  );
}

export function ProgressBar({ value, tone = "primary", className, label }: { value: number; tone?: "primary" | "success" | "danger" | "gold"; className?: string; label?: string }) {
  const color = { primary: "gradient-primary", success: "bg-success", danger: "bg-danger", gold: "bg-gold" }[tone];
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className={cx("h-2 w-full overflow-hidden rounded-full bg-surface-3", className)} role="progressbar" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <motion.div className={cx("h-full rounded-full", color)} initial={{ width: 0 }} animate={{ width: `${v}%` }} transition={{ duration: 0.6, ease: "easeOut" }} />
    </div>
  );
}

export function Ring({ value, size = 64, stroke = 7, children }: { value: number; size?: number; stroke?: number; children?: React.ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id="ringGrad" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0" stopColor="var(--primary)" />
            <stop offset="1" stopColor="var(--primary-2)" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--surface-3)" strokeWidth={stroke} fill="none" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} stroke="url(#ringGrad)" strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.min(100, value) / 100) }} transition={{ duration: 0.8 }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-sm font-bold">{children}</div>
    </div>
  );
}

export function Pill({ children, tone = "default", className }: { children: React.ReactNode; tone?: "default" | "primary" | "success" | "danger" | "gold"; className?: string }) {
  const t = {
    default: "bg-surface-2 text-muted border-line",
    primary: "bg-primary/15 text-primary border-primary/30",
    success: "bg-success-soft text-success border-success/30",
    danger: "bg-danger-soft text-danger border-danger/30",
    gold: "bg-gold/15 text-gold border-gold/30",
  }[tone];
  return <span className={cx("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold", t, className)}>{children}</span>;
}

export function Stars({ count, size = 16 }: { count: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${count} of 3 stars`}>
      {[1, 2, 3].map((i) => (
        <Icon key={i} name="star" size={size} className={i <= count ? "text-gold" : "text-faint"} fill={i <= count ? "currentColor" : "none"} />
      ))}
    </span>
  );
}

export function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="mb-3 mt-7 flex items-center justify-between">
      <h2 className="text-lg font-bold tracking-tight">{children}</h2>
      {action}
    </div>
  );
}

export function PageHeader({ title, subtitle, back, right }: { title: string; subtitle?: string; back?: string | (() => void); right?: React.ReactNode }) {
  return (
    <header className="pt-safe sticky top-0 z-20 -mx-4 mb-2 bg-bg/80 px-4 backdrop-blur-xl">
      <div className="flex min-h-14 items-center gap-2 py-2">
        {back &&
          (typeof back === "string" ? (
            <Link href={back} className="tap -ml-2 grid place-items-center rounded-full text-ink" aria-label="Back">
              <Icon name="back" />
            </Link>
          ) : (
            <button onClick={back} className="tap -ml-2 grid place-items-center rounded-full text-ink" aria-label="Back">
              <Icon name="back" />
            </button>
          ))}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-bold tracking-tight">{title}</h1>
          {subtitle && <p className="truncate text-xs text-muted">{subtitle}</p>}
        </div>
        {right}
      </div>
    </header>
  );
}

/** Bottom sheet for secondary actions and details. */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title?: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label={title}>
          <motion.div className="absolute inset-0 bg-black/60" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            className="pb-safe absolute inset-x-0 bottom-0 mx-auto max-h-[88dvh] max-w-xl overflow-y-auto rounded-t-3xl border border-line bg-surface shadow-2xl"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 300 }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => info.offset.y > 120 && onClose()}
          >
            <div className="sticky top-0 z-10 bg-surface/95 px-5 pb-2 pt-3 backdrop-blur">
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-surface-3" />
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold">{title}</h3>
                <button onClick={onClose} className="tap grid place-items-center rounded-full text-muted" aria-label="Close">
                  <Icon name="close" />
                </button>
              </div>
            </div>
            <div className="px-5 pb-6">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx("animate-pulse rounded-2xl bg-surface-2", className)} />;
}

/** Renders **bold** and `code` inline markup from content files. */
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith("**") && p.endsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
        if (p.startsWith("`") && p.endsWith("`")) return <code key={i}>{p.slice(1, -1)}</code>;
        if (p.startsWith("*") && p.endsWith("*") && p.length > 2) return <em key={i}>{p.slice(1, -1)}</em>;
        return <span key={i}>{p}</span>;
      })}
    </>
  );
}
