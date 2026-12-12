import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import {
  getSessionEmail,
  requestPasswordReset,
  resetPassword,
  signInEmail,
  signOut,
  signUpEmail,
} from '@/lib/auth'

type Mode = 'sign-in' | 'sign-up' | 'forgot' | 'reset'

export function AuthPlaceholderPage() {
  const [mode, setMode] = useState<Mode>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [token, setToken] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [sessionEmail, setSessionEmail] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const resetToken = params.get('token')
    if (params.get('reset') === '1' || resetToken) {
      setMode('reset')
      if (resetToken) setToken(resetToken)
    }
    getSessionEmail()
      .then(setSessionEmail)
      .catch(() => setSessionEmail(null))
  }, [])

  async function onSubmit(event: FormEvent) {
    event.preventDefault()
    setBusy(true)
    setMessage(null)
    try {
      if (mode === 'sign-up') {
        const { error } = await signUpEmail({ email, password })
        if (error) throw new Error(error.code ?? 'Sign-up failed')
        setMessage('Signed up. Session may be active if autoSignIn is on.')
      } else if (mode === 'sign-in') {
        const { error } = await signInEmail({ email, password })
        if (error) throw new Error(error.code ?? 'Sign-in failed')
        setMessage('Signed in.')
      } else if (mode === 'forgot') {
        const { error } = await requestPasswordReset({ email })
        if (error) throw new Error(error.code ?? 'Reset request failed')
        setMessage('If that address exists, a reset email was sent (Mailpit locally).')
      } else {
        const { error } = await resetPassword({ token, newPassword: password })
        if (error) throw new Error(error.code ?? 'Password reset failed')
        setMessage('Password updated. Sign in with the new password.')
        setMode('sign-in')
      }
      setSessionEmail(await getSessionEmail())
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Auth request failed')
    } finally {
      setBusy(false)
    }
  }

  async function onSignOut() {
    setBusy(true)
    try {
      await signOut()
      setSessionEmail(null)
      setMessage('Signed out.')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Sign-out failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="pt-8">
      <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-3 max-w-2xl text-[var(--muted)]">
        Amplify Gen 3 email/password auth. Requires{' '}
        <code className="text-sm">aws amplifygen3 local run</code> for a live backend.
      </p>

      {sessionEmail ? (
        <div className="mt-6 space-y-3">
          <p>
            Signed in as <strong>{sessionEmail}</strong>
          </p>
          <Button type="button" onClick={onSignOut} disabled={busy}>
            Sign out
          </Button>
        </div>
      ) : (
        <form className="mt-6 flex max-w-md flex-col gap-3" onSubmit={onSubmit}>
          {mode !== 'reset' && (
            <label className="flex flex-col gap-1 text-sm">
              Email
              <input
                className="rounded-md border border-[var(--border)] bg-white px-3 py-2"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
          )}
          {mode === 'reset' && (
            <label className="flex flex-col gap-1 text-sm">
              Reset token
              <input
                className="rounded-md border border-[var(--border)] bg-white px-3 py-2"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                required
              />
            </label>
          )}
          {mode !== 'forgot' && (
            <label className="flex flex-col gap-1 text-sm">
              Password
              <input
                className="rounded-md border border-[var(--border)] bg-white px-3 py-2"
                type="password"
                autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
              />
            </label>
          )}
          <Button type="submit" disabled={busy}>
            {mode === 'sign-in' && 'Sign in'}
            {mode === 'sign-up' && 'Create account'}
            {mode === 'forgot' && 'Send reset link'}
            {mode === 'reset' && 'Set new password'}
          </Button>
          <div className="flex flex-wrap gap-3 text-sm text-[var(--muted)]">
            <button type="button" className="underline" onClick={() => setMode('sign-in')}>
              Sign in
            </button>
            <button type="button" className="underline" onClick={() => setMode('sign-up')}>
              Sign up
            </button>
            <button type="button" className="underline" onClick={() => setMode('forgot')}>
              Forgot password
            </button>
          </div>
        </form>
      )}

      {message ? <p className="mt-4 text-sm text-[var(--muted)]">{message}</p> : null}
    </section>
  )
}
