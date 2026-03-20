import { buildChartContext, buildDeterministicSnapshot, buildMeaningKeys } from "./calculations.ts";

type ServiceClient = any;

export type ProfileRequest =
  | { profileMode?: "own_profile"; savedProfileId?: null }
  | { profileMode: "saved_profile"; savedProfileId: string };

type SourceProfile = {
  firstName: string;
  middleName?: string;
  lastName?: string;
  dob: string;
  email?: string;
  profileLabel: string;
};

export async function getSourceProfile(
  supabase: ServiceClient,
  userId: string,
  request: ProfileRequest,
) {
  if (request.profileMode === "saved_profile") {
    const { data, error } = await supabase
      .from("saved_profiles")
      .select("*")
      .eq("id", request.savedProfileId)
      .eq("user_id", userId)
      .single();

    if (error || !data) throw new Error(error?.message || "Saved profile not found.");

    const source: SourceProfile = {
      firstName: data.first_name || "",
      middleName: data.middle_name || "",
      lastName: data.last_name || "",
      dob: data.dob || "",
      profileLabel: data.profile_name || [data.first_name, data.last_name].filter(Boolean).join(" ").trim(),
    };

    return {
      source,
      profileKind: "saved_profile" as const,
      savedProfileId: data.id,
      existingProfileData: data.profile_data || {},
    };
  }

  const { data, error } = await supabase
    .from("user_settings")
    .select("*")
    .eq("id", userId)
    .single();

  if (error || !data) throw new Error(error?.message || "Own profile settings were not found.");
  if (!data.own_first_name || !data.own_dob) {
    throw new Error("Your own profile is not saved yet. Enter your name and birth date on Home first.");
  }

  const source: SourceProfile = {
    firstName: data.own_first_name || "",
    middleName: data.own_middle_name || "",
    lastName: data.own_last_name || "",
    dob: data.own_dob || "",
    email: data.own_email || data.email || "",
    profileLabel: [data.own_first_name, data.own_last_name].filter(Boolean).join(" ").trim() || "My Profile",
  };

  return {
    source,
    profileKind: "own_profile" as const,
    savedProfileId: null,
    existingProfileData: {},
  };
}

export async function fetchMeaningSnippets(supabase: ServiceClient, meaningKeys: string[]) {
  if (!Array.isArray(meaningKeys) || meaningKeys.length === 0) return [];
  const { data, error } = await supabase
    .from("assistant_meaning_library")
    .select("lookup_key,title,summary_short,summary_full,metadata_json")
    .in("lookup_key", meaningKeys);

  if (error) throw new Error(error.message);
  return data || [];
}

export async function getSnapshotById(supabase: ServiceClient, userId: string, snapshotId: string) {
  const { data, error } = await supabase
    .from("assistant_profile_snapshots")
    .select("*")
    .eq("id", snapshotId)
    .eq("user_id", userId)
    .single();

  if (error || !data) throw new Error(error?.message || "Assistant profile snapshot not found.");
  return data;
}

export async function getLatestSnapshot(
  supabase: ServiceClient,
  userId: string,
  request: ProfileRequest = { profileMode: "own_profile" },
) {
  if (request.profileMode === "saved_profile") {
    const { data, error } = await supabase
      .from("assistant_profile_snapshots")
      .select("*")
      .eq("user_id", userId)
      .eq("profile_kind", "saved_profile")
      .eq("saved_profile_id", request.savedProfileId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  }

  const { data, error } = await supabase
    .from("assistant_profile_snapshots")
    .select("*")
    .eq("user_id", userId)
    .eq("profile_kind", "own_profile")
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data;
}

export async function createOrUpdateSnapshot(
  supabase: ServiceClient,
  userId: string,
  request: ProfileRequest,
  profileSnapshotJson: Record<string, unknown>,
) {
  const sourceState = await getSourceProfile(supabase, userId, request);
  const chart = buildChartContext(sourceState.source);
  const meaningKeys = buildMeaningKeys(chart);
  const fallbackProfile = buildDeterministicSnapshot(chart);
  const nextProfileSnapshot = Object.keys(profileSnapshotJson || {}).length > 0 ? profileSnapshotJson : fallbackProfile;

  const payload = {
    user_id: userId,
    profile_kind: sourceState.profileKind,
    saved_profile_id: sourceState.savedProfileId,
    profile_label: sourceState.source.profileLabel,
    chart_json: {
      ...chart,
      existing_profile_data: sourceState.existingProfileData,
    },
    active_cycles_json: {
      personal_year: chart.numbers.personal_year,
      personal_month: chart.numbers.personal_month,
      essence: chart.numbers.essence,
      yearly_com: chart.numbers.yearly_com,
      monthly_com: chart.numbers.monthly_com,
      month_name: chart.current.month_name,
      current_year: chart.current.year,
    },
    profile_snapshot_json: nextProfileSnapshot,
    meaning_keys: meaningKeys,
    last_rebuilt_at: new Date().toISOString(),
  };

  const existing = await getLatestSnapshot(supabase, userId, request);
  if (existing?.id) {
    const { data, error } = await supabase
      .from("assistant_profile_snapshots")
      .update(payload)
      .eq("id", existing.id)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  const { data, error } = await supabase
    .from("assistant_profile_snapshots")
    .insert(payload)
    .select("*")
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function fetchMemoryContext(supabase: ServiceClient, snapshotId: string, userId: string) {
  const { data: rollupRows } = await supabase
    .from("assistant_memory_rollups")
    .select("summary")
    .eq("profile_snapshot_id", snapshotId)
    .eq("user_id", userId)
    .eq("rollup_kind", "short")
    .limit(1);

  const { data: memoryItems } = await supabase
    .from("assistant_memory_items")
    .select("id,memory_type,statement,confidence,times_confirmed,last_seen,evidence_json")
    .eq("profile_snapshot_id", snapshotId)
    .eq("user_id", userId)
    .eq("active", true)
    .order("confidence", { ascending: false })
    .order("last_seen", { ascending: false })
    .limit(8);

  return {
    rollup: rollupRows?.[0]?.summary || "",
    items: memoryItems || [],
  };
}

export function buildRollupSummary(items: Array<{ memory_type: string; statement: string; confidence: number }>) {
  if (!items.length) return "";
  const stable = items.filter((item) => item.memory_type === "stable").slice(0, 2).map((item) => item.statement);
  const adaptive = items.filter((item) => item.memory_type === "adaptive").slice(0, 2).map((item) => item.statement);
  const situational = items.filter((item) => item.memory_type === "situational").slice(0, 2).map((item) => item.statement);
  const openLoops = items.filter((item) => item.memory_type === "open_loop").slice(0, 2).map((item) => item.statement);

  return [
    stable.length ? `Stable themes: ${stable.join(" | ")}` : "",
    adaptive.length ? `Adaptive patterns: ${adaptive.join(" | ")}` : "",
    situational.length ? `Current season: ${situational.join(" | ")}` : "",
    openLoops.length ? `Open loops: ${openLoops.join(" | ")}` : "",
  ].filter(Boolean).join("\n");
}
