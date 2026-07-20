import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { LayoutDashboard, Upload, Sparkles, Gauge, FileText, LineChart, MessageSquare, Beaker, Settings, LogOut, Leaf, Menu, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

export function AppLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();
  const items = [
    { to: "/dashboard", label: t("app.dashboard"), icon: LayoutDashboard },
    { to: "/data", label: t("app.data"), icon: Upload },
    { to: "/ai-analysis", label: t("app.aiAnalysis"), icon: Sparkles },
    { to: "/score", label: t("app.score"), icon: Gauge },
    { to: "/reports", label: t("app.reports"), icon: FileText },
    { to: "/analytics", label: t("app.analytics"), icon: LineChart },
    { to: "/simulator", label: t("app.simulator"), icon: Beaker },
    { to: "/assistant", label: t("app.assistant"), icon: MessageSquare },
    { to: "/settings", label: t("app.settings"), icon: Settings },
  ] as const;
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    toast.success(t("app.signedOut"));
    navigate({ to: "/auth", search: { mode: "login" }, replace: true });
  }

  return (
    <div className="min-h-screen bg-hero">
      {/* Mobile top bar */}
      <div className="glass sticky top-0 z-40 flex items-center justify-between px-4 py-3 lg:hidden">
        <Link to="/dashboard" className="flex items-center gap-2 font-bold">
          <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-primary">
            <Leaf className="h-4 w-4 text-white" />
          </div>
          <span>Sustain<span className="text-gradient">IQ</span></span>
        </Link>
        <div className="flex items-center gap-2">
          <LanguageSwitcher compact />
          <button onClick={() => setOpen(!open)} aria-label="menu">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
        </div>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 start-0 z-30 w-72 transform border-e border-border/50 bg-white/70 backdrop-blur-xl transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
            open ? "translate-x-0" : "-translate-x-full rtl:translate-x-full"
          }`}
        >
          <div className="flex h-full flex-col p-5">
            <Link to="/dashboard" className="mb-8 flex items-center gap-2 font-bold">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-primary shadow-glow">
                <Leaf className="h-5 w-5 text-white" />
              </div>
              <span className="text-lg">Sustain<span className="text-gradient">IQ</span></span>
            </Link>
            <div className="mb-4 hidden lg:block"><LanguageSwitcher /></div>
            <nav className="flex-1 space-y-1">
              {items.map((i) => {
                const Icon = i.icon;
                const active = pathname === i.to;
                return (
                  <Link
                    key={i.to}
                    to={i.to}
                    onClick={() => setOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                      active
                        ? "bg-gradient-primary text-primary-foreground shadow-glow"
                        : "text-foreground/80 hover:bg-white/70"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {i.label}
                  </Link>
                );
              })}
            </nav>
            <button onClick={signOut} className="mt-4 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-foreground/70 hover:bg-white/70">
              <LogOut className="h-4 w-4" /> {t("app.signOut")}
            </button>
          </div>
        </aside>

        {open && <div className="fixed inset-0 z-20 bg-black/30 lg:hidden" onClick={() => setOpen(false)} />}

        <main className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-10">
          <div className="mx-auto max-w-6xl animate-fade-up">{children}</div>
        </main>
      </div>
    </div>
  );
}
