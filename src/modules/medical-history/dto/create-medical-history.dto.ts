import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsDateString,
  IsEnum,
  IsMongoId,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { MedicalHistoryEntryType } from '../schemas/medical-history.schema.js';

export class CreateMedicalHistoryDto {
  @ApiProperty({ enum: MedicalHistoryEntryType })
  @IsEnum(MedicalHistoryEntryType)
  type: MedicalHistoryEntryType;

  @ApiProperty({ maxLength: 200 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  title: string;

  @ApiProperty({ maxLength: 5000 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  description: string;

  @ApiProperty({ format: 'date-time' })
  @IsDateString()
  date: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  linkedAppointment?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsMongoId()
  linkedPrescription?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsMongoId({ each: true })
  attachments?: string[];
}