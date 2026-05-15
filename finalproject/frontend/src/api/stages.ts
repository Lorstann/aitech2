import apiClient from './client';
import type { AdvancePayload, PipelineStage, StageReview } from '../types';

export const stagesApi = {
  /** GET /stages — fetch all 4 pipeline stages ordered by display_order */
  getStages: (): Promise<PipelineStage[]> =>
    apiClient.get<PipelineStage[]>('/stages').then((r) => r.data),

  /** POST /ideas/:id/advance — submit a stage review and advance the pipeline */
  advanceIdea: (ideaId: number, payload: AdvancePayload): Promise<unknown> =>
    apiClient.post(`/ideas/${ideaId}/advance`, payload).then((r) => r.data),

  /** GET /ideas/:id/reviews — fetch all stage reviews for an idea */
  getIdeaReviews: (ideaId: number): Promise<StageReview[]> =>
    apiClient.get<StageReview[]>(`/ideas/${ideaId}/reviews`).then((r) => r.data),
};
