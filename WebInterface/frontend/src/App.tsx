import React, { useState } from 'react';
import { Menu, X, Bell, UserCircle, RefreshCw, Layers } from 'lucide-react';
import Sidebar from './components/Sidebar';
import HomeView from './components/HomeView';
import WorkspaceView from './components/WorkspaceView';
import HistoryView from './components/HistoryView';
import InteractiveFooter from './components/InteractiveFooter';
import PasswordScreen from './components/PasswordScreen';
import { BugFixItem, DiffLine, SystemLog, TerminalLine } from './types';

// Predefined Audit history items representing exact states from user images
const INITIAL_HISTORY: BugFixItem[] = [
  {
    id: "example-fix-1",
    status: "success",
    targetFile: "MathUtils.java",
    engine: "ft-bugpatch-llama3-8b",
    timestamp: new Date().toISOString(),
    originalCode: `public int findMax(int[] arr) {
    int max = 0; // BUG: If all elements are negative, 0 is wrong
    for (int i = 0; i < arr.length; i++) {
        if (arr[i] > max) {
            max = arr[i];
        }
    }
    return max;
}`,
    fixedCode: `public int findMax(int[] arr) {
    if (arr == null || arr.length == 0) throw new IllegalArgumentException("Array must not be empty");
    int max = arr[0];
    for (int i = 1; i < arr.length; i++) {
        if (arr[i] > max) {
            max = arr[i];
        }
    }
    return max;
}`,
    diffLines: [
      { type: "normal", text: "  public int findMax(int[] arr) {" },
      { type: "removed", text: "-     int max = 0; // BUG: If all elements are negative, 0 is wrong" },
      { type: "added", text: "+     if (arr == null || arr.length == 0) throw new IllegalArgumentException(\"Array must not be empty\");" },
      { type: "added", text: "+     int max = arr[0];" },
      { type: "removed", text: "-     for (int i = 0; i < arr.length; i++) {" },
      { type: "added", text: "+     for (int i = 1; i < arr.length; i++) {" },
      { type: "normal", text: "          if (arr[i] > max) {" },
      { type: "normal", text: "              max = arr[i];" },
      { type: "normal", text: "          }" },
      { type: "normal", text: "      }" },
      { type: "normal", text: "      return max;" },
      { type: "normal", text: "  }" }
    ],
    explanation: "The original code incorrectly initialized 'max' to 0, which fails if the array only contains negative numbers. The fix initializes 'max' to the first element and starts the loop from index 1. An empty array check was also added.",
    language: "java"
  }
];

