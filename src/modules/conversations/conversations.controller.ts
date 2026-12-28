import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ConversationsService } from './conversations.service.js';
import { CreateConversationDto } from './dto/create-conversation.dto.js';
import { PaginationDto } from '../../common/dto/pagination.dto.js';
import { CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { ParseObjectIdPipe } from '../../common/pipes/parse-object-id.pipe.js';
import { Role } from '../../common/enums/role.enum.js';

@ApiTags('conversations')
@ApiBearerAuth()
@Roles(Role.PATIENT, Role.DOCTOR)
@Controller('conversations')
export class ConversationsController {
  constructor(private readonly conversationsService: ConversationsService) {}

  @Roles(Role.PATIENT)
  @Post()
  start(@CurrentUser() user: { userId: string }, @Body() dto: CreateConversationDto) {
    return this.conversationsService.start(user.userId, dto.doctorId);
  }

  @Get()
  findMine(@CurrentUser() user: { userId: string }, @Query() query: PaginationDto) {
    return this.conversationsService.findMine(user.userId, query);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: { userId: string },
    @Param('id', ParseObjectIdPipe) id: string,
  ) {
    return this.conversationsService.findOneForUser(user.userId, id);
  }
}