import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, isStaff } from "@/lib/auth";
import { Users, Stethoscope, Syringe, Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
});

function Dashboard() {
  const auth = useAuth();
  const staff = isStaff(auth.roles);

  const stats = useQuery({
    queryKey: ["stats"],
    enabled: staff,
    queryFn: async () => {
      const [w, v, vc] = await Promise.all([
        supabase.from("workers").select("id", { count: "exact", head: true }),
        supabase.from("visits").select("id", { count: "exact", head: true }),
        supabase.from("vaccinations").select("id", { count: "exact", head: true }),
      ]);
      return { workers: w.count ?? 0, visits: v.count ?? 0, vaccinations: vc.count ?? 0 };
    },
  });

  const recent = useQuery({
    queryKey: ["recent-visits"],
    enabled: staff,
    queryFn: async () => {
      const { data } = await supabase
        .from("visits")
        .select("id, visit_date, chief_complaint, diagnosis, workers(full_name, health_id)")
        .order("created_at", { ascending: false })
        .limit(6);
      return data ?? [];
    },
  });

  if (auth.loading) return <div className="text-sm text-muted-foreground">Loading…</div>;

  if (!staff) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-semibold">Welcome{auth.user?.email ? `, ${auth.user.email.split("@")[0]}` : ""}</h1>
          <p className="text-muted-foreground">Your personal health record travels with you.</p>
        </div>
        <Card>
          <CardContent className="flex flex-col items-start gap-4 p-6 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="text-sm text-muted-foreground">Your MediTrace record</div>
              <p className="mt-1 text-sm">View your visits, prescriptions and vaccinations, and show your Health ID QR at any clinic.</p>
            </div>
            <Link to="/me"><Button>Open my record</Button></Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold">Clinical dashboard</h1>
          <p className="text-muted-foreground">Overview of registered workers and recent activity.</p>
        </div>
        <Link to="/workers/new"><Button>+ New worker</Button></Link>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Stat icon={<Users className="h-4 w-4" />} label="Workers" value={stats.data?.workers ?? "—"} />
        <Stat icon={<Stethoscope className="h-4 w-4" />} label="Visits" value={stats.data?.visits ?? "—"} />
        <Stat icon={<Syringe className="h-4 w-4" />} label="Vaccinations" value={stats.data?.vaccinations ?? "—"} />
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Recent visits</CardTitle></CardHeader>
        <CardContent className="divide-y divide-border p-0">
          {(recent.data ?? []).length === 0 && <div className="p-6 text-sm text-muted-foreground">No visits logged yet.</div>}
          {(recent.data ?? []).map((v: any) => (
            <Link to="/workers/$id" params={{ id: v.workers ? undefined : "" } as never} key={v.id} className="block px-6 py-4 hover:bg-accent/40">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-medium">{v.workers?.full_name ?? "Unknown"} <span className="ml-2 font-mono text-xs text-muted-foreground">{v.workers?.health_id}</span></div>
                  <div className="text-xs text-muted-foreground">{v.chief_complaint || v.diagnosis || "No note"}</div>
                </div>
                <div className="text-xs text-muted-foreground">{new Date(v.visit_date).toLocaleDateString()}</div>
              </div>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: number | string }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 p-6">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">{icon}</div>
        <div>
          <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
          <div className="font-display text-2xl font-semibold">{value}</div>
        </div>
      </CardContent>
    </Card>
  );
}
