import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../api/users';

export default function AdminMetrics() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-metrics'],
    queryFn: adminApi.getMetrics,
  });

  return (
    <div className="max-w-xl">
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-gray-900">Metrics</h1>
        <p className="text-sm text-gray-500 mt-0.5">Portal submission statistics</p>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center py-12 text-gray-400">
          <svg className="animate-spin h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
          Loading…
        </div>
      )}
      {isError && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          Failed to load metrics.
        </div>
      )}

      {data && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-card p-6">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Total Submissions</p>
            <p className="text-4xl font-bold text-primary-700">{data.total_submissions}</p>
          </div>
          <div className="bg-white rounded-2xl border border-gray-200 shadow-card p-6">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Avg Turnaround</p>
            <p className="text-4xl font-bold text-primary-700">
              {data.avg_turnaround_business_days !== null
                ? data.avg_turnaround_business_days.toFixed(1)
                : '—'}
            </p>
            <p className="text-xs text-gray-400 mt-1">business days</p>
          </div>
        </div>
      )}
    </div>
  );
}
