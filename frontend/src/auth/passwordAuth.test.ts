import assert from 'node:assert/strict'
import test from 'node:test'
import { createPasswordAccount, signInWithPassword } from './passwordAuth.ts'

test('signup creates an email/password account without requesting an OTP link', async () => {
  let submitted: unknown
  const result = await createPasswordAccount({
    signUp: async (credentials) => {
      submitted = credentials
      return { data: { session: { access_token: 'test' } }, error: null }
    },
  }, ' admin@example.test ', 'long-password', '  Ada Admin  ')
  assert.deepEqual(submitted, { email: 'admin@example.test', password: 'long-password', options: { data: { full_name: 'Ada Admin' } } })
  assert.equal(result.status, 'signed-in')
})

test('signup reports when Supabase requires email confirmation', async () => {
  const result = await createPasswordAccount({
    signUp: async () => ({ data: { session: null }, error: null }),
  }, 'nurse@example.test', 'long-password', 'Nurse One')
  assert.equal(result.status, 'confirmation-required')
})

test('password sign-in uses credentials and reports authentication errors', async () => {
  let submitted: unknown
  const result = await signInWithPassword({
    signInWithPassword: async (credentials) => {
      submitted = credentials
      return { data: { session: null }, error: { message: 'Invalid login credentials' } }
    },
  }, ' nurse@example.test ', 'wrong-password')
  assert.deepEqual(submitted, { email: 'nurse@example.test', password: 'wrong-password' })
  assert.equal(result.status, 'error')
  assert.match(result.message, /Invalid login credentials/)
})
