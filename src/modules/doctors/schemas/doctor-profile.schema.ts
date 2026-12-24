@Schema({ _id: false })
export class AvailabilityWindow {
  @Prop({ required: true, min: 0, max: 6 })
  dayOfWeek: number;

  @Prop({ required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ })
  startTime: string;

  @Prop({ required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ })
  endTime: string;

     @Prop({ type: [AvailabilityWindowSchema], default: [] })
  availability: AvailabilityWindow[];

  @Prop({ default: 30, min: 5, max: 120 })
  slotDuration: number;
}
export const AvailabilityWindowSchema = SchemaFactory.createForClass(AvailabilityWindow);