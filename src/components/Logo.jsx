import React from 'react';
import { Hexagon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Logo = ({ className = '', showText = true }) => {
  const auth = useAuth() || {};
  const { user } = auth;
  
  const companyOutput = user?.companyName || 'StaffPro';

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div className="relative flex-shrink-0">
        <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-gradient-to-br from-indigo-500/20 to-violet-600/20 dark:from-indigo-500/10 dark:to-violet-600/10 flex items-center justify-center p-1.5 border border-white/20 dark:border-slate-800/50 backdrop-blur-sm shadow-xl">
          <img src="/logo.png" alt="Logo" className="w-full h-full object-contain filter drop-shadow-md" />
        </div>
        <div className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-slate-50 dark:border-slate-900 shadow-sm animate-pulse"></div>
      </div>
      {showText && (
        <div className="flex flex-col">
          <h1 className="text-lg md:text-xl font-black tracking-tight bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-300 bg-clip-text text-transparent leading-tight truncate max-w-[180px]">
             {companyOutput}
          </h1>
          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-extrabold text-indigo-500 uppercase tracking-widest leading-none">
              Workspace
            </span>
            <div className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-700"></div>
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest leading-none">
              {user?.role || 'V1.0'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default Logo;
