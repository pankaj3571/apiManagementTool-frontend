import type { ReactNode } from 'react'
import { Navbar } from './Navbar'
import './DashboardLayout.css'

type DashboardLayoutProps = {
  children: ReactNode
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  return (
    <div className="dashboard-layout">
      <Navbar />
      <main className="dashboard-layout__main">{children}</main>
    </div>
  )
}
