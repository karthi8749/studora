import React, { useEffect, useState } from 'react';
import { KeyRound, Lock, ShieldCheck, Unlock, X } from 'lucide-react';
import { hashPassword, loadVaultHash, saveVaultHash } from '../utils/vault';

export type VaultModalMode = 'setup' | 'unlock' | 'change';

interface VaultModalProps {
  open: boolean;
  mode: VaultModalMode;
  onClose: () => void;
  onSuccess: (mode: VaultModalMode) => void;
}

export const VaultModal: React.FC<VaultModalProps> = ({
  open,
  mode,
  onClose,
  onSuccess,
}) => {
  const [currentPw, setCurrentPw] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setCurrentPw('');
      setPassword('');
      setConfirmPw('');
      setError(null);
      setBusy(false);
    }
  }, [open, mode]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'unlock') {
      if (!password) {
        setError('Please enter your password.');
        return;
      }
      setBusy(true);
      try {
        const stored = loadVaultHash();
        const enteredHash = await hashPassword(password);
        if (!stored || enteredHash !== stored) {
          setError('Incorrect password.');
          return;
        }
        onSuccess('unlock');
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === 'change') {
      if (!currentPw) {
        setError('Please enter your current password.');
        return;
      }
      setBusy(true);
      try {
        const stored = loadVaultHash();
        const currentHash = await hashPassword(currentPw);
        if (!stored || currentHash !== stored) {
          setError('Current password is incorrect.');
          return;
        }
      } finally {
        setBusy(false);
      }
    }

    if (password.length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }
    if (password !== confirmPw) {
      setError('Passwords do not match.');
      return;
    }

    setBusy(true);
    try {
      const nextHash = await hashPassword(password);
      saveVaultHash(nextHash);
      onSuccess(mode);
    } finally {
      setBusy(false);
    }
  };

  const title =
    mode === 'setup'
      ? 'Set Vault Password'
      : mode === 'change'
        ? 'Change Vault Password'
        : 'Unlock Hidden Topics';

  const subtitle =
    mode === 'setup'
      ? 'Create a password to hide and unlock private topics.'
      : mode === 'change'
        ? 'Update the password used for hidden topics.'
        : 'Enter your password to view hidden topics.';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#1B1E26] border border-slate-200 dark:border-slate-800 p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              {mode === 'unlock' ? (
                <Lock className="w-5 h-5" />
              ) : (
                <ShieldCheck className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">{title}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mb-3 p-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'change' && (
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Current Password
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  autoFocus
                  value={currentPw}
                  onChange={(e) => setCurrentPw(e.target.value)}
                  placeholder="Enter current password"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              {mode === 'unlock' ? 'Password' : 'New Password'}
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                autoFocus={mode !== 'change'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {mode !== 'unlock' && (
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Confirm Password
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-500 hover:bg-slate-800/40 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-amber-500 to-orange-600 text-white hover:from-amber-400 hover:to-orange-500 disabled:opacity-50 cursor-pointer"
            >
              {mode === 'unlock' && <Unlock className="w-3.5 h-3.5" />}
              {mode === 'unlock' ? 'Unlock' : mode === 'setup' ? 'Save & Hide' : 'Update Password'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
