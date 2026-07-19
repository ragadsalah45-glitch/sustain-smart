import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/layout/AppLayout";
import { useMemo, useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { computeScore, type ConsumptionSummary } from "@/lib/scoring";
import { Sun, Lightbulb, Snowflake, Cog, Zap } from "lucide-react";

export const Route = createFileRoute("/_authenticated/simulator")({
  head: () => ({ meta: [{ title: "What-if Simulator — SustainIQ" }] }),
  component: Sim,
});

type Scenario = { id: string; name: string; icon: any; savingsPct: number; upfront: number; scoreGain: number; carbonRedPct: number };
const SCENARIOS: Scenario[] = [
  { id: "led", name: "Switch to LED lighting", icon: Lightbulb, savingsPct: 8, upfront: 4000, scoreGain: 5, carbonRedPct: 7 },
  { id: "solar", name: "Install solar panels", icon: Sun, savingsPct: 30, upfront: 45000, scoreGain: 18, carbonRedPct: 35 },
  { id: "hvac", name: "Reduce air conditioning use", icon: Snowflake, savingsPct: 12, upfront: 800, scoreGain: 6, carbonRedPct: 10 },
  { id: "sched", name: "Optimize equipment schedules", icon: Cog, savingsPct: 6, upfront: 500, scoreGain: 3, carbonRedPct: 5 },
];

function Sim() {
  const [totals, setTotals] = useState<ConsumptionSummary>({ electricity: 20000, water: 300, fuel: 800, gas: 200 });
  const [cost, setCost] = useState(6000);
  const [selected, setSelected] = useState<Record<string, boolean>>({});

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: cs } = await supabase.from("companies").select("id").eq("user_id", user.id).limit(1);
      if (!cs?.[0]) return;
      const { data: entries } = await supabase.from("consumption_entries").select("type, amount, cost").eq("company_id", cs[0].id);
      if (!entries?.length) return;
      const t: ConsumptionSummary = { electricity: 0, water: 0, fuel: 0, gas: 0 };
      let c = 0;
      for (const e of entries) { t[e.type as keyof ConsumptionSummary] += Number(e.amount) || 0; c += Number(e.cost) || 0; }
      setTotals(t);
      if (c) setCost(c);
    })();
  }, []);

  const { total } = useMemo(() => {
    let savingsPct = 0, upfront = 0, scoreGain = 0, carbonRedPct = 0;
    for (const s of SCENARIOS) if (selected[s.id]) {
      savingsPct += s.savingsPct; upfront += s.upfront; scoreGain += s.scoreGain; carbonRedPct += s.carbonRedPct;
    }
    savingsPct = Math.min(70, savingsPct);
    carbonRedPct = Math.min(80, carbonRedPct);
    scoreGain = Math.min(40, scoreGain);
    const annualSavings = Math.round(cost * (savingsPct / 100));
    const roiYears = upfront && annualSavings ? +(upfront / annualSavings).toFixed(1) : 0;
    return { total: { annualSavings, upfront, roiYears, scoreGain, carbonRedPct } };
  }, [selected, cost]);

  const base = computeScore(totals).score;
  const projected = Math.min(100, base + total.scoreGain);

  return (
    <AppLayout>
      <header className="mb-8">
        <div className="text-xs font-semibold uppercase tracking-widest text-primary">What-if simulator</div>
        <h1 className="text-3xl font-bold md:text-4xl">Model sustainability improvements</h1>
        <p className="mt-1 text-sm text-muted-foreground">Toggle scenarios to see combined impact.</p>
      </header>

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-3">
          {SCENARIOS.map((s) => {
            const Icon = s.icon;
            const active = selected[s.id];
            return (
              <label key={s.id} className={`glass flex cursor-pointer items-center justify-between gap-4 rounded-2xl p-5 transition ${active ? "shadow-glow ring-2 ring-primary" : ""}`}>
                <div className="flex min-w-0 items-center gap-4">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-primary text-white shadow-glow">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold">{s.name}</div>
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      Save {s.savingsPct}% • +{s.scoreGain} score • −{s.carbonRedPct}% carbon • upfront ${s.upfront.toLocaleString()}
                    </div>
                  </div>
                </div>
                <input type="checkbox" checked={!!active} onChange={(e) => setSelected({ ...selected, [s.id]: e.target.checked })} className="h-5 w-5 accent-primary" />
              </label>
            );
          })}
        </div>
        <div className="glass sticky top-24 h-fit rounded-3xl p-6">
          <div className="text-xs font-semibold uppercase tracking-widest text-primary">Combined impact</div>
          <div className="mt-4 space-y-4">
            <Row label="Annual savings" value={`$${total.annualSavings.toLocaleString()}`} accent />
            <Row label="Upfront investment" value={`$${total.upfront.toLocaleString()}`} />
            <Row label="ROI" value={total.roiYears ? `${total.roiYears} years` : "—"} />
            <Row label="Score improvement" value={`+${total.scoreGain}`} />
            <Row label="Projected score" value={`${projected}/100`} accent />
            <Row label="Carbon reduction" value={`-${total.carbonRedPct}%`} />
          </div>
          <div className="mt-6 rounded-2xl bg-primary/5 p-4 text-xs text-muted-foreground">
            <div className="mb-1 flex items-center gap-1 font-semibold text-primary"><Zap className="h-3.5 w-3.5" /> Note</div>
            Estimates use industry-standard efficiency factors and your current energy cost.
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

function Row({ label, value, accent }: any) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={`text-lg font-bold ${accent ? "text-gradient" : ""}`}>{value}</span>
    </div>
  );
}
