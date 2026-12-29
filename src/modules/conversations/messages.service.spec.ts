import { describe, it, expect, vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { MessagesService } from './messages.service.js';

function setup() {
  const messageModel = {
    create: vi.fn().mockResolvedValue({ _id: 'm1' }),
    updateMany: vi.fn().mockResolvedValue({ modifiedCount: 2 }),
  };
  const conversationModel = { updateOne: vi.fn() };
  const conversations = {
    findOneForUser: vi.fn().mockResolvedValue({ patient: 'p1', doctor: 'd1' }),
  };
  const service = new MessagesService(
    messageModel as any,
    conversationModel as any,
    conversations as any,
  );
  return { service, messageModel, conversationModel, conversations };
}

describe('MessagesService', () => {
  it('increments the doctor unread counter when the patient writes', async () => {
    const { service, conversationModel } = setup();

    await service.send('p1', 'c1', 'Hello');

    const [, update] = conversationModel.updateOne.mock.calls[0];
    expect(update.$inc).toEqual({ unreadByDoctor: 1 });
  });

  it('refuses a user outside the conversation', async () => {
    const { service, conversations, messageModel } = setup();
    conversations.findOneForUser.mockRejectedValue(new NotFoundException());

    await expect(service.send('x', 'c1', 'Hi')).rejects.toBeInstanceOf(NotFoundException);
    expect(messageModel.create).not.toHaveBeenCalled();
  });

  it('marks only the messages of the other person as read', async () => {
    const { service, messageModel, conversationModel } = setup();

    const result = await service.markAsRead('d1', 'c1');

    const [filter] = messageModel.updateMany.mock.calls[0];
    expect(filter.sender).toEqual({ $ne: 'd1' });
    const [, update] = conversationModel.updateOne.mock.calls[0];
    expect(update.$set).toEqual({ unreadByDoctor: 0 });
    expect(result.markedAsRead).toBe(2);
  });
});