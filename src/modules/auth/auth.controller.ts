import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UsersService } from '../users/users.service.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private users: UsersService) {}

  @ApiBearerAuth()
  @Get('me')
  me(@CurrentUser() user: { userId: string }) {
    return this.users.findById(user.userId);
  }
}