export default function App() {
  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return sessionStorage.getItem('ngp_auth') === 'true';
  });

  // Navigation & Sidenav settings
  const [activeTab, setActiveTab] = useState<'home' | 'workspace' | 'history'>('home');
  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Configuration settings
  const [branch, setBranch] = useState('main-branch');

  // Interactive console outputs logs
  const [logs, setLogs] = useState<SystemLog[]>([
    { timestamp: new Date().toISOString(), type: 'info', message: 'Initialize local AI compiler client.' },
    { timestamp: new Date().toISOString(), type: 'success', message: 'Ready for live code patch trace executions.' }
  ]);
  const [terminalHistory, setTerminalHistory] = useState<TerminalLine[]>([
    { id: '1', type: 'output', text: 'Terminal process initialized. Ready for user commands.' }
  ]);

  // Bug audits and fixes states
  const [history, setHistory] = useState<BugFixItem[]>(INITIAL_HISTORY);
  const [selectedHoldingFix, setSelectedHoldingFix] = useState<{
    code: string;
    language: string;
    filename: string;
    explanation: string;
    diffs: DiffLine[];
  } | undefined>({
    code: INITIAL_HISTORY[0].originalCode,
    language: INITIAL_HISTORY[0].language,
    filename: INITIAL_HISTORY[0].targetFile,
    explanation: INITIAL_HISTORY[0].explanation,
    diffs: INITIAL_HISTORY[0].diffLines
  });

  // Helper log systems
  const handleLogSystem = (message: string, type: 'info' | 'error' | 'success' = 'info') => {
    setLogs((prev) => [
      ...prev,
      {
        timestamp: new Date().toISOString(),
        type,
        message
      }
    ]);
  };

  const handleAddTerminalLine = (line: TerminalLine) => {
    setTerminalHistory((prev) => [...prev, line]);
  };

  const handleClearTerminal = () => {
    setTerminalHistory([]);
  };

  const handleAddFixToHistory = (item: BugFixItem) => {
    setHistory((prev) => [item, ...prev]);
  };

  const handleClearHistory = () => {
    setHistory(INITIAL_HISTORY);
  };

  const handleClearIndividualHistory = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
    handleLogSystem("Cleaned history trace for item log.", 'info');
  };

  // Navigates directly to workspace and loads target elements
  const handleSelectFixAndRoute = (fixItem: BugFixItem) => {
    setSelectedHoldingFix({
      code: fixItem.originalCode,
      language: fixItem.language,
      filename: fixItem.targetFile,
      explanation: fixItem.explanation,
      diffs: fixItem.diffLines
    });
    setActiveTab('workspace');
    handleLogSystem(`Loaded historical patch comparison state for ${fixItem.targetFile} into editor workspace.`);
  };

  const handleNewPatch = () => {
    // Resets loaded holding fix and moves directly to fresh editor
    setSelectedHoldingFix({
      code: `public class NewModule {
    public void execute() {
        // Place core logic here. Only valid methods get corrected.
    }
}`,
      language: 'java',
      filename: 'Untitled.java',
      explanation: '',
      diffs: []
    });
    setActiveTab('workspace');
    handleLogSystem("Loaded fresh skeleton template. Ready to verify code.");
  };

  if (!isAuthenticated) {
    return (
      <PasswordScreen 
        onUnlock={() => {
          sessionStorage.setItem('ngp_auth', 'true');
          setIsAuthenticated(true);
        }} 
      />
    );
  }

  return (
    <div className="flex flex-col md:flex-row h-screen w-screen overflow-hidden antialiased font-sans bg-[#131313] text-[#e5e2e1]">
      
      {/* 1. Desktop Sidebar */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        onNewPatch={handleNewPatch}
      />

      {/* 2. Responsive Mobile AppBar Header */}
      <header className="bg-[#1c1b1b] border-b border-[#3f4851] h-14 shrink-0 flex items-center justify-between px-4 md:hidden z-20">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="text-[#bec7d3] hover:text-[#e5e2e1] p-1.5 rounded hover:bg-[#201f1f]"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
          <span className="font-sans font-bold text-[#33b1ff] text-base select-none leading-none">BugPatch</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            onClick={handleNewPatch}
            className="bg-[#33b1ff] text-[#001e31] font-mono font-semibold text-[10px] px-2 py-1 rounded"
          >
            NEW PATCH
          </button>
          <Bell size={16} className="text-[#bec7d3] cursor-pointer hover:text-[#e5e2e1] mx-1" />
        </div>
      </header>

      {/* Responsive Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden absolute top-14 left-0 w-full bg-[#0e0e0e] border-b border-[#3f4851] flex flex-col items-stretch z-30 font-mono text-xs select-none">
          <button
            onClick={() => {
              setActiveTab('home');
              setMobileMenuOpen(false);
            }}
            className={`px-4 py-3 text-left border-b border-[#3f4851]/40 ${activeTab === 'home' ? 'text-[#33b1ff] bg-[#1c1b1b]' : 'text-[#bec7d3]'}`}
          >
            Home Dashboard
          </button>
          <button
            onClick={() => {
              setActiveTab('workspace');
              setMobileMenuOpen(false);
            }}
            className={`px-4 py-3 text-left border-b border-[#3f4851]/40 ${activeTab === 'workspace' ? 'text-[#33b1ff] bg-[#1c1b1b]' : 'text-[#bec7d3]'}`}
          >
            AI Patch Workspace
          </button>
          <button
            onClick={() => {
              setActiveTab('history');
              setMobileMenuOpen(false);
            }}
            className={`px-4 py-3 text-left ${activeTab === 'history' ? 'text-[#33b1ff] bg-[#1c1b1b]' : 'text-[#bec7d3]'}`}
          >
            Logs History List
          </button>
        </div>
      )}

      {/* 3. Main Workspace container viewport */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden relative">
        <main className="flex-grow flex flex-col min-h-0 overflow-hidden">
          {activeTab === 'home' && (
            <HomeView onStartFixing={() => {
              setActiveTab('workspace');
              handleNewPatch();
            }} />
          )}

          {activeTab === 'workspace' && (
            <WorkspaceView
              onAddFixToHistory={handleAddFixToHistory}
              onLogSystem={handleLogSystem}
              initialCode={selectedHoldingFix?.code}
              initialLanguage={selectedHoldingFix?.language}
              initialFilename={selectedHoldingFix?.filename}
              initialExplanation={selectedHoldingFix?.explanation}
              initialDiffs={selectedHoldingFix?.diffs}
            />
          )}

          {activeTab === 'history' && (
            <HistoryView
              history={history}
              onSelectFix={handleSelectFixAndRoute}
              onClearItem={handleClearIndividualHistory}
            />
          )}
        </main>

        {/* Dynamic system log drawers and pseudoterminals */}
        {activeTab !== 'workspace' && (
          <InteractiveFooter
            logs={logs}
            terminalHistory={terminalHistory}
            onAddTerminalLine={handleAddTerminalLine}
            branch={branch}
            onClearTerminal={handleClearTerminal}
          />
        )}
      </div>

    </div>
  );
}
