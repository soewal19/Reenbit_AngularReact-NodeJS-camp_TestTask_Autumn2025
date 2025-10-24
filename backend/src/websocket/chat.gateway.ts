import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private connectedUsers: Map<string, string> = new Map();

  constructor(
    private jwtService: JwtService,
    private prisma: PrismaService,
  ) {}

  async handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth.token || client.handshake.headers.authorization?.split(' ')[1];

      if (!token) {
        throw new UnauthorizedException('No token provided');
      }

      const payload = this.jwtService.verify(token);
      const user = await this.prisma.user.findUnique({
        where: { id: payload.sub },
      });

      if (!user) {
        throw new UnauthorizedException('Invalid token');
      }

      this.connectedUsers.set(client.id, user.id);
      client.data.userId = user.id;

      console.log(`Client connected: ${client.id} (User: ${user.email})`);
      client.emit('connected', { message: 'Successfully connected to chat server' });
    } catch (error) {
      console.log('Connection error:', error.message);
      client.disconnect();
    }
  }

  handleDisconnect(client: Socket) {
    const userId = this.connectedUsers.get(client.id);
    if (userId) {
      this.connectedUsers.delete(client.id);
      console.log(`Client disconnected: ${client.id} (User ID: ${userId})`);
    }
  }

  @SubscribeMessage('joinChat')
  handleJoinChat(
    @MessageBody() data: { chatId: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.join(`chat_${data.chatId}`);
    console.log(`User ${client.data.userId} joined chat ${data.chatId}`);
    return { event: 'joinedChat', data: { chatId: data.chatId } };
  }

  @SubscribeMessage('leaveChat')
  handleLeaveChat(
    @MessageBody() data: { chatId: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.leave(`chat_${data.chatId}`);
    console.log(`User ${client.data.userId} left chat ${data.chatId}`);
    return { event: 'leftChat', data: { chatId: data.chatId } };
  }

  @SubscribeMessage('sendMessage')
  async handleMessage(
    @MessageBody() data: { chatId: string; content: string },
    @ConnectedSocket() client: Socket,
  ) {
    const userId = client.data.userId;

    try {
      const chat = await this.prisma.chat.findUnique({
        where: { id: data.chatId },
      });

      if (!chat || chat.creatorId !== userId) {
        throw new UnauthorizedException('Access denied');
      }

      const userMessage = await this.prisma.message.create({
        data: {
          content: data.content,
          isUser: true,
          chatId: data.chatId,
          userId,
        },
      });

      this.server.to(`chat_${data.chatId}`).emit('newMessage', userMessage);

      const autoResponse = await this.generateAutoResponse(data.content);

      setTimeout(async () => {
        const botMessage = await this.prisma.message.create({
          data: {
            content: autoResponse,
            isUser: false,
            chatId: data.chatId,
            userId,
          },
        });

        await this.prisma.chat.update({
          where: { id: data.chatId },
          data: { updatedAt: new Date() },
        });

        this.server.to(`chat_${data.chatId}`).emit('newMessage', botMessage);
      }, 1000);

      return { event: 'messageSent', data: userMessage };
    } catch (error) {
      return { event: 'error', data: { message: error.message } };
    }
  }

  @SubscribeMessage('typing')
  handleTyping(
    @MessageBody() data: { chatId: string; isTyping: boolean },
    @ConnectedSocket() client: Socket,
  ) {
    client.to(`chat_${data.chatId}`).emit('userTyping', {
      userId: client.data.userId,
      isTyping: data.isTyping,
    });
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
