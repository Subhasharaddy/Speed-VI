import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export const USERNAME_RE = /^[a-z0-9_]{3,24}$/;
export const usernameToEmail = (u: string) => `${u.trim().toLowerCase()}@racers.app`;

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_e, s) => { setUser(s?.user ?? null); setLoading(false); });
    supabase.auth.getUser().then(({ data }) => { setUser(data.user); setLoading(false); });
    return () => data.subscription.unsubscribe();
  }, []);
  const username = (user?.user_metadata?.["username"] as string | undefined) ?? user?.email?.split("@")[0] ?? "";
  return { user, loading, username };
}
