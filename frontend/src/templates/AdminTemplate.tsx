import type { ReactNode } from 'react'
import type { StaffRole } from '../auth/session'
import { TopBar } from '../components/organisms/TopBar'
import type { Page } from '../routing/useHashPage'

export function AdminTemplate({ role, page, onSignOut, children }: {
  role: StaffRole
  page: Exclude<Page, 'login' | 'register'>
  onSignOut: () => void
  children: ReactNode
}) {
  return <main className="app-shell">
    <TopBar role={role} page={page} onSignOut={onSignOut} />
    {children}
  </main>
}
