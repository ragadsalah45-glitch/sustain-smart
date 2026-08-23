import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/layout/AppLayout";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { computeScore, estimateCarbonKg, type ConsumptionSummary } from "@/lib/scoring";
import { useServerFn } from "@tanstack/react-start";
import { generateBusinessInsights } from "@/lib/ai.functions";
import { Download, FileDown, FileText, Sparkles, AlertTriangle, Leaf } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({ meta: [{ title: "Sustainability Report — SustainIQ" }] }),
  component: Reports,
});

function Reports() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language?.startsWith("ar") ? "ar" : "en";
  const [company, setCompany] = useState<any>(null);
  const [totals, setTotals] = useState<ConsumptionSummary>({ electricity: 0, water: 0, fuel: 0, gas: 0 });
  const [totalCost, setTotalCost] = useState(0);
  const [entryCount, setEntryCount] = useState(0);
  const [analysis, setAnalysis] = useState<any>(null);
  const [bi, setBi] = useState<any>(null);
  const [biLoading, setBiLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadingDocx, setDownloadingDocx] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);
  const genBi = useServerFn(generateBusinessInsights);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: cs } = await supabase.from("companies").select("*").eq("user_id", user.id).limit(1);
      if (!cs?.[0]) return;
      setCompany(cs[0]);
      const { data: entries } = await supabase.from("consumption_entries").select("type, amount, cost").eq("company_id", cs[0].id);
      const tt: ConsumptionSummary = { electricity: 0, water: 0, fuel: 0, gas: 0 };
      let cost = 0;
      for (const e of entries ?? []) { tt[e.type as keyof ConsumptionSummary] += Number(e.amount) || 0; cost += Number(e.cost) || 0; }
      setTotals(tt); setTotalCost(cost); setEntryCount(entries?.length ?? 0);
      const { data: a } = await supabase.from("ai_analyses").select("*").eq("company_id", cs[0].id).order("created_at", { ascending: false }).limit(1);
      setAnalysis(a?.[0] ?? null);
    })();
  }, []);

  async function runBusinessInsights() {
    if (!company) return;
    setBiLoading(true);
    try {
      const res = await genBi({ data: { companyId: company.id, lang } });
      setBi(res.insights);
      toast.success(t("reports.generated"));
    } catch (e: any) {
      toast.error(e?.message ?? t("ai.failed"));
    } finally { setBiLoading(false); }
  }

  async function downloadPDF() {
    if (!reportRef.current) return;
    setDownloading(true);
    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
      ]);
      const canvas = await html2canvas(reportRef.current, { scale: 2, backgroundColor: "#ffffff", useCORS: true });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const imgH = (canvas.height * pageW) / canvas.width;
      let heightLeft = imgH;
      let position = 0;
      pdf.addImage(imgData, "PNG", 0, position, pageW, imgH);
      heightLeft -= pageH;
      while (heightLeft > 0) {
        position = heightLeft - imgH;
        pdf.addPage();
        pdf.addImage(imgData, "PNG", 0, position, pageW, imgH);
        heightLeft -= pageH;
      }
      pdf.save(`sustainiq-${company?.name ?? "report"}.pdf`);
      toast.success(t("reports.downloaded"));
    } catch (e: any) {
      toast.error(e?.message ?? "PDF error");
    } finally { setDownloading(false); }
  }

  const { score, breakdown } = computeScore(totals);
  const carbon = estimateCarbonKg(totals);
  const potentialScore = Math.min(100, score + (analysis?.recommendations?.reduce((s: number, r: any) => s + (Number(r.scoreGain) || 0), 0) ?? 0));
  const savings = Number(analysis?.estimated_savings ?? 0);
  const carbonIntensity = entryCount > 0 ? Math.round(carbon / entryCount) : 0;
  const recs: any[] = Array.isArray(analysis?.recommendations) ? analysis.recommendations : [];
  const insights: any[] = Array.isArray(analysis?.insights) ? analysis.insights : [];

  const kpiRows = [
    { indicator: t("reports.kpi.score"), value: `${score}/100`, framework: "GRI 2 / ISSB" },
    { indicator: t("reports.kpi.carbon"), value: `${Math.round(carbon).toLocaleString()} ${t("reports.units.kgco2e")}`, framework: "GHG Protocol" },
    { indicator: t("reports.kpi.savings"), value: savings.toLocaleString(), framework: "ISSB S2" },
    { indicator: t("reports.kpi.intensity"), value: `${carbonIntensity} ${t("reports.units.kgco2e")}`, framework: "GRI 305-4" },
    { indicator: t("reports.kpi.entries"), value: entryCount.toString(), framework: "—" },
    { indicator: t("reports.kpi.cost"), value: totalCost.toLocaleString(), framework: "ISSB S2" },
  ];

  const monthlyPlan = recs.slice(0, 3).map((r, i) => ({
    month: `${t("reports.month")} ${i + 1}`,
    action: r.title,
    impact: `${(Number(r.estimatedSavings) || 0).toLocaleString()} / +${r.scoreGain ?? 0}`,
  }));


  async function downloadDocx() {
    if (!company) return;
    setDownloadingDocx(true);
    try {
      const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } = await import("docx");
      const rtl = lang === "ar";
      const p = (text: string, opts: { bold?: boolean; size?: number } = {}) =>
        new Paragraph({
          bidirectional: rtl,
          alignment: rtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          spacing: { after: 120 },
          children: [new TextRun({ text, bold: opts.bold, size: opts.size ?? 22, rightToLeft: rtl, font: "Arial" })],
        });
      const h = (text: string) =>
        new Paragraph({
          bidirectional: rtl,
          alignment: rtl ? AlignmentType.RIGHT : AlignmentType.LEFT,
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 240, after: 120 },
          children: [new TextRun({ text, bold: true, size: 28, rightToLeft: rtl, font: "Arial" })],
        });

      const children: any[] = [
        new Paragraph({
          bidirectional: rtl,
          alignment: AlignmentType.CENTER,
          spacing: { after: 240 },
          children: [new TextRun({ text: t("reports.title"), bold: true, size: 40, rightToLeft: rtl, font: "Arial" })],
        }),
        p(t("reports.disclaimer")),
        h(t("reports.companyOverview")),
        p(`${t("reports.fields.name")}: ${company?.name ?? "—"}`),
        p(`${t("reports.fields.industry")}: ${company?.industry ?? "—"}`),
        p(`${t("reports.fields.size")}: ${company?.size ?? "—"}`),
        p(`${t("reports.fields.country")}: ${company?.country ?? "—"}`),
        p(`${t("reports.fields.generatedAt")}: ${new Date().toLocaleDateString(rtl ? "ar" : "en")}`),
        h(t("reports.sections.s1")),
        p(bi?.executiveSummary ?? t("reports.subtitle")),
        h(t("reports.sections.s2")),
        p(`${t("reports.kpi.score")}: ${score}/100`),
        p(`${t("score.potential")}: ${potentialScore}/100`),
        h(t("reports.sections.s3")),
        p(`${t("reports.energy.consumption")}: ${totals.electricity.toLocaleString()} ${t("reports.units.kwh")}`),
        h(t("reports.sections.s4")),
        p(`${t("reports.waterSection.consumption")}: ${totals.water.toLocaleString()} ${t("reports.units.m3")}`),
        h(t("reports.sections.s5")),
        p(`${t("reports.fuelSection.consumption")}: ${totals.fuel.toLocaleString()} ${t("reports.units.liters")}`),
        h(t("reports.sections.s6")),
        p(`${t("reports.kpi.carbon")}: ${Math.round(carbon).toLocaleString()} ${t("reports.units.kgco2e")}`),
        h(t("reports.sections.s8")),
        ...kpiRows.map((r) => p(`${r.indicator}: ${r.value} (${r.framework})`)),
        h(t("reports.sections.s9")),
        ...(insights.length ? insights.map((ins) => p(`• ${ins.title} — ${ins.detail}`)) : [p("—")]),
        h(t("reports.sections.s10")),
        ...(recs.length
          ? recs.flatMap((r) => [
              p(`• ${r.title}`, { bold: true }),
              p(`${r.detail ?? ""}`),
            ])
          : [p("—")]),
        h(t("reports.sections.s11")),
        p(`${t("reports.kpi.savings")}: ${savings.toLocaleString()}`),
        h(t("reports.sections.s13")),
        ...(monthlyPlan.length ? monthlyPlan.map((m) => p(`${m.month}: ${m.action} (${m.impact})`)) : [p("—")]),
        h(t("reports.sections.s16")),
        ...(bi
          ? (["whatHappened", "whyHappened", "risks", "priority", "financial", "environmental", "inaction"] as const).flatMap((k) => [
              p(t(`reports.biFields.${k}`), { bold: true }),
              p(bi[k] ?? "—"),
            ])
          : [p("—")]),
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 400 },
          children: [new TextRun({ text: t("credits"), size: 20, rightToLeft: rtl, font: "Arial" })],
        }),
      ];

      const doc = new Document({
        styles: { default: { document: { run: { font: "Arial", size: 22 } } } },
        sections: [
          {
            properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } } },
            children,
          },
        ],
      });
      const blob = await Packer.toBlob(doc);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sustainiq-${company?.name ?? "report"}.docx`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(t("reports.downloadedDocx"));
    } catch (e: any) {
      toast.error(e?.message ?? "Word error");
    } finally {
      setDownloadingDocx(false);
    }
  }

  return (
    <AppLayout>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-primary">{t("reports.eyebrow")}</div>
          <h1 className="text-3xl font-bold md:text-4xl">{t("reports.title")}</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{t("reports.subtitle")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={runBusinessInsights} disabled={biLoading || !company} className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-white/70 px-5 py-3 text-sm font-semibold text-primary transition hover:bg-white disabled:opacity-60">
            <Sparkles className="h-4 w-4" /> {biLoading ? t("reports.biLoading") : t("reports.regenerate")}
          </button>
          <button onClick={downloadPDF} disabled={downloading} className="inline-flex items-center gap-2 rounded-full bg-gradient-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow disabled:opacity-60">
            <Download className="h-4 w-4" /> {downloading ? t("reports.building") : t("reports.downloadPdf")}
          </button>
          <button onClick={downloadDocx} disabled={downloadingDocx || !company} className="inline-flex items-center gap-2 rounded-full border border-border bg-white/70 px-6 py-3 text-sm font-semibold transition hover:bg-white disabled:opacity-60">
            <FileDown className="h-4 w-4" /> {downloadingDocx ? t("reports.buildingDocx") : t("reports.downloadDocx")}
          </button>
        </div>
      </header>

      {!company ? (
        <div className="glass rounded-3xl p-10 text-center">
          <p className="text-muted-foreground">{t("settings.createFirst")}</p>
        </div>
      ) : (
        <div ref={reportRef} className="space-y-6 rounded-3xl bg-white p-8 text-foreground">
          {/* Disclaimer */}
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <p>{t("reports.disclaimer")}</p>
          </div>

          {/* Company overview */}
          <Card>
            <SectionHead icon={<FileText className="h-4 w-4" />} title={t("reports.companyOverview")} />
            <div className="grid gap-2 text-sm md:grid-cols-2">
              <Row k={t("reports.fields.name")} v={company?.name} />
              <Row k={t("reports.fields.industry")} v={company?.industry} />
              <Row k={t("reports.fields.size")} v={company?.size} />
              <Row k={t("reports.fields.country")} v={company?.country} />
              <Row k={t("reports.fields.generatedAt")} v={new Date().toLocaleDateString(lang === "ar" ? "ar" : "en")} />
              <Row k={t("reports.fields.period")} v={`${entryCount} ${t("app.entriesLogged")}`} />
            </div>
          </Card>

          {/* 1. Executive Summary */}
          <Card>
            <SectionHead title={t("reports.sections.s1")} />
            <p className="text-sm leading-relaxed text-muted-foreground">
              {bi?.executiveSummary ?? t("reports.subtitle")}
            </p>
          </Card>

          {/* 2. Score */}
          <Card>
            <SectionHead title={t("reports.sections.s2")} />
            <div className="grid gap-3 md:grid-cols-3">
              <Metric label={t("reports.kpi.score")} value={`${score}/100`} />
              <Metric label={t("score.potential")} value={`${potentialScore}/100`} />
              <Metric label={t("reports.kpi.carbon")} value={`${Math.round(carbon).toLocaleString()} ${t("reports.units.kgco2e")}`} />
            </div>
          </Card>

          {/* 3. Energy */}
          <Card>
            <SectionHead title={t("reports.sections.s3")} />
            <Metric label={t("reports.energy.consumption")} value={`${totals.electricity.toLocaleString()} ${t("reports.units.kwh")}`} />
            <p className="mt-2 text-xs text-muted-foreground">{t("reports.energy.scope")}</p>
          </Card>

          {/* 4. Water */}
          <Card>
            <SectionHead title={t("reports.sections.s4")} />
            <Metric label={t("reports.waterSection.consumption")} value={`${totals.water.toLocaleString()} ${t("reports.units.m3")}`} />
            <p className="mt-2 text-xs text-muted-foreground">{t("reports.waterSection.scope")}</p>
          </Card>

          {/* 5. Fuel */}
          <Card>
            <SectionHead title={t("reports.sections.s5")} />
            <Metric label={t("reports.fuelSection.consumption")} value={`${totals.fuel.toLocaleString()} ${t("reports.units.liters")}`} />
            <p className="mt-2 text-xs text-muted-foreground">{t("reports.fuelSection.scope")}</p>
          </Card>

          {/* 6. Carbon */}
          <Card>
            <SectionHead title={t("reports.sections.s6")} />
            <div className="grid gap-3 md:grid-cols-3">
              <Metric label={t("reports.scopes.scope1")} value={`${Math.round(estimateCarbonKg({ ...totals, electricity: 0, water: 0 })).toLocaleString()}`} />
              <Metric label={t("reports.scopes.scope2")} value={`${Math.round(estimateCarbonKg({ electricity: totals.electricity, water: 0, fuel: 0, gas: 0 })).toLocaleString()}`} />
              <Metric label={t("reports.kpi.carbon")} value={`${Math.round(carbon).toLocaleString()}`} />
            </div>
          </Card>

          {/* 7. Waste detection */}
          <Card>
            <SectionHead title={t("reports.sections.s7")} />
            <p className="text-sm text-muted-foreground">{t("reports.wasteDetection")}</p>
            <ul className="mt-3 space-y-2 text-sm">
              {insights.length === 0 ? <li className="text-muted-foreground">—</li> : insights.map((ins, i) => (
                <li key={i} className="rounded-xl bg-secondary/40 p-3">
                  <div className="font-semibold">{ins.title}</div>
                  <div className="text-xs text-muted-foreground">{ins.detail}</div>
                </li>
              ))}
            </ul>
          </Card>

          {/* 8. KPIs */}
          <Card>
            <SectionHead title={t("reports.sections.s8")} />
            <div className="overflow-hidden rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead className="bg-secondary/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="p-3 text-start">{t("reports.kpiTable.indicator")}</th>
                    <th className="p-3 text-start">{t("reports.kpiTable.value")}</th>
                    <th className="p-3 text-start">{t("reports.kpiTable.framework")}</th>
                  </tr>
                </thead>
                <tbody>
                  {kpiRows.map((r, i) => (
                    <tr key={i} className="border-t border-border">
                      <td className="p-3">{r.indicator}</td>
                      <td className="p-3 font-semibold">{r.value}</td>
                      <td className="p-3 text-xs text-muted-foreground">{r.framework}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* 9. Findings */}
          <Card>
            <SectionHead title={t("reports.sections.s9")} />
            <p className="mb-3 text-sm text-muted-foreground">{t("reports.findingsIntro")}</p>
            <ul className="list-disc space-y-1.5 ps-6 text-sm">
              {insights.slice(0, 5).map((ins, i) => (
                <li key={i}><span className="font-semibold">{ins.title}</span> — {ins.detail}</li>
              ))}
              {insights.length === 0 && <li className="text-muted-foreground">—</li>}
            </ul>
          </Card>

          {/* 10. Recommendations */}
          <Card>
            <SectionHead title={t("reports.sections.s10")} />
            <div className="grid gap-2 text-sm">
              {recs.length === 0 ? <p className="text-muted-foreground">—</p> : recs.map((r, i) => (
                <div key={i} className="rounded-xl border border-border p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-semibold">{r.title}</div>
                    <div className="text-xs text-primary">{t("ai.savesPerYear", { amount: (Number(r.estimatedSavings) || 0).toLocaleString() })} · {t("ai.scoreDelta", { n: r.scoreGain ?? 0 })}</div>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{r.detail}</p>
                </div>
              ))}
            </div>
          </Card>

          {/* 11. Annual savings */}
          <Card>
            <SectionHead title={t("reports.sections.s11")} />
            <Metric label={t("reports.kpi.savings")} value={savings.toLocaleString()} />
          </Card>

          {/* 12. Environmental Impact */}
          <Card>
            <SectionHead title={t("reports.sections.s12")} icon={<Leaf className="h-4 w-4" />} />
            <p className="text-sm text-muted-foreground">{bi?.environmental ?? "—"}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              {Object.entries(t("reports.sdgList", { returnObjects: true }) as Record<string, string>).map(([k, v]) => (
                <span key={k} className="rounded-full bg-primary/10 px-3 py-1 text-primary">{v}</span>
              ))}
            </div>
          </Card>

          {/* 13. Monthly plan */}
          <Card>
            <SectionHead title={t("reports.sections.s13")} />
            <p className="mb-3 text-sm text-muted-foreground">{t("reports.monthlyPlan")}</p>
            <div className="overflow-hidden rounded-xl border border-border">
              <table className="w-full text-sm">
                <thead className="bg-secondary/50 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="p-3 text-start">{t("reports.month")}</th>
                    <th className="p-3 text-start">{t("reports.action")}</th>
                    <th className="p-3 text-start">{t("reports.impact")}</th>
                  </tr>
                </thead>
                <tbody>
                  {monthlyPlan.length === 0 ? (
                    <tr><td colSpan={3} className="p-3 text-muted-foreground">—</td></tr>
                  ) : monthlyPlan.map((m, i) => (
                    <tr key={i} className="border-t border-border">
                      <td className="p-3 font-semibold">{m.month}</td>
                      <td className="p-3">{m.action}</td>
                      <td className="p-3 text-xs">{m.impact}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* 14. Progress tracking */}
          <Card>
            <SectionHead title={t("reports.sections.s14")} />
            <p className="mb-3 text-sm text-muted-foreground">{t("reports.trackingDesc")}</p>
            <div className="grid gap-3 md:grid-cols-2">
              <Metric label={t("reports.baseline")} value={`${score}/100`} />
              <Metric label={t("reports.potential")} value={`${potentialScore}/100`} />
            </div>
            <div className="mt-3">
              <div className="mb-1 flex justify-between text-xs text-muted-foreground">
                <span>{score}</span><span>{potentialScore}</span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-secondary">
                <div className="h-full bg-gradient-primary" style={{ width: `${potentialScore}%` }} />
              </div>
            </div>
          </Card>

          {/* 15. AI Executive Summary */}
          <Card>
            <SectionHead title={t("reports.sections.s15")} icon={<Sparkles className="h-4 w-4" />} />
            <p className="whitespace-pre-line text-sm leading-relaxed">{bi?.executiveSummary ?? t("reports.biLoading")}</p>
          </Card>

          {/* AI Business Insights */}
          <Card highlight>
            <SectionHead title={t("reports.sections.s16")} icon={<Sparkles className="h-4 w-4" />} />
            <p className="mb-4 text-sm text-muted-foreground">{t("reports.businessInsightsSubtitle")}</p>
            {!bi ? (
              <p className="text-sm text-muted-foreground">{t("reports.biLoading")}</p>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {(["whatHappened", "whyHappened", "risks", "priority", "financial", "environmental", "inaction"] as const).map((k) => (
                  <div key={k} className="rounded-xl bg-white/70 p-4">
                    <div className="mb-1 text-xs font-semibold uppercase tracking-widest text-primary">{t(`reports.biFields.${k}`)}</div>
                    <p className="text-sm leading-relaxed">{bi[k] ?? "—"}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Frameworks */}
          <Card>
            <SectionHead title={t("reports.frameworks")} />
            <ul className="grid gap-1 text-sm md:grid-cols-2">
              {Object.entries(t("reports.frameworkList", { returnObjects: true }) as Record<string, string>).map(([k, v]) => (
                <li key={k} className="text-muted-foreground">• {v}</li>
              ))}
            </ul>
          </Card>
        </div>
      )}
    </AppLayout>
  );
}

function Card({ children, highlight }: { children: React.ReactNode; highlight?: boolean }) {
  return <section className={`rounded-2xl border p-6 ${highlight ? "border-primary/40 bg-gradient-to-br from-primary/5 to-transparent" : "border-border bg-white"}`}>{children}</section>;
}
function SectionHead({ title, icon }: { title: string; icon?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center gap-2">
      {icon && <span className="text-primary">{icon}</span>}
      <h2 className="text-lg font-bold">{title}</h2>
    </div>
  );
}
function Row({ k, v }: { k: string; v?: string | number | null }) {
  return <div><span className="text-muted-foreground">{k}:</span> <span className="font-semibold">{v ?? "—"}</span></div>;
}
function Metric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-2xl bg-secondary/40 p-4"><div className="text-xs text-muted-foreground">{label}</div><div className="mt-1 text-xl font-bold">{value}</div></div>;
}
