import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ideasApi, type IdeaListItem } from '../../api/ideas';

const CATEGORIES = [
  'Cost Reduction',
  'Process Improvement',
  'Customer Experience',
  'Technology Innovation',
  'People & Culture',
  'Other',
];

const STATUSES = [
  'submitted',
  'technical_review',
  'business_review',
  'final_review',
  'under_review',
  'needs_revision',
  'approved',
  'accepted',
  'rejected',
];

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  submitted:        { label: 'Submitted',            color: 'bg-primary-100 text-primary-700 ring-1 ring-inset ring-primary-300' },
  under_review:     { label: 'Under Review',         color: 'bg-warning-100 text-warning-600 ring-1 ring-inset ring-warning-500/30' },
  accepted:         { label: 'Accepted',             color: 'bg-success-100 text-success-700 ring-1 ring-inset ring-success-500/30' },
  rejected:         { label: 'Rejected',             color: 'bg-danger-100 text-danger-600 ring-1 ring-inset ring-danger-500/30' },
  technical_review: { label: 'Technical Review',     color: 'bg-blue-100 text-blue-700 ring-1 ring-inset ring-blue-300' },
  business_review:  { label: 'Business Review',      color: 'bg-purple-100 text-purple-700 ring-1 ring-inset ring-purple-300' },
  final_review:     { label: 'Final Review',         color: 'bg-indigo-100 text-indigo-700 ring-1 ring-inset ring-indigo-300' },
  approved:         { label: 'Approved',             color: 'bg-emerald-100 text-emerald-700 ring-1 ring-inset ring-emerald-300' },
  needs_revision:   { label: 'Needs Revision',       color: 'bg-amber-100 text-amber-700 ring-1 ring-inset ring-amber-300' },
};

export default function EvaluatorDashboard() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const pageSize = 20;

  const { data, isLoading, isError } = useQuery({
    queryKey: ['all-ideas', page, statusFilter, categoryFilter],
    queryFn: () =>
      ideasApi.listAllIdeas(
        {
          status: statusFilter || undefined,
          category: categoryFilter || undefined,
        },
        page,
        pageSize
      ),
  });

  const totalPages = data ? Math.ceil(data.total / pageSize) : 1;

  const resetFilters = () => {
    setStatusFilter('');
    setCategoryFilter('');
    setPage(1);
  };

  return (
    <div>
      {/* Page header */}
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl font-bold text-gradient-brand">All Ideas</h1>
          {data && (
            <p className="text-sm text-gray-500 mt-0.5">
              {data.total} {data.total === 1 ? 'idea' : 'ideas'} total
            </p>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 mb-5">
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="border border-primary-200 rounded-lg px-3 py-2 text-sm bg-white/80 focus:outline-none focus:ring-2 focus:ring-primary-500 transition"
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s]?.label ?? s}</option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
          className="border border-primary-200 rounded-lg px-3 py-2 text-sm bg-white/80 focus:outline-none focus:ring-2 focus:ring-primary-500 transition"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        {(statusFilter || categoryFilter) && (
          <button
            onClick={resetFilters}
            className="px-3 py-2 text-sm text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition"
          >
            × Clear filters
          </button>
        )}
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
        <div className="text-center py-16 text-gray-400">
          <div className="text-4xl mb-3">🔍</div>
          <p className="font-medium text-gray-600">No ideas found</p>
          <p className="text-sm mt-1">Try adjusting the filters.</p>
        </div>
      )}

      {/* Table */}
      {data && data.items.length > 0 && (
        <>
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-primary-100 overflow-hidden shadow-card-colored">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-primary-100 bg-gradient-to-r from-primary-50 to-accent-50">
                  <th className="text-left px-4 py-3 text-xs font-bold text-primary-600 uppercase tracking-wide">Title</th>
                  <th className="text-left px-4 py-3 text-xs font-bold text-primary-600 uppercase tracking-wide">Submitted By</th>
                  <th className="text-left px-4 py-3 text-xs font-bold text-primary-600 uppercase tracking-wide hidden md:table-cell">Category</th>
                  <th className="text-left px-4 py-3 text-xs font-bold text-primary-600 uppercase tracking-wide">Status</th>
                  <th className="text-left px-4 py-3 text-xs font-bold text-primary-600 uppercase tracking-wide hidden sm:table-cell">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.items.map((idea: IdeaListItem) => (
                  <tr
                    key={idea.id}
                    className={`hover:bg-primary-50/60 cursor-pointer transition-colors ${
                      idea.is_overdue ? 'bg-warning-50/60' : ''
                    }`}
                    onClick={() => navigate(`/evaluator/ideas/${idea.id}`)}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-gray-900 max-w-xs truncate">{idea.title}</span>
                        {idea.is_overdue && (
                          <span className="shrink-0 bg-warning-100 text-warning-600 ring-1 ring-inset ring-warning-500/30 text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                            OVERDUE
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{idea.submitter_email}</td>
                    <td className="px-4 py-3 text-gray-500 hidden md:table-cell">{idea.category}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                          STATUS_LABELS[idea.status]?.color ?? 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {STATUS_LABELS[idea.status]?.label ?? idea.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-400 text-xs hidden sm:table-cell">
                      {new Date(idea.created_at).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-5">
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


