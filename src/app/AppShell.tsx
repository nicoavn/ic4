import { Network } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm transition-colors ${isActive ? 'text-[var(--accent)] font-semibold' : 'text-[var(--muted)] hover:text-[var(--foreground)]'}`

export function AppShell() {
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_#d1fae5_0%,_#f7f4ef_42%,_#ebe4d8_100%)]">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-5">
        <NavLink to="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <Network className="size-5 text-[var(--accent)]" aria-hidden />
          <span>System Design Assessment</span>
        </NavLink>
        <nav className="flex flex-wrap items-center gap-4">
          <NavLink to="/assessment" className={navClass}>
            Assessment
          </NavLink>
          <NavLink to="/study-guide" className={navClass}>
            Study
          </NavLink>
          <NavLink to="/history" className={navClass}>
            History
          </NavLink>
          <NavLink to="/auth" className={navClass}>
            Sign in
          </NavLink>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-6 pb-16">
        <Outlet />
      </main>
      <footer className="mx-auto max-w-5xl px-6 pb-8 text-xs text-[var(--muted)]">
        <NavLink to="/privacy" className="underline-offset-2 hover:underline">
          Privacy notice
        </NavLink>
      </footer>
    </div>
  )
}
