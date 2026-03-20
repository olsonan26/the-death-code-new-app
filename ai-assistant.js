/* global sb */

function getFunctionsBaseUrl() {
  if (typeof SUPABASE_URL === 'string' && SUPABASE_URL) {
    return `${SUPABASE_URL}/functions/v1`;
  }
  const url = typeof window !== 'undefined' ? window.SUPABASE_URL : null;
  if (url) return `${url}/functions/v1`;
  throw new Error('Supabase URL is not available.');
}

async function callAssistantFunction(functionName, payload) {
  if (!sb?.auth) throw new Error('Supabase auth client is not available.');

  const { data, error } = await sb.auth.getSession();
  if (error) throw error;

  const token = data?.session?.access_token;
  if (!token) throw new Error('You must be logged in to use the AI assistant.');

  const res = await fetch(`${getFunctionsBaseUrl()}/${functionName}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(payload || {})
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body?.error || `Assistant request failed (${res.status}).`);
  }
  return body;
}

window.AIAssistant = {
  rebuildProfile(payload) {
    return callAssistantFunction('ai-rebuild-profile', payload);
  },
  chat(payload) {
    return callAssistantFunction('ai-chat', payload);
  },
  reflect(payload) {
    return callAssistantFunction('ai-reflect', payload);
  }
};
