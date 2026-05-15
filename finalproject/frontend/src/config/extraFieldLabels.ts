/**
 * Human-readable labels and guidance text for per-category extra fields.
 *
 * EXTRA_FIELD_LABELS maps each field key to a display label.
 * CATEGORY_GUIDANCE provides a short guidance sentence shown above the
 * extra-fields section for each category.
 */

export const EXTRA_FIELD_LABELS: Record<string, string> = {
  // Cost Reduction
  estimated_savings_usd: 'Estimated Savings (USD)',
  payback_period_months: 'Payback Period (months)',
  implementation_cost_usd: 'Implementation Cost (USD)',

  // Process Improvement
  affected_team: 'Affected Team',
  time_saved_hours_per_week: 'Time Saved (hours/week)',
  involves_automation: 'Involves Automation',

  // Customer Experience
  customer_segment: 'Customer Segment',
  satisfaction_metric: 'Satisfaction Metric',
  urgency: 'Urgency',

  // Technology & Innovation
  technology_stack: 'Technology Stack',
  complexity: 'Complexity',
  requires_external_expertise: 'Requires External Expertise',

  // People & Culture
  affected_employee_group: 'Affected Employee Group',
  hr_sub_category: 'HR Sub-category',
  scope: 'Scope',

  // Other
  additional_context: 'Additional Context',
};

export const CATEGORY_GUIDANCE: Record<string, string> = {
  'Cost Reduction': 'Provide financial details to help evaluators assess the savings opportunity.',
  'Process Improvement': 'Describe the team affected and the expected time savings.',
  'Customer Experience': 'Identify the customer segment and how success will be measured.',
  'Technology & Innovation': 'Specify the technology involved and the complexity of implementation.',
  'People & Culture': 'Describe the employee group affected and the HR focus area.',
  Other: 'Add any additional context that may help evaluators understand your idea.',
};
