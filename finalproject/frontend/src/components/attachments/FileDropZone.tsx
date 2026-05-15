/**
 * FileDropZone — US-021/US-023
 *
 * A multi-file upload input supporting:
 *  - Click-to-browse (FR-001a, US-021)
 *  - Drag-and-drop (FR-001b, US-023)
 *  - Client-side max-5-file guard (FR-002)
 *  - Displays selected file list with remove button
 */
import { useRef, useState } from 'react';

const MAX_FILES = 5;
const ACCEPTED_TYPES = '.png,.jpg,.jpeg,.pdf,.docx';

interface Props {
  files: File[];
  onChange: (files: File[]) => void;
  /** Override the default 5-file maximum (e.g. when some slots are taken by existing uploads) */
  maxFiles?: number;
}

export default function FileDropZone({ files, onChange, maxFiles = MAX_FILES }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [maxError, setMaxError] = useState<string | null>(null);

  const mergeFiles = (incoming: FileList | File[]) => {
    const arr = Array.from(incoming);
    const merged = [...files, ...arr];
    if (merged.length > maxFiles) {
      setMaxError(`Maximum ${maxFiles} files allowed`);
      return;
    }
    setMaxError(null);
    onChange(merged);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      mergeFiles(e.target.files);
      // Reset the input so the same file can be re-selected after removal
      e.target.value = '';
    }
  };

  const handleRemove = (index: number) => {
    setMaxError(null);
    onChange(files.filter((_, i) => i !== index));
  };

  // US-023: drag handlers
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    // Only leave if the pointer moves outside the zone itself (not into a child)
    if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) {
      setIsDragging(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) {
      if (files.length >= MAX_FILES) {
        setMaxError(`Maximum ${MAX_FILES} files already selected`);
        return;
      }
      mergeFiles(e.dataTransfer.files);
    }
  };

  return (
    <div>
      {/* Drop zone */}
      <div
        onClick={() => inputRef.current?.click()}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
        aria-label="File upload area"
        className={[
          'cursor-pointer border-2 border-dashed rounded-lg px-4 py-6 text-center transition-colors select-none',
          isDragging
            ? 'border-primary-500 bg-primary-50'
            : 'border-gray-300 hover:border-gray-400 bg-gray-50',
        ].join(' ')}
      >
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPTED_TYPES}
          className="hidden"
          onChange={handleInputChange}
          data-testid="file-input"
        />
        <p className="text-sm text-gray-500">
          <span className="font-medium text-primary-600">Click to browse</span> or drag &amp; drop
        </p>
        <p className="text-xs text-gray-400 mt-1">
          PNG, JPG, PDF, DOCX — up to {MAX_FILES} files, 10 MB each
        </p>
      </div>

      {/* Client-side max-file error */}
      {maxError && (
        <p className="text-red-500 text-sm mt-1" role="alert">
          {maxError}
        </p>
      )}

      {/* Selected file list */}
      {files.length > 0 && (
        <ul className="mt-3 space-y-1.5" aria-label="Selected files">
          {files.map((file, i) => (
            <li
              key={`${file.name}-${i}`}
              className="flex items-center justify-between gap-2 text-sm bg-white border border-gray-200 rounded px-3 py-1.5"
            >
              <span className="truncate text-gray-700">
                📎 {file.name}
                <span className="ml-2 text-gray-400 text-xs">
                  ({(file.size / 1024).toFixed(1)} KB)
                </span>
              </span>
              <button
                type="button"
                onClick={() => handleRemove(i)}
                className="shrink-0 text-gray-400 hover:text-red-500 transition-colors"
                aria-label={`Remove ${file.name}`}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
