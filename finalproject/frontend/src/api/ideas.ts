import axios from './client';

export interface IdeaCreatePayload {
  title: string;
  description: string;
  category: string;
  expected_impact: string;
  extra_fields?: Record<string, unknown>;
}

export interface AttachmentResponse {
  id: number;
  display_filename: string;
  mime_type: string;
  file_size_bytes: number;
  uploaded_at: string;
}

export interface EvaluationSummary {
  decision: string;
  comment: string | null;
  evaluated_at: string;
}

export interface IdeaDetail {
  id: number;
  submitter_id: number;
  title: string;
  description: string;
  category: string;
  expected_impact: string;
  status: string;
  created_at: string;
  status_changed_at: string | null;
  is_overdue: boolean;
  extra_fields: Record<string, unknown>;
  attachment: AttachmentResponse | null;
  evaluation: EvaluationSummary | null;
}

export interface IdeaListItem {
  id: number;
  title: string;
  category: string;
  status: string;
  created_at: string;
  is_overdue: boolean;
  extra_fields: Record<string, unknown>;
  submitter_email: string;
}

export interface PaginatedIdeas {
  items: IdeaListItem[];
  total: number;
  page: number;
  page_size: number;
}

export const ideasApi = {
  createIdea: (data: IdeaCreatePayload) =>
    axios.post<IdeaDetail>('/ideas', data).then((r) => r.data),

  listMyIdeas: (page = 1, pageSize = 20) =>
    axios
      .get<PaginatedIdeas>('/ideas/mine', { params: { page, page_size: pageSize } })
      .then((r) => r.data),

  listAllIdeas: (filters: { status?: string; category?: string }, page = 1, pageSize = 20) =>
    axios
      .get<PaginatedIdeas>('/ideas', {
        params: { ...filters, page, page_size: pageSize },
      })
      .then((r) => r.data),

  getIdea: (id: number) =>
    axios.get<IdeaDetail>(`/ideas/${id}`).then((r) => r.data),

  uploadAttachment: (ideaId: number, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return axios
      .post<AttachmentResponse>(`/ideas/${ideaId}/attachment`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },

  downloadAttachmentUrl: (ideaId: number) => `/ideas/${ideaId}/attachment`,
};
