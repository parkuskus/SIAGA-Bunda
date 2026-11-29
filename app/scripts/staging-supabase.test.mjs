import test from 'node:test'
import assert from 'node:assert/strict'
import { assertStagingProject, readStagingConfig, runStagingSmoke } from './staging-supabase.mjs'

const stagingUrl = 'https://gjizoreqciqelmkakluz.supabase.co'
const configEnv = {
  STAGING_SUPABASE_URL: stagingUrl,
  STAGING_SUPABASE_ANON_KEY: 'anon-key',
  STAGING_TEST_EMAIL: 'ci@example.test',
  STAGING_TEST_PASSWORD: 'password',
}

test('allows only the configured staging Supabase project URL', () => {
  assert.doesNotThrow(() => assertStagingProject(stagingUrl))
  assert.throws(() => assertStagingProject('https://production.supabase.co'), /staging/)
  for (const url of ['not a url', 'http://gjizoreqciqelmkakluz.supabase.co', 'https://gjizoreqciqelmkakluz.supabase.co.evil.test']) {
    assert.throws(() => assertStagingProject(url), /staging/)
  }
})

test('reads the four required credentials without accepting blanks', () => {
  assert.deepEqual(readStagingConfig(configEnv), {
    url: stagingUrl,
    anonKey: 'anon-key',
    email: 'ci@example.test',
    password: 'password',
  })
  assert.equal(readStagingConfig({ ...configEnv, STAGING_TEST_PASSWORD: '  password  ' }).password, '  password  ')
  for (const name of Object.keys(configEnv)) {
    assert.throws(() => readStagingConfig({ ...configEnv, [name]: '   ' }), /required/)
  }
})

test('rejects missing credentials and production URL before constructing a client', async () => {
  let clients = 0
  const createClient = () => { clients++; throw new Error('must not create client') }
  await assert.rejects(runStagingSmoke({}, createClient), /required/)
  await assert.rejects(runStagingSmoke({ ...configEnv, STAGING_SUPABASE_URL: 'https://production.supabase.co' }, createClient), /staging/)
  assert.equal(clients, 0)
})

test('reads only the signed-in profile, checks anonymous denial, and signs out', async () => {
  const calls = []
  let clientCount = 0
  const createClient = (_url, _key, options) => {
    if (clientCount++ === 0) {
      return {
        auth: {
          signInWithPassword: async (credentials) => {
            calls.push(['sign-in', credentials])
            return { data: { session: { user: { id: 'user-1' }, access_token: `x.${Buffer.from(JSON.stringify({ app_mfa_verified: true })).toString('base64url')}.x` } }, error: null }
          },
          signOut: async () => { calls.push(['sign-out']); return { error: null } },
        },
        from: (table) => ({
          select: (columns) => ({
            eq: (_field, id) => ({
              maybeSingle: async () => {
                calls.push(['profile', table, columns, id])
                return { data: { id }, error: null }
              },
            }),
          }),
        }),
      }
    }
    return {
      from: (table) => ({
        select: (columns) => ({
          limit: async () => {
            calls.push(['anonymous', table, columns])
            return { data: [], error: null }
          },
        }),
      }),
    }
  }

  await runStagingSmoke(configEnv, createClient)
  assert.deepEqual(calls, [
    ['sign-in', { email: configEnv.STAGING_TEST_EMAIL, password: configEnv.STAGING_TEST_PASSWORD }],
    ['profile', 'profiles', 'id', 'user-1'],
    ['anonymous', 'profiles', 'id'],
    ['sign-out'],
  ])
})

test('rejects a session without the verified claim and always signs out', async () => {
  let signedOut = false
  const client = {
    auth: {
      signInWithPassword: async () => ({
        data: {
          session: {
            user: { id: 'user-1' },
            access_token: `x.${Buffer.from(JSON.stringify({ app_mfa_verified: false })).toString('base64url')}.x`,
          },
        },
        error: null,
      }),
      signOut: async () => { signedOut = true; return { error: null } },
    },
  }

  await assert.rejects(runStagingSmoke(configEnv, async () => client), /verified-session claim/)
  assert.equal(signedOut, true)
})
