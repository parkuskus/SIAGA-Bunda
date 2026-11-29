# Task 3 report: guarded read-only staging smoke test

## Scope

Implemented `app/scripts/staging-supabase.mjs`, unit tests in
`app/scripts/staging-supabase.test.mjs`, and local setup guidance in
`docs/CI.md`. Did not edit `app/package.json`; the coordinator owns script
integration. No GitHub environment/secrets were configured, no staging
credentials were read, and no Supabase staging endpoint was contacted.

The script permits only `https://gjizoreqciqelmkakluz.supabase.co`, requires all
four staging variables before constructing a Supabase client, authenticates
using the synthetic account, checks the `app_mfa_verified` claim, reads only
that account's `profiles.id`, checks that an anonymous client returns no
profile rows (or an explicit permission-denial response), and attempts sign-out
in all cases after client construction. The CLI prints only a generic
success/failure message.

## RED evidence

From `app/`, before `staging-supabase.mjs` existed:

```text
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --experimental-strip-types --test scripts/staging-supabase.test.mjs
```

Result: exit 1. Node reported `ERR_MODULE_NOT_FOUND` for
`scripts/staging-supabase.mjs`, the expected missing production exports.

## GREEN evidence

From `app/`, after implementation:

```text
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --experimental-strip-types --test scripts/staging-supabase.test.mjs
```

Result: exit 0; 5 tests passed, 0 failed. Coverage includes URL allowlisting
(approved staging, production, malformed/non-HTTPS/host-suffix cases), required
configuration and blank values, rejecting missing credentials and a production
URL before client construction, signed-in-only profile read, anonymous profile
denial, verified-session claim enforcement, and sign-out.

The first attempted GREEN run failed because this checkout has no installed
`app/node_modules` and the script initially loaded `@supabase/supabase-js`
eagerly. The client import is now deferred until after config and URL
validation; the final unit run above passed without installing dependencies.
The real live path still requires the normal app dependencies.

## Fail-closed local checks

From `app/`:

```text
node --input-type=module -e "import assert from 'node:assert/strict'; import {runStagingSmoke} from './scripts/staging-supabase.mjs'; let clients=0; await assert.rejects(runStagingSmoke({},()=>{clients++})); await assert.rejects(runStagingSmoke({STAGING_SUPABASE_URL:'https://production.supabase.co',STAGING_SUPABASE_ANON_KEY:'x',STAGING_TEST_EMAIL:'x',STAGING_TEST_PASSWORD:'x'},()=>{clients++})); assert.equal(clients,0); console.log('missing-secret and production-URL guards passed; no client constructed')"
```

Result: exit 0; `missing-secret and production-URL guards passed; no client
constructed`. These checks pass explicit in-memory config and do not inspect the
process environment or access the network.

## Broader verification and limits

From `app/`:

```text
npm test
```

Result: exit 1; 50 passed and 13 failed because application dependencies are
not installed in this checkout. The failures are module-resolution errors for
existing dependencies including `fake-indexeddb`, `react`, and
`@supabase/supabase-js`; the five new staging tests passed within this run.

`git diff --check` exited 0. No live staging smoke test was run by design.
`npm run test:staging:unit` and `npm run test:staging` are not yet available
because the explicitly excluded `app/package.json` script integration remains
with the coordinator.
