import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Search } from "lucide-react";

export const Route = createFileRoute("/_authenticated/workers")({
  component: WorkersList,
});

function WorkersList() {
  const [q, setQ] = useState("");
  const query = useQuery({
    queryKey: ["workers", q],
    queryFn: async () => {
      let req = supabase.from("workers").select("id, health_id, full_name, gender, nationality, employer, phone").order("created_at", { ascending: false });
      if (q.trim()) req = req.or(`full_name.ilike.%${q}%,health_id.ilike.%${q}%,phone.ilike.%${q}%`);
      const { data, error } = await req.limit(100);
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-semibold">Workers</h1>
        <Link to="/workers/new"><Button>+ Register worker</Button></Link>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input placeholder="Search by name, health ID or phone…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
      </div>

      <Card>
        <CardContent className="divide-y divide-border p-0">
          {query.isLoading && <div className="p-6 text-sm text-muted-foreground">Loading…</div>}
          {(query.data ?? []).length === 0 && !query.isLoading && (
            <div className="p-6 text-sm text-muted-foreground">No workers found.</div>
          )}
          {(query.data ?? []).map((w) => (
            <Link key={w.id} to="/workers/$id" params={{ id: w.id }} className="grid grid-cols-[1fr_auto] items-center gap-3 px-6 py-4 hover:bg-accent/40">
              <div>
                <div className="text-sm font-medium">{w.full_name}</div>
                <div className="text-xs text-muted-foreground">
                  <span className="font-mono">{w.health_id}</span>
                  {w.employer && ` · ${w.employer}`}
                  {w.nationality && ` · ${w.nationality}`}
                </div>
              </div>
              <div className="text-xs text-muted-foreground">{w.phone}</div>
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
