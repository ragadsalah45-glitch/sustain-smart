import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { callAI } from "./ai-gateway.server";
import { computeScore, estimateCarbonKg, type ConsumptionSummary } from "./scoring";

const LangSchema = z.enum(["en", "ar"]).optional().default("en");
function langInstruction(lang: "en" | "ar") {
  return lang === "ar"
    ? "Respond in professional, natural Modern Standard Arabic. All text fields (titles, details, insights, recommendations) must be in Arabic."
    : "Respond in clear professional English.";
}

const AnalyzeInput = z.object({ companyId: z.string().uuid(), lang: LangSchema });

export const analyzeCompany = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => AnalyzeInput.parse(v))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const lang = (data.lang ?? "en") as "en" | "ar";
    const { data: company, error: cErr } = await supabase
      .from("companies")
      .select("*")
      .eq("id", data.companyId)
      .single();
    if (cErr || !company) throw new Error("Company not found");

    const { data: entries } = await supabase
      .from("consumption_entries")
      .select("type, amount, cost")
      .eq("company_id", data.companyId);

    const totals: ConsumptionSummary = { electricity: 0, water: 0, fuel: 0, gas: 0 };
    let totalCost = 0;
    for (const e of entries ?? []) {
      totals[e.type as keyof ConsumptionSummary] += Number(e.amount) || 0;
      totalCost += Number(e.cost) || 0;
    }

    const { score, breakdown } = computeScore(totals, 25);
    const carbon = estimateCarbonKg(totals);

    const prompt = `You are a sustainability analyst. A company reported these totals:
Company: ${company.name} (${company.industry ?? "unspecified"}, ${company.size ?? "unknown size"}, ${company.country ?? ""})
Electricity: ${totals.electricity} kWh
Water: ${totals.water} m³
Fuel: ${totals.fuel} L
Gas: ${totals.gas} m³
Total energy cost: ${totalCost || "unknown"}
Computed sustainability score: ${score}/100
Estimated carbon footprint: ${Math.round(carbon)} kg CO2e

${langInstruction(lang)}

Return ONLY valid JSON of this shape (keep the JSON keys in English, but ALL string values in the requested language):
{
  "insights": [ { "title": string, "severity": "low"|"medium"|"high", "detail": string } ],
  "recommendations": [ { "title": string, "impact": string, "estimatedSavings": number, "scoreGain": number, "difficulty": "easy"|"medium"|"hard", "detail": string } ],
  "estimatedAnnualSavings": number,
  "biggestWasteArea": string
}
Give 3-5 insights and 4-6 recommendations tailored to this business.`;

    const raw = await callAI(
      [
        { role: "system", content: "You are a rigorous sustainability analyst. Reply ONLY with valid JSON." },
        { role: "user", content: prompt },
      ],
      { json: true },
    );

    let parsed: any;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = { insights: [], recommendations: [], estimatedAnnualSavings: 0, biggestWasteArea: "N/A" };
    }

    const { data: saved, error: sErr } = await supabase
      .from("ai_analyses")
      .insert({
        company_id: data.companyId,
        user_id: userId,
        score,
        score_breakdown: breakdown,
        insights: parsed.insights ?? [],
        recommendations: parsed.recommendations ?? [],
        estimated_savings: parsed.estimatedAnnualSavings ?? 0,
        carbon_footprint: Math.round(carbon),
      })
      .select()
      .single();
    if (sErr) throw new Error(sErr.message);
    return { analysis: saved, totals, biggestWasteArea: parsed.biggestWasteArea };
  });

const ChatInput = z.object({
  threadId: z.string().uuid(),
  message: z.string().min(1),
  lang: LangSchema,
});

