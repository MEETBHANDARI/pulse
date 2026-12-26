import { useState, type ReactNode } from 'react';
import {
  Activity,
  ArrowLeft,
  CalendarClock,
  CheckSquare,
  CloudSun,
  LayoutDashboard,
  Menu,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import type { WorkspaceTab } from '../types/pulse';
import { PulseLogo } from './PulseLogo';

interface WorkspaceLayoutProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onBackToLanding: () => void;
  mode: 'empty' | 'demo' | 'custom';
  onLoadDemo: () => void;
  onResetAll: () => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{
  id: WorkspaceTab;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
  { id: 'habits', label: 'Habit tracker', shortLabel: 'Habits', icon: CheckSquare },
  { id: 'burnout', label: 'Burnout engine', shortLabel: 'Risk', icon: Activity },
  { id: 'recovery', label: 'Recovery plan', shortLabel: 'Plan', icon: CalendarClock },
  { id: 'weather', label: 'Energy weather', shortLabel: 'Weather', icon: CloudSun },
];

const TAB_TITLE: Record<WorkspaceTab, string> = {
  overview: 'Overview',
  habits: 'Daily habit tracker',
  burnout: 'Burnout risk engine',
  recovery: 'Recovery scheduler',
  weather: 'Energy weather',
};

export function WorkspaceLayout({
  activeTab,
  onSelectTab,
  onBackToLanding,
  mode,
  onLoadDemo,
  onResetAll,
  children,
}: WorkspaceLayoutProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#0B1020] text-[#F1F5FF] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-60 shrink-0 flex-col border-r border-white/[0.07] bg-[#090E1C] sticky top-0 h-screen">
        <div className="h-16 px-5 flex items-center justify-between border-b border-white/[0.06]">
          <button
            type="button"
            onClick={onBackToLanding}
            className="text-left cursor-pointer focus-visible:rounded-md"
            aria-label="Return to PULSE landing page"
          >
            <PulseLogo />
          </button>
        </div>

        <nav aria-label="Workspace sections" className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-white/[0.09] text-[#F7F9FF]'
                    : 'text-[#8F9DBB] hover:text-[#E5ECFA] hover:bg-white/[0.04]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/[0.06] space-y-2.5">
          {mode !== 'demo' && (
            <button
              type="button"
              onClick={onLoadDemo}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#B8A9FF] bg-[#B8A9FF]/[0.08] hover:bg-[#B8A9FF]/[0.15] transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Load sample week</span>
            </button>
          )}
          {mode !== 'empty' && (
            <button
              type="button"
              onClick={onResetAll}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#8F9DBB] hover:text-[#F4F7FF] hover:bg-white/[0.04] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Reset local data</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBackToLanding}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#8F9DBB] hover:text-[#F4F7FF] hover:bg-white/[0.04] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span>Landing page</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] bg-[#090E1C] border-r border-white/[0.1] flex flex-col h-full">
            <div className="h-16 px-5 flex items-center justify-between border-b border-white/[0.07]">
              <PulseLogo />
              <button
                type="button"
                aria-label="Close workspace menu"
                onClick={() => setDrawerOpen(false)}
                className="p-2 rounded-lg text-[#9AA8C7] hover:bg-white/5 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav aria-label="Workspace mobile navigation" className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.id);
                      setDrawerOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-white/[0.1] text-[#F7F9FF]'
                        : 'text-[#9AA8C7] hover:bg-white/[0.04]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-white/[0.07] space-y-2">
              {mode !== 'demo' && (
                <button
                  type="button"
                  onClick={() => {
                    onLoadDemo();
                    setDrawerOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#B8A9FF] bg-[#B8A9FF]/[0.1] cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Load sample week</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  onBackToLanding();
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[#9AA8C7] hover:bg-white/[0.05] cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Landing page</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 glass-nav px-5 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open workspace menu"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 -ml-2 rounded-lg text-[#C7D2EC] hover:bg-white/5 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-[#7D8CAA]">PULSE</span>
              <span aria-hidden="true" className="hidden sm:inline text-[#4A5774]">/</span>
              <h1 className="font-semibold text-[#F4F7FF] truncate">
                {TAB_TITLE[activeTab]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs shrink-0">
            <span className="hidden sm:inline text-[#8492B2]">
              {mode === 'demo'
                ? 'Sample week loaded'
                : mode === 'empty'
                  ? 'Fresh log'
                  : 'Saved locally'}
            </span>
            <button
              type="button"
              onClick={() => onSelectTab('habits')}
              className="px-3.5 py-2 rounded-lg bg-[#5CA2FF] text-[#071020] font-semibold hover:bg-[#77B2FF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Log today
            </button>
          </div>
        </header>

        <main className="flex-1 px-5 lg:px-8 py-7 pb-24 lg:pb-12 max-w-[1200px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Compact mobile bottom nav (under 15% cap) */}
      <nav
        aria-label="Quick section switcher"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-white/[0.08] bg-[#090E1C]/95 backdrop-blur-lg px-2 py-1.5 flex items-center justify-around"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex flex-col items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                active ? 'text-[#5CA2FF]' : 'text-[#8492B2]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
