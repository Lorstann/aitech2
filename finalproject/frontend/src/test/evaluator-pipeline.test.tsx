/**
 * Evaluator pipeline integration tests — US-021 AC (evaluator side), US-022 AC
 * Tests the EvaluatorIdeaDetail page with the pipeline review panel rendered.
 */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi, describe, it, expect, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import EvaluatorIdeaDetail from '../pages/evaluator/IdeaDetail';
import { ideasApi } from '../api/ideas';
import { filesApi } from '../api/files';
import { evaluationsApi } from '../api/evaluations';
import { stagesApi } from '../api/stages';

// ------------------------------------------------------------------
// Helpers
// ------------------------------------------------------------------
function makeQueryClient() {
  return new QueryClient({ defaultOptions: { queries: { retry: false } } });
}

function renderIdeaDetail(qc: QueryClient, ideaId = 1) {
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[`/evaluator/ideas/${ideaId}`]}>
        <Routes>
          <Route path="/evaluator/ideas/:id" element={<EvaluatorIdeaDetail />} />
          <Route path="/evaluator" element={<div>Dashboard</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

// ------------------------------------------------------------------
// Shared fixtures
// ------------------------------------------------------------------
const mockStages = [
  {
    id: 1,
    name: 'Initial Screening',
    display_order: 1,
    description: 'First-pass triage.',
    valid_outcomes: [
      { outcome: 'pass', is_rejection: false },
      { outcome: 'reject_early', is_rejection: true },
    ],
    advances_to_status: 'technical_review',
  },
  {
    id: 2,
    name: 'Technical Review',
    display_order: 2,
    description: 'Technical feasibility.',
    valid_outcomes: [
      { outcome: 'feasible', is_rejection: false },
      { outcome: 'needs_revision', is_rejection: false },
      { outcome: 'reject', is_rejection: true },
    ],
    advances_to_status: 'business_review',
  },
  {
    id: 3,
    name: 'Business Impact Assessment',
    display_order: 3,
    description: 'Business impact rating.',
    valid_outcomes: [
      { outcome: 'high_impact', is_rejection: false },
      { outcome: 'low_impact', is_rejection: false },
      { outcome: 'reject', is_rejection: true },
    ],
    advances_to_status: 'final_review',
  },
  {
    id: 4,
    name: 'Final Selection',
    display_order: 4,
    description: 'Final admin decision.',
    valid_outcomes: [
      { outcome: 'accepted', is_rejection: false },
      { outcome: 'reject', is_rejection: true },
    ],
    advances_to_status: 'approved',
  },
];

const mockIdea = {
  id: 1,
  submitter_id: 5,
  title: 'Test Idea',
  description: 'A test description.',
  category: 'Other',
  expected_impact: 'High impact.',
  status: 'submitted',
  created_at: '2026-01-01T10:00:00Z',
  status_changed_at: '2026-01-01T10:00:00Z',
  updated_at: null,
  is_overdue: false,
  extra_fields: {},
  attachment: null,
  evaluation: null,
};

// ------------------------------------------------------------------
// Mocks
// ------------------------------------------------------------------
vi.mock('../api/ideas', () => ({
  ideasApi: {
    getIdea: vi.fn(),
  },
}));

vi.mock('../api/files', () => ({
  filesApi: {
    listAttachments: vi.fn(),
  },
}));

vi.mock('../api/evaluations', () => ({
  evaluationsApi: {
    patchIdeaStatus: vi.fn(),
  },
}));

vi.mock('../api/stages', () => ({
  stagesApi: {
    getStages: vi.fn(),
    getIdeaReviews: vi.fn(),
    advanceIdea: vi.fn(),
  },
}));

// ------------------------------------------------------------------
// Tests
// ------------------------------------------------------------------
describe('EvaluatorIdeaDetail — pipeline panel', () => {
  beforeEach(() => {
    vi.mocked(ideasApi.getIdea).mockResolvedValue(mockIdea);
    vi.mocked(filesApi.listAttachments).mockResolvedValue([]);
    vi.mocked(stagesApi.getStages).mockResolvedValue(mockStages);
    vi.mocked(stagesApi.getIdeaReviews).mockResolvedValue([]);
    vi.mocked(evaluationsApi.patchIdeaStatus).mockResolvedValue(mockIdea);
  });

  it('renders idea title', async () => {
    renderIdeaDetail(makeQueryClient());
    await waitFor(() => screen.getByText('Test Idea'));
    expect(screen.getByText('Test Idea')).toBeInTheDocument();
  });

  it('renders the Pipeline Progress section', async () => {
    renderIdeaDetail(makeQueryClient());
    await waitFor(() => screen.getByText('Pipeline Progress'));
    expect(screen.getByText('Pipeline Progress')).toBeInTheDocument();
  });

  it('renders the stage name and outcome selector for submitted idea', async () => {
    renderIdeaDetail(makeQueryClient());
    // Wait for the idea title first (confirms idea loaded), then check stage name
    await waitFor(() => screen.getByText('Test Idea'), { timeout: 3000 });
    // Stage name appears in the action panel header
    await waitFor(() => expect(screen.getAllByText('Initial Screening').length).toBeGreaterThan(0), {
      timeout: 3000,
    });
    expect(screen.getByRole('combobox')).toBeInTheDocument();
  });

  it('shows outcomes in the dropdown', async () => {
    renderIdeaDetail(makeQueryClient());
    await waitFor(() => screen.getByRole('combobox'));
    const select = screen.getByRole('combobox') as HTMLSelectElement;
    const options = Array.from(select.options).map((o) => o.text);
    // outcome "reject_early" is rendered with underscores replaced as "reject early"
    expect(options.some((o) => o.includes('reject early'))).toBe(true);
    expect(options.some((o) => o.includes('pass'))).toBe(true);
  });

  it('renders "Approved for implementation" label when status is approved', async () => {
    vi.mocked(ideasApi.getIdea).mockResolvedValue({ ...mockIdea, status: 'approved' });
    renderIdeaDetail(makeQueryClient());
    await waitFor(() => screen.getByText(/approved for implementation/i));
    expect(screen.getByText(/approved for implementation/i)).toBeInTheDocument();
  });

  it('renders needs_revision disabled panel', async () => {
    vi.mocked(ideasApi.getIdea).mockResolvedValue({ ...mockIdea, status: 'needs_revision' });
    renderIdeaDetail(makeQueryClient());
    await waitFor(() => screen.getByText(/Awaiting Revision/i));
    expect(screen.getByText(/Awaiting Revision/i)).toBeInTheDocument();
  });

  it('renders stage review history when reviews exist', async () => {
    vi.mocked(stagesApi.getIdeaReviews).mockResolvedValue([
      {
        id: 1,
        idea_id: 1,
        stage_id: 1,
        reviewer_id: 10,
        outcome: 'pass',
        comment: null,
        reviewed_at: '2026-01-02T09:00:00Z',
        stage_name: 'Initial Screening',
      },
    ]);
    vi.mocked(ideasApi.getIdea).mockResolvedValue({ ...mockIdea, status: 'technical_review' });
    renderIdeaDetail(makeQueryClient());
    await waitFor(() => screen.getByText('Stage Review History'));
    expect(screen.getByText('Stage Review History')).toBeInTheDocument();
    expect(screen.getByText(/pass/i)).toBeInTheDocument();
  });

  it('calls advanceIdea when stage review is submitted', async () => {
    vi.mocked(stagesApi.advanceIdea).mockResolvedValue({ ...mockIdea, status: 'technical_review' });
    const user = userEvent.setup();
    renderIdeaDetail(makeQueryClient());
    await waitFor(() => screen.getByRole('combobox'));
    const select = screen.getByRole('combobox');
    await user.selectOptions(select, 'pass');
    const submitBtn = screen.getByRole('button', { name: /Submit Stage Review/i });
    await user.click(submitBtn);
    await waitFor(() => expect(stagesApi.advanceIdea).toHaveBeenCalledWith(1, {
      stage_id: 1,
      outcome: 'pass',
      comment: undefined,
    }));
  });

  it('shows comment error when rejection outcome selected without comment', async () => {
    const user = userEvent.setup();
    renderIdeaDetail(makeQueryClient());
    await waitFor(() => screen.getByRole('combobox'));
    const select = screen.getByRole('combobox');
    await user.selectOptions(select, 'reject_early');
    const submitBtn = screen.getByRole('button', { name: /Submit Stage Review/i });
    await user.click(submitBtn);
    await waitFor(() =>
      expect(screen.getByText(/comment is required/i)).toBeInTheDocument()
    );
  });

  it('shows stage error when advanceIdea mutation fails', async () => {
    vi.mocked(stagesApi.advanceIdea).mockRejectedValue({
      response: { data: { detail: 'Stage advance error' } },
    });
    const user = userEvent.setup();
    renderIdeaDetail(makeQueryClient());
    await waitFor(() => screen.getByRole('combobox'));
    const select = screen.getByRole('combobox');
    await user.selectOptions(select, 'pass');
    const submitBtn = screen.getByRole('button', { name: /Submit Stage Review/i });
    await user.click(submitBtn);
    await waitFor(() =>
      expect(screen.getByText('Stage advance error')).toBeInTheDocument()
    );
  });

  it('renders accept and reject buttons for under_review (legacy) idea', async () => {
    vi.mocked(ideasApi.getIdea).mockResolvedValue({ ...mockIdea, status: 'under_review' });
    renderIdeaDetail(makeQueryClient());
    await waitFor(() => screen.getByRole('button', { name: /Accept/i }));
    expect(screen.getByRole('button', { name: /Accept/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reject/i })).toBeInTheDocument();
  });

  it('shows legacy comment error when deciding without a comment', async () => {
    vi.mocked(ideasApi.getIdea).mockResolvedValue({ ...mockIdea, status: 'under_review' });
    const user = userEvent.setup();
    renderIdeaDetail(makeQueryClient());
    await waitFor(() => screen.getByRole('button', { name: /Accept/i }));
    await user.click(screen.getByRole('button', { name: /Accept/i }));
    await waitFor(() =>
      expect(screen.getByText(/comment is required/i)).toBeInTheDocument()
    );
  });

  it('calls patchIdeaStatus when legacy accept clicked with comment', async () => {
    vi.mocked(ideasApi.getIdea).mockResolvedValue({ ...mockIdea, status: 'under_review' });
    vi.mocked(evaluationsApi.patchIdeaStatus).mockResolvedValue({ ...mockIdea, status: 'accepted' });
    const user = userEvent.setup();
    renderIdeaDetail(makeQueryClient());
    await waitFor(() => screen.getByRole('button', { name: /Accept/i }));
    const textarea = screen.getByPlaceholderText(/Provide your evaluation feedback/i);
    await user.type(textarea, 'Great idea!');
    await user.click(screen.getByRole('button', { name: /Accept/i }));
    await waitFor(() =>
      expect(evaluationsApi.patchIdeaStatus).toHaveBeenCalledWith(1, 'accepted', 'Great idea!')
    );
  });
});
