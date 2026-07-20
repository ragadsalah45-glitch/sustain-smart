import { createFileRoute, Link } from "@tanstack/react-router";
import { AppLayout } from "@/components/layout/AppLayout";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { analyzeCompany } from "@/lib/ai.functions";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Sparkles, AlertTriangle, TrendingUp, DollarSign, Leaf, Building2 } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";

export const Route = createFileRoute("/_authenticated/ai-analysis")({
  head: () => ({ meta: [{ title: "AI Analysis — SustainIQ" }] }),
  component: AIAnalysis,
});

function AIAnalysis() {
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<any>(null);
  const analyze = useServerFn(analyzeCompany);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: cs } = await supabase.from("companies").select("id").eq("user_id", user.id).limit(1);
      if (cs?.[0]) {
        setCompanyId(cs[0].id);
        const { data } = await supabase.from("ai_analyses").select("*").eq("company_id", cs[0].id).order("created_at", { ascending: false }).limit(1);
        setAnalysis(data?.[0] ?? null);
      }
      setLoading(false);
    })();
  }, []);

  async function run() {
    if (!companyId) return;
    setRunning(true);
    try {
      const res = await analyze({ data: { companyId, lang: (typeof document !== "undefined" && document.documentElement.lang === "ar") ? "ar" : "en" } });
      setAnalysis(res.analysis);
      toast.success("Analysis complete");
    } catch (e: any) {
      toast.error(e.message ?? "Analysis failed");
    } finally {
      setRunning(false);
    }
  }

  if (loading) return <AppLayout><div className="h-40 animate-pulse rounded-3xl bg-white/60" /></AppLayout>;
  if (!companyId) return <AppLayout><EmptyState icon={Building2} title="Set up your company first" desc="AI analysis needs a company profile." action={<Link to="/settings" className="rounded-full bg-gradient-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow">Go to profile</Link>} /></AppLayout>;

  return (
    <AppLayout>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-primary">AI Analysis</div>
          <h1 className="text-3xl font-bold md:text-4xl">Insights & recommendations</h1>
          <p className="mt-1 text-sm text-muted-foreground">Run the AI to detect waste and get a plan.</p>
        </div>
        <button onClick={run} disabled={running} className="inline-flex items-center gap-2 rounded-full bg-gradient-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow disabled:opacity-60">
          <Sparkles className={`h-4 w-4 ${running ? "animate-spin" : ""}`} /> {running ? "Analyzing…" : analysis ? "Re-run analysis" : "Run analysis"}
        </button>
      </header>

      {running && !analysis && (
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-white/60" />
          ))}
        </div>
      )}

      {!analysis && !running && (
        <EmptyState icon={Sparkles} title="No analysis yet" desc="Click 'Run analysis' to have the AI examine your consumption data." />
      )}

      {analysis && (
        <>
          <div className="mb-6 grid gap-4 md:grid-cols-3">
            <Metric icon={TrendingUp} label="Score" value={`${analysis.score}/100`} />
            <Metric icon={DollarSign} label="Estimated annual savings" value={`$${Number(analysis.estimated_savings ?? 0).toLocaleString()}`} />
            <Metric icon={Leaf} label="Carbon footprint" value={`${Number(analysis.carbon_footprint ?? 0).toLocaleString()} kg CO₂e`} />
          </div>

          <section className="mb-6">
            <div className="mb-3 text-sm font-semibold">Key insights</div>
            <div className="grid gap-3 md:grid-cols-2">
              {(analysis.insights ?? []).map((i: any, idx: number) => (
                <div key={idx} className="glass rounded-2xl p-5">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className={`h-4 w-4 ${i.severity === "high" ? "text-red-500" : i.severity === "medium" ? "text-orange-500" : "text-yellow-500"}`} />
                    <div className="text-sm font-semibold">{i.title}</div>
                    <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 text-xs">{i.severity}</span>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">{i.detail}</p>
                </div>
              ))}
            </div>
          </section>

          <section>
            <div className="mb-3 text-sm font-semibold">Recommendations</div>
            <div className="space-y-3">
              {(analysis.recommendations ?? []).map((r: any, idx: number) => (
                <div key={idx} className="glass rounded-2xl p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold">{r.title}</div>
                      <p className="mt-1 text-sm text-muted-foreground">{r.detail}</p>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2 text-xs">
                      <span className="rounded-full bg-primary/10 px-3 py-1 font-semibold text-primary">Saves ${Number(r.estimatedSavings ?? 0).toLocaleString()}/yr</span>
                      <span className="rounded-full bg-secondary px-3 py-1 font-semibold">+{r.scoreGain ?? 0} score</span>
                      <span className="rounded-full border border-border px-3 py-1">{r.difficulty ?? "medium"}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </AppLayout>
  );
}

function Metric({ icon: Icon, label, value }: any) {
  return (
    <div className="glass rounded-2xl p-5">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        <Icon className="h-4 w-4 text-primary" /> {label}
      </div>
      <div className="mt-2 text-2xl font-bold">{value}</div>
    </div>
  );
}
