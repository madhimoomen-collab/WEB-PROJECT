import { ApiProperty } from '@nestjs/swagger';
import { IsMongoId } from 'class-validator';

export class CreateConversationDto {
  @ApiProperty({ description: 'User id of the doctor' })
  @IsMongoId()
  doctorId: string;
}