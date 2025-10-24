import { Injectable, NotFoundException, ForbiddenException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateChatDto } from './dto/create-chat.dto';
import { UpdateChatDto } from './dto/update-chat.dto';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);

  constructor(private prisma: PrismaService) {}

  async create(userId: string, createChatDto: CreateChatDto) {
    try {
      const chat = await this.prisma.chat.create({
        data: {
          title: createChatDto.title,
          creatorId: userId,
          members: [],
        },
        include: {
          messages: true,
        },
      });
      this.logger.log(`Chat created: ${chat.id} for user: ${userId}`);
      return chat;
    } catch (error) {
      this.logger.error(`Error creating chat: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findAll(userId: string) {
    try {
      const chats = await this.prisma.chat.findMany({
        where: { creatorId: userId },
        include: {
          messages: {
            orderBy: { createdAt: 'asc' },
          },
        },
        orderBy: { updatedAt: 'desc' },
      });
      this.logger.log(`Found ${chats.length} chats for user: ${userId}`);
      return chats;
    } catch (error) {
      this.logger.error(`Error fetching chats: ${error.message}`, error.stack);
      throw error;
    }
  }

  async findOne(id: string, userId: string) {
    try {
      const chat = await this.prisma.chat.findUnique({
        where: { id },
        include: {
          messages: {
            orderBy: { createdAt: 'asc' },
          },
        },
      });

      if (!chat) {
        this.logger.warn(`Chat not found: ${id}`);
        throw new NotFoundException('Chat not found');
      }

      if (chat.creatorId !== userId) {
        this.logger.warn(`Unauthorized access attempt to chat ${id} by user: ${userId}`);
        throw new ForbiddenException('Access denied');
      }

      this.logger.log(`Chat found: ${id} for user: ${userId}`);
      return chat;
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ForbiddenException) {
        throw error;
      }
      this.logger.error(`Error fetching chat: ${error.message}`, error.stack);
      throw error;
    }
  }

  async update(id: string, userId: string, updateChatDto: UpdateChatDto) {
    try {
      const chat = await this.findOne(id, userId);

      const updatedChat = await this.prisma.chat.update({
        where: { id: chat.id },
        data: updateChatDto,
        include: {
          messages: true,
        },
      });

      this.logger.log(`Chat updated: ${id} for user: ${userId}`);
      return updatedChat;
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ForbiddenException) {
        throw error;
      }
      this.logger.error(`Error updating chat: ${error.message}`, error.stack);
      throw error;
    }
  }

  async remove(id: string, userId: string) {
    try {
      const chat = await this.findOne(id, userId);

      await this.prisma.chat.delete({
        where: { id: chat.id },
      });

      this.logger.log(`Chat deleted: ${id} for user: ${userId}`);
      return { message: 'Chat deleted successfully' };
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof ForbiddenException) {
        throw error;
      }
      this.logger.error(`Error deleting chat: ${error.message}`, error.stack);
      throw error;
    }
  }
}
