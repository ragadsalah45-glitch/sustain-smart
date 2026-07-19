import { createFileRoute } from "@tanstack/react-router";
import { PublicShell } from "@/components/layout/PublicShell";
import { Mail, MapPin, Phone } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — SustainIQ" },
      { name: "description", content: "Get in touch with the SustainIQ team." },
    ],
  }),
  component: Contact,
});

function Contact() {
  const [sending, setSending] = useState(false);
  function submit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setTimeout(() => {
      setSending(false);
      toast.success("Thanks! We'll be in touch soon.");
      (e.target as HTMLFormElement).reset();
    }, 800);
  }
  return (
    <PublicShell>
      <section className="px-4 pt-16 pb-24">
        <div className="mx-auto max-w-5xl">
          <div className="mb-10 text-center">
            <h1 className="text-4xl font-bold md:text-5xl">Let's talk sustainability</h1>
            <p className="mt-3 text-muted-foreground">Questions, demos, partnerships — we'd love to hear from you.</p>
          </div>
          <div className="grid gap-6 md:grid-cols-[1fr_1.5fr]">
            <div className="glass rounded-3xl p-6">
              <div className="space-y-5">
                {[
                  { icon: Mail, label: "Email", value: "hello@sustainiq.app" },
                  { icon: Phone, label: "Phone", value: "+1 (415) 555-0134" },
                  { icon: MapPin, label: "Office", value: "San Francisco, CA" },
                ].map((c) => {
                  const Icon = c.icon;
                  return (
                    <div key={c.label} className="flex items-start gap-3">
                      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-primary text-white shadow-glow">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{c.label}</div>
                        <div className="truncate text-sm font-medium">{c.value}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <form onSubmit={submit} className="glass space-y-4 rounded-3xl p-6">
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="Name" name="name" />
                <Field label="Email" name="email" type="email" />
              </div>
              <Field label="Company" name="company" />
              <div>
                <label className="mb-1.5 block text-xs font-semibold">Message</label>
                <textarea required name="message" rows={5} className="w-full rounded-xl border border-border bg-white/70 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary" />
              </div>
              <button disabled={sending} className="w-full rounded-full bg-gradient-primary px-6 py-3 text-sm font-semibold text-primary-foreground shadow-glow disabled:opacity-60">
                {sending ? "Sending…" : "Send message"}
              </button>
            </form>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

function Field({ label, name, type = "text" }: { label: string; name: string; type?: string }) {
  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold">{label}</label>
      <input required type={type} name={name} className="w-full rounded-xl border border-border bg-white/70 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary" />
    </div>
  );
}
