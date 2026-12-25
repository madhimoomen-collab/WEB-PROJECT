import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { PatientsService } from './patients.service.js';
import { UpdatePatientProfileDto } from './dto/update-patient-profile.dto.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../common/enums/role.enum.js';

@ApiTags('patients')
@ApiBearerAuth()
@Roles(Role.PATIENT)
@Controller('patients')
export class PatientsController {
  constructor(private readonly patientsService: PatientsService) {}

  @Get('me/profile')
  getMyProfile(@CurrentUser() user: { userId: string }) {
    return this.patientsService.getOrCreate(user.userId);
  }

  @Patch('me/profile')
  updateMyProfile(
    @CurrentUser() user: { userId: string },
    @Body() dto: UpdatePatientProfileDto,
  ) {
    return this.patientsService.update(user.userId, dto);
  }
}