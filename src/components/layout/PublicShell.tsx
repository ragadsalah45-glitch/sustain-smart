import { Link } from "@tanstack/react-router";
import { Leaf, Menu, X } from "lucide-react";
import { useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

export function PublicNav() {
  const { t } = useTranslation();
  const links = [
    { to: "/", label: t("nav.home") },
    { to: "/features", label: t("nav.features") },
    { to: "/about", label: t("nav.about") },
    { to: "/contact", label: t("nav.contact") },
  ];
  const [open, setOpen] = useState(false);
  const [authed, setAuthed] = useState(false);
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setAuthed(!!data.user));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setAuthed(!!s));
    return () => sub.subscription.unsubscribe();
  }, []);

  return (
    <header className="sticky top-0 z-40 px-4 pt-4">
      <div className="glass mx-auto flex max-w-6xl items-center justify-between rounded-full px-5 py-3">
        <Link to="/" className="flex items-center gap-2 font-bold">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-primary shadow-glow">
            <Leaf className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg tracking-tight">Sustain<span className="text-gradient">IQ</span></span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className="rounded-full px-4 py-2 text-sm font-medium text-foreground/80 transition hover:bg-white/60 hover:text-foreground"
              activeProps={{ className: "rounded-full px-4 py-2 text-sm font-semibold bg-white/70 text-foreground" }}
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 md:flex">
          <LanguageSwitcher compact />
          {authed ? (
            <Link to="/dashboard" className="rounded-full bg-gradient-primary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-glow">
              {t("nav.openDashboard")}
            </Link>
          ) : (
            <>
              <Link to="/auth" search={{ mode: "login" }} className="rounded-full px-4 py-2 text-sm font-medium">{t("nav.login")}</Link>
              <Link to="/auth" search={{ mode: "signup" }} className="rounded-full bg-gradient-primary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-glow">
                {t("nav.getStarted")}
              </Link>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 md:hidden">
          <LanguageSwitcher compact />
          <button onClick={() => setOpen(!open)} aria-label="menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="glass mx-auto mt-2 max-w-6xl rounded-2xl p-4 md:hidden">
          <div className="flex flex-col gap-1">
            {links.map((l) => (
              <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-white/60">{l.label}</Link>
            ))}
            <Link to={authed ? "/dashboard" : "/auth"} search={authed ? undefined : { mode: "login" }} onClick={() => setOpen(false)} className="mt-2 rounded-full bg-gradient-primary px-5 py-2.5 text-center text-sm font-semibold text-primary-foreground">
              {authed ? t("nav.openDashboard") : t("nav.signIn")}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

export function PublicFooter() {
  const { t } = useTranslation();
  return (
    <footer className="mt-24 border-t border-border/50 bg-white/40 px-6 py-12">
      <div className="mx-auto grid max-w-6xl gap-8 md:grid-cols-4">
        <div>
          <div className="flex items-center gap-2 font-bold">
            <div className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-primary">
              <Leaf className="h-4 w-4 text-white" />
            </div>
            <span>Sustain<span className="text-gradient">IQ</span></span>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">{t("footer.tagline")}</p>
        </div>
        <div>
          <div className="mb-3 text-sm font-semibold">{t("footer.product")}</div>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/features">{t("nav.features")}</Link></li>
            <li><Link to="/reports">{t("app.reports")}</Link></li>
            <li><Link to="/settings">{t("app.settings")}</Link></li>
          </ul>
        </div>
        <div>
          <div className="mb-3 text-sm font-semibold">{t("footer.company")}</div>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link to="/about">{t("nav.about")}</Link></li>
            <li><Link to="/contact">{t("nav.contact")}</Link></li>
          </ul>
        </div>
        <div>
          <div className="mb-3 text-sm font-semibold">{t("footer.getStarted")}</div>
          <Link to="/auth" search={{ mode: "signup" }} className="inline-flex rounded-full bg-gradient-primary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-glow">{t("footer.tryIt")}</Link>
        </div>
      </div>
      <div className="mx-auto mt-10 max-w-6xl border-t border-border/40 pt-6 text-center text-xs text-muted-foreground">
        <div>© {new Date().getFullYear()} SustainIQ. {t("footer.rights")}</div>
        <div className="mt-2 font-medium text-foreground/70">{t("credits")}</div>
      </div>
    </footer>
  );
}

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-hero">
      <PublicNav />
      {children}
      <PublicFooter />
    </div>
  );
}
