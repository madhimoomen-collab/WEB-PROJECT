import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId } from 'class-validator';

export class ShareFileDto {
  @ApiProperty({ description: 'User id of the doctor' })
  @IsMongoId()
  doctorId: string;
}
