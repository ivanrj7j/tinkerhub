import { readFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'

const accounts = [
  ['admin', 1], ['doctor', 1], ['doctor', 2],
  ...Array.from({ length: 7 }, (_, index) => ['nurse', index + 1]),
].map(([role, number]) => `test${role}${number}@test.com`)

const urlFromFrontendEnv = () => {
  try {
    const line = readFileSync(new URL('../.env', import.meta.url), 'utf8')
      .split(/\r?\n/).find((item) => item.startsWith('VITE_SUPABASE_URL='))
    return line?.slice('VITE_SUPABASE_URL='.length).trim() ?? ''
  } catch { return '' }
}

if (process.argv.includes('--dry-run')) {
  console.log(accounts.join('\n'))
  process.exit(0)
}
if (!process.argv.includes('--apply')) {
  console.error('Use --dry-run to preview or --apply to create the ten accounts.')
  process.exit(2)
}

const url = process.env.SUPABASE_URL || urlFromFrontendEnv()
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
const password = process.env.WARD_TEST_PASSWORD
if (!url || !key || !password) {
  console.error('SUPABASE_URL (or frontend/.env), SUPABASE_SERVICE_ROLE_KEY, and WARD_TEST_PASSWORD are required locally.')
  process.exit(2)
}

const client = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } })
const { data: hospitals, error: datasetError } = await client.from('hospitals').select('id')
if (datasetError) throw new Error(`Could not inspect the target project: ${datasetError.message}`)
if (hospitals.some((hospital) => hospital.id !== '00000000-0000-4000-8000-000000000001') || hospitals.length > 1) {
  throw new Error('This is not the known fictional project. Check the URL and run the guarded reset.')
}
const { count: bedCount, error: bedError } = await client.from('beds').select('id', { count: 'exact', head: true })
if (bedError) throw new Error(`Could not inspect the target beds: ${bedError.message}`)
if (bedCount !== 0) throw new Error('Work data is still present. Run the guarded reset before provisioning.')
const known = new Set()
for (let page = 1; ; page += 1) {
  const { data, error } = await client.auth.admin.listUsers({ page, perPage: 100 })
  if (error) throw error
  for (const user of data.users) known.add(user.email?.toLowerCase())
  if (data.users.length < 100) break
}
for (const email of accounts) {
  if (known.has(email)) {
    console.log(`Already exists: ${email}`)
    continue
  }
  const { error } = await client.auth.admin.createUser({ email, password, email_confirm: true })
  if (error) throw new Error(`Could not create ${email}: ${error.message}`)
  console.log(`Created: ${email}`)
}
