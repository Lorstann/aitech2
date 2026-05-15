import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ideasApi } from '../../api/ideas';
import { CATEGORY_GUIDANCE } from '../../config/extraFieldLabels';
import FileDropZone from '../../components/attachments/FileDropZone';

// T013: canonical categories matching backend VALID_CATEGORIES
export const CATEGORIES = [
  'Cost Reduction',
  'Process Improvement',
  'Customer Experience',
  'Technology & Innovation',
  'People & Culture',
  'Other',
] as const;

type Category = (typeof CATEGORIES)[number];

export interface ExtraFieldConfig {
  key: string;
  label: string;
  type: 'text' | 'number' | 'boolean' | 'select';
  required?: boolean;
  options?: string[];
}

export const EXTRA_FIELD_CONFIGS: Record<Category, ExtraFieldConfig[]> = {
  'Cost Reduction': [
    { key: 'estimated_savings_usd', label: 'Estimated Savings (USD)', type: 'number' },
    { key: 'payback_period_months', label: 'Payback Period (months)', type: 'number' },
    { key: 'implementation_cost_usd', label: 'Implementation Cost (USD)', type: 'number' },
  ],
  'Process Improvement': [
    { key: 'affected_team', label: 'Affected Team', type: 'text', required: true },
    { key: 'time_saved_hours_per_week', label: 'Time Saved (hours/week)', type: 'number' },
    { key: 'involves_automation', label: 'Involves Automation', type: 'boolean' },
  ],
  'Customer Experience': [
    { key: 'customer_segment', label: 'Customer Segment', type: 'text', required: true },
    { key: 'satisfaction_metric', label: 'Satisfaction Metric', type: 'text' },
    { key: 'urgency', label: 'Urgency', type: 'select', required: true, options: ['low', 'medium', 'high'] },
  ],
  'Technology & Innovation': [
    { key: 'technology_stack', label: 'Technology Stack', type: 'text', required: true },
    { key: 'complexity', label: 'Complexity', type: 'select', required: true, options: ['low', 'medium', 'high'] },
    {
      key: 'requires_external_expertise',
      label: 'Requires External Expertise',
      type: 'boolean',
      required: true,
    },
  ],
  'People & Culture': [
    { key: 'affected_employee_group', label: 'Affected Employee Group', type: 'text', required: true },
    {
      key: 'hr_sub_category',
      label: 'HR Sub-category',
      type: 'select',
      required: true,
      options: ['wellbeing', 'learning', 'diversity', 'recognition', 'other'],
    },
    {
      key: 'scope',
      label: 'Scope',
      type: 'select',
      required: true,
      options: ['team', 'department', 'company-wide'],
    },
  ],
  Other: [{ key: 'additional_context', label: 'Additional Context', type: 'text' }],
};

