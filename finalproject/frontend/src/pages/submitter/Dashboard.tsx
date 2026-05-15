import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ideasApi, type IdeaListItem } from '../../api/ideas';

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  submitted: { label: 'Submitted', color: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200' },
  under_review: { label: 'Under Review', color: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200' },
  accepted: { label: 'Accepted', color: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200' },
  rejected: { label: 'Rejected', color: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200' },
};

export default function SubmitterDashboard() {
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const { data, isLoading, isError } = useQuery({
    queryKey: ['my-ideas', page],
    queryFn: () => ideasApi.listMyIdeas(page, pageSize),
  });

  const totalPages = data ? Math.ceil(data.total / pageSize) : 1;

  return (
    <div className="max-w-3xl mx-auto">
      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">My Ideas</h1>
          {data && (
            <p className="text-sm text-gray-500 mt-0.5">
              {data.total} {data.total === 1 ? 'submission' : 'submissions'} total
            </p>
          )}
        </div>
        <Link
          to="/submitter/ideas/new"
          className="inline-flex items-center gap-1.5 bg-primary-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors shadow-sm"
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
        <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-200">
          <div className="text-4xl mb-4">💡</div>
          <h3 className="font-medium text-gray-900 mb-1">No ideas yet</h3>
          <p className="text-sm text-gray-500 mb-5">Submit your first idea and make an impact.</p>
          <Link
            to="/submitter/ideas/new"
            className="inline-flex items-center gap-1.5 bg-primary-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors"
          >
            Submit your first idea
          </Link>
        </div>
      )}

      {/* Idea cards */}
      {data && data.items.length > 0 && (
        <>
          <div className="space-y-2">
            {data.items.map((idea: IdeaListItem) => (
              <Link
                key={idea.id}
                to={`/submitter/ideas/${idea.id}`}
                className="flex items-center justify-between bg-white border border-gray-200 rounded-xl px-4 py-3.5 hover:border-primary-200 hover:shadow-card transition-all group"
              >
                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-gray-900 truncate group-hover:text-primary-700 transition-colors">
                    {idea.title}
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {idea.category} · {new Date(idea.created_at).toLocaleDateString()}
                  </p>
                </div>
                <div className="flex items-center gap-2 ml-4 shrink-0">
                  {idea.is_overdue && (
                    <span className="bg-orange-50 text-orange-600 ring-1 ring-inset ring-orange-200 text-xs px-2 py-0.5 rounded-full font-medium">
                      ⚠ Overdue
                    </span>
                  )}
                  <span
                    className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                      STATUS_LABELS[idea.status]?.color ?? 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {STATUS_LABELS[idea.status]?.label ?? idea.status}
                  </span>
                  <svg className="w-4 h-4 text-gray-300 group-hover:text-primary-400 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
                className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
              >
                ← Prev
              </button>
              <span className="px-3 py-1.5 text-sm text-gray-500">
                {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1.5 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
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
