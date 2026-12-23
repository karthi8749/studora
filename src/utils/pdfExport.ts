import { Note } from '../types';

export interface PdfExportOptions {
  categoryHeading: string;
  sideHeading: string;
  notes: Note[];
  includeTimestamps: boolean;
  includeLinks: boolean;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderInlineMarkdown(text: string): string {
  let out = escapeHtml(text);
  out = out.replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/__([^_\n]+?)__/g, '<u>$1</u>');
  out = out.replace(/~~([^~\n]+?)~~/g, '<del>$1</del>');
  out = out.replace(/`([^`\n]+?)`/g, '<code>$1</code>');
  out = out.replace(/\*([^*\n]+?)\*/g, '<em>$1</em>');
  return out;
}

function renderMarkdownToPrintHtml(content: string): string {
  if (!content.trim()) return '';
  const lines = content.split(/\r?\n/);
  const parts: string[] = [];
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) {
      parts.push('</ul>');
      inUl = false;
    }
    if (inOl) {
      parts.push('</ol>');
      inOl = false;
    }
  };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      closeLists();
      parts.push('<div class="spacer"></div>');
      continue;
    }

    const headingMatch = rawLine.match(/^\s*(#{1,3})\s+(.*)$/);
    if (headingMatch) {
      closeLists();
      const level = headingMatch[1].length;
      const tag = level === 1 ? 'h3' : 'h4';
      parts.push(`<${tag} class="md-h">${renderInlineMarkdown(headingMatch[2])}</${tag}>`);
      continue;
    }

    const checkMatch = rawLine.match(/^\s*[-*]\s+\[([ xX])\]\s*(.*)$/);
    if (checkMatch) {
      closeLists();
      const checked = checkMatch[1].toLowerCase() === 'x';
      parts.push(
        `<div class="checklist-item ${checked ? 'checked' : ''}"><span class="checkbox">${
          checked ? '✓' : ''
        }</span><span>${renderInlineMarkdown(checkMatch[2])}</span></div>`
      );
      continue;
    }

    const ulMatch = rawLine.match(/^\s*[-*•]\s+(.*)$/);
    if (ulMatch) {
      if (inOl) {
        parts.push('</ol>');
        inOl = false;
      }
      if (!inUl) {
        parts.push('<ul>');
        inUl = true;
      }
      parts.push(`<li>${renderInlineMarkdown(ulMatch[1])}</li>`);
      continue;
    }

    const olMatch = rawLine.match(/^\s*\d+\.\s+(.*)$/);
    if (olMatch) {
      if (inUl) {
        parts.push('</ul>');
        inUl = false;
      }
      if (!inOl) {
        parts.push('<ol>');
        inOl = true;
      }
      parts.push(`<li>${renderInlineMarkdown(olMatch[1])}</li>`);
      continue;
    }

    const quoteMatch = rawLine.match(/^\s*>\s*(.*)$/);
    if (quoteMatch) {
      closeLists();
      parts.push(`<blockquote>${renderInlineMarkdown(quoteMatch[1])}</blockquote>`);
      continue;
    }

    closeLists();
    parts.push(`<p>${renderInlineMarkdown(rawLine)}</p>`);
  }

  closeLists();
  return parts.join('');
}

export function printNotesAsPdf(options: PdfExportOptions): void {
  const { categoryHeading, sideHeading, notes, includeTimestamps, includeLinks } = options;

  const notesHtml = notes
    .map((note, idx) => {
      const imageShots = note.screenshots.filter((s) => s.mimeType !== 'application/pdf');
      const imagesHtml =
        imageShots.length > 0
          ? `<div class="screenshots-grid">${imageShots
              .map(
                (shot) => `
              <figure class="screenshot-item">
                <img src="${shot.dataUrl}" alt="${escapeHtml(shot.caption || 'Screenshot')}" />
                ${
                  shot.caption
                    ? `<figcaption>${escapeHtml(shot.caption)}</figcaption>`
                    : ''
                }
              </figure>`
              )
              .join('')}</div>`
          : '';

      const linksHtml =
        includeLinks && note.links && note.links.length > 0
          ? `<div class="links-row">${note.links
              .map(
                (l) =>
                  `<span class="link-pill">${escapeHtml(l.title)}: ${escapeHtml(l.url)}</span>`
              )
              .join('')}</div>`
          : '';

      const timestampHtml = includeTimestamps
        ? `<div class="note-meta">Updated ${escapeHtml(
            new Date(note.updatedAt).toLocaleString()
          )}</div>`
        : '';

      return `
        <section class="note-card">
          <div class="note-header">
            <span class="note-num">${idx + 1}.</span>
            <div class="note-title-wrap">
              <h2 class="note-title">${escapeHtml(note.title)}</h2>
              ${timestampHtml}
            </div>
          </div>
          ${note.content ? `<div class="note-body">${renderMarkdownToPrintHtml(note.content)}</div>` : ''}
          ${imagesHtml}
          ${linksHtml}
        </section>
      `;
    })
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(categoryHeading || 'Studora Notes')}</title>
  <style>
    @page {
      size: A4;
      margin: 0;
    }
    * {
      box-sizing: border-box;
    }
    body {
      margin: 0;
      padding: 0 14mm;
      font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #0f172a;
      background: #ffffff;
      line-height: 1.5;
      font-size: 13px;
    }
    .page-table {
      width: 100%;
      border-collapse: collapse;
    }
    .page-table thead {
      display: table-header-group;
    }
    .page-table tfoot {
      display: table-footer-group;
    }
    .page-margin-spacer {
      height: 14mm;
    }
    .doc-header {
      border-left: 5px solid #f59e0b;
      padding: 4px 0 6px 14px;
      margin-bottom: 18px;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 12px;
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 16px;
    }
    .doc-title {
      margin: 0;
      font-size: 22px;
      font-weight: 800;
      color: #0f172a;
      letter-spacing: -0.02em;
    }
    .doc-side-heading {
      margin: 4px 0 0;
      font-size: 13px;
      font-weight: 600;
      color: #b45309;
    }
    .doc-meta {
      text-align: right;
      font-size: 11px;
      color: #64748b;
      white-space: nowrap;
    }
    .note-card {
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 14px 16px;
      margin-bottom: 14px;
      background: #ffffff;
    }
    .note-header {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      margin-bottom: 8px;
      break-after: avoid;
    }
    .note-num {
      font-weight: 800;
      font-size: 15px;
      color: #d97706;
    }
    .note-title {
      margin: 0;
      font-size: 15px;
      font-weight: 700;
      color: #0f172a;
    }
    .note-meta {
      font-size: 11px;
      color: #64748b;
      margin-top: 2px;
    }
    .note-body {
      font-size: 13px;
      color: #1e293b;
    }
    .note-body p {
      margin: 0 0 6px;
    }
    .note-body .spacer {
      height: 6px;
    }
    .note-body .md-h {
      margin: 8px 0 4px;
      font-size: 14px;
      font-weight: 700;
      color: #0f172a;
    }
    .note-body ul, .note-body ol {
      margin: 4px 0 8px;
      padding-left: 20px;
    }
    .note-body li {
      margin-bottom: 3px;
    }
    .note-body blockquote {
      margin: 6px 0;
      padding-left: 10px;
      border-left: 3px solid #f59e0b;
      color: #475569;
      font-style: italic;
    }
    .note-body code {
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      border-radius: 4px;
      padding: 1px 4px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11.5px;
    }
    .checklist-item {
      display: flex;
      align-items: flex-start;
      gap: 7px;
      margin-bottom: 4px;
    }
    .checklist-item.checked span:last-child {
      text-decoration: line-through;
      color: #64748b;
    }
    .checkbox {
      width: 13px;
      height: 13px;
      border: 1.5px solid #d97706;
      border-radius: 3px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      font-weight: 700;
      color: #ffffff;
      background: transparent;
      margin-top: 2px;
      flex-shrink: 0;
    }
    .checklist-item.checked .checkbox {
      background: #d97706;
    }
    .screenshots-grid {
      margin-top: 10px;
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 10px;
    }
    .screenshot-item {
      margin: 0;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      overflow: hidden;
      background: #f8fafc;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    .screenshot-item img {
      display: block;
      width: 100%;
      max-height: 260px;
      object-fit: contain;
      background: #ffffff;
    }
    .screenshot-item figcaption {
      font-size: 10.5px;
      color: #475569;
      padding: 4px 8px;
      border-top: 1px solid #e2e8f0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .links-row {
      margin-top: 8px;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .link-pill {
      font-size: 11px;
      color: #334155;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 2px 8px;
    }
  </style>
</head>
<body>
  <table class="page-table">
    <thead><tr><td><div class="page-margin-spacer"></div></td></tr></thead>
    <tfoot><tr><td><div class="page-margin-spacer"></div></td></tr></tfoot>
    <tbody>
      <tr>
        <td>
          <header class="doc-header">
            <div>
              <h1 class="doc-title">${escapeHtml(categoryHeading || 'Study Notes')}</h1>
              ${
                sideHeading.trim()
                  ? `<p class="doc-side-heading">${escapeHtml(sideHeading.trim())}</p>`
                  : ''
              }
            </div>
            <div class="doc-meta">
              <div><strong>Studora</strong></div>
              <div>${notes.length} ${notes.length === 1 ? 'note' : 'notes'} • ${escapeHtml(
                new Date().toLocaleDateString()
              )}</div>
            </div>
          </header>
          <main>${notesHtml}</main>
        </td>
      </tr>
    </tbody>
  </table>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const triggerPrint = () => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1000);
  };

  // Wait for embedded images to finish decoding before printing
  const imgs = Array.from(doc.images);
  if (imgs.length === 0) {
    setTimeout(triggerPrint, 100);
  } else {
    Promise.all(
      imgs.map((img) =>
        img.complete
          ? Promise.resolve()
          : new Promise<void>((resolve) => {
              img.onload = () => resolve();
              img.onerror = () => resolve();
            })
      )
    ).then(() => setTimeout(triggerPrint, 120));
  }
}
