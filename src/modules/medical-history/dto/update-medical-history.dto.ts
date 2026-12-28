import { PartialType } from '@nestjs/swagger';
import { CreateMedicalHistoryDto } from './create-medical-history.dto.js';

export class UpdateMedicalHistoryDto extends PartialType(
  CreateMedicalHistoryDto,
) {}