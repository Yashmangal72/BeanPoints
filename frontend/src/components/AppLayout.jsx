import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import TopSearch from './TopSearch.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import {
  BellIcon,
  DashboardIcon,
  LogoutIcon,
  MembersIcon,
  MenuIcon,
  MoonIcon,
  ProfileIcon,
  PurchasesIcon,
  RedemptionsIcon,
  RewardsIcon,
  SearchIcon,
  StaffIcon,
  SunIcon,
  TransactionsIcon,
} from './Icons.jsx';
import Logo from './Logo.jsx';
import useTheme from '../hooks/useTheme.js';

// `roles` (optional) limits who sees the item in the sidebar.
// The real protection is on the route and on the backend.
const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', Icon: DashboardIcon },
  { to: '/members', label: 'Members', Icon: MembersIcon },
  { to: '/purchases', label: 'Purchases', Icon: PurchasesIcon },
  { to: '/rewards', label: 'Rewards', Icon: RewardsIcon },
  { to: '/redemptions', label: 'Redemptions', Icon: RedemptionsIcon },
  { to: '/transactions', label: 'Transactions', Icon: TransactionsIcon },
  { to: '/staff', label: 'Staff', Icon: StaffIcon, roles: ['OWNER'] },
  { to: '/profile', label: 'Profile', Icon: ProfileIcon },
];

function initialsOf(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

function titleCase(text = '') {
  return text.charAt(0) + text.slice(1).toLowerCase();
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const { theme, toggle } = useTheme();
  const closeMenu = () => setMenuOpen(false);
  const visibleItems = NAV_ITEMS.filter((item) => !item.roles || item.roles.includes(user.role));

  return (
    <div className="app">
      <aside className={menuOpen ? 'sidebar open' : 'sidebar'}>
        <div className="sidebar-logo">
          <Logo />
        </div>

        <nav className="sidebar-nav" aria-label="Main">
          {visibleItems.map(({ to, label, Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={closeMenu}
              className={({ isActive }) => (isActive ? 'nav-item active' : 'nav-item')}
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <button type="button" className="nav-item sidebar-logout" onClick={logout}>
          <LogoutIcon size={18} />
          <span>Log out</span>
        </button>
      </aside>

      {menuOpen && <div className="sidebar-overlay" onClick={closeMenu} aria-hidden="true" />}

      <div className="app-main">
        <header className="topbar">
          <button
            type="button"
            className="icon-btn menu-btn"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
          >
            <MenuIcon size={22} />
          </button>

          <TopSearch />

          <div className="topbar-right">

            <button
                type="button"
                className="icon-btn"
                onClick={toggle}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              >
                {theme === 'dark' ? <SunIcon size={19} /> : <MoonIcon size={19} />}
              </button>

            <button type="button" className="icon-btn" aria-label="Notifications">
              <BellIcon size={19} />
            </button>
            <div className="user-chip">
              <span className="avatar">{initialsOf(user.fullName)}</span>
              <span className="user-chip-text">
                <strong>{user.fullName}</strong>
                <small>{titleCase(user.role)}</small>
              </span>
            </div>
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}