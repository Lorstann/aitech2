import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ideasApi } from '../../api/ideas';
import { filesApi } from '../../api/files';
import { stagesApi } from '../../api/stages';
import { ExtraFieldsDisplay } from '../../components/ExtraFieldsDisplay';
import AttachmentCard from '../../components/attachments/AttachmentCard';
import { StageProgress } from '../../components/shared/StageProgress';

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  submitted:        { label: 'Submitted',        color: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200' },
  under_review:     { label: 'Under Review',     color: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200' },
  accepted:         { label: 'Accepted',         color: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200' },
  rejected:         { label: 'Rejected',         color: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200' },
  technical_review: { label: 'Technical Review', color: 'bg-blue-100 text-blue-700 ring-1 ring-inset ring-blue-300' },
  business_review:  { label: 'Business Review',  color: 'bg-purple-50 text-purple-700 ring-1 ring-inset ring-purple-200' },
  final_review:     { label: 'Final Review',     color: 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200' },
  approved:         { label: 'Approved',         color: 'bg-emerald-100 text-emerald-800 ring-1 ring-inset ring-emerald-300' },
  needs_revision:   { label: 'Needs Revision',   color: 'bg-amber-100 text-amber-700 ring-1 ring-inset ring-amber-300' },
};

const PIPELINE_STATUSES = new Set([
  'submitted', 'technical_review', 'business_review', 'final_review', 'approved',
  'rejected', 'needs_revision',
]);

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

  // US-023: fetch stage reviews so submitter can track pipeline progress
  const { data: stageReviews = [] } = useQuery({
    queryKey: ['idea-reviews', ideaId],
    queryFn: () => stagesApi.getIdeaReviews(ideaId),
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
  const isPipelineIdea = PIPELINE_STATUSES.has(idea.status);

  return (
    <div className="max-w-2xl mx-auto">
      <Link to="/submitter" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 mb-5 transition-colors">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        Back to My Ideas
      </Link>

      {/* US-023: "Approved for implementation" banner */}
      {idea.status === 'approved' && (
        <div className="mb-5 rounded-2xl bg-emerald-50 border border-emerald-200 px-6 py-4">
          <p className="text-sm font-semibold text-emerald-800">✓ Approved for implementation</p>
          <p className="text-xs text-emerald-700 mt-1">
            Your idea has been selected! The team will be in touch with next steps.
          </p>
        </div>
      )}

      {/* US-023 (T019): needs_revision info panel */}
      {idea.status === 'needs_revision' && (
        <div className="mb-5 rounded-2xl bg-amber-50 border border-amber-200 px-6 py-4">
          <p className="text-sm font-semibold text-amber-800">Action required: Revision requested</p>
          <p className="text-xs text-amber-700 mt-1">
            An evaluator has requested changes to your idea. Please review the stage feedback below
            and re-submit when ready.
          </p>
        </div>
      )}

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

      {/* US-023: Pipeline progress indicator */}
      {isPipelineIdea && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-card px-6 py-5 mb-5">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Review Progress</p>
          <StageProgress currentStatus={idea.status} reviews={stageReviews} />
        </div>
      )}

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
