import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateChatDto } from './dto/create-chat.dto';
import { Prisma, User, Chat, Message } from '@prisma/client';

type ChatMember = {
  userId: string;
  role: string;
  joinedAt: Date;
};

type ChatWithMembers = Chat & {
  members: ChatMember[];
  _count?: {
    members: number;
  };
};

type UserWithProfile = Pick<User, 'id' | 'name' | 'email'> & {
  profileImage?: string;
  status?: string;
  lastSeen?: Date | null;
};

type MessageWithUser = Message & {
  user: Pick<User, 'id' | 'name'> & {
    profileImage?: string;
  };
};

@Injectable()
export class ChatsService {
  constructor(private prisma: PrismaService) {}

  async createChat(userId: string, createChatDto: CreateChatDto) {
    const { memberIds = [], ...chatData } = createChatDto;
    
    // Prepare members array
    const members: ChatMember[] = [
      { userId, role: 'owner', joinedAt: new Date() },
      ...(chatData.isGroup && memberIds && memberIds.length > 0
        ? memberIds
            .filter((id: string) => id !== userId)
            .map((id: string) => ({
              userId: id,
              role: 'member',
              joinedAt: new Date(),
            }))
        : []),
    ];

    // Create the chat with proper type assertion
    const chat = await this.prisma.chat.create({
      data: {
        title: chatData.title,
        description: chatData.description,
        isPrivate: chatData.isPrivate,
        isGroup: chatData.isGroup,
        creatorId: userId,
        members: members as Prisma.InputJsonValue,
        avatar: chatData.avatar,
      } as Prisma.ChatCreateInput,
    });

    // Get user details for members
    const userIds = members.map(m => m.userId);
    const users = await this.getUserDetails(userIds);
    const userMap = new Map(users.map(user => [user.id, user]));

    // Return the chat with members and user details
    const chatWithMembers: ChatWithMembers = {
      ...chat,
      members: JSON.parse(JSON.stringify(members.map(member => ({
        ...member,
        user: userMap.get(member.userId) || { id: member.userId, name: 'Unknown User' },
      })))),
    };

    return chatWithMembers;
  }

  private async getUserDetails(userIds: string[]): Promise<UserWithProfile[]> {
    if (userIds.length === 0) return [];
    
    const users = await this.prisma.user.findMany({
      where: { id: { in: userIds } },
      select: {
        id: true,
        name: true,
        email: true,
        // These fields might not exist in the User model, but we'll include them if they do
        profileImage: true,
        status: true,
        lastSeen: true,
      },
    });

    return users.map(user => ({
      id: user.id,
      name: user.name,
      email: user.email,
      // Cast to any to access potentially undefined fields
      profileImage: (user as any).profileImage,
      status: (user as any).status,
      lastSeen: (user as any).lastSeen,
    }));
  }

  async getUserChats(userId: string): Promise<ChatWithMembers[]> {
    // First, find all chats where the user is a member
    const allChats = await this.prisma.chat.findMany();
    
    // Filter chats where the user is a member
    const userChats = allChats.filter(chat => {
      try {
        const members = Array.isArray(chat.members) 
          ? chat.members as unknown as ChatMember[] 
          : [];
        return members.some(member => member.userId === userId);
      } catch (e) {
        console.error('Error processing chat members:', e);
        return false;
      }
    });

    // Get user details for all members
    const userIds = new Set<string>();
    userChats.forEach(chat => {
      if (Array.isArray(chat.members)) {
        const members = chat.members as unknown as ChatMember[];
        members.forEach(member => userIds.add(member.userId));
      }
    });

    const users = await this.getUserDetails(Array.from(userIds));
    const userMap = new Map(users.map(user => [user.id, user]));

    return userChats.map(chat => {
      const members = Array.isArray(chat.members) 
        ? (chat.members as unknown as ChatMember[]).map(member => ({
            ...member,
            user: userMap.get(member.userId) || { id: member.userId, name: 'Unknown User' },
          }))
        : [];
      
      return {
        ...chat,
        members: JSON.parse(JSON.stringify(members)),
        _count: {
          members: members.length,
        },
      } as ChatWithMembers;
    });
  }

