import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PatientsService } from './patients.service.js';
import { PatientsController } from './patients.controller.js';
import { PatientProfile, PatientProfileSchema } from './schemas/patient-profile.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: PatientProfile.name, schema: PatientProfileSchema }]),
  ],
  controllers: [PatientsController],
  providers: [PatientsService],
  exports: [PatientsService, MongooseModule],
})
export class PatientsModule {}