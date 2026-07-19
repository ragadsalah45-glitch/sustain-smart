import { createFileRoute } from "@tanstack/react-router";
import { PublicShell } from "@/components/layout/PublicShell";
import { Sparkles, Gauge, LineChart, Beaker, MessageSquare, Upload, FileText, Zap } from "lucide-react";

export const Route = createFileRoute("/features")({
  head: () => ({
    meta: [
      { title: "Features — SustainIQ" },
      { name: "description", content: "AI analysis, sustainability scoring, reports, analytics and simulation in one platform." },
    ],
  }),
  component: Features,
});

const features = [
  { icon: Upload, title: "Bill uploads & manual entry", desc: "Upload PDFs, images, or type in electricity, water and fuel consumption values." },
  { icon: Sparkles, title: "AI-powered waste detection", desc: "The AI compares your usage to industry benchmarks and highlights biggest waste areas." },
  { icon: Gauge, title: "0-100 sustainability score", desc: "Clean circular indicator with a full explanation and how much it can improve." },
  { icon: FileText, title: "Professional PDF reports", desc: "Auto-generated report covering usage, footprint, recommendations and savings." },
  { icon: LineChart, title: "Interactive analytics", desc: "Track monthly trends, score history, carbon progress and recommendation completion." },
  { icon: Beaker, title: "What-if simulator", desc: "Model LED, solar panels, HVAC optimizations. See savings, ROI and score gain." },
  { icon: MessageSquare, title: "Grounded AI assistant", desc: "Chatbot answers with your own data — not generic advice." },
  { icon: Zap, title: "Carbon footprint", desc: "Automatic CO₂e estimation across every consumption stream." },
];

function Features() {
  return (
    <PublicShell>
      <section className="px-4 pt-16 pb-24">
        <div className="mx-auto max-w-6xl">
          <div className="mb-14 text-center">
            <div className="text-xs font-semibold uppercase tracking-widest text-primary">Features</div>
            <h1 className="mt-2 text-4xl font-bold md:text-5xl">Every tool a modern sustainability team needs</h1>
            <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">From your first uploaded bill to a board-ready report — powered by AI.</p>
          </div>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => {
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
    </PublicShell>
  );
}
