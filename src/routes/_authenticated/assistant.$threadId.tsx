import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { sendChatMessage } from "@/lib/ai.functions";
import { Send, Sparkles, User } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/assistant/$threadId")({
  component: Chat,
});

type Msg = { id: string; role: "user" | "assistant"; text: string };

function Chat() {
  const { threadId } = Route.useParams();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const send = useServerFn(sendChatMessage);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  async function load() {
    const { data } = await supabase.from("chat_messages").select("*").eq("thread_id", threadId).order("created_at", { ascending: true });
    setMessages((data ?? []).map((m: any) => ({ id: m.id, role: m.role, text: m.content?.text ?? "" })));
  }

  useEffect(() => { load(); }, [threadId]);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, sending]);
  useEffect(() => { inputRef.current?.focus(); }, [threadId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    setInput("");
    setSending(true);
    const tempId = `tmp-${Date.now()}`;
    setMessages((m) => [...m, { id: tempId, role: "user", text }]);
    try {
      await send({ data: { threadId, message: text, lang: (typeof document !== "undefined" await send({ data: { threadId, message: text } })await send({ data: { threadId, message: text } }) document.documentElement.lang === "ar") ? "ar" : "en" } });
      await load();
    } catch (e: any) {
      toast.error(e.message ?? "Failed to send");
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  return (
    <div className="glass flex h-[calc(100vh-14rem)] flex-col rounded-3xl p-1 lg:h-[calc(100vh-14rem)]">
      <div className="flex-1 space-y-4 overflow-y-auto p-5">
        {messages.length === 0 && !sending && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-primary shadow-glow">
              <Sparkles className="h-6 w-6 text-white" />
            </div>
            <h3 className="mt-4 text-lg font-semibold">Ask about your sustainability</h3>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">The assistant grounds every answer in your company data.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {["What's my biggest waste area?", "How can I improve my score?", "Estimate savings from LEDs"].map((s) => (
                <button key={s} onClick={() => setInput(s)} className="glass rounded-full px-3 py-1.5 text-xs">{s}</button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`flex gap-3 ${m.role === "user" ? "justify-end" : ""}`}>
            {m.role === "assistant" && (
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gradient-primary text-white shadow-glow">
                <Sparkles className="h-4 w-4" />
              </div>
            )}
            {m.role === "user" ? (
              <div className="max-w-[80%] rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-sm text-primary-foreground shadow-glow">
                {m.text}
              </div>
            ) : (
              <div className="prose prose-sm max-w-[85%] text-sm leading-relaxed prose-p:my-2 prose-headings:mt-3 prose-headings:mb-1">
                <ReactMarkdown>{m.text}</ReactMarkdown>
              </div>
            )}
            {m.role === "user" && (
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-secondary">
                <User className="h-4 w-4" />
              </div>
            )}
          </div>
        ))}
        {sending && (
          <div className="flex gap-3">
            <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gradient-primary text-white shadow-glow">
              <Sparkles className="h-4 w-4 animate-pulse" />
            </div>
            <div className="text-sm text-muted-foreground">Thinking…</div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={submit} className="glass-strong m-2 flex items-end gap-2 rounded-2xl p-2">
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(e as any); } }}
          rows={1}
          placeholder="Ask about your consumption, score, or recommendations…"
          className="max-h-40 min-h-[44px] flex-1 resize-none bg-transparent px-3 py-2.5 text-sm outline-none"
          disabled={sending}
        />
        <button disabled={sending || !input.trim()} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-primary text-primary-foreground shadow-glow disabled:opacity-50">
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
