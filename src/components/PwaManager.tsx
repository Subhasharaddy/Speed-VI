import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import { Download, Share } from "lucide-react";
import { toast } from "sonner";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const isStandalone = () =>
  typeof window !== "undefined" &&
  (window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as unknown as { standalone?: boolean }).standalone === true);

const isIos = () =>
  typeof navigator !== "undefined" && /iphone|ipad|ipod/i.test(navigator.userAgent);

/** Registers the service worker, announces updates and shows an "Install app" button. */
export function PwaManager() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [deferred, setDeferred] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [iosHint, setIosHint] = useState(false);

  useEffect(() => {
    setInstalled(isStandalone());
    const onPrompt = (e: Event) => { e.preventDefault(); setDeferred(e as InstallEvent); };
    const onInstalled = () => { setInstalled(true); setDeferred(null); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    // Production only: a service worker in `vite dev` would serve stale files.
    if (import.meta.env.PROD && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").then((reg) => {
        reg.addEventListener("updatefound", () => {
          const sw = reg.installing;
          if (!sw) return;
          sw.addEventListener("statechange", () => {
            if (sw.state === "installed" && navigator.serviceWorker.controller) {
              toast("A new version of Turbo Drift is ready", {
                duration: Infinity,
                action: { label: "Reload", onClick: () => sw.postMessage("SKIP_WAITING") },
              });
            }
          });
        });
        let reloaded = false;
        navigator.serviceWorker.addEventListener("controllerchange", () => {
          if (reloaded) return; reloaded = true; window.location.reload();
        });
      }).catch((err) => console.warn("Service worker registration failed", err));
    }
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  // Never cover the race HUD; hide once installed.
  if (installed || path.startsWith("/race")) return null;
  const canIosHint = isIos();
  if (!deferred && !canIosHint) return null;

  const onClick = async () => {
    if (deferred) {
      await deferred.prompt();
      await deferred.userChoice.catch(() => undefined);
      setDeferred(null);
    } else setIosHint((v) => !v);
  };

  return (
    <div className="fixed bottom-3 right-3 z-50 flex flex-col items-end gap-2" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      {iosHint && (
        <p className="max-w-[16rem] rounded-lg border border-border bg-card p-3 text-xs text-foreground shadow-glow">
          In Safari tap <Share className="inline size-3" /> Share, then “Add to Home Screen”.
        </p>
      )}
      <button onClick={onClick}
        className="flex items-center gap-2 rounded-full border-2 border-primary bg-card/90 px-4 py-2 text-xs font-semibold uppercase backdrop-blur active:scale-95">
        <Download className="size-4" /> Install app
      </button>
    </div>
  );
}
