import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { MessagesService } from './messages.service.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { PaginationDto } from '../../common/dto/pagination.dto.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe.js';
import { Role } from '../../common/enums/role.enum.js';

@ApiTags('messages')
@ApiBearerAuth()
@Roles(Role.PATIENT, Role.DOCTOR)
@Controller('conversations/:id/messages')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Post()
  send(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseObjectIdPipe) id: string,
    @Body() dto: CreateMessageDto,
  ) {
    return this.messagesService.send(user.userId, id, dto.content);
  }

  @Get()
  findAll(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseObjectIdPipe) id: string,
    @Query() query: PaginationDto,
  ) {
    return this.messagesService.findAll(user.userId, id, query);
  }

  @Patch('read')
  markAsRead(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.messagesService.markAsRead(user.userId, id);
  }
}