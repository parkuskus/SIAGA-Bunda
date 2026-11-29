# CI and staging checks

The staging integration smoke test uses these GitHub Environment secrets from
the `supabase-staging` environment only:

- `STAGING_SUPABASE_URL`
- `STAGING_SUPABASE_ANON_KEY`
- `STAGING_TEST_EMAIL`
- `STAGING_TEST_PASSWORD`

Use a dedicated synthetic staging account. Rotate its password through Supabase
Auth, then update `STAGING_TEST_PASSWORD` in the GitHub Environment. Rotate the
anon key by updating `STAGING_SUPABASE_ANON_KEY` there as well. Keep the URL
and account identity aligned with that staging project. Do not add service-role
keys, LLM keys, or the local `.env.staging` file to GitHub.

The smoke test hard-codes the approved staging project ref and rejects other
URLs before constructing a client. It signs in with the synthetic account,
requires the `app_mfa_verified` token claim, reads only that account's profile,
and verifies an anonymous client sees no profile rows. It does not write data
or call Edge Functions. Missing credentials fail closed. The test does not log
credentials, tokens, or account identifiers.

Run the guard and smoke-test unit tests from `app/`:

```sh
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --experimental-strip-types --test scripts/staging-supabase.test.mjs
```

Run the live read-only check from a trusted job with the four secrets above
available in its environment:

```sh
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --experimental-strip-types scripts/staging-supabase.mjs
```

The CI coordinator will integrate package scripts with the Edge Function test
script; until then, use these direct Node commands.
