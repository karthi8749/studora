import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  CheckSquare,
  FileDown,
  GripVertical,
  Square,
  X,
} from 'lucide-react';
import { Note, Topic } from '../types';
import { printNotesAsPdf } from '../utils/pdfExport';

interface PdfExportModalProps {
  open: boolean;
  topic: Topic;
  notes: Note[];
  onClose: () => void;
}

export const PdfExportModal: React.FC<PdfExportModalProps> = ({
  open,
  topic,
  notes,
  onClose,
}) => {
  const [categoryHeading, setCategoryHeading] = useState(topic.title);
  const [sideHeading, setSideHeading] = useState(topic.courseName || topic.description || '');
  const [orderedNotes, setOrderedNotes] = useState<Note[]>(notes);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set(notes.map((n) => n.id)));
  const [includeTimestamps, setIncludeTimestamps] = useState(true);
  const [includeLinks, setIncludeLinks] = useState(true);
  const [dragIndex, setDragIndex] = useState<number | null>(null);

  useEffect(() => {
    if (open) {
      setCategoryHeading(topic.title);
      setSideHeading(topic.courseName || topic.description || '');
      setOrderedNotes(notes);
      setSelectedIds(new Set(notes.map((n) => n.id)));
    }
  }, [open, topic, notes]);

  if (!open) return null;

  const moveNote = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= orderedNotes.length) return;
    const next = [...orderedNotes];
    [next[index], next[target]] = [next[target], next[index]];
    setOrderedNotes(next);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSortOldestFirst = () => {
    setOrderedNotes([...orderedNotes].sort((a, b) => a.createdAt - b.createdAt));
  };

  const handleSortNewestFirst = () => {
    setOrderedNotes([...orderedNotes].sort((a, b) => b.createdAt - a.createdAt));
  };

  const handleReverse = () => {
    setOrderedNotes([...orderedNotes].reverse());
  };

  const selectedOrderedNotes = orderedNotes.filter((n) => selectedIds.has(n.id));

  const handleDownload = () => {
    if (selectedOrderedNotes.length === 0) return;
    printNotesAsPdf({
      categoryHeading: categoryHeading.trim() || topic.title,
      sideHeading: sideHeading.trim(),
      notes: selectedOrderedNotes,
      includeTimestamps,
      includeLinks,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#1B1E26] border border-slate-200 dark:border-slate-800 p-6 shadow-2xl my-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <FileDown className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Export Notes as PDF
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Customize headings and reorder notes before saving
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

        <div className="space-y-4">
          {/* Headings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Category Heading (Top)
              </label>
              <input
                type="text"
                value={categoryHeading}
                onChange={(e) => setCategoryHeading(e.target.value)}
                placeholder="e.g., Microservices, Spring Cloud"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                Side Heading (Subtitle)
              </label>
              <input
                type="text"
                value={sideHeading}
                onChange={(e) => setSideHeading(e.target.value)}
                placeholder="e.g., Section 1–5 Architecture Notes"
                className="w-full px-3.5 py-2 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500"
              />
            </div>
          </div>

          {/* Reorder Controls */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Note Order ({selectedOrderedNotes.length} of {orderedNotes.length} selected)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleSortOldestFirst}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-[#111318] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-500/50 cursor-pointer"
                >
                  Oldest First
                </button>
                <button
                  type="button"
                  onClick={handleSortNewestFirst}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-[#111318] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-500/50 cursor-pointer"
                >
                  Newest First
                </button>
                <button
                  type="button"
                  onClick={handleReverse}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 dark:bg-[#111318] border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-500/50 cursor-pointer"
                >
                  <ArrowUpDown className="w-3 h-3 text-amber-500" />
                  Reverse
                </button>
              </div>
            </div>

            <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
              {orderedNotes.map((note, idx) => {
                const isSelected = selectedIds.has(note.id);
                const imgCount = note.screenshots.filter((s) => s.mimeType !== 'application/pdf').length;
                return (
                  <div
                    key={note.id}
                    draggable
                    onDragStart={() => setDragIndex(idx)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragIndex === null || dragIndex === idx) return;
                      const next = [...orderedNotes];
                      const [moved] = next.splice(dragIndex, 1);
                      next.splice(idx, 0, moved);
                      setDragIndex(idx);
                      setOrderedNotes(next);
                    }}
                    onDragEnd={() => setDragIndex(null)}
                    className={`flex items-center justify-between gap-2.5 p-2.5 rounded-xl border transition-colors ${
                      isSelected
                        ? 'bg-slate-50 dark:bg-[#111318] border-slate-200 dark:border-slate-700/80'
                        : 'bg-slate-100/50 dark:bg-[#111318]/40 border-slate-200/50 dark:border-slate-800 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <GripVertical className="w-4 h-4 text-slate-400 cursor-grab shrink-0 hidden sm:block" />
                      <button
                        type="button"
                        onClick={() => toggleSelect(note.id)}
                        className="text-amber-500 shrink-0 cursor-pointer"
                        title={isSelected ? 'Exclude from PDF' : 'Include in PDF'}
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400" />
                        )}
                      </button>
                      <span className="text-xs font-bold text-amber-500 w-5 shrink-0">
                        {idx + 1}.
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {note.title}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {imgCount} {imgCount === 1 ? 'screenshot' : 'screenshots'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => moveNote(idx, -1)}
                        disabled={idx === 0}
                        title="Move Up"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-amber-500/10 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveNote(idx, 1)}
                        disabled={idx === orderedNotes.length - 1}
                        title="Move Down"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-amber-500 hover:bg-amber-500/10 disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Toggles */}
          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-600 dark:text-slate-300">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeTimestamps}
                onChange={(e) => setIncludeTimestamps(e.target.checked)}
                className="accent-amber-500 rounded"
              />
              Include timestamps
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={includeLinks}
                onChange={(e) => setIncludeLinks(e.target.checked)}
                className="accent-amber-500 rounded"
              />
              Include web links
            </label>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={selectedOrderedNotes.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white shadow-md shadow-amber-500/20 disabled:opacity-50 cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            Download PDF ({selectedOrderedNotes.length})
          </button>
        </div>
      </div>
    </div>
  );
};
