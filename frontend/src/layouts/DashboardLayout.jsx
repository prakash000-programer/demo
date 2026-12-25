import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { Sidebar, Topbar } from '../components/layout';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../utils/constants';

/**
 * Shared responsive shell used by AdminLayout, AssociateLayout, and TrainerLayout.
 * Keeps layout markup centralized while allowing independent role navigation menus.
 */
export function DashboardLayout({ portalTitle, roleLabel, navItems }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.LOGIN);
  };

  return (
    <div className="app-shell">
      <Sidebar
        roleLabel={roleLabel}
        navItems={navItems}
        user={user}
        isOpen={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onLogout={handleLogout}
      />
      <div className="app-main-column">
        <Topbar
          portalTitle={portalTitle}
          roleLabel={roleLabel}
          user={user}
          onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
          onLogout={handleLogout}
        />
        <main className="app-main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
