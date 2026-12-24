import type { ReactNode } from 'react';
import {
  Activity,
  AlertOctagon,
  BookOpen,
  Gauge,
  Grid3x3,
  LayoutDashboard,
  MapPin,
  Menu,
  PlayCircle,
  Sigma,
  Truck,
  Waves,
  X,
  Home,
} from 'lucide-react';
import { useState } from 'react';

export type PageId =
  | 'landing'
  | 'dashboard'
  | 'risk-analysis'
  | 'map'
  | 'resources'
  | 'linear-transform'
  | 'rank-nullity'
  | 'simulation'
  | 'emergency'
  | 'about';

interface NavItem {
  id: PageId;
  label: string;
  group: string;
  icon: typeof LayoutDashboard;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', group: 'Operations', icon: LayoutDashboard },
  { id: 'risk-analysis', label: 'Risk Analysis', group: 'Operations', icon: Gauge },
  { id: 'map', label: 'Flood Map', group: 'Operations', icon: MapPin },
  { id: 'resources', label: 'Resource Allocation', group: 'Operations', icon: Truck },
  { id: 'simulation', label: 'Simulation Centre', group: 'Operations', icon: PlayCircle },
  { id: 'emergency', label: 'Emergency Centre', group: 'Operations', icon: AlertOctagon },
  { id: 'linear-transform', label: 'Linear Transformations', group: 'Mathematics', icon: Grid3x3 },
  { id: 'rank-nullity', label: 'Rank-Nullity Lab', group: 'Mathematics', icon: Sigma },
  { id: 'about', label: 'About Project', group: 'Documentation', icon: BookOpen },
];

interface AppShellProps {
  activePage: PageId;
  activeScenarioName: string;
  onNavigate: (page: PageId) => void;
  onResetAll: () => void;
  children: ReactNode;
}

export function AppShell({
  activePage,
  activeScenarioName,
  onNavigate,
  onResetAll,
  children,
}: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.id === activePage);
  const groups = ['Operations', 'Mathematics', 'Documentation'];

  const handleSelect = (page: PageId) => {
    onNavigate(page);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#050d1a] text-slate-100 flex">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar navigation */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 shrink-0 bg-[#081326] border-r border-slate-800/80 flex flex-col transition-transform duration-200 ease-out ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand */}
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
          <button
            type="button"
            onClick={() => handleSelect('landing')}
            className="flex items-center gap-2.5 text-left group whitespace-nowrap shrink-0"
          >
            <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              <Waves className="w-4 h-4" />
            </div>
            <span className="font-display font-bold text-base tracking-tight text-white group-hover:text-cyan-300 transition-colors">
              FloodSense AI
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nav Groups */}
        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6" aria-label="Main navigation">
          {groups.map((group) => (
            <div key={group}>
              <div className="px-3 mb-2 text-xs font-medium text-slate-400 tracking-wide">
                {group}
              </div>
              <ul className="space-y-1">
                {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                  const Icon = item.icon;
                  const isActive = item.id === activePage;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelect(item.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                          isActive
                            ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/25'
                            : 'text-slate-300 hover:text-white hover:bg-slate-800/60 border border-transparent'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-400' : 'text-slate-400'}`} />
                        <span className="truncate">{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        {/* Bottom quick link */}
        <div className="p-3 border-t border-slate-800/80 space-y-1">
          <button
            type="button"
            onClick={() => handleSelect('landing')}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors whitespace-nowrap shrink-0"
          >
            <Home className="w-3.5 h-3.5 shrink-0" />
            <span>Back to Home</span>
          </button>
          <div className="px-3 pt-1.5 pb-1 text-[11px] text-slate-500">
            Group LG-02 · Demo Data
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 bg-[#050d1a]/88 backdrop-blur-md border-b border-slate-800/80 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/80 shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">FloodSense AI</span>
              <span className="text-slate-600 hidden sm:inline" aria-hidden="true">/</span>
              <h1 className="font-display font-semibold text-white truncate">
                {currentNav?.label ?? 'Dashboard'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 whitespace-nowrap">
              <Activity className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span>Scenario:</span>
              <span className="text-slate-200 font-medium">{activeScenarioName}</span>
              <span aria-hidden="true">·</span>
              <span>Simulated</span>
            </div>
            <button
              type="button"
              onClick={onResetAll}
              className="px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-800/70 hover:bg-slate-700/80 border border-slate-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Reset Demo
            </button>
            <button
              type="button"
              onClick={() => handleSelect('simulation')}
              className="px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-cyan-400 hover:bg-cyan-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Simulate
            </button>
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
