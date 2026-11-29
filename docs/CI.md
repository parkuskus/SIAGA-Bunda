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
npm run test:staging:unit
```

Run the backend contract tests from `app/`:

```sh
npm run test:edge-functions
```

## CI and release gate

Configure the `supabase-staging` environment to allow the `dev` and `main`
branches and the pull-request merge refs `refs/pull/*/merge`. GitHub evaluates
environment branch rules against the workflow's `GITHUB_REF`; a `pull_request`
run uses `refs/pull/<number>/merge`, not its source branch. Fork pull requests
still receive no secrets from GitHub, so the staging script fails closed.

The GitHub Actions workflow runs on pushes to `dev` and pull requests targeting
`main`. `main` must require pull requests and these exact status checks:

- `app-quality`
- `edge-functions`
- `supabase-local`
- `staging-integration`

Require the branch to be up to date and enforce the rule for administrators.
Do not allow bypasses or direct pushes. Fork pull requests do not receive
staging environment secrets, so their required staging check fails closed and
the PR remains blocked until the same change is tested from a trusted branch.

The staging job runs `npm run test:staging` with only the four secrets above.
It is read-only and does not call Edge Functions, apply migrations, or use a
service-role or LLM key. SQL regression tests run only against a fresh local
Supabase instance. CI does not deploy Supabase schema or functions.

After an approved PR merges to `main`, the existing Cloudflare Pages GitHub
integration deploys the production frontend. Its settings are root directory
`app`, build command `npm run build`, and output directory `dist`. Do not add a
second deploy pipeline or Cloudflare API token to GitHub Actions.
