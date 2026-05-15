import { useState } from 'react';
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ideasApi, type IdeaListItem } from '../../api/ideas';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '../../components/ui/alert-dialog';

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  submitted:    { label: 'Submitted',    color: 'bg-primary-100 text-primary-700 ring-1 ring-inset ring-primary-300' },
  under_review: { label: 'Under Review', color: 'bg-warning-100 text-warning-600 ring-1 ring-inset ring-warning-500/30' },
  accepted:     { label: 'Accepted',     color: 'bg-success-100 text-success-700 ring-1 ring-inset ring-success-500/30' },
  rejected:     { label: 'Rejected',     color: 'bg-danger-100 text-danger-600 ring-1 ring-inset ring-danger-500/30' },
};

export default function SubmitterDashboard() {
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['my-ideas', page],
    queryFn: () => ideasApi.listMyIdeas(page, pageSize),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => ideasApi.deleteDraft(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-ideas'] });
    },
  });

  const drafts = data?.items.filter((i) => i.status === 'draft') ?? [];
  const submitted = data?.items.filter((i) => i.status !== 'draft') ?? [];
  const totalPages = data ? Math.ceil(data.total / pageSize) : 1;

  return (
    <div className="max-w-3xl mx-auto">
      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gradient-brand">My Ideas</h1>
          {data && (
            <p className="text-sm text-gray-500 mt-0.5">
              {data.total} {data.total === 1 ? 'submission' : 'submissions'} total
            </p>
          )}
        </div>
        <Link
          to="/submitter/ideas/new"
          className="inline-flex items-center gap-1.5 bg-gradient-brand text-white text-sm font-semibold px-4 py-2 rounded-lg hover:opacity-90 transition shadow-md shadow-primary-500/25"
        >
          <span className="text-base leading-none">+</span> New Idea
        </Link>
      </div>

      {/* States */}
      {isLoading && (
        <div className="flex items-center justify-center py-16 text-gray-400">
          <svg className="animate-spin h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
          Loading…
        </div>
      )}

      {isError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          Failed to load ideas. Please refresh.
        </div>
      )}

      {data && data.total === 0 && (
        <div className="text-center py-20 bg-white/70 backdrop-blur-sm rounded-2xl border border-dashed border-primary-200">
          <div className="text-4xl mb-4">&#128161;</div>
          <h3 className="font-semibold text-gray-900 mb-1">No ideas yet</h3>
          <p className="text-sm text-gray-500 mb-5">Submit your first idea and make an impact.</p>
          <Link
            to="/submitter/ideas/new"
            className="inline-flex items-center gap-1.5 bg-gradient-brand text-white text-sm font-semibold px-4 py-2 rounded-lg hover:opacity-90 transition shadow-md shadow-primary-500/25"
          >
            Submit your first idea
          </Link>
        </div>
      )}

      {/* Drafts section — US-025: shown above submitted ideas list */}
      {data && (
        <div className="mb-6">
          <h2 className="text-base font-semibold text-gray-700 mb-2">Drafts</h2>
          {drafts.length === 0 ? (
            <p className="text-sm text-gray-400 py-4 text-center bg-white border border-dashed border-gray-200 rounded-xl">
              No drafts
            </p>
          ) : (
            <div className="space-y-2">
              {drafts.map((draft: IdeaListItem) => (
                <div
                  key={draft.id}
                  className="flex items-center justify-between bg-white border border-gray-200 rounded-xl px-4 py-3.5"
                >
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 truncate">{draft.title}</h3>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {draft.category} · Last modified:{' '}
                      {draft.updated_at
                        ? new Date(draft.updated_at).toLocaleDateString()
                        : new Date(draft.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 ml-4 shrink-0">
                    <span className="text-xs px-2.5 py-0.5 rounded-full font-medium bg-gray-100 text-gray-600">
                      Draft
                    </span>
                    <Link
                      to={`/submitter/drafts/${draft.id}/edit`}
                      className="text-xs px-3 py-1.5 border border-gray-200 rounded-lg text-gray-600 hover:bg-gray-50 transition"
                    >
                      Edit
                    </Link>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <button className="text-xs px-3 py-1.5 border border-red-200 rounded-lg text-red-600 hover:bg-red-50 transition">
                          Delete
                        </button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete draft?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete &quot;{draft.title}&quot; and all its
                            attachments. This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteMutation.mutate(draft.id)}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Idea cards */}
      {data && submitted.length > 0 && (
        <>
          <h2 className="text-sm font-bold text-primary-600 uppercase tracking-wider mb-2 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary-500 inline-block" />
            Submitted
          </h2>
          <div className="space-y-2">
            {submitted.map((idea: IdeaListItem) => (
              <Link
                key={idea.id}
                to={`/submitter/ideas/${idea.id}`}
                className="flex items-center justify-between bg-white/80 backdrop-blur-sm border border-primary-100 border-l-4 border-l-primary-500 rounded-xl px-4 py-3.5 hover:shadow-card-colored hover:border-primary-300 transition-all group"
              >
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate group-hover:text-primary-700 transition-colors">
                    {idea.title}
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {idea.category} · {new Date(idea.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2 ml-4 shrink-0">
                  {idea.is_overdue && (
                    <span className="bg-warning-100 text-warning-600 ring-1 ring-inset ring-warning-500/30 text-xs px-2 py-0.5 rounded-full font-semibold">
                      ⚠ Overdue
                    </span>
                  )}
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                      STATUS_LABELS[idea.status]?.color ?? 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {STATUS_LABELS[idea.status]?.label ?? idea.status}
                  </span>
                  <svg className="w-4 h-4 text-primary-300 group-hover:text-primary-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </div>
              </Link>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1.5 border border-primary-200 rounded-lg text-sm text-primary-600 hover:bg-primary-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                ← Prev
              </button>
              <span className="px-3 py-1.5 text-sm text-gray-500">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 border border-primary-200 rounded-lg text-sm text-primary-600 hover:bg-primary-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
