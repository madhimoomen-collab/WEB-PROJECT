import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, ValidateIf } from 'class-validator';

export class VerifyDoctorDto {
  @ApiPropertyOptional({ default: true, description: 'Send false to remove the verification' })
  @ValidateIf((_obj, value) => value !== undefined)
  @IsBoolean()
  isVerified?: boolean;
}
