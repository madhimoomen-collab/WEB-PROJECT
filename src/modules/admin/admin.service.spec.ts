import { describe, it, expect, vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { AdminService } from './admin.service.js';

// A fake Mongoose query: every method can be chained, exec() gives the result
function fakeQuery(result: unknown) {
  return {
    sort: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    populate: vi.fn().mockReturnThis(),
    exec: vi.fn().mockResolvedValue(result),
  };
}

function setup() {
  const userModel = { find: vi.fn(), countDocuments: vi.fn() };
  const profileModel = { findByIdAndUpdate: vi.fn() };
  const service = new AdminService(userModel as any, profileModel as any);
  return { service, userModel, profileModel };
}

describe('AdminService', () => {
  it('filters and paginates users', async () => {
    const { service, userModel } = setup();
    const query = fakeQuery([]);
    userModel.find.mockReturnValue(query);
    userModel.countDocuments.mockReturnValue(fakeQuery(25));

    const result = await service.listUsers({ role: 'DOCTOR' as any, isActive: false, page: 2, limit: 10 });

    expect(userModel.find).toHaveBeenCalledWith({ role: 'DOCTOR', isActive: false });
    expect(query.skip).toHaveBeenCalledWith(10);
    expect(result.totalPages).toBe(3);
  });

  it('verifies a doctor', async () => {
    const { service, profileModel } = setup();
    profileModel.findByIdAndUpdate.mockReturnValue(fakeQuery({ isVerified: true }));

    await service.verifyDoctor('id1', true);

    expect(profileModel.findByIdAndUpdate).toHaveBeenCalledWith(
      'id1',
      { $set: { isVerified: true } },
      { new: true },
    );
  });

  it('returns 404 for an unknown doctor', async () => {
    const { service, profileModel } = setup();
    profileModel.findByIdAndUpdate.mockReturnValue(fakeQuery(null));
    await expect(service.verifyDoctor('id1', true)).rejects.toBeInstanceOf(NotFoundException);
  });
});