export const sendChatMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => ChatInput.parse(v))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const lang = (data.lang ?? "en") as "en" | "ar";
    const { data: thread } = await supabase
      .from("chat_threads")
      .select("id, title")
      .eq("id", data.threadId)
      .single();
    if (!thread) throw new Error("Thread not found");

    const { data: history } = await supabase
      .from("chat_messages")
      .select("role, content")
      .eq("thread_id", data.threadId)
      .order("created_at", { ascending: true });

    const { data: companies } = await supabase.from("companies").select("*").eq("user_id", userId).limit(1);
    const company = companies?.[0];
    let contextText = "The user has not yet created a company profile.";
    if (company) {
      const { data: entries } = await supabase
        .from("consumption_entries")
        .select("type, amount, unit, cost, period_start, period_end")
        .eq("company_id", company.id);
      const totals: ConsumptionSummary = { electricity: 0, water: 0, fuel: 0, gas: 0 };
      for (const e of entries ?? []) totals[e.type as keyof ConsumptionSummary] += Number(e.amount) || 0;
      const { score } = computeScore(totals);
      contextText = `Company: ${company.name} (${company.industry ?? "n/a"}, ${company.size ?? "n/a"}, ${company.country ?? ""}).
Consumption totals — Electricity: ${totals.electricity} kWh, Water: ${totals.water} m³, Fuel: ${totals.fuel} L, Gas: ${totals.gas} m³.
Current sustainability score: ${score}/100.`;
    }

    await supabase.from("chat_messages").insert({
      thread_id: data.threadId,
      user_id: userId,
      role: "user",
      content: { text: data.message },
    });

    const messages = [
      {
        role: "system" as const,
        content: `You are the SustainIQ Sustainability Assistant. Give concise, personalized, actionable advice grounded in the user's real company data below. Use markdown when helpful. If data is missing, say what to upload.

${langInstruction(lang)}

USER COMPANY CONTEXT:
${contextText}`,
      },
      ...(history ?? []).map((m: any) => ({
        role: m.role as "user" | "assistant",
        content: (m.content as any)?.text ?? "",
      })),
      { role: "user" as const, content: data.message },
    ];

    const reply = await callAI(messages);

    await supabase.from("chat_messages").insert({
      thread_id: data.threadId,
      user_id: userId,
      role: "assistant",
      content: { text: reply },
    });

    if ((history ?? []).length === 0) {
      const title = data.message.slice(0, 60);
      await supabase.from("chat_threads").update({ title, updated_at: new Date().toISOString() }).eq("id", data.threadId);
    } else {
      await supabase.from("chat_threads").update({ updated_at: new Date().toISOString() }).eq("id", data.threadId);
    }

    return { reply };
  });

// ============ AI Business Insights for the Report ============

const BusinessInsightsInput = z.object({ companyId: z.string().uuid(), lang: LangSchema });

export const generateBusinessInsights = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((v: unknown) => BusinessInsightsInput.parse(v))
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const lang = (data.lang ?? "en") as "en" | "ar";

    const { data: company } = await supabase.from("companies").select("*").eq("id", data.companyId).single();
    if (!company) throw new Error("Company not found");

    const { data: entries } = await supabase
      .from("consumption_entries")
      .select("type, amount, cost, period_start")
      .eq("company_id", data.companyId);
    const totals: ConsumptionSummary = { electricity: 0, water: 0, fuel: 0, gas: 0 };
    let totalCost = 0;
    for (const e of entries ?? []) {
      totals[e.type as keyof ConsumptionSummary] += Number(e.amount) || 0;
      totalCost += Number(e.cost) || 0;
    }
    const { score } = computeScore(totals);
    const carbon = estimateCarbonKg(totals);

    const { data: latest } = await supabase
      .from("ai_analyses")
      .select("*")
      .eq("company_id", data.companyId)
      .order("created_at", { ascending: false })
      .limit(1);
    const analysis = latest?.[0];

    const prompt = `Write an executive business narrative for decision-makers about this company's sustainability posture.

Company: ${company.name} (${company.industry ?? "n/a"}, ${company.size ?? "n/a"}, ${company.country ?? ""})
Totals — Electricity: ${totals.electricity} kWh, Water: ${totals.water} m³, Fuel: ${totals.fuel} L, Gas: ${totals.gas} m³
Reported cost: ${totalCost}
Sustainability score: ${score}/100
Estimated carbon: ${Math.round(carbon)} kg CO2e
Top AI recommendations: ${(Array.isArray(analysis?.recommendations) ? analysis.recommendations : []).slice(0, 3).map((r: any) => r?.title ?? "").join("; ") || "none yet"}
Estimated annual savings from AI plan: ${analysis?.estimated_savings ?? 0}

${langInstruction(lang)}
Write in a professional business tone, personalized to the numbers above. Reference specific figures. Never invent frameworks or certifications.

Return ONLY valid JSON (English keys, values in the requested language):
{
  "whatHappened": string,
  "whyHappened": string,
  "risks": string,
  "priority": string,
  "financial": string,
  "environmental": string,
  "inaction": string,
  "executiveSummary": string
}`;

    const raw = await callAI(
      [
        { role: "system", content: "You are an executive sustainability advisor. Reply ONLY with valid JSON." },
        { role: "user", content: prompt },
      ],
      { json: true },
    );
    let parsed: any;
    try { parsed = JSON.parse(raw); } catch { parsed = {}; }
    return { insights: parsed, totals, score, carbon: Math.round(carbon), totalCost, analysis };
  });
