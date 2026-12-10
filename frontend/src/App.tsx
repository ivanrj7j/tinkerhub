import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Activity, BedDouble, ClipboardList, Radio, ShieldCheck } from 'lucide-react'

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

export default function App() {
  const location = useLocation()
  const isWardScreen = location.pathname === '/ward' || location.pathname === '/'

  return (
    <main className={`app-shell${isWardScreen ? ' app-shell-wide' : ''}`}>
      <header className="topbar">
        <Link className="brand" to="/ward" aria-label="Ward Coordination home">
          <span className="brand-mark"><ShieldCheck size={18} aria-hidden="true" /></span>
          <span>Ward Coordination</span>
        </Link>
        <div className="topbar-right">
          <nav className="primary-nav" aria-label="Primary navigation">
            <NavLink to="/tasks" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>My Tasks</NavLink>
            <NavLink to="/ward" className={({ isActive }) => isActive || location.pathname === '/' ? 'nav-link active' : 'nav-link'}>Ward</NavLink>
            <NavLink to="/handover" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>Handover</NavLink>
          </nav>
          <div className="connection"><span className="connection-dot" /> Demo workspace</div>
        </div>
      </header>

      <Routes>
        <Route path="/" element={<Navigate to="/ward" replace />} />
        <Route path="/ward" element={<WardPage />} />
        <Route path="/tasks" element={<PlaceholderPage title="My Tasks" description="Your assigned work and quick actions will appear here." />} />
        <Route path="/handover" element={<PlaceholderPage title="Handover" description="Shift exceptions and activity history will appear here." />} />
        <Route path="*" element={<Navigate to="/ward" replace />} />
      </Routes>
    </main>
  )
}
