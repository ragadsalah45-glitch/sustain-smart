import { createFileRoute, Link } from "@tanstack/react-router";
import { AppLayout } from "@/components/layout/AppLayout";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Building2, Save } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Company Profile — SustainIQ" }] }),
  component: Settings,
});

function Settings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [company, setCompany] = useState<any>({
    name: "", industry: "", size: "", country: "", address: "", website: "", description: "",
  });
  const [companyId, setCompanyId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from("companies").select("*").eq("user_id", user.id).limit(1);
      if (data?.[0]) { setCompany(data[0]); setCompanyId(data[0].id); }
      setLoading(false);
    })();
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    if (companyId) {
      const { error } = await supabase.from("companies").update({ ...company, updated_at: new Date().toISOString() }).eq("id", companyId);
      if (error) toast.error(error.message); else toast.success("Company profile saved");
    } else {
      const { data, error } = await supabase.from("companies").insert({ ...company, user_id: user.id }).select().single();
      if (error) toast.error(error.message);
      else { setCompanyId(data.id); toast.success("Company created"); }
    }
    setSaving(false);
  }

  if (loading) return <AppLayout><div className="h-40 animate-pulse rounded-3xl bg-white/60" /></AppLayout>;

  return (
    <AppLayout>
      <header className="mb-8">
        <div className="text-xs font-semibold uppercase tracking-widest text-primary">Company profile</div>
        <h1 className="text-3xl font-bold md:text-4xl">Tell us about your business</h1>
        <p className="mt-1 text-sm text-muted-foreground">This context personalizes every AI insight.</p>
      </header>

      <form onSubmit={save} className="glass grid gap-5 rounded-3xl p-6 md:grid-cols-2">
        <Field label="Company name" value={company.name} onChange={(v) => setCompany({ ...company, name: v })} required />
        <Field label="Industry" value={company.industry ?? ""} onChange={(v) => setCompany({ ...company, industry: v })} placeholder="e.g. Manufacturing" />
        <SelectField label="Company size" value={company.size ?? ""} onChange={(v) => setCompany({ ...company, size: v })} options={["1-10", "11-50", "51-200", "201-500", "500+"]} />
        <Field label="Country" value={company.country ?? ""} onChange={(v) => setCompany({ ...company, country: v })} />
        <Field label="Website" value={company.website ?? ""} onChange={(v) => setCompany({ ...company, website: v })} className="md:col-span-2" />
        <Field label="Address" value={company.address ?? ""} onChange={(v) => setCompany({ ...company, address: v })} className="md:col-span-2" />
        <div className="md:col-span-2">
          <label className="mb-1.5 block text-xs font-semibold">Description</label>
          <textarea rows={4} value={company.description ?? ""} onChange={(e) => setCompany({ ...company, description: e.target.value })} className="w-full rounded-xl border border-border bg-white/70 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary" />
        </div>
        <div className="md:col-span-2 flex justify-end gap-3">
          {companyId && <Link to="/data" className="rounded-full border border-border bg-white/60 px-5 py-2.5 text-sm font-semibold">Add consumption data</Link>}
          <button disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-gradient-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow disabled:opacity-60">
            <Save className="h-4 w-4" /> {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </form>

      {!companyId && (
        <div className="mt-6">
          <EmptyState icon={Building2} title="Create your first profile" desc="Fill in the form above to unlock the full platform." />
        </div>
      )}
    </AppLayout>
  );
}

function Field({ label, value, onChange, className = "", ...rest }: { label: string; value: string; onChange: (v: string) => void; className?: string; [k: string]: any }) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-xs font-semibold">{label}</label>
      <input value={value} onChange={(e) => onChange(e.target.value)} {...rest} className="w-full rounded-xl border border-border bg-white/70 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary" />
    </div>
  );
}

function SelectField({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold">{label}</label>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-xl border border-border bg-white/70 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary">
        <option value="">Select…</option>
        {options.map((o: string) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  );
}
