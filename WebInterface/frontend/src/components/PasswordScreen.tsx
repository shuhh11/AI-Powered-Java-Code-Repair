import React, { useState } from 'react';
import { Lock, ArrowRight } from 'lucide-react';

interface PasswordScreenProps {
  onUnlock: () => void;
}

export default function PasswordScreen({ onUnlock }: PasswordScreenProps) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);

  const expectedPassword = import.meta.env.VITE_SHARED_PASSWORD || 'NGP_ortayli';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === expectedPassword) {
      onUnlock();
    } else {
      setError(true);
      setTimeout(() => setError(false), 2000);
      setPassword('');
    }
  };

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-[#131313] text-[#e5e2e1] antialiased">
      <div className="w-full max-w-sm p-8 bg-[#161616] border border-[#3f4851] rounded shadow-2xl flex flex-col items-center">
        <div className="w-16 h-16 bg-[#1c1b1b] rounded-full border border-[#3f4851] flex items-center justify-center mb-6">
          <Lock className="text-[#33b1ff]" size={28} />
        </div>
        
        <h1 className="text-xl font-bold font-sans text-center mb-2 tracking-wide">Secure Workspace</h1>
        <p className="text-sm text-[#bec7d3] text-center font-mono mb-8">
          Authentication required to access the AI Bugfix environment.
        </p>

        <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4">
          <div className="relative">
            <input
              type="password"
              placeholder="Enter Password..."
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`w-full bg-[#1c1b1b] border ${
                error ? 'border-[#ffb4ab] text-[#ffb4ab]' : 'border-[#3f4851]'
              } rounded py-3 pl-4 pr-10 font-mono text-sm focus:outline-none focus:border-[#33b1ff] transition-colors`}
              autoFocus
            />
            <button
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#bec7d3] hover:text-[#33b1ff] transition-colors"
            >
              <ArrowRight size={18} />
            </button>
          </div>
          
          <div className="h-4 text-center">
            {error && (
              <span className="text-xs font-mono text-[#ffb4ab] animate-pulse">
                Access Denied
              </span>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
