import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminService } from './admin.service.js';
import { ListUsersDto } from './dto/list-users.dto.js';
import { VerifyDoctorDto } from './dto/verify-doctor.dto.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { Role } from '../../common/enums/role.enum.js';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe.js';

@ApiTags('admin')
@ApiBearerAuth()
@Roles(Role.ADMIN) // applies to every route of this controller
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('users')
  @ApiOperation({ summary: 'List users (filter, search, sort, pagination)' })
  listUsers(@Query() query: ListUsersDto) {
    return this.adminService.listUsers(query);
  }

  @Patch('doctors/:id/verify')
  @ApiOperation({ summary: 'Verify a doctor (id = doctor profile id)' })
  verifyDoctor(@Param('id', ParseObjectIdPipe) id: string, @Body() dto: VerifyDoctorDto) {
    return this.adminService.verifyDoctor(id, dto.isVerified ?? true);
  }
}