  async getChat(chatId: string, userId: string): Promise<ChatWithMembers> {
    const chat = await this.prisma.chat.findUnique({
      where: { id: chatId },
    });

    if (!chat) {
      throw new NotFoundException('Chat not found');
    }

    // Check if user is a member of the chat
    const members = Array.isArray(chat.members) 
      ? chat.members as unknown as ChatMember[]
      : [];
      
    const isMember = members.some(member => member.userId === userId);
    if (!isMember) {
      throw new ForbiddenException('You are not a member of this chat');
    }

    // Get user details for all members
    const userIds = members.map(m => m.userId);
    const users = await this.getUserDetails(userIds);
    const userMap = new Map(users.map(user => [user.id, user]));

    return {
      ...chat,
      members: JSON.parse(JSON.stringify(members.map(member => ({
        ...member,
        user: userMap.get(member.userId) || { id: member.userId, name: 'Unknown User' },
      })))),
    };
  }

  async deleteChat(chatId: string, userId: string) {
    const chat = await this.prisma.chat.findUnique({
      where: { id: chatId },
    });

    if (!chat) {
      throw new NotFoundException('Chat not found');
    }

    // Check if user is the owner
    const members = Array.isArray(chat.members)
      ? chat.members as unknown as ChatMember[]
      : [];
      
    const isOwner = members.some(member => member.userId === userId && member.role === 'owner');

    if (!isOwner) {
      throw new ForbiddenException('Only the chat owner can delete the chat');
    }

    // Delete all messages in the chat first
    await this.prisma.message.deleteMany({
      where: { chatId },
    });

    // Then delete the chat
    return this.prisma.chat.delete({
      where: { id: chatId },
    });
  }

  async getChatMessages(chatId: string, userId: string): Promise<MessageWithUser[]> {
    // Verify user has access to the chat
    await this.getChat(chatId, userId);

    const messages = await this.prisma.message.findMany({
      where: {
        chatId,
        // Use a type assertion to include isDeleted in the where clause
        ...({ isDeleted: false } as any),
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    // Get user details for all messages
    const userIds = [...new Set(messages.map(msg => msg.userId))];
    const users = await this.getUserDetails(Array.from(userIds));
    const userMap = new Map(users.map(user => [user.id, user]));

    return messages.map(message => {
      const user = userMap.get(message.userId) || { id: message.userId, name: 'Unknown User' };
      return {
        ...message,
        user: {
          id: user.id,
          name: user.name,
          profileImage: 'profileImage' in user ? user.profileImage : undefined,
        },
      };
    });
  }

  async deleteMessage(messageId: string, userId: string) {
    const message = await this.prisma.message.findUnique({
      where: { id: messageId },
    });

    if (!message) {
      throw new NotFoundException('Message not found');
    }

    // Get chat to check permissions
    const chat = await this.prisma.chat.findUnique({
      where: { id: message.chatId },
    });

    if (!chat) {
      throw new NotFoundException('Chat not found');
    }

    const members = Array.isArray(chat.members)
      ? chat.members as unknown as ChatMember[]
      : [];
      
    const userRole = members.find(member => member.userId === userId)?.role;
    const isSender = message.userId === userId;
    const isAdminOrOwner = userRole === 'admin' || userRole === 'owner';

    if (!isSender && !isAdminOrOwner) {
      throw new ForbiddenException('You can only delete your own messages');
    }

    // For media messages, we might want to delete the actual file as well
    const messageWithMedia = message as any;
    if (messageWithMedia.mediaUrl) {
      // TODO: Implement media file deletion from storage
      console.log(`Deleting media file: ${messageWithMedia.mediaUrl}`);
    }

    // Prepare update data with proper type assertion
    const updateData: any = {
      content: isAdminOrOwner && !isSender ? '[Message deleted by admin]' : '[Message deleted]',
      isDeleted: true,
      deletedAt: new Date(),
    };

    // Only include mediaUrl and mimeType if they exist in the model
    if ('mediaUrl' in message) {
      updateData.mediaUrl = null;
      updateData.mimeType = null;
    }

    // Soft delete the message
    return this.prisma.message.update({
      where: { id: messageId },
      data: updateData,
    });
  }
}
