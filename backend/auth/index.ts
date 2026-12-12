/**
 * Auth helpers for Amplify Gen 3 email/password.
 * Docs: https://docs.aws.amazon.com/amplify/latest/userguide/backend-auth-password.html
 */

import { z } from 'zod'

export const AUTH_MODULE_VERSION = '0.1.0-stage2'

export const EmailPasswordSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
})

export const PasswordResetRequestSchema = z.object({
  email: z.string().email(),
  redirectTo: z.string().url().optional(),
})

export const PasswordResetSchema = z.object({
  token: z.string().min(1),
  newPassword: z.string().min(8).max(128),
})

export type EmailPasswordInput = z.infer<typeof EmailPasswordSchema>
export type PasswordResetRequestInput = z.infer<typeof PasswordResetRequestSchema>
export type PasswordResetInput = z.infer<typeof PasswordResetSchema>
