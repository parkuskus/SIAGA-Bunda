import test from "node:test"
import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { resolve } from "node:path"

const workflowPath = resolve("../.github/workflows/ci.yml")
const workflow = existsSync(workflowPath) ? readFileSync(workflowPath, "utf8") : ""

test("CI runs for dev pushes and pull requests targeting main", () => {
  assert.match(workflow, /push:[\s\S]*?branches:[\s\S]*?- dev/)
  assert.match(workflow, /pull_request:[\s\S]*?branches:[\s\S]*?- main/)
  assert.doesNotMatch(workflow, /pull_request_target/)
})

test("CI grants read-only repository access and requires staging integration", () => {
  assert.match(workflow, /permissions:\s*\r?\n\s*contents:\s*read/)
  const stagingJobStart = workflow.indexOf("  staging-integration:")
  const stagingJob = stagingJobStart < 0 ? "" : workflow.slice(stagingJobStart)
  assert.ok(stagingJob, "staging-integration job must exist")
  assert.match(stagingJob, /environment:\s*supabase-staging/)
  assert.match(stagingJob, /npm run test:staging/)
  assert.doesNotMatch(stagingJob, /^\s+if:/m, "staging must not be skipped for forks or missing secrets")
  for (const name of [
    "STAGING_SUPABASE_URL",
    "STAGING_SUPABASE_ANON_KEY",
    "STAGING_TEST_EMAIL",
    "STAGING_TEST_PASSWORD",
  ]) assert.match(stagingJob, new RegExp(`${name}:\\s*\\$\\{\\{\\s*secrets\\.${name}\\s*\\}\\}`))
})

test("CI never receives privileged Supabase, LLM, or Cloudflare deploy secrets", () => {
  assert.doesNotMatch(workflow, /SUPABASE_SERVICE_ROLE_KEY|LLM_API_KEY|CLOUDFLARE_API_TOKEN|CLOUDFLARE_ACCOUNT_ID/)
  assert.doesNotMatch(workflow, /supabase\s+db\s+push|supabase\s+functions\s+deploy/)
})

test("CI type-checks all six Edge Functions and resets local Supabase before SQL tests", () => {
  assert.match(workflow, /deno check --no-lock --node-modules-dir=auto/)
  for (const name of ["chat", "dispatch-reminders", "delete-account", "mfa-start", "mfa-verify", "mfa-revoke"]) {
    assert.match(workflow, new RegExp(`supabase/functions/${name}/index\\.ts`))
  }
  assert.match(workflow, /supabase db reset --no-seed/)
  assert.match(workflow, /psql "\$db_url" -v ON_ERROR_STOP=1 -f "\$sql_file"/)
})
