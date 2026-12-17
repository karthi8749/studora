import React from 'react';
import { Calendar, Maximize2, Pencil, Trash2 } from 'lucide-react';
import { Note } from '../types';

interface NoteCardProps {
  note: Note;
  onEdit: () => void;
  onDelete: () => void;
  onPreviewImage: (dataUrl: string) => void;
}

export const NoteCard: React.FC<NoteCardProps> = ({
  note,
  onEdit,
  onDelete,
  onPreviewImage,
}) => {
  return (
    <article className="rounded-2xl bg-white dark:bg-[#1B1E26] border border-slate-200/90 dark:border-slate-800 p-5 sm:p-6 shadow-sm hover:border-amber-500/30 transition-all">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">{note.title}</h3>
          <div className="flex items-center gap-1.5 text-xs text-slate-400 mt-1">
            <Calendar className="w-3.5 h-3.5 text-amber-500" />
            <span>Updated {new Date(note.updatedAt).toLocaleString()}</span>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={onEdit}
            title="Edit note"
            className="p-2 rounded-xl text-slate-400 hover:text-amber-500 hover:bg-amber-500/10 transition-colors cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            onClick={onDelete}
            title="Delete note"
            className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {note.content && (
        <div className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
          {note.content}
        </div>
      )}

      {note.screenshots.length > 0 && (
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {note.screenshots.map((shot) => (
            <div
              key={shot.id}
              onClick={() => onPreviewImage(shot.dataUrl)}
              className="group relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700/80 bg-slate-100 dark:bg-[#111318] aspect-video cursor-pointer"
            >
              <img
                src={shot.dataUrl}
                alt={shot.caption || 'Lecture screenshot'}
                className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
              />
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                <div className="opacity-0 group-hover:opacity-100 transition-opacity p-2 rounded-full bg-black/60 text-white">
                  <Maximize2 className="w-4 h-4" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </article>
  );
};
