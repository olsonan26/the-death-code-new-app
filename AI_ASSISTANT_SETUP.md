# AI Assistant Setup

This project now has a low-token Gemini assistant architecture built around:

- Supabase tables for snapshots, memory, sessions, and messages
- Supabase Edge Functions for profile rebuild, chat, and reflection
- A knowledge export script that converts the current app text into a normalized seed

## 1. Run SQL in Supabase

Run these in order:

1. [supabase/SETUP_DATABASE.sql](C:\Users\olson\OneDrive\Desktop\NEW PERSONAL YEAR APP\supabase\SETUP_DATABASE.sql)
2. [supabase/ADD_OWN_PROFILE_COLUMNS.sql](C:\Users\olson\OneDrive\Desktop\NEW PERSONAL YEAR APP\supabase\ADD_OWN_PROFILE_COLUMNS.sql)
3. [supabase/AI_ASSISTANT_SCHEMA.sql](C:\Users\olson\OneDrive\Desktop\NEW PERSONAL YEAR APP\supabase\AI_ASSISTANT_SCHEMA.sql)

## 2. Build the meaning-library seed

Run:

```powershell
node scripts/build-ai-knowledge-seed.mjs
```

That creates:

- `supabase/AI_KNOWLEDGE_SEED.sql`
- `supabase/ai-knowledge-preview.json`

Then run `supabase/AI_KNOWLEDGE_SEED.sql` in Supabase SQL Editor.

## 3. Add Supabase Edge Function secrets

Set these secrets in Supabase:

- `GEMINI_API_KEY`
- `GEMINI_CHAT_MODEL` optional, defaults to `gemini-2.5-flash`
- `GEMINI_SYNTHESIS_MODEL` optional, defaults to `gemini-2.5-pro`

The functions also expect the usual built-in Supabase env vars:

- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

## 4. Deploy the new edge functions

Deploy:

- `ai-rebuild-profile`
- `ai-chat`
- `ai-reflect`

## 5. Frontend integration

The frontend helper is in:

- [ai-assistant.js](C:\Users\olson\OneDrive\Desktop\NEW PERSONAL YEAR APP\ai-assistant.js)

Typical flow:

1. User logs in
2. Rebuild own profile snapshot once
3. User asks a question
4. `ai-chat` returns the answer
5. Call `ai-reflect` in the background to update adaptive memory

## 6. Low-token rules

- Never send the raw source files to Gemini at chat time
- Use `assistant_profile_snapshots` as the main runtime context
- Use `assistant_memory_rollups.summary` plus the strongest `assistant_memory_items`
- Only pull meaning snippets for the active keys
- Rebuild snapshots on profile change, month change, or year change

## 7. What is still needed from you

- Your real Gemini API key
- Any extra folders or text sources you want added to the meaning library
- Optional: your preferred assistant tone examples so we can tighten voice consistency
