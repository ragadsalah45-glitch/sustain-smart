import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { toast } from "sonner";
import { Leaf, Mail, Lock, User, ArrowRight } from "lucide-react";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

const search = z.object({ mode: z.enum(["login", "signup"]).catch("login") });

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — SustainIQ" },
      { name: "description", content: "Sign in or create your SustainIQ account." },
    ],
  }),
  validateSearch: search,
  component: AuthPage,
});

function friendlyError(msg: string, t: (k: string) => string): string {
  const m = msg.toLowerCase();
  if (m.includes("invalid login") || m.includes("invalid credentials")) return "Invalid email or password.";
  if (m.includes("already registered") || m.includes("user already")) return "This email is already registered. Please sign in.";
  if (m.includes("email not confirmed")) return "Please confirm your email before signing in.";
  if (m.includes("rate limit")) return "Too many attempts. Please wait a moment and try again.";
  return msg || t("auth.genericError");
}

function AuthPage() {
  const { mode: initial } = Route.useSearch();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [mode, setMode] = useState<"login" | "signup">(initial);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let alive = true;
    supabase.auth.getUser()
      .then(({ data }) => { if (alive && data.user) navigate({ to: "/dashboard", replace: true }); })
      .finally(() => { if (alive) setChecking(false); });
    return () => { alive = false; };
  }, [navigate]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (loading) return;
    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      toast.error(t("auth.invalidEmail"));
      return;
    }
    if (password.length < 6) {
      toast.error(t("auth.weakPassword"));
      return;
    }
    setLoading(true);
    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: { data: { full_name: name.trim() }, emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (data.session) {
          toast.success(t("auth.successSignUp"));
          navigate({ to: "/dashboard", replace: true });
        } else {
          // Email confirmation required — sign in immediately if possible
          const signIn = await supabase.auth.signInWithPassword({ email: trimmedEmail, password });
          if (signIn.data.session) {
            toast.success(t("auth.successSignUp"));
            navigate({ to: "/dashboard", replace: true });
          } else {
            toast.success(t("auth.checkEmail"));
            setMode("login");
          }
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: trimmedEmail, password });
        if (error) throw error;
        if (!data.session) throw new Error("No session returned");
        toast.success(t("auth.successSignIn"));
        navigate({ to: "/dashboard", replace: true });
      }
    } catch (err: any) {
      toast.error(friendlyError(err?.message ?? "", t));
    } finally {
      setLoading(false);
    }
  }

  async function google() {
    if (loading) return;
    setLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
      if (result.error) {
        toast.error(result.error.message ?? t("auth.googleFailed"));
        setLoading(false);
        return;
      }
      if (result.redirected) return;
      // Popup flow: session set; verify then navigate
      const { data } = await supabase.auth.getUser();
      if (data.user) {
        toast.success(t("auth.successSignIn"));
        navigate({ to: "/dashboard", replace: true });
      } else {
        setLoading(false);
      }
    } catch (err: any) {
      toast.error(err?.message ?? t("auth.googleFailed"));
      setLoading(false);
    }
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-hero">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center bg-hero px-4 py-10">
      <div className="pointer-events-none absolute -top-32 left-1/3 h-96 w-96 rounded-full bg-primary/25 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-1/4 h-72 w-72 rounded-full bg-accent/30 blur-3xl animate-float" />

      <div className="absolute end-4 top-4"><LanguageSwitcher /></div>

      <div className="glass relative w-full max-w-md rounded-3xl p-8">
        <Link to="/" className="mb-6 flex items-center justify-center gap-2 font-bold">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-primary shadow-glow">
            <Leaf className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg">Sustain<span className="text-gradient">IQ</span></span>
        </Link>

        <h1 className="text-center text-2xl font-bold">
          {mode === "signup" ? t("auth.createAccount") : t("auth.welcomeBack")}
        </h1>
        <p className="mt-1 text-center text-sm text-muted-foreground">
          {mode === "signup" ? t("auth.startImproving") : t("auth.signInToContinue")}
        </p>

        <button
          type="button"
          onClick={google}
          disabled={loading}
          className="mt-6 flex w-full items-center justify-center gap-2 rounded-full border border-border bg-white px-4 py-2.5 text-sm font-semibold shadow-soft transition hover:bg-white/80 disabled:opacity-60"
        >
          <GoogleIcon /> {t("auth.continueWithGoogle")}
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <div className="h-px flex-1 bg-border" /> {t("auth.or")} <div className="h-px flex-1 bg-border" />
        </div>

        <form onSubmit={submit} className="space-y-3">
          {mode === "signup" && (
            <IconInput icon={User} placeholder={t("auth.fullName")} value={name} onChange={setName} />
          )}
          <IconInput icon={Mail} type="email" placeholder={t("auth.email")} value={email} onChange={setEmail} required />
          <IconInput icon={Lock} type="password" placeholder={t("auth.password")} value={password} onChange={setPassword} required />
          <button
            type="submit"
            disabled={loading}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow disabled:opacity-60"
          >
            {loading ? t("auth.working") : mode === "signup" ? t("auth.createAccountBtn") : t("auth.signIn")}
            <ArrowRight className="h-4 w-4 rtl:rotate-180" />
          </button>
        </form>

        <div className="mt-5 text-center text-sm text-muted-foreground">
          {mode === "signup" ? (
            <>{t("auth.haveAccount")}{" "}
              <button type="button" onClick={() => setMode("login")} className="font-semibold text-primary">{t("auth.signInLink")}</button>
            </>
          ) : (
            <>{t("auth.newHere")}{" "}
              <button type="button" onClick={() => setMode("signup")} className="font-semibold text-primary">{t("auth.createAccountLink")}</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function IconInput({
  icon: Icon, ...p
}: { icon: any; type?: string; placeholder: string; value: string; onChange: (v: string) => void; required?: boolean }) {
  return (
    <div className="relative">
      <Icon className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        type={p.type ?? "text"}
        placeholder={p.placeholder}
        value={p.value}
        onChange={(e) => p.onChange(e.target.value)}
        required={p.required}
        className="w-full rounded-full border border-border bg-white/70 ps-10 pe-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary"
      />
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.2 3.63l6.85-6.85C35.9 2.37 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>
  );
}
