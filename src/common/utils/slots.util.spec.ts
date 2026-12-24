import { describe, it, expect } from 'vitest';
import { generateSlots, getDayOfWeek } from './slots.util.js';

describe('slots util', () => {
  it('finds the day of week', () => {
    expect(getDayOfWeek('2027-01-04')).toBe(1);
  });

  it('generates slots inside an availability window', () => {
    const slots = generateSlots(
      [{ dayOfWeek: 1, startTime: '09:00', endTime: '10:30' }],
      30,
      '2027-01-04',
    );
    expect(slots.map((slot) => slot.startTime)).toEqual(['09:00', '09:30', '10:00']);
    expect(slots[2].endTime).toBe('10:30');
  });

  it('returns no slots on a day without availability', () => {
    const slots = generateSlots(
      [{ dayOfWeek: 1, startTime: '09:00', endTime: '12:00' }],
      30,
      '2027-01-05',
    );
    expect(slots).toEqual([]);
  });

  it('returns no slots for an invalid date', () => {
    expect(generateSlots([{ dayOfWeek: 1, startTime: '09:00', endTime: '12:00' }], 30, 'abc')).toEqual([]);
  });
});