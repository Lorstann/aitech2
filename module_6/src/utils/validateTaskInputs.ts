interface ValidationInput {
  title: string;
  tag: string;
}

interface ValidationResult {
  titleError?: string;
  tagError?: string;
}

/**
 * Validates task form inputs.
 * @returns An object with optional `titleError` and `tagError` strings.
 *          Both are undefined when inputs are valid.
 */
export const validateTaskInputs = ({ title, tag }: ValidationInput): ValidationResult => {
  const result: ValidationResult = {};

  if (title.trim().length === 0) {
    result.titleError = 'Task title is required';
  } else if (title.length > 140) {
    result.titleError = 'Task title must be 140 characters or fewer';
  }

  if (tag.length > 20) {
    result.tagError = 'Project tag must be 20 characters or fewer';
  }

  return result;
};
