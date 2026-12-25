import { describe, it, expect, vi } from 'vitest';
import { PatientsService } from './patients.service.js';
import { UpdatePatientProfileDto } from './dto/update-patient-profile.dto.js';

function setup() {
  const profileModel = {
    findOneAndUpdate: vi.fn().mockResolvedValue({ user: 'user1' }),
  };
  const service = new PatientsService(profileModel as any);
  return { service, profileModel };
}

describe('PatientsService', () => {
  it('creates the profile on first access (upsert)', async () => {
    const { service, profileModel } = setup();

    await service.getOrCreate('user1');

    const [filter, , options] = profileModel.findOneAndUpdate.mock.calls[0];
    expect(filter).toEqual({ user: 'user1' });
    expect(options.upsert).toBe(true);
  });

  it('updates only the fields that were sent', async () => {
    const { service, profileModel } = setup();
    const dto = Object.assign(new UpdatePatientProfileDto(), { gender: 'MALE' });

    await service.update('user1', dto as any);

    const [filter, update, options] = profileModel.findOneAndUpdate.mock.calls[0];
    expect(filter).toEqual({ user: 'user1' });
    expect(update).toEqual({ $set: { gender: 'MALE' } });
    expect(options.runValidators).toBe(true);
  });
});