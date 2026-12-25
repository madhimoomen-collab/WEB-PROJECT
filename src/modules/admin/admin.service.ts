import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../users/schemas/user.schema.js';
import { DoctorProfile, DoctorProfileDocument } from '../doctors/schemas/doctor-profile.schema.js';
import { ListUsersDto } from './dto/list-users.dto.js';

@Injectable()
export class AdminService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @InjectModel(DoctorProfile.name)
    private readonly profileModel: Model<DoctorProfileDocument>,
  ) {}

  async listUsers({ role, isActive, q, sort = '-createdAt', page, limit }: ListUsersDto) {
    const filter: Record<string, unknown> = {};

    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive;

    if (q) {
      // Escape special characters so user input is treated as plain text
      const text = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ firstName: text }, { lastName: text }, { email: text }];
    }

    // passwordHash and refreshTokenHash are select:false, so they are never returned
    const [data, total] = await Promise.all([
      this.userModel
        .find(filter)
        .sort(`${sort} _id`) // _id keeps the order stable between pages
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.userModel.countDocuments(filter).exec(),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async verifyDoctor(profileId: string, isVerified: boolean) {
    const profile = await this.profileModel
      .findByIdAndUpdate(profileId, { $set: { isVerified } }, { new: true })
      .populate('user', 'firstName lastName email')
      .exec();
    if (!profile) throw new NotFoundException('Doctor not found');
    return profile;
  }
}
