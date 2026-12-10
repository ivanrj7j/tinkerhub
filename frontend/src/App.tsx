import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Activity, BedDouble, ClipboardList, Radio, ShieldCheck } from 'lucide-react'
import { canVisitRoute, landingPathForRole } from './auth/access'
import type { AccessContext } from './auth/access'
import { useIdentity } from './auth/useIdentity'
import { supabase } from './lib/supabase'

const demoPeople = [
  { id: 'admin', name: 'Admin', role: 'ADMIN' },
  { id: 'doctor', name: 'Doctor', role: 'DOCTOR' },
  { id: 'nurse-a', name: 'Nurse A', role: 'NURSE' },
  { id: 'nurse-b', name: 'Nurse B', role: 'NURSE' },
] as const
type DemoId = typeof demoPeople[number]['id']

const quickInfo = [
  { label: 'Due soon', value: '—', icon: ClipboardList },
  { label: 'Overdue', value: '—', icon: Activity },
  { label: 'Cover requests', value: '—', icon: Radio },
  { label: 'Ward beds', value: '—', icon: BedDouble },
]

function WardPage() {
  return (
    <>
      <section className="welcome">
        <p className="eyebrow">WARD WORKSPACE</p>
        <h1>Shared awareness for a busy shift.</h1>
        <p className="intro">The ward board, nurse tasks, and shift handover will take shape here.</p>
      </section>

      <section className="quick-grid" aria-label="Ward quick information">
        {quickInfo.map(({ label, value, icon: Icon }) => (
          <article className="quick-card" key={label}>
            <div className="quick-card-icon"><Icon size={18} aria-hidden="true" /></div>
            <p>{label}</p>
            <strong>{value}</strong>
          </article>
        ))}
      </section>

      <section className="board-placeholder" aria-labelledby="ward-placeholder-title">
        <div>
          <p className="eyebrow">CENTRAL WARD BOARD</p>
          <h2 id="ward-placeholder-title">Ward view is ready to build</h2>
          <p>Seeded beds and tasks will appear here. Patient identifiers will stay out of this shared view.</p>
        </div>
        <span className="placeholder-icon"><BedDouble size={24} aria-hidden="true" /></span>
      </section>
    </>
  )
}

function PlaceholderPage({ title, description }: { title: string; description: string }) {
  return (
    <section className="page-placeholder">
      <p className="eyebrow">WORKSPACE</p>
      <h1>{title}</h1>
      <p className="intro">{description}</p>
      <div className="board-placeholder">
        <p>This screen is a navigation placeholder for the next development phases.</p>
      </div>
    </section>
  )
}

