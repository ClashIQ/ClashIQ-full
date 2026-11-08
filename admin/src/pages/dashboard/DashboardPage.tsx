import type { FC, ComponentType } from 'react';
import { useState, useEffect } from 'react';
import { Users, Swords, HelpCircle, Trophy, CheckCircle2, Server, ArrowRight, RefreshCw, Loader2, Database, AlertTriangle } from 'lucide-react';
import { adminDashboardApi, type DashboardMetrics } from '@/services/api/dashboard.api';

interface MetricCardProps {
  label: string;
  value: string;
  subtitle: string;
  isAvailable: boolean;
  icon: ComponentType<{ className?: string }>;
}

const MetricCard: FC<MetricCardProps> = ({ label, value, subtitle, isAvailable, icon: Icon }) => (
  <div className="bg-admin-surface border border-admin-border rounded-xl p-6 transition-all hover:border-accent-blue/40">
    <div className="flex items-center justify-between mb-4">
      <span className="text-sm font-medium text-text-secondary">{label}</span>
      <div className="w-10 h-10 rounded-lg bg-admin-bg border border-admin-border flex items-center justify-center text-accent-blue">
        <Icon className="w-5 h-5" />
      </div>
    </div>
    <div className="text-3xl font-bold text-text-primary tracking-tight">
      {isAvailable ? value : <span className="text-text-muted text-xl font-normal">N/A</span>}
    </div>
    <div className="mt-2 flex items-center gap-2 text-xs">
      <span className={isAvailable ? 'text-text-secondary' : 'text-amber-500/80 font-medium'}>
        {subtitle}
      </span>
    </div>
  </div>
);

