import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BadRequestException } from '@nestjs/common';
import { DoctorsService } from './doctors.service.js';

describe('DoctorsService', () => {
  let service: DoctorsService;
  let profileModel: any;

  beforeEach(() => {
    profileModel = { findOne: vi.fn(), find: vi.fn(), countDocuments: vi.fn() };
    service = new DoctorsService(profileModel, {} as any);
  });

  // Makes the service "find" a doctor with Monday 09:00-12:00
  const fakeDoctor = () =>
    vi.spyOn(service, 'findOne').mockResolvedValue({
      slotDuration: 30,
      availability: [{ dayOfWeek: 1, startTime: '09:00', endTime: '12:00' }],
    } as any);

  it('returns the slots of an available day', async () => {
    fakeDoctor();
    const result = await service.getSlots('id', '2026-12-28'); // Monday
    expect(result.slots).toHaveLength(6);
    expect(result.slots[0]).toEqual({ startTime: '09:00', endTime: '09:30' });
  });

  it('returns no slots on a day off', async () => {
    fakeDoctor();
    const result = await service.getSlots('id', '2026-12-29'); // Tuesday
    expect(result.slots).toEqual([]);
  });

  it('rejects overlapping availability', async () => {
    const dto = {
      availability: [
        { dayOfWeek: 1, startTime: '09:00', endTime: '12:00' },
        { dayOfWeek: 1, startTime: '11:00', endTime: '14:00' },
      ],
    };
    await expect(service.setAvailability('userId', dto)).rejects.toThrow(BadRequestException);
  });

  it('rejects a block that ends before it starts', async () => {
    const dto = { availability: [{ dayOfWeek: 1, startTime: '12:00', endTime: '09:00' }] };
    await expect(service.setAvailability('userId', dto)).rejects.toThrow(BadRequestException);
  });

  it('filters and paginates the search', async () => {
    const query = {
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      populate: vi.fn().mockReturnThis(),
      exec: vi.fn().mockResolvedValue([]),
    };
    profileModel.find.mockReturnValue(query);
    profileModel.countDocuments.mockReturnValue({ exec: vi.fn().mockResolvedValue(25) });

    const result = await service.search({ city: 'Tunis', page: 2, limit: 10 });

    expect(profileModel.find).toHaveBeenCalledWith({ city: /^Tunis$/i });
    expect(query.skip).toHaveBeenCalledWith(10);
    expect(result.totalPages).toBe(3);
  });
});