function SignInPage({ identityError }: { identityError: string | null }) {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const sendLink = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!supabase) return
    setSending(true)
    setMessage(null)
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/auth/callback` },
    })
    setMessage(error ? error.message : 'If this address was invited, check its inbox for a sign-in link.')
    setSending(false)
  }

  return (
    <section className="entry-page">
      <p className="eyebrow">STAFF ACCESS</p>
      <h1>Sign in with your invited email</h1>
      <p className="intro">We will send a one-time link to an existing staff account.</p>
      <form className="entry-card" onSubmit={(event) => void sendLink(event)}>
        <label htmlFor="staff-email">Email address</label>
        <input id="staff-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
        <button type="submit" disabled={!supabase || sending}>{sending ? 'Sending…' : 'Send sign-in link'}</button>
        {!supabase && <p role="status">Supabase is not configured in the local environment.</p>}
        {identityError && <p role="alert">{identityError}</p>}
        {message && <p role="status">{message}</p>}
      </form>
      <p className="entry-note">Presenting the fictional demo? <Link to="/demo">Choose a demo role</Link>.</p>
    </section>
  )
}

function DemoEntryPage({ chooseDemo }: { chooseDemo: (id: DemoId) => void }) {
  return (
    <section className="entry-page">
      <p className="eyebrow">FICTIONAL DEMO MODE</p>
      <h1>Choose a demo role</h1>
      <p className="intro">These local personas preview role views. They do not sign in or grant access to protected records.</p>
      <div className="demo-choices">
        {demoPeople.map((person) => <button key={person.id} type="button" onClick={() => chooseDemo(person.id)}>{person.name}</button>)}
      </div>
    </section>
  )
}

export default function App() {
  const location = useLocation()
  const navigate = useNavigate()
  const { identity, loading, error } = useIdentity()
  const [demoId, setDemoId] = useState<DemoId | null>(() => {
    const saved = localStorage.getItem('ward-demo-persona')
    return demoPeople.find((person) => person.id === saved)?.id ?? null
  })
  const demoPerson = demoPeople.find((person) => person.id === demoId)
  const access: AccessContext = demoPerson
    ? { kind: 'demo', role: demoPerson.role }
    : identity ? { kind: 'signed-in', role: identity.profile.role } : { kind: 'guest' }
  const isWardScreen = location.pathname === '/ward' || location.pathname === '/'

  useEffect(() => {
    if (loading || !identity) return
    if (location.pathname === '/auth/callback' || location.pathname === '/signin') {
      localStorage.removeItem('ward-demo-persona')
      setDemoId(null)
      navigate(landingPathForRole(identity.profile.role), { replace: true })
    }
  }, [identity, loading, location.pathname, navigate])

  const chooseDemo = async (id: DemoId) => {
    const person = demoPeople.find((entry) => entry.id === id)!
    if (identity) await supabase?.auth.signOut()
    localStorage.setItem('ward-demo-persona', id)
    setDemoId(id)
    navigate(landingPathForRole(person.role))
  }
  const exitDemo = () => {
    localStorage.removeItem('ward-demo-persona')
    setDemoId(null)
    navigate(identity ? landingPathForRole(identity.profile.role) : '/ward')
  }
  const signOut = async () => {
    await supabase?.auth.signOut()
    navigate('/signin')
  }
  const protectedPage = (path: string, page: React.ReactNode) =>
    canVisitRoute(access, path) ? page : <Navigate to={access.kind === 'guest' ? '/signin' : landingPathForRole(access.role)} replace />

  if (loading) return <main className="app-shell"><p className="page-placeholder">Loading staff access…</p></main>

  return (
    <main className={`app-shell${isWardScreen ? ' app-shell-wide' : ''}`}>
      <header className="topbar">
        <Link className="brand" to="/ward" aria-label="Ward Coordination home">
          <span className="brand-mark"><ShieldCheck size={18} aria-hidden="true" /></span>
          <span>Ward Coordination</span>
        </Link>
        <div className="topbar-right">
          <nav className="primary-nav" aria-label="Primary navigation">
            {access.kind !== 'guest' && access.role === 'NURSE' && <NavLink to="/tasks" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>My Tasks</NavLink>}
            <NavLink to="/ward" className={({ isActive }) => isActive || location.pathname === '/' ? 'nav-link active' : 'nav-link'}>Ward</NavLink>
            {access.kind !== 'guest' && <NavLink to="/handover" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Handover</NavLink>}
            {access.kind !== 'guest' && access.role === 'DOCTOR' && <NavLink to="/doctor" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Requests</NavLink>}
            {access.kind !== 'guest' && access.role === 'ADMIN' && <NavLink to="/admin" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Admin</NavLink>}
            {access.kind === 'guest' && <NavLink to="/signin" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Sign in</NavLink>}
            {access.kind === 'guest' && <NavLink to="/demo" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Demo</NavLink>}
          </nav>
          {demoPerson ? <div className="session-actions"><span>Demo mode · {demoPerson.name}</span><select aria-label="Switch demo role" value={demoId ?? ''} onChange={(event) => void chooseDemo(event.target.value as DemoId)}>{demoPeople.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select><button type="button" onClick={exitDemo}>Exit demo</button></div>
            : identity ? <div className="session-actions"><span>{identity.profile.full_name} · {identity.profile.role.toLowerCase()}{identity.wardIds.length === 0 ? ' · no ward access' : ''}</span><button type="button" onClick={() => void signOut()}>Sign out</button></div>
              : <div className="connection"><span className="connection-dot" /> Guest workspace</div>}
        </div>
      </header>

      <Routes>
        <Route path="/" element={<Navigate to={access.kind === 'guest' ? '/ward' : landingPathForRole(access.role)} replace />} />
        <Route path="/ward" element={<WardPage />} />
        <Route path="/tasks" element={protectedPage('/tasks', <PlaceholderPage title="My Tasks" description="Your assigned work and quick actions will appear here." />)} />
        <Route path="/handover" element={protectedPage('/handover', <PlaceholderPage title="Handover" description="Shift exceptions and activity history will appear here." />)} />
        <Route path="/doctor" element={protectedPage('/doctor', <PlaceholderPage title="Doctor requests" description="The fictional medication request queue will appear here." />)} />
        <Route path="/admin" element={protectedPage('/admin', <PlaceholderPage title="Admin workspace" description="Staff, shifts, and ward settings will appear here." />)} />
        <Route path="/signin" element={<SignInPage identityError={error} />} />
        <Route path="/demo" element={<DemoEntryPage chooseDemo={chooseDemo} />} />
        <Route path="/auth/callback" element={<section className="page-placeholder"><h1>Finishing sign-in…</h1><p>{error ?? 'Checking your invited account.'}</p></section>} />
        <Route path="*" element={<Navigate to="/ward" replace />} />
      </Routes>
    </main>
  )
}
