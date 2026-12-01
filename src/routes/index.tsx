import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { USERNAME_RE, usernameToEmail, useAuth } from "@/lib/auth";
import hero from "@/assets/anime-race-hero.jpg";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Turbo Drift — Racer Login" },
      { name: "description", content: "Sign in with your racer ID to enter the anime racing garage." },
      { property: "og:title", content: "Turbo Drift — Racer Login" },
      { property: "og:description", content: "Sign in with your racer ID to enter the anime racing garage." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Login,
});

function Login() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const nav = useNavigate();
  const { user, loading } = useAuth();
  useEffect(() => { if (!loading && user) void nav({ to: "/garage" }); }, [user, loading, nav]);

  async function submit(e: React.FormEvent): Promise<unknown> {
    e.preventDefault();
    const u = username.trim().toLowerCase();
    if (!USERNAME_RE.test(u)) return toast.error("Racer ID: 3–24 letters, numbers or _ (e.g. yogasubhash_497)");
    if (password.length < 6) return toast.error("Password must be at least 6 characters");
    setBusy(true);
    const email = usernameToEmail(u);
    const { error } = mode === "in"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { data: { username: u }, emailRedirectTo: window.location.origin } });
    setBusy(false);
    if (error) return toast.error(mode === "in" ? "Wrong racer ID or password" : error.message.includes("registered") ? "That racer ID is taken" : error.message);
    toast.success(mode === "in" ? "Welcome back, racer!" : "Racer created!");
    void nav({ to: "/garage" });
    return undefined;
  }

  return (
    <main className="relative min-h-dvh overflow-hidden">
      <img src={hero} alt="Anime red race car drifting at sunset" width={1600} height={912} className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-dusk" />
      <div className="relative z-10 flex min-h-dvh flex-col items-center justify-end gap-8 px-5 pb-10 md:flex-row md:items-center md:justify-between md:px-16 md:pb-0">
        <div className="max-w-lg text-center md:text-left">
          <p className="font-display text-sm uppercase tracking-[0.4em] text-accent">Anime street racing</p>
          <h1 className="mt-2 text-5xl leading-none text-foreground md:text-7xl">TURBO<br /><span className="bg-race bg-clip-text text-transparent">DRIFT</span></h1>
          <p className="mt-4 text-muted-foreground">5 maps · 4 difficulty levels · keyboard, touch & tilt controls</p>
        </div>
        <form onSubmit={submit} className="w-full max-w-sm rounded-xl border border-border bg-card/80 p-6 shadow-glow backdrop-blur-md">
          <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
            {(["in", "up"] as const).map((m) => (
              <button key={m} type="button" onClick={() => setMode(m)}
                className={`rounded-md py-2 font-display text-sm uppercase transition ${mode === m ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>
                {m === "in" ? "Sign in" : "New racer"}
              </button>
            ))}
          </div>
          <label className="text-xs uppercase tracking-wider text-muted-foreground">Racer ID</label>
          <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="yogasubhash_497" autoCapitalize="none" autoComplete="username" className="mb-4 mt-1 h-11" />
          <label className="text-xs uppercase tracking-wider text-muted-foreground">Password</label>
          <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••" autoComplete={mode === "in" ? "current-password" : "new-password"} className="mb-6 mt-1 h-11" />
          <Button type="submit" variant="race" size="lg" className="h-12 w-full" disabled={busy}>
            {busy ? "Starting engine…" : mode === "in" ? "Start engine" : "Create racer"}
          </Button>
        </form>
      </div>
    </main>
  );
}
