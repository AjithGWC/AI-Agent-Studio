import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactElement } from 'react'
import type { ViewName } from '../types'
import { useTheme } from '../context/ThemeContext'
import { useApiKey } from '../context/ApiKeyContext'
import {
  AgentsIcon,
  AuditLogIcon,
  DashboardIcon,
  EnvironmentsIcon,
  FilesIcon,
  MoonIcon,
  SettingsIcon,
  SignOutIcon,
  SkillsIcon,
  SunIcon,
  UserIcon,
  UsersIcon,
  VaultsIcon,
} from './icons'

interface NavItem {
  view: ViewName
  label: string
  description: string
  icon: (props: { className?: string; size?: 'sm' | 'm' }) => ReactElement
  accent: string
}

const NAV_ITEMS: NavItem[] = [
  { view: 'dashboard', label: 'Dashboard', description: 'Workspace overview', icon: DashboardIcon, accent: 'accent' },
  { view: 'agents', label: 'Agents', description: 'Build and manage AI agents', icon: AgentsIcon, accent: 'accent' },
  { view: 'skills', label: 'Capabilities', description: 'Reusable agent know-how', icon: SkillsIcon, accent: 'violet' },
  { view: 'files', label: 'Files', description: 'Assets for your agents', icon: FilesIcon, accent: 'teal' },
  { view: 'environments', label: 'Workspaces', description: 'Runtime configuration', icon: EnvironmentsIcon, accent: 'blue' },
  { view: 'vaults', label: 'Credentials', description: 'Credentials and secrets', icon: VaultsIcon, accent: 'rose' },
  { view: 'users', label: 'Users', description: 'Team access & permissions', icon: UsersIcon, accent: 'blue' },
  { view: 'audit', label: 'Audit Log', description: 'Activity & security logs', icon: AuditLogIcon, accent: 'violet' },
  { view: 'settings', label: 'Settings', description: 'Workspace configuration', icon: SettingsIcon, accent: 'teal' },
]

interface NavbarProps {
  activeView: ViewName
  onNavigate: (view: ViewName) => void
  onSignOut: () => void
}

export function Navbar({ activeView, onNavigate, onSignOut }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const { theme, toggleTheme } = useTheme()
  const { apiKey } = useApiKey()

  useEffect(() => {
    if (!menuOpen) return
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [menuOpen])

  const maskedKey = apiKey
    ? apiKey.length > 12
      ? `${apiKey.slice(0, 4)}••••${apiKey.slice(-4)}`
      : '••••••••'
    : 'Local Studio'

  return (
    <header className="navbar">
      <div className="navbar-left">
        <div className="navbar-brand" onClick={() => onNavigate('dashboard')} role="button" tabIndex={0}>
          <img src="/gwc-logo.png" alt="" className="navbar-mark" />
          <div className="navbar-brand-text">
            <div className="navbar-brand-name">Agent Studio</div>
            <div className="navbar-brand-tagline">Build without code</div>
          </div>
        </div>
      </div>

      <nav className="navbar-nav">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = activeView === item.view || (activeView === 'agent-builder' && item.view === 'agents')
          return (
            <button
              key={item.view}
              type="button"
              className={`navbar-nav-item${isActive ? ' active' : ''}`}
              style={{ '--nav-accent': `var(--${item.accent})` } as CSSProperties}
              onClick={() => onNavigate(item.view)}
              title={item.description}
            >
              <Icon className="navbar-nav-icon" size="sm" />
              <span className="navbar-nav-label">{item.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="navbar-right">
        <button
          type="button"
          className="navbar-theme-toggle"
          onClick={toggleTheme}
          title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
          aria-label="Toggle theme"
        >
          {theme === 'dark' ? <SunIcon size="sm" /> : <MoonIcon size="sm" />}
        </button>

        <div className="navbar-user" ref={menuRef}>
          <button
            type="button"
            className={`navbar-user-btn${menuOpen ? ' open' : ''}`}
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Account menu"
          >
            <span className="navbar-avatar-icon">
              <UserIcon size="sm" />
            </span>
            <span className="navbar-user-label mono">{maskedKey}</span>
          </button>
          {menuOpen && (
            <div className="navbar-user-menu">
              <div className="navbar-user-menu-header">
                <span className="user-menu-title">Workspace</span>
                <span className="user-menu-key mono">{apiKey ?? 'Local Session'}</span>
              </div>
              <div className="navbar-user-menu-divider" />
              <button
                type="button"
                className="navbar-user-menu-item danger"
                onClick={() => {
                  setMenuOpen(false)
                  onSignOut()
                }}
              >
                <SignOutIcon size="sm" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