// T012: Zod schema with superRefine for per-category extra field validation
const schema = z
  .object({
    title: z.string().min(1, 'Title is required').max(255, 'Title too long'),
    description: z.string().min(1, 'Description is required'),
    category: z.enum(CATEGORIES, { errorMap: () => ({ message: 'Select a valid category' }) }),
    expected_impact: z.string().min(1, 'Expected impact is required'),
    extra_fields: z.record(z.string(), z.unknown()).default({}),
  })
  .superRefine((data, ctx) => {
    const configs = EXTRA_FIELD_CONFIGS[data.category as Category] ?? [];
    for (const field of configs) {
      if (!field.required) continue;
      const value = (data.extra_fields as Record<string, unknown>)[field.key];
      if (value === undefined || value === null || value === '') {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${field.label} is required`,
          path: ['extra_fields', field.key],
        });
      }
    }
  });

type FormValues = z.infer<typeof schema>;

export default function IdeaForm() {
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState<string | null>(null);
  // US-021: multi-file selection state managed by FileDropZone
  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([]);
  // US-024: track whether the user is saving as draft or submitting
  const [intent, setIntent] = useState<'draft' | 'submit'>('submit');

  const {
    register,
    handleSubmit,
    watch,
    resetField,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { extra_fields: {} },
  });

  const watchedCategory = watch('category');

  // T014: reset extra_fields whenever category changes
  useEffect(() => {
    if (watchedCategory) {
      resetField('extra_fields', { defaultValue: {} });
    }
  }, [watchedCategory, resetField]);

  const mutation = useMutation({
    mutationFn: async (data: FormValues) => {
      // T014: coerce extra field types before sending to API
      const rawExtra = (data.extra_fields ?? {}) as Record<string, unknown>;
      const configs = EXTRA_FIELD_CONFIGS[data.category as Category] ?? [];
      const cleanExtra: Record<string, unknown> = {};
      for (const field of configs) {
        const raw = rawExtra[field.key];
        if (raw === undefined || raw === null || raw === '') continue;
        if (field.type === 'number') {
          const n = Number(raw);
          if (!Number.isNaN(n)) cleanExtra[field.key] = n;
        } else if (field.type === 'boolean') {
          cleanExtra[field.key] = raw === 'true' || raw === true;
        } else {
          cleanExtra[field.key] = raw;
        }
      }

      await ideasApi.createIdea({
        title: data.title,
        description: data.description,
        category: data.category,
        expected_impact: data.expected_impact,
        extra_fields: Object.keys(cleanExtra).length > 0 ? cleanExtra : undefined,
        attachments: attachmentFiles,  // US-021
        intent,  // US-024
      });
      return;
    },
    onSuccess: () => navigate('/submitter'),
    onError: (err: unknown) => {
      // US-024 AC-4: form fields and files remain intact on error (state is not cleared)
      const detail = (err as { response?: { data?: { detail?: unknown } } })?.response?.data
        ?.detail;
      if (Array.isArray(detail)) {
        setSubmitError(detail.map((e: { msg?: string }) => e.msg ?? '').join('; '));
      } else {
        setSubmitError((detail as string) ?? 'Failed to submit idea. Please try again.');
      }
    },
  });

  const onSubmit = (data: FormValues) => {
    setSubmitError(null);
    mutation.mutate(data);
  };

  // US-024: Save Draft — relax validation so only title+category are enforced
  const handleSaveDraft = () => {
    setIntent('draft');
    setSubmitError(null);
    const rawExtra = (watch('extra_fields') ?? {}) as Record<string, unknown>;
    ideasApi
      .createIdea({
        title: watch('title') || '',
        description: watch('description') || '',
        category: watch('category') || '',
        expected_impact: watch('expected_impact') || '',
        extra_fields: Object.keys(rawExtra).length > 0 ? rawExtra : undefined,
        attachments: attachmentFiles,
        intent: 'draft',
      })
      .then(() => navigate('/submitter'))
      .catch((err: unknown) => {
        const detail = (err as { response?: { data?: { detail?: unknown } } })?.response?.data
          ?.detail;
        if (Array.isArray(detail)) {
          setSubmitError(detail.map((e: { msg?: string }) => e.msg ?? '').join('; '));
        } else {
          setSubmitError((detail as string) ?? 'Failed to save draft. Please try again.');
        }
      });
  };

  const currentConfigs = watchedCategory
    ? EXTRA_FIELD_CONFIGS[watchedCategory as Category]
    : undefined;

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Submit a New Idea</h1>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <div>
          <label className="block text-sm font-medium mb-1">Title *</label>
          <input
            {...register('title')}
            className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder="A concise idea title"
          />
          {errors.title && <p className="text-red-500 text-sm mt-1">{errors.title.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Description *</label>
          <textarea
            {...register('description')}
            rows={4}
            className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder="Describe your idea in detail"
          />
          {errors.description && (
            <p className="text-red-500 text-sm mt-1">{errors.description.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Category *</label>
          <select
            {...register('category')}
            className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">-- Select a category --</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {errors.category && (
            <p className="text-red-500 text-sm mt-1">{errors.category.message}</p>
          )}
        </div>

        {/* T013: dynamic per-category extra fields */}
        {currentConfigs && currentConfigs.length > 0 && (
          <div className="border rounded p-4 space-y-4 bg-muted/30">
            <div>
              <h2 className="text-sm font-semibold mb-1">Category Details</h2>
              {CATEGORY_GUIDANCE[watchedCategory] && (
                <p className="text-xs text-muted-foreground">
                  {CATEGORY_GUIDANCE[watchedCategory]}
                </p>
              )}
            </div>
            {currentConfigs.map((field) => {
              const fieldPath = `extra_fields.${field.key}` as const;
              const fieldError = (
                errors.extra_fields as Record<string, { message?: string }> | undefined
              )?.[field.key];

              return (
                <div key={field.key}>
                  <label className="block text-sm font-medium mb-1">
                    {field.label}
                    {field.required && ' *'}
                  </label>

                  {field.type === 'select' && field.options ? (
                    <select
                      {...register(fieldPath)}
                      className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    >
                      <option value="">-- Select --</option>
                      {field.options.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt.charAt(0).toUpperCase() + opt.slice(1)}
                        </option>
                      ))}
                    </select>
                  ) : field.type === 'boolean' ? (
                    <select
                      {...register(fieldPath)}
                      className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    >
                      <option value="">-- Select --</option>
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </select>
                  ) : field.type === 'number' ? (
                    <input
                      type="number"
                      step="any"
                      min="0"
                      {...register(fieldPath)}
                      className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  ) : (
                    <input
                      type="text"
                      {...register(fieldPath)}
                      className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                    />
                  )}

                  {fieldError && (
                    <p className="text-red-500 text-sm mt-1">{fieldError.message}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div>
          <label className="block text-sm font-medium mb-1">Expected Impact *</label>
          <textarea
            {...register('expected_impact')}
            rows={3}
            className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder="What impact do you expect this idea to have?"
          />
          {errors.expected_impact && (
            <p className="text-red-500 text-sm mt-1">{errors.expected_impact.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">
            Attachments (optional, up to 5 files, 10 MB each)
          </label>
          {/* US-021/US-023: FileDropZone replaces single file input */}
          <FileDropZone files={attachmentFiles} onChange={setAttachmentFiles} />
        </div>

        {submitError && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {submitError}
          </div>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={mutation.isPending}
            className="flex-1 bg-gray-100 text-gray-700 py-2 px-4 rounded hover:bg-gray-200 disabled:opacity-50 border border-gray-300"
          >
            Save Draft
          </button>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="flex-1 bg-primary-600 text-white py-2 px-4 rounded hover:bg-primary-700 disabled:opacity-50"
          >
            {mutation.isPending && intent === 'submit' ? 'Submitting...' : 'Submit Idea'}
          </button>
        </div>
      </form>
    </div>
  );
}
