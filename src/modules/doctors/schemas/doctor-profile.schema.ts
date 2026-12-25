import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import mongoose from 'mongoose';
import type { HydratedDocument } from 'mongoose';
import { User } from '../../users/schemas/user.schema.js';

// One availability block, for example Monday 09:00-12:00
@Schema({ _id: false })
export class Availability {
  @Prop({ required: true, min: 0, max: 6 }) // 0 = Sunday, 6 = Saturday
  dayOfWeek: number;

  @Prop({ required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ }) // HH:mm
  startTime: string;

  @Prop({ required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ })
  endTime: string;
}

export const AvailabilitySchema = SchemaFactory.createForClass(Availability);

export type DoctorProfileDocument = HydratedDocument<DoctorProfile>;

@Schema({ timestamps: true, collection: 'doctor_profiles' })
export class DoctorProfile {
  // 1-1 relation with the user account
  @Prop({ type: mongoose.Schema.Types.ObjectId, ref: User.name, required: true, unique: true })
  user: mongoose.Types.ObjectId;

  @Prop({ required: true, trim: true })
  specialty: string;

  @Prop({ required: true, trim: true })
  licenseNumber: string;

  @Prop({ required: true, trim: true })
  city: string;

  @Prop({ type: String, trim: true })
  bio?: string;

  @Prop({ default: 0, min: 0 })
  consultationFee: number;

  @Prop({ type: [AvailabilitySchema], default: [] })
  availability: Availability[];

  @Prop({ default: 30, min: 10, max: 120 }) // minutes
  slotDuration: number;

  @Prop({ default: false }) // only an admin can set this to true
  isVerified: boolean;
}

export const DoctorProfileSchema = SchemaFactory.createForClass(DoctorProfile);

// Indexes make filtering by specialty and city faster
DoctorProfileSchema.index({ specialty: 1 });
DoctorProfileSchema.index({ city: 1 });
