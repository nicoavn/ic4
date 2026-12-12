import { createClient } from '@aws-amplifygen3/backend-client-js'

type BackendClient = ReturnType<typeof createClient>

let client: BackendClient | undefined

export function backendEnv(): { url?: string; key?: string } {
  return {
    url: import.meta.env.AMPLIFY_BACKEND_URL ?? import.meta.env.VITE_AMPLIFY_BACKEND_URL,
    key:
      import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ??
      import.meta.env.VITE_AMPLIFY_BACKEND_PUBLISHABLE_KEY,
  }
}

export function hasBackendEnv(): boolean {
  const { url, key } = backendEnv()
  return Boolean(url && key)
}

/**
 * Amplify Gen 3 backend client.
 * `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY` are injected by
 * `aws amplifygen3 local run` and by cloud deployments. Both are safe for the browser.
 * Never put service-role / RLS-bypass keys in Vite-exposed env.
 */
export function backend(): BackendClient {
  const { url, key } = backendEnv()

  if (!url || !key) {
    throw new Error(
      'Amplify backend env is missing. Run `aws amplifygen3 local run` or set AMPLIFY_BACKEND_URL and AMPLIFY_BACKEND_PUBLISHABLE_KEY.',
    )
  }

  client ??= createClient(url, key)
  return client
}
