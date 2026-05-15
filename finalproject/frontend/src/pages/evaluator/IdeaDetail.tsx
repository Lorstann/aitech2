import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ideasApi } from '../../api/ideas';
import { filesApi } from '../../api/files';
import { evaluationsApi } from '../../api/evaluations';
import { stagesApi } from '../../api/stages';
import { ExtraFieldsDisplay } from '../../components/ExtraFieldsDisplay';
import AttachmentCard from '../../components/attachments/AttachmentCard';
import { StageProgress } from '../../components/shared/StageProgress';

/** Pipeline statuses that use the advance-stage flow instead of legacy accept/reject */
const PIPELINE_STATUSES = new Set(['submitted', 'technical_review', 'business_review', 'final_review']);

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  submitted: { label: 'Submitted', color: 'bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-200' },
  under_review: { label: 'Under Review', color: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200' },
  accepted: { label: 'Accepted', color: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200' },
  rejected: { label: 'Rejected', color: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200' },
};

export default function EvaluatorIdeaDetail() {
  const { id } = useParams<{ id: string }>();
  const ideaId = Number(id);
  const queryClient = useQueryClient();

  const [comment, setComment] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Pipeline-stage state
  const [selectedOutcome, setSelectedOutcome] = useState('');
  const [stageComment, setStageComment] = useState('');
  const [stageCommentError, setStageCommentError] = useState<string | null>(null);
  const [stageError, setStageError] = useState<string | null>(null);

  const { data: idea, isLoading, isError } = useQuery({
    queryKey: ['idea', ideaId],
    queryFn: () => ideasApi.getIdea(ideaId),
  });

  // US-022: evaluators also see attachment cards
  const { data: attachments = [] } = useQuery({
    queryKey: ['attachments', ideaId],
    queryFn: () => filesApi.listAttachments(ideaId),
    enabled: !!ideaId,
  });

  // Pipeline: stages + reviews
  const { data: stages = [] } = useQuery({
    queryKey: ['stages'],
    queryFn: () => stagesApi.getStages(),
  });

  const { data: stageReviews = [] } = useQuery({
    queryKey: ['idea-reviews', ideaId],
    queryFn: () => stagesApi.getIdeaReviews(ideaId),
    enabled: !!ideaId,
  });

  const patchMutation = useMutation({
    mutationFn: ({ status, comment }: { status: string; comment?: string }) =>
      evaluationsApi.patchIdeaStatus(ideaId, status, comment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['idea', ideaId] });
      queryClient.invalidateQueries({ queryKey: ['all-ideas'] });
      setComment('');
      setCommentError(null);
      setActionError(null);
      setToast('Status updated successfully');
      setTimeout(() => setToast(null), 3000);
    },
    onError: (err: unknown) => {
      const status = (err as { response?: { status?: number } })?.response?.status;
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        'An error occurred';
      if (status === 409) {
        setActionError(`Conflict: ${detail}`);
      } else {
        setActionError(detail);
      }
    },
  });

  const advanceMutation = useMutation({
    mutationFn: ({ stage_id, outcome, comment }: { stage_id: number; outcome: string; comment?: string }) =>
      stagesApi.advanceIdea(ideaId, { stage_id, outcome, comment }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['idea', ideaId] });
      queryClient.invalidateQueries({ queryKey: ['idea-reviews', ideaId] });
      queryClient.invalidateQueries({ queryKey: ['all-ideas'] });
      setSelectedOutcome('');
      setStageComment('');
      setStageCommentError(null);
      setStageError(null);
      setToast('Stage review submitted');
      setTimeout(() => setToast(null), 3000);
    },
    onError: (err: unknown) => {
      const detail =
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ??
        'An error occurred';
      setStageError(detail);
    },
  });

  const handleClaim = () => {
    setActionError(null);
    patchMutation.mutate({ status: 'under_review' });
  };

  const handleDecide = (decision: 'accepted' | 'rejected') => {
    if (!comment.trim()) {
      setCommentError('A comment is required before accepting or rejecting.');
      return;
    }
    if (comment.length > 2000) {
      setCommentError('Comment must be 2000 characters or fewer.');
      return;
    }
    setCommentError(null);
    setActionError(null);
    patchMutation.mutate({ status: decision, comment });
  };

  const handleAdvanceStage = () => {
    if (!idea) return;
    const stageMap: Record<string, number> = {
      submitted: 1,
      technical_review: 2,
      business_review: 3,
      final_review: 4,
    };
    const stage_id = stageMap[idea.status];
    if (!stage_id) return;

    const currentStage = stages.find((s) => s.id === stage_id);
    const outcomeEntry = currentStage?.valid_outcomes.find((o) => o.outcome === selectedOutcome);
    const requiresComment = outcomeEntry?.is_rejection || selectedOutcome === 'needs_revision';

    if (!selectedOutcome) {
      setStageCommentError('Please select an outcome.');
      return;
    }
    if (requiresComment && !stageComment.trim()) {
      setStageCommentError('A comment is required for this outcome.');
      return;
    }
    setStageCommentError(null);
    setStageError(null);
    advanceMutation.mutate({
      stage_id,
      outcome: selectedOutcome,
      comment: stageComment.trim() || undefined,
    });
  };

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
  const isTerminal = idea.status === 'accepted' || idea.status === 'rejected' || idea.status === 'approved';
  const isPipelineIdea = PIPELINE_STATUSES.has(idea.status);
  const isNeedsRevision = idea.status === 'needs_revision';

  // Find the current stage for pipeline ideas
  const stageMap: Record<string, number> = {
    submitted: 1, technical_review: 2, business_review: 3, final_review: 4,
  };
  const currentStageId = stageMap[idea.status];
  const currentStage = stages.find((s) => s.id === currentStageId);

  return (
    <div className="max-w-2xl mx-auto">
      <Link to="/evaluator" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 mb-5 transition-colors">
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
        Back to Ideas
      </Link>

      {toast && (
        <div className="mb-4 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 text-sm">
          ✓ {toast}
        </div>
      )}
      {actionError && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm">
          {actionError}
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

      {/* "Approved for implementation" banner */}
      {idea.status === 'approved' && (
        <div className="mb-5 rounded-2xl bg-emerald-50 border border-emerald-200 px-6 py-4">
          <p className="text-sm font-semibold text-emerald-800">
            ✓ Approved for implementation
          </p>
        </div>
      )}

      {/* Idea detail card */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-card px-6 py-5 mb-5">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Pipeline Progress</p>
        <StageProgress currentStatus={idea.status} reviews={stageReviews} />
      </div>

      {/* Idea detail card */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-card divide-y divide-gray-100 mb-5">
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
      </div>

      {/* Action section — pipeline advance or legacy */}
      {!isTerminal && !isNeedsRevision && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-card px-6 py-5">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Evaluator Actions</h2>

          {isPipelineIdea && currentStage ? (
            /* Pipeline advance panel */
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium text-gray-700 mb-0.5">{currentStage.name}</p>
                {currentStage.description && (
                  <p className="text-xs text-gray-500 mb-3">{currentStage.description}</p>
                )}
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Outcome <span className="text-red-400">*</span>
                </label>
                <select
                  value={selectedOutcome}
                  onChange={(e) => { setSelectedOutcome(e.target.value); setStageCommentError(null); }}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="">— select outcome —</option>
                  {currentStage.valid_outcomes.map((o) => (
                    <option key={o.outcome} value={o.outcome}>
                      {o.outcome.replace(/_/g, ' ')}
                      {o.is_rejection ? ' (rejection)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Comment{' '}
                  <span className="text-gray-400 font-normal">
                    (required for rejections / needs revision)
                  </span>
                </label>
                <textarea
                  value={stageComment}
                  onChange={(e) => setStageComment(e.target.value)}
                  rows={3}
                  className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 transition"
                  placeholder="Optional comment…"
                />
              </div>

              {stageCommentError && (
                <p className="text-red-500 text-xs">{stageCommentError}</p>
              )}
              {stageError && (
                <p className="text-red-500 text-xs">{stageError}</p>
              )}

              <button
                onClick={handleAdvanceStage}
                disabled={advanceMutation.isPending || !selectedOutcome}
                className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
              >
                {advanceMutation.isPending ? 'Submitting…' : 'Submit Stage Review'}
              </button>
            </div>
          ) : (
            /* Legacy claim / accept-reject panel */
            <>
              {idea.status === 'submitted' && (
                <button
                  onClick={handleClaim}
                  disabled={patchMutation.isPending}
                  className="bg-amber-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-600 disabled:opacity-50 transition-colors"
                >
                  {patchMutation.isPending ? 'Claiming…' : 'Mark Under Review'}
                </button>
              )}

              {idea.status === 'under_review' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">
                      Evaluation Comment <span className="text-gray-400 font-normal">(required, max 2000 chars)</span>
                    </label>
                    <textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      rows={4}
                      className="w-full border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 transition"
                      placeholder="Provide your evaluation feedback…"
                    />
                    {commentError && (
                      <p className="text-red-500 text-xs mt-1">{commentError}</p>
                    )}
                    <p className="text-xs text-gray-400 mt-1">{comment.length}/2000</p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => handleDecide('accepted')}
                      disabled={patchMutation.isPending}
                      className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                    >
                      ✓ Accept
                    </button>
                    <button
                      onClick={() => handleDecide('rejected')}
                      disabled={patchMutation.isPending}
                      className="bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition-colors"
                    >
                      × Reject
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* T016: needs_revision disabled panel */}
      {isNeedsRevision && (
        <div className="bg-amber-50 rounded-2xl border border-amber-200 px-6 py-5 mb-5">
          <p className="text-sm font-semibold text-amber-800 mb-1">Awaiting Revision</p>
          <p className="text-xs text-amber-700">
            This idea has been returned to the submitter for revision. No further pipeline actions
            are available until the submitter re-submits.
          </p>
        </div>
      )}

      {/* Stage review history */}
      {stageReviews.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-card px-6 py-5 mt-5">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Stage Review History</p>
          <ul className="space-y-3">
            {stageReviews.map((review) => (
              <li key={review.id} className="flex items-start gap-3 text-sm">
                <span className="shrink-0 mt-0.5 w-2 h-2 rounded-full bg-indigo-400" />
                <div>
                  <span className="font-medium text-gray-700">{review.stage_name ?? `Stage ${review.stage_id}`}</span>
                  {' — '}
                  <span className="text-gray-600">{review.outcome.replace(/_/g, ' ')}</span>
                  {review.comment && (
                    <p className="text-gray-500 mt-0.5">{review.comment}</p>
                  )}
                  <p className="text-xs text-gray-400 mt-0.5">
                    {new Date(review.reviewed_at).toLocaleString()}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Evaluation record */}
      {idea.evaluation && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-card px-6 py-5 mt-5">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Evaluation Record</p>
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
            <p className="text-sm text-gray-700">{idea.evaluation.comment}</p>
          )}
          <p className="text-xs text-gray-400 mt-2">
            Evaluated {new Date(idea.evaluation.evaluated_at).toLocaleString()}
          </p>
        </div>
      )}
    </div>
  );
}
