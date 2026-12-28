import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationDto } from '../../../common/dto/pagination.dto.js';
import { FileCategory } from '../schemas/medical-file.schema.js';

export const FILE_SORTS = ['-createdAt', 'createdAt', 'originalName', '-originalName', 'size', '-size'];

export class ListFilesDto extends PaginationDto {
  @ApiPropertyOptional({ enum: FileCategory })
  @IsOptional()
  @IsEnum(FileCategory)
  category?: FileCategory;

  @ApiPropertyOptional({ description: 'Search in the file name' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  q?: string;

  @ApiPropertyOptional({ enum: FILE_SORTS, default: '-createdAt' })
  @IsOptional()
  @IsIn(FILE_SORTS)
  sort?: string;
}
