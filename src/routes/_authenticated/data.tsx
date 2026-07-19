import { createFileRoute, Link } from "@tanstack/react-router";
import { AppLayout } from "@/components/layout/AppLayout";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Zap, Droplets, Flame, Wind, Upload, Trash2, Building2, FileText } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";

type CType = "electricity" | "water" | "fuel" | "gas";
const TYPES: { value: CType; label: string; unit: string; icon: any; color: string }[] = [
  { value: "electricity", label: "Electricity", unit: "kWh", icon: Zap, color: "text-yellow-500" },
  { value: "water", label: "Water", unit: "m³", icon: Droplets, color: "text-blue-500" },
  { value: "fuel", label: "Fuel", unit: "L", icon: Flame, color: "text-orange-500" },
  { value: "gas", label: "Gas", unit: "m³", icon: Wind, color: "text-emerald-500" },
];

export const Route = createFileRoute("/_authenticated/data")({
  head: () => ({ meta: [{ title: "Data & Bills — SustainIQ" }] }),
  component: Data,
});

function Data() {
  const [loading, setLoading] = useState(true);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [entries, setEntries] = useState<any[]>([]);
  const [form, setForm] = useState({ type: "electricity" as CType, amount: "", cost: "", period_start: "", period_end: "", notes: "" });
  const [uploading, setUploading] = useState(false);

  async function refresh(cid: string) {
    const { data } = await supabase.from("consumption_entries").select("*").eq("company_id", cid).order("created_at", { ascending: false });
    setEntries(data ?? []);
  }

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: cs } = await supabase.from("companies").select("id").eq("user_id", user.id).limit(1);
      if (cs?.[0]) { setCompanyId(cs[0].id); await refresh(cs[0].id); }
      setLoading(false);
    })();
  }, []);

  async function addEntry(e: React.FormEvent) {
    e.preventDefault();
    if (!companyId) return;
    const { data: { user } } = await supabase.auth.getUser();
    const unit = TYPES.find((t) => t.value === form.type)!.unit;
    const { error } = await supabase.from("consumption_entries").insert({
      company_id: companyId,
      user_id: user!.id,
      type: form.type,
      amount: Number(form.amount),
      unit,
      cost: form.cost ? Number(form.cost) : null,
      period_start: form.period_start || null,
      period_end: form.period_end || null,
      notes: form.notes || null,
      source: "manual",
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Entry added");
      setForm({ type: form.type, amount: "", cost: "", period_start: "", period_end: "", notes: "" });
      await refresh(companyId);
    }
  }

  async function uploadBill(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !companyId) return;
    setUploading(true);
    const { data: { user } } = await supabase.auth.getUser();
    const path = `${user!.id}/${Date.now()}-${file.name}`;
    const { error } = await supabase.storage.from("bills").upload(path, file);
    if (error) { toast.error(error.message); setUploading(false); return; }
    await supabase.from("consumption_entries").insert({
      company_id: companyId,
      user_id: user!.id,
      type: form.type,
      amount: 0,
      unit: TYPES.find((t) => t.value === form.type)!.unit,
      file_url: path,
      source: "upload",
      notes: `Uploaded: ${file.name}`,
    });
    toast.success("Bill uploaded — add the amount manually or run AI analysis later");
    setUploading(false);
    await refresh(companyId);
    e.target.value = "";
  }

  async function remove(id: string) {
    await supabase.from("consumption_entries").delete().eq("id", id);
    if (companyId) await refresh(companyId);
    toast.success("Deleted");
  }

  if (loading) return <AppLayout><div className="h-40 animate-pulse rounded-3xl bg-white/60" /></AppLayout>;
  if (!companyId) return (
    <AppLayout>
      <EmptyState icon={Building2} title="Create a company profile first" desc="Consumption data attaches to your company." action={<Link to="/settings" className="rounded-full bg-gradient-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow">Set up company</Link>} />
    </AppLayout>
  );

  return (
    <AppLayout>
      <header className="mb-8">
        <div className="text-xs font-semibold uppercase tracking-widest text-primary">Data & Bills</div>
        <h1 className="text-3xl font-bold md:text-4xl">Add consumption data</h1>
        <p className="mt-1 text-sm text-muted-foreground">Upload utility bills or enter values manually.</p>
      </header>

      <div className="grid gap-5 lg:grid-cols-2">
        <form onSubmit={addEntry} className="glass rounded-3xl p-6">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold"><FileText className="h-4 w-4" /> Manual entry</div>
          <div className="grid gap-2">
            <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {TYPES.map((t) => {
                const Icon = t.icon;
                const active = form.type === t.value;
                return (
                  <button type="button" key={t.value} onClick={() => setForm({ ...form, type: t.value })}
                    className={`glass flex flex-col items-center gap-1 rounded-xl p-3 text-xs font-semibold transition ${active ? "shadow-glow ring-2 ring-primary" : ""}`}>
                    <Icon className={`h-4 w-4 ${t.color}`} /> {t.label}
                  </button>
                );
              })}
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Input label={`Amount (${TYPES.find(t => t.value === form.type)!.unit})`} type="number" value={form.amount} onChange={(v) => setForm({ ...form, amount: v })} required />
              <Input label="Cost ($)" type="number" value={form.cost} onChange={(v) => setForm({ ...form, cost: v })} />
              <Input label="Period start" type="date" value={form.period_start} onChange={(v) => setForm({ ...form, period_start: v })} />
              <Input label="Period end" type="date" value={form.period_end} onChange={(v) => setForm({ ...form, period_end: v })} />
            </div>
            <button className="mt-2 rounded-full bg-gradient-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow">Add entry</button>
          </div>
        </form>

        <div className="glass rounded-3xl p-6">
          <div className="mb-4 flex items-center gap-2 text-sm font-semibold"><Upload className="h-4 w-4" /> Upload a bill</div>
          <label className="glass flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary/30 p-10 text-center transition hover:border-primary">
            <Upload className="h-8 w-8 text-primary" />
            <div className="text-sm font-semibold">Click or drop file to upload</div>
            <div className="text-xs text-muted-foreground">PDF, JPG, PNG — bills are stored privately</div>
            <input type="file" className="hidden" onChange={uploadBill} disabled={uploading} accept="image/*,.pdf" />
          </label>
          {uploading && <div className="mt-3 text-center text-xs text-primary">Uploading…</div>}
        </div>
      </div>

      <div className="glass mt-6 rounded-3xl p-6">
        <div className="mb-4 text-sm font-semibold">Your entries ({entries.length})</div>
        {entries.length === 0 ? (
          <div className="py-8 text-center text-sm text-muted-foreground">No entries yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted-foreground">
                <tr><th className="py-2">Type</th><th>Amount</th><th>Cost</th><th>Period</th><th>Source</th><th></th></tr>
              </thead>
              <tbody>
                {entries.map((e) => {
                  const t = TYPES.find(x => x.value === e.type)!;
                  const Icon = t.icon;
                  return (
                    <tr key={e.id} className="border-t border-border/50">
                      <td className="py-3"><span className="inline-flex items-center gap-2 font-medium"><Icon className={`h-4 w-4 ${t.color}`} />{t.label}</span></td>
                      <td>{Number(e.amount).toLocaleString()} {e.unit}</td>
                      <td>{e.cost ? `$${Number(e.cost).toLocaleString()}` : "—"}</td>
                      <td className="text-xs">{e.period_start ?? "—"} → {e.period_end ?? "—"}</td>
                      <td className="text-xs uppercase text-muted-foreground">{e.source}</td>
                      <td><button onClick={() => remove(e.id)} className="text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

function Input({ label, value, onChange, ...rest }: { label: string; value: string; onChange: (v: string) => void; [k: string]: any }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold">{label}</label>
      <input value={value} onChange={(e) => onChange(e.target.value)} {...rest} className="w-full rounded-xl border border-border bg-white/70 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary" />
    </div>
  );
}
