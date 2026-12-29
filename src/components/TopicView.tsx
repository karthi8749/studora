import React, { useState } from 'react';
import { ArrowLeft, FileDown, FileText, Flame, Plus } from 'lucide-react';
import { Note, Screenshot, Topic, WebLink } from '../types';
import { InlineNoteEditor } from './InlineNoteEditor';
import { LightboxImage } from './LightboxModal';
import { NoteCard } from './NoteCard';
import { PdfExportModal } from './PdfExportModal';
import { TopicStreakPanel } from './TopicStreakPanel';

interface TopicViewProps {
  topic: Topic;
  notes: Note[];
  searchQuery: string;
  onBack: () => void;
  onUpdateTopic: (patch: Partial<Topic>) => void;
  onSaveNote: (
    data: { title: string; content: string; screenshots: Screenshot[]; links: WebLink[] },
    existingNoteId?: string
  ) => void;
  onDeleteNote: (noteId: string) => void;
  onPreviewImage: (images: LightboxImage[], initialIndex: number) => void;
}

export const TopicView: React.FC<TopicViewProps> = ({
  topic,
  notes,
  searchQuery,
  onBack,
  onUpdateTopic,
  onSaveNote,
  onDeleteNote,
  onPreviewImage,
}) => {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);

  const filteredNotes = notes.filter((n) => {
    const q = searchQuery.toLowerCase();
    if (!q) return true;
    return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
  });

  const handleOpenCreate = () => {
    setEditingNote(null);
    setEditorOpen(true);
  };

  const handleOpenEdit = (note: Note) => {
    setEditingNote(note);
    setEditorOpen(true);
  };

  return (
    <div className="w-full px-4 sm:px-8 py-8">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-amber-500 transition-colors mb-5 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Topics
      </button>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800 mb-6">
        <div>
          {topic.courseName && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 mb-2">
              {topic.courseName}
            </span>
          )}
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            {topic.title}
          </h1>
          {topic.description && (
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{topic.description}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onUpdateTopic({ trackGoals: !topic.trackGoals })}
            title={
              topic.trackGoals
                ? 'Disable daily streak & micro-goals for this topic'
                : 'Enable daily streak & micro-goals for this topic'
            }
            className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl border font-semibold text-sm transition-all cursor-pointer ${
              topic.trackGoals
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-600 dark:text-amber-400'
                : 'bg-slate-100 dark:bg-[#1B1E26] border-slate-200 dark:border-slate-700/80 text-slate-500 dark:text-slate-400 hover:border-amber-500/40 hover:text-amber-500'
            }`}
          >
            <Flame className="w-4 h-4" />
            {topic.trackGoals ? 'Streak On' : 'Enable Streak'}
          </button>

          <button
            onClick={() => setPdfModalOpen(true)}
            disabled={notes.length === 0}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-[#1B1E26] border border-slate-200 dark:border-slate-700/80 hover:border-amber-500/50 text-slate-700 dark:text-slate-200 font-semibold text-sm transition-all disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <FileDown className="w-4 h-4 text-amber-500" />
            Download PDF
          </button>

          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-semibold text-sm shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Note
          </button>
        </div>
      </div>

      {/* Opt-in Anti-Procrastination Daily Streak & Micro-Goals Panel */}
      {topic.trackGoals && (
        <TopicStreakPanel
          topic={topic}
          notes={notes}
          onUpdateTopic={onUpdateTopic}
        />
      )}

      {/* Inline GD Atlas-style Note Editor (for creating new notes) */}
      {editorOpen && !editingNote && (
        <InlineNoteEditor
          initialNote={null}
          onClose={() => {
            setEditorOpen(false);
            setEditingNote(null);
          }}
          onSave={(data) => {
            onSaveNote(data);
            setEditorOpen(false);
            setEditingNote(null);
          }}
          onPreviewImage={onPreviewImage}
        />
      )}

      {filteredNotes.length === 0 && !editorOpen ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700/80 bg-white/60 dark:bg-[#1B1E26]/60 p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto mb-4">
            <FileText className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {searchQuery ? 'No matching notes' : 'No notes in this topic yet'}
          </h3>
          {!searchQuery && (
            <button
              onClick={handleOpenCreate}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Note
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {filteredNotes.map((note) =>
            editorOpen && editingNote?.id === note.id ? (
              <InlineNoteEditor
                key={note.id}
                initialNote={editingNote}
                onClose={() => {
                  setEditorOpen(false);
                  setEditingNote(null);
                }}
                onSave={(data) => {
                  onSaveNote(data, editingNote.id);
                  setEditorOpen(false);
                  setEditingNote(null);
                }}
                onPreviewImage={onPreviewImage}
              />
            ) : (
              <NoteCard
                key={note.id}
                note={note}
                onEdit={() => handleOpenEdit(note)}
                onDelete={() => {
                  if (confirm(`Delete note "${note.title}"?`)) {
                    onDeleteNote(note.id);
                  }
                }}
                onUpdateContent={(newContent) =>
                  onSaveNote(
                    {
                      title: note.title,
                      content: newContent,
                      screenshots: note.screenshots,
                      links: note.links || [],
                    },
                    note.id
                  )
                }
                onPreviewImage={onPreviewImage}
              />
            )
          )}
        </div>
      )}
      <PdfExportModal
        open={pdfModalOpen}
        topic={topic}
        notes={notes}
        onClose={() => setPdfModalOpen(false)}
      />
    </div>
  );
};
