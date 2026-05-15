import { describe, it, expect } from 'vitest';
import { validateTaskInputs } from './validateTaskInputs';

describe('validateTaskInputs', () => {
  it('should return title error "Task title is required" when title is empty string', () => {
    const { titleError } = validateTaskInputs({ title: '', tag: '' });
    expect(titleError).toBe('Task title is required');
  });

  it('should return title error "Task title must be 140 characters or fewer" when title has 141 chars', () => {
    const { titleError } = validateTaskInputs({ title: 'A'.repeat(141), tag: '' });
    expect(titleError).toBe('Task title must be 140 characters or fewer');
  });

  it('should return tag error "Project tag must be 20 characters or fewer" when tag has 21 chars', () => {
    const { tagError } = validateTaskInputs({ title: 'Valid', tag: 'T'.repeat(21) });
    expect(tagError).toBe('Project tag must be 20 characters or fewer');
  });

  it('should return no title error when title has exactly 140 characters', () => {
    const { titleError } = validateTaskInputs({ title: 'A'.repeat(140), tag: '' });
    expect(titleError).toBeUndefined();
  });

  it('should return no errors when title is valid and tag is empty', () => {
    const result = validateTaskInputs({ title: 'Valid title', tag: '' });
    expect(result.titleError).toBeUndefined();
    expect(result.tagError).toBeUndefined();
  });

  it('should return no errors when both title and tag are within limits', () => {
    const result = validateTaskInputs({ title: 'Valid', tag: 'T'.repeat(20) });
    expect(result.titleError).toBeUndefined();
    expect(result.tagError).toBeUndefined();
  });
});
