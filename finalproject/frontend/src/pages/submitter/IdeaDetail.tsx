import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ideasApi } from '../../api/ideas';
import { filesApi } from '../../api/files';
import { ExtraFieldsDisplay } from '../../components/ExtraFieldsDisplay';
import AttachmentCard from '../../components/attachments/AttachmentCard';

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  submitted: { label: 'Submitted', color: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200' },
  under_review: { label: 'Under Review', color: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200' },
  accepted: { label: 'Accepted', color: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200' },
  rejected: { label: 'Rejected', color: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200' },
};

export default function SubmitterIdeaDetail() {
  const { id } = useParams<{ id: string }>();
  const ideaId = Number(id);

  const { data: idea, isLoading, isError } = useQuery({
    queryKey: ['idea', ideaId],
    queryFn: () => ideasApi.getIdea(ideaId),
  });

  // US-022: fetch attachment list separately
  const { data: attachments = [] } = useQuery({
    queryKey: ['attachments', ideaId],
    queryFn: () => filesApi.listAttachments(ideaId),
    enabled: !!ideaId,
  });

  if (isLoading) return (
    <div className="flex items-center justify-center py-24 text-gray-400">
      <svg className="animate-spin h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
      </svg>
      Loading…
    </div>
  );
  if (isError || !idea) return (
    <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
      Failed to load idea.
    </div>
  );

  const statusInfo = STATUS_LABELS[idea.status] ?? { label: idea.status, color: 'bg-gray-100 text-gray-800' };

  return (
    <div className="max-w-2xl mx-auto">
      <Link to="/submitter" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 mb-5 transition-colors">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        Back to My Ideas
      </Link>

      {/* Title + status */}
      <div className="flex items-start justify-between gap-4 mb-5">
        <h1 className="text-2xl font-semibold text-gray-900 leading-tight">{idea.title}</h1>
        <div className="flex items-center gap-2 shrink-0">
          {idea.is_overdue && (
            <span className="bg-orange-50 text-orange-600 ring-1 ring-inset ring-orange-200 text-xs px-2.5 py-0.5 rounded-full font-medium">
              ⚠ Overdue
            </span>
          )}
          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusInfo.color}`}>
            {statusInfo.label}
          </span>
        </div>
      </div>

      {/* Main content card */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-card divide-y divide-gray-100">
        <dl className="px-6 py-4 grid gap-4">
          <div>
            <dt className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Category</dt>
            <dd className="text-sm text-gray-800">{idea.category}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Description</dt>
            <dd className="text-sm text-gray-800 whitespace-pre-wrap">{idea.description}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Expected Impact</dt>
            <dd className="text-sm text-gray-800 whitespace-pre-wrap">{idea.expected_impact}</dd>
          </div>

          {Object.keys(idea.extra_fields ?? {}).length > 0 && (
            <div>
              <dt className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Category Details</dt>
              <dd><ExtraFieldsDisplay extraFields={idea.extra_fields ?? {}} /></dd>
            </div>
          )}

          <div>
            <dt className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">Submitted</dt>
            <dd className="text-sm text-gray-500">{new Date(idea.created_at).toLocaleString()}</dd>
          </div>
        </dl>

        {/* US-022: attachment cards */}
        <div className="px-6 py-4">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Attachments</p>
          {attachments.length === 0 ? (
            <p className="text-sm text-gray-400">No attachments</p>
          ) : (
            <ul className="space-y-2">
              {attachments.map((att) => (
                <li key={att.id}>
                  <AttachmentCard attachment={att} />
                </li>
              ))}
            </ul>
          )}
        </div>

        {idea.evaluation && (
          <div className="px-6 py-4">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Evaluation Decision</p>
            <div className="flex items-center gap-2 mb-2">
              <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                idea.evaluation.decision === 'accepted'
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200'
                  : 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200'
              }`}>
                {idea.evaluation.decision.charAt(0).toUpperCase() + idea.evaluation.decision.slice(1)}
              </span>
            </div>
            {idea.evaluation.comment && (
              <p className="text-sm text-gray-700 mt-2">{idea.evaluation.comment}</p>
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
