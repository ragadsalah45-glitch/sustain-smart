import { createFileRoute } from "@tanstack/react-router";
import { PublicShell } from "@/components/layout/PublicShell";
import { Leaf, Target, Users, Sparkles } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About SustainIQ" },
      { name: "description", content: "SustainIQ helps companies of every size cut waste and hit sustainability targets with AI." },
    ],
  }),
  component: About,
});

function About() {
  return (
    <PublicShell>
      <section className="px-4 pt-16 pb-24">
        <div className="mx-auto max-w-4xl">
          <div className="text-center">
            <div className="mx-auto mb-6 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-primary shadow-glow">
              <Leaf className="h-6 w-6 text-white" />
            </div>
            <h1 className="text-4xl font-bold md:text-5xl">Sustainability, made measurable</h1>
            <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
              SustainIQ was built for the operations lead who wants to lower bills, and the sustainability lead who wants credible reports — with the same data.
            </p>
          </div>

          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {[
              { icon: Target, title: "Our mission", body: "Give every business a clear, honest picture of its footprint — and the fastest path to reducing it." },
              { icon: Sparkles, title: "How AI helps", body: "We translate raw consumption into insights, ranked actions and estimated savings tuned to your industry." },
              { icon: Users, title: "Who we serve", body: "SMBs, franchise operators, real-estate portfolios, and enterprises rolling out ESG programs." },
            ].map((c) => {
              const Icon = c.icon;
              return (
                <div key={c.title} className="glass rounded-2xl p-6">
                  <Icon className="mb-3 h-6 w-6 text-primary" />
                  <div className="text-lg font-semibold">{c.title}</div>
                  <p className="mt-1 text-sm text-muted-foreground">{c.body}</p>
                </div>
              );
            })}
          </div>

          <div className="glass mt-10 rounded-3xl p-10">
            <div className="grid gap-6 md:grid-cols-3">
              {[
                { n: "40%", l: "avg. waste identified" },
                { n: "18%", l: "typical cost reduction" },
                { n: "10x", l: "faster reporting" },
              ].map((s) => (
                <div key={s.l}>
                  <div className="text-4xl font-bold text-gradient">{s.n}</div>
                  <div className="text-sm text-muted-foreground">{s.l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
