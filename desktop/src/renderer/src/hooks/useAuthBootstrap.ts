import { useEffect } from "react";
import { getSupabase, isSupabaseConfigured, toAppUser } from "../lib/supabase";
import { syncAccountData } from "../services/account-sync";
import { syncBillingState } from "../services/billing";
import { useAppStore } from "../store/useAppStore";

/** Restore Supabase session and keep the Zustand auth state in sync. */
export function useAuthBootstrap() {
  useEffect(() => {
    const supabase = getSupabase();
    if (!isSupabaseConfigured() || !supabase) return;

    const syncUser = async (authenticated: boolean, user?: ReturnType<typeof toAppUser>) => {
      if (authenticated && user) {
        useAppStore.getState().setUser(user);
        // Account sync first (settings/onboarding), then billing wins for plan.
        await syncAccountData(user.id);
        await syncBillingState(user.id);
      }
    };

    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        void syncUser(true, toAppUser(session.user));
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        void syncUser(true, toAppUser(session.user));
      } else if (_event === "SIGNED_OUT") {
        useAppStore.getState().logout();
      }
    });

    return () => subscription.unsubscribe();
  }, []);
}
