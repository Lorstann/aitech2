import { CATEGORIES } from '../../../pages/submitter/IdeaForm';

describe('CATEGORIES', () => {
  it('contains exactly 6 canonical categories', () => {
    expect(CATEGORIES).toHaveLength(6);
  });

  it('contains Cost Reduction', () => {
    expect(CATEGORIES).toContain('Cost Reduction');
  });

  it('contains Process Improvement', () => {
    expect(CATEGORIES).toContain('Process Improvement');
  });

  it('contains Customer Experience', () => {
    expect(CATEGORIES).toContain('Customer Experience');
  });

  it('contains Technology & Innovation', () => {
    expect(CATEGORIES).toContain('Technology & Innovation');
  });

  it('contains People & Culture', () => {
    expect(CATEGORIES).toContain('People & Culture');
  });

  it('contains Other', () => {
    expect(CATEGORIES).toContain('Other');
  });

  it('does not contain old incorrect category Revenue Growth', () => {
    expect(CATEGORIES).not.toContain('Revenue Growth');
  });

  it('does not contain old incorrect category Technology', () => {
    expect(CATEGORIES).not.toContain('Technology');
  });

  it('does not contain old incorrect category Culture & People', () => {
    expect(CATEGORIES).not.toContain('Culture & People');
  });
});
