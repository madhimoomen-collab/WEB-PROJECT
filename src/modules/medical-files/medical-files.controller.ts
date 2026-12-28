/// <reference types="multer" />
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { MedicalFilesService } from './medical-files.service.js';
import { CreateMedicalFileDto } from './dto/create-medical-file.dto.js';
import { ListFilesDto } from './dto/list-files.dto.js';
import { ShareFileDto } from './dto/share-file.dto.js';
import { FileCategory } from './schemas/medical-file.schema.js';
import { MAX_FILE_SIZE } from './file-rules.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe.js';
import { Role } from '../../common/enums/role.enum.js';

type AuthUser = { userId: string; role: Role };

@ApiTags('files')
@ApiBearerAuth()
@Roles(Role.PATIENT)
@Controller('files')
export class MedicalFilesController {
  constructor(private readonly medicalFilesService: MedicalFilesService) {}

  @Post()
  @ApiOperation({ summary: 'Upload a PDF, JPG or PNG (max 5 MB)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: {
        file: { type: 'string', format: 'binary' },
        category: { type: 'string', enum: Object.values(FileCategory) },
      },
    },
  })
  // No "dest" option: Multer keeps the file in memory, we save it after checking it
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_FILE_SIZE, files: 1 },
      defParamCharset: 'utf8', // keeps accents in file names
    }),
  )
  upload(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Body() dto: CreateMedicalFileDto,
  ) {
    return this.medicalFilesService.upload(user.userId, file, dto);
  }

  @Get()
  @Roles(Role.PATIENT, Role.DOCTOR)
  @ApiOperation({ summary: 'List my files (patient) or files shared with me (doctor)' })
  findAll(@CurrentUser() user: AuthUser, @Query() query: ListFilesDto) {
    return this.medicalFilesService.findAll(user.userId, user.role, query);
  }

  @Get(':id')
  @Roles(Role.PATIENT, Role.DOCTOR)
  @ApiOperation({ summary: 'Download a file' })
  download(@CurrentUser() user: AuthUser, @Param('id', ParseObjectIdPipe) id: string) {
    return this.medicalFilesService.download(user.userId, user.role, id);
  }

  @Post(':id/share')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Share my file with a linked doctor' })
  share(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: ShareFileDto,
  ) {
    return this.medicalFilesService.share(user.userId, id, dto.doctorId);
  }

  @Delete(':id/share/:doctorId')
  @ApiOperation({ summary: 'Stop sharing my file with a doctor' })
  unshare(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
    @Param('doctorId', ParseObjectIdPipe) doctorId: string,
  ) {
    return this.medicalFilesService.unshare(user.userId, id, doctorId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete my file' })
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseObjectIdPipe) id: string) {
    return this.medicalFilesService.remove(user.userId, id);
  }
}
