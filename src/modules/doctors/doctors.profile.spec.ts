import { describe, it, expect, vi } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { DoctorsService } from './doctors.service.js';

function setup(existing: unknown = null) {
  const profileModel = {
    findOne: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue(existing) }),
    create: vi.fn(),
  };
  const service = new DoctorsService(profileModel as any, {} as any);
  return { service, profileModel };
}

const required = { specialty: 'Cardiology', licenseNumber: 'TN-1', city: 'Tunis' };

describe('DoctorsService profile', () => {
  it('creates a profile the first time', async () => {
    const { service, profileModel } = setup();

    await service.upsertMyProfile('u1', required);

    expect(profileModel.create).toHaveBeenCalledWith({ ...required, user: 'u1' });
  });

  it('requires the main fields to create a profile', async () => {
    const { service } = setup();

    await expect(service.upsertMyProfile('u1', { city: 'Tunis' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('updates only the fields that were sent', async () => {
    const profile = { set: vi.fn(), save: vi.fn() };
    const { service } = setup(profile);

    await service.upsertMyProfile('u1', { city: 'Sousse', bio: undefined });

    expect(profile.set).toHaveBeenCalledWith({ city: 'Sousse' });
    expect(profile.save).toHaveBeenCalled();
  });

  it('returns 404 for an invalid doctor id', async () => {
    const { service } = setup();

    await expect(service.findOne('abc')).rejects.toBeInstanceOf(NotFoundException);
  });
});