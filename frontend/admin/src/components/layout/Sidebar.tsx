import type { FC, ComponentType } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  GraduationCap,
  HelpCircle,
  Users,
  Swords,
  BarChart3,
} from 'lucide-react';

interface NavItem {
  name: string;
  to: string;
  icon: ComponentType<{ className?: string }>;
}

const navItems: NavItem[] = [
  { name: 'Dashboard', to: '/', icon: LayoutDashboard },
  { name: 'Exams', to: '/exams', icon: GraduationCap },
  { name: 'Questions', to: '/questions', icon: HelpCircle },
  { name: 'Users', to: '/users', icon: Users },
  { name: 'Battles', to: '/battles', icon: Swords },
  { name: 'Analytics', to: '/analytics', icon: BarChart3 },
];

export const Sidebar: FC = () => {
  return (
    <aside className="w-[280px] bg-admin-bg border-r border-admin-border flex flex-col h-screen shrink-0">
      {/* Brand Header */}
      <div className="h-16 flex items-center px-6 border-b border-admin-border gap-3">
        <div className="w-9 h-9 rounded-lg bg-accent-blue/15 border border-accent-blue/40 flex items-center justify-center">
          <img src="/favicon.png" alt="" className="w-7 h-7 rounded-md object-cover" />
        </div>
        <div>
          <h1 className="font-bold text-base text-text-primary leading-tight">
            ClashIQ
          </h1>
          <span className="text-[11px] font-semibold tracking-wider text-accent-blue uppercase">
            Admin Console
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
        <div className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted">
          Platform Management
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-accent-blue text-white shadow-sm'
                    : 'text-text-secondary hover:text-text-primary hover:bg-admin-surface/70'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.name}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Environment / Build Info Footer */}
      <div className="p-4 border-t border-admin-border text-xs text-text-muted">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-status-success animate-pulse" />
          <span>Vite + React TS (v1.0.0)</span>
        </div>
        <p className="mt-1 text-[11px] text-text-muted/80">Architecture: Phase 0 Scaffolding</p>
      </div>
    </aside>
  );
};
