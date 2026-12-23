import { useEffect, useState } from 'react';
import { Dashboard } from './components/Dashboard';
import { GitHubSyncModal } from './components/GitHubSyncModal';
import { LightboxImage, LightboxModal } from './components/LightboxModal';
import { Navbar } from './components/Navbar';
import { TopicView } from './components/TopicView';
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
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };
    await saveTopic(topic);
    markUnsynced();
    await loadData();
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
      setHasUnsyncedChanges(false);
      saveHasUnsynced(false);
      await loadData();
    } finally {
      setSyncing(false);
    }
  };

  const activeTopic = topics.find((t) => t.id === selectedTopicId) || null;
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
          onSaveNote={handleSaveNote}
          onDeleteNote={handleDeleteNote}
          onPreviewImage={openLightbox}
        />
      ) : (
        <Dashboard
          topics={topics}
          notes={notes}
          searchQuery={searchQuery}
          onSelectTopic={openTopic}
          onSaveTopic={handleSaveTopic}
          onDeleteTopic={handleDeleteTopic}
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
    </div>
  );
}

export default App;
