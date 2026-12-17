import { useEffect, useState } from 'react';
import { Dashboard } from './components/Dashboard';
import { LightboxModal } from './components/LightboxModal';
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
import { ExportPayload, Note, Screenshot, Topic, WebLink } from './types';

export function App() {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [isDark, setIsDark] = useState(true);
  const [loading, setLoading] = useState(true);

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
    await loadData();
  };

  const handleDeleteTopic = async (topicId: string) => {
    await deleteTopicAndNotes(topicId);
    if (selectedTopicId === topicId) setSelectedTopicId(null);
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
    await loadData();
  };

  const handleDeleteNote = async (noteId: string) => {
    await deleteNote(noteId);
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
        onGoHome={() => {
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
          onBack={() => {
            setSelectedTopicId(null);
            setSearchQuery('');
          }}
          onSaveNote={handleSaveNote}
          onDeleteNote={handleDeleteNote}
          onPreviewImage={setPreviewImage}
        />
      ) : (
        <Dashboard
          topics={topics}
          notes={notes}
          searchQuery={searchQuery}
          onSelectTopic={(id) => {
            setSelectedTopicId(id);
            setSearchQuery('');
          }}
          onSaveTopic={handleSaveTopic}
          onDeleteTopic={handleDeleteTopic}
        />
      )}

      <LightboxModal imageUrl={previewImage} onClose={() => setPreviewImage(null)} />
    </div>
  );
}

export default App;
