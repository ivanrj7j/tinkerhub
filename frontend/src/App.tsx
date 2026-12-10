import { Activity, BedDouble, ClipboardList, Radio, ShieldCheck } from 'lucide-react'

const quickInfo = [
  { label: 'Due soon', value: '—', icon: ClipboardList },
  { label: 'Overdue', value: '—', icon: Activity },
  { label: 'Cover requests', value: '—', icon: Radio },
  { label: 'Ward beds', value: '—', icon: BedDouble },
]

export default function App() {
  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Ward Coordination home">
          <span className="brand-mark"><ShieldCheck size={18} /></span>
          <span>Ward Coordination</span>
        </a>
        <div className="connection"><span className="connection-dot" /> Demo workspace</div>
      </header>

      <section className="welcome">
        <p className="eyebrow">WARD WORKSPACE</p>
        <h1>Shared awareness for a busy shift.</h1>
        <p className="intro">The ward board, nurse tasks, and shift handover will take shape here.</p>
      </section>

      <section className="quick-grid" aria-label="Ward quick information">
        {quickInfo.map(({ label, value, icon: Icon }) => (
          <article className="quick-card" key={label}>
            <div className="quick-card-icon"><Icon size={18} /></div>
            <p>{label}</p>
            <strong>{value}</strong>
          </article>
        ))}
      </section>

      <section className="board-placeholder">
        <div>
          <p className="eyebrow">CENTRAL WARD BOARD</p>
          <h2>Ward view is ready to build</h2>
          <p>Seeded beds and tasks will appear here. Patient identifiers will stay out of this shared view.</p>
        </div>
        <span className="placeholder-icon"><BedDouble size={24} /></span>
      </section>
    </main>
  )
}
