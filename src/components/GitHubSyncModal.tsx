import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CloudDownload,
  CloudUpload,
  KeyRound,
  LogOut,
  RefreshCw,
  X,
} from 'lucide-react';
import { GitHubSyncConfig } from '../sync/githubSync';

interface GitHubSyncModalProps {
  open: boolean;
  config: GitHubSyncConfig;
  hasUnsyncedChanges: boolean;
  syncing: boolean;
  onClose: () => void;
  onSaveConfig: (config: GitHubSyncConfig) => Promise<void>;
  onDisconnect: () => void;
  onUpload: () => Promise<void>;
  onPull: () => Promise<void>;
}

export const GitHubSyncModal: React.FC<GitHubSyncModalProps> = ({
  open,
  config,
  hasUnsyncedChanges,
  syncing,
  onClose,
  onSaveConfig,
  onDisconnect,
  onUpload,
  onPull,
}) => {
  const [form, setForm] = useState<GitHubSyncConfig>(config);
  const [editing, setEditing] = useState(!config.owner || !config.repo || !config.token);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (open) {
      setForm(config);
      setEditing(!config.owner || !config.repo || !config.token);
      setStatusMsg(null);
      setErrorMsg(null);
    }
  }, [open, config]);

  if (!open) return null;

  const isConfigured = Boolean(config.owner && config.repo && config.token);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    if (!form.owner.trim() || !form.repo.trim() || !form.token.trim()) {
      setErrorMsg('Please enter GitHub Username, Repository Name, and Personal Access Token.');
      return;
    }
    setTesting(true);
    try {
      await onSaveConfig({
        ...form,
        owner: form.owner.trim(),
        repo: form.repo.trim(),
        branch: form.branch.trim() || 'main',
        token: form.token.trim(),
      });
      setEditing(false);
      setStatusMsg('Connected to GitHub repository!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to connect to GitHub.');
    } finally {
      setTesting(false);
    }
  };

  const handleUploadClick = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await onUpload();
      setStatusMsg('Uploaded all topics, notes & screenshots to GitHub!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Upload failed.');
    }
  };

  const handlePullClick = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await onPull();
      setStatusMsg('Restored notes & screenshots from GitHub!');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Pull failed.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#1B1E26] border border-slate-200 dark:border-slate-800 p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <CloudUpload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                GitHub Cloud Sync
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Back up &amp; sync your Studora notes to GitHub
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400">
            {errorMsg}
          </div>
        )}

        {statusMsg && (
          <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {editing || !isConfigured ? (
          <form onSubmit={handleSave} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  GitHub Username *
                </label>
                <input
                  type="text"
                  value={form.owner}
                  onChange={(e) => setForm({ ...form, owner: e.target.value })}
                  placeholder="karthi8749"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Repository Name *
                </label>
                <input
                  type="text"
                  value={form.repo}
                  onChange={(e) => setForm({ ...form, repo: e.target.value })}
                  placeholder="studora"
                  className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Branch
              </label>
              <input
                type="text"
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                placeholder="main"
                className="w-full px-3 py-2 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Personal Access Token (classic or fine-grained with repo Contents R/W) *
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={form.token}
                  onChange={(e) => setForm({ ...form, token: e.target.value })}
                  placeholder="ghp_..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              {isConfigured && (
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-500 hover:bg-slate-800/40 cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={testing}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-amber-500 to-orange-600 text-white hover:from-amber-400 hover:to-orange-500 disabled:opacity-50 cursor-pointer"
              >
                {testing ? 'Testing...' : 'Save & Connect'}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {config.owner}/{config.repo}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Branch: {config.branch || 'main'}
                  {config.lastSyncedAt
                    ? ` • Last synced ${new Date(config.lastSyncedAt).toLocaleString()}`
                    : ' • Not uploaded yet'}
                </p>
              </div>
              <button
                onClick={() => setEditing(true)}
                className="text-xs font-medium text-amber-500 hover:underline cursor-pointer"
              >
                Edit
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={handleUploadClick}
                disabled={syncing}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-semibold text-sm shadow-lg shadow-amber-500/20 disabled:opacity-50 cursor-pointer"
              >
                {syncing ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <CloudUpload className="w-4 h-4" />
                )}
                <span>Upload to GitHub</span>
                {hasUnsyncedChanges && (
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                )}
              </button>

              <button
                onClick={handlePullClick}
                disabled={syncing}
                className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-100 dark:bg-[#111318] border border-slate-200 dark:border-slate-700 hover:border-amber-500/50 text-slate-800 dark:text-slate-200 font-semibold text-sm disabled:opacity-50 cursor-pointer"
              >
                <CloudDownload className="w-4 h-4 text-amber-500" />
                <span>Restore from GitHub</span>
              </button>
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => {
                  onDisconnect();
                  setEditing(true);
                }}
                className="inline-flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Disconnect GitHub
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
