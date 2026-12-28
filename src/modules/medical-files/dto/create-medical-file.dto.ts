import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { FileCategory } from '../schemas/medical-file.schema.js';

export class CreateMedicalFileDto {
  @ApiPropertyOptional({ enum: FileCategory, default: FileCategory.OTHER })
  @IsOptional()
  @IsEnum(FileCategory)
  category?: FileCategory;
}
