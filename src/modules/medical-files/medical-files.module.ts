import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MedicalFilesService } from './medical-files.service.js';
import { MedicalFilesController } from './medical-files.controller.js';
import { MedicalFile, MedicalFileSchema } from './schemas/medical-file.schema.js';
import { AppointmentsModule } from '../appointments/appointments.module.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: MedicalFile.name, schema: MedicalFileSchema }]),
    AppointmentsModule, // for isDoctorLinkedToPatient
  ],
  controllers: [MedicalFilesController],
  providers: [MedicalFilesService],
})
export class MedicalFilesModule {}
