import { Body, Controller, Get, Param, Patch, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DoctorsService } from './doctors.service.js';
import { UpdateDoctorProfileDto } from './dto/update-doctor-profile.dto.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../common/enums/role.enum.js';
import { UpdateAvailabilityDto } from './dto/update-availability.dto.js';
import { SlotsQueryDto } from './dto/slots-query.dto.js';
import { SearchDoctorsDto } from './dto/search-doctors.dto.js';

@ApiTags('doctors')
@ApiBearerAuth()
@Controller('doctors')
export class DoctorsController {
  constructor(private readonly doctorsService: DoctorsService) {}

    @Get()
  @ApiOperation({ summary: 'Search doctors' })
  search(@Query() query: SearchDoctorsDto) {
    return this.doctorsService.search(query);
  }

  @Get(':id/slots')
  @ApiOperation({ summary: 'Get the slots of a doctor for one date' })
  getSlots(@Param('id') id: string, @Query() query: SlotsQueryDto) {
    return this.doctorsService.getSlots(id, query.date);
  }

  @Put('me/availability')
  @Roles(Role.DOCTOR)
  @ApiOperation({ summary: 'Replace my weekly availability' })
  setAvailability(@CurrentUser() user: { userId: string }, @Body() dto: UpdateAvailabilityDto) {
    return this.doctorsService.setAvailability(user.userId, dto);
  }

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