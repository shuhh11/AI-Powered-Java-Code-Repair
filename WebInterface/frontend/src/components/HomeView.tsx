import { Moon, Play, Copy, Cpu, Layers } from 'lucide-react';

interface HomeViewProps {
  onStartFixing: () => void;
}

export default function HomeView({ onStartFixing }: HomeViewProps) {
  return (
    <div className="flex-1 overflow-y-auto pb-10 relative">
      {/* Absolute Grid background exactly like the image styling */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage: 'radial-gradient(#3f4851 1px, transparent 1px)',
          backgroundSize: '20px 20px'
        }}
      />

      <div className="relative z-10 p-6 max-w-5xl mx-auto flex flex-col gap-6">
        {/* Hero Section */}
        <section className="flex flex-col items-center justify-center text-center py-16 border border-[#3f4851] bg-[#1c1b1b] rounded mt-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#353534] text-[#91cdff] font-mono text-[11px] rounded border border-[#3f4851] mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-[#91cdff] animate-pulse"></span>
            System Online
          </div>
          <h2 className="font-sans font-bold text-3xl md:text-4xl text-[#e5e2e1] mb-4 max-w-2xl tracking-tight">
            AI-Powered Java Debugging
          </h2>
          <p className="font-sans text-[#bec7d3] text-sm md:text-base mb-8 max-w-xl leading-relaxed">
            Paste a function, get a fix in seconds. BugPatch analyzes your Java code and provides instant, context-aware patches.
          </p>
          <button
            onClick={onStartFixing}
            className="bg-[#33b1ff] text-[#001e31] px-5 py-2.5 rounded font-mono text-xs font-semibold hover:brightness-110 flex items-center gap-2 transition-all active:scale-[0.98]"
          >
            <Play size={14} fill="currentColor" />
            <span>Start Fixing</span>
          </button>
        </section>

        {/* Features Bento Grid */}
        <section className="grid grid-cols-1 gap-6 mb-12">
          {/* Card: Git Diffs stretched over entire length */}
          <div className="bg-[#1c1b1b] border border-[#3f4851] p-6 flex flex-col gap-3 rounded min-h-[220px]">
            <div className="flex items-center justify-between mb-2">
              <div className="w-10 h-10 rounded bg-[#353534] flex items-center justify-center border border-[#3f4851] text-[#ffb0ca]">
                <Layers size={18} />
              </div>
              <span className="font-mono text-[11px] text-[#88929c]">git diff --patch</span>
            </div>
            <h3 className="font-sans font-semibold text-base text-[#e5e2e1]">Instant Git-style Function Diffs</h3>
            <p className="font-sans text-xs md:text-sm text-[#bec7d3] leading-relaxed mb-4">
              Review AI-generated corrections inline at a pure function level. See direct additions and removals clearly styled with standard unified diff colors.
            </p>
            <div className="bg-[#0e0e0e] border border-[#3f4851] p-4 font-mono text-xs rounded mt-auto flex flex-col gap-1.5">
              <div className="text-[#ffb4ab] bg-[#93000a]/10 px-2 py-1 rounded-sm">- int max = 0; // BUG: If all elements are negative, 0 is wrong</div>
              <div className="text-[#91cdff] bg-[#004164]/20 px-2 py-1 rounded-sm">+ int max = Integer.MIN_VALUE; // FIX: Support all ranges of integers</div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
