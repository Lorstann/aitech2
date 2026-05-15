import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ideasApi } from '../../api/ideas';

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  submitted: { label: 'Submitted', color: 'bg-blue-100 text-blue-800' },
  under_review: { label: 'Under Review', color: 'bg-yellow-100 text-yellow-800' },
  accepted: { label: 'Accepted', color: 'bg-green-100 text-green-800' },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-800' },
};

export default function SubmitterIdeaDetail() {
  const { id } = useParams<{ id: string }>();
  const ideaId = Number(id);

  const { data: idea, isLoading, isError } = useQuery({
    queryKey: ['idea', ideaId],
    queryFn: () => ideasApi.getIdea(ideaId),
  });

  if (isLoading) return <div className="p-6">Loading...</div>;
  if (isError || !idea) return <div className="p-6 text-red-500">Failed to load idea.</div>;

  const statusInfo = STATUS_LABELS[idea.status] ?? { label: idea.status, color: 'bg-gray-100 text-gray-800' };

  return (
    <div className="max-w-2xl mx-auto p-6">
      <Link to="/submitter" className="text-primary-600 text-sm hover:underline mb-4 inline-block">
        ← Back to Dashboard
      </Link>

      <div className="flex justify-between items-start mb-4">
        <h1 className="text-2xl font-bold">{idea.title}</h1>
        <div className="flex items-center gap-2">
          {idea.is_overdue && (
            <span className="bg-orange-100 text-orange-700 text-xs px-2 py-1 rounded font-medium">
              ⚠ Overdue
            </span>
          )}
          <span className={`text-sm px-3 py-1 rounded font-medium ${statusInfo.color}`}>
            {statusInfo.label}
          </span>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <p className="text-sm font-medium text-gray-500">Category</p>
          <p>{idea.category}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-gray-500">Description</p>
          <p className="whitespace-pre-wrap">{idea.description}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-gray-500">Expected Impact</p>
          <p className="whitespace-pre-wrap">{idea.expected_impact}</p>
        </div>
        <div>
          <p className="text-sm font-medium text-gray-500">Submitted</p>
          <p>{new Date(idea.created_at).toLocaleString()}</p>
        </div>

        {idea.attachment && (
          <div className="border rounded p-3 bg-gray-50">
            <p className="text-sm font-medium text-gray-500 mb-1">Attachment</p>
            <a
              href={`/api/ideas/${idea.id}/attachment`}
              target="_blank"
              rel="noreferrer"
              className="text-primary-600 hover:underline text-sm"
            >
              📎 {idea.attachment.display_filename}
            </a>
            <span className="text-gray-400 text-xs ml-2">
              ({(idea.attachment.file_size_bytes / 1024).toFixed(1)} KB)
            </span>
          </div>
        )}

        {idea.evaluation && (
          <div className="border rounded p-4 bg-gray-50">
            <h2 className="font-semibold mb-2">Evaluation Decision</h2>
            <p className="text-sm">
              <span className="font-medium">Decision: </span>
              <span
                className={
                  idea.evaluation.decision === 'accepted' ? 'text-green-700' : 'text-red-700'
                }
              >
                {idea.evaluation.decision.charAt(0).toUpperCase() + idea.evaluation.decision.slice(1)}
              </span>
            </p>
            {idea.evaluation.comment && (
              <p className="text-sm mt-2">
                <span className="font-medium">Comment: </span>
                {idea.evaluation.comment}
              </p>
            )}
            <p className="text-xs text-gray-400 mt-2">
              Evaluated {new Date(idea.evaluation.evaluated_at).toLocaleString()}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
