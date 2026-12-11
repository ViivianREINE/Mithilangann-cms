import { describe, expect, it } from 'vitest';
import { availableActions, atLeast } from '@/lib/roles';
import { emptyForm, toPayload } from '@/components/EntryEditor';

describe('role mirror (UX only; API enforces)', () => {
  it('ranks roles', () => {
    expect(atLeast('publisher', 'reviewer')).toBe(true);
    expect(atLeast('editor', 'reviewer')).toBe(false);
  });
  it('offers only legal transitions per role and state', () => {
    expect(availableActions('editor', 'draft')).toEqual(['submit']);
    expect(availableActions('editor', 'in_review')).toEqual([]);
    expect(availableActions('reviewer', 'in_review')).toEqual(['approve', 'reject']);
    expect(availableActions('publisher', 'approved')).toEqual(['reject', 'publish', 'archive']);
    expect(availableActions('admin', 'archived')).toEqual(['restore']);
  });
});

describe('entry payload', () => {
  it('drops empty language versions, trims and converts numbers', () => {
    const f = emptyForm('origins', 'event');
    f.slug = ' test-slug ';
    f.startYear = '-600'; f.latitude = ''; f.regions = 'Darbhanga,  Madhubani ,';
    f.translations = { en: { locale: 'en', title: ' Title ', summary: '' }, mai: { locale: 'mai', title: '' } };
    const p = toPayload(f);
    expect(p.slug).toBe('test-slug');
    expect(p.startYear).toBe(-600);
    expect(p.latitude).toBeNull();
    expect(p.regions).toEqual(['Darbhanga', 'Madhubani']);
    expect(p.translations).toHaveLength(1);
    expect(p.translations[0]).toMatchObject({ locale: 'en', title: 'Title', summary: null });
  });
  it('preserves Devanagari text exactly', () => {
    const f = emptyForm();
    f.translations = { mai: { locale: 'mai', title: 'अहाँ केहन छी?' } };
    expect(toPayload(f).translations[0].title).toBe('अहाँ केहन छी?');
  });
});
