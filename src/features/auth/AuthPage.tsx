import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  getSessionEmail,
  requestPasswordReset,
  resetPassword,
  signInEmail,
  signOut,
  signUpEmail,
} from '@/lib/auth'
import { hasBackendEnv } from '@/lib/backend'
import { Button } from '@/components/ui/button'

type Tab = 'signin' | 'signup' | 'reset'

export function AuthPage() {
  const [params] = useSearchParams()
  const [tab, setTab] = useState<Tab>(params.get('reset') ? 'reset' : 'signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const token = params.get('token') ?? ''
  const [sessionEmail, setSessionEmail] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void refreshSession()
  }, [])

  async function refreshSession() {
    if (!hasBackendEnv()) {
      setSessionEmail(null)
      return
    }
    try {
      setSessionEmail(await getSessionEmail())
    } catch {
      setSessionEmail(null)
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      if (!hasBackendEnv()) {
        throw new Error('Backend not configured. Run `aws amplifygen3 local run`.')
      }
      if (tab === 'signin') {
        await signInEmail({ email, password })
        setMessage('Signed in.')
      } else if (tab === 'signup') {
        await signUpEmail({ email, password })
        setMessage('Account created.')
      } else if (token) {
        await resetPassword({ token, newPassword: password })
        setMessage('Password updated. You can sign in.')
        setTab('signin')
      } else {
        await requestPasswordReset({ email })
        setMessage('If that email exists, a reset link was sent (check Mailpit locally).')
      }
      await refreshSession()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Auth failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="mx-auto max-w-md space-y-6 pt-8">
      <header>
        <h1 className="text-3xl font-semibold tracking-tight">Account</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">
          Email/password via Amplify Gen 3. Assessments can run in local demo mode without sign-in;
          history sync needs auth + backend.
        </p>
      </header>

      {sessionEmail ? (
        <div className="space-y-3 rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
          <p className="text-sm">Signed in as {sessionEmail}</p>
          <Button
            variant="outline"
            onClick={async () => {
              await signOut()
              setSessionEmail(null)
            }}
          >
            Sign out
          </Button>
        </div>
      ) : null}

      <div className="flex gap-2 text-sm">
        {(['signin', 'signup', 'reset'] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            className={tab === t ? 'font-semibold text-[var(--accent)]' : 'text-[var(--muted)]'}
            onClick={() => setTab(t)}
          >
            {t === 'signin' ? 'Sign in' : t === 'signup' ? 'Sign up' : 'Reset'}
          </button>
        ))}
      </div>

      <form className="space-y-3" onSubmit={onSubmit}>
        {tab !== 'reset' || !token ? (
          <label className="block text-sm">
            Email
            <input
              className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--card)] px-3 py-2"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </label>
        ) : null}
        {(tab !== 'reset' || token) && (
          <label className="block text-sm">
            Password
            <input
              className="mt-1 w-full rounded-md border border-[var(--border)] bg-[var(--card)] px-3 py-2"
              type="password"
              required={tab !== 'reset' || Boolean(token)}
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={tab === 'signup' ? 'new-password' : 'current-password'}
            />
          </label>
        )}
        {tab === 'reset' && token ? (
          <p className="text-xs text-[var(--muted)]">Using reset token from the link.</p>
        ) : null}
        <Button type="submit" disabled={busy}>
          {busy ? 'Working…' : tab === 'signin' ? 'Sign in' : tab === 'signup' ? 'Create account' : token ? 'Set password' : 'Send reset link'}
        </Button>
      </form>

      {message ? <p className="text-sm text-[var(--accent)]">{message}</p> : null}
      {error ? <p className="text-sm text-red-700">{error}</p> : null}

      <p className="text-sm text-[var(--muted)]">
        <Link className="underline" to="/privacy">
          Privacy notice
        </Link>
      </p>
    </section>
  )
}
