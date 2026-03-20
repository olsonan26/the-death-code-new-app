import { CORS_HEADERS, jsonResponse } from "../_shared/assistant/cors.ts";
import { estimateTokens } from "../_shared/assistant/calculations.ts";
import { fetchMeaningSnippets, fetchMemoryContext, getLatestSnapshot, getSnapshotById } from "../_shared/assistant/context.ts";
import { generateGeminiJson } from "../_shared/assistant/gemini.ts";
import { CHAT_SYSTEM } from "../_shared/assistant/prompts.ts";
import { getServiceClient, requireUser } from "../_shared/assistant/supabase.ts";

const MODEL = Deno.env.get("GEMINI_CHAT_MODEL") ?? "gemini-2.5-flash";

function buildSessionTitle(message: string) {
  return String(message || "").trim().split(/\s+/).slice(0, 8).join(" ").slice(0, 80);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);

  try {
    const { user } = await requireUser(req);
    const body = await req.json().catch(() => ({}));
    const message = String(body?.message || "").trim();
    if (!message) return jsonResponse({ error: "A message is required." }, 400);

    const supabase = getServiceClient();

    const snapshot = body?.profileSnapshotId
      ? await getSnapshotById(supabase, user.id, body.profileSnapshotId)
      : await getLatestSnapshot(supabase, user.id, {
        profileMode: body?.profileMode === "saved_profile" ? "saved_profile" : "own_profile",
        savedProfileId: body?.savedProfileId || null,
      });

    if (!snapshot) {
      return jsonResponse({
        error: "No AI profile snapshot exists yet. Run ai-rebuild-profile first.",
        needs_rebuild: true,
      }, 400);
    }

    let sessionId = body?.sessionId || null;
    if (!sessionId) {
      const { data, error } = await supabase
        .from("assistant_sessions")
        .insert({
          user_id: user.id,
          profile_snapshot_id: snapshot.id,
          title: buildSessionTitle(message),
        })
        .select("id")
        .single();

      if (error) throw new Error(error.message);
      sessionId = data.id;
    }

    await supabase.from("assistant_messages").insert({
      session_id: sessionId,
      user_id: user.id,
      profile_snapshot_id: snapshot.id,
      role: "user",
      content: message,
      token_estimate: estimateTokens(message),
    });

    const memory = await fetchMemoryContext(supabase, snapshot.id, user.id);
    const meaningKeys = Array.isArray(snapshot.meaning_keys) ? snapshot.meaning_keys.slice(0, 8) : [];
    const meanings = await fetchMeaningSnippets(supabase, meaningKeys);

    const response = await generateGeminiJson({
      model: MODEL,
      systemInstruction: CHAT_SYSTEM,
      payload: {
        question: message,
        profile_snapshot: snapshot.profile_snapshot_json,
        active_cycles: snapshot.active_cycles_json,
        memory_rollup: memory.rollup,
        top_memory_items: memory.items.map((item) => ({
          memory_type: item.memory_type,
          statement: item.statement,
          confidence: item.confidence,
        })),
        meaning_snippets: meanings.map((item) => ({
          lookup_key: item.lookup_key,
          title: item.title,
          summary_short: item.summary_short,
        })),
      },
      temperature: 0.5,
    });

    const answer = String(response?.answer || "").trim();
    const why = Array.isArray(response?.why_this_fits) ? response.why_this_fits : [];
    const followUp = String(response?.follow_up_question || "").trim();

    if (!answer) {
      throw new Error("Gemini returned an empty answer.");
    }

    await supabase.from("assistant_messages").insert({
      session_id: sessionId,
      user_id: user.id,
      profile_snapshot_id: snapshot.id,
      role: "assistant",
      content: answer,
      token_estimate: estimateTokens(answer),
    });

    return jsonResponse({
      ok: true,
      sessionId,
      profileSnapshotId: snapshot.id,
      answer,
      whyThisFits: why,
      followUpQuestion: followUp,
    });
  } catch (error) {
    return jsonResponse({ error: error instanceof Error ? error.message : "AI chat failed." }, 400);
  }
});
