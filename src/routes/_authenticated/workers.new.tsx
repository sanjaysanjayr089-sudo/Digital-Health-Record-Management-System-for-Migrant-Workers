import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export const Route = createFileRoute("/_authenticated/workers/new")({
  component: NewWorker,
});

const empty = {
  full_name: "", date_of_birth: "", gender: "", nationality: "", phone: "",
  blood_group: "", allergies: "", chronic_conditions: "",
  emergency_contact_name: "", emergency_contact_phone: "",
  employer: "", occupation: "", address: "",
};

function NewWorker() {
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const setField = (k: keyof typeof empty, v: string) => setForm({ ...form, [k]: v });

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const payload: Record<string, unknown> = { ...form };
    if (!payload.date_of_birth) delete payload.date_of_birth;
    const { data, error } = await supabase.from("workers").insert(payload as never).select("id").single();
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Worker registered");
    navigate({ to: "/workers/$id", params: { id: data.id } });
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="font-display text-3xl font-semibold">Register worker</h1>
      <form onSubmit={save} className="space-y-6">
        <Card>
          <CardHeader><CardTitle className="text-base">Identity</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Field label="Full name" required><Input required value={form.full_name} onChange={(e) => setField("full_name", e.target.value)} /></Field>
            <Field label="Date of birth"><Input type="date" value={form.date_of_birth} onChange={(e) => setField("date_of_birth", e.target.value)} /></Field>
            <Field label="Gender">
              <Select value={form.gender} onValueChange={(v) => setField("gender", v)}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Nationality"><Input value={form.nationality} onChange={(e) => setField("nationality", e.target.value)} /></Field>
            <Field label="Phone"><Input value={form.phone} onChange={(e) => setField("phone", e.target.value)} /></Field>
            <Field label="Address"><Input value={form.address} onChange={(e) => setField("address", e.target.value)} /></Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Medical</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Field label="Blood group">
              <Select value={form.blood_group} onValueChange={(v) => setField("blood_group", v)}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {["A+","A-","B+","B-","AB+","AB-","O+","O-"].map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                </SelectContent>
              </Select>
            </Field>
            <div />
            <Field label="Allergies" className="md:col-span-2"><Textarea rows={2} value={form.allergies} onChange={(e) => setField("allergies", e.target.value)} /></Field>
            <Field label="Chronic conditions" className="md:col-span-2"><Textarea rows={2} value={form.chronic_conditions} onChange={(e) => setField("chronic_conditions", e.target.value)} /></Field>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Employer & emergency</CardTitle></CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-2">
            <Field label="Employer"><Input value={form.employer} onChange={(e) => setField("employer", e.target.value)} /></Field>
            <Field label="Occupation"><Input value={form.occupation} onChange={(e) => setField("occupation", e.target.value)} /></Field>
            <Field label="Emergency contact"><Input value={form.emergency_contact_name} onChange={(e) => setField("emergency_contact_name", e.target.value)} /></Field>
            <Field label="Emergency phone"><Input value={form.emergency_contact_phone} onChange={(e) => setField("emergency_contact_phone", e.target.value)} /></Field>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={() => navigate({ to: "/workers" })}>Cancel</Button>
          <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Register worker"}</Button>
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
