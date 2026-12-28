import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { PaginationDto } from '../../common/dto/pagination.dto.js';
import { Role } from '../../common/enums/role.enum.js';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe.js';
import { CreateMedicalHistoryDto } from './dto/create-medical-history.dto.js';
import { UpdateMedicalHistoryDto } from './dto/update-medical-history.dto.js';
import { MedicalHistoryService } from './medical-history.service.js';

type AuthUser = { userId: string; role: Role };

@ApiTags('medical-history')
@ApiBearerAuth()
@Controller()
export class MedicalHistoryController {
  constructor(private readonly medicalHistoryService: MedicalHistoryService) {}

  @Get('patients/me/history')
  @Roles(Role.PATIENT)
  @ApiOperation({ summary: 'Get my medical history timeline' })
  findOwnHistory(@CurrentUser() user: AuthUser, @Query() query: PaginationDto) {
    return this.medicalHistoryService.findOwnHistory(user.userId, query);
  }

  @Get('patients/:patientId/history')
  @Roles(Role.DOCTOR)
  @ApiOperation({ summary: 'Get the history of a linked patient' })
  findForDoctor(
    @CurrentUser() user: AuthUser,
    @Param('patientId', ParseObjectIdPipe) patientId: string,
    @Query() query: PaginationDto,
  ) {
    return this.medicalHistoryService.findForDoctor(
      user.userId,
      patientId,
      query,
    );
  }

  @Post('patients/:patientId/history')
  @Roles(Role.DOCTOR)
  @ApiOperation({ summary: 'Add a history entry for a linked patient' })
  create(
    @CurrentUser() user: AuthUser,
    @Param('patientId', ParseObjectIdPipe) patientId: string,
    @Body() dto: CreateMedicalHistoryDto,
  ) {
    return this.medicalHistoryService.create(user.userId, patientId, dto);
  }

  @Patch('history/:entryId')
  @Roles(Role.DOCTOR)
  @ApiOperation({ summary: 'Update a history entry you created' })
  update(
    @CurrentUser() user: AuthUser,
    @Param('entryId', ParseObjectIdPipe) entryId: string,
    @Body() dto: UpdateMedicalHistoryDto,
  ) {
    return this.medicalHistoryService.update(user.userId, entryId, dto);
  }
}