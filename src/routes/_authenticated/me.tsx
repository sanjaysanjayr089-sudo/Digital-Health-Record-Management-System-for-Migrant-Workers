import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";

// Redirects the currently-signed-in worker to their own worker record page.
export const Route = createFileRoute("/_authenticated/me")({
  component: MyRecord,
});

function MyRecord() {
  const auth = useAuth();
  const navigate = useNavigate();

  const q = useQuery({
    queryKey: ["my-worker", auth.user?.id],
    enabled: !!auth.user?.id,
    queryFn: async () => {
      const { data } = await supabase.from("workers").select("id").eq("user_id", auth.user!.id).maybeSingle();
      return data;
    },
  });

  useEffect(() => {
    if (q.data?.id) navigate({ to: "/workers/$id", params: { id: q.data.id }, replace: true });
  }, [q.data, navigate]);

  if (q.isLoading) return <div className="text-sm text-muted-foreground">Loading your record…</div>;
  if (!q.data) return <div className="text-sm text-muted-foreground">No health record found for your account. Please contact a MediTrace administrator.</div>;
  return null;
}