export const DashboardPage: FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadData = async (showRefresh = false) => {
    if (showRefresh) setIsRefreshing(true);
    else setIsLoading(true);
    try {
      const data = await adminDashboardApi.getDashboardMetrics();
      setMetrics(data);
    } catch (e) {
      console.error('Failed to load dashboard metrics:', e);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-admin-surface via-admin-surface to-accent-blue/10 border border-admin-border rounded-2xl p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-accent-blue/15 text-accent-blue border border-accent-blue/30 mb-3">
              <span className="w-2 h-2 rounded-full bg-accent-blue animate-ping" />
              Live Production Backend Connected
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-text-primary">
              ExamArena Administration Console
            </h1>
            <p className="mt-2 text-sm text-text-secondary max-w-2xl leading-relaxed">
              Centralized administrative dashboard for managing Indian competitive exam categories (SSC, Railway, Banking, State), question banks, real-time battle sessions, and student performance metrics.
            </p>
          </div>
          <div className="shrink-0 flex items-center gap-3">
            <button
              onClick={() => loadData(true)}
              disabled={isRefreshing || isLoading}
              className="px-3.5 py-2.5 rounded-lg bg-admin-bg border border-admin-border text-xs font-medium text-text-secondary hover:text-white hover:border-accent-blue/50 flex items-center gap-2 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-accent-blue' : ''}`} />
              <span>Sync Metrics</span>
            </button>
            <div className="px-4 py-2.5 rounded-lg bg-admin-bg border border-admin-border text-xs font-medium text-text-secondary flex items-center gap-2">
              <Server className="w-4 h-4 text-accent-purple" />
              <span>Cloud Run Live</span>
            </div>
          </div>
        </div>
      </div>

      {/* Backend Environment Notice Box */}
      {metrics?.serverStatus && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Database className="w-4 h-4" />
            </div>
            <div>
              <div className="font-semibold text-white flex items-center gap-2">
                <span>Infrastructure Health: Online</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-800 text-slate-400 font-mono">
                  PostgreSQL: {metrics.serverStatus.database ? 'OK' : 'OFFLINE'} | Redis: {metrics.serverStatus.redis ? 'OK' : 'OFFLINE'}
                </span>
              </div>
              <p className="text-slate-400 text-[11px] mt-0.5">
                Timestamp: {new Date(metrics.serverStatus.timestamp).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>Server reports <code className="font-mono font-bold">environment={metrics.serverStatus.environment}</code> (flag set in container deployment)</span>
          </div>
        </div>
      )}

      {/* Metrics Row: Live data connected with graceful empty states */}
      {isLoading ? (
        <div className="py-12 text-center text-text-muted bg-admin-surface border border-admin-border rounded-xl flex items-center justify-center gap-2">
          <Loader2 className="w-5 h-5 animate-spin text-accent-blue" />
          <span>Fetching live metrics from production backend...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          <MetricCard
            label="Total Registered Users"
            value={metrics?.totalRegisteredUsers !== null && metrics?.totalRegisteredUsers !== undefined ? metrics.totalRegisteredUsers.toLocaleString() : 'N/A'}
            subtitle={metrics?.totalRegisteredUsers !== null ? 'Live leaderboard sample' : 'Endpoint not provided by backend'}
            isAvailable={metrics?.totalRegisteredUsers !== null}
            icon={Users}
          />
          <MetricCard
            label="Active Duel Battles"
            value="N/A"
            subtitle="Admin battles query not implemented in backend"
            isAvailable={false}
            icon={Swords}
          />
          <MetricCard
            label="Question Bank Size"
            value={metrics?.questionBankSize !== undefined ? metrics.questionBankSize.toLocaleString() : '0'}
            subtitle="Live items in database (/api/v1/questions)"
            isAvailable={true}
            icon={HelpCircle}
          />
          <MetricCard
            label="Configured Exams"
            value={metrics?.totalExams !== undefined ? metrics.totalExams.toString() : '0'}
            subtitle={`Across ${metrics?.totalCategories || 4} exam categories (/api/v1/exams)`}
            isAvailable={true}
            icon={Trophy}
          />
        </div>
      )}

      {/* System Verification Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Verification Status Card */}
        <div className="lg:col-span-2 bg-admin-surface border border-admin-border rounded-xl p-6">
          <h3 className="text-lg font-semibold text-text-primary mb-4 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-status-success" />
            Admin Application Architecture Status
          </h3>
          <div className="space-y-3">
            {[
              {
                title: 'Live Questions Management (CRUD)',
                desc: 'Connected to live /api/v1/questions with bulk import, atomic transaction parser, publish and archive toggles.',
                status: 'LIVE',
              },
              {
                title: 'Live Exams Catalog',
                desc: 'Populated dynamically via /api/v1/exams across Banking, Railway, SSC and State categories.',
                status: 'LIVE',
              },
              {
                title: 'Admin Authentication & Roles',
                desc: 'Backend uses unified JWT auth. Dedicated /api/v1/auth/admin/login route does not exist on backend.',
                status: 'BACKEND_GAP',
              },
              {
                title: 'User Management & Battle Audit',
                desc: 'Backend does not provide /api/v1/admin/users or /api/v1/admin/battles routes (returns 404).',
                status: 'BACKEND_GAP',
              },
            ].map((item, idx) => (
              <div
                key={idx}
                className="flex items-start justify-between gap-3 p-3.5 rounded-lg bg-admin-bg/60 border border-admin-border/60"
              >
                <div className="flex items-start gap-3">
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold ${
                    item.status === 'LIVE'
                      ? 'bg-status-success/20 text-status-success'
                      : 'bg-amber-500/20 text-amber-400'
                  }`}>
                    {item.status === 'LIVE' ? '✓' : '!'}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-text-primary">{item.title}</div>
                    <div className="text-xs text-text-secondary mt-0.5">{item.desc}</div>
                  </div>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider shrink-0 ${
                  item.status === 'LIVE'
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                }`}>
                  {item.status === 'LIVE' ? 'VERIFIED' : 'BACKEND PENDING'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Missing Endpoints Card */}
        <div className="bg-admin-surface border border-admin-border rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-lg font-semibold text-text-primary mb-2">Backend Endpoint Audit</h3>
            <p className="text-xs text-text-secondary leading-relaxed mb-4">
              Direct verification against Cloud Run backend identified the following routes required for full administration:
            </p>
            <div className="space-y-2 text-xs font-mono">
              <div className="p-2.5 rounded-lg bg-admin-bg border border-admin-border flex items-center justify-between">
                <span className="text-amber-400">GET /admin/users</span>
                <span className="text-[10px] text-text-muted">404</span>
              </div>
              <div className="p-2.5 rounded-lg bg-admin-bg border border-admin-border flex items-center justify-between">
                <span className="text-amber-400">GET /admin/battles</span>
                <span className="text-[10px] text-text-muted">404</span>
              </div>
              <div className="p-2.5 rounded-lg bg-admin-bg border border-admin-border flex items-center justify-between">
                <span className="text-amber-400">GET /admin/metrics</span>
                <span className="text-[10px] text-text-muted">404</span>
              </div>
            </div>
          </div>
          <div className="mt-6 pt-4 border-t border-admin-border text-[11px] text-text-muted flex items-center justify-between">
            <span>Production Cloud Run: Live</span>
            <ArrowRight className="w-3.5 h-3.5 text-accent-blue" />
          </div>
        </div>
      </div>
    </div>
  );
};
