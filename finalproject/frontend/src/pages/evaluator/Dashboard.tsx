import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { ideasApi, type IdeaListItem } from '../../api/ideas';
import { useAuthStore } from '../../stores/authStore';

const CATEGORIES = [
  'Cost Reduction',
  'Process Improvement',
  'Customer Experience',
  'Revenue Growth',
  'Technology',
  'Culture & People',
];

const STATUSES = ['submitted', 'under_review', 'accepted', 'rejected'];

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  submitted: { label: 'Submitted', color: 'bg-blue-100 text-blue-800' },
  under_review: { label: 'Under Review', color: 'bg-yellow-100 text-yellow-800' },
  accepted: { label: 'Accepted', color: 'bg-green-100 text-green-800' },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-800' },
};

export default function EvaluatorDashboard() {
  const navigate = useNavigate();
  const { clearAuth } = useAuthStore();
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

  const handleLogout = () => {
    clearAuth();
    navigate('/login');
  };

  const resetFilters = () => {
    setStatusFilter('');
    setCategoryFilter('');
    setPage(1);
  };

  return (
    <div className="max-w-5xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">Evaluator Dashboard</h1>
        <div className="flex gap-3">
          <Link
            to="/admin/users"
            className="border px-4 py-2 rounded hover:bg-gray-100 text-sm"
          >
            User Management
          </Link>
          <Link
            to="/admin/metrics"
            className="border px-4 py-2 rounded hover:bg-gray-100 text-sm"
          >
            Metrics
          </Link>
          <button
            onClick={handleLogout}
            className="border px-4 py-2 rounded hover:bg-gray-100"
          >
            Log Out
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-5 flex-wrap">
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="border rounded px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{STATUS_LABELS[s]?.label ?? s}</option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
          className="border rounded px-3 py-2 text-sm"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        {(statusFilter || categoryFilter) && (
          <button onClick={resetFilters} className="text-sm text-gray-500 hover:underline">
            Clear filters
          </button>
        )}
      </div>

      {isLoading && <p className="text-gray-500">Loading ideas...</p>}
      {isError && <p className="text-red-500">Failed to load ideas.</p>}

      {data && data.total === 0 && (
        <p className="text-center py-12 text-gray-500">No ideas found for the selected filters.</p>
      )}

      {data && data.items.length > 0 && (
        <>
          <div className="overflow-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-3 py-2 font-medium">Title</th>
                  <th className="text-left px-3 py-2 font-medium">Category</th>
                  <th className="text-left px-3 py-2 font-medium">Status</th>
                  <th className="text-left px-3 py-2 font-medium">Submitted</th>
                  <th className="text-left px-3 py-2 font-medium">Flags</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((idea: IdeaListItem) => (
                  <tr
                    key={idea.id}
                    className={`border-b hover:bg-gray-50 cursor-pointer ${
                      idea.is_overdue ? 'bg-orange-50' : ''
                    }`}
                    onClick={() => navigate(`/evaluator/ideas/${idea.id}`)}
                  >
                    <td className="px-3 py-2 max-w-xs truncate">{idea.title}</td>
                    <td className="px-3 py-2 text-gray-600">{idea.category}</td>
                    <td className="px-3 py-2">
                      <span
                        className={`text-xs px-2 py-1 rounded font-medium ${
                          STATUS_LABELS[idea.status]?.color ?? 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {STATUS_LABELS[idea.status]?.label ?? idea.status}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-gray-500">
                      {new Date(idea.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-3 py-2">
                      {idea.is_overdue && (
                        <span className="bg-orange-100 text-orange-700 text-xs px-2 py-1 rounded font-medium">
                          ⚠ Overdue
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1 border rounded disabled:opacity-40"
              >
                Previous
              </button>
              <span className="px-3 py-1 text-sm text-gray-600">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1 border rounded disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
