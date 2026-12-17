import React, { useRef } from 'react';
import { Download, Moon, Search, Sun, Upload } from 'lucide-react';

interface NavbarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  onExport: () => void;
  onImport: (file: File) => void;
  onGoHome: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  searchQuery,
  onSearchChange,
  isDark,
  onToggleTheme,
  onExport,
  onImport,
  onGoHome,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-[#FAF9F6]/90 dark:bg-[#111318]/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <button
          onClick={onGoHome}
          className="flex items-center gap-2.5 text-left group focus:outline-none"
        >
          <div className="w-9 h-9 rounded-xl overflow-hidden bg-[#1B1E26] border border-amber-500/20 flex items-center justify-center shadow-md shadow-amber-500/15 group-hover:scale-105 transition-transform">
            <img src="/studora-logo.png" alt="Studora" className="w-full h-full object-cover" />
          </div>
          <div>
            <span className="font-bold text-lg tracking-tight text-slate-900 dark:text-slate-100">
              Stud<span className="text-amber-500">o</span>ra
            </span>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-none hidden sm:block">
              Study &amp; Screenshot Atlas
            </p>
          </div>
        </button>

        <div className="flex-1 max-w-md relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search topics or notes..."
            className="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-white dark:bg-[#1B1E26] border border-slate-200 dark:border-slate-700/70 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500 transition-all"
          />
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            onClick={onExport}
            title="Export JSON Backup"
            className="p-2 sm:px-3 sm:py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#1B1E26] border border-transparent hover:border-slate-200 dark:hover:border-slate-700/70 flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-4 h-4 text-amber-500" />
            <span className="hidden md:inline">Export</span>
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            title="Import JSON Backup"
            className="p-2 sm:px-3 sm:py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#1B1E26] border border-transparent hover:border-slate-200 dark:hover:border-slate-700/70 flex items-center gap-1.5 transition-colors"
          >
            <Upload className="w-4 h-4 text-orange-500" />
            <span className="hidden md:inline">Import</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImport(file);
                e.target.value = '';
              }
            }}
          />

          <button
            onClick={onToggleTheme}
            title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-[#1B1E26] border border-slate-200/70 dark:border-slate-700/70 transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
          </button>
        </div>
      </div>
    </header>
  );
};
