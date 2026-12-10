"use client";
import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { applyUpdate } from "@/client/pwa";
import { useUi } from "@/client/stores";
import { Icon, type IconName } from "@/components/ui/Icon";
import { cx } from "@/components/ui/primitives";

const NAV: { href: string; label: string; icon: IconName; match: (p: string) => boolean }[] = [
  { href: "/", label: "Home", icon: "home", match: (p) => p === "/" },
  { href: "/worlds", label: "Worlds", icon: "map", match: (p) => p.startsWith("/worlds") || p.startsWith("/chapters") },
  { href: "/play", label: "Play", icon: "play", match: (p) => p.startsWith("/play") || p.startsWith("/revision") },
  { href: "/learn", label: "Learn", icon: "book", match: (p) => p.startsWith("/learn") },
  { href: "/profile", label: "Profile", icon: "user", match: (p) => p.startsWith("/profile") },
];

// Full-screen game routes hide the bottom navigation.
const isFullScreen = (p: string) => /^\/play\/(battle|daily|revision)/.test(p);

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const full = isFullScreen(pathname);
  return (
    <>
      <StatusBanners />
      <main className={cx("mx-auto w-full max-w-xl px-4", !full && "pb-nav")}>{children}</main>
      {!full && <BottomNav pathname={pathname} />}
      <Toasts />
    </>
  );
}

function BottomNav({ pathname }: { pathname: string }) {
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/85 backdrop-blur-xl" aria-label="Main">
      <ul className="mx-auto flex max-w-xl items-stretch justify-around px-2">
        {NAV.map((n) => {
          const active = n.match(pathname);
          return (
            <li key={n.href} className="flex-1">
              <Link href={n.href} className={cx("tap relative flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-semibold transition", active ? "text-primary" : "text-faint hover:text-muted")} aria-current={active ? "page" : undefined}>
                {active && <motion.span layoutId="navGlow" className="absolute top-1 h-9 w-12 rounded-2xl bg-primary/15" transition={{ type: "spring", stiffness: 500, damping: 35 }} />}
                <Icon name={n.icon} size={22} className="relative" />
                <span className="relative">{n.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function StatusBanners() {
  const { online, pending, updateReady } = useUi();
  return (
    <div className="pt-safe fixed inset-x-0 top-0 z-[60] flex flex-col items-center gap-2 px-3 pointer-events-none">
      <AnimatePresence>
        {!online && (
          <motion.div key="off" initial={{ y: -40, opacity: 0 }} animate={{ y: 8, opacity: 1 }} exit={{ y: -40, opacity: 0 }} className="pointer-events-auto flex items-center gap-2 rounded-full border border-warning/40 bg-surface px-4 py-2 text-xs font-semibold text-warning shadow-lg" role="status">
            <Icon name="wifiOff" size={16} /> Offline: progress is saved on this device{pending ? ` (${pending} to sync)` : ""}
          </motion.div>
        )}
        {online && pending > 0 && (
          <motion.div key="sync" initial={{ y: -40, opacity: 0 }} animate={{ y: 8, opacity: 1 }} exit={{ y: -40, opacity: 0 }} className="flex items-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-xs font-semibold text-muted shadow-lg" role="status">
            <Icon name="refresh" size={16} className="animate-spin" /> Syncing {pending} answer{pending > 1 ? "s" : ""}…
          </motion.div>
        )}
        {updateReady && (
          <motion.div key="upd" initial={{ y: -40, opacity: 0 }} animate={{ y: 8, opacity: 1 }} exit={{ y: -40, opacity: 0 }} className="pointer-events-auto flex items-center gap-3 rounded-full border border-primary/40 bg-surface py-1.5 pl-4 pr-1.5 text-xs font-semibold shadow-lg" role="status">
            <Icon name="sparkle" size={16} className="text-primary" /> A new version is ready
            <button onClick={applyUpdate} className="tap rounded-full gradient-primary px-3 text-white">Update</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Toasts() {
  const { toasts, dismiss } = useUi();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex flex-col items-center gap-2 px-4" aria-live="polite">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.button key={t.id} onClick={() => dismiss(t.id)} initial={{ y: 30, opacity: 0, scale: 0.9 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 30, opacity: 0 }} className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border border-gold/40 bg-surface px-4 py-3 text-left shadow-2xl">
            <span className="text-2xl">{t.icon}</span>
            <span>
              <span className="block text-sm font-bold">{t.title}</span>
              {t.body && <span className="block text-xs text-muted">{t.body}</span>}
            </span>
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}
