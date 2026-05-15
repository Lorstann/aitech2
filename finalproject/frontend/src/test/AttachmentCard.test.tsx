/**
 * AttachmentCard tests — US-022
 */
import { render, screen } from '@testing-library/react';
import AttachmentCard from '../components/attachments/AttachmentCard';
import type { AttachmentListItem } from '../api/files';

const pdfAttachment: AttachmentListItem = {
  id: 1,
  idea_id: 10,
  display_filename: 'proposal.pdf',
  mime_type: 'application/pdf',
  file_size_bytes: 102400, // 100 KB
  uploaded_at: '2026-01-01T12:00:00Z',
  download_url: '/attachments/1/download',
};

const imageAttachment: AttachmentListItem = {
  id: 2,
  idea_id: 10,
  display_filename: 'diagram.png',
  mime_type: 'image/png',
  file_size_bytes: 2048,
  uploaded_at: '2026-01-01T12:05:00Z',
  download_url: '/attachments/2/download',
};

describe('AttachmentCard — US-022', () => {
  it('renders the filename', () => {
    render(<AttachmentCard attachment={pdfAttachment} />);
    expect(screen.getByText('proposal.pdf')).toBeInTheDocument();
  });

  it('renders the file size in KB', () => {
    render(<AttachmentCard attachment={pdfAttachment} />);
    expect(screen.getByText(/100\.0 KB/)).toBeInTheDocument();
  });

  it('renders a download link with the correct href', () => {
    render(<AttachmentCard attachment={pdfAttachment} />);
    const link = screen.getByRole('link', { name: /download proposal\.pdf/i });
    expect(link).toHaveAttribute('href', '/api/attachments/1/download');
  });

  it('shows image icon for image/* MIME type', () => {
    render(<AttachmentCard attachment={imageAttachment} />);
    expect(screen.getByText('diagram.png')).toBeInTheDocument();
  });
});
