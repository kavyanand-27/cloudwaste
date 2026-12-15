import { DialogSurface } from '../ui/Modal';
import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Server,
  SlidersHorizontal,
  Upload,
  DollarSign,
  Settings,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
  LogOut,
  User,
  Sun,
  Moon,
} from 'lucide-react';
import CloudWasteLogo from '../common/CloudWasteLogo';
import { useAuth } from '../../context/useAuth';
import { useTheme } from '../../context/useTheme';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/resources', label: 'Resource Inventory', icon: Server },
  { to: '/optimization', label: 'Optimization Center', icon: SlidersHorizontal },
  { to: '/import', label: 'Data Import', icon: Upload },
  { to: '/catalogue', label: 'Pricing Catalogue', icon: DollarSign },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderNavLinks = (isMobile = false) =>
    NAV_ITEMS.map(({ to, label, icon: Icon }) => (
      <NavLink
        key={to}
        aria-label={label}
        to={to}
        onClick={() => isMobile && setMobileOpen(false)}
        className={({ isActive }) =>
          `flex items-center gap-3 px-3.5 py-2.5 rounded-full text-[13px] font-medium transition-colors ${
            isActive
              ? 'bg-[var(--cw-violet-surface)] text-white shadow-sm'
              : 'text-[#94A3B8] hover:text-[#E8EDF5] hover:bg-[#151F2E]/60'
          }`
        }
      >
        <Icon className="w-4 h-4 shrink-0" />
        {(!collapsed || isMobile) && <span className="truncate">{label}</span>}
      </NavLink>
    ));

  return (
    <div className="min-h-screen bg-[#0B111C] text-[#E8EDF5] flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col bg-[#101826] border-r border-[#1F2D42] transition-all duration-200 shrink-0 ${
          collapsed ? 'w-[68px]' : 'w-[224px]'
        }`}
      >
        <div className="h-14 flex items-center justify-between px-3.5 border-b border-[#1F2D42]">
          <CloudWasteLogo collapsed={collapsed} size="sm" />
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="text-[#94A3B8] hover:text-[#E8EDF5] p-1 rounded cursor-pointer"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 p-2.5 space-y-1" aria-label="Primary navigation">
          {renderNavLinks(false)}
        </nav>

        <div className="p-2.5 border-t border-[#1F2D42]">
          <button
            type="button"
            aria-label="Sign Out"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-[13px] font-medium text-[#94A3B8] hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <DialogSurface open={mobileOpen} onClose={() => setMobileOpen(false)} aria-label="Navigation menu" className="fixed inset-0 bg-transparent w-full max-w-none h-dvh max-h-none flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-[#101826] border-r border-[#1F2D42] flex flex-col z-10">
            <div className="h-14 flex items-center justify-between px-4 border-b border-[#1F2D42]">
              <CloudWasteLogo size="sm" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="text-[#94A3B8] hover:text-[#E8EDF5] p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1" aria-label="Mobile navigation">
              {renderNavLinks(true)}
            </nav>
            <div className="p-3 border-t border-[#1F2D42]">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-[13px] font-medium text-[#94A3B8] hover:text-rose-300 hover:bg-rose-500/10"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </DialogSurface>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-[#101826] border-b border-[#1F2D42] px-5 lg:px-7 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden text-[#94A3B8] hover:text-[#E8EDF5] p-1.5 rounded border border-[#1F2D42]"
            >
              <Menu className="w-4 h-4" />
            </button>
            <span className="text-xs text-[#94A3B8]">
              FinOps &amp; Resource Observability
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="p-1.5 rounded-md bg-[#151F2E] border border-[#1F2D42] text-[#94A3B8] hover:text-[#E8EDF5] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <div className="flex items-center gap-2 text-xs text-[#E8EDF5] bg-[#151F2E] border border-[#1F2D42] rounded-md px-3 py-1.5">
              <User className="w-3.5 h-3.5 text-[#56C7DF]" />
              <span className="font-medium truncate max-w-[90px] sm:max-w-[160px]">
                {user?.name || user?.email}
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-5 lg:p-7 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
