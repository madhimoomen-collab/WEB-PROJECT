import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';

@Schema({ timestamps: true })
export class Conversation {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  patient: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  doctor: Types.ObjectId;

  @Prop({ default: Date.now })
  lastMessageAt: Date;

  @Prop({ default: 0, min: 0 })
  unreadByPatient: number;

  @Prop({ default: 0, min: 0 })
  unreadByDoctor: number;
}

export type ConversationDocument = HydratedDocument<Conversation>;
export const ConversationSchema = SchemaFactory.createForClass(Conversation);

ConversationSchema.index({ patient: 1, doctor: 1 }, { unique: true });