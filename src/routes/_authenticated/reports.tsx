import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/layout/AppLayout";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { computeScore, estimateCarbonKg, type ConsumptionSummary } from "@/lib/scoring";
import { Download, FileText } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({ meta: [{ title: "Sustainability Report — SustainIQ" }] }),
  component: Reports,
});

function Reports() {
  const [company, setCompany] = useState<any>(null);
  const [totals, setTotals] = useState<ConsumptionSummary>({ electricity: 0, water: 0, fuel: 0, gas: 0 });
  const [analysis, setAnalysis] = useState<any>(null);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: cs } = await supabase.from("companies").select("*").eq("user_id", user.id).limit(1);
      if (!cs?.[0]) return;
      setCompany(cs[0]);
      const { data: entries } = await supabase.from("consumption_entries").select("type, amount, cost").eq("company_id", cs[0].id);
      const t: ConsumptionSummary = { electricity: 0, water: 0, fuel: 0, gas: 0 };
      for (const e of entries ?? []) t[e.type as keyof ConsumptionSummary] += Number(e.amount) || 0;
      setTotals(t);
      const { data: a } = await supabase.from("ai_analyses").select("*").eq("company_id", cs[0].id).order("created_at", { ascending: false }).limit(1);
      setAnalysis(a?.[0] ?? null);
    })();
  }, []);

  async function downloadPDF() {
    const { jsPDF } = await import("jspdf");
    const doc = new jsPDF();
    const { score } = computeScore(totals);
    const carbon = estimateCarbonKg(totals);
    doc.setFontSize(20);
    doc.text("SustainIQ Sustainability Report", 14, 20);
    doc.setFontSize(11);
    doc.text(`Company: ${company?.name ?? "-"}`, 14, 34);
    doc.text(`Industry: ${company?.industry ?? "-"}`, 14, 42);
    doc.text(`Generated: ${new Date().toLocaleDateString()}`, 14, 50);

    doc.setFontSize(14); doc.text("Consumption Overview", 14, 66);
    doc.setFontSize(11);
    doc.text(`Electricity: ${totals.electricity.toLocaleString()} kWh`, 14, 76);
    doc.text(`Water: ${totals.water.toLocaleString()} m³`, 14, 84);
    doc.text(`Fuel: ${totals.fuel.toLocaleString()} L`, 14, 92);
    doc.text(`Gas: ${totals.gas.toLocaleString()} m³`, 14, 100);

    doc.setFontSize(14); doc.text("Score & Impact", 14, 116);
    doc.setFontSize(11);
    doc.text(`Sustainability score: ${score}/100`, 14, 126);
    doc.text(`Estimated carbon footprint: ${carbon.toFixed(0)} kg CO2e`, 14, 134);
    if (analysis) {
      doc.text(`Estimated annual savings: $${Number(analysis.estimated_savings ?? 0).toLocaleString()}`, 14, 142);
    }

    let y = 158;
    if (analysis?.recommendations?.length) {
      doc.setFontSize(14); doc.text("AI Recommendations", 14, y); y += 10;
      doc.setFontSize(10);
      for (const r of analysis.recommendations.slice(0, 8)) {
        const line = `• ${r.title} — saves $${Number(r.estimatedSavings ?? 0).toLocaleString()}/yr, +${r.scoreGain ?? 0} score`;
        doc.text(doc.splitTextToSize(line, 180), 14, y);
        y += 8;
        if (y > 270) { doc.addPage(); y = 20; }
      }
    }
    doc.save(`sustainiq-${company?.name ?? "report"}.pdf`);
    toast.success("PDF downloaded");
  }

  const { score } = computeScore(totals);
  const carbon = estimateCarbonKg(totals);

  return (
    <AppLayout>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-primary">Report</div>
          <h1 className="text-3xl font-bold md:text-4xl">Sustainability report</h1>
          <p className="mt-1 text-sm text-muted-foreground">Auto-generated from your data. Export any time.</p>
        </div>
        <button onClick={downloadPDF} className="inline-flex items-center gap-2 rounded-full bg-gradient-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow">
          <Download className="h-4 w-4" /> Download PDF
        </button>
      </header>

      <article className="glass space-y-6 rounded-3xl p-8">
        <div>
          <div className="flex items-center gap-2 text-primary"><FileText className="h-4 w-4" /><span className="text-xs font-semibold uppercase tracking-widest">Company overview</span></div>
          <div className="mt-2 grid gap-2 md:grid-cols-2">
            <div><span className="text-muted-foreground">Name:</span> <span className="font-semibold">{company?.name ?? "—"}</span></div>
            <div><span className="text-muted-foreground">Industry:</span> {company?.industry ?? "—"}</div>
            <div><span className="text-muted-foreground">Size:</span> {company?.size ?? "—"}</div>
            <div><span className="text-muted-foreground">Country:</span> {company?.country ?? "—"}</div>
          </div>
        </div>

        <Section title="Consumption totals">
          <div className="grid gap-3 md:grid-cols-4">
            <Metric label="Electricity" value={`${totals.electricity.toLocaleString()} kWh`} />
            <Metric label="Water" value={`${totals.water.toLocaleString()} m³`} />
            <Metric label="Fuel" value={`${totals.fuel.toLocaleString()} L`} />
            <Metric label="Gas" value={`${totals.gas.toLocaleString()} m³`} />
          </div>
        </Section>

        <Section title="Score & carbon footprint">
          <div className="grid gap-3 md:grid-cols-3">
            <Metric label="Sustainability score" value={`${score}/100`} />
            <Metric label="Estimated carbon" value={`${carbon.toFixed(0)} kg CO₂e`} />
            <Metric label="Expected annual savings" value={`$${Number(analysis?.estimated_savings ?? 0).toLocaleString()}`} />
          </div>
        </Section>

        {analysis?.recommendations?.length > 0 && (
          <Section title="AI recommendations">
            <ul className="list-disc space-y-2 pl-5 text-sm">
              {analysis.recommendations.map((r: any, i: number) => (
                <li key={i}><span className="font-semibold">{r.title}</span> — {r.detail}</li>
              ))}
            </ul>
          </Section>
        )}
      </article>
    </AppLayout>
  );
}

function Section({ title, children }: any) {
  return (
    <div>
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-widest text-muted-foreground">{title}</h3>
      {children}
    </div>
  );
}
function Metric({ label, value }: any) {
  return (
    <div className="rounded-2xl bg-white/60 p-4"><div className="text-xs text-muted-foreground">{label}</div><div className="mt-1 text-xl font-bold">{value}</div></div>
  );
}
