import { ApiProperty } from '@nestjs/swagger';
import { IsISO8601, Matches } from 'class-validator';

export class SlotsQueryDto {
  @ApiProperty({ example: '2026-12-28' })
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  @IsISO8601({ strict: true }) // rejects dates like 2026-02-30
  date: string;
}