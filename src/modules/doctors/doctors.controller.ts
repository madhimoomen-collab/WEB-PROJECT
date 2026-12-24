import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DoctorsService } from './doctors.service.js';
import { UpdateDoctorProfileDto } from './dto/update-doctor-profile.dto.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../common/enums/role.enum.js';

@ApiTags('doctors')
@ApiBearerAuth()
@Controller('doctors')
export class DoctorsController {
  constructor(private readonly doctorsService: DoctorsService) {}

  @Patch('me')
  @Roles(Role.DOCTOR)
  @ApiOperation({ summary: 'Create or update my doctor profile' })
  updateMe(@CurrentUser() user: { userId: string }, @Body() dto: UpdateDoctorProfileDto) {
    return this.doctorsService.upsertMyProfile(user.userId, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a doctor profile by its id' })
  findOne(@Param('id') id: string) {
    return this.doctorsService.findOne(id);
  }
}