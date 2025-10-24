import { Controller, Get, Post, Body, Param, Delete, UseGuards, Req, Logger } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { MessageService } from './message.service';
import { CreateMessageDto } from './dto/create-message.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('messages')
@Controller('messages')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class MessageController {
  private readonly logger = new Logger(MessageController.name);

  constructor(private readonly messageService: MessageService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new message (with auto-response)' })
  @ApiResponse({ status: 201, description: 'Message created successfully with auto-response' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Chat not found' })
  create(@Req() req, @Body() createMessageDto: CreateMessageDto) {
    this.logger.log(`Creating message in chat ${createMessageDto.chatId} for user: ${req.user.id}`);
    return this.messageService.create(req.user.id, createMessageDto);
  }

  @Get('chat/:chatId')
  @ApiOperation({ summary: 'Get all messages for a specific chat' })
  @ApiParam({ name: 'chatId', description: 'Chat ID' })
  @ApiResponse({ status: 200, description: 'Returns all messages in the chat' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Chat not found' })
  findByChatId(@Param('chatId') chatId: string, @Req() req) {
    this.logger.log(`Fetching messages for chat ${chatId}, user: ${req.user.id}`);
    return this.messageService.findByChatId(chatId, req.user.id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a message' })
  @ApiParam({ name: 'id', description: 'Message ID' })
  @ApiResponse({ status: 200, description: 'Message deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Access denied' })
  @ApiResponse({ status: 404, description: 'Message not found' })
  remove(@Param('id') id: string, @Req() req) {
    this.logger.log(`Deleting message ${id} for user: ${req.user.id}`);
    return this.messageService.remove(id, req.user.id);
  }
}
