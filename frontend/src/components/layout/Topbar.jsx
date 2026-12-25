import { useEffect, useRef, useState } from 'react';
import { Bell, ChevronDown, LogOut, Menu, User } from 'lucide-react';
import './layout.css';

function getInitials(name) {
  if (!name) return 'G';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function Topbar({
  portalTitle,
  roleLabel,
  user,
  onToggleSidebar,
  onLogout,
}) {
  const [openMenu, setOpenMenu] = useState(null);
  const topbarRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (topbarRef.current && !topbarRef.current.contains(event.target)) {
        setOpenMenu(null);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setOpenMenu(null);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const toggleMenu = (menu) => {
    setOpenMenu((current) => (current === menu ? null : menu));
  };

  return (
    <header className="app-topbar" ref={topbarRef}>
      <div className="app-topbar-left">
        <button
          type="button"
          className="app-sidebar-toggle"
          onClick={onToggleSidebar}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div className="app-topbar-title-group">
          <div className="app-topbar-title">{portalTitle}</div>
          <div className="app-topbar-subtitle">AI-Powered Prep &amp; Deploy Portal</div>
        </div>
      </div>

      <div className="app-topbar-right">
        <div className="topbar-menu-anchor">
          <button
            type="button"
            className="topbar-icon-btn"
            aria-label="Notifications"
            aria-expanded={openMenu === 'notifications'}
            onClick={() => toggleMenu('notifications')}
          >
            <Bell size={18} />
          </button>
          {openMenu === 'notifications' && (
            <div className="topbar-popover" role="region" aria-label="Notifications">
              <div className="topbar-popover-header">Notifications</div>
              <div className="topbar-popover-body">
                No notifications yet. Live alerts will connect when backend APIs are ready.
              </div>
            </div>
          )}
        </div>

        <div className="topbar-menu-anchor">
          <button
            type="button"
            className="topbar-user-btn"
            aria-label="User menu"
            aria-expanded={openMenu === 'profile'}
            onClick={() => toggleMenu('profile')}
          >
            <span className="topbar-avatar" aria-hidden="true">
              {getInitials(user?.name)}
            </span>
            <span className="app-topbar-user-meta">
              <span className="app-topbar-user-name">{user?.name || 'Guest Session'}</span>
              <span className="app-topbar-user-role">{roleLabel}</span>
            </span>
            <ChevronDown size={15} aria-hidden="true" color="var(--color-text-muted)" />
          </button>
          {openMenu === 'profile' && (
            <div className="topbar-popover" role="menu" aria-label="Account menu">
              <div className="topbar-popover-header">
                {user?.name || 'No active session'}
              </div>
              <div className="topbar-popover-body" style={{ paddingBottom: 'var(--space-2)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <User size={14} aria-hidden="true" />
                  <span>{roleLabel}</span>
                </span>
              </div>
              <button
                type="button"
                role="menuitem"
                className="topbar-popover-item"
                onClick={() => {
                  setOpenMenu(null);
                  onLogout();
                }}
              >
                <LogOut size={15} aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
