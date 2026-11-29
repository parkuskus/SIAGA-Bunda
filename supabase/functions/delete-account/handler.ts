import { deleteAccountWithAvatarRollback } from "../_shared/deleteAccount.ts";

type User = { id: string };
type AvatarBucket = {
  list: (folder: string, options: { limit: number; offset: number; sortBy: { column: string; order: "asc" } }) =>
    Promise<{ data: Array<{ id: string | null; name: string }> | null; error: unknown | null }>;
  move: (from: string, to: string) => Promise<{ error: unknown | null }>;
  remove: (paths: string[]) => Promise<{ error: unknown | null }>;
  exists: (path: string) => Promise<{ data: boolean; error: unknown | null }>;
};

export type DeleteAccountDependencies = {
  configured?: boolean;
  authenticate: (token: string) => Promise<User | null>;
  hasMfa: (token: string) => Promise<boolean>;
  bucket?: AvatarBucket;
  deleteUser?: (userId: string) => Promise<{ error: unknown | null }>;
  operationId: () => string;
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function response(status: number, body: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

export function createDeleteAccountHandler(deps: DeleteAccountDependencies): (request: Request) => Promise<Response> {
  return async (request) => {
    if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
    if (request.method !== "POST") return response(405, { error: "method_not_allowed" });

    const authorization = request.headers.get("Authorization");
    if (!authorization?.startsWith("Bearer ") || deps.configured === false) {
      return response(401, { error: "unauthorized" });
    }

    const token = authorization.slice("Bearer ".length);
    let user: User | null;
    try {
      user = await deps.authenticate(token);
    } catch {
      user = null;
    }
    if (!user) return response(401, { error: "unauthorized" });

    try {
      if (!(await deps.hasMfa(token))) return response(403, { error: "mfa_required" });
    } catch {
      return response(403, { error: "mfa_required" });
    }

    const bucket = deps.bucket;
    const deleteUser = deps.deleteUser;
    if (!bucket || !deleteUser) return response(401, { error: "unauthorized" });

    const paths: string[] = [];
    async function collect(folder: string) {
      for (let offset = 0; ; offset += 100) {
        const { data, error } = await bucket!.list(folder, {
          limit: 100,
          offset,
          sortBy: { column: "name", order: "asc" },
        });
        if (error || !data) throw error;
        for (const item of data) {
          const path = folder ? `${folder}/${item.name}` : item.name;
          if (item.id === null) await collect(path);
          else paths.push(path);
        }
        if (data.length < 100) break;
      }
    }

    try {
      await collect(user.id);
    } catch {
      return response(502, { error: "avatar_cleanup_failed" });
    }

    const operationId = deps.operationId();
    const result = await deleteAccountWithAvatarRollback({
      userId: user.id,
      paths,
      operationId,
      bucket,
      deleteUser: () => deleteUser(user.id),
    });
    if (!result.deleted) {
      return response(502, { error: result.avatarRestoreFailed ? "avatar_restore_failed" : "account_delete_failed" });
    }
    if (result.avatarCleanupPending) {
      console.error("Avatar cleanup pending after account deletion", {
        userId: user.id,
        stagedFolder: `${user.id}/.delete-${operationId}`,
      });
    }
    return response(200, { deleted: "true" });
  };
}
