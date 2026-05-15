/**
 * Shared TypeScript interfaces for the multi-stage review pipeline.
 * Corresponds to backend schemas in app/schemas/stage.py.
 */

export interface OutcomeEntry {
  outcome: string;
  is_rejection: boolean;
}

export interface PipelineStage {
  id: number;
  name: string;
  display_order: number;
  description: string;
  valid_outcomes: OutcomeEntry[];
  advances_to_status: string;
}

export interface StageReview {
  id: number;
  idea_id: number;
  stage_id: number;
  reviewer_id: number;
  outcome: string;
  comment: string | null;
  reviewed_at: string;
  stage_name: string | null;
}

export interface AdvancePayload {
  stage_id: number;
  outcome: string;
  comment?: string;
}
