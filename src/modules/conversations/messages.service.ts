import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Message, MessageDocument } from './schemas/message.schema.js';
import { Conversation, ConversationDocument } from './schemas/conversation.schema.js';
import { ConversationsService } from './conversations.service.js';
import { PaginationDto } from '../../common/dto/pagination.dto.js';

@Injectable()
export class MessagesService {
  constructor(
    @InjectModel(Message.name) private messageModel: Model<MessageDocument>,
    @InjectModel(Conversation.name) private conversationModel: Model<ConversationDocument>,
    private readonly conversationsService: ConversationsService,
  ) {}

  async send(userId: string, conversationId: string, content: string) {
    const conversation = await this.conversationsService.findOneForUser(userId, conversationId);
    const sentByPatient = conversation.patient.toString() === userId;

    const message = await this.messageModel.create({
      conversation: conversationId,
      sender: userId,
      content,
    });

    await this.conversationModel.updateOne(
      { _id: conversationId },
      {
        $set: { lastMessageAt: new Date() },
        $inc: sentByPatient ? { unreadByDoctor: 1 } : { unreadByPatient: 1 },
      },
    );

    return message;
  }

  async findAll(userId: string, conversationId: string, { page, limit }: PaginationDto) {
    await this.conversationsService.findOneForUser(userId, conversationId);
    const filter = { conversation: conversationId };

    const [data, total] = await Promise.all([
      this.messageModel
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      this.messageModel.countDocuments(filter),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async markAsRead(userId: string, conversationId: string) {
    const conversation = await this.conversationsService.findOneForUser(userId, conversationId);
    const isPatient = conversation.patient.toString() === userId;

    const result = await this.messageModel.updateMany(
      { conversation: conversationId, sender: { $ne: userId }, readAt: null },
      { $set: { readAt: new Date() } },
    );

    await this.conversationModel.updateOne(
      { _id: conversationId },
      { $set: isPatient ? { unreadByPatient: 0 } : { unreadByDoctor: 0 } },
    );

    return { markedAsRead: result.modifiedCount };
  }
}