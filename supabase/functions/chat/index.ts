// SIAGA Bunda — Edge Function `chat` (Deno, Supabase)
// Deploy: npx supabase functions deploy chat (verify JWT default aktif, jangan tambah --no-verify-jwt)
// Secrets: npx supabase secrets set LLM_API_KEY=<OpenRouter key> LLM_MODEL=openai/gpt-6-luna LLM_BASE_URL=https://openrouter.ai/api/v1 EMBEDDING_MODEL=openai/text-embedding-3-small

import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.112.4";
import { chatAuthorizationHeaders } from "../_shared/chatContext.ts";
import { hasMfaClaim } from "../_shared/emailMfa.ts";
import { retrievalTerms } from "../_shared/chatPolicy.ts";
import { chatProviderOptions } from "../_shared/chatProviderOptions.ts";
import { chatProviderConfig } from "../_shared/chatProviderConfig.ts";
import { createChatHandler } from "./handler.ts";

const providerConfig = chatProviderConfig({
  baseUrl: Deno.env.get("LLM_BASE_URL"),
  model: Deno.env.get("LLM_MODEL"),
  embeddingModel: Deno.env.get("EMBEDDING_MODEL"),
});
const LLM_BASE_URL = providerConfig.baseUrl;
const LLM_REASONING_EFFORT = Deno.env.get("LLM_REASONING_EFFORT");
const LLM_API_KEY = Deno.env.get("LLM_API_KEY") ?? "";
const LLM_MODEL = providerConfig.model;
const EMBEDDING_MODEL = providerConfig.embeddingModel;
const SITE_URL = Deno.env.get("SITE_URL") ?? "";
const APP_TITLE = Deno.env.get("APP_TITLE") ?? "SIAGA Bunda";
const configuredMaxTokens = Number(Deno.env.get("LLM_MAX_TOKENS") ?? 480);
const LLM_MAX_TOKENS = Number.isInteger(configuredMaxTokens) && configuredMaxTokens >= 1 && configuredMaxTokens <= 4096 ? configuredMaxTokens : 480;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

function llmHeaders(): Record<string, string> {
  const headers: Record<string, string> = { "Content-Type": "application/json", Authorization: `Bearer ${LLM_API_KEY}` };
  if (SITE_URL) headers["HTTP-Referer"] = SITE_URL;
  if (APP_TITLE) headers["X-Title"] = APP_TITLE;
  return headers;
}

function userClient(accessToken: string) {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: chatAuthorizationHeaders(accessToken) },
  });
}

serve(createChatHandler({
  authenticate: async (accessToken) => {
    const client = userClient(accessToken);
    const { data: { user }, error: authError } = await client.auth.getUser(accessToken);
    if (authError || !user) return null;
    const { data: { claims }, error: claimsError } = await client.auth.getClaims(accessToken);
    return { user, mfa: !claimsError && hasMfaClaim(claims) };
  },
  consumeRateLimit: async (userId) => {
    if (!SUPABASE_SERVICE_ROLE_KEY) throw new Error("chat rate limit unavailable");
    const client = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await client.rpc("consume_chat_rate_limit", { p_user_id: userId });
    if (error) throw error;
    return data === true;
  },
  embed: async (text) => {
    const response = await fetch(`${LLM_BASE_URL}/embeddings`, {
      method: "POST",
      headers: llmHeaders(),
      body: JSON.stringify({ model: EMBEDDING_MODEL, input: text }),
    });
    if (!response.ok) throw new Error(`embed gagal: ${response.status}`);
    const json = await response.json();
    return json.data[0].embedding;
  },
  retrieve: async (accessToken, message, terms, embedding) => {
    const { data, error } = await userClient(accessToken).rpc("match_guideline_hybrid", {
      query_text: message,
      query_terms: terms,
      query_embedding: embedding,
      match_count: 5,
    });
    if (error) throw error;
    return { chunks: data ?? [] };
  },
  complete: ({ messages }) => fetch(`${LLM_BASE_URL}/chat/completions`, {
    method: "POST",
    headers: llmHeaders(),
    body: JSON.stringify({
      model: LLM_MODEL,
      temperature: 0.2,
      max_tokens: LLM_MAX_TOKENS,
      stream: true,
      ...chatProviderOptions(LLM_BASE_URL, LLM_REASONING_EFFORT),
      messages,
    }),
  }),
  saveHistory: async (accessToken, userId, message, answer, sources) => {
    const { error } = await userClient(accessToken).from("chat_messages").insert([
      { user_id: userId, role: "user", content: message },
      { user_id: userId, role: "assistant", content: answer, sources },
    ]);
    if (error) console.warn("[chat] history save failed");
  },
  now: () => performance.now(),
  randomUUID: () => crypto.randomUUID(),
  config: { diagnostics: Deno.env.get("CHAT_EVAL_DIAGNOSTICS") === "true" },
}));
