import type { ReactElement } from 'react'
import type { ViewName } from '../types'
import {
  AgentsIcon,
  ChevronsLeftIcon,
  DashboardIcon,
  EnvironmentsIcon,
  FilesIcon,
  SignOutIcon,
  SkillsIcon,
  VaultsIcon,
} from './icons'

interface NavItem {
  view: ViewName
  index: string
  label: string
  description: string
  icon: (props: { className?: string }) => ReactElement
}

const NAV_ITEMS: NavItem[] = [
  { view: 'dashboard', index: '01', label: 'Dashboard', description: 'Workspace overview', icon: DashboardIcon },
  { view: 'agents', index: '02', label: 'Agents', description: 'Build and manage AI agents', icon: AgentsIcon },
  { view: 'skills', index: '03', label: 'Capabilities', description: 'Reusable agent know-how', icon: SkillsIcon },
  { view: 'files', index: '04', label: 'Files', description: 'Assets for your agents', icon: FilesIcon },
  { view: 'environments', index: '05', label: 'Workspaces', description: 'Runtime configuration', icon: EnvironmentsIcon },
  { view: 'vaults', index: '06', label: 'Credentials', description: 'Credentials and secrets', icon: VaultsIcon },
]

interface SidebarProps {
  activeView: ViewName
  onNavigate: (view: ViewName) => void
  onSignOut: () => void
  collapsed: boolean
  onToggleCollapse: () => void
}

export function Sidebar({ activeView, onNavigate, onSignOut, collapsed, onToggleCollapse }: SidebarProps) {
  return (
    <aside className={`sidebar${collapsed ? ' collapsed' : ''}`}>
      <div className="sidebar-brand">
        <img src="/gwc-logo.png" alt="" className="sidebar-mark" />
        {!collapsed && (
          <>
            <div className="sidebar-brand-text">
              <div className="sidebar-brand-name">Agent Studio</div>
              {/* <div className="sidebar-brand-tagline">Build without code</div> */}
            </div>
            <button
              type="button"
              className="sidebar-collapse-toggle"
              onClick={onToggleCollapse}
              title="Collapse sidebar"
            >
              <ChevronsLeftIcon />
            </button>
          </>
        )}
      </div>

      {collapsed && (
        <button
          type="button"
          className="sidebar-collapse-toggle"
          onClick={onToggleCollapse}
          title="Expand sidebar"
        >
          <ChevronsLeftIcon className="flipped" />
        </button>
      )}

      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = activeView === item.view || (activeView === 'agent-detail' && item.view === 'agents')
          return (
            <button
              key={item.view}
              type="button"
              className={`sidebar-nav-item${isActive ? ' active' : ''}`}
              onClick={() => onNavigate(item.view)}
              title={collapsed ? item.label : item.description}
            >
              {/* {!collapsed && <span className="sidebar-nav-index">{item.index}</span>} */}
              <Icon className="sidebar-nav-icon" />
              {!collapsed && <span className="sidebar-nav-label">{item.label}</span>}
            </button>
          )
        })}
      </nav>

      <button
        type="button"
        className="sidebar-nav-item sidebar-signout"
        onClick={onSignOut}
        title="End your current session"
      >
        <SignOutIcon className="sidebar-nav-icon" />
        {!collapsed && <span className="sidebar-nav-label">Sign out</span>}
      </button>
    </aside>
  )
}
