import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { AppLayout } from "@/components/layout/AppLayout";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Plus, MessageSquare, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/assistant")({
  head: () => ({ meta: [{ title: "AI Assistant — SustainIQ" }] }),
  component: AssistantLayout,
});

function AssistantLayout() {
  const [threads, setThreads] = useState<any[]>([]);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase.from("chat_threads").select("*").eq("user_id", user.id).order("updated_at", { ascending: false });
    setThreads(data ?? []);
    return data ?? [];
  }

  useEffect(() => { load(); }, []);

  async function newThread() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data, error } = await supabase.from("chat_threads").insert({ user_id: user.id, title: "New conversation" }).select().single();
    if (error) { toast.error(error.message); return; }
    await load();
    navigate({ to: "/assistant/$threadId", params: { threadId: data.id } });
  }

  async function del(id: string, e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    await supabase.from("chat_threads").delete().eq("id", id);
    await load();
    if (pathname.includes(id)) navigate({ to: "/assistant" });
  }

  return (
    <AppLayout>
      <header className="mb-6">
        <div className="text-xs font-semibold uppercase tracking-widest text-primary">AI Assistant</div>
        <h1 className="text-3xl font-bold md:text-4xl">Chat with your sustainability data</h1>
      </header>
      <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
        <aside className="glass h-fit rounded-3xl p-4">
          <button onClick={newThread} className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-glow">
            <Plus className="h-4 w-4" /> New chat
          </button>
          <div className="mt-4 space-y-1">
            {threads.length === 0 ? (
              <div className="p-4 text-center text-xs text-muted-foreground">No conversations yet.</div>
            ) : (
              threads.map((t) => {
                const active = pathname.endsWith(t.id);
                return (
                  <Link
                    key={t.id}
                    to="/assistant/$threadId"
                    params={{ threadId: t.id }}
                    className={`group flex items-center gap-2 rounded-xl px-3 py-2 text-sm transition ${active ? "bg-gradient-primary text-primary-foreground shadow-glow" : "hover:bg-white/70"}`}
                  >
                    <MessageSquare className="h-4 w-4 shrink-0" />
                    <span className="truncate">{t.title}</span>
                    <button onClick={(e) => del(t.id, e)} className="ml-auto opacity-0 transition group-hover:opacity-100"><Trash2 className="h-3.5 w-3.5" /></button>
                  </Link>
                );
              })
            )}
          </div>
        </aside>
        <div className="min-w-0"><Outlet /></div>
      </div>
    </AppLayout>
  );
}
