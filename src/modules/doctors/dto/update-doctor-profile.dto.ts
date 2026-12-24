import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsNotEmpty, IsNumber, IsString, Max, Min, ValidateIf } from 'class-validator';

// Validate the field only if it was sent (null is rejected)
const IfSent = () => ValidateIf((_obj, value) => value !== undefined);

export class UpdateDoctorProfileDto {
  @ApiPropertyOptional({ example: 'Cardiology' })
  @IfSent() @IsString() @IsNotEmpty()
  specialty?: string;

  @ApiPropertyOptional({ example: 'TN-12345' })
  @IfSent() @IsString() @IsNotEmpty()
  licenseNumber?: string;

  @ApiPropertyOptional({ example: 'Tunis' })
  @IfSent() @IsString() @IsNotEmpty()
  city?: string;

  @ApiPropertyOptional({ example: '10 years of experience' })
  @IfSent() @IsString()
  bio?: string;

  @ApiPropertyOptional({ example: 60 })
  @IfSent() @IsNumber() @Min(0)
  consultationFee?: number;

  @ApiPropertyOptional({ example: 30 })
  @IfSent() @IsInt() @Min(10) @Max(120)
  slotDuration?: number;
}