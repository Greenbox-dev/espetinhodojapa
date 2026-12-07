import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Session, User } from "@supabase/supabase-js";

export type UserType = "cliente" | "produtor" | "entregador" | "restaurante";

export interface Profile {
  id: string;
  email: string;
  name: string;
  user_type: UserType;
  eco_points: number;
  xp: number;
  active_coupon: number | null;
  delivery_scope?: "varejo" | "atacado" | null;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function profileFromUser(currentUser: User): Profile {
  const metadata = currentUser.user_metadata ?? {};

  return {
    id: currentUser.id,
    email: currentUser.email ?? "",
    name: typeof metadata.name === "string" && metadata.name.trim()
      ? metadata.name
      : currentUser.email?.split("@")[0] ?? "Usuário",
    user_type: "cliente",
    eco_points: 0,
    xp: 0,
    active_coupon: null,
    delivery_scope:
      metadata.delivery_scope === "atacado" ? "atacado" : "varejo",
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);

  useEffect(() => {
    let mounted = true;

    void (async () => {
      try {
        const { data: { session: currentSession } } = await supabase.auth.getSession();
        if (!mounted) return;
        setSession(currentSession);
        setUser(currentSession?.user ?? null);
      } finally {
        if (mounted) setAuthLoading(false);
      }
    })();

    const { data: sub } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      if (!mounted) return;
      setSession(currentSession);
      setUser(currentSession?.user ?? null);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    let active = true;

    if (!user) {
      setProfile(null);
      setProfileLoading(false);
      return () => {
        active = false;
      };
    }

    setProfile(profileFromUser(user));
    setProfileLoading(true);

    const loadCurrentProfile = async () => {
      try {
        const { data } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .maybeSingle();
        if (active && data) setProfile(data as Profile);
      } finally {
        if (active) setProfileLoading(false);
      }
    };

    void loadCurrentProfile();

    return () => {
      active = false;
    };
  }, [user?.id]);

  const refreshProfile = async () => {
    if (!user) return;
    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    setProfile(data ? (data as Profile) : profileFromUser(user));
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ session, user, profile, loading: authLoading || profileLoading, refreshProfile, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
