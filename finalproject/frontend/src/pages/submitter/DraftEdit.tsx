import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { ideasApi } from '../../api/ideas';
import { filesApi, type AttachmentListItem } from '../../api/files';
import { CATEGORY_GUIDANCE } from '../../config/extraFieldLabels';
import FileDropZone from '../../components/attachments/FileDropZone';
import { CATEGORIES, EXTRA_FIELD_CONFIGS } from './IdeaForm';

type Category = (typeof CATEGORIES)[number];

// Zod schema — description and expected_impact optional for draft saves
const schema = z
  .object({
    title: z.string().min(1, 'Title is required').max(255, 'Title too long'),
    description: z.string().default(''),
    category: z.enum(CATEGORIES, { errorMap: () => ({ message: 'Select a valid category' }) }),
    expected_impact: z.string().default(''),
    extra_fields: z.record(z.string(), z.unknown()).default({}),
  });

type FormValues = z.infer<typeof schema>;

export default function DraftEdit() {
  const { id } = useParams<{ id: string }>();
  const ideaId = Number(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [saveError, setSaveError] = useState<string | null>(null);
  const [newFiles, setNewFiles] = useState<File[]>([]);
  const [attachmentsToRemove, setAttachmentsToRemove] = useState<number[]>([]);

  const { data: idea, isLoading } = useQuery({
    queryKey: ['idea', ideaId],
    queryFn: () => ideasApi.getIdea(ideaId),
    enabled: !Number.isNaN(ideaId),
  });

  const { data: attachments = [] } = useQuery({
    queryKey: ['idea-attachments', ideaId],
    queryFn: () => filesApi.listAttachments(ideaId),
    enabled: !Number.isNaN(ideaId),
  });

  const {
    register,
    handleSubmit,
    reset,
    watch,
    resetField,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { extra_fields: {} },
  });

  // Populate form once idea data arrives
  useEffect(() => {
    if (idea) {
      reset({
        title: idea.title,
        description: idea.description ?? '',
        category: idea.category as Category,
        expected_impact: idea.expected_impact ?? '',
        extra_fields: (idea.extra_fields ?? {}) as Record<string, unknown>,
      });
    }
  }, [idea, reset]);

  const watchedCategory = watch('category');

  // Reset extra_fields when category changes (AC-3: form resets on category switch)
  useEffect(() => {
    if (watchedCategory) {
      resetField('extra_fields', { defaultValue: {} });
    }
  }, [watchedCategory, resetField]);

  const mutation = useMutation({
    mutationFn: async ({ values, intent }: { values: FormValues; intent: 'draft' | 'submit' }) => {
      const rawExtra = (values.extra_fields ?? {}) as Record<string, unknown>;
      const configs = EXTRA_FIELD_CONFIGS[values.category as Category] ?? [];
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

      return ideasApi.saveDraft(ideaId, {
        title: values.title,
        category: values.category,
        description: values.description || undefined,
        expected_impact: values.expected_impact || undefined,
        extra_fields: Object.keys(cleanExtra).length > 0 ? cleanExtra : undefined,
        intent,
        attachments_to_remove: attachmentsToRemove,
        attachments: newFiles,
      });
    },
    onSuccess: (_, { intent }) => {
      queryClient.invalidateQueries({ queryKey: ['my-ideas'] });
      queryClient.invalidateQueries({ queryKey: ['idea', ideaId] });
      queryClient.invalidateQueries({ queryKey: ['idea-attachments', ideaId] });
      if (intent === 'submit') {
        navigate('/submitter');
      } else {
        // Stay on page, show success briefly
        setNewFiles([]);
        setAttachmentsToRemove([]);
      }
    },
    onError: (err: unknown) => {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to save draft. Please try again.';
      setSaveError(msg);
    },
  });

  const handleSaveDraft = handleSubmit((values) => {
    setSaveError(null);
    mutation.mutate({ values, intent: 'draft' });
  });

  const handleSubmitIdea = handleSubmit((values) => {
    // Client-side validation for submit
    if (!values.description) {
      setSaveError('Description is required to submit.');
      return;
    }
    if (!values.expected_impact) {
      setSaveError('Expected impact is required to submit.');
      return;
    }
    setSaveError(null);
    mutation.mutate({ values, intent: 'submit' });
  });

  const toggleRemoveAttachment = (attId: number) => {
    setAttachmentsToRemove((prev) =>
      prev.includes(attId) ? prev.filter((i) => i !== attId) : [...prev, attId],
    );
  };

  const existingKept = (attachments as AttachmentListItem[]).filter(
    (a) => !attachmentsToRemove.includes(a.id),
  );
  const maxNewFiles = 5 - existingKept.length;

  const categoryConfigs = watchedCategory
    ? (EXTRA_FIELD_CONFIGS[watchedCategory as Category] ?? [])
    : [];
  const guidanceEntry = watchedCategory
    ? CATEGORY_GUIDANCE[watchedCategory as keyof typeof CATEGORY_GUIDANCE]
    : null;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20 text-gray-400">Loading…</div>
    );
  }

  if (!idea) {
    return (
      <div className="text-center py-20 text-gray-500">Draft not found.</div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-10">
        <div className="mb-6">
          <h1 className="text-xl font-semibold text-gray-900">Edit Draft</h1>
          <p className="text-sm text-gray-500 mt-1">
            Save changes without submitting, or submit when ready.
          </p>
        </div>

        {saveError && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 mb-4">
            {saveError}
          </div>
        )}

        <form className="space-y-5">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="title">
              Title <span className="text-red-500">*</span>
            </label>
            <input
              id="title"
              {...register('title')}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
              placeholder="Brief, descriptive title"
            />
            {errors.title && (
              <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>
            )}
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="category">
              Category <span className="text-red-500">*</span>
            </label>
            <select
              id="category"
              {...register('category')}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300 bg-white"
            >
              <option value="">Select a category…</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {errors.category && (
              <p className="mt-1 text-xs text-red-600">{errors.category.message}</p>
            )}
            {guidanceEntry && (
              <p className="mt-1 text-xs text-gray-500">{guidanceEntry.description}</p>
            )}
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1" htmlFor="description">
              Description
            </label>
            <textarea
              id="description"
              {...register('description')}
              rows={4}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
              placeholder="What problem does this solve?"
            />
          </div>

          {/* Expected Impact */}
          <div>
            <label
              className="block text-sm font-medium text-gray-700 mb-1"
              htmlFor="expected_impact"
            >
              Expected Impact
            </label>
            <textarea
              id="expected_impact"
              {...register('expected_impact')}
              rows={3}
              className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
              placeholder="What outcomes do you expect?"
            />
          </div>

          {/* Dynamic extra fields */}
          {categoryConfigs.length > 0 && (
            <div className="rounded-xl border border-gray-100 bg-white p-4 space-y-4">
              <h3 className="text-sm font-semibold text-gray-700">
                Additional Details for {watchedCategory}
              </h3>
              {categoryConfigs.map((field) => (
                <div key={field.key}>
                  <label
                    className="block text-sm font-medium text-gray-700 mb-1"
                    htmlFor={`extra-${field.key}`}
                  >
                    {field.label}
                    {field.required && <span className="text-red-500 ml-1">*</span>}
                  </label>
                  {field.type === 'select' ? (
                    <select
                      id={`extra-${field.key}`}
                      {...register(`extra_fields.${field.key}`)}
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300 bg-white"
                    >
                      <option value="">Select…</option>
                      {field.options?.map((o) => (
                        <option key={o} value={o}>
                          {o}
                        </option>
                      ))}
                    </select>
                  ) : field.type === 'boolean' ? (
                    <select
                      id={`extra-${field.key}`}
                      {...register(`extra_fields.${field.key}`)}
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300 bg-white"
                    >
                      <option value="">Select…</option>
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </select>
                  ) : (
                    <input
                      id={`extra-${field.key}`}
                      type={field.type === 'number' ? 'number' : 'text'}
                      {...register(`extra_fields.${field.key}`)}
                      className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-300"
                    />
                  )}
                  {errors.extra_fields?.[field.key] && (
                    <p className="mt-1 text-xs text-red-600">
                      {errors.extra_fields[field.key]?.message as string}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Existing attachments */}
          {(attachments as AttachmentListItem[]).length > 0 && (
            <div>
              <h3 className="text-sm font-medium text-gray-700 mb-2">Existing Attachments</h3>
              <ul className="space-y-1.5">
                {(attachments as AttachmentListItem[]).map((att) => (
                  <li
                    key={att.id}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-sm ${
                      attachmentsToRemove.includes(att.id)
                        ? 'border-red-200 bg-red-50 text-red-500 line-through'
                        : 'border-gray-200 bg-white text-gray-700'
                    }`}
                  >
                    <span className="truncate">{att.display_filename}</span>
                    <button
                      type="button"
                      onClick={() => toggleRemoveAttachment(att.id)}
                      className="ml-3 text-xs text-gray-400 hover:text-red-500 transition"
                    >
                      {attachmentsToRemove.includes(att.id) ? 'Undo' : '×'}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* New file upload */}
          {maxNewFiles > 0 && (
            <FileDropZone
              files={newFiles}
              onChange={setNewFiles}
              maxFiles={maxNewFiles}
            />
          )}

          {/* Action buttons */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={handleSaveDraft}
              disabled={mutation.isPending}
              className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition disabled:opacity-50"
            >
              {mutation.isPending ? 'Saving…' : 'Save Draft'}
            </button>
            <button
              type="button"
              onClick={handleSubmitIdea}
              disabled={mutation.isPending}
              className="flex-1 rounded-lg bg-primary-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-700 transition disabled:opacity-50"
            >
              {mutation.isPending ? 'Submitting…' : 'Submit Idea'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
