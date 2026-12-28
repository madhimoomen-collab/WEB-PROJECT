import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export enum FileCategory {
  LAB_RESULT = 'LAB_RESULT',
  IMAGING = 'IMAGING',
  OTHER = 'OTHER',
}

// The database keeps the description of the file, the file itself is on disk
@Schema({ timestamps: true, collection: 'medical_files' })
export class MedicalFile {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  patient: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  uploadedBy: Types.ObjectId;

  @Prop({ required: true })
  originalName: string;

  // Random name on disk. select:false = never returned to the client
  @Prop({ required: true, select: false })
  storedName: string;

  @Prop({ required: true })
  mimeType: string;

  @Prop({ required: true })
  size: number;

  @Prop({ type: String, enum: Object.values(FileCategory), default: FileCategory.OTHER })
  category: FileCategory;

  // User ids of the doctors the patient shared this file with
  @Prop({ type: [{ type: Types.ObjectId, ref: 'User' }], default: [], index: true })
  sharedWith: Types.ObjectId[];
}

export type MedicalFileDocument = HydratedDocument<MedicalFile>;
export const MedicalFileSchema = SchemaFactory.createForClass(MedicalFile);
