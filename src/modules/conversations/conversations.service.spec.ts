import { describe, it, expect, vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { ConversationsService } from './conversations.service.js';

function setup() {
  const conversationModel = {
    findOneAndUpdate: vi.fn().mockResolvedValue({ _id: 'c1' }),
    findOne: vi.fn().mockResolvedValue(null),
  };
  const profileModel = { exists: vi.fn().mockResolvedValue({ _id: 'd' }) };
  const service = new ConversationsService(conversationModel as any, profileModel as any);
  return { service, conversationModel, profileModel };
}

describe('ConversationsService', () => {
  it('starts a conversation with a verified doctor', async () => {
    const { service, conversationModel } = setup();

    await service.start('p1', 'd1');

    const [filter, , options] = conversationModel.findOneAndUpdate.mock.calls[0];
    expect(filter).toEqual({ patient: 'p1', doctor: 'd1' });
    expect(options.upsert).toBe(true);
  });

  it('refuses an unknown or unverified doctor', async () => {
    const { service, profileModel } = setup();
    profileModel.exists.mockResolvedValue(null);

    await expect(service.start('p1', 'd1')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('hides a conversation from a non participant', async () => {
    const { service } = setup();

    await expect(service.findOneForUser('x', 'c1')).rejects.toBeInstanceOf(NotFoundException);
  });
});