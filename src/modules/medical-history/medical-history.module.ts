import { Module } from '@nestjs/common';
import { MedicalHistoryService } from './medical-history.service.js';
import { MedicalHistoryController } from './medical-history.controller.js';

@Module({
  controllers: [MedicalHistoryController],
  providers: [MedicalHistoryService],
})
export class MedicalHistoryModule {}
