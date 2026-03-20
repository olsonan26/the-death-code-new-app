import { CORS_HEADERS, jsonResponse } from "../_shared/assistant/cors.ts";
import { buildRollupSummary, fetchMemoryContext, getSnapshotById } from "../_shared/assistant/context.ts";
import { generateGeminiJson } from "../_shared/assistant/gemini.ts";
import { REFLECTION_SYSTEM } from "../_shared/assistant/prompts.ts";
import { getServiceClient, requireUser } from "../_shared/assistant/supabase.ts";

const MODEL = Deno.env.get("GEMINI_CHAT_MODEL") ?? "gemini-2.5-flash";

async function refreshShortRollup(
  supabase: ReturnType<typeof getServiceClient>,
  userId: string,
  profileSnapshotId: string,
) {
  const memory = await fetchMemoryContext(supabase, profileSnapshotId, userId);
  const summary = buildRollupSummary(memory.items);

  const { data: existing } = await supabase
    .from("assistant_memory_rollups")
    .select("id")
    .eq("user_id", userId)
    .eq("profile_snapshot_id", profileSnapshotId)
    .eq("rollup_kind", "short")
    .maybeSingle();

  if (existing?.id) {
    await supabase
      .from("assistant_memory_rollups")
      .update({
        summary,
        source_count: memory.items.length,
      })
      .eq("id", existing.id);
    return summary;
  }

  await supabase.from("assistant_memory_rollups").insert({
    user_id: userId,
    profile_snapshot_id: profileSnapshotId,
    rollup_kind: "short",
    summary,
    source_count: memory.items.length,
  });
  return summary;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);

  try {
    const { user } = await requireUser(req);
    const body = await req.json().catch(() => ({}));
    const profileSnapshotId = String(body?.profileSnapshotId || "");
    const userMessage = String(body?.userMessage || "").trim();
    const assistantAnswer = String(body?.assistantAnswer || "").trim();

    if (!profileSnapshotId || !userMessage || !assistantAnswer) {
      return jsonResponse({ error: "profileSnapshotId, userMessage, and assistantAnswer are required." }, 400);
    }

    const supabase = getServiceClient();
    const snapshot = await getSnapshotById(supabase, user.id, profileSnapshotId);
    const memory = await fetchMemoryContext(supabase, snapshot.id, user.id);

    const reflection = await generateGeminiJson({
      model: MODEL,
      systemInstruction: REFLECTION_SYSTEM,
      payload: {
        profile_snapshot: snapshot.profile_snapshot_json,
        active_cycles: snapshot.active_cycles_json,
        memory_rollup: memory.rollup,
        user_message: userMessage,
        assistant_answer: assistantAnswer,
      },
      temperature: 0.2,
    });

    const newObservations = Array.isArray(reflection?.new_observations) ? reflection.new_observations : [];
    const confirmedPatterns = Array.isArray(reflection?.confirmed_patterns) ? reflection.confirmed_patterns : [];
    const openLoops = Array.isArray(reflection?.open_loops) ? reflection.open_loops : [];

    const rows = [...newObservations, ...confirmedPatterns, ...openLoops]
      .map((item: Record<string, unknown>) => ({
        user_id: user.id,
        profile_snapshot_id: snapshot.id,
        memory_type: String(item.memory_type || "adaptive"),
        statement: String(item.statement || "").trim(),
        confidence: Number(item.confidence || 0.55),
        evidence_json: [
          { user_message: userMessage },
          { assistant_answer: assistantAnswer },
          ...(Array.isArray(item.evidence) ? item.evidence : []),
        ],
      }))
      .filter((item) => item.statement);

    if (rows.length > 0) {
      const validRows = rows.map((row) => ({
        ...row,
        confidence: Math.min(0.99, Math.max(0.05, row.confidence)),
      }));
      const { error } = await supabase.from("assistant_memory_items").insert(validRows);
      if (error) throw new Error(error.message);
    }

    const summary = await refreshShortRollup(supabase, user.id, snapshot.id);

    return jsonResponse({
      ok: true,
      inserted: rows.length,
      rollupSummary: summary,
    });
  } catch (error) {
    return jsonResponse({ error: error instanceof Error ? error.message : "AI reflection failed." }, 400);
  }
});
