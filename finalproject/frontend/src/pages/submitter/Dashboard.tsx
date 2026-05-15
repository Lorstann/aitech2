import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { ideasApi, type IdeaListItem } from '../../api/ideas';
import { useAuthStore } from '../../stores/authStore';

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  submitted: { label: 'Submitted', color: 'bg-blue-100 text-blue-800' },
  under_review: { label: 'Under Review', color: 'bg-yellow-100 text-yellow-800' },
  accepted: { label: 'Accepted', color: 'bg-green-100 text-green-800' },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-800' },
};

export default function SubmitterDashboard() {
  const navigate = useNavigate();
  const { clearAuth } = useAuthStore();
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const { data, isLoading, isError } = useQuery({
    queryKey: ['my-ideas', page],
    queryFn: () => ideasApi.listMyIdeas(page, pageSize),
  });

  const totalPages = data ? Math.ceil(data.total / pageSize) : 1;

  const handleLogout = () => {
    clearAuth();
    navigate('/login');
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">My Ideas</h1>
        <div className="flex gap-3">
          <button
            onClick={() => navigate('/submitter/ideas/new')}
            className="bg-primary-600 text-white px-4 py-2 rounded hover:bg-primary-700"
          >
            + Submit New Idea
          </button>
          <button
            onClick={handleLogout}
            className="border px-4 py-2 rounded hover:bg-gray-100"
          >
            Log Out
          </button>
        </div>
      </div>

      {isLoading && <p className="text-gray-500">Loading ideas...</p>}
      {isError && <p className="text-red-500">Failed to load ideas.</p>}

      {data && data.total === 0 && (
        <div className="text-center py-12 text-gray-500">
          <p className="mb-4">No ideas submitted yet.</p>
          <Link to="/submitter/ideas/new" className="text-primary-600 underline">
            Submit your first idea
          </Link>
        </div>
      )}

      {data && data.items.length > 0 && (
        <>
          <div className="space-y-3">
            {data.items.map((idea: IdeaListItem) => (
              <Link
                key={idea.id}
                to={`/submitter/ideas/${idea.id}`}
                className="block border rounded-lg p-4 hover:bg-gray-50 transition-colors"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium truncate">{idea.title}</h3>
                    <p className="text-sm text-gray-500 mt-1">{idea.category}</p>
                  </div>
                  <div className="flex items-center gap-2 ml-4 shrink-0">
                    {idea.is_overdue && (
                      <span className="bg-orange-100 text-orange-700 text-xs px-2 py-1 rounded font-medium">
                        ⚠ Overdue
                      </span>
                    )}
                    <span
                      className={`text-xs px-2 py-1 rounded font-medium ${
                        STATUS_LABELS[idea.status]?.color ?? 'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {STATUS_LABELS[idea.status]?.label ?? idea.status}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-gray-400 mt-2">
                  Submitted {new Date(idea.created_at).toLocaleDateString()}
                </p>
              </Link>
            ))}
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
