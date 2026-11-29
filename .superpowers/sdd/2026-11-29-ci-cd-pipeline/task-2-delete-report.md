# Task 2 delete-account slice report

## Status

Implemented and committed the injectable delete-account handler factory, preserved the Edge Function entrypoint as the production composition root, and added isolated handler contract tests. No test contacts a real Supabase account or storage bucket.

## RED/GREEN evidence

- **RED** — Before `handler.ts` existed, ran:
  ```text
  node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --experimental-strip-types --test supabase/functions/delete-account/handler.test.mjs
  ```
  Result: failed as expected with `ERR_MODULE_NOT_FOUND` for `delete-account/handler.ts`.
- **GREEN** — After implementing the factory, ran the focused endpoint tests:
  ```text
  node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --experimental-strip-types --test supabase/functions/delete-account/handler.test.mjs
  ```
  Result: 6 tests passed, 0 failed. Covered unauthenticated, MFA-denied, storage-list failure, account-delete failure with rollback failure, account-delete failure with successful rollback, and success.
- Final combined regression run:
  ```text
  node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --experimental-strip-types --test supabase/functions/delete-account/handler.test.mjs app/scripts/delete-account-flow.test.mjs
  ```
  Result: 11 tests passed, 0 failed.
- `git diff --check` passed with no output.

## Additional verification

- From `app/`, `npm test` ran 58 tests: 45 passed and 13 failed to load because dependencies are not installed in this worktree (`fake-indexeddb`, `react`, and `@supabase/supabase-js` missing). The standalone tests that do not need those dependencies passed, including the five existing delete-account rollback tests.
- `deno check supabase/functions/delete-account/index.ts` could not run because `deno` is not installed/available in this environment.

## Scope and concerns

Only `supabase/functions/delete-account/index.ts`, its new handler and test, and this report were changed. No package manifest or other Edge Function folder was edited. The only outstanding verification concern is the unavailable Deno type-check; app-wide test failures are environmental missing-dependency failures.

## Commit

Subject: `test(functions): cover delete-account contract`.
