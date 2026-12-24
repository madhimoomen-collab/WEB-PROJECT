import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PatientProfile, PatientProfileDocument } from './schemas/patient-profile.schema.js';
import { UpdatePatientProfileDto } from './dto/update-patient-profile.dto.js';

@Injectable()
export class PatientsService {
  constructor(
    @InjectModel(PatientProfile.name) private profileModel: Model<PatientProfileDocument>,
  ) {}

  getOrCreate(userId: string) {
    return this.profileModel.findOneAndUpdate(
      { user: userId },
      { $setOnInsert: { user: userId } },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  }

  update(userId: string, dto: UpdatePatientProfileDto) {
    return this.profileModel.findOneAndUpdate(
      { user: userId },
      { $set: { ...dto } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
  }
}