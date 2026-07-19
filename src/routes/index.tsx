import { createFileRoute, Link } from "@tanstack/react-router";
import { PublicShell } from "@/components/layout/PublicShell";
import { Sparkles, Gauge, LineChart, Beaker, MessageSquare, Upload, Leaf, ArrowRight, CheckCircle2, TrendingDown, Zap, Droplets, Flame } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SustainIQ — AI Sustainability Platform for Business" },
      { name: "description", content: "Turn utility bills into a clear sustainability score, AI insights, and cost-saving actions." },
    ],
  }),
  component: Home,
});

function Home() {
  return (
    <PublicShell>
      {/* Hero */}
      <section className="relative overflow-hidden px-4 pt-16 pb-24">
        <div className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-primary/30 blur-3xl" />
        <div className="pointer-events-none absolute right-0 top-40 h-72 w-72 rounded-full bg-accent/40 blur-3xl animate-float" />
        <div className="relative mx-auto max-w-5xl text-center">
          <div className="glass mx-auto mb-6 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium">
            <Sparkles className="h-3.5 w-3.5 text-primary" /> AI-powered sustainability for growing businesses
          </div>
          <h1 className="text-balance text-5xl font-bold tracking-tight md:text-7xl">
            Turn your bills into a<br />
            <span className="text-gradient">sustainability edge</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-pretty text-lg text-muted-foreground">
            Upload electricity, water and fuel invoices — SustainIQ analyzes waste, scores your company, and delivers personalized actions with real savings.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/auth" search={{ mode: "signup" }} className="inline-flex items-center gap-2 rounded-full bg-gradient-primary px-7 py-3 text-sm font-semibold text-primary-foreground shadow-glow transition hover:scale-105">
              Start free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/features" className="glass inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold">
              See features
            </Link>
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-6 text-xs text-muted-foreground">
            {["No credit card", "Setup in 2 min", "AI-generated reports"].map((t) => (
              <div key={t} className="flex items-center gap-1.5"><CheckCircle2 className="h-3.5 w-3.5 text-primary" />{t}</div>
            ))}
          </div>
        </div>

        {/* Preview cards */}
        <div className="relative mx-auto mt-16 grid max-w-5xl gap-4 md:grid-cols-3">
          {[
            { icon: Zap, label: "Electricity", value: "24,320 kWh", trend: "-12%", color: "text-yellow-500" },
            { icon: Droplets, label: "Water", value: "480 m³", trend: "-8%", color: "text-blue-500" },
            { icon: Flame, label: "Fuel", value: "1,240 L", trend: "-15%", color: "text-orange-500" },
          ].map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.label} className="glass rounded-2xl p-5 transition hover:shadow-glow">
                <div className="flex items-center justify-between">
                  <Icon className={`h-5 w-5 ${m.color}`} />
                  <span className="flex items-center gap-1 text-xs font-semibold text-primary"><TrendingDown className="h-3 w-3" />{m.trend}</span>
                </div>
                <div className="mt-3 text-2xl font-bold">{m.value}</div>
                <div className="text-xs text-muted-foreground">{m.label} this quarter</div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Features grid */}
      <section className="px-4 py-16">
        <div className="mx-auto max-w-6xl">
          <div className="mb-10 text-center">
            <div className="text-xs font-semibold uppercase tracking-widest text-primary">Everything you need</div>
            <h2 className="mt-2 text-3xl font-bold md:text-4xl">One platform, from bill to boardroom</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Upload, title: "Bill uploads", desc: "Drop electricity, water and fuel invoices — or enter values manually." },
              { icon: Sparkles, title: "AI analysis", desc: "Detect waste areas and get personalized recommendations." },
              { icon: Gauge, title: "Sustainability score", desc: "A single 0-100 number your team and stakeholders understand." },
              { icon: LineChart, title: "Interactive analytics", desc: "Trends across electricity, water, fuel and carbon." },
              { icon: Beaker, title: "What-if simulator", desc: "Model LED, solar or HVAC changes before you invest." },
              { icon: MessageSquare, title: "AI assistant", desc: "Chat with your data. Get answers grounded in your business." },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="glass rounded-2xl p-6 transition hover:-translate-y-1 hover:shadow-glow">
                  <div className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-gradient-primary text-white shadow-glow">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-lg font-semibold">{f.title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 py-16">
        <div className="glass mx-auto flex max-w-4xl flex-col items-center gap-4 rounded-3xl p-10 text-center">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-primary shadow-glow">
            <Leaf className="h-6 w-6 text-white" />
          </div>
          <h2 className="text-3xl font-bold md:text-4xl">Ready to lower your bills and your footprint?</h2>
          <p className="max-w-xl text-muted-foreground">Set up in minutes. See your first insights today.</p>
          <Link to="/auth" search={{ mode: "signup" }} className="mt-2 inline-flex items-center gap-2 rounded-full bg-gradient-primary px-7 py-3 text-sm font-semibold text-primary-foreground shadow-glow">
            Create your account <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </PublicShell>
  );
}
