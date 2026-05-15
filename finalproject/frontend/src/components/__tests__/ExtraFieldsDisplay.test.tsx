import { render, screen } from '@testing-library/react';
import { ExtraFieldsDisplay } from '../ExtraFieldsDisplay';

describe('ExtraFieldsDisplay', () => {
  it('renders nothing when extraFields is empty', () => {
    const { container } = render(<ExtraFieldsDisplay extraFields={{}} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders field labels using EXTRA_FIELD_LABELS mapping', () => {
    render(<ExtraFieldsDisplay extraFields={{ affected_team: 'Engineering' }} />);
    expect(screen.getByText('Affected Team')).toBeInTheDocument();
    expect(screen.getByText('Engineering')).toBeInTheDocument();
  });

  it('formats boolean true as Yes', () => {
    render(<ExtraFieldsDisplay extraFields={{ involves_automation: true }} />);
    expect(screen.getByText('Yes')).toBeInTheDocument();
  });

  it('formats boolean false as No', () => {
    render(<ExtraFieldsDisplay extraFields={{ requires_external_expertise: false }} />);
    expect(screen.getByText('No')).toBeInTheDocument();
  });

  it('falls back to raw key when no label mapping exists', () => {
    render(<ExtraFieldsDisplay extraFields={{ mystery_field: 'surprise' }} />);
    expect(screen.getByText('mystery_field')).toBeInTheDocument();
    expect(screen.getByText('surprise')).toBeInTheDocument();
  });

  it('skips null and undefined values', () => {
    const { container } = render(
      <ExtraFieldsDisplay extraFields={{ nully: null, undefy: undefined }} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders multiple fields', () => {
    render(
      <ExtraFieldsDisplay
        extraFields={{
          technology_stack: 'React',
          complexity: 'medium',
          requires_external_expertise: true,
        }}
      />
    );
    expect(screen.getByText('Technology Stack')).toBeInTheDocument();
    expect(screen.getByText('React')).toBeInTheDocument();
    expect(screen.getByText('Complexity')).toBeInTheDocument();
    expect(screen.getByText('medium')).toBeInTheDocument();
    expect(screen.getByText('Yes')).toBeInTheDocument();
  });
});
