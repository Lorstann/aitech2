/**
 * files API — US-022
 *
 * Endpoints for listing and downloading idea attachments.
 */
import axios from './client';

/** US-022: one entry returned by GET /ideas/{id}/attachments */
export interface AttachmentListItem {
  id: number;
  idea_id: number;
  display_filename: string;
  mime_type: string;
  file_size_bytes: number;
  uploaded_at: string;
  /** Relative URL for downloading, e.g. "/attachments/7/download" */
  download_url: string;
}

export const filesApi = {
  /** US-022 AC-1: list all attachments for an idea, ordered by upload time */
  listAttachments: (ideaId: number) =>
    axios.get<AttachmentListItem[]>(`/ideas/${ideaId}/attachments`).then((r) => r.data),

  /** Returns the full download URL for an attachment (includes /api prefix from Vite proxy) */
  downloadUrl: (attachmentId: number) => `/api/attachments/${attachmentId}/download`,
};
