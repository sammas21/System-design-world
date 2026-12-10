"use client";
import { useEffect, useState } from "react";
import { useUi } from "@/client/stores";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/primitives";

export function InstallCard({ compact }: { compact?: boolean }) {
  const prompt = useUi((s) => s.installPrompt);
  const setPrompt = useUi((s) => s.setInstallPrompt);
  const [standalone, setStandalone] = useState(true);
  const [ios, setIos] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    setStandalone(matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
    setIos(/iphone|ipad|ipod/i.test(navigator.userAgent));
    setDismissed(!compact && localStorage.getItem("sq-install-dismissed") === "1");
  }, [compact]);

  if (standalone || dismissed || (!prompt && !ios)) return null;

  return (
    <div className="card mt-4 flex items-center gap-3 p-4">
      <div className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl gradient-primary text-white">
        <Icon name="install" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">Install System Quest</p>
        <p className="text-xs text-muted">{prompt ? "Play full-screen and offline, like a native app." : "Tap Share, then “Add to Home Screen”."}</p>
      </div>
      {prompt ? (
        <Button
          onClick={async () => {
            await prompt.prompt();
            setPrompt(null);
          }}
        >
          Install
        </Button>
      ) : null}
      {!compact && (
        <button
          className="tap grid place-items-center text-faint"
          aria-label="Dismiss"
          onClick={() => {
            localStorage.setItem("sq-install-dismissed", "1");
            setDismissed(true);
          }}
        >
          <Icon name="close" size={18} />
        </button>
      )}
    </div>
  );
}
