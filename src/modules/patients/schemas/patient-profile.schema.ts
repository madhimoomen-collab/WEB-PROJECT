import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  OTHER = 'OTHER',
}

export enum BloodType {
  A_POS = 'A+',
  A_NEG = 'A-',
  B_POS = 'B+',
  B_NEG = 'B-',
  AB_POS = 'AB+',
  AB_NEG = 'AB-',
  O_POS = 'O+',
  O_NEG = 'O-',
}

export enum AllergySeverity {
  MILD = 'MILD',
  MODERATE = 'MODERATE',
  SEVERE = 'SEVERE',
}

@Schema({ _id: false })
export class Allergy {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ enum: AllergySeverity, default: AllergySeverity.MILD })
  severity: AllergySeverity;

  @Prop({ trim: true })
  reaction?: string;
}
export const AllergySchema = SchemaFactory.createForClass(Allergy);

@Schema({ _id: false })
export class ChronicCondition {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop()
  since?: Date;

  @Prop({ trim: true })
  notes?: string;
}
export const ChronicConditionSchema = SchemaFactory.createForClass(ChronicCondition);

@Schema({ _id: false })
export class CurrentMedication {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ trim: true })
  dosage?: string;

  @Prop()
  since?: Date;
}
export const CurrentMedicationSchema = SchemaFactory.createForClass(CurrentMedication);

@Schema({ _id: false })
export class Surgery {
  @Prop({ required: true, trim: true })
  name: string;

  @Prop()
  date?: Date;

  @Prop({ trim: true })
  notes?: string;
}
export const SurgerySchema = SchemaFactory.createForClass(Surgery);

@Schema({ _id: false })
export class FamilyHistory {
  @Prop({ required: true, trim: true })
  condition: string;

  @Prop({ trim: true })
  relative?: string;
}
export const FamilyHistorySchema = SchemaFactory.createForClass(FamilyHistory);

@Schema({ _id: false })
export class Lifestyle {
  @Prop({ default: false })
  smoker: boolean;

  @Prop({ default: false })
  alcohol: boolean;

  @Prop({ trim: true })
  notes?: string;
}
export const LifestyleSchema = SchemaFactory.createForClass(Lifestyle);

@Schema({ timestamps: true })
export class PatientProfile {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true, unique: true })
  user: Types.ObjectId;

  @Prop()
  dateOfBirth?: Date;

  @Prop({ enum: Gender })
  gender?: Gender;

  @Prop({ enum: BloodType })
  bloodType?: BloodType;

  @Prop({ type: [AllergySchema], default: [] })
  allergies: Allergy[];

  @Prop({ type: [ChronicConditionSchema], default: [] })
  chronicConditions: ChronicCondition[];

  @Prop({ type: [CurrentMedicationSchema], default: [] })
  currentMedications: CurrentMedication[];

  @Prop({ type: [SurgerySchema], default: [] })
  surgeries: Surgery[];

  @Prop({ type: [FamilyHistorySchema], default: [] })
  familyHistory: FamilyHistory[];

  @Prop({ type: LifestyleSchema, default: () => ({}) })
  lifestyle: Lifestyle;
}

export type PatientProfileDocument = HydratedDocument<PatientProfile>;
export const PatientProfileSchema = SchemaFactory.createForClass(PatientProfile);