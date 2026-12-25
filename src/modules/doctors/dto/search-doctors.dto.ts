import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export const DOCTOR_SORTS = ['-createdAt', 'consultationFee', '-consultationFee', 'city', 'specialty'];

export class SearchDoctorsDto {
  @ApiPropertyOptional({ example: 'Cardiology' })
  @IsOptional() @IsString() @MaxLength(50)
  specialty?: string;

  @ApiPropertyOptional({ example: 'Tunis' })
  @IsOptional() @IsString() @MaxLength(50)
  city?: string;

  @ApiPropertyOptional({ description: 'First name, last name or specialty' })
  @IsOptional() @IsString() @MaxLength(50)
  q?: string;

  @ApiPropertyOptional({ enum: DOCTOR_SORTS })
  @IsOptional() @IsIn(DOCTOR_SORTS)
  sort?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50)
  limit?: number;
}