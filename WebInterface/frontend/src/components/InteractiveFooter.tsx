import React, { useState, useRef, useEffect } from 'react';
import { TerminalLine, SystemLog } from '../types';
import { X, ChevronUp, ChevronDown, Terminal, Info, Bug } from 'lucide-react';

interface InteractiveFooterProps {
  logs: SystemLog[];
  terminalHistory: TerminalLine[];
  onAddTerminalLine: (line: TerminalLine) => void;
  branch: string;
  onClearTerminal: () => void;
}

export default function InteractiveFooter({
  logs,
  terminalHistory,
  onAddTerminalLine,
  branch,
  onClearTerminal
}: InteractiveFooterProps) {
  // Panel state
  const [activeTab, setActiveTab] = useState<'none' | 'logs' | 'terminal' | 'debug'>('none');
  const [terminalInput, setTerminalInput] = useState('');
  
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom of logs or terminal
  useEffect(() => {
    if (activeTab !== 'none' && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, terminalHistory, activeTab]);

  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!terminalInput.trim()) return;

    const userInput = terminalInput.trim();
    setTerminalInput('');

    // Append user input line
    onAddTerminalLine({
      id: 'term_' + Date.now(),
      type: 'input',
      text: userInput
    });

    // Parse commands
    const parts = userInput.toLowerCase().split(' ');
    const cmd = parts[0];

    setTimeout(() => {
      let outputText = '';
      let type: 'output' | 'success' | 'error' = 'output';

      switch (cmd) {
        case 'help':
          outputText = `Available commands:\n  help      - Show this reference menu.\n  status    - Display AI engine metrics and status.\n  models    - Retrieve responsive AI engine endpoints.\n  clear     - Reset terminal terminal history views.\n  patch     - Trigger automatic test repair modules.`;
          break;
        case 'status':
          outputText = `STATUS: Ready\nINTEGRATION: Custom OpenAI-compatible Model Server\nVERSION: BugPatch Engine`;
          type = 'success';
          break;
        case 'models':
          outputText = `Active Models:\n  - Gemma-3-1b-lora (Gemma 3 1B LoRA, Default)\n  - ft-bugpatch-llama3-8b (Llama 3 8B)\n  - ft-bugpatch-deepseek-7b (DeepSeek Coder 7B)\n  - ft-bugpatch-mistral-7b (Mistral 7B)\n  - custom-local-model (Custom Local Model)`;
          break;
        case 'clear':
          onClearTerminal();
          return;
        case 'patch':
          outputText = `ANALYZING: Staging dynamic compiler checks... use Workspace views to apply final patches.`;
          break;
        default:
          outputText = `Command not recognized: '${cmd}'. Type 'help' for support parameters.`;
          type = 'error';
      }

      onAddTerminalLine({
        id: 'term_out_' + Date.now(),
        type: type,
        text: outputText
      });
    }, 150);
  };

  return (
    <div className="shrink-0 bg-[#2a2a2a] border-t border-[#3f4851] z-30 flex flex-col relative">
      {/* Expanded Tray content panel */}
      {activeTab !== 'none' && (
        <div className="h-[210px] bg-[#0e0e0e] border-b border-[#3f4851] flex flex-col font-mono text-xs text-[#e5e2e1] overflow-hidden">
          <div className="h-8 bg-[#1c1b1b] border-b border-[#3f4851] px-4 flex items-center justify-between select-none">
            <span className="font-mono text-[10px] uppercase font-bold text-[#bec7d3] flex items-center gap-2">
              {activeTab === 'logs' && <Info size={12} className="text-[#33b1ff]" />}
              {activeTab === 'terminal' && <Terminal size={12} className="text-[#91cdff]" />}
              {activeTab === 'debug' && <Bug size={12} className="text-[#ff7eb0]" />}
              <span>
                {activeTab === 'logs' && 'System Execution Diagnostic Logs'}
                {activeTab === 'terminal' && 'Responsive Local Shell Tray (Preloaded)'}
                {activeTab === 'debug' && 'Thread Debug Trace Terminal'}
              </span>
            </span>
            <button
              onClick={() => setActiveTab('none')}
              className="text-[#bec7d3] hover:text-[#e5e2e1] hover:bg-[#201f1f] p-1 rounded transition-colors"
            >
              <X size={14} />
            </button>
          </div>

          <div className="flex-1 overflow-auto p-4 flex flex-col gap-1 select-text">
            {/* System Logs Tab Contents */}
            {activeTab === 'logs' && (
              <div className="flex flex-col gap-1.5">
                {logs.map((log, i) => {
                  let badgeColor = 'text-[#bec7d3]';
                  if (log.type === 'success') badgeColor = 'text-[#33b1ff]';
                  if (log.type === 'error') badgeColor = 'text-[#ffb4ab] border-red-900/40';
                  return (
                    <div key={i} className="flex gap-2 leading-relaxed">
                      <span className="text-[#88929c] shrink-0 select-none">[{log.timestamp.slice(11, 19)}]</span>
                      <span className={`${badgeColor} uppercase font-semibold text-[10px] bg-[#1c1b1b] border border-[#3f4851] px-1 rounded hover:scale-95 duration-100 select-none`}>
                        {log.type}
                      </span>
                      <span>{log.message}</span>
                    </div>
                  );
                })}
                <div ref={bottomRef} />
              </div>
            )}

            {/* Terminal Tab Contents */}
            {activeTab === 'terminal' && (
              <div className="flex-1 flex flex-col justify-end min-h-full">
                <div className="flex flex-col gap-1 text-[#bec7d3]">
                  <div className="text-[#88929c] mb-2 select-none leading-relaxed">
                    BugPatch IDE CLI Container Ready. Active Environment: Cloud Run Sandbox.
                    Type <strong className="text-[#33b1ff]">help</strong> to visualize executable tasks.
                  </div>
                  {terminalHistory.map((item) => {
                    if (item.type === 'input') {
                      return (
                        <div key={item.id} className="flex gap-1 items-start text-[#e5e2e1]">
                          <span className="text-[#33b1ff] font-bold select-none">$</span>
                          <span>{item.text}</span>
                        </div>
                      );
                    }
                    if (item.type === 'success') {
                      return (
                        <pre key={item.id} className="text-[#91cdff] whitespace-pre-wrap leading-relaxed py-0.5 font-mono">
                          {item.text}
                        </pre>
                      );
                    }
                    if (item.type === 'error') {
                      return (
                        <pre key={item.id} className="text-[#ffb4ab] bg-[#93000a]/10 border-l border-[#ffb4ab] p-1 whitespace-pre-wrap leading-relaxed font-mono">
                          {item.text}
                        </pre>
                      );
                    }
                    return (
                      <pre key={item.id} className="text-[#e5e2e1] whitespace-pre-wrap leading-relaxed font-mono">
                        {item.text}
                      </pre>
                    );
                  })}
                  <div ref={bottomRef} className="h-2" />
                </div>
                
                {/* Submit command form */}
                <form onSubmit={handleCommandSubmit} className="flex gap-2 border-t border-[#3f4851] pt-2 mt-2 select-none">
                  <span className="text-[#33b1ff] font-bold select-none">$</span>
                  <input
                    type="text"
                    value={terminalInput}
                    onChange={(e) => setTerminalInput(e.target.value)}
                    placeholder="Type bash commands here..."
                    className="flex-grow bg-transparent border-none text-[#e5e2e1] p-0 font-mono text-xs focus:ring-0 focus:outline-none"
                    autoFocus
                  />
                </form>
              </div>
            )}

            {/* Debug Console Contents */}
            {activeTab === 'debug' && (
              <div className="flex flex-col gap-1">
                <div className="text-[#88929c]">Thread tracing loaded. Active environment diagnostics...</div>
                <div className="text-amber-200">[Debug] JVM active parameters: -Xmx512m -XX:+UseG1GC</div>
                <div className="text-emerald-400">[Trace] Database pool initialization completed successfully.</div>
                <div className="text-[#91cdff]">[Info] Secure handshake server handshake successfully initialized on local nodes.</div>
                <div ref={bottomRef} />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Persistent Base Status Bar */}
      <footer className="h-8 flex items-center justify-between px-4 text-xs font-mono select-none">
        <div className="text-[#bec7d3] truncate">
          <span>BugPatch IDE © 2026</span>
        </div>

        {/* Tab triggers */}
        <div className="flex items-center gap-4">
          <button
            onClick={() => setActiveTab(activeTab === 'logs' ? 'none' : 'logs')}
            className={`font-semibold cursor-pointer py-1 px-1.5 rounded transition-all select-none hover:bg-[#353534] ${
              activeTab === 'logs' ? 'text-[#33b1ff] bg-[#353534]' : 'text-[#bec7d3]'
            }`}
          >
            System Logs
          </button>
          <button
            onClick={() => setActiveTab(activeTab === 'terminal' ? 'none' : 'terminal')}
            className={`font-semibold cursor-pointer py-1 px-1.5 rounded transition-all select-none hover:bg-[#353534] ${
              activeTab === 'terminal' ? 'text-[#33b1ff] bg-[#353534]' : 'text-[#bec7d3]'
            }`}
          >
            Terminal
          </button>
          <button
            onClick={() => setActiveTab(activeTab === 'debug' ? 'none' : 'debug')}
            className={`font-semibold cursor-pointer py-1 px-1.5 rounded transition-all select-none hover:bg-[#353534] ${
              activeTab === 'debug' ? 'text-[#33b1ff] bg-[#353534]' : 'text-[#bec7d3]'
            }`}
          >
            Debug Console
          </button>
        </div>
      </footer>
    </div>
  );
}
