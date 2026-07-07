import { useEffect, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type AppRole = "admin" | "doctor" | "worker";

export interface AuthState {
  user: User | null;
  session: Session | null;
  roles: AppRole[];
  loading: boolean;
}

export function useAuth(): AuthState {
  const [state, setState] = useState<AuthState>({ user: null, session: null, roles: [], loading: true });

  useEffect(() => {
    let cancelled = false;

    async function loadRoles(userId: string) {
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", userId);
      return (data ?? []).map((r) => r.role as AppRole);
    }

    const { data: sub } = supabase.auth.onAuthStateChange(async (_e, session) => {
      if (cancelled) return;
      if (session?.user) {
        const roles = await loadRoles(session.user.id);
        if (!cancelled) setState({ user: session.user, session, roles, loading: false });
      } else {
        setState({ user: null, session: null, roles: [], loading: false });
      }
    });

    supabase.auth.getSession().then(async ({ data }) => {
      if (cancelled) return;
      if (data.session?.user) {
        const roles = await loadRoles(data.session.user.id);
        if (!cancelled) setState({ user: data.session.user, session: data.session, roles, loading: false });
      } else {
        setState({ user: null, session: null, roles: [], loading: false });
      }
    });

    return () => { cancelled = true; sub.subscription.unsubscribe(); };
  }, []);

  return state;
}

export function isStaff(roles: AppRole[]) {
  return roles.includes("admin") || roles.includes("doctor");
}
