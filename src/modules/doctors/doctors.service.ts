import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId } from 'mongoose';
import { DoctorProfile, DoctorProfileDocument } from './schemas/doctor-profile.schema.js';
import { UpdateDoctorProfileDto } from './dto/update-doctor-profile.dto.js';
import { UpdateAvailabilityDto } from './dto/update-availability.dto.js';
import { User, UserDocument } from '../users/schemas/user.schema.js';
import { Role } from '../../common/enums/role.enum.js';
import { SearchDoctorsDto } from './dto/search-doctors.dto.js';

@Injectable()
export class DoctorsService {
    constructor(
    @InjectModel(DoctorProfile.name)
    private readonly profileModel: Model<DoctorProfileDocument>,
    @InjectModel(User.name)
    private readonly userModel: Model<UserDocument>,
  ) {}

    async search({ specialty, city, q, sort = '-createdAt', page = 1, limit = 10 }: SearchDoctorsDto) {
    // Escape special characters so user input is treated as plain text
    const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const filter: Record<string, unknown> = {};

    if (specialty) filter.specialty = new RegExp(`^${escape(specialty)}$`, 'i');
    if (city) filter.city = new RegExp(`^${escape(city)}$`, 'i');

    if (q) {
      const text = new RegExp(escape(q), 'i');
      // Names are in the users collection, so find matching doctors there first
      const userIds = await this.userModel
        .find({ role: Role.DOCTOR, $or: [{ firstName: text }, { lastName: text }] })
        .distinct('_id');
      filter.$or = [{ specialty: text }, { user: { $in: userIds } }];
    }

    const [data, total] = await Promise.all([
      this.profileModel
        .find(filter)
        .sort(`${sort} _id`) // _id keeps the order stable between pages
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('user', 'firstName lastName')
        .exec(),
      this.profileModel.countDocuments(filter).exec(),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

    // Replaces the whole weekly availability
  async setAvailability(userId: string, dto: UpdateAvailabilityDto) {
    const blocks = [...dto.availability].sort(
      (a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime),
    );

    blocks.forEach((block, i) => {
      if (block.startTime >= block.endTime) {
        throw new BadRequestException('startTime must be before endTime');
      }
      const previous = blocks[i - 1];
      if (previous?.dayOfWeek === block.dayOfWeek && block.startTime < previous.endTime) {
        throw new BadRequestException('Availability blocks must not overlap');
      }
    });

    const profile = await this.profileModel.findOne({ user: userId }).exec();
    if (!profile) throw new NotFoundException('Create your doctor profile first');

    profile.availability = blocks;
    return profile.save();
  }
  // Creates the profile the first time, updates it after that
  async upsertMyProfile(userId: string, dto: UpdateDoctorProfileDto) {
    // Drop fields that were not sent, so they don't erase saved values
    const data = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    );

    const profile = await this.profileModel.findOne({ user: userId }).exec();
    if (profile) {
      profile.set(data);
      return profile.save();
    }

    if (!dto.specialty || !dto.licenseNumber || !dto.city) {
      throw new BadRequestException(
        'specialty, licenseNumber and city are required to create a profile',
      );
    }
    return this.profileModel.create({ ...data, user: userId });
  }

  async findOne(id: string) {
    const profile = isValidObjectId(id)
      ? await this.profileModel
          .findById(id)
          .populate('user', 'firstName lastName email phone')
          .exec()
      : null;
    if (!profile) throw new NotFoundException('Doctor not found');
    return profile;
  }

    async getSlots(id: string, date: string) {
    const doctor = await this.findOne(id);
    const dayOfWeek = new Date(date).getUTCDay(); // 0 = Sunday

    const toMinutes = (time: string) => {
      const [hours, minutes] = time.split(':').map(Number);
      return hours * 60 + minutes;
    };
    const toTime = (total: number) =>
      `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;

    const slots: { startTime: string; endTime: string }[] = [];
    for (const block of doctor.availability.filter((b) => b.dayOfWeek === dayOfWeek)) {
      const end = toMinutes(block.endTime);
      for (let start = toMinutes(block.startTime); start + doctor.slotDuration <= end; start += doctor.slotDuration) {
        slots.push({ startTime: toTime(start), endTime: toTime(start + doctor.slotDuration) });
      }
    }
    return { date, slots };
  }

}