import axios from './client';
import type { IdeaDetail } from './ideas';

export const evaluationsApi = {
  patchIdeaStatus: (ideaId: number, status: string, comment?: string) =>
    axios
      .patch<IdeaDetail>(`/ideas/${ideaId}/status`, { status, comment })
      .then((r) => r.data),
};
