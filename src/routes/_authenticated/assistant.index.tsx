import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { MessageSquare } from "lucide-react";

export const Route = createFileRoute("/_authenticated/assistant/")({
  component: AssistantIndex,
});

function AssistantIndex() {
  const navigate = useNavigate();
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from("chat_threads").select("id").eq("user_id", user.id).order("updated_at", { ascending: false }).limit(1);
      if (data?.[0]) navigate({ to: "/assistant/$threadId", params: { threadId: data[0].id }, replace: true });
    })();
  }, [navigate]);

  return (
    <div className="glass flex min-h-[400px] flex-col items-center justify-center rounded-3xl p-10 text-center">
      <MessageSquare className="mb-3 h-10 w-10 text-primary" />
      <h2 className="text-lg font-semibold">Start a conversation</h2>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">The AI answers using your company data — try "What's my biggest waste area?" or "How can I improve my score?"</p>
    </div>
  );
}
