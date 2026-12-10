"use client";
import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { ALL_TOPICS, getChapter } from "@/content";
import { api, ApiError } from "@/client/api";
import { PLAYABLE } from "@/client/progress";
import { useMe } from "@/client/queries";
import { useUi, type ThemePref } from "@/client/stores";
import { masteryLabel } from "@/engines/progression/mastery";
import { Avatar } from "@/components/home/HomeScreen";
import { InstallCard } from "@/components/home/InstallCard";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Button, cx, PageHeader, ProgressBar, SectionTitle, Sheet, Skeleton, Stars } from "@/components/ui/primitives";

export function ProfileScreen() {
  const { data: me, isLoading } = useMe();
  const [account, setAccount] = useState<"closed" | "claim" | "login">("closed");
  if (isLoading && !me) return <div className="space-y-3 py-6"><Skeleton className="h-48" /><Skeleton className="h-24" /></div>;
  if (!me) return <p className="py-10 text-center text-sm text-muted">Connect to load your profile.</p>;

  const earned = me.achievements.filter((a) => a.earnedAt);
  const completed = me.chapters.filter((c) => c.status === "completed");
  const masteryRows = ALL_TOPICS.map((t) => ({ t, m: me.mastery.find((x) => x.topicId === t.id) })).filter((r) => r.m);

  return (
    <div>
      <PageHeader title="Profile" />
      <section className="flex flex-col items-center text-center">
        <div className="rounded-full p-1 gradient-primary glow"><div className="rounded-full bg-bg p-1"><Avatar name={me.user.displayName} size={88} /></div></div>
        <h2 className="mt-3 text-2xl font-black">{me.user.displayName}</h2>
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-muted">Level {me.level.level} · {me.league} league</p>
        {me.user.isGuest ? (
          <button onClick={() => setAccount("claim")} className="mt-2 text-xs font-semibold text-primary">Guest profile · Save progress with an account →</button>
        ) : (
          <p className="mt-1 text-xs text-faint">@{me.user.username}</p>
        )}
      </section>

      <section className="mt-5 grid grid-cols-3 gap-2">
        <Tile icon="flame" iconClass="text-warning" label="Streak days" value={`${me.user.streak}`} />
        <Tile icon="star" iconClass="text-gold" label="Total XP" value={me.user.xp.toLocaleString()} />
        <Tile icon="coin" iconClass="text-gold" label="Coins" value={me.user.coins.toLocaleString()} />
      </section>
      <div className="card mt-3 p-4">
        <div className="flex justify-between text-xs font-semibold text-muted"><span>Level {me.level.level}</span><span>{me.level.current}/{me.level.needed} XP</span></div>
        <ProgressBar value={me.level.pct} className="mt-2" label="Level progress" />
      </div>

      <SectionTitle>Badges</SectionTitle>
      {earned.length ? (
        <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4">
          {earned.map((a) => (
            <div key={a.id} className="flex w-20 shrink-0 flex-col items-center text-center">
              <div className="grid h-16 w-16 place-items-center rounded-full border-2 border-gold/60 bg-gradient-to-br from-gold/30 via-primary-2/30 to-primary/30 text-3xl shadow-lg">{a.icon}</div>
              <p className="mt-1 text-[10px] font-bold leading-tight">{a.title}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted">No badges yet. Your first correct answer earns one.</p>
      )}

      <SectionTitle>Achievements</SectionTitle>
      <div className="space-y-2">
        {me.achievements.map((a) => (
          <div key={a.id} className={cx("card flex items-center gap-3 p-4", !a.earnedAt && "opacity-80")}>
            <span className={cx("text-3xl", !a.earnedAt && "grayscale")}>{a.icon}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold">{a.title}</p>
              <p className="text-xs text-muted">{a.description} · +{a.rewardXp} XP</p>
              <div className="mt-2 flex items-center gap-2">
                <ProgressBar value={(a.progress / a.target) * 100} tone={a.earnedAt ? "gold" : "primary"} label={a.title} />
                <span className="shrink-0 text-xs font-bold text-muted">{a.progress}/{a.target}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <SectionTitle>Game performance</SectionTitle>
      <div className="grid grid-cols-2 gap-2">
        <Tile label="Answers" value={`${me.stats.answers}`} />
        <Tile label="Accuracy" value={`${me.stats.accuracy}%`} />
        <Tile label="Battles finished" value={`${me.stats.sessions}`} />
        <Tile label="Longest streak" value={`${me.user.longestStreak}`} />
      </div>

      <SectionTitle>Revision</SectionTitle>
      <Link href="/revision" className="card grid grid-cols-4 gap-2 p-4 text-center">
        <Mini v={me.revision.due} l="Due" c="text-danger" />
        <Mini v={me.revision.wrong} l="Wrong" c="text-danger" />
        <Mini v={me.revision.learning} l="Learning" c="text-primary" />
        <Mini v={me.revision.mastered} l="Mastered" c="text-gold" />
      </Link>

      <SectionTitle>Chapters completed ({completed.length}/{PLAYABLE.length})</SectionTitle>
      {completed.length ? (
        <div className="space-y-2">
          {completed.map((c) => (
            <Link key={c.chapterId} href={`/chapters/${c.chapterId}`} className="card-2 flex items-center justify-between p-3">
              <span className="text-sm font-bold">{getChapter(c.chapterId)?.title}</span>
              <Stars count={c.stars} size={14} />
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted">Finish a chapter deck with at least 50% accuracy to complete it.</p>
      )}

      <SectionTitle>Mastery</SectionTitle>
      {masteryRows.length ? (
        <div className="card divide-y divide-[var(--border)]">
          {masteryRows.map(({ t, m }) => (
            <div key={t.id} className="p-3.5">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-semibold">{t.title}</span>
                <span className="shrink-0 text-xs font-bold text-muted">{masteryLabel(m!.score)} · {Math.round(m!.score)}</span>
              </div>
              <ProgressBar value={m!.score} className="mt-2" tone={m!.score >= 85 ? "gold" : "primary"} label={`${t.title} mastery`} />
            </div>
          ))}
          <p className="p-3.5 text-xs text-faint">Mastery blends accuracy, spaced recall a day or more later, and (soon) architecture exercises, so one lucky answer never maxes it out.</p>
        </div>
      ) : (
        <p className="text-sm text-muted">Play a battle to start building mastery.</p>
      )}

      <SectionTitle>Appearance</SectionTitle>
      <ThemePicker />

      <SectionTitle>Account</SectionTitle>
      <div className="space-y-2">
        {me.user.isGuest ? (
          <>
            <Button full icon="user" onClick={() => setAccount("claim")}>Create account (keeps progress)</Button>
            <Button full variant="secondary" onClick={() => setAccount("login")}>I already have an account</Button>
          </>
        ) : (
          <LogoutButton />
        )}
      </div>
      <InstallCard compact />
      <AccountSheet mode={account} onClose={() => setAccount("closed")} />
    </div>
  );
}

function Tile({ icon, iconClass, label, value }: { icon?: IconName; iconClass?: string; label: string; value: string }) {
  return (
    <div className="card p-3">
      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted">{icon && <Icon name={icon} size={14} className={iconClass} />}{label}</div>
      <p className="mt-1 text-xl font-black">{value}</p>
    </div>
  );
}

function Mini({ v, l, c }: { v: number; l: string; c: string }) {
  return <div><p className={`text-xl font-black ${c}`}>{v}</p><p className="text-[11px] text-muted">{l}</p></div>;
}

function ThemePicker() {
  const { theme, setTheme } = useUi();
  const opts: { k: ThemePref; label: string; icon: IconName }[] = [
    { k: "dark", label: "Dark", icon: "moon" },
    { k: "light", label: "Light", icon: "sun" },
    { k: "system", label: "System", icon: "monitor" },
  ];
  return (
    <div className="flex gap-1 rounded-2xl bg-surface-2 p-1" role="radiogroup" aria-label="Theme">
      {opts.map((o) => (
        <button key={o.k} role="radio" aria-checked={theme === o.k} onClick={() => setTheme(o.k)} className={cx("tap flex flex-1 items-center justify-center gap-2 rounded-xl text-sm font-bold", theme === o.k ? "bg-surface text-ink shadow" : "text-muted")}>
          <Icon name={o.icon} size={18} /> {o.label}
        </button>
      ))}
    </div>
  );
}

function LogoutButton() {
  const qc = useQueryClient();
  return (
    <Button
      full
      variant="secondary"
      icon="logout"
      onClick={async () => {
        await api("/api/auth/logout", { method: "POST" });
        localStorage.removeItem("sq-me-cache");
        qc.clear();
        location.href = "/";
      }}
    >
      Log out
    </Button>
  );
}

function AccountSheet({ mode, onClose }: { mode: "closed" | "claim" | "login"; onClose: () => void }) {
  const qc = useQueryClient();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(mode === "claim" ? "/api/auth/register" : "/api/auth/login", {
        method: "POST",
        json: mode === "claim" ? { username, password, displayName: displayName || undefined } : { username, password },
      });
      localStorage.removeItem("sq-me-cache");
      await qc.invalidateQueries();
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={mode !== "closed"} onClose={onClose} title={mode === "claim" ? "Create your account" : "Log in"}>
      <form onSubmit={submit} className="space-y-3">
        {mode === "claim" && <p className="text-sm text-muted">Your XP, streak and Wrong Stack move into the new account.</p>}
        {mode === "login" && <p className="text-sm text-muted">Progress made as a guest on this device won't be merged.</p>}
        {mode === "claim" && <Field label="Display name" value={displayName} onChange={setDisplayName} autoComplete="nickname" placeholder="Ada the Architect" />}
        <Field label="Username" value={username} onChange={setUsername} autoComplete="username" placeholder="ada_scales" required pattern="[A-Za-z0-9_]{3,24}" />
        <Field label="Password" value={password} onChange={setPassword} type="password" autoComplete={mode === "claim" ? "new-password" : "current-password"} required minLength={8} />
        {error && <p className="rounded-xl bg-danger-soft p-3 text-sm text-danger" role="alert">{error}</p>}
        <Button type="submit" full size="lg" disabled={busy}>{busy ? "Please wait…" : mode === "claim" ? "Create account" : "Log in"}</Button>
      </form>
    </Sheet>
  );
}

function Field({ label, onChange, ...rest }: { label: string; onChange: (v: string) => void } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange">) {
  return (
    <label className="block">
      <span className="text-xs font-bold text-muted">{label}</span>
      <input {...rest} onChange={(e) => onChange(e.target.value)} className="mt-1 h-12 w-full rounded-xl border border-line bg-surface-2 px-3 text-[16px] outline-none focus:border-primary" />
    </label>
  );
}
