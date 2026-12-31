import { Network } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { ThemeToggle } from '@/components/ThemeToggle'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `font-label text-label-lg pb-gutter-xs transition-colors duration-100 ease-out ${
    isActive
      ? 'border-b-2 border-primary text-primary'
      : 'text-on-surface-variant hover:text-primary'
  }`

export function AppShell() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-surface text-on-surface">
      <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-gutter-sm lg:px-gutter-lg">
        <div className="relative flex flex-1 flex-col border-x border-outline-variant bg-surface">
          <span aria-hidden className="absolute -top-1 -left-1 hidden size-2 bg-primary lg:block" />
          <span aria-hidden className="absolute -top-1 -right-1 hidden size-2 bg-primary lg:block" />

          <header className="relative flex flex-wrap items-center justify-between gap-gutter-md border-b border-outline-variant bg-surface px-gutter-md py-gutter-md lg:px-gutter-lg">
            <NavLink to="/" className="flex items-center gap-gutter-sm font-title text-title-md tracking-tight">
              <Network className="size-5 text-primary" aria-hidden />
              <span>System Design Assessment</span>
            </NavLink>
            <div className="flex flex-wrap items-center gap-gutter-md">
              <nav className="flex flex-wrap items-center gap-gutter-md lg:gap-gutter-lg" aria-label="Primary">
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
              <ThemeToggle />
            </div>
            <span aria-hidden className="absolute -bottom-1 -left-1 hidden size-2 border border-primary bg-surface lg:block" />
            <span aria-hidden className="absolute -bottom-1 -right-1 hidden size-2 border border-primary bg-surface lg:block" />
          </header>

          <main className="flex-1 px-gutter-md py-gutter-lg lg:px-gutter-lg lg:py-gutter-xl">
            <Outlet />
          </main>

          <footer className="border-t border-dashed border-outline-variant px-gutter-md py-gutter-md font-mono text-mono-sm uppercase text-on-surface-variant lg:px-gutter-lg">
            <NavLink to="/privacy" className="hover:text-primary hover:underline">
              Privacy notice
            </NavLink>
          </footer>

          <span aria-hidden className="absolute -bottom-1 -left-1 hidden size-2 bg-primary lg:block" />
          <span aria-hidden className="absolute -bottom-1 -right-1 hidden size-2 bg-primary lg:block" />
        </div>
      </div>
    </div>
  )
}
