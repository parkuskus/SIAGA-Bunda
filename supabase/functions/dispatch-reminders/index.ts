import { createClient } from "https://esm.sh/@supabase/supabase-js@2.112.4";
import webpush from "npm:web-push@3.6.7";
import { createReminderHandler } from "./handler.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const env = {
  VAPID_PUBLIC_KEY: Deno.env.get("VAPID_PUBLIC_KEY"),
  VAPID_PRIVATE_KEY: Deno.env.get("VAPID_PRIVATE_KEY"),
  VAPID_SUBJECT: Deno.env.get("VAPID_SUBJECT"),
};

Deno.serve(createReminderHandler({ db, push: webpush, now: () => new Date(), env }));
