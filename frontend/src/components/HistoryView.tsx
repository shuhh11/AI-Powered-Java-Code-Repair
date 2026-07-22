import React, { useState } from 'react';
import { Search, Filter, CheckCircle2, AlertTriangle, FileCode, Trash2, Code } from 'lucide-react';
import { BugFixItem } from '../types';

interface HistoryViewProps {
  history: BugFixItem[];
  onSelectFix: (fix: BugFixItem) => void;
  onClearItem: (id: string) => void;
}

export default function HistoryView({ history, onSelectFix, onClearItem }: HistoryViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'success' | 'error'>('all');

  // Filter history based on queries
  const filteredHistory = history.filter((item) => {
    const matchesSearch = item.targetFile.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          item.explanation.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="flex-1 overflow-y-auto p-6 bg-[#131313] h-full">
      <div className="max-w-6xl mx-auto flex flex-col gap-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between border-b border-[#3f4851] pb-3 gap-4">
          <div>
            <h1 className="font-sans font-semibold text-2xl text-[#e5e2e1] leading-tight">Patch History</h1>
            <p className="font-sans text-xs text-[#bec7d3] mt-1">Log of automated bug resolutions and offline workspace patches.</p>
          </div>

          {/* Filter / Search Bar */}
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#bec7d3]">
                <Search size={14} />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search logs..."
                className="bg-[#1c1b1b] border border-[#3f4851] rounded pl-8 pr-3 py-1 font-mono text-xs text-[#e5e2e1] focus:border-[#33b1ff] focus:outline-none w-48"
              />
            </div>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="bg-[#1c1b1b] border border-[#3f4851] rounded text-[#bec7d3] font-mono text-xs py-1 px-2 focus:outline-none focus:border-[#33b1ff] cursor-pointer"
            >
              <option value="all">ALL</option>
              <option value="success">RESOLVED</option>
              <option value="error">FAILED</option>
            </select>
          </div>
        </div>

        {/* Audit Logs List Table */}
        <div className="flex flex-col border border-[#3f4851] rounded bg-[#0e0e0e] overflow-hidden">
          {/* Table Header Row */}
          <div className="grid grid-cols-12 gap-4 p-3 border-b border-[#3f4851] font-mono text-[11px] font-semibold text-[#bec7d3] uppercase tracking-wider bg-[#1c1b1b]">
            <div className="col-span-2 sm:col-span-1 text-center">Status</div>
            <div className="col-span-6 sm:col-span-4">Java Function Signature</div>
            <div className="col-span-2 hidden sm:block">Engine</div>
            <div className="col-span-4 sm:col-span-3">Timestamp</div>
            <div className="col-span-2 text-right">Action</div>
          </div>

          {/* Table Rows */}
          {filteredHistory.length > 0 ? (
            filteredHistory.map((row) => (
              <div
                key={row.id}
                className="grid grid-cols-12 gap-4 p-3 border-b border-[#3f4851] last:border-b-0 items-center hover:bg-[#1c1b1b]/50 transition-colors group"
              >
                {/* Status indicator */}
                <div className="col-span-2 sm:col-span-1 flex justify-center">
                  {row.status === 'success' ? (
                    <span className="text-[#33b1ff]" title="Patch compiled successfully">
                      <CheckCircle2 size={16} />
                    </span>
                  ) : (
                    <span className="text-[#ffb4ab]" title="Compiler/Analysis Error">
                      <AlertTriangle size={16} />
                    </span>
                  )}
                </div>

                {/* File title & extension badge */}
                <div className="col-span-6 sm:col-span-4 flex items-center gap-2">
                  <Code size={14} className="text-[#bec7d3]" />
                  <span className={`font-mono text-xs truncate ${row.status === 'error' ? 'text-[#ffb4ab] line-through opacity-70' : 'text-[#e5e2e1]'}`}>
                    {row.targetFile}
                  </span>
                </div>

                {/* LLM Engine Engine info */}
                <div className="col-span-2 hidden sm:block">
                  <span className="px-2 py-0.5 rounded bg-[#004164]/20 text-[#91cdff] border border-[#33b1ff]/20 font-mono text-[10px]">
                    {row.engine}
                  </span>
                </div>

                {/* Timestamp details */}
                <div className="col-span-4 sm:col-span-3 font-mono text-xs text-[#bec7d3] truncate">
                  {row.timestamp}
                </div>

                {/* Interaction Button */}
                <div className="col-span-12 sm:col-span-2 flex justify-end gap-2 items-center">
                  <button
                    onClick={() => onSelectFix(row)}
                    className="opacity-100 sm:opacity-0 group-hover:opacity-100 font-mono text-[10px] font-semibold border border-[#3f4851] text-[#e5e2e1] px-2 py-1 rounded bg-[#1c1b1b] hover:bg-[#353534] transition-all"
                  >
                    {row.status === 'success' ? 'View Diff' : 'View Logs'}
                  </button>
                  <button
                    onClick={() => onClearItem(row.id)}
                    className="opacity-100 sm:opacity-0 group-hover:opacity-100 p-1 text-[#bec7d3] hover:text-[#ffb4ab] transition-all"
                    title="Delete log entry"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="py-12 text-center text-[#bec7d3] font-sans text-xs flex flex-col items-center justify-center gap-2">
              <Code size={24} className="text-[#3f4851]" />
              <span>No patches match your active search terms or filters.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
