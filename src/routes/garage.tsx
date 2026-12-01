import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Music, LogOut, Trophy, Play, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { MAPS, DIFFICULTIES, CAR_COLORS } from "@/lib/game/maps";
import { saveMusic, musicName, musicEnabled, toggleMusic, ensurePlaying, getVolume, setVolume } from "@/lib/music";

export const Route = createFileRoute("/garage")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Garage — Turbo Drift" },
      { name: "description", content: "Pick your map, difficulty, car color and music before the race." },
      { property: "og:title", content: "Garage — Turbo Drift" },
      { property: "og:description", content: "Pick your map, difficulty, car color and music before the race." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Garage,
});

type Result = { map_id: string; difficulty: string; time_ms: number; position: number };
export const fmt = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}.${String(Math.floor(ms % 1000)).padStart(3, "0")}`;

function Garage() {
  const { user, loading, username } = useAuth();
  const nav = useNavigate();
  const [mapId, setMapId] = useState(() => localStorage.getItem("map") ?? MAPS[0]!.id);
  const [diff, setDiff] = useState(() => localStorage.getItem("diff") ?? "pro");
  const [color, setColor] = useState(() => localStorage.getItem("color") ?? CAR_COLORS[0]!);
  const [song, setSong] = useState(musicName());
  const [musicOn, setMusicOn] = useState(musicEnabled());
  const [vol, setVol] = useState(getVolume());
  const [results, setResults] = useState<Result[]>([]);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (!loading && !user) void nav({ to: "/" }); }, [loading, user, nav]);
  useEffect(() => {
    if (!user) return;
    supabase.from("race_results").select("map_id,difficulty,time_ms,position").order("time_ms").limit(200)
      .then(({ data }) => setResults(data ?? []));
  }, [user]);
  useEffect(() => { localStorage.setItem("map", mapId); localStorage.setItem("diff", diff); localStorage.setItem("color", color); }, [mapId, diff, color]);
  useEffect(() => { const f = () => void ensurePlaying(); window.addEventListener("pointerdown", f, { once: true }); return () => window.removeEventListener("pointerdown", f); }, []);

  const best = (m: string) => results.filter((r) => r.map_id === m && r.difficulty === diff)[0];
  const wins = results.filter((r) => r.position === 1).length;

  if (!user) return <div className="min-h-dvh bg-background" />;
  return (
    <main className="min-h-dvh bg-background pb-28">
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-background/90 px-4 py-3 backdrop-blur md:px-10">
        <h1 className="text-xl">TURBO <span className="text-primary">DRIFT</span></h1>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-muted-foreground sm:inline">Racer</span>
          <span className="font-display text-accent">{username}</span>
          <Button variant="ghost" size="icon" aria-label="Sign out" onClick={async () => { await supabase.auth.signOut(); void nav({ to: "/" }); }}><LogOut /></Button>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 pt-6 md:px-10">
        <div className="grid grid-cols-3 gap-3">
          {[["Races", results.length], ["Wins", wins], ["Podiums", results.filter((r) => r.position <= 3).length]].map(([l, v]) => (
            <div key={l} className="rounded-lg border border-border bg-card p-4">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">{l}</p>
              <p className="font-display text-3xl">{v}</p>
            </div>
          ))}
        </div>

        <h2 className="mt-8 text-lg uppercase">Choose map</h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {MAPS.map((m) => {
            const b = best(m.id);
            return (
              <button key={m.id} onClick={() => setMapId(m.id)}
                className={`group overflow-hidden rounded-xl border-2 text-left transition ${mapId === m.id ? "border-primary shadow-glow" : "border-border"}`}>
                <div className="relative h-28" style={{ background: `linear-gradient(180deg, ${m.sky}, ${m.fog} 55%, ${m.ground} 56%, ${m.groundAlt})` }}>
                  <svg viewBox="-220 -80 460 300" className="absolute inset-0 h-full w-full opacity-90">
                    <polygon points={m.points.map(([x, z]) => `${x},${z}`).join(" ")} fill="none" stroke={m.road} strokeWidth={16} strokeLinejoin="round" />
                    <polygon points={m.points.map(([x, z]) => `${x},${z}`).join(" ")} fill="none" stroke={m.curbA} strokeWidth={3} strokeDasharray="10 10" strokeLinejoin="round" />
                  </svg>
                </div>
                <div className="bg-card p-3">
                  <p className="font-display">{m.name}</p>
                  <p className="text-xs text-muted-foreground">{m.tagline}</p>
                  <p className="mt-1 text-xs text-accent">{b ? `Best ${fmt(b.time_ms)}` : "No time yet"}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div>
            <h2 className="text-lg uppercase">Difficulty</h2>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {DIFFICULTIES.map((d) => (
                <button key={d.id} onClick={() => setDiff(d.id)}
                  className={`rounded-lg border-2 p-3 text-left transition ${diff === d.id ? "border-accent bg-accent text-accent-foreground" : "border-border bg-card"}`}>
                  <p className="font-display">{d.name}</p>
                  <p className="text-xs opacity-80">{d.aiCount} rivals · {d.laps} laps</p>
                </button>
              ))}
            </div>
            <h2 className="mt-6 text-lg uppercase">Car color</h2>
            <div className="mt-3 flex gap-3">
              {CAR_COLORS.map((c) => (
                <button key={c} aria-label={`Color ${c}`} onClick={() => setColor(c)}
                  className={`h-10 w-10 rounded-full border-4 transition ${color === c ? "scale-110 border-accent" : "border-border"}`} style={{ backgroundColor: c }} />
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-5">
            <h2 className="flex items-center gap-2 text-lg uppercase"><Music className="size-5 text-primary" /> Background music</h2>
            <p className="mt-2 text-sm text-muted-foreground">{song ? `Now set: ${song}` : "Pick a song from your device — it plays in the garage and during races."}</p>
            <input ref={fileRef} type="file" accept="audio/*" className="hidden" onChange={async (e) => {
              const f = e.target.files?.[0]; if (!f) return;
              await saveMusic(f); setSong(f.name); toast.success("Music set!");
            }} />
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <Button variant="outline" onClick={() => fileRef.current?.click()}>{song ? "Change song" : "Choose song"}</Button>
              <label className="flex items-center gap-2 text-sm"><Switch checked={musicOn} onCheckedChange={(v) => { setMusicOn(v); toggleMusic(v); }} /> Music on</label>
            </div>
            <div className="mt-4 flex items-center gap-3"><Volume2 className="size-4 text-muted-foreground" />
              <Slider value={[vol * 100]} max={100} onValueChange={([v]) => { const n = (v ?? 50) / 100; setVol(n); setVolume(n); }} /></div>
          </div>
        </div>

        {results.length > 0 && (
          <>
            <h2 className="mt-8 flex items-center gap-2 text-lg uppercase"><Trophy className="size-5 text-accent" /> Best times</h2>
            <div className="mt-3 divide-y divide-border rounded-xl border border-border bg-card">
              {results.slice(0, 6).map((r, i) => (
                <div key={i} className="flex justify-between px-4 py-2 text-sm">
                  <span>{MAPS.find((m) => m.id === r.map_id)?.name} · {DIFFICULTIES.find((d) => d.id === r.difficulty)?.name}</span>
                  <span className="font-display">P{r.position} · {fmt(r.time_ms)}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/90 p-4 backdrop-blur">
        <Button asChild variant="race" size="lg" className="mx-auto flex h-14 w-full max-w-md text-lg">
          <Link to="/race" search={{ map: mapId, diff, color }}><Play /> Race {MAPS.find((m) => m.id === mapId)?.name}</Link>
        </Button>
      </div>
    </main>
  );
}
