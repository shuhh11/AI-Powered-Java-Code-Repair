import { Home, Bug, History as HistoryIcon, Settings, Plus, ChevronLeft, ChevronRight } from 'lucide-react';

interface SidebarProps {
  activeTab: 'home' | 'workspace' | 'history';
  setActiveTab: (tab: 'home' | 'workspace' | 'history') => void;
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  onNewPatch: () => void;
}

export default function Sidebar({
  activeTab,
  setActiveTab,
  collapsed,
  setCollapsed,
  onNewPatch
}: SidebarProps) {
  return (
    <nav
      className={`bg-[#0e0e0e] border-r border-[#3f4851] flex flex-col h-full z-20 transition-all duration-300 ${
        collapsed ? 'w-[64px]' : 'w-[240px]'
      } hidden md:flex`}
    >
      {/* Brand Header */}
      <div className="p-3 border-b border-[#3f4851] flex items-center justify-between h-12">
        <div className="flex items-center gap-2 overflow-hidden">
          <div className="w-6 h-6 rounded-full bg-[#393939] flex items-center justify-center shrink-0">
            <Bug className="w-3.5 h-3.5 text-[#e5e2e1]" />
          </div>
          {!collapsed && (
            <div className="flex flex-col truncate">
              <span className="font-sans font-semibold text-sm text-[#91cdff] leading-none">BugPatch</span>
            </div>
          )}
        </div>
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="text-[#bec7d3] hover:text-[#e5e2e1] p-1 rounded hover:bg-[#201f1f] transition-colors"
        >
          {collapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
        </button>
      </div>

      {/* CTA Button */}
      <div className="p-3">
        {collapsed ? (
          <button
            onClick={onNewPatch}
            title="New Patch"
            className="w-10 h-10 mx-auto bg-[#33b1ff] text-[#001e31] rounded flex items-center justify-center hover:brightness-110 active:opacity-80 transition-all"
          >
            <Plus size={18} />
          </button>
        ) : (
          <button
            onClick={onNewPatch}
            className="w-full bg-[#33b1ff] text-[#001e31] font-mono text-xs font-semibold py-2 rounded flex items-center justify-center gap-2 hover:brightness-110 active:opacity-80 transition-all"
          >
            <Plus size={14} />
            <span>New Patch</span>
          </button>
        )}
      </div>

      {/* Main Tabs Navigation */}
      <div className="flex-1 py-2 flex flex-col gap-1 overflow-y-auto">
        <button
          onClick={() => setActiveTab('home')}
          className={`flex items-center gap-3 px-4 py-2 text-xs font-sans transition-all duration-150 active:opacity-80 ${
            activeTab === 'home'
              ? 'text-[#91cdff] border-r-2 border-[#91cdff] bg-[#1c1b1b]'
              : 'text-[#bec7d3] hover:text-[#e5e2e1] hover:bg-[#1c1b1b]'
          }`}
        >
          <Home size={16} className="shrink-0" />
          {!collapsed && <span>Home</span>}
        </button>

        <button
          onClick={() => setActiveTab('workspace')}
          className={`flex items-center gap-3 px-4 py-2 text-xs font-sans transition-all duration-150 active:opacity-80 ${
            activeTab === 'workspace'
              ? 'text-[#91cdff] border-r-2 border-[#91cdff] bg-[#1c1b1b]'
              : 'text-[#bec7d3] hover:text-[#e5e2e1] hover:bg-[#1c1b1b]'
          }`}
        >
          <Bug size={16} className="shrink-0" />
          {!collapsed && <span>Bug Fixer</span>}
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-3 px-4 py-2 text-xs font-sans transition-all duration-150 active:opacity-80 ${
            activeTab === 'history'
              ? 'text-[#91cdff] border-r-2 border-[#91cdff] bg-[#1c1b1b]'
              : 'text-[#bec7d3] hover:text-[#e5e2e1] hover:bg-[#1c1b1b]'
          }`}
        >
          <HistoryIcon size={16} className="shrink-0" />
          {!collapsed && <span>History</span>}
        </button>
      </div>
    </nav>
  );
}
