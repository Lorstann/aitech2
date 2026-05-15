/**
 * AttachmentCard — US-022
 *
 * Displays a single attachment with filename, file size and a download link.
 */
import type { AttachmentListItem } from '../../api/files';
import { filesApi } from '../../api/files';

interface Props {
  attachment: AttachmentListItem;
}

/** Return a simple icon string based on MIME type. */
function mimeIcon(mime: string): string {
  if (mime === 'application/pdf') return '📄';
  if (mime.startsWith('image/')) return '🖼';
  if (mime.includes('word')) return '📝';
  return '📎';
}

export default function AttachmentCard({ attachment }: Props) {
  const sizeKb = (attachment.file_size_bytes / 1024).toFixed(1);
  const downloadHref = filesApi.downloadUrl(attachment.id);

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm">
      <div className="flex items-center gap-2 min-w-0">
        <span aria-hidden="true">{mimeIcon(attachment.mime_type)}</span>
        <span className="truncate text-gray-700 font-medium">{attachment.display_filename}</span>
        <span className="shrink-0 text-gray-400 text-xs">({sizeKb} KB)</span>
      </div>
      <a
        href={downloadHref}
        download={attachment.display_filename}
        className="shrink-0 text-xs text-primary-600 hover:text-primary-700 font-medium whitespace-nowrap transition-colors"
        aria-label={`Download ${attachment.display_filename}`}
      >
        Download ↓
      </a>
    </div>
  );
}
