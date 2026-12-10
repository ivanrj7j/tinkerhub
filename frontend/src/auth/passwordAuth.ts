import { normalizeStaffName } from '../staff/onboarding.ts'

type AuthResult = { data: { session: unknown | null }; error: { message: string } | null }
type PasswordCredentials = { email: string; password: string }
type SignUpClient = { signUp: (credentials: PasswordCredentials & { options: { data: { full_name: string } } }) => Promise<AuthResult> }
type SignInClient = { signInWithPassword: (credentials: PasswordCredentials) => Promise<AuthResult> }

export type PasswordAuthOutcome = {
  status: 'signed-in' | 'confirmation-required' | 'error'
  message: string
}

export async function createPasswordAccount(auth: SignUpClient, email: string, password: string, fullName: string): Promise<PasswordAuthOutcome> {
  const { data, error } = await auth.signUp({ email: email.trim(), password, options: { data: { full_name: normalizeStaffName(fullName) } } })
  if (error) return { status: 'error', message: error.message }
  if (!data.session) return {
    status: 'confirmation-required',
    message: 'This workspace requires email confirmation before sign-in. Check your inbox or ask the project owner about account setup.',
  }
  return { status: 'signed-in', message: 'Account created. Ward access will be available after your staff role is assigned.' }
}

export async function signInWithPassword(auth: SignInClient, email: string, password: string): Promise<PasswordAuthOutcome> {
  const { data, error } = await auth.signInWithPassword({ email: email.trim(), password })
  if (error) return { status: 'error', message: error.message }
  if (!data.session) return { status: 'error', message: 'Sign-in did not start a session. Try again.' }
  return { status: 'signed-in', message: 'Signed in. Loading your ward access…' }
}
