import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { QRCodeSVG } from "qrcode.react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, isStaff } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Stethoscope, Syringe, Pill } from "lucide-react";

export const Route = createFileRoute("/_authenticated/workers/$id")({
  component: WorkerDetail,
});

function WorkerDetail() {
  const { id } = Route.useParams();
  const auth = useAuth();
  const staff = isStaff(auth.roles);

  const worker = useQuery({
    queryKey: ["worker", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("workers").select("*").eq("id", id).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const visits = useQuery({
    queryKey: ["visits", id],
    queryFn: async () => {
      const { data } = await supabase.from("visits").select("*, prescriptions(*)").eq("worker_id", id).order("visit_date", { ascending: false });
      return data ?? [];
    },
  });

  const vaccs = useQuery({
    queryKey: ["vaccs", id],
    queryFn: async () => {
      const { data } = await supabase.from("vaccinations").select("*").eq("worker_id", id).order("administered_date", { ascending: false });
      return data ?? [];
    },
  });

  if (worker.isLoading) return <div className="text-sm text-muted-foreground">Loading…</div>;
  if (!worker.data) return <div className="text-sm text-muted-foreground">Worker not found or access denied.</div>;

  const w = worker.data;

  return (
    <div className="space-y-6">
      {staff && (
        <Link to="/workers" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> All workers
        </Link>
      )}

      <div className="grid gap-6 md:grid-cols-[1fr_320px]">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-semibold">{w.full_name}</h1>
                <div className="mt-1 flex flex-wrap gap-2 text-xs text-muted-foreground">
                  <span className="font-mono">{w.health_id}</span>
                  {w.gender && <span>· {w.gender}</span>}
                  {w.date_of_birth && <span>· DOB {new Date(w.date_of_birth).toLocaleDateString()}</span>}
                  {w.nationality && <span>· {w.nationality}</span>}
                </div>
              </div>
              {w.blood_group && <Badge variant="secondary" className="text-sm">{w.blood_group}</Badge>}
            </div>

            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
              <Info label="Phone" value={w.phone} />
              <Info label="Employer" value={w.employer} />
              <Info label="Occupation" value={w.occupation} />
              <Info label="Address" value={w.address} />
              <Info label="Emergency contact" value={w.emergency_contact_name ? `${w.emergency_contact_name} (${w.emergency_contact_phone ?? "—"})` : null} />
              <Info label="Allergies" value={w.allergies} />
              <Info label="Chronic conditions" value={w.chronic_conditions} className="col-span-2" />
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-sm">Health ID</CardTitle></CardHeader>
          <CardContent className="flex flex-col items-center gap-3">
            <div className="rounded-lg bg-white p-3">
              <QRCodeSVG value={w.health_id} size={180} />
            </div>
            <div className="font-mono text-sm">{w.health_id}</div>
            <p className="text-center text-xs text-muted-foreground">Show this at any MediTrace clinic to pull up the record.</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="visits">
        <TabsList>
          <TabsTrigger value="visits"><Stethoscope className="mr-2 h-4 w-4" /> Visits ({visits.data?.length ?? 0})</TabsTrigger>
          <TabsTrigger value="vaccinations"><Syringe className="mr-2 h-4 w-4" /> Vaccinations ({vaccs.data?.length ?? 0})</TabsTrigger>
        </TabsList>

        <TabsContent value="visits" className="space-y-3">
          {staff && <AddVisit workerId={id} />}
          {(visits.data ?? []).length === 0 && <p className="text-sm text-muted-foreground">No visits yet.</p>}
          {(visits.data ?? []).map((v: any) => (
            <Card key={v.id}>
              <CardContent className="space-y-3 p-5">
                <div className="flex items-center justify-between">
                  <div className="text-sm font-medium">{new Date(v.visit_date).toLocaleDateString()}</div>
                  {staff && <AddPrescription visitId={v.id} workerId={id} />}
                </div>
                {v.chief_complaint && <div className="text-sm"><span className="text-muted-foreground">Complaint: </span>{v.chief_complaint}</div>}
                {v.diagnosis && <div className="text-sm"><span className="text-muted-foreground">Diagnosis: </span>{v.diagnosis}</div>}
                {v.notes && <div className="text-sm text-muted-foreground">{v.notes}</div>}
                {v.prescriptions?.length > 0 && (
                  <div className="mt-3 space-y-1 rounded-md border border-border/60 bg-secondary/40 p-3">
                    <div className="mb-1 flex items-center gap-2 text-xs font-medium text-muted-foreground"><Pill className="h-3.5 w-3.5" /> Prescriptions</div>
                    {v.prescriptions.map((rx: any) => (
                      <div key={rx.id} className="text-sm">
                        <span className="font-medium">{rx.medication}</span>
                        {rx.dosage && ` — ${rx.dosage}`}{rx.frequency && `, ${rx.frequency}`}{rx.duration && ` for ${rx.duration}`}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="vaccinations" className="space-y-3">
          {staff && <AddVaccination workerId={id} />}
          {(vaccs.data ?? []).length === 0 && <p className="text-sm text-muted-foreground">No vaccinations recorded.</p>}
          {(vaccs.data ?? []).map((v: any) => (
            <Card key={v.id}>
              <CardContent className="flex items-center justify-between p-4">
                <div>
                  <div className="text-sm font-medium">{v.vaccine_name} {v.dose_number ? `· Dose ${v.dose_number}` : ""}</div>
                  <div className="text-xs text-muted-foreground">
                    Given {v.administered_date ? new Date(v.administered_date).toLocaleDateString() : "—"}
                    {v.next_due_date && ` · Next due ${new Date(v.next_due_date).toLocaleDateString()}`}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Info({ label, value, className }: { label: string; value: string | null | undefined; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-xs uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className="mt-1 text-sm">{value || <span className="text-muted-foreground">—</span>}</dd>
    </div>
  );
}

function AddVisit({ workerId }: { workerId: string }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ chief_complaint: "", diagnosis: "", notes: "", visit_date: new Date().toISOString().slice(0, 10) });
  const qc = useQueryClient();
  const auth = useAuth();

  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("visits").insert({ ...form, worker_id: workerId, doctor_id: auth.user?.id });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Visit added");
      qc.invalidateQueries({ queryKey: ["visits", workerId] });
      setOpen(false);
      setForm({ chief_complaint: "", diagnosis: "", notes: "", visit_date: new Date().toISOString().slice(0, 10) });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm">+ New visit</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>New visit</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2"><Label>Date</Label><Input type="date" value={form.visit_date} onChange={(e) => setForm({ ...form, visit_date: e.target.value })} /></div>
          <div className="space-y-2"><Label>Chief complaint</Label><Input value={form.chief_complaint} onChange={(e) => setForm({ ...form, chief_complaint: e.target.value })} /></div>
          <div className="space-y-2"><Label>Diagnosis</Label><Input value={form.diagnosis} onChange={(e) => setForm({ ...form, diagnosis: e.target.value })} /></div>
          <div className="space-y-2"><Label>Notes</Label><Textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button onClick={() => m.mutate()} disabled={m.isPending}>{m.isPending ? "Saving…" : "Save visit"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AddPrescription({ visitId, workerId }: { visitId: string; workerId: string }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ medication: "", dosage: "", frequency: "", duration: "", notes: "" });
  const qc = useQueryClient();

  const m = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("prescriptions").insert({ ...form, visit_id: visitId });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Prescription added");
      qc.invalidateQueries({ queryKey: ["visits", workerId] });
      setOpen(false);
      setForm({ medication: "", dosage: "", frequency: "", duration: "", notes: "" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="outline">+ Prescription</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Add prescription</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2"><Label>Medication</Label><Input required value={form.medication} onChange={(e) => setForm({ ...form, medication: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label>Dosage</Label><Input placeholder="500mg" value={form.dosage} onChange={(e) => setForm({ ...form, dosage: e.target.value })} /></div>
            <div className="space-y-2"><Label>Frequency</Label><Input placeholder="2x daily" value={form.frequency} onChange={(e) => setForm({ ...form, frequency: e.target.value })} /></div>
          </div>
          <div className="space-y-2"><Label>Duration</Label><Input placeholder="7 days" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button onClick={() => m.mutate()} disabled={m.isPending || !form.medication}>{m.isPending ? "Saving…" : "Save"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AddVaccination({ workerId }: { workerId: string }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ vaccine_name: "", dose_number: "", administered_date: new Date().toISOString().slice(0, 10), next_due_date: "", notes: "" });
  const qc = useQueryClient();

  const m = useMutation({
    mutationFn: async () => {
      const payload: Record<string, unknown> = { ...form, worker_id: workerId };
      payload.dose_number = form.dose_number ? Number(form.dose_number) : null;
      if (!payload.next_due_date) delete payload.next_due_date;
      const { error } = await supabase.from("vaccinations").insert(payload as never);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Vaccination recorded");
      qc.invalidateQueries({ queryKey: ["vaccs", workerId] });
      setOpen(false);
      setForm({ vaccine_name: "", dose_number: "", administered_date: new Date().toISOString().slice(0, 10), next_due_date: "", notes: "" });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm">+ Vaccination</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Record vaccination</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2"><Label>Vaccine</Label><Input required value={form.vaccine_name} onChange={(e) => setForm({ ...form, vaccine_name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2"><Label>Dose #</Label><Input type="number" value={form.dose_number} onChange={(e) => setForm({ ...form, dose_number: e.target.value })} /></div>
            <div className="space-y-2"><Label>Given on</Label><Input type="date" value={form.administered_date} onChange={(e) => setForm({ ...form, administered_date: e.target.value })} /></div>
          </div>
          <div className="space-y-2"><Label>Next due</Label><Input type="date" value={form.next_due_date} onChange={(e) => setForm({ ...form, next_due_date: e.target.value })} /></div>
        </div>
        <DialogFooter>
          <Button onClick={() => m.mutate()} disabled={m.isPending || !form.vaccine_name}>{m.isPending ? "Saving…" : "Save"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
