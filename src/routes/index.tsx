import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity, ShieldCheck, QrCode, Stethoscope, Syringe, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2 font-display text-lg font-semibold">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Activity className="h-4 w-4" />
            </span>
            MediTrace
          </Link>
          <nav className="flex items-center gap-3">
            <Link to="/auth"><Button variant="ghost">Sign in</Button></Link>
            <Link to="/auth" search={{ mode: "signup" } as never}><Button>Get started</Button></Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-20 md:py-28">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 text-xs font-medium text-primary">
            <ShieldCheck className="h-3.5 w-3.5" /> Portable · Private · Multilingual-ready
          </span>
          <h1 className="mt-6 font-display text-5xl font-semibold leading-[1.05] tracking-tight md:text-6xl">
            Health records that travel <span className="text-primary">with the worker</span>, not the employer.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-muted-foreground">
            MediTrace gives migrant workers a lifelong digital health record — visits, prescriptions, vaccinations and a scannable Health ID — accessible to any authorised clinician, anywhere they go.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/auth" search={{ mode: "signup" } as never}><Button size="lg">Create your Health ID</Button></Link>
            <Link to="/auth"><Button size="lg" variant="outline">Clinician sign in</Button></Link>
          </div>
        </div>
      </section>

      <section className="border-y border-border/60 bg-secondary/30">
        <div className="mx-auto grid max-w-6xl gap-6 px-6 py-16 md:grid-cols-3">
          <Feature icon={<Stethoscope className="h-5 w-5" />} title="Unified consultations" body="Clinicians log complaints, diagnoses and prescriptions in seconds — the full history is there next visit." />
          <Feature icon={<Syringe className="h-5 w-5" />} title="Vaccination tracking" body="Never lose an immunisation card. Doses, dates and next-due reminders — all in one place." />
          <Feature icon={<QrCode className="h-5 w-5" />} title="Scannable Health ID" body="Each worker gets a QR-coded MHR-ID that authorised clinicians can pull up instantly on any device." />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="grid gap-10 md:grid-cols-2 md:items-center">
          <div>
            <h2 className="font-display text-3xl font-semibold md:text-4xl">Built for the reality of migration</h2>
            <p className="mt-4 text-muted-foreground">
              Workers change employers, cities and countries. Paper cards get lost, clinics don't talk to each other, and preventable conditions go untreated. MediTrace fixes the record — so the care can follow.
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              <li className="flex gap-3"><FileText className="mt-0.5 h-4 w-4 text-primary" /> Consented, RLS-protected access for doctors and admins</li>
              <li className="flex gap-3"><FileText className="mt-0.5 h-4 w-4 text-primary" /> Workers see their own record — always, for free</li>
              <li className="flex gap-3"><FileText className="mt-0.5 h-4 w-4 text-primary" /> Designed for low-bandwidth clinics and mobile-first use</li>
            </ul>
          </div>
          <div className="rounded-2xl border border-border bg-card p-8 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="grid h-14 w-14 place-items-center rounded-full bg-primary/10 text-primary">
                <Activity className="h-6 w-6" />
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider text-muted-foreground">Health ID</div>
                <div className="font-mono text-lg font-semibold">MHR-A47F2K91B3</div>
              </div>
            </div>
            <dl className="mt-6 grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-muted-foreground">Blood group</dt><dd className="font-medium">O+</dd></div>
              <div><dt className="text-muted-foreground">Allergies</dt><dd className="font-medium">Penicillin</dd></div>
              <div><dt className="text-muted-foreground">Last visit</dt><dd className="font-medium">12 Jun 2026</dd></div>
              <div><dt className="text-muted-foreground">Vaccinations</dt><dd className="font-medium">7 up to date</dd></div>
            </dl>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/60 py-8 text-center text-sm text-muted-foreground">
        © 2026 MediTrace · A digital health record system for migrant workers
      </footer>
    </div>
  );
}

function Feature({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-6">
      <div className="grid h-10 w-10 place-items-center rounded-lg bg-primary/10 text-primary">{icon}</div>
      <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
