import { Injectable, NotFoundException, ForbiddenException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateMessageDto } from './dto/create-message.dto';

@Injectable()
export class MessageService {
  private readonly logger = new Logger(MessageService.name);

  constructor(private prisma: PrismaService) {}

  async create(userId: string, createMessageDto: CreateMessageDto) {
    try {
      const chat = await this.prisma.chat.findUnique({
        where: { id: createMessageDto.chatId },
      });

      if (!chat) {
        this.logger.warn(`Chat not found: ${createMessageDto.chatId}`);
        throw new NotFoundException('Chat not found');
      }

      if (chat.creatorId !== userId) {
        this.logger.warn(`Unauthorized message creation attempt in chat ${createMessageDto.chatId} by user: ${userId}`);
        throw new ForbiddenException('Access denied');
      }

      const userMessage = await this.prisma.message.create({
        data: {
          content: createMessageDto.content,
          isUser: true,
          chatId: createMessageDto.chatId,
          userId,
        },
      });

      this.logger.log(`User message created: ${userMessage.id} in chat: ${createMessageDto.chatId}`);

      const autoResponse = await this.generateAutoResponse(createMessageDto.content);

      const botMessage = await this.prisma.message.create({
        data: {
          content: autoResponse,
          isUser: false,
          chatId: createMessageDto.chatId,
          userId,
        },
      });

      this.logger.log(`Auto-response created: ${botMessage.id} in chat: ${createMessageDto.chatId}`);

      await this.prisma.chat.update({
        where: { id: createMessageDto.chatId },
        data: { updatedAt: new Date() },
      });

      return { userMessage, botMessage };
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ForbiddenException) {
        throw error;
      }
      this.logger.error(`Error creating message: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findByChatId(chatId: string, userId: string) {
    try {
      const chat = await this.prisma.chat.findUnique({
        where: { id: chatId },
      });

      if (!chat) {
        this.logger.warn(`Chat not found: ${chatId}`);
        throw new NotFoundException('Chat not found');
      }

      if (chat.creatorId !== userId) {
        this.logger.warn(`Unauthorized message fetch attempt in chat ${chatId} by user: ${userId}`);
        throw new ForbiddenException('Access denied');
      }

      const messages = await this.prisma.message.findMany({
        where: { chatId },
        orderBy: { createdAt: 'asc' },
      });

      this.logger.log(`Found ${messages.length} messages in chat: ${chatId}`);
      return messages;
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ForbiddenException) {
        throw error;
      }
      this.logger.error(`Error fetching messages: ${error.message}`, error.stack);
      throw error;
    }
  }

  async remove(id: string, userId: string) {
    try {
      const message = await this.prisma.message.findUnique({
        where: { id },
        include: { chat: true },
      });

      if (!message) {
        this.logger.warn(`Message not found: ${id}`);
        throw new NotFoundException('Message not found');
      }

      if (message.chat.creatorId !== userId) {
        this.logger.warn(`Unauthorized message deletion attempt for message ${id} by user: ${userId}`);
        throw new ForbiddenException('Access denied');
      }

      await this.prisma.message.delete({
        where: { id },
      });

      this.logger.log(`Message deleted: ${id} by user: ${userId}`);
      return { message: 'Message deleted successfully' };
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ForbiddenException) {
        throw error;
      }
      this.logger.error(`Error deleting message: ${error.message}`, error.stack);
      throw error;
    }
  }

  private async generateAutoResponse(userMessage: string): Promise<string> {
    const lowerMessage = userMessage.toLowerCase();

    if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
      return 'Hello! How can I help you today?';
    }

    if (lowerMessage.includes('how are you')) {
      return "I'm doing great, thank you for asking! How can I assist you?";
    }

    if (lowerMessage.includes('bye') || lowerMessage.includes('goodbye')) {
      return 'Goodbye! Have a great day!';
    }

    if (lowerMessage.includes('help')) {
      return 'I\'m here to help! You can ask me questions and I\'ll do my best to respond.';
    }

    if (lowerMessage.includes('thank')) {
      return 'You\'re welcome! Is there anything else I can help you with?';
    }

    const responses = [
      'That\'s interesting! Tell me more.',
      'I understand. What would you like to know?',
      'Thanks for sharing that with me.',
      'I see. How can I help you with that?',
      'That makes sense. What else can I do for you?',
    ];

    return responses[Math.floor(Math.random() * responses.length)];
  }
}
