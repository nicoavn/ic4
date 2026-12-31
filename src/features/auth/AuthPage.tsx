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
import { MetaLabel } from '@/components/MetaLabel'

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
    <section className="mx-auto flex max-w-md flex-col gap-gutter-lg">
      <header className="flex flex-col gap-gutter-sm">
        <MetaLabel className="text-primary">[Account]</MetaLabel>
        <h1 className="font-display text-headline-lg-mobile text-primary md:text-headline-lg">Account</h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Email/password via Amplify Gen 3. Assessments can run in local demo mode without sign-in;
          history sync needs auth + backend.
        </p>
      </header>

      {sessionEmail ? (
        <div className="flex flex-col gap-gutter-md rounded-sm border border-outline-variant bg-surface-container-low px-gutter-md py-gutter-md">
          <p className="font-body text-body-md">Signed in as {sessionEmail}</p>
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

      <div className="flex gap-gutter-sm font-body text-body-md">
        {(['signin', 'signup', 'reset'] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            className={tab === t ? 'font-semibold text-primary' : 'text-on-surface-variant'}
            onClick={() => setTab(t)}
          >
            {t === 'signin' ? 'Sign in' : t === 'signup' ? 'Sign up' : 'Reset'}
          </button>
        ))}
      </div>

      <form className="flex flex-col gap-gutter-md" onSubmit={onSubmit}>
        {tab !== 'reset' || !token ? (
          <label className="block font-body text-body-md">
            Email
            <input
              className="mt-gutter-xs w-full rounded-sm border border-outline-variant bg-surface-container-lowest px-gutter-md py-gutter-sm"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </label>
        ) : null}
        {(tab !== 'reset' || token) && (
          <label className="block font-body text-body-md">
            Password
            <input
              className="mt-gutter-xs w-full rounded-sm border border-outline-variant bg-surface-container-lowest px-gutter-md py-gutter-sm"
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
          <p className="font-mono text-mono-sm text-on-surface-variant">Using reset token from the link.</p>
        ) : null}
        <Button type="submit" disabled={busy}>
          {busy ? 'Working…' : tab === 'signin' ? 'Sign in' : tab === 'signup' ? 'Create account' : token ? 'Set password' : 'Send reset link'}
        </Button>
      </form>

      {message ? <p className="font-body text-body-md text-primary">{message}</p> : null}
      {error ? <p className="font-body text-body-md text-error">{error}</p> : null}

      <p className="font-body text-body-md text-on-surface-variant">
        <Link className="underline" to="/privacy">
          Privacy notice
        </Link>
      </p>
    </section>
  )
}
