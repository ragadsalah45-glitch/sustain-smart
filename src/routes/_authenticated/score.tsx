import { createFileRoute, Link } from "@tanstack/react-router";
import { AppLayout } from "@/components/layout/AppLayout";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { computeScore, type ConsumptionSummary } from "@/lib/scoring";
import { ScoreDial } from "@/components/ScoreDial";
import { Building2, TrendingUp } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";

export const Route = createFileRoute("/_authenticated/score")({
  head: () => ({ meta: [{ title: "Sustainability Score — SustainIQ" }] }),
  component: Score,
});

function Score() {
  const [loading, setLoading] = useState(true);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [totals, setTotals] = useState<ConsumptionSummary>({ electricity: 0, water: 0, fuel: 0, gas: 0 });
  const [analysis, setAnalysis] = useState<any>(null);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: cs } = await supabase.from("companies").select("id").eq("user_id", user.id).limit(1);
      if (cs?.[0]) {
        setCompanyId(cs[0].id);
        const { data: entries } = await supabase.from("consumption_entries").select("type, amount").eq("company_id", cs[0].id);
        const t: ConsumptionSummary = { electricity: 0, water: 0, fuel: 0, gas: 0 };
        for (const e of entries ?? []) t[e.type as keyof ConsumptionSummary] += Number(e.amount) || 0;
        setTotals(t);
        const { data: a } = await supabase.from("ai_analyses").select("*").eq("company_id", cs[0].id).order("created_at", { ascending: false }).limit(1);
        setAnalysis(a?.[0] ?? null);
      }
      setLoading(false);
    })();
  }, []);

  if (loading) return <AppLayout><div className="h-40 animate-pulse rounded-3xl bg-white/60" /></AppLayout>;
  if (!companyId) return <AppLayout><EmptyState icon={Building2} title="Set up your company first" desc="Your score is built from your data." action={<Link to="/settings" className="rounded-full bg-gradient-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow">Set up</Link>} /></AppLayout>;

  const { score, breakdown, grade } = computeScore(totals);
  const potential = Math.min(100, score + (analysis?.recommendations?.reduce((s: number, r: any) => s + (r.scoreGain ?? 0), 0) ?? 15));

  const badgeColor =
    score >= 85 ? "bg-emerald-500" : score >= 70 ? "bg-green-500" : score >= 55 ? "bg-yellow-500" : score >= 40 ? "bg-orange-500" : "bg-red-500";

  return (
    <AppLayout>
      <header className="mb-8">
        <div className="text-xs font-semibold uppercase tracking-widest text-primary">Sustainability Score</div>
        <h1 className="text-3xl font-bold md:text-4xl">Your company scored {score}/100</h1>
      </header>

      <div className="grid gap-5 lg:grid-cols-[auto_1fr]">
        <div className="glass flex flex-col items-center rounded-3xl p-8">
          <ScoreDial value={score} size={220} />
          <div className={`mt-4 rounded-full ${badgeColor} px-4 py-1.5 text-sm font-semibold text-white shadow-glow`}>{grade}</div>
          <div className="mt-4 flex items-center gap-2 text-sm text-primary">
            <TrendingUp className="h-4 w-4" /> Potential: <span className="font-bold">{potential}/100</span>
          </div>
        </div>
        <div className="glass rounded-3xl p-6">
          <div className="text-sm font-semibold">Category breakdown</div>
          <div className="mt-4 space-y-4">
            {Object.entries(breakdown).map(([k, v]) => (
              <div key={k}>
                <div className="mb-1 flex justify-between text-sm"><span className="capitalize">{k}</span><span className="font-semibold">{v}</span></div>
                <div className="h-2 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full rounded-full bg-gradient-primary transition-all" style={{ width: `${v}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 rounded-2xl bg-primary/5 p-4 text-sm">
            <div className="font-semibold text-primary">Why this score?</div>
            <p className="mt-1 text-muted-foreground">
              Your score is weighted 35% electricity, 30% fuel, 20% water, 15% gas — normalized against industry benchmarks per employee.
              Categories with less data receive a neutral weight; adding more entries makes your score more accurate.
            </p>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
