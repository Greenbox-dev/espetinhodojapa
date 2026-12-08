import { supabase, supabaseConfigured } from "@/integrations/supabase/client";

let recoveryUserId: string | null = null;
const listeners = new Set<() => void>();

if (supabaseConfigured) {
  supabase.auth.onAuthStateChange((event, session) => {
    if (event === "PASSWORD_RECOVERY") {
      recoveryUserId = session?.user.id ?? null;
    } else if (session?.user.id !== recoveryUserId) {
      recoveryUserId = null;
    }
    listeners.forEach((listener) => listener());
  });
}

export function subscribeToRecovery(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function getRecoveryUserId() {
  return recoveryUserId;
}
