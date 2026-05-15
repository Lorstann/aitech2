import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/users';

export default function AdminMetrics() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['admin-metrics'],
    queryFn: adminApi.getMetrics,
  });

  return (
    <div className="max-w-2xl mx-auto p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Metrics Dashboard</h1>
        <Link to="/evaluator" className="text-primary-600 text-sm hover:underline">
          ← Dashboard
        </Link>
      </div>

      {isLoading && <p className="text-gray-500">Loading metrics...</p>}
      {isError && <p className="text-red-500">Failed to load metrics.</p>}

      {data && (
        <div className="grid grid-cols-2 gap-4">
          <div className="border rounded-lg p-5 bg-white shadow-sm">
            <p className="text-sm font-medium text-gray-500 mb-1">Total Submissions</p>
            <p className="text-3xl font-bold text-primary-700">{data.total_submissions}</p>
          </div>
          <div className="border rounded-lg p-5 bg-white shadow-sm">
            <p className="text-sm font-medium text-gray-500 mb-1">Avg Turnaround (Business Days)</p>
            <p className="text-3xl font-bold text-primary-700">
              {data.avg_turnaround_business_days !== null
                ? data.avg_turnaround_business_days.toFixed(1)
                : '—'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
