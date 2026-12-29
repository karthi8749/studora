import { useEffect, useState } from 'react';
import { Dashboard } from './components/Dashboard';
import { GitHubSyncModal } from './components/GitHubSyncModal';
import { LightboxImage, LightboxModal } from './components/LightboxModal';
import { Navbar } from './components/Navbar';
import { TopicView } from './components/TopicView';
import { VaultModal, VaultModalMode } from './components/VaultModal';
import { loadVaultHash, saveVaultHash } from './utils/vault';
import {
  deleteNote,
  deleteTopicAndNotes,
  exportAllData,
  getAllNotes,
  getAllTopics,
  importAllData,
  saveNote,
  saveTopic,
} from './db/indexedDb';
import {
  clearGitHubConfig,
  GitHubSyncConfig,
  loadGitHubConfig,
  loadHasUnsynced,
  pullFromGitHub,
  saveGitHubConfig,
  saveHasUnsynced,
  testGitHubConnection,
  uploadToGitHub,
} from './sync/githubSync';
import { ExportPayload, Note, Screenshot, Topic, WebLink } from './types';

export function App() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [lightbox, setLightbox] = useState<{ images: LightboxImage[]; initialIndex: number } | null>(
    null
  );
  const [isDark, setIsDark] = useState(true);
  const [loading, setLoading] = useState(true);
  const [githubSyncOpen, setGithubSyncOpen] = useState(false);
  const [githubConfig, setGithubConfig] = useState<GitHubSyncConfig>(() => loadGitHubConfig());
  const [hasUnsyncedChanges, setHasUnsyncedChanges] = useState<boolean>(() => loadHasUnsynced());
  const [syncing, setSyncing] = useState(false);
  const [vaultUnlocked, setVaultUnlocked] = useState(false);
  const [hasVaultPassword, setHasVaultPassword] = useState<boolean>(() => Boolean(loadVaultHash()));
  const [vaultModal, setVaultModal] = useState<{
    open: boolean;
    mode: VaultModalMode;
    pendingHideTopic?: Topic;
  }>({ open: false, mode: 'unlock' });

  const markUnsynced = () => {
    setHasUnsyncedChanges(true);
    saveHasUnsynced(true);
  };

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const loadData = async () => {
    try {
      const [loadedTopics, loadedNotes] = await Promise.all([getAllTopics(), getAllNotes()]);
      setTopics(loadedTopics);
      setNotes(loadedNotes);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Support mobile/browser back button & swipe-back navigation
  useEffect(() => {
    const handlePopState = () => {
      if (lightbox) {
        setLightbox(null);
      } else if (selectedTopicId) {
        setSelectedTopicId(null);
        setSearchQuery('');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [lightbox, selectedTopicId]);

  const openTopic = (topicId: string) => {
    window.history.pushState({ view: 'topic', topicId }, '');
    setSelectedTopicId(topicId);
    setSearchQuery('');
  };

  const closeTopic = () => {
    setSelectedTopicId(null);
    setSearchQuery('');
    if (window.history.state?.view === 'topic') {
      window.history.back();
    }
  };

  const openLightbox = (images: LightboxImage[], initialIndex: number) => {
    window.history.pushState({ view: 'lightbox' }, '');
    setLightbox({ images, initialIndex });
  };

  const closeLightbox = () => {
    setLightbox(null);
    if (window.history.state?.view === 'lightbox') {
      window.history.back();
    }
  };

  const handleSaveTopic = async (
    data: Omit<Topic, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    const now = Date.now();
    const existing = existingId ? topics.find((t) => t.id === existingId) : undefined;
    const topic: Topic = {
      id: existing?.id || crypto.randomUUID(),
      title: data.title,
      courseName: data.courseName,
      description: data.description,
      isHidden: existing?.isHidden,
      trackGoals: data.trackGoals ?? existing?.trackGoals ?? false,
      dailyGoalMinutes: data.dailyGoalMinutes ?? existing?.dailyGoalMinutes,
      dailyMicroGoal: data.dailyMicroGoal ?? existing?.dailyMicroGoal,
      targetNoteCount: data.targetNoteCount ?? existing?.targetNoteCount,
      resumeHint: data.resumeHint ?? existing?.resumeHint,
      studyLog: existing?.studyLog,
      usedFreezeDates: existing?.usedFreezeDates,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };
    await saveTopic(topic);
    markUnsynced();
    await loadData();
  };

  const handleUpdateTopic = async (topicId: string, patch: Partial<Topic>) => {
    const existing = topics.find((t) => t.id === topicId);
    if (!existing) return;
    await saveTopic({
      ...existing,
      ...patch,
      updatedAt: Date.now(),
    });
    markUnsynced();
    await loadData();
  };

  const handleToggleHideTopic = async (topic: Topic) => {
    if (topic.isHidden) {
      await saveTopic({ ...topic, isHidden: false, updatedAt: Date.now() });
      markUnsynced();
      await loadData();
      return;
    }

    if (!loadVaultHash()) {
      setVaultModal({ open: true, mode: 'setup', pendingHideTopic: topic });
      return;
    }

    await saveTopic({ ...topic, isHidden: true, updatedAt: Date.now() });
    markUnsynced();
    await loadData();
  };

  const handleVaultSuccess = async (mode: VaultModalMode) => {
    setHasVaultPassword(Boolean(loadVaultHash()));
    const pending = vaultModal.pendingHideTopic;
    setVaultModal({ open: false, mode: 'unlock' });

    if (mode === 'setup' && pending) {
      await saveTopic({ ...pending, isHidden: true, updatedAt: Date.now() });
      markUnsynced();
      await loadData();
    } else if (mode === 'unlock') {
      setVaultUnlocked(true);
    }
  };

  const handleDeleteTopic = async (topicId: string) => {
    await deleteTopicAndNotes(topicId);
    if (selectedTopicId === topicId) setSelectedTopicId(null);
    markUnsynced();
    await loadData();
  };

  const handleSaveNote = async (
    data: { title: string; content: string; screenshots: Screenshot[]; links: WebLink[] },
    existingNoteId?: string
  ) => {
    if (!selectedTopicId) return;
    const now = Date.now();
    const existing = existingNoteId ? notes.find((n) => n.id === existingNoteId) : undefined;
    const note: Note = {
      id: existing?.id || crypto.randomUUID(),
      topicId: selectedTopicId,
      title: data.title,
      content: data.content,
      screenshots: data.screenshots,
      links: data.links,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };
    await saveNote(note);

    // Update parent topic's updatedAt timestamp
    const parentTopic = topics.find((t) => t.id === selectedTopicId);
    if (parentTopic) {
      await saveTopic({ ...parentTopic, updatedAt: now });
    }
    markUnsynced();
    await loadData();
  };

  const handleDeleteNote = async (noteId: string) => {
    await deleteNote(noteId);
    markUnsynced();
    await loadData();
  };

  const handleExport = async () => {
    const payload = await exportAllData();
    const vaultHash = loadVaultHash();
    if (vaultHash) payload.vaultHash = vaultHash;
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `udemy-notes-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (file: File) => {
    try {
      const text = await file.text();
      const payload = JSON.parse(text) as ExportPayload;
      await importAllData(payload);
      if (payload.vaultHash) {
        saveVaultHash(payload.vaultHash);
        setHasVaultPassword(true);
      }
      await loadData();
    } catch {
      alert('Invalid backup JSON file.');
    }
  };

  const handleSaveGitHubConfig = async (cfg: GitHubSyncConfig) => {
    await testGitHubConnection(cfg);
    saveGitHubConfig(cfg);
    setGithubConfig(cfg);
  };

  const handleDisconnectGitHub = () => {
    clearGitHubConfig();
    setGithubConfig({ owner: '', repo: '', branch: 'main', token: '' });
  };

  const handleUploadToGitHub = async () => {
    setSyncing(true);
    try {
      const payload = await exportAllData();
      const vaultHash = loadVaultHash();
      if (vaultHash) payload.vaultHash = vaultHash;
      await uploadToGitHub(githubConfig, payload);
      const updatedConfig = { ...githubConfig, lastSyncedAt: Date.now() };
      saveGitHubConfig(updatedConfig);
      setGithubConfig(updatedConfig);
      setHasUnsyncedChanges(false);
      saveHasUnsynced(false);
    } finally {
      setSyncing(false);
    }
  };

  const handlePullFromGitHub = async () => {
    setSyncing(true);
    try {
      const payload = await pullFromGitHub(githubConfig);
      await importAllData(payload);
      if (payload.vaultHash) {
        saveVaultHash(payload.vaultHash);
        setHasVaultPassword(true);
      }
      setHasUnsyncedChanges(false);
      saveHasUnsynced(false);
      await loadData();
    } finally {
      setSyncing(false);
    }
  };

  const activeTopicCandidate = topics.find((t) => t.id === selectedTopicId) || null;
  const activeTopic =
    activeTopicCandidate && (!activeTopicCandidate.isHidden || vaultUnlocked)
      ? activeTopicCandidate
      : null;
  const activeTopicNotes = notes.filter((n) => n.topicId === selectedTopicId);

  return (
    <div className="min-h-screen bg-[#FAF9F6] dark:bg-[#111318] text-slate-900 dark:text-slate-100 transition-colors">
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
        onExport={handleExport}
        onImport={handleImport}
        onOpenGitHubSync={() => setGithubSyncOpen(true)}
        hasUnsyncedChanges={hasUnsyncedChanges}
        onGoHome={() => {
          setLightbox(null);
          setSelectedTopicId(null);
          setSearchQuery('');
        }}
      />

      {loading ? (
        <div className="max-w-6xl mx-auto px-4 py-16 text-center text-sm text-slate-500">
          Loading your study workspace...
        </div>
      ) : activeTopic ? (
        <TopicView
          topic={activeTopic}
          notes={activeTopicNotes}
          searchQuery={searchQuery}
          onBack={closeTopic}
          onUpdateTopic={(patch) => handleUpdateTopic(activeTopic.id, patch)}
          onSaveNote={handleSaveNote}
          onDeleteNote={handleDeleteNote}
          onPreviewImage={openLightbox}
        />
      ) : (
        <Dashboard
          topics={topics}
          notes={notes}
          searchQuery={searchQuery}
          vaultUnlocked={vaultUnlocked}
          hasVaultPassword={hasVaultPassword}
          onSelectTopic={openTopic}
          onSaveTopic={handleSaveTopic}
          onDeleteTopic={handleDeleteTopic}
          onToggleHideTopic={handleToggleHideTopic}
          onUnlockOrLock={() => {
            if (vaultUnlocked) {
              setVaultUnlocked(false);
            } else if (!loadVaultHash()) {
              setVaultModal({ open: true, mode: 'setup' });
            } else {
              setVaultModal({ open: true, mode: 'unlock' });
            }
          }}
          onChangeVaultPassword={() => setVaultModal({ open: true, mode: 'change' })}
        />
      )}

      <LightboxModal
        images={lightbox?.images ?? []}
        initialIndex={lightbox?.initialIndex ?? 0}
        isOpen={Boolean(lightbox && lightbox.images.length > 0)}
        onClose={closeLightbox}
      />

      <GitHubSyncModal
        open={githubSyncOpen}
        config={githubConfig}
        hasUnsyncedChanges={hasUnsyncedChanges}
        syncing={syncing}
        onClose={() => setGithubSyncOpen(false)}
        onSaveConfig={handleSaveGitHubConfig}
        onDisconnect={handleDisconnectGitHub}
        onUpload={handleUploadToGitHub}
        onPull={handlePullFromGitHub}
      />

      <VaultModal
        open={vaultModal.open}
        mode={vaultModal.mode}
        onClose={() => setVaultModal({ open: false, mode: 'unlock' })}
        onSuccess={handleVaultSuccess}
      />
    </div>
  );
}

export default App;
