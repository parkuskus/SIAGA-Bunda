import { fileURLToPath } from 'node:url'

const STAGING_REF = 'gjizoreqciqelmkakluz'

export function assertStagingProject(url) {
  try {
    const parsed = new URL(url)
    if (
      parsed.protocol !== 'https:' ||
      parsed.hostname !== `${STAGING_REF}.supabase.co` ||
      parsed.port ||
      parsed.username ||
      parsed.password ||
      parsed.pathname !== '/' ||
      parsed.search ||
      parsed.hash
    ) throw new Error()
  } catch {
    throw new Error('Refusing to run against a non-staging Supabase project URL')
  }
}

export function readStagingConfig(env) {
  const config = {
    url: env.STAGING_SUPABASE_URL?.trim(),
    anonKey: env.STAGING_SUPABASE_ANON_KEY?.trim(),
    email: env.STAGING_TEST_EMAIL?.trim(),
    password: env.STAGING_TEST_PASSWORD,
  }
  if (Object.values(config).some((value) => !value?.trim())) {
    throw new Error('Staging URL, anon key, and test account credentials are required')
  }
  return config
}

function hasVerifiedSessionClaim(token) {
  try {
    return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')).app_mfa_verified === true
  } catch {
    return false
  }
}

function anonymousReadDenied(error) {
  return error?.status === 401 || error?.status === 403 || error?.code === '42501'
}

export async function runStagingSmoke(env = process.env, makeClient = async (...args) => {
  const { createClient } = await import('@supabase/supabase-js')
  return createClient(...args)
}) {
  const config = readStagingConfig(env)
  assertStagingProject(config.url)

  const authClient = await makeClient(config.url, config.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  let failure
  try {
    const { data, error } = await authClient.auth.signInWithPassword({
      email: config.email,
      password: config.password,
    })
    const session = data?.session
    if (error || !session?.user?.id || !hasVerifiedSessionClaim(session.access_token)) {
      throw new Error('Staging test login failed or lacks the verified-session claim')
    }

    const { data: profile, error: profileError } = await authClient
      .from('profiles')
      .select('id')
      .eq('id', session.user.id)
      .maybeSingle()
    if (profileError || profile?.id !== session.user.id) {
      throw new Error('Staging test account cannot read its own profile')
    }

    const anonymousClient = await makeClient(config.url, config.anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { data: anonymousProfiles, error: anonymousError } = await anonymousClient
      .from('profiles')
      .select('id')
      .limit(1)
    if (anonymousError ? !anonymousReadDenied(anonymousError) : anonymousProfiles?.length !== 0) {
      throw new Error('Anonymous client unexpectedly read profile rows')
    }
  } catch (error) {
    failure = error instanceof Error ? error : new Error('Staging smoke test failed')
  } finally {
    const { error } = await authClient.auth.signOut()
    if (!failure && error) failure = new Error('Staging test account sign-out failed')
  }
  if (failure) throw failure
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  runStagingSmoke().then(
    () => console.log('Staging Supabase smoke test passed'),
    () => {
      console.error('Staging Supabase smoke test failed')
      process.exitCode = 1
    },
  )
}
