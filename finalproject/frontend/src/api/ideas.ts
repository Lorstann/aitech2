import axios from './client';

export interface IdeaCreatePayload {
  title: string;
  description: string;
  category: string;
  expected_impact: string;
  extra_fields?: Record<string, unknown>;
  /** US-021: up to 5 files (PNG/JPG/PDF/DOCX, each ≤ 10 MB) */
  attachments?: File[];
  /** US-024: "draft" saves without full validation; "submit" is the default */
  intent?: 'draft' | 'submit';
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
  updated_at: string | null;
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
  updated_at: string | null;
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

/** US-026: payload for PATCH /ideas/{id} (save or submit a draft) */
export interface DraftSavePayload {
  title: string;
  category: string;
  description?: string;
  expected_impact?: string;
  extra_fields?: Record<string, unknown>;
  intent: 'draft' | 'submit';
  /** IDs of existing attachments to remove */
  attachments_to_remove?: number[];
  /** New files to upload */
  attachments?: File[];
}

export const ideasApi = {
  /** US-021: POST /ideas as multipart/form-data to support file attachments */
  createIdea: (data: IdeaCreatePayload) => {
    const form = new FormData();
    form.append('title', data.title);
    form.append('description', data.description);
    form.append('category', data.category);
    form.append('expected_impact', data.expected_impact);
    form.append('extra_fields_json', JSON.stringify(data.extra_fields ?? {}));
    form.append('intent', data.intent ?? 'submit');
    for (const file of data.attachments ?? []) {
      form.append('attachments', file);
    }
    return axios.post<IdeaDetail>('/ideas', form).then((r) => r.data);
  },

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

  /** US-025: permanently delete a draft (submitter only, draft-only guard on backend) */
  deleteDraft: (id: number): Promise<void> =>
    axios.delete(`/ideas/${id}`).then(() => undefined),

  /** US-026: update/re-save a draft; intent:"submit" promotes it */
  saveDraft: (id: number, data: DraftSavePayload): Promise<IdeaDetail> => {
    const form = new FormData();
    form.append('title', data.title);
    form.append('category', data.category);
    form.append('description', data.description ?? '');
    form.append('expected_impact', data.expected_impact ?? '');
    form.append('extra_fields_json', JSON.stringify(data.extra_fields ?? {}));
    form.append('intent', data.intent);
    form.append(
      'attachments_to_remove_json',
      JSON.stringify(data.attachments_to_remove ?? []),
    );
    for (const file of data.attachments ?? []) {
      form.append('attachments', file);
    }
    return axios.patch<IdeaDetail>(`/ideas/${id}`, form).then((r) => r.data);
  },

};
