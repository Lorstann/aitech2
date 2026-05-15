import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ideasApi } from '../../api/ideas';
import { filesApi } from '../../api/files';
import { evaluationsApi } from '../../api/evaluations';
import { ExtraFieldsDisplay } from '../../components/ExtraFieldsDisplay';
import AttachmentCard from '../../components/attachments/AttachmentCard';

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
  const isTerminal = idea.status === 'accepted' || idea.status === 'rejected';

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

      {/* Action section */}
      {!isTerminal && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-card px-6 py-5">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Evaluator Actions</h2>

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
