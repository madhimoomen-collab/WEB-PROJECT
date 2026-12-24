import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsInt, Matches, Max, Min, ValidateNested } from 'class-validator';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/; // HH:mm

export class AvailabilityDto {
  @ApiProperty({ example: 1, description: '0 = Sunday, 6 = Saturday' })
  @IsInt() @Min(0) @Max(6)
  dayOfWeek: number;

  @ApiProperty({ example: '09:00' })
  @Matches(TIME, { message: 'startTime must be HH:mm' })
  startTime: string;

  @ApiProperty({ example: '12:00' })
  @Matches(TIME, { message: 'endTime must be HH:mm' })
  endTime: string;
}

export class UpdateAvailabilityDto {
  @ApiProperty({ type: [AvailabilityDto] })
  @IsArray()
  @ValidateNested({ each: true }) // validate every block in the list
  @Type(() => AvailabilityDto)
  availability: AvailabilityDto[];
}