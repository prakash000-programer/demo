import { useEffect } from 'react';
import { LogOut, Palette, X } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { ROUTES } from '../../utils/constants';
import { Button } from '../common';
import './layout.css';

export function Sidebar({
  roleLabel,
  navItems,
  user,
  isOpen,
  onClose,
  onLogout,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose?.();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  return (
    <>
      {isOpen && (
        <button
          type="button"
          className="app-sidebar-backdrop"
          aria-label="Close navigation menu"
          onClick={onClose}
        />
      )}
      <aside
        className={`app-sidebar ${isOpen ? 'app-sidebar--open' : ''}`.trim()}
        aria-label={`${roleLabel} navigation`}
      >
        <div className="app-sidebar-header">
          <div className="app-brand">
            <span className="app-brand-mark" aria-hidden="true">
              PD
            </span>
            <div className="app-brand-text">
              <span className="app-brand-name">PrepDeploy</span>
              <span className="app-brand-role">{roleLabel}</span>
            </div>
          </div>
          <button
            type="button"
            className="app-sidebar-close"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="app-sidebar-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `app-nav-link ${isActive ? 'app-nav-link--active' : ''}`.trim()
                }
              >
                {Icon && (
                  <span className="app-nav-icon" aria-hidden="true">
                    <Icon size={18} />
                  </span>
                )}
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          <NavLink
            to={ROUTES.DESIGN_SYSTEM}
            onClick={onClose}
            className={({ isActive }) =>
              `app-nav-link ${isActive ? 'app-nav-link--active' : ''}`.trim()
            }
            style={{ marginTop: 'var(--space-4)', opacity: 0.85 }}
          >
            <span className="app-nav-icon" aria-hidden="true">
              <Palette size={18} />
            </span>
            <span>Design System</span>
          </NavLink>
        </nav>

        <div className="app-sidebar-footer">
          <div className="app-sidebar-user">
            <span className="app-sidebar-user-name">
              {user?.name || 'Not signed in'}
            </span>
            <span className="app-sidebar-user-email">
              {user?.email || 'Auth backend pending'}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            fullWidth
            leftIcon={<LogOut size={15} />}
            onClick={onLogout}
            style={{
              backgroundColor: 'transparent',
              borderColor: 'rgba(255,255,255,0.2)',
              color: '#ffffff',
            }}
          >
            Sign Out
          </Button>
        </div>
      </aside>
    </>
  );
}
