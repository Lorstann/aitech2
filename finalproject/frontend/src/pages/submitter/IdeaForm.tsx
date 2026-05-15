import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ideasApi } from '../../api/ideas';

const CATEGORIES = [
  'Cost Reduction',
  'Process Improvement',
  'Customer Experience',
  'Revenue Growth',
  'Technology',
  'Culture & People',
];

const schema = z.object({
  title: z.string().min(1, 'Title is required').max(255, 'Title too long'),
  description: z.string().min(1, 'Description is required'),
  category: z.enum(CATEGORIES as [string, ...string[]], { errorMap: () => ({ message: 'Select a valid category' }) }),
  expected_impact: z.string().min(1, 'Expected impact is required'),
  attachment: z.instanceof(File).optional(),
});

type FormValues = z.infer<typeof schema>;

export default function IdeaForm() {
  const navigate = useNavigate();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { register, handleSubmit, formState: { errors } } = useForm<FormValues>({
    resolver: zodResolver(schema),
  });

  const mutation = useMutation({
    mutationFn: async (data: FormValues) => {
      const idea = await ideasApi.createIdea({
        title: data.title,
        description: data.description,
        category: data.category,
        expected_impact: data.expected_impact,
      });
      if (data.attachment) {
        await ideasApi.uploadAttachment(idea.id, data.attachment);
      }
      return idea;
    },
    onSuccess: () => navigate('/submitter'),
    onError: (err: unknown) => {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      setSubmitError(msg ?? 'Failed to submit idea. Please try again.');
    },
  });

  const onSubmit = (data: FormValues) => {
    setSubmitError(null);
    mutation.mutate(data);
  };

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
          {errors.description && <p className="text-red-500 text-sm mt-1">{errors.description.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Category *</label>
          <select
            {...register('category')}
            className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="">-- Select a category --</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          {errors.category && <p className="text-red-500 text-sm mt-1">{errors.category.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Expected Impact *</label>
          <textarea
            {...register('expected_impact')}
            rows={3}
            className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder="What impact do you expect this idea to have?"
          />
          {errors.expected_impact && <p className="text-red-500 text-sm mt-1">{errors.expected_impact.message}</p>}
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">Attachment (optional, max 10 MB)</label>
          <input
            type="file"
            {...register('attachment', {
              setValueAs: (files: FileList | null) => (files && files.length > 0 ? files[0] : undefined),
            })}
            className="w-full border rounded px-3 py-2"
          />
        </div>

        {submitError && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded">
            {submitError}
          </div>
        )}

        <button
          type="submit"
          disabled={mutation.isPending}
          className="w-full bg-primary-600 text-white py-2 px-4 rounded hover:bg-primary-700 disabled:opacity-50"
        >
          {mutation.isPending ? 'Submitting...' : 'Submit Idea'}
        </button>
      </form>
    </div>
  );
}
