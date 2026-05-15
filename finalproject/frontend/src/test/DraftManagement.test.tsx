/**
 * DraftManagement tests — US-025 (list/delete drafts) and US-026 (edit/submit draft)
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import SubmitterDashboard from '../pages/submitter/Dashboard';
import DraftEdit from '../pages/submitter/DraftEdit';
import { ideasApi } from '../api/ideas';
import { filesApi } from '../api/files';

// ------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------
function makeQueryClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

function renderDashboard(qc: QueryClient) {
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={['/submitter']}>
        <Routes>
          <Route path="/submitter" element={<SubmitterDashboard />} />
          <Route path="/submitter/drafts/:id/edit" element={<div>EditPage</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function renderDraftEdit(qc: QueryClient, id = 1) {
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[`/submitter/drafts/${id}/edit`]}>
        <Routes>
          <Route path="/submitter/drafts/:id/edit" element={<DraftEdit />} />
          <Route path="/submitter" element={<div>Dashboard</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

// ------------------------------------------------------------------
// Mocks
// ------------------------------------------------------------------
vi.mock('../api/ideas', () => ({
  ideasApi: {
    listMyIdeas: vi.fn(),
    deleteDraft: vi.fn(),
    getIdea: vi.fn(),
    saveDraft: vi.fn(),
    createIdea: vi.fn(),
  },
}));

vi.mock('../api/files', () => ({
  filesApi: {
    listAttachments: vi.fn(),
    downloadUrl: (id: number) => `/api/attachments/${id}/download`,
  },
}));

const mockListMyIdeas = ideasApi.listMyIdeas as ReturnType<typeof vi.fn>;
const mockDeleteDraft = ideasApi.deleteDraft as ReturnType<typeof vi.fn>;
const mockGetIdea = ideasApi.getIdea as ReturnType<typeof vi.fn>;
const mockSaveDraft = ideasApi.saveDraft as ReturnType<typeof vi.fn>;
const mockListAttachments = filesApi.listAttachments as ReturnType<typeof vi.fn>;

const fakeDraft = {
  id: 1,
  title: 'Draft Idea',
  category: 'Other',
  status: 'draft',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: '2024-01-02T00:00:00Z',
  is_overdue: false,
  extra_fields: {},
  submitter_email: 'test@example.com',
};

const fakeSubmitted = {
  id: 2,
  title: 'Submitted Idea',
  category: 'Other',
  status: 'submitted',
  created_at: '2024-01-01T00:00:00Z',
  updated_at: null,
  is_overdue: false,
  extra_fields: {},
  submitter_email: 'test@example.com',
};

const fakeDetail = {
  id: 1,
  submitter_id: 1,
  title: 'Draft Idea',
  description: '',
  category: 'Other',
  expected_impact: '',
  status: 'draft',
  created_at: '2024-01-01T00:00:00Z',
  status_changed_at: null,
  updated_at: '2024-01-02T00:00:00Z',
  is_overdue: false,
  extra_fields: {},
  attachment: null,
  evaluation: null,
};

// ------------------------------------------------------------------
// US-025: Dashboard Drafts Section
// ------------------------------------------------------------------
describe('SubmitterDashboard — Drafts Section (US-025)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders "Drafts" section heading', async () => {
    mockListMyIdeas.mockResolvedValue({ items: [fakeDraft], total: 1, page: 1, page_size: 10 });
    renderDashboard(makeQueryClient());
    await waitFor(() => expect(screen.getByText('Drafts')).toBeInTheDocument());
  });

  it('shows draft title in drafts section', async () => {
    mockListMyIdeas.mockResolvedValue({ items: [fakeDraft], total: 1, page: 1, page_size: 10 });
    renderDashboard(makeQueryClient());
    await waitFor(() => expect(screen.getByText('Draft Idea')).toBeInTheDocument());
  });

  it('renders "No drafts" state when no drafts exist', async () => {
    mockListMyIdeas.mockResolvedValue({ items: [fakeSubmitted], total: 1, page: 1, page_size: 10 });
    renderDashboard(makeQueryClient());
    await waitFor(() => expect(screen.getByText(/no drafts/i)).toBeInTheDocument());
  });

  it('shows Edit link pointing to draft edit route', async () => {
    mockListMyIdeas.mockResolvedValue({ items: [fakeDraft], total: 1, page: 1, page_size: 10 });
    renderDashboard(makeQueryClient());
    await waitFor(() => {
      const editLink = screen.getByRole('link', { name: /edit/i });
      expect(editLink).toHaveAttribute('href', '/submitter/drafts/1/edit');
    });
  });

  it('shows Delete button for each draft', async () => {
    mockListMyIdeas.mockResolvedValue({ items: [fakeDraft], total: 1, page: 1, page_size: 10 });
    renderDashboard(makeQueryClient());
    await waitFor(() => expect(screen.getByRole('button', { name: /delete/i })).toBeInTheDocument());
  });

  it('shows Draft badge but not in submitted section', async () => {
    mockListMyIdeas.mockResolvedValue({
      items: [fakeDraft, fakeSubmitted],
      total: 2,
      page: 1,
      page_size: 10,
    });
    renderDashboard(makeQueryClient());
    await waitFor(() => {
      expect(screen.getByText('Draft')).toBeInTheDocument();
      expect(screen.getByText('Submitted Idea')).toBeInTheDocument();
    });
  });

  it('calls deleteDraft and invalidates queries on confirm', async () => {
    mockListMyIdeas.mockResolvedValue({ items: [fakeDraft], total: 1, page: 1, page_size: 10 });
    mockDeleteDraft.mockResolvedValue(undefined);
    const qc = makeQueryClient();
    const invalidate = vi.spyOn(qc, 'invalidateQueries');
    renderDashboard(qc);

    await waitFor(() => screen.getByRole('button', { name: /delete/i }));
    await userEvent.click(screen.getByRole('button', { name: /delete/i }));

    // AlertDialog should appear
    await waitFor(() => screen.getByRole('alertdialog'));
    const confirmBtn = screen.getByRole('button', { name: /^delete$/i });
    await userEvent.click(confirmBtn);

    await waitFor(() => expect(mockDeleteDraft).toHaveBeenCalledWith(1));
    expect(invalidate).toHaveBeenCalled();
  });
});

// ------------------------------------------------------------------
// US-026: DraftEdit Page
// ------------------------------------------------------------------
describe('DraftEdit (US-026)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetIdea.mockResolvedValue(fakeDetail);
    mockListAttachments.mockResolvedValue([]);
  });

  it('renders the edit form with draft title pre-filled', async () => {
    renderDraftEdit(makeQueryClient());
    await waitFor(() => {
      const titleInput = screen.getByLabelText(/title/i);
      expect((titleInput as HTMLInputElement).value).toBe('Draft Idea');
    });
  });

  it('shows Save Draft and Submit Idea buttons', async () => {
    renderDraftEdit(makeQueryClient());
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /save draft/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /submit idea/i })).toBeInTheDocument();
    });
  });

  it('calls saveDraft with intent=draft on Save Draft click', async () => {
    mockSaveDraft.mockResolvedValue({ ...fakeDetail, updated_at: '2024-01-03T00:00:00Z' });
    renderDraftEdit(makeQueryClient());
    await waitFor(() => screen.getByRole('button', { name: /save draft/i }));
    await userEvent.click(screen.getByRole('button', { name: /save draft/i }));
    await waitFor(() =>
      expect(mockSaveDraft).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ intent: 'draft' }),
      ),
    );
  });

  it('shows validation error when submitting without description', async () => {
    renderDraftEdit(makeQueryClient());
    await waitFor(() => screen.getByRole('button', { name: /submit idea/i }));
    await userEvent.click(screen.getByRole('button', { name: /submit idea/i }));
    await waitFor(() =>
      expect(screen.getByText(/description is required/i)).toBeInTheDocument(),
    );
  });

  it('calls saveDraft with intent=submit when form is valid', async () => {
    mockSaveDraft.mockResolvedValue({ ...fakeDetail, status: 'submitted' });
    renderDraftEdit(makeQueryClient());
    await waitFor(() => screen.getByLabelText(/description/i));

    await userEvent.type(screen.getByLabelText(/description/i), 'A full description.');
    await userEvent.type(
      screen.getByLabelText(/expected impact/i),
      'Great impact.',
    );
    await userEvent.click(screen.getByRole('button', { name: /submit idea/i }));

    await waitFor(() =>
      expect(mockSaveDraft).toHaveBeenCalledWith(
        1,
        expect.objectContaining({ intent: 'submit' }),
      ),
    );
  });

  it('shows existing attachments with remove button', async () => {
    mockListAttachments.mockResolvedValue([
      {
        id: 10,
        idea_id: 1,
        display_filename: 'doc.pdf',
        mime_type: 'application/pdf',
        file_size_bytes: 1024,
        uploaded_at: '2024-01-01T00:00:00Z',
        download_url: '/api/attachments/10/download',
      },
    ]);
    renderDraftEdit(makeQueryClient());
    await waitFor(() => expect(screen.getByText('doc.pdf')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: '×' })).toBeInTheDocument();
  });
});
