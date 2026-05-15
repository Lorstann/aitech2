import { EXTRA_FIELD_LABELS, CATEGORY_GUIDANCE } from '../extraFieldLabels';

const CANONICAL_CATEGORIES = [
  'Cost Reduction',
  'Process Improvement',
  'Customer Experience',
  'Technology & Innovation',
  'People & Culture',
  'Other',
] as const;

// Cost Reduction fields
const COST_REDUCTION_KEYS = ['estimated_savings_usd', 'payback_period_months', 'implementation_cost_usd'];
// Process Improvement fields
const PROCESS_IMPROVEMENT_KEYS = ['affected_team', 'time_saved_hours_per_week', 'involves_automation'];
// Customer Experience fields
const CUSTOMER_EXPERIENCE_KEYS = ['customer_segment', 'satisfaction_metric', 'urgency'];
// Technology & Innovation fields
const TECHNOLOGY_INNOVATION_KEYS = ['technology_stack', 'complexity', 'requires_external_expertise'];
// People & Culture fields
const PEOPLE_CULTURE_KEYS = ['affected_employee_group', 'hr_sub_category', 'scope'];
// Other fields
const OTHER_KEYS = ['additional_context'];

const ALL_FIELD_KEYS = [
  ...COST_REDUCTION_KEYS,
  ...PROCESS_IMPROVEMENT_KEYS,
  ...CUSTOMER_EXPERIENCE_KEYS,
  ...TECHNOLOGY_INNOVATION_KEYS,
  ...PEOPLE_CULTURE_KEYS,
  ...OTHER_KEYS,
];

describe('EXTRA_FIELD_LABELS', () => {
  it('has a label for every expected field key', () => {
    for (const key of ALL_FIELD_KEYS) {
      expect(EXTRA_FIELD_LABELS[key]).toBeTruthy();
    }
  });

  it('returns human-readable label for affected_team', () => {
    expect(EXTRA_FIELD_LABELS['affected_team']).toBe('Affected Team');
  });

  it('returns human-readable label for technology_stack', () => {
    expect(EXTRA_FIELD_LABELS['technology_stack']).toBe('Technology Stack');
  });

  it('returns human-readable label for hr_sub_category', () => {
    expect(EXTRA_FIELD_LABELS['hr_sub_category']).toBe('HR Sub-category');
  });
});

describe('CATEGORY_GUIDANCE', () => {
  it('has non-empty guidance for all 6 canonical categories', () => {
    for (const cat of CANONICAL_CATEGORIES) {
      expect(CATEGORY_GUIDANCE[cat]).toBeTruthy();
    }
  });

  it('guidance text for Cost Reduction mentions savings', () => {
    expect(CATEGORY_GUIDANCE['Cost Reduction'].toLowerCase()).toContain('saving');
  });

  it('guidance text for Process Improvement mentions team', () => {
    expect(CATEGORY_GUIDANCE['Process Improvement'].toLowerCase()).toContain('team');
  });
});
