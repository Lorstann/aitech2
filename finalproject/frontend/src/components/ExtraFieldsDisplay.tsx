import { EXTRA_FIELD_LABELS } from '@/config/extraFieldLabels';

interface ExtraFieldsDisplayProps {
  extraFields: Record<string, unknown>;
}

/**
 * Renders a definition list of per-category extra fields.
 * Returns null when extraFields is empty so callers need no guard.
 */
export function ExtraFieldsDisplay({ extraFields }: ExtraFieldsDisplayProps) {
  const entries = Object.entries(extraFields).filter(([, v]) => v !== null && v !== undefined);

  if (entries.length === 0) return null;

  return (
    <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
      {entries.map(([key, value]) => (
        <div key={key} className="flex flex-col">
          <dt className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
            {EXTRA_FIELD_LABELS[key] ?? key}
          </dt>
          <dd className="mt-1 text-sm text-foreground">
            {formatFieldValue(value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function formatFieldValue(value: unknown): string {
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (value === null || value === undefined) return '—';
  return String(value);
}
