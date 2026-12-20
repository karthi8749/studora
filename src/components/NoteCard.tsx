import React from 'react';
import { Calendar, ExternalLink, FileText, Globe, Pencil, Trash2 } from 'lucide-react';
import { Note } from '../types';
import { FormattedNoteContent, toggleChecklistLine } from './FormattedNoteContent';

interface NoteCardProps {
  note: Note;
  onEdit: () => void;
  onDelete: () => void;
  onUpdateContent: (newContent: string) => void;
  onPreviewImage: (dataUrl: string) => void;
}

function formatBytes(bytes?: number): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const NoteCard: React.FC<NoteCardProps> = ({
  note,
  onEdit,
  onDelete,
  onUpdateContent,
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
        <div className="mt-4">
          <FormattedNoteContent
            content={note.content}
            onToggleChecklist={(lineIdx) =>
              onUpdateContent(toggleChecklistLine(note.content, lineIdx))
            }
          />
        </div>
      )}

      {note.screenshots.length > 0 && (() => {
        const imageShots = note.screenshots.filter((s) => s.mimeType !== 'application/pdf');
        const pdfShots = note.screenshots.filter((s) => s.mimeType === 'application/pdf');
        return (
          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Attached Images &amp; Files (click to preview)
            </p>
            {imageShots.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {imageShots.map((shot) => (
                  <div
                    key={shot.id}
                    onClick={() => onPreviewImage(shot.dataUrl)}
                    className="group rounded-xl overflow-hidden bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-slate-700/80 hover:border-amber-500/60 transition-all cursor-pointer"
                  >
                    <div className="h-48 sm:h-56 w-full bg-slate-100 dark:bg-[#0D0F14] flex items-center justify-center overflow-hidden">
                      <img
                        src={shot.dataUrl}
                        alt={shot.caption || 'Screenshot'}
                        className="w-full h-full object-contain group-hover:scale-[1.01] transition-transform"
                      />
                    </div>
                    <div className="px-3 py-2 flex items-center justify-between gap-2 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/90 dark:bg-[#111318]">
                      <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                        {shot.caption || 'Screenshot'}
                      </span>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {formatBytes(shot.size) || 'Click to zoom'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {pdfShots.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {pdfShots.map((shot) => (
                  <div
                    key={shot.id}
                    onClick={() => {
                      const win = window.open();
                      win?.document.write(
                        `<iframe src="${shot.dataUrl}" style="width:100%;height:100%;border:none;"></iframe>`
                      );
                    }}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-slate-700/80 hover:border-amber-500/50 transition-colors cursor-pointer"
                  >
                    <div className="w-12 h-9 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {shot.caption || 'Document.pdf'}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {formatBytes(shot.size) || 'Click to view'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {note.links && note.links.length > 0 && (
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap gap-2">
          {note.links.map((link) => (
            <a
              key={link.id}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-slate-700/80 text-xs text-slate-700 dark:text-slate-200 hover:border-amber-500/50 hover:text-amber-500 transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>{link.title}</span>
              <ExternalLink className="w-3 h-3 opacity-60" />
            </a>
          ))}
        </div>
      )}
    </article>
  );
};
