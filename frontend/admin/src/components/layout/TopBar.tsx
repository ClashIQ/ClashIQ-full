import type { FC } from 'react';
import { Bell, ShieldCheck, Database } from 'lucide-react';

interface TopBarProps {
  title?: string;
}

export const TopBar: FC<TopBarProps> = ({ title = 'Dashboard Overview' }) => {
  return (
    <header className="h-16 bg-admin-surface border-b border-admin-border px-6 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-3">
        <h2 className="text-lg font-semibold text-text-primary">{title}</h2>
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-admin-bg border border-admin-border text-accent-blueLight">
          <Database className="w-3 h-3" />
          USE_MOCK=true
        </span>
      </div>

      <div className="flex items-center gap-4">
        {/* Live Notification Indicator */}
        <button
          type="button"
          aria-label="Notifications"
          className="relative p-2 rounded-lg text-text-secondary hover:text-text-primary hover:bg-admin-bg/60 transition-colors"
        >
          <Bell className="w-4 h-4" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-accent-blue" />
        </button>

        <div className="h-6 w-px bg-admin-border" />

        {/* Admin Profile pill */}
        <div className="flex items-center gap-3 pl-1">
          <div className="w-8 h-8 rounded-full bg-accent-purple/20 border border-accent-purple/40 flex items-center justify-center text-accent-purple font-semibold text-xs">
            AD
          </div>
          <div className="text-left hidden sm:block">
            <div className="text-xs font-medium text-text-primary flex items-center gap-1">
              Admin User
              <ShieldCheck className="w-3 h-3 text-status-success" />
            </div>
            <div className="text-[11px] text-text-muted">admin@examarena.local</div>
          </div>
        </div>
      </div>
    </header>
  );
};
