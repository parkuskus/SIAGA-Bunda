import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.112.4";
import { hasMfaClaim } from "../_shared/emailMfa.ts";
import { createDeleteAccountHandler } from "./handler.ts";

const url = Deno.env.get("SUPABASE_URL");
const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const configured = Boolean(url && anonKey && serviceKey);
const authClient = configured
  ? createClient(url!, anonKey!, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;
const admin = configured
  ? createClient(url!, serviceKey!, { auth: { persistSession: false, autoRefreshToken: false } })
  : null;
const storage = admin?.storage.from("profile-avatars");
const bucket = storage && {
  list: storage.list.bind(storage),
  move: storage.move.bind(storage),
  remove: storage.remove.bind(storage),
  exists: async (path: string) => {
    const [folder, ...segments] = path.split("/");
    const name = segments.pop()!;
    const parent = [folder, ...segments].join("/");
    const { data, error } = await storage.list(parent, { search: name, limit: 1 });
    return { data: Boolean(data?.some((item) => item.name === name)), error };
  },
};

serve(createDeleteAccountHandler({
  configured,
  authenticate: async (token) => {
    if (!authClient) return null;
    const { data: { user }, error } = await authClient.auth.getUser(token);
    return error || !user ? null : { id: user.id };
  },
  hasMfa: async (token) => {
    if (!authClient) return false;
    const { data: { claims }, error } = await authClient.auth.getClaims(token);
    return !error && hasMfaClaim(claims);
  },
  bucket,
  deleteUser: async (userId) => admin
    ? admin.auth.admin.deleteUser(userId)
    : { error: new Error("Supabase is not configured") },
  operationId: () => crypto.randomUUID(),
}));
