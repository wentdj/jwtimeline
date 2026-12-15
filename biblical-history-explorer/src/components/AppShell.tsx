import { useState, type ReactNode } from 'react'
import { Icon, type IconName } from './Icon'

export type NavigationItem = { path: string; label: string; icon: IconName }

export const navigation: NavigationItem[] = [
  { path: '/timeline', label: 'Timeline', icon: 'timeline' },
  { path: '/people', label: 'People', icon: 'people' },
  { path: '/family-tree', label: 'Family Tree', icon: 'family' },
  { path: '/bible-books', label: 'Bible Books', icon: 'book' },
  { path: '/historical-periods', label: 'Historical Periods', icon: 'period' },
  { path: '/maps', label: 'Maps', icon: 'map' },
  { path: '/prophecy', label: 'Prophecy', icon: 'prophecy' },
  { path: '/search', label: 'Search', icon: 'search' },
]

type AppShellProps = {
  path: string
  children: ReactNode
}

export function AppShell({ path, children }: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false)

  const closeMenu = () => setMenuOpen(false)
  const isActive = (itemPath: string) => path === itemPath || (itemPath !== '/' && path.startsWith(`${itemPath}/`))

  return (
    <div className="app-shell">
      <header className="mobile-header">
        <a className="brand brand--compact" href="#/" onClick={closeMenu}>
          <span className="brand__seal"><Icon name="compass" size={21} /></span>
          <span>Biblical History <i>Explorer</i></span>
        </a>
        <button
          className="icon-button"
          type="button"
          aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <Icon name={menuOpen ? 'close' : 'menu'} />
        </button>
      </header>

      <aside className={`sidebar${menuOpen ? ' sidebar--open' : ''}`}>
        <a className="brand" href="#/" onClick={closeMenu}>
          <span className="brand__seal"><Icon name="compass" size={22} /></span>
          <span className="brand__copy">Biblical History <i>Explorer</i></span>
        </a>

        <div className="sidebar__section-label">Explore</div>
        <nav className="primary-nav" aria-label="Main navigation">
          <a className={`nav-link${path === '/' ? ' nav-link--active' : ''}`} href="#/" onClick={closeMenu}>
            <Icon name="home" size={18} /><span>Overview</span>
          </a>
          {navigation.map((item) => (
            <a
              className={`nav-link${isActive(item.path) ? ' nav-link--active' : ''}`}
              href={`#${item.path}`}
              key={item.path}
              onClick={closeMenu}
            >
              <Icon name={item.icon} size={18} /><span>{item.label}</span>
            </a>
          ))}
        </nav>

        <div className="sidebar__bottom">
          <div className="sidebar__rule" />
          <div className="source-note">
            <span className="source-note__dot" />
            <span>Research-led<br /><strong>Sources always visible</strong></span>
          </div>
          <p className="sidebar__version">FOUNDATION · V1</p>
        </div>
      </aside>

      {menuOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={closeMenu} />}

      <div className="main-column">
        <header className="topbar">
          <div className="topbar__trail"><span>RESEARCH ARCHIVE</span><span className="topbar__separator">/</span><strong>{path === '/' ? 'Overview' : navigation.find((item) => item.path === path || path.startsWith(`${item.path}/`))?.label ?? 'Explorer'}</strong></div>
          <div className="topbar__status"><span className="status-dot" />PUBLIC ARCHIVE</div>
        </header>
        <main className="page-content">{children}</main>
        <footer className="site-footer">
          <span>Biblical History Explorer</span>
          <span>Every published claim will be source-linked and reviewed.</span>
        </footer>
      </div>
    </div>
  )
}
