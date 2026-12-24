import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsMongoId, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class CreateAppointmentDto {
  @ApiProperty({ description: 'User id of the doctor' })
  @IsMongoId()
  doctorId: string;

  @ApiProperty({ example: '2027-01-15' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be in format YYYY-MM-DD' })
  date: string;

  @ApiProperty({ example: '09:30' })
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, { message: 'startTime must be in format HH:mm' })
  startTime: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}