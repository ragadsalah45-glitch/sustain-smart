import { createFileRoute, Link } from "@tanstack/react-router";
import { AppLayout } from "@/components/layout/AppLayout";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { computeScore, estimateCarbonKg, type ConsumptionSummary } from "@/lib/scoring";
import { Zap, Droplets, Flame, Wind, TrendingDown, TrendingUp, Sparkles, ArrowRight, Building2, Upload } from "lucide-react";
import { ScoreDial } from "@/components/ScoreDial";
import { EmptyState } from "@/components/EmptyState";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — SustainIQ" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [company, setCompany] = useState<any>(null);
  const [totals, setTotals] = useState<ConsumptionSummary>({ electricity: 0, water: 0, fuel: 0, gas: 0 });
  const [totalCost, setTotalCost] = useState(0);
  const [entryCount, setEntryCount] = useState(0);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: companies } = await supabase.from("companies").select("*").eq("user_id", user.id).limit(1);
      const c = companies?.[0];
      setCompany(c);
      if (c) {
        const { data: entries } = await supabase.from("consumption_entries").select("type, amount, cost").eq("company_id", c.id);
        const t: ConsumptionSummary = { electricity: 0, water: 0, fuel: 0, gas: 0 };
        let cost = 0;
        for (const e of entries ?? []) {
          t[e.type as keyof ConsumptionSummary] += Number(e.amount) || 0;
          cost += Number(e.cost) || 0;
        }
        setTotals(t);
        setTotalCost(cost);
        setEntryCount(entries?.length ?? 0);
      }
      setLoading(false);
    })();
  }, []);

  const { score, grade } = computeScore(totals);
  const carbon = estimateCarbonKg(totals);

  if (loading) return <AppLayout><Skeleton /></AppLayout>;

  if (!company) {
    return (
      <AppLayout>
        <EmptyState
          icon={Building2}
          title={t("app.createCompany")}
          desc={t("app.createCompanyDesc")}
          action={<Link to="/settings" className="rounded-full bg-gradient-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow">{t("app.setUpCompany")}</Link>}
        />
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-primary">{t("app.dashboard")}</div>
          <h1 className="text-3xl font-bold md:text-4xl">{t("app.welcomeBack")}{company?.name ? `, ${company.name}` : ""}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t("app.snapshot")}</p>
        </div>
        <Link to="/data" className="glass inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold">
          <Upload className="h-4 w-4" /> {t("app.addData")}
        </Link>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="glass rounded-3xl p-6">
          <div className="grid gap-6 md:grid-cols-[auto_1fr] md:items-center">
            <ScoreDial value={score} size={180} />
            <div>
              <div className="text-xs font-semibold uppercase tracking-widest text-primary">Sustainability score</div>
              <div className="mt-1 text-3xl font-bold">{grade}</div>
              <p className="mt-2 text-sm text-muted-foreground">
                Based on {entryCount} consumption entr{entryCount === 1 ? "y" : "ies"}. Get personalized recommendations to raise it.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link to="/ai-analysis" className="inline-flex items-center gap-1.5 rounded-full bg-gradient-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-glow">
                  <Sparkles className="h-3.5 w-3.5" /> Run AI analysis
                </Link>
                <Link to="/score" className="rounded-full border border-border bg-white/60 px-4 py-2 text-xs font-semibold">See breakdown</Link>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <StatCard icon={Zap} label="Electricity" value={`${totals.electricity.toLocaleString()} kWh`} trend={-8} color="text-yellow-500" />
          <StatCard icon={Droplets} label="Water" value={`${totals.water.toLocaleString()} m³`} trend={-4} color="text-blue-500" />
          <StatCard icon={Flame} label="Fuel" value={`${totals.fuel.toLocaleString()} L`} trend={2} color="text-orange-500" />
          <StatCard icon={Wind} label="Gas" value={`${totals.gas.toLocaleString()} m³`} trend={-6} color="text-emerald-500" />
        </div>
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-3">
        <MetricCard label="Estimated total cost" value={`$${totalCost.toLocaleString()}`} sub="across all uploaded bills" />
        <MetricCard label="Estimated carbon" value={`${carbon.toFixed(0)} kg CO₂e`} sub="based on your consumption" />
        <MetricCard label="Entries logged" value={String(entryCount)} sub="upload more for better insights" />
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <Link to="/ai-analysis" className="glass group flex items-center justify-between rounded-2xl p-6 transition hover:shadow-glow">
          <div>
            <div className="flex items-center gap-2 text-primary"><Sparkles className="h-4 w-4" /> <span className="text-xs font-semibold uppercase tracking-widest">AI Analysis</span></div>
            <div className="mt-1 text-lg font-semibold">Detect waste and get personalized actions</div>
          </div>
          <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
        </Link>
        <Link to="/simulator" className="glass group flex items-center justify-between rounded-2xl p-6 transition hover:shadow-glow">
          <div>
            <div className="flex items-center gap-2 text-primary"><Sparkles className="h-4 w-4" /> <span className="text-xs font-semibold uppercase tracking-widest">Simulator</span></div>
            <div className="mt-1 text-lg font-semibold">Model LED, solar or HVAC changes</div>
          </div>
          <ArrowRight className="h-5 w-5 transition group-hover:translate-x-1" />
        </Link>
      </div>
    </AppLayout>
  );
}

function StatCard({ icon: Icon, label, value, trend, color }: any) {
  const up = trend >= 0;
  return (
    <div className="glass rounded-2xl p-4">
      <div className="flex items-center justify-between">
        <Icon className={`h-5 w-5 ${color}`} />
        <span className={`flex items-center gap-1 text-xs font-semibold ${up ? "text-orange-500" : "text-primary"}`}>
          {up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}{Math.abs(trend)}%
        </span>
      </div>
      <div className="mt-3 text-xl font-bold">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

function MetricCard({ label, value, sub }: any) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{label}</div>
      <div className="mt-2 text-2xl font-bold">{value}</div>
      <div className="mt-1 text-xs text-muted-foreground">{sub}</div>
    </div>
  );
}

function Skeleton() {
  return (
    <div className="space-y-4">
      <div className="h-10 w-64 animate-pulse rounded-xl bg-white/60" />
      <div className="h-40 animate-pulse rounded-3xl bg-white/60" />
      <div className="grid gap-4 md:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-white/60" />)}</div>
    </div>
  );
}
