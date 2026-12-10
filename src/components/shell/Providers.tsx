"use client";
import { MotionConfig } from "framer-motion";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { registerPwa } from "@/client/pwa";
import { useUi } from "@/client/stores";

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: (n, e) => n < 2 && (e as { status?: number }).status !== 403, refetchOnWindowFocus: true, networkMode: "always" },
          mutations: { networkMode: "always" },
        },
      }),
  );
  useEffect(() => {
    useUi.getState().initTheme();
    registerPwa();
    const refresh = () => client.invalidateQueries();
    window.addEventListener("sq:synced", refresh);
    return () => window.removeEventListener("sq:synced", refresh);
  }, [client]);
  return (
    <QueryClientProvider client={client}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </QueryClientProvider>
  );
}
