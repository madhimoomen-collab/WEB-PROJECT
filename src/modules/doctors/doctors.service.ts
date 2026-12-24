import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, isValidObjectId } from 'mongoose';
import { DoctorProfile, DoctorProfileDocument } from './schemas/doctor-profile.schema.js';
import { UpdateDoctorProfileDto } from './dto/update-doctor-profile.dto.js';
import { UpdateAvailabilityDto } from './dto/update-availability.dto.js';

@Injectable()
export class DoctorsService {
  constructor(
    @InjectModel(DoctorProfile.name)
    private readonly profileModel: Model<DoctorProfileDocument>,
  ) {}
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
}