import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Conversation, ConversationDocument } from './schemas/conversation.schema.js';
import { DoctorProfile, DoctorProfileDocument } from '../doctors/schemas/doctor-profile.schema.js';
import { PaginationDto } from '../../common/dto/pagination.dto.js';

@Injectable()
export class ConversationsService {
  constructor(
    @InjectModel(Conversation.name) private conversationModel: Model<ConversationDocument>,
    @InjectModel(DoctorProfile.name) private profileModel: Model<DoctorProfileDocument>,
  ) {}

  async start(patientId: string, doctorId: string) {
    const doctor = await this.profileModel.exists({ user: doctorId, isVerified: true });
    if (!doctor) throw new NotFoundException('Doctor not found');

    return this.conversationModel.findOneAndUpdate(
      { patient: patientId, doctor: doctorId },
      { $setOnInsert: { patient: patientId, doctor: doctorId } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  }

  async findMine(userId: string, { page, limit }: PaginationDto) {
    const filter = { $or: [{ patient: userId }, { doctor: userId }] };

    const [data, total] = await Promise.all([
      this.conversationModel
        .find(filter)
        .sort({ lastMessageAt: -1, _id: 1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('patient', 'firstName lastName')
        .populate('doctor', 'firstName lastName'),
      this.conversationModel.countDocuments(filter),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOneForUser(userId: string, id: string) {
    const conversation = await this.conversationModel.findOne({
      _id: id,
      $or: [{ patient: userId }, { doctor: userId }],
    });
    if (!conversation) throw new NotFoundException('Conversation not found');
    return conversation;
  }

  async isLinked(doctorId: string, patientId: string) {
    const link = await this.conversationModel.exists({ doctor: doctorId, patient: patientId });
    return !!link;
  }
}