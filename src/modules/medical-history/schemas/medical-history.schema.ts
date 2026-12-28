import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export enum MedicalHistoryEntryType {
  CONSULTATION = 'CONSULTATION',
  DIAGNOSIS = 'DIAGNOSIS',
  VACCINATION = 'VACCINATION',
  SURGERY = 'SURGERY',
  OTHER = 'OTHER',
}

@Schema({ timestamps: true, collection: 'medical_history_entries' })
export class MedicalHistoryEntry {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  patient: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', default: null })
  doctor: Types.ObjectId | null;

  @Prop({ type: String, enum: MedicalHistoryEntryType, required: true })
  type: MedicalHistoryEntryType;

  @Prop({ required: true, trim: true, maxlength: 200 })
  title: string;

  @Prop({ required: true, trim: true, maxlength: 5000 })
  description: string;

  @Prop({ type: Date, required: true })
  date: Date;

  @Prop({ type: Types.ObjectId, ref: 'Appointment' })
  linkedAppointment?: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Prescription' })
  linkedPrescription?: Types.ObjectId;

  @Prop({ type: [{ type: Types.ObjectId, ref: 'MedicalFile' }], default: [] })
  attachments: Types.ObjectId[];
}

export type MedicalHistoryEntryDocument = HydratedDocument<MedicalHistoryEntry>;
export const MedicalHistoryEntrySchema =
  SchemaFactory.createForClass(MedicalHistoryEntry);

MedicalHistoryEntrySchema.index({ patient: 1, date: -1 });