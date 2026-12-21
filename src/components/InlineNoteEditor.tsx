import React, { useEffect, useRef, useState } from 'react';
import { Check, ExternalLink, FileText, Globe, Link2, Paperclip, Plus, X } from 'lucide-react';
import { Note, Screenshot, WebLink } from '../types';
import { LightboxImage } from './LightboxModal';
import { RichTextNoteEditor } from './RichTextNoteEditor';

interface InlineNoteEditorProps {
  initialNote: Note | null;
  onClose: () => void;
  onSave: (data: {
    title: string;
    content: string;
    screenshots: Screenshot[];
    links: WebLink[];
  }) => void;
  onPreviewImage: (images: LightboxImage[], initialIndex: number) => void;
}

function formatBytes(bytes?: number): string {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export const InlineNoteEditor: React.FC<InlineNoteEditorProps> = ({
  initialNote,
  onClose,
  onSave,
  onPreviewImage,
}) => {
  const [title, setTitle] = useState(initialNote?.title || '');
  const [content, setContent] = useState(initialNote?.content || '');
  const [screenshots, setScreenshots] = useState<Screenshot[]>(initialNote?.screenshots || []);
  const [links, setLinks] = useState<WebLink[]>(initialNote?.links || []);

  const [showLinkInput, setShowLinkInput] = useState(false);
  const [newLinkName, setNewLinkName] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');
  const [dragOver, setDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTitle(initialNote?.title || '');
    setContent(initialNote?.content || '');
    setScreenshots(initialNote?.screenshots || []);
    setLinks(initialNote?.links || []);
    setShowLinkInput(false);
    setNewLinkName('');
    setNewLinkUrl('');
  }, [initialNote]);

  const addFiles = (files: FileList | File[]) => {
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith('image/') && file.type !== 'application/pdf') return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setScreenshots((prev) => [
            ...prev,
            {
              id: crypto.randomUUID(),
              dataUrl: reader.result as string,
              caption: file.name,
              size: file.size,
              mimeType: file.type,
              createdAt: Date.now(),
            },
          ]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      const imageFiles: File[] = [];
      if (items) {
        for (const item of Array.from(items)) {
          if (item.type.startsWith('image/')) {
            const f = item.getAsFile();
            if (f) imageFiles.push(f);
          }
        }
      }
      if (imageFiles.length === 0 && e.clipboardData?.files?.length) {
        for (const f of Array.from(e.clipboardData.files)) {
          if (f.type.startsWith('image/')) imageFiles.push(f);
        }
      }
      if (imageFiles.length > 0) {
        e.preventDefault();
        addFiles(imageFiles);
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  const handleAddLink = () => {
    const normalized = normalizeUrl(newLinkUrl);
    if (!normalized) return;
    let domain = '';
    try {
      domain = new URL(normalized).hostname.replace(/^www\./, '');
    } catch {
      domain = normalized;
    }
    setLinks((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        title: newLinkName.trim() || domain,
        url: normalized,
      },
    ]);
    setNewLinkName('');
    setNewLinkUrl('');
    setShowLinkInput(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      content: content.trim(),
      screenshots,
      links,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        if (e.dataTransfer.files?.length) {
          addFiles(e.dataTransfer.files);
        }
      }}
      className={`rounded-2xl border bg-white dark:bg-[#1B1E26] p-5 sm:p-6 shadow-lg transition-colors mb-6 ${
        dragOver
          ? 'border-amber-500 ring-2 ring-amber-500/30'
          : 'border-amber-500/40 dark:border-amber-500/30'
      }`}
    >
      {/* Top action bar (GD Atlas style) */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowLinkInput((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-[#111318] border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:border-amber-500/50 transition-colors cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5 text-amber-500" />
            Add Web Link
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-100 dark:bg-[#111318] border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 hover:border-amber-500/50 transition-colors cursor-pointer"
          >
            <Paperclip className="w-3.5 h-3.5 text-orange-500" />
            + Image / PDF / File
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,application/pdf"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                addFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="submit"
            title="Save note locally"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white shadow-sm shadow-amber-500/20 transition-colors cursor-pointer"
          >
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Save</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            title="Close editor"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800/40 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Inline Web Link adder */}
      {showLinkInput && (
        <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-slate-700/80 flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={newLinkName}
            onChange={(e) => setNewLinkName(e.target.value)}
            placeholder="Link title (optional)"
            className="sm:w-1/3 px-3 py-1.5 rounded-lg bg-white dark:bg-[#1B1E26] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
          />
          <input
            type="text"
            value={newLinkUrl}
            onChange={(e) => setNewLinkUrl(e.target.value)}
            placeholder="https://udemy.com/..."
            className="flex-1 px-3 py-1.5 rounded-lg bg-white dark:bg-[#1B1E26] border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
          />
          <button
            type="button"
            onClick={handleAddLink}
            className="inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add
          </button>
        </div>
      )}

      {/* Title input */}
      <div className="mt-4 pb-3 border-b border-slate-200 dark:border-slate-800">
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Lecture / Note Title..."
          className="gd-no-focus-outline w-full text-lg font-bold bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
        />
      </div>

      {/* Rich-text editor */}
      <div className="mt-4">
        <RichTextNoteEditor
          value={content}
          onChange={setContent}
          onPasteFiles={addFiles}
          minHeightClass="min-h-[190px]"
        />
      </div>

      {/* Quick Screenshot Paste / Drop Banner */}
      <div
        onClick={() => fileInputRef.current?.click()}
        className="mt-4 rounded-xl border border-dashed border-amber-500/40 bg-amber-500/5 hover:bg-amber-500/10 px-4 py-2.5 flex items-center justify-between gap-3 cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <Paperclip className="w-4 h-4 text-amber-500 shrink-0" />
          <span>
            Press <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-amber-500 font-semibold text-[11px]">Ctrl+V</kbd> anywhere to paste a screenshot, drag &amp; drop, or click to upload
          </span>
        </div>
        <span className="text-[11px] font-medium text-amber-500 shrink-0">
          {screenshots.length} attached
        </span>
      </div>

      {/* Attached Images & Files */}
      {screenshots.length > 0 && (() => {
        const imageShots = screenshots.filter((s) => s.mimeType !== 'application/pdf');
        const pdfShots = screenshots.filter((s) => s.mimeType === 'application/pdf');
        return (
          <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Attached Images &amp; Files (click image to zoom)
            </p>
            {imageShots.length > 0 && (() => {
              const lightboxImages: LightboxImage[] = imageShots.map((s) => ({
                url: s.dataUrl,
                caption: s.caption,
              }));
              return (
                <div className="flex flex-wrap items-start gap-3">
                  {imageShots.map((shot, idx) => (
                    <div
                      key={shot.id}
                      onClick={() => onPreviewImage(lightboxImages, idx)}
                      className="group relative w-fit max-w-full rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700/80 hover:border-amber-500/60 transition-all cursor-pointer"
                    >
                      <button
                        type="button"
                        title="Remove attachment"
                        onClick={(e) => {
                          e.stopPropagation();
                          setScreenshots((prev) => prev.filter((s) => s.id !== shot.id));
                        }}
                        className="absolute top-2 right-2 z-10 p-1.5 rounded-lg bg-slate-900/75 hover:bg-red-500 text-white backdrop-blur-sm transition-colors cursor-pointer shadow-sm"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <img
                        src={shot.dataUrl}
                        alt={shot.caption || 'Screenshot'}
                        className="block max-h-36 sm:max-h-40 w-auto max-w-full object-contain group-hover:scale-[1.01] transition-transform"
                      />
                    </div>
                  ))}
                </div>
              );
            })()}
            {pdfShots.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {pdfShots.map((shot) => (
                  <div
                    key={shot.id}
                    className="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-slate-700/80"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-9 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {shot.caption || 'Document.pdf'}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {formatBytes(shot.size) || 'PDF'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      title="Remove attachment"
                      onClick={(e) => {
                        e.stopPropagation();
                        setScreenshots((prev) => prev.filter((s) => s.id !== shot.id));
                      }}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* Attached Web Links */}
      {links.length > 0 && (
        <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
          {links.map((link) => (
            <div
              key={link.id}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#111318] border border-slate-200 dark:border-slate-700/80 text-xs"
            >
              <Globe className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-700 dark:text-slate-200 hover:text-amber-500 inline-flex items-center gap-1"
              >
                {link.title}
                <ExternalLink className="w-3 h-3 opacity-60" />
              </a>
              <button
                type="button"
                onClick={() => setLinks((prev) => prev.filter((l) => l.id !== link.id))}
                className="text-slate-400 hover:text-red-500 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Footer Save / Cancel */}
      <div className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          className="px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-white shadow-md shadow-amber-500/20 cursor-pointer"
        >
          {initialNote ? 'Update Note' : 'Save Note'}
        </button>
      </div>
    </form>
  );
};
