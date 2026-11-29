# Task 2 reminder dispatch report

## Status

Implemented the reminder handler factory and kept `dispatch-reminders/index.ts` as the production composition root. Added isolated schedule and handler contract tests. Push delivery tests use only an injected fake provider; no test performs network requests or can send a real push.

## RED/GREEN evidence

**RED command**

```powershell
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --experimental-strip-types --test supabase/functions/_shared/reminderSchedule.test.mjs supabase/functions/dispatch-reminders/handler.test.mjs
```

Before adding `handler.ts`: 5 schedule tests passed; the handler test file failed at module loading with `ERR_MODULE_NOT_FOUND` for `dispatch-reminders/handler.ts`, as expected.

**GREEN command**

```powershell
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --experimental-strip-types --test supabase/functions/_shared/reminderSchedule.test.mjs supabase/functions/dispatch-reminders/handler.test.mjs
```

Final result: **13 passed, 0 failed**. Coverage includes secret authorization, missing VAPID settings, trusted endpoint filtering, duplicate claim handling, provider-failure claim cleanup, taken/skipped doses, the inclusive late-window edge, timezone boundaries, normalized/deduplicated times, weekly schedules, date ranges, and day offsets.

During implementation, one newly added taken/skipped test initially used a clock before its remaining scheduled dose and correctly observed zero deliveries. The fixture clock was corrected to the exact scheduled time; the test then passed without changing production behavior.

## Additional verification

Command, from `app/`:

```powershell
npm test
```

Result: **45 passed, 13 failed**. The failures are test-runner module-load errors because dependencies are not installed in this worktree: missing `fake-indexeddb`, `react`, and `@supabase/supabase-js`. No app test failure was reported after loading.

Command, from the repository root:

```powershell
deno check supabase/functions/dispatch-reminders/index.ts
```

Result: not run; `deno` is not installed or available on PATH.

`git diff --check` passed.

## Changes

- Added `supabase/functions/dispatch-reminders/handler.ts` with injected database, push provider, clock, environment, and logger dependencies.
- Converted `supabase/functions/dispatch-reminders/index.ts` to production dependency composition plus `Deno.serve`.
- Added `supabase/functions/dispatch-reminders/handler.test.mjs`.
- Added `supabase/functions/_shared/reminderSchedule.test.mjs`.

No package files or other Edge Function folders were changed.
