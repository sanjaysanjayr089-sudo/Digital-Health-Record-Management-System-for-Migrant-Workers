import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth, isStaff } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Stethoscope, Syringe, UserPlus } from "lucide-react";

export const Route = createFileRoute("/_authenticated/workers/new")({
  component: NewWorker,
});

const emptyWorker = {
  full_name: "", date_of_birth: "", gender: "", nationality: "", phone: "",
  blood_group: "", allergies: "", chronic_conditions: "",
  emergency_contact_name: "", emergency_contact_phone: "",
  employer: "", occupation: "", address: "",
};

const emptyVisit = {
  visit_date: new Date().toISOString().slice(0, 10),
  chief_complaint: "",
  diagnosis: "",
  notes: "",
};

const emptyVacc = {
  vaccine_name: "",
  dose_number: "",
  administered_date: new Date().toISOString().slice(0, 10),
  next_due_date: "",
};

function NewWorker() {
  const auth = useAuth();
  const navigate = useNavigate();
  const [worker, setWorker] = useState(emptyWorker);
  const [addVisit, setAddVisit] = useState(true);
  const [visit, setVisit] = useState(emptyVisit);
  const [addVacc, setAddVacc] = useState(false);
  const [vacc, setVacc] = useState(emptyVacc);
  const [saving, setSaving] = useState(false);

  if (!auth.loading && !isStaff(auth.roles)) {
    return (
      <div className="mx-auto max-w-lg space-y-3 text-center">
        <h1 className="font-display text-2xl font-semibold">Clinician access only</h1>
        <p className="text-sm text-muted-foreground">Registering workers requires a doctor or admin account.</p>
      </div>
    );
  }

  const setW = (k: keyof typeof emptyWorker, v: string) => setWorker({ ...worker, [k]: v });
  const setV = (k: keyof typeof emptyVisit, v: string) => setVisit({ ...visit, [k]: v });
  const setVx = (k: keyof typeof emptyVacc, v: string) => setVacc({ ...vacc, [k]: v });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    const workerPayload: Record<string, unknown> = { ...worker };
    if (!workerPayload.date_of_birth) delete workerPayload.date_of_birth;

    const { data: created, error } = await supabase
      .from("workers")
      .insert(workerPayload as never)
      .select("id, health_id, full_name")
      .single();

    if (error || !created) {
      setSaving(false);
      return toast.error(error?.message ?? "Could not register worker");
    }

    const followups: Promise<{ error: unknown }>[] = [];

    if (addVisit && (visit.chief_complaint || visit.diagnosis || visit.notes)) {
      followups.push(
        supabase.from("visits").insert({
          worker_id: created.id,
          doctor_id: auth.user?.id ?? null,
          visit_date: visit.visit_date,
          chief_complaint: visit.chief_complaint || null,
          diagnosis: visit.diagnosis || null,
          notes: visit.notes || null,
        }) as never
      );
    }

    if (addVacc && vacc.vaccine_name.trim()) {
      const vaccPayload: Record<string, unknown> = {
        worker_id: created.id,
        vaccine_name: vacc.vaccine_name,
        administered_date: vacc.administered_date || null,
        dose_number: vacc.dose_number ? Number(vacc.dose_number) : null,
      };
      if (vacc.next_due_date) vaccPayload.next_due_date = vacc.next_due_date;
      followups.push(supabase.from("vaccinations").insert(vaccPayload as never) as never);
    }

    if (followups.length) {
      const results = await Promise.all(followups);
      const failed = results.find((r) => r.error);
      if (failed) toast.warning("Worker saved, but some records failed. Add them from the profile.");
    }

    setSaving(false);
    toast.success(`Registered ${created.full_name} · ${created.health_id}`);
    navigate({ to: "/workers/$id", params: { id: created.id } });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link to="/workers" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> All workers
      </Link>

      <div>
        <h1 className="font-display text-3xl font-semibold">Register worker</h1>
        <p className="text-sm text-muted-foreground">Create a MediTrace health ID and capture the initial visit in one step.</p>
      </div>

      <form onSubmit={save} className="space-y-6">
        <Card>
          <CardHeader className="flex-row items-center gap-2 space-y-0">
            <UserPlus className="h-4 w-4 text-primary" />
            <CardTitle className="text-base">Identity</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Field label="Full name" required><Input required value={worker.full_name} onChange={(e) => setW("full_name", e.target.value)} /></Field>
            <Field label="Date of birth"><Input type="date" value={worker.date_of_birth} onChange={(e) => setW("date_of_birth", e.target.value)} /></Field>
            <Field label="Gender">
              <Select value={worker.gender} onValueChange={(v) => setW("gender", v)}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Nationality"><Input value={worker.nationality} onChange={(e) => setW("nationality", e.target.value)} /></Field>
            <Field label="Phone"><Input value={worker.phone} onChange={(e) => setW("phone", e.target.value)} /></Field>
            <Field label="Address"><Input value={worker.address} onChange={(e) => setW("address", e.target.value)} /></Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Medical baseline</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Field label="Blood group">
              <Select value={worker.blood_group} onValueChange={(v) => setW("blood_group", v)}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {["A+","A-","B+","B-","AB+","AB-","O+","O-"].map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <div />
            <Field label="Allergies" className="md:col-span-2"><Textarea rows={2} value={worker.allergies} onChange={(e) => setW("allergies", e.target.value)} /></Field>
            <Field label="Chronic conditions" className="md:col-span-2"><Textarea rows={2} value={worker.chronic_conditions} onChange={(e) => setW("chronic_conditions", e.target.value)} /></Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Employer & emergency contact</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Field label="Employer"><Input value={worker.employer} onChange={(e) => setW("employer", e.target.value)} /></Field>
            <Field label="Occupation"><Input value={worker.occupation} onChange={(e) => setW("occupation", e.target.value)} /></Field>
            <Field label="Emergency contact"><Input value={worker.emergency_contact_name} onChange={(e) => setW("emergency_contact_name", e.target.value)} /></Field>
            <Field label="Emergency phone"><Input value={worker.emergency_contact_phone} onChange={(e) => setW("emergency_contact_phone", e.target.value)} /></Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="space-y-2">
            <label className="flex items-center gap-3 cursor-pointer">
              <Checkbox checked={addVisit} onCheckedChange={(v) => setAddVisit(!!v)} />
              <div className="flex items-center gap-2">
                <Stethoscope className="h-4 w-4 text-primary" />
                <CardTitle className="text-base">Initial visit</CardTitle>
              </div>
            </label>
            <CardDescription>Log today's screening or intake consultation.</CardDescription>
          </CardHeader>
          {addVisit && (
            <CardContent className="grid gap-4 md:grid-cols-2">
              <Field label="Visit date"><Input type="date" value={visit.visit_date} onChange={(e) => setV("visit_date", e.target.value)} /></Field>
              <Field label="Chief complaint"><Input placeholder="e.g. general check-up" value={visit.chief_complaint} onChange={(e) => setV("chief_complaint", e.target.value)} /></Field>
              <Field label="Diagnosis / assessment" className="md:col-span-2"><Input value={visit.diagnosis} onChange={(e) => setV("diagnosis", e.target.value)} /></Field>
              <Field label="Notes" className="md:col-span-2"><Textarea rows={3} value={visit.notes} onChange={(e) => setV("notes", e.target.value)} /></Field>
            </CardContent>
          )}
        </Card>

        <Card>
          <CardHeader className="space-y-2">
            <label className="flex items-center gap-3 cursor-pointer">
              <Checkbox checked={addVacc} onCheckedChange={(v) => setAddVacc(!!v)} />
              <div className="flex items-center gap-2">
                <Syringe className="h-4 w-4 text-primary" />
                <CardTitle className="text-base">Initial vaccination</CardTitle>
              </div>
            </label>
            <CardDescription>Optional — record a dose administered today.</CardDescription>
          </CardHeader>
          {addVacc && (
            <CardContent className="grid gap-4 md:grid-cols-2">
              <Field label="Vaccine" className="md:col-span-2"><Input placeholder="e.g. Tetanus, Hepatitis B" value={vacc.vaccine_name} onChange={(e) => setVx("vaccine_name", e.target.value)} /></Field>
              <Field label="Dose #"><Input type="number" min="1" value={vacc.dose_number} onChange={(e) => setVx("dose_number", e.target.value)} /></Field>
              <Field label="Given on"><Input type="date" value={vacc.administered_date} onChange={(e) => setVx("administered_date", e.target.value)} /></Field>
              <Field label="Next due" className="md:col-span-2"><Input type="date" value={vacc.next_due_date} onChange={(e) => setVx("next_due_date", e.target.value)} /></Field>
            </CardContent>
          )}
        </Card>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={() => navigate({ to: "/workers" })}>Cancel</Button>
          <Button type="submit" disabled={saving || !worker.full_name.trim()}>
            {saving ? "Saving…" : "Register & open record"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, required, className, children }: { label: string; required?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <div className={"space-y-2 " + (className ?? "")}>
      <Label>{label}{required && <span className="text-destructive"> *</span>}</Label>
      {children}
    </div>
  );
}
