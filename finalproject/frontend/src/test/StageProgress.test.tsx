/**
 * StageProgress component tests — US-021, US-022, US-023
 */
import { render, screen } from '@testing-library/react';
import { StageProgress } from '../components/shared/StageProgress';
import type { StageReview } from '../types';

const makeReview = (stageId: number, outcome: string): StageReview => ({
  id: stageId,
  idea_id: 1,
  stage_id: stageId,
  reviewer_id: 10,
  outcome,
  comment: null,
  reviewed_at: '2026-01-01T12:00:00Z',
  stage_name: null,
});

describe('StageProgress — pipeline indicator', () => {
  it('renders 4 stage labels', () => {
    render(<StageProgress currentStatus="submitted" />);
    expect(screen.getByLabelText(/Initial Screening/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Technical Review/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Business Impact/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Final Selection/i)).toBeInTheDocument();
  });

  it('marks stage 1 as active when status is submitted', () => {
    render(<StageProgress currentStatus="submitted" />);
    const dot = screen.getByLabelText('Initial Screening: active');
    expect(dot).toBeInTheDocument();
  });

  it('marks stage 1 as completed and stage 2 as active after advancing', () => {
    render(<StageProgress currentStatus="technical_review" reviews={[makeReview(1, 'pass')]} />);
    expect(screen.getByLabelText('Initial Screening: completed')).toBeInTheDocument();
    expect(screen.getByLabelText('Technical Review: active')).toBeInTheDocument();
    expect(screen.getByLabelText('Business Impact: pending')).toBeInTheDocument();
    expect(screen.getByLabelText('Final Selection: pending')).toBeInTheDocument();
  });

  it('marks all stages completed when status is approved', () => {
    render(
      <StageProgress
        currentStatus="approved"
        reviews={[
          makeReview(1, 'pass'),
          makeReview(2, 'feasible'),
          makeReview(3, 'high_impact'),
          makeReview(4, 'accepted'),
        ]}
      />
    );
    expect(screen.getByLabelText('Initial Screening: completed')).toBeInTheDocument();
    expect(screen.getByLabelText('Technical Review: completed')).toBeInTheDocument();
    expect(screen.getByLabelText('Business Impact: completed')).toBeInTheDocument();
    expect(screen.getByLabelText('Final Selection: completed')).toBeInTheDocument();
  });

  it('marks the rejection stage as rejected when idea is rejected', () => {
    render(
      <StageProgress
        currentStatus="rejected"
        reviews={[makeReview(1, 'pass'), makeReview(2, 'reject')]}
      />
    );
    expect(screen.getByLabelText('Technical Review: rejected')).toBeInTheDocument();
  });

  it('marks the stage as needs_revision', () => {
    render(
      <StageProgress
        currentStatus="needs_revision"
        reviews={[makeReview(1, 'pass'), makeReview(2, 'needs_revision')]}
      />
    );
    expect(screen.getByLabelText('Technical Review: needs_revision')).toBeInTheDocument();
  });

  it('shows correct aria-label on pipeline wrapper', () => {
    render(<StageProgress currentStatus="business_review" />);
    expect(screen.getByLabelText('Pipeline progress')).toBeInTheDocument();
  });
});
