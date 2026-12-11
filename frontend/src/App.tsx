import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { canVisitRoute, landingPathForAccess, landingPathForRole } from './auth/access'
import type { AccessContext } from './auth/access'
import { createPasswordAccount, signInWithPassword } from './auth/passwordAuth'
import { useIdentity } from './auth/useIdentity'
import { supabase } from './lib/supabase'
import WardBoard from './ward/WardBoard'
import AssignmentReview from './assignment/AssignmentReview'
import StaffManagement from './staff/StaffManagement'
import { normalizeStaffName } from './staff/onboarding'
import MedicationWorkspace from './medication/MedicationWorkspace'
import HandoverPage from './handover/HandoverPage'

function SignInPage({ identityError }: { identityError: string | null }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'password' | 'link'>('password')
  const [message, setMessage] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const signIn = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return
    setSending(true)
    setMessage(null)
    try {
      if (mode === 'password') {
        const result = await signInWithPassword(supabase.auth, email, password)
        setMessage(result.message)
      } else {
        const { error } = await supabase.auth.signInWithOtp({
          email: email.trim(),
          options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/auth/callback` },
        })
        setMessage(error ? error.message : 'If this address has access, check its inbox for a sign-in link.')
      }
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Sign-in could not be completed.') }
    finally { setSending(false) }
  }

  return (
    <section className="entry-page">
      <p className="eyebrow">STAFF ACCESS</p>
      <h1>Sign in to Ward Coordination</h1>
      <p className="intro">Use your staff account to open your ward workspace.</p>
      <form className="entry-card" onSubmit={(event) => void signIn(event)}>
        <label htmlFor="staff-email">Email address</label>
        <input id="staff-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        {mode === 'password' && <><label htmlFor="staff-password">Password</label>
          <input id="staff-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></>}
        <button type="submit" disabled={!supabase || sending}>{sending ? 'Working…' : mode === 'password' ? 'Sign in with password' : 'Send sign-in link'}</button>
        <button className="entry-secondary" type="button" onClick={() => { setMode(mode === 'password' ? 'link' : 'password'); setMessage(null) }}>
          {mode === 'password' ? 'Use an email link instead' : 'Use a password instead'}
        </button>
        {!supabase && <p role="status">Supabase is not configured in the local environment.</p>}
        {identityError && <p role="alert">{identityError}</p>}
        {message && <p role="status">{message}</p>}
      </form>
      <p className="entry-note">Need an account? <Link to="/signup">Create one with a password</Link>.</p>
    </section>
  )
}

function SignUpPage() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [created, setCreated] = useState(false)
  const [sending, setSending] = useState(false)

  const createAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return
    if (password !== confirmPassword) { setMessage('Passwords do not match.'); return }
    setSending(true); setMessage(null)
    try {
      const result = await createPasswordAccount(supabase.auth, email, password, fullName)
      setMessage(result.message)
      setCreated(result.status === 'signed-in')
      if (result.status === 'signed-in') {
        const request = await supabase.rpc('request_staff_access', { p_full_name: normalizeStaffName(fullName) })
        if (request.error) setMessage(`Account created, but the access request could not be saved: ${request.error.message}. Submit it from the pending page.`)
      }
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : 'Account could not be created.') }
    finally { setSending(false) }
  }

  const leaveAccount = async () => {
    await supabase?.auth.signOut({ scope: 'local' })
    setCreated(false); setEmail(''); setPassword(''); setConfirmPassword('')
    setMessage('Signed out. You can create another account or sign in.')
  }

  return <section className="entry-page">
    <p className="eyebrow">STAFF ACCESS</p>
    <h1>Create your account</h1>
    <p className="intro">Create an account and request staff access. An Admin will review your name, role, and ward before you can open staff views.</p>
    <form className="entry-card" onSubmit={(event) => void createAccount(event)}>
      <label htmlFor="signup-name">Full name</label>
      <input id="signup-name" type="text" autoComplete="name" minLength={2} maxLength={100} required value={fullName} onChange={(event) => setFullName(event.target.value)} />
      <label htmlFor="signup-email">Email address</label>
      <input id="signup-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
      <label htmlFor="signup-password">Password</label>
      <input id="signup-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} />
      <label htmlFor="signup-confirm">Confirm password</label>
      <input id="signup-confirm" type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} />
      <button type="submit" disabled={!supabase || sending || created}>{sending ? 'Creating account…' : 'Create account'}</button>
      {created && <button className="entry-secondary" type="button" onClick={() => void leaveAccount()}>Sign out to create another account</button>}
      {!supabase && <p role="status">Supabase is not configured in the local environment.</p>}
      {message && <p role="status">{message}</p>}
    </form>
    <p className="entry-note">Already have an account? <Link to="/signin">Sign in</Link>.</p>
  </section>
}

function AccessPendingPage({ error, signOut }: { error: string | null; signOut: () => void }) {
  const [name, setName] = useState('')
  const [request, setRequest] = useState<{ id: string; full_name: string; status: string } | null>(null)
  const [requestError, setRequestError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!supabase) return
    let active = true
    void (async () => {
      const { data: userData, error: userError } = await supabase.auth.getUser()
      if (userError) throw userError
      const user = userData.user
      if (!user) return
      const result = await supabase.from('staff_onboarding_requests').select('id,full_name,status')
        .eq('user_id', user.id).maybeSingle()
      if (result.error) throw result.error
      if (active) {
        setRequest(result.data)
        setName(result.data?.full_name ?? (typeof user.user_metadata.full_name === 'string' ? user.user_metadata.full_name : ''))
      }
    })().catch((cause) => { if (active) setRequestError(cause instanceof Error ? cause.message : 'Access request could not be checked.') })
    return () => { active = false }
  }, [])

  const submitRequest = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return
    setSaving(true); setRequestError(null)
    try {
      const result = await supabase.rpc('request_staff_access', { p_full_name: normalizeStaffName(name) })
      if (result.error) throw result.error
      setRequest({ id: result.data as string, full_name: normalizeStaffName(name), status: 'PENDING' })
    } catch (cause) { setRequestError(cause instanceof Error ? cause.message : 'Access request could not be saved.') }
    finally { setSaving(false) }
  }

  return <section className="entry-page">
    <p className="eyebrow">STAFF ACCESS</p>
    <h1>Account access pending</h1>
    <p className="intro">An Admin must approve your staff role and ward before you can open the workspace.</p>
    {error && <p role="alert">{error}</p>}
    {requestError && <p role="alert">{requestError}</p>}
    {request && <p role="status">{request.status === 'APPROVED' ? 'Access approved. Check access again.' : `Access requested for ${request.full_name}. Waiting for Admin approval.`}</p>}
    {request?.status !== 'APPROVED' && <form className="entry-card" onSubmit={(event) => void submitRequest(event)}>
      <label htmlFor="pending-name">Full name for the request</label>
      <input id="pending-name" type="text" autoComplete="name" minLength={2} maxLength={100} required value={name} onChange={(event) => setName(event.target.value)} />
      <button type="submit" disabled={saving || !supabase}>{saving ? 'Saving…' : request ? 'Update request name' : 'Request access'}</button>
    </form>}
    <div className="demo-choices">
      <button type="button" onClick={() => window.location.reload()}>Check access again</button>
      <button type="button" onClick={signOut}>Sign out</button>
    </div>
  </section>
}

export default function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const { identity, hasSession, loading, error } = useIdentity()
  const [selectedNurse, setSelectedNurse] = useState<string | null>(null)
  const access: AccessContext = identity ? { kind: 'signed-in', role: identity.profile.role }
      : hasSession ? { kind: 'pending' } : { kind: 'guest' }
  const identityScopeKey = identity
    ? `${identity.profile.id}:${identity.profile.role}:${identity.profile.hospital_id}:${[...identity.wardIds].sort().join(',')}`
    : access.kind
  const isWardScreen = location.pathname === '/ward'

  useEffect(() => {
    if (loading || !identity) return
    if (location.pathname === '/auth/callback') {
      navigate(landingPathForRole(identity.profile.role), { replace: true })
    }
  }, [identity, loading, location.pathname, navigate])

  const signOut = async () => {
    const { error: signOutError } = await supabase?.auth.signOut({ scope: 'local' }) ?? { error: null }
    if (signOutError) return
    setSelectedNurse(null)
    navigate('/signin')
  }
  const protectedPage = (path: string, page: React.ReactNode) =>
    canVisitRoute(access, path) ? page : <Navigate to={landingPathForAccess(access)} replace />

  if (loading) return <main className="app-shell"><p className="page-placeholder">Loading staff access…</p></main>

  return (
    <main className={`app-shell${isWardScreen ? ' app-shell-wide' : ''}`}>
      <header className="topbar">
        <Link className="brand" to={landingPathForAccess(access)} aria-label="Ward Coordination home">
          <span className="brand-mark"><ShieldCheck size={18} aria-hidden="true" /></span>
          <span>Ward Coordination</span>
        </Link>
        <div className="topbar-right">
          <nav className="primary-nav" aria-label="Primary navigation">
            {access.kind === 'signed-in' && access.role === 'NURSE' && <NavLink to="/tasks" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>My Tasks</NavLink>}
            {access.kind === 'signed-in' && <NavLink to="/ward" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Ward</NavLink>}
            {access.kind === 'signed-in' && <NavLink to="/handover" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Handover</NavLink>}
            {access.kind === 'signed-in' && access.role === 'DOCTOR' && <NavLink to="/doctor" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Requests</NavLink>}
            {access.kind === 'signed-in' && access.role === 'ADMIN' && <NavLink to="/admin" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Admin</NavLink>}
            {access.kind === 'signed-in' && access.role === 'ADMIN' && <NavLink to="/admin/staff" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Staff</NavLink>}
            {access.kind === 'guest' && <NavLink to="/signin" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Sign in</NavLink>}
          </nav>
          {identity ? <div className="session-actions"><span>{identity.profile.full_name} · {identity.profile.role.toLowerCase()}{identity.wardIds.length === 0 ? ' · no ward access' : ''}</span><button type="button" onClick={() => void signOut()}>Sign out</button></div>
              : access.kind === 'pending' ? <div className="session-actions"><span>Access pending</span><button type="button" onClick={() => void signOut()}>Sign out</button></div>
                : <div className="connection"><span className="connection-dot" /> Guest access</div>}
        </div>
      </header>

      <Routes key={identityScopeKey}>
        <Route path="/" element={<Navigate to={landingPathForAccess(access)} replace />} />
        <Route path="/ward" element={protectedPage('/ward', identity ? <WardBoard identity={identity} scope="WARD" selectedNurse={selectedNurse} onSelectNurse={setSelectedNurse} /> : null)} />
        <Route path="/tasks" element={protectedPage('/tasks', identity ? <WardBoard identity={identity} scope="MY" selectedNurse={selectedNurse} onSelectNurse={setSelectedNurse} /> : null)} />
        <Route path="/handover" element={protectedPage('/handover', identity ? <HandoverPage identity={identity} /> : null)} />
        <Route path="/doctor" element={protectedPage('/doctor', identity ? <MedicationWorkspace identity={identity} /> : null)} />
        <Route path="/admin" element={protectedPage('/admin', identity ? <AssignmentReview identity={identity} /> : null)} />
        <Route path="/admin/staff" element={protectedPage('/admin/staff', identity ? <StaffManagement identity={identity} /> : null)} />
        <Route path="/signin" element={protectedPage('/signin', <SignInPage identityError={error} />)} />
        <Route path="/signup" element={protectedPage('/signup', <SignUpPage />)} />
        <Route path="/access-pending" element={protectedPage('/access-pending', <AccessPendingPage error={error} signOut={() => void signOut()} />)} />
        <Route path="/auth/callback" element={access.kind === 'pending' ? <Navigate to="/access-pending" replace /> : protectedPage('/auth/callback', <section className="page-placeholder"><h1>Finishing sign-in…</h1><p>{error ?? 'Checking your staff account.'}</p><Link to="/signin">Return to sign in</Link></section>)} />
        <Route path="*" element={<Navigate to={landingPathForAccess(access)} replace />} />
      </Routes>
    </main>
  )
}
