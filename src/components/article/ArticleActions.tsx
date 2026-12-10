"use client";
import { useEffect, useState } from "react";
import { api } from "@/client/api";
import { idb } from "@/client/offline-db";
import { useMe, useRefreshMe } from "@/client/queries";
import { useUi } from "@/client/stores";
import { Icon } from "@/components/ui/Icon";
import { cx } from "@/components/ui/primitives";

export function ArticleActions({ articleId }: { articleId: string }) {
  const { data: me } = useMe();
  const refresh = useRefreshMe();
  const toast = useUi((s) => s.toast);
  const [optimistic, setOptimistic] = useState<boolean | null>(null);
  const on = optimistic ?? me?.bookmarks.includes(articleId) ?? false;

  useEffect(() => {
    idb().recent.put({ articleId, viewedAt: Date.now() }).catch(() => {});
  }, [articleId]);

  return (
    <button
      className={cx("tap grid place-items-center rounded-full", on ? "text-gold" : "text-muted")}
      aria-pressed={on}
      aria-label={on ? "Remove bookmark" : "Bookmark article"}
      onClick={async () => {
        setOptimistic(!on);
        try {
          await api("/api/bookmarks", { method: "POST", json: { articleId, on: !on } });
          refresh();
        } catch {
          setOptimistic(on);
          toast({ icon: "⚠️", title: "Couldn't update bookmark", body: "Try again when you're online." });
        }
      }}
    >
      <Icon name="bookmark" fill={on ? "currentColor" : "none"} />
    </button>
  );
}
