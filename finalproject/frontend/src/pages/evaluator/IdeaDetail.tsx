import { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ideasApi } from '../../api/ideas';
import { evaluationsApi } from '../../api/evaluations';

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  submitted: { label: 'Submitted', color: 'bg-blue-100 text-blue-800' },
  under_review: { label: 'Under Review', color: 'bg-yellow-100 text-yellow-800' },
  accepted: { label: 'Accepted', color: 'bg-green-100 text-green-800' },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-800' },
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

  if (isLoading) return <div className="p-6">Loading...</div>;
  if (isError || !idea) return <div className="p-6 text-red-500">Failed to load idea.</div>;

  const statusInfo = STATUS_LABELS[idea.status] ?? { label: idea.status, color: 'bg-gray-100 text-gray-800' };
  const isTerminal = idea.status === 'accepted' || idea.status === 'rejected';

  return (
    <div className="max-w-2xl mx-auto p-6">
      <Link to="/evaluator" className="text-primary-600 text-sm hover:underline mb-4 inline-block">
        ← Back to Dashboard
      </Link>

      {toast && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4">
          {toast}
        </div>
      )}

      {actionError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {actionError}
        </div>
      )}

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

      <div className="space-y-4 mb-6">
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
      </div>

      {/* Action section */}
      {!isTerminal && (
        <div className="border-t pt-5">
          <h2 className="font-semibold mb-3">Evaluator Actions</h2>

          {idea.status === 'submitted' && (
            <button
              onClick={handleClaim}
              disabled={patchMutation.isPending}
              className="bg-yellow-500 text-white px-4 py-2 rounded hover:bg-yellow-600 disabled:opacity-50"
            >
              {patchMutation.isPending ? 'Claiming...' : 'Mark Under Review'}
            </button>
          )}

          {idea.status === 'under_review' && (
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Comment <span className="text-gray-400">(required, max 2000 chars)</span>
                </label>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={4}
                  className="w-full border rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="Provide your evaluation feedback..."
                />
                {commentError && (
                  <p className="text-red-500 text-sm mt-1">{commentError}</p>
                )}
                <p className="text-xs text-gray-400 mt-1">{comment.length}/2000 characters</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => handleDecide('accepted')}
                  disabled={patchMutation.isPending}
                  className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50"
                >
                  Accept
                </button>
                <button
                  onClick={() => handleDecide('rejected')}
                  disabled={patchMutation.isPending}
                  className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700 disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Show evaluation result */}
      {idea.evaluation && (
        <div className="border-t pt-5">
          <h2 className="font-semibold mb-2">Evaluation Record</h2>
          <p className="text-sm">
            <span className="font-medium">Decision: </span>
            <span className={idea.evaluation.decision === 'accepted' ? 'text-green-700' : 'text-red-700'}>
              {idea.evaluation.decision.charAt(0).toUpperCase() + idea.evaluation.decision.slice(1)}
            </span>
          </p>
          {idea.evaluation.comment && (
            <p className="text-sm mt-1">
              <span className="font-medium">Comment: </span>
              {idea.evaluation.comment}
            </p>
          )}
          <p className="text-xs text-gray-400 mt-1">
            Evaluated {new Date(idea.evaluation.evaluated_at).toLocaleString()}
          </p>
        </div>
      )}
    </div>
  );
}
