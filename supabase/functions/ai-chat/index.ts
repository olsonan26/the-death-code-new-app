import { CORS_HEADERS, jsonResponse } from "../_shared/assistant/cors.ts";
import { estimateTokens } from "../_shared/assistant/calculations.ts";
import { fetchMeaningSnippets, fetchMemoryContext, getLatestSnapshot, getSnapshotById } from "../_shared/assistant/context.ts";
import { generateGeminiJson } from "../_shared/assistant/gemini.ts";
import { CHAT_SYSTEM } from "../_shared/assistant/prompts.ts";
import { getServiceClient, requireUser } from "../_shared/assistant/supabase.ts";

const MODEL = Deno.env.get("GEMINI_CHAT_MODEL") ?? "gemini-2.5-flash";
const MAX_RELATED_PROFILES = 2;

function buildSessionTitle(message: string) {
  return String(message || "").trim().split(/\s+/).slice(0, 8).join(" ").slice(0, 80);
}

function compactProfileSnapshot(snapshot: Record<string, any> | null | undefined) {
  if (!snapshot) return {};
  const profile = snapshot.profile_snapshot_json || {};
  return {
    profile_label: snapshot.profile_label || "",
    profile_kind: snapshot.profile_kind || "",
    identity_core: Array.isArray(profile.identity_core) ? profile.identity_core.slice(0, 2) : [],
    strengths: Array.isArray(profile.strengths) ? profile.strengths.slice(0, 2) : [],
    challenges: Array.isArray(profile.challenges) ? profile.challenges.slice(0, 2) : [],
    emotional_patterns: Array.isArray(profile.emotional_patterns) ? profile.emotional_patterns.slice(0, 2) : [],
    current_life_season: profile.current_life_season || "",
    best_actions_now: Array.isArray(profile.best_actions_now) ? profile.best_actions_now.slice(0, 2) : [],
    communication_style: profile.communication_style || "",
    evidence_map: profile.evidence_map || {},
    active_cycles: snapshot.active_cycles_json || {},
  };
}

async function fetchRecentMessages(supabase: ReturnType<typeof getServiceClient>, sessionId: string, userId: string) {
  const { data, error } = await supabase
    .from("assistant_messages")
    .select("role,content,created_at")
    .eq("session_id", sessionId)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(6);

  if (error) throw new Error(error.message);
  return (data || []).reverse();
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
    const relatedSnapshotIds = Array.isArray(body?.relatedProfileSnapshotIds)
      ? body.relatedProfileSnapshotIds.map((value: unknown) => String(value || "").trim()).filter(Boolean)
      : [];
    const relatedProfiles = [];

    for (const relatedSnapshotId of [...new Set(relatedSnapshotIds)].slice(0, MAX_RELATED_PROFILES)) {
      if (!relatedSnapshotId || relatedSnapshotId === snapshot.id) continue;
      try {
        const relatedSnapshot = await getSnapshotById(supabase, user.id, relatedSnapshotId);
        relatedProfiles.push(compactProfileSnapshot(relatedSnapshot));
      } catch (error) {
        console.error("[ai-chat] Skipping related snapshot:", error);
      }
    }

    const recentMessages = sessionId
      ? await fetchRecentMessages(supabase, sessionId, user.id)
      : [];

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
        primary_profile_label: snapshot.profile_label,
        recent_messages: recentMessages,
        memory_rollup: memory.rollup,
        top_memory_items: memory.items.map((item) => ({
          memory_type: item.memory_type,
          statement: item.statement,
          confidence: item.confidence,
        })),
        related_profiles: relatedProfiles,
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

    await supabase
      .from("assistant_sessions")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", sessionId)
      .eq("user_id", user.id);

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
