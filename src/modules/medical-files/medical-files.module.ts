import { Module } from '@nestjs/common';
import { MedicalFilesService } from './medical-files.service.js';
import { MedicalFilesController } from './medical-files.controller.js';

@Module({
  controllers: [MedicalFilesController],
  providers: [MedicalFilesService],
})
export class MedicalFilesModule {}
