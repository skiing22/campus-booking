import { describe, expect, it } from 'vitest';
import { addDays, buildSlots, isRealDay, toDate, toDay } from '../src/utils/slots.js';

describe('slots', () => {
  it('splits 9-11 into four half hours and leaves out the end', () => {
    const slots = buildSlots(toDate('2027-02-01', '09:00'), toDate('2027-02-01', '11:00'));
    expect(slots.map((s) => s.toISOString())).toEqual([
      '2027-02-01T03:30:00.000Z',
      '2027-02-01T04:00:00.000Z',
      '2027-02-01T04:30:00.000Z',
      '2027-02-01T05:00:00.000Z',
    ]);
  });

  it('uses the India date, not the UTC date', () => {
    expect(toDay(new Date('2027-01-31T19:00:00Z'))).toBe('2027-02-01');
  });

  it('handles month ends and fake dates', () => {
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01');
    expect(isRealDay('2027-02-30')).toBe(false);
    expect(isRealDay('2028-02-29')).toBe(true);
  });
});
