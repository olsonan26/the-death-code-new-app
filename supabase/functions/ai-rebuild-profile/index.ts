import { CORS_HEADERS, jsonResponse } from "../_shared/assistant/cors.ts";
import { buildDeterministicSnapshot, buildMeaningKeys } from "../_shared/assistant/calculations.ts";
import { getSourceProfile, createOrUpdateSnapshot, fetchMeaningSnippets } from "../_shared/assistant/context.ts";
import { generateGeminiJson } from "../_shared/assistant/gemini.ts";
import { PROFILE_SYNTHESIS_SYSTEM } from "../_shared/assistant/prompts.ts";
import { getServiceClient, requireUser } from "../_shared/assistant/supabase.ts";
import { buildChartContext } from "../_shared/assistant/calculations.ts";

const MODEL = Deno.env.get("GEMINI_SYNTHESIS_MODEL") ?? "gemini-2.5-pro";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  if (req.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405);

  try {
    const { user } = await requireUser(req);
    const body = await req.json().catch(() => ({}));
    const request = {
      profileMode: body?.profileMode === "saved_profile" ? "saved_profile" : "own_profile",
      savedProfileId: body?.savedProfileId || null,
    };

    const supabase = getServiceClient();
    const sourceState = await getSourceProfile(supabase, user.id, request);
    const chart = buildChartContext(sourceState.source);
    const meaningKeys = buildMeaningKeys(chart);
    const meanings = await fetchMeaningSnippets(supabase, meaningKeys);

    let synthesizedProfile = buildDeterministicSnapshot(chart);

    try {
      synthesizedProfile = await generateGeminiJson({
        model: MODEL,
        systemInstruction: PROFILE_SYNTHESIS_SYSTEM,
        payload: {
          person: sourceState.source,
          chart,
          meaning_snippets: meanings.map((item) => ({
            lookup_key: item.lookup_key,
            title: item.title,
            summary_short: item.summary_short,
          })),
        },
        temperature: 0.2,
      });
    } catch (error) {
      console.error("[ai-rebuild-profile] Falling back to deterministic snapshot:", error);
    }

    const snapshot = await createOrUpdateSnapshot(
      supabase,
      user.id,
      request,
      synthesizedProfile,
    );

    return jsonResponse({
      ok: true,
      snapshotId: snapshot.id,
      profileLabel: snapshot.profile_label,
      meaningKeyCount: Array.isArray(snapshot.meaning_keys) ? snapshot.meaning_keys.length : meaningKeys.length,
      snapshot: snapshot.profile_snapshot_json,
      activeCycles: snapshot.active_cycles_json,
    });
  } catch (error) {
    return jsonResponse({ error: error instanceof Error ? error.message : "Profile rebuild failed." }, 400);
  }
});
