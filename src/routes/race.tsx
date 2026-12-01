import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Canvas } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ChevronUp, ChevronDown, Flame, Smartphone, X, Pause } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { getMap, getDifficulty, CAR_COLORS } from "@/lib/game/maps";
import { input, bindKeyboard, enableTilt, disableTilt, resetInput } from "@/lib/game/input";
import { startEngine, stopEngine } from "@/lib/game/engineSound";
import { ensurePlaying } from "@/lib/music";
import { RaceScene, type Hud } from "@/components/game/RaceScene";
import { fmt } from "./garage";

type Search = { map: string; diff: string; color: string };
export const Route = createFileRoute("/race")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>): Search => ({
    map: typeof s["map"] === "string" ? s["map"] : "sakura",
    diff: typeof s["diff"] === "string" ? s["diff"] : "pro",
    color: typeof s["color"] === "string" ? s["color"] : CAR_COLORS[0]!,
  }),
  head: () => ({
    meta: [
      { title: "Race — Turbo Drift" },
      { name: "description", content: "Race rivals across anime-styled 3D tracks." },
      { property: "og:title", content: "Race — Turbo Drift" },
      { property: "og:description", content: "Race rivals across anime-styled 3D tracks." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Race,
});

const emptyHud: Hud = { phase: "countdown", countdown: 3, speed: 0, lap: 1, laps: 3, position: 1, racers: 1, timeMs: 0, nitro: 1, offroad: false };

function HoldBtn({ k, children, className, label }: { k: "up" | "down" | "left" | "right" | "boost"; children: React.ReactNode; className?: string; label: string }) {
  const set = (v: boolean) => (e: React.PointerEvent) => { e.preventDefault(); input[k] = v; };
  return (
    <button aria-label={label} onPointerDown={set(true)} onPointerUp={set(false)} onPointerLeave={set(false)} onPointerCancel={set(false)}
      onContextMenu={(e) => e.preventDefault()}
      className={`flex select-none touch-none items-center justify-center rounded-full border-2 border-border bg-hud text-foreground backdrop-blur active:scale-95 active:border-primary [&_svg]:size-8 ${className ?? ""}`}>
      {children}
    </button>
  );
}

function Race() {
  const { map: mapId, diff: diffId, color } = Route.useSearch();
  const map = getMap(mapId), diff = getDifficulty(diffId);
  const nav = useNavigate();
  const { user, loading } = useAuth();
  const hudRef = useRef<Hud>({ ...emptyHud });
  const [hud, setHud] = useState<Hud>(emptyHud);
  const [result, setResult] = useState<{ time: number; pos: number } | null>(null);
  const [tilt, setTilt] = useState(false);
  const [paused, setPaused] = useState(false);
  const [runKey, setRunKey] = useState(0);
  const [touch, setTouch] = useState(false);

  useEffect(() => { if (!loading && !user) void nav({ to: "/" }); }, [loading, user, nav]);
  useEffect(() => {
    setTouch(window.matchMedia("(pointer: coarse)").matches);
    const unbind = bindKeyboard();
    const id = setInterval(() => setHud({ ...hudRef.current }), 100);
    const start = () => { startEngine(); void ensurePlaying(); };
    window.addEventListener("pointerdown", start, { once: true }); window.addEventListener("keydown", start, { once: true });
    return () => { unbind(); clearInterval(id); stopEngine(); disableTilt(); resetInput(); window.removeEventListener("pointerdown", start); window.removeEventListener("keydown", start); };
  }, []);

  async function onFinish(time: number, pos: number) {
    setResult({ time, pos });
    if (user) await supabase.from("race_results").insert({ map_id: map.id, difficulty: diff.id, time_ms: Math.round(time), position: pos });
  }

  const restart = () => { setResult(null); hudRef.current = { ...emptyHud }; setRunKey((k) => k + 1); };

  return (
    <main className="fixed inset-0 touch-none select-none overflow-hidden bg-background" style={{ paddingLeft: "env(safe-area-inset-left)", paddingRight: "env(safe-area-inset-right)" }}>
      <div className="absolute inset-0">
        <Canvas key={runKey} dpr={[1, 1.75]} camera={{ fov: 62, near: 0.5, far: 900 }} gl={{ antialias: true }} frameloop={paused ? "never" : "always"}>
          <RaceScene map={map} diff={diff} color={color} hud={hudRef} onFinish={onFinish} />
        </Canvas>
      </div>

      {/* HUD top */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3 md:p-5">
        <div className="rounded-lg bg-hud px-4 py-2 backdrop-blur">
          <p className="text-xs uppercase text-muted-foreground">Position</p>
          <p className="font-display text-3xl">{hud.position}<span className="text-base text-muted-foreground">/{hud.racers}</span></p>
        </div>
        <div className="rounded-lg bg-hud px-4 py-2 text-center backdrop-blur">
          <p className="text-xs uppercase text-muted-foreground">Lap {hud.lap}/{hud.laps}</p>
          <p className="font-display text-xl tabular-nums">{fmt(hud.timeMs)}</p>
        </div>
        <div className="pointer-events-auto flex gap-2">
          <Button variant="outline" size="icon" aria-label="Pause" onClick={() => setPaused((p) => !p)}><Pause /></Button>
          <Button variant="outline" size="icon" aria-label="Exit race" onClick={() => nav({ to: "/garage" })}><X /></Button>
        </div>
      </div>

      {/* speedo */}
      <div className={`pointer-events-none absolute left-1/2 -translate-x-1/2 text-center ${touch ? "bottom-4 portrait:bottom-44" : "bottom-6"}`}>
        <p className="font-display text-5xl tabular-nums md:text-6xl">{hud.speed}</p>
        <p className="text-xs uppercase tracking-widest text-muted-foreground">km/h {hud.offroad && <span className="text-destructive">· off track</span>}</p>
        <div className="mx-auto mt-2 h-2 w-40 overflow-hidden rounded-full bg-muted"><div className="h-full bg-race" style={{ width: `${hud.nitro * 100}%` }} /></div>
        <p className="mt-1 text-[10px] uppercase tracking-widest text-accent">Nitro</p>
      </div>

      {hud.phase === "countdown" && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <p key={hud.countdown} className="animate-in zoom-in-50 fade-in font-display text-9xl text-accent drop-shadow-lg">{hud.countdown}</p>
        </div>
      )}
      {!touch && hud.phase !== "finished" && (
        <p className="pointer-events-none absolute bottom-6 left-6 hidden text-xs text-muted-foreground md:block">W/↑ gas · S/↓ brake · A D/← → steer · Space nitro</p>
      )}

      {/* touch controls */}
      {touch && (
        <>
          <div className="absolute bottom-6 left-4 flex gap-3">
            {!tilt && <><HoldBtn k="left" label="Steer left" className="h-20 w-20"><ArrowLeft /></HoldBtn>
              <HoldBtn k="right" label="Steer right" className="h-20 w-20"><ArrowRight /></HoldBtn></>}
          </div>
          <div className="absolute bottom-6 right-4 flex items-end gap-3">
            <HoldBtn k="down" label="Brake" className="h-16 w-16"><ChevronDown /></HoldBtn>
            <div className="flex flex-col gap-3">
              <HoldBtn k="boost" label="Nitro" className="h-14 w-20 rounded-xl text-accent"><Flame /></HoldBtn>
              <HoldBtn k="up" label="Gas" className="h-24 w-20 rounded-2xl border-primary"><ChevronUp /></HoldBtn>
            </div>
          </div>
          <button onClick={async () => { if (tilt) { disableTilt(); setTilt(false); } else setTilt(await enableTilt()); }}
            className={`absolute left-4 top-24 flex items-center gap-2 rounded-full border-2 px-3 py-2 text-xs uppercase backdrop-blur ${tilt ? "border-accent bg-accent text-accent-foreground" : "border-border bg-hud"}`}>
            <Smartphone className="size-4" /> Tilt {tilt ? "on" : "off"}
          </button>
        </>
      )}

      {paused && !result && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-sm">
          <div className="flex flex-col gap-3 text-center"><h2 className="text-4xl">PAUSED</h2>
            <Button variant="race" size="lg" onClick={() => setPaused(false)}>Resume</Button>
            <Button variant="outline" onClick={() => { setPaused(false); restart(); }}>Restart</Button></div>
        </div>
      )}

      {result && (
        <div className="absolute inset-0 flex items-center justify-center bg-background/70 backdrop-blur-sm">
          <div className="w-[90%] max-w-sm rounded-xl border border-border bg-card p-6 text-center shadow-glow">
            <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">{map.name} · {diff.name}</p>
            <h2 className="mt-2 text-6xl text-accent">P{result.pos}</h2>
            <p className="font-display text-xl">{result.pos === 1 ? "Victory!" : result.pos <= 3 ? "Podium finish!" : "Keep pushing!"}</p>
            <p className="mt-2 text-muted-foreground">Time <span className="font-display text-foreground">{fmt(result.time)}</span></p>
            <div className="mt-6 flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => nav({ to: "/garage" })}>Garage</Button>
              <Button variant="race" className="flex-1" onClick={restart}>Race again</Button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
