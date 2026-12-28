import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AppointmentsModule } from '../appointments/appointments.module.js';
import { MedicalHistoryController } from './medical-history.controller.js';
import { MedicalHistoryService } from './medical-history.service.js';
import {
  MedicalHistoryEntry,
  MedicalHistoryEntrySchema,
} from './schemas/medical-history.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MedicalHistoryEntry.name, schema: MedicalHistoryEntrySchema },
    ]),
    AppointmentsModule,
  ],
  controllers: [MedicalHistoryController],
  providers: [MedicalHistoryService],
})
export class MedicalHistoryModule {}