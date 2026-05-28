import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { getAuthUser, logout } from '../../services/auth'
import {
  // canViewAllClients,
  getDefaultPath,
  hasAnyClientPortalAccess,
  isAdmin,
} from '../../utils/permissions'
import './Navbar.css'

type NavLink = { label: string; to: string }

function getNavLinks(): NavLink[] {
  const user = getAuthUser()
  const links: NavLink[] = []

  if (isAdmin(user)) {
    links.push({ label: 'Dashboard', to: '/dashboard' })
    links.push({ label: 'Clients', to: '/clients' })
  } else if (hasAnyClientPortalAccess(user) && user?.clientId) {
    links.push({ label: 'My organization', to: `/clients/${user.clientId}` })
  }

  return links
}

function getBrandPath(): string {
  return getDefaultPath(getAuthUser())
}

function getDisplayName(): string {
  const user = getAuthUser()
  if (!user) return 'User'
  if (user.name) return user.name
  return user.email.split('@')[0] ?? 'User'
}

function getInitials(): string {
  const name = getDisplayName()
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) {
    return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase()
  }
  return name.slice(0, 2).toUpperCase()
}

function getRoleLabel(): string {
  const user = getAuthUser()
  if (!user) return ''
  if (user.role === 'admin') return 'Super Admin'
  if (user.role === 'client') return 'Client Admin'
  return 'User'
}

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const location = useLocation()
  // const user = getAuthUser()/
  const navLinks = getNavLinks()
  const brandPath = getBrandPath()

  const closeMenu = () => setMenuOpen(false)

  return (
    <header className="navbar">
      <div className="navbar__inner">
        <Link to={brandPath} className="navbar__brand" onClick={closeMenu}>
          <span className="navbar__logo" aria-hidden="true">
            API
          </span>
          <span className="navbar__brand-text">Manager</span>
        </Link>

        <nav
          className={`navbar__nav ${menuOpen ? 'navbar__nav--open' : ''}`}
          aria-label="Main navigation"
        >
          <ul className="navbar__links">
            {navLinks.map((link) => {
              const isActive =
                link.to === '/clients'
                  ? location.pathname.startsWith('/clients')
                  : location.pathname === link.to ||
                    location.pathname.startsWith(`${link.to}/`)
              return (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className={isActive ? 'navbar__link navbar__link--active' : 'navbar__link'}
                    onClick={closeMenu}
                  >
                    {link.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="navbar__actions navbar__actions--desktop">
          <button type="button" className="navbar__icon-btn" aria-label="Notifications">
            <BellIcon />
          </button>
          
          <button type="button" className="navbar__btn navbar__btn--outline" onClick={logout}>
            Log out
          </button>
          <div className="navbar__user">
            <span className="navbar__avatar" aria-hidden="true">
              {getInitials()}
            </span>
            <span className="navbar__username">
              {/* {getDisplayName()} */}
              <small className="navbar__role">{getRoleLabel()}</small>
            </span>
          </div>
        </div>

        <button
          type="button"
          className={`navbar__toggle ${menuOpen ? 'navbar__toggle--open' : ''}`}
          aria-expanded={menuOpen}
          aria-controls="navbar-menu"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>
    </header>
  )
}

function BellIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M15 17H9c0 1.66 1.34 3 3 3s3-1.34 3-3ZM18 13v-4a6 6 0 10-12 0v4l-2 2v1h16v-1l-2-2Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}
