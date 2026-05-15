/**
 * StageProgress — visual pipeline indicator for the 4-stage review flow.
 *
 * Renders 4 dots in a horizontal row, each coloured by its state:
 *  - completed  → filled indigo (idea has passed this stage)
 *  - active     → pulsing accent (idea is currently at this stage)
 *  - rejected   → red (idea was rejected at this stage)
 *  - pending    → grey (not yet reached)
 */

import type { StageReview } from '../../types';

/** Ordered pipeline stage metadata (mirrors STATUS_TO_STAGE on the backend). */
const PIPELINE_STAGES = [
  { id: 1, label: 'Initial Screening', status: 'submitted' },
  { id: 2, label: 'Technical Review', status: 'technical_review' },
  { id: 3, label: 'Business Impact', status: 'business_review' },
  { id: 4, label: 'Final Selection', status: 'final_review' },
] as const;

/** Maps an idea status to the display_order of its *current* stage (1-based). */
const STATUS_TO_ORDER: Record<string, number> = {
  submitted: 1,
  technical_review: 2,
  business_review: 3,
  final_review: 4,
  approved: 5, // past the last stage — all complete
};

type DotState = 'completed' | 'active' | 'rejected' | 'needs_revision' | 'pending';

interface Props {
  currentStatus: string;
  reviews?: StageReview[];
}

function getDotState(stageOrder: number, currentStatus: string, reviews?: StageReview[]): DotState {
  const currentOrder = STATUS_TO_ORDER[currentStatus] ?? 0;

  // Terminal rejected/needs_revision — look at where the last review happened
  if (currentStatus === 'rejected' || currentStatus === 'needs_revision') {
    if (reviews && reviews.length > 0) {
      const lastReview = reviews[reviews.length - 1];
      if (lastReview.stage_id === stageOrder) {
        return currentStatus === 'rejected' ? 'rejected' : 'needs_revision';
      }
    }
    // Stages before the rejection are completed; after are pending
    if (stageOrder < (reviews && reviews.length > 0 ? reviews[reviews.length - 1].stage_id : 1)) {
      return 'completed';
    }
    return 'pending';
  }

  if (stageOrder < currentOrder) return 'completed';
  if (stageOrder === currentOrder) return 'active';
  return 'pending';
}

const DOT_CLASSES: Record<DotState, string> = {
  completed: 'bg-indigo-600 border-indigo-600',
  active: 'bg-accent border-accent animate-pulse',
  rejected: 'bg-red-500 border-red-500',
  needs_revision: 'bg-amber-400 border-amber-400',
  pending: 'bg-gray-200 border-gray-300',
};

const LABEL_CLASSES: Record<DotState, string> = {
  completed: 'text-indigo-700 font-medium',
  active: 'text-gray-900 font-semibold',
  rejected: 'text-red-600 font-medium',
  needs_revision: 'text-amber-600 font-medium',
  pending: 'text-gray-400',
};

export function StageProgress({ currentStatus, reviews }: Props) {
  return (
    <div className="flex items-start gap-0 w-full" aria-label="Pipeline progress">
      {PIPELINE_STAGES.map((stage, idx) => {
        const state = getDotState(stage.id, currentStatus, reviews);
        const isLast = idx === PIPELINE_STAGES.length - 1;

        return (
          <div key={stage.id} className="flex flex-col items-center flex-1">
            <div className="flex items-center w-full">
              {/* Connector line before the dot (skip for first) */}
              {idx > 0 && (
                <div
                  className={`flex-1 h-0.5 ${state === 'pending' ? 'bg-gray-200' : 'bg-indigo-300'}`}
                />
              )}
              {/* Dot */}
              <div
                className={`w-4 h-4 rounded-full border-2 shrink-0 ${DOT_CLASSES[state]}`}
                aria-label={`${stage.label}: ${state}`}
              />
              {/* Connector line after the dot (skip for last) */}
              {!isLast && (
                <div
                  className={`flex-1 h-0.5 ${
                    getDotState(stage.id + 1, currentStatus, reviews) === 'pending'
                      ? 'bg-gray-200'
                      : 'bg-indigo-300'
                  }`}
                />
              )}
            </div>
            {/* Label */}
            <span className={`mt-1 text-xs text-center leading-tight ${LABEL_CLASSES[state]}`}>
              {stage.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
