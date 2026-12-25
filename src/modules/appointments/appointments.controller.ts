import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AppointmentsService } from './appointments.service.js';
import { CreateAppointmentDto } from './dto/create-appointment.dto.js';
import { ListAppointmentsDto } from './dto/list-appointments.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe.js';
import { Role } from '../../common/enums/role.enum.js';

type AuthUser = { userId: string; role: Role };

@ApiTags('appointments')
@ApiBearerAuth()
@Controller('appointments')
export class AppointmentsController {
  constructor(private readonly appointmentsService: AppointmentsService) {}

  @Roles(Role.PATIENT)
  @Post()
  create(@CurrentUser() user: AuthUser, @Body() dto: CreateAppointmentDto) {
    return this.appointmentsService.create(user.userId, dto);
  }

  @Get()
  findMine(@CurrentUser() user: AuthUser, @Query() query: ListAppointmentsDto) {
    return this.appointmentsService.findMine(user.userId, user.role, query);
  }

  @Get(':id')
  findOne(@CurrentUser() user: AuthUser, @Param('id', ParseObjectIdPipe) id: string) {
    return this.appointmentsService.findOne(user.userId, id);
  }

  @Roles(Role.DOCTOR)
  @Patch(':id/confirm')
  confirm(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateStatusDto,
  ) {
    return this.appointmentsService.confirm(user.userId, id, dto);
  }

  @Roles(Role.DOCTOR)
  @Patch(':id/reject')
  reject(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateStatusDto,
  ) {
    return this.appointmentsService.reject(user.userId, id, dto);
  }

  @Roles(Role.DOCTOR)
  @Patch(':id/complete')
  complete(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: UpdateStatusDto,
  ) {
    return this.appointmentsService.complete(user.userId, id, dto);
  }

  @Roles(Role.PATIENT, Role.DOCTOR)
  @Patch(':id/cancel')
  cancel(@CurrentUser() user: AuthUser, @Param('id', ParseObjectIdPipe) id: string) {
    return this.appointmentsService.cancel(user.userId, id);
  }
}