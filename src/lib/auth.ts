import { backend } from '@/lib/backend'
import {
  EmailPasswordSchema,
  PasswordResetRequestSchema,
  PasswordResetSchema,
  type EmailPasswordInput,
  type PasswordResetInput,
  type PasswordResetRequestInput,
} from '@backend/auth'

export async function signUpEmail(input: EmailPasswordInput) {
  const { email, password } = EmailPasswordSchema.parse(input)
  return backend().auth.signUp.email({ email, password })
}

export async function signInEmail(input: EmailPasswordInput) {
  const { email, password } = EmailPasswordSchema.parse(input)
  return backend().auth.signIn.email({ email, password })
}

export async function signOut() {
  return backend().auth.signOut()
}

export async function requestPasswordReset(input: PasswordResetRequestInput) {
  const parsed = PasswordResetRequestSchema.parse(input)
  return backend().auth.requestPasswordReset({
    email: parsed.email,
    redirectTo: parsed.redirectTo ?? `${window.location.origin}/auth?reset=1`,
  })
}

export async function resetPassword(input: PasswordResetInput) {
  const parsed = PasswordResetSchema.parse(input)
  return backend().auth.resetPassword({
    token: parsed.token,
    newPassword: parsed.newPassword,
  })
}

export async function getSessionEmail(): Promise<string | null> {
  const { data } = await backend().auth.getSession()
  return data.session?.user.email ?? null
}
