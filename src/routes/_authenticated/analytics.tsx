import { createFileRoute } from "@tanstack/react-router";
import { AppLayout } from "@/components/layout/AppLayout";
import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { computeScore, estimateCarbonKg, type ConsumptionSummary } from "@/lib/scoring";

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => ({ meta: [{ title: "Analytics — SustainIQ" }] }),
  component: Analytics,
});

function Analytics() {
  const [entries, setEntries] = useState<any[]>([]);
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: cs } = await supabase.from("companies").select("id").eq("user_id", user.id).limit(1);
      if (!cs?.[0]) return;
      const { data } = await supabase.from("consumption_entries").select("type, amount, created_at, period_start").eq("company_id", cs[0].id);
      setEntries(data ?? []);
    })();
  }, []);

  const monthly = useMemo(() => {
    const map = new Map<string, any>();
    for (const e of entries) {
      const d = new Date(e.period_start ?? e.created_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const row = map.get(key) ?? { month: key, electricity: 0, water: 0, fuel: 0, gas: 0 };
      row[e.type] = (row[e.type] ?? 0) + Number(e.amount);
      map.set(key, row);
    }
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
  }, [entries]);

  // Fill demo if empty
  const chartData = monthly.length ? monthly : demoData();

  const scoreHistory = chartData.map((r) => {
    const t: ConsumptionSummary = { electricity: r.electricity, water: r.water, fuel: r.fuel, gas: r.gas };
    return { month: r.month, score: computeScore(t).score, carbon: Math.round(estimateCarbonKg(t)) };
  });

  return (
    <AppLayout>
      <header className="mb-8">
        <div className="text-xs font-semibold uppercase tracking-widest text-primary">Analytics</div>
        <h1 className="text-3xl font-bold md:text-4xl">Trends & progress</h1>
      </header>

      <div className="grid gap-5">
        <Card title="Monthly consumption">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis dataKey="month" fontSize={11} />
              <YAxis fontSize={11} />
              <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid rgba(0,0,0,0.08)" }} />
              <Legend />
              <Bar dataKey="electricity" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              <Bar dataKey="water" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              <Bar dataKey="fuel" fill="#f97316" radius={[6, 6, 0, 0]} />
              <Bar dataKey="gas" fill="#10b981" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <div className="grid gap-5 md:grid-cols-2">
          <Card title="Sustainability score history">
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={scoreHistory}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="month" fontSize={11} />
                <YAxis domain={[0, 100]} fontSize={11} />
                <Tooltip />
                <Line type="monotone" dataKey="score" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </Card>
          <Card title="Carbon footprint (kg CO₂e)">
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={scoreHistory}>
                <defs>
                  <linearGradient id="carbonG" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="month" fontSize={11} />
                <YAxis fontSize={11} />
                <Tooltip />
                <Area type="monotone" dataKey="carbon" stroke="#10b981" fill="url(#carbonG)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}

function Card({ title, children }: any) {
  return (
    <div className="glass rounded-3xl p-6">
      <div className="mb-4 text-sm font-semibold">{title}</div>
      {children}
    </div>
  );
}

function demoData() {
  const months = ["2025-08", "2025-09", "2025-10", "2025-11", "2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07"];
  return months.map((m, i) => ({
    month: m,
    electricity: 2000 + Math.round(Math.sin(i) * 200 + i * 20),
    water: 40 + Math.round(Math.cos(i) * 8),
    fuel: 100 - i * 3,
    gas: 25 + Math.round(Math.sin(i / 2) * 6),
  }));
}
