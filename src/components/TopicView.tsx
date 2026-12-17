import React, { useState } from 'react';
import { ArrowLeft, FileText, Plus } from 'lucide-react';
import { Note, Screenshot, Topic } from '../types';
import { NoteCard } from './NoteCard';
import { NoteEditorModal } from './NoteEditorModal';

interface TopicViewProps {
  topic: Topic;
  notes: Note[];
  searchQuery: string;
  onBack: () => void;
  onSaveNote: (
    data: { title: string; content: string; screenshots: Screenshot[] },
    existingNoteId?: string
  ) => void;
  onDeleteNote: (noteId: string) => void;
  onPreviewImage: (dataUrl: string) => void;
}

export const TopicView: React.FC<TopicViewProps> = ({
  topic,
  notes,
  searchQuery,
  onBack,
  onSaveNote,
  onDeleteNote,
  onPreviewImage,
}) => {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);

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
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-amber-500 transition-colors mb-5 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Topics
      </button>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800 mb-8">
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

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white font-semibold text-sm shadow-lg shadow-amber-500/20 transition-all shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Add Note
        </button>
      </div>

      {filteredNotes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700/80 bg-white/60 dark:bg-[#1B1E26]/60 p-12 text-center">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto mb-4">
            <FileText className="w-6 h-6" />
          </div>
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {searchQuery ? 'No matching notes' : 'No notes in this topic yet'}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
            {searchQuery
              ? 'Try another search keyword.'
              : 'Click "Add Note" to write lecture notes and paste or upload Udemy screenshots.'}
          </p>
          {!searchQuery && (
            <button
              onClick={handleOpenCreate}
              className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add First Note
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {filteredNotes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onEdit={() => handleOpenEdit(note)}
              onDelete={() => {
                if (confirm(`Delete note "${note.title}"?`)) {
                  onDeleteNote(note.id);
                }
              }}
              onPreviewImage={onPreviewImage}
            />
          ))}
        </div>
      )}

      {editorOpen && (
        <NoteEditorModal
          initialNote={editingNote}
          onClose={() => setEditorOpen(false)}
          onSave={(data) => {
            onSaveNote(data, editingNote?.id);
            setEditorOpen(false);
          }}
        />
      )}
    </div>
  );
};
