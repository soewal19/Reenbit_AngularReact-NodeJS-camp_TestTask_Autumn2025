import { Injectable, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class FriendsService {
  private readonly logger = new Logger(FriendsService.name);

  constructor(private prisma: PrismaService) {}

  // Get user's friends
  async getFriends(userId: string) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { friends: true },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      const friends = await this.prisma.user.findMany({
        where: {
          id: { in: user.friends },
        },
        select: {
          id: true,
          name: true,
          email: true,
          profileImage: true,
          status: true,
          lastSeen: true,
        },
      });

      this.logger.log(`Found ${friends.length} friends for user: ${userId}`);
      return friends.map(friend => ({
        user: friend,
        friendshipId: `${userId}-${friend.id}`,
      }));
    } catch (error) {
      this.logger.error(`Error fetching friends: ${error.message}`, error.stack);
      throw error;
    }
  }

  // Get friend requests
  async getFriendRequests(userId: string) {
    try {
      const requests = await this.prisma.friendRequest.findMany({
        where: {
          OR: [
            { receiverId: userId },
            { senderId: userId },
          ],
        },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              email: true,
              profileImage: true,
            },
          },
          receiver: {
            select: {
              id: true,
              name: true,
              email: true,
              profileImage: true,
            },
          },
        },
      });

      this.logger.log(`Found ${requests.length} friend requests for user: ${userId}`);
      return requests;
    } catch (error) {
      this.logger.error(`Error fetching friend requests: ${error.message}`, error.stack);
      throw error;
    }
  }

  // Send friend request
  async sendFriendRequest(senderId: string, receiverId: string) {
    try {
      // Check if users exist
      const [sender, receiver] = await Promise.all([
        this.prisma.user.findUnique({ where: { id: senderId } }),
        this.prisma.user.findUnique({ where: { id: receiverId } }),
      ]);

      if (!sender || !receiver) {
        throw new NotFoundException('User not found');
      }

      if (senderId === receiverId) {
        throw new BadRequestException('Cannot send friend request to yourself');
      }

      // Check if already friends
      if (sender.friends.includes(receiverId)) {
        throw new BadRequestException('Already friends');
      }

      // Check if request already exists
      const existingRequest = await this.prisma.friendRequest.findFirst({
        where: {
          OR: [
            { senderId, receiverId },
            { senderId: receiverId, receiverId: senderId },
          ],
        },
      });

      if (existingRequest) {
        throw new BadRequestException('Friend request already exists');
      }

      const request = await this.prisma.friendRequest.create({
        data: {
          senderId,
          receiverId,
          status: 'pending',
        },
        include: {
          sender: {
            select: {
              id: true,
              name: true,
              profileImage: true,
            },
          },
          receiver: {
            select: {
              id: true,
              name: true,
              profileImage: true,
            },
          },
        },
      });

      this.logger.log(`Friend request sent from ${senderId} to ${receiverId}`);
      return request;
    } catch (error) {
      this.logger.error(`Error sending friend request: ${error.message}`, error.stack);
      throw error;
    }
  }

  // Accept friend request
  async acceptFriendRequest(requestId: string, userId: string) {
    try {
      const request = await this.prisma.friendRequest.findUnique({
        where: { id: requestId },
      });

      if (!request) {
        throw new NotFoundException('Friend request not found');
      }

      if (request.receiverId !== userId) {
        throw new BadRequestException('Not authorized to accept this request');
      }

      // Update both users' friends lists
      await Promise.all([
        this.prisma.user.update({
          where: { id: request.senderId },
          data: {
            friends: {
              push: request.receiverId,
            },
          },
        }),
        this.prisma.user.update({
          where: { id: request.receiverId },
          data: {
            friends: {
              push: request.senderId,
            },
          },
        }),
        this.prisma.friendRequest.update({
          where: { id: requestId },
          data: { status: 'accepted' },
        }),
      ]);

      this.logger.log(`Friend request ${requestId} accepted`);
      return { message: 'Friend request accepted' };
    } catch (error) {
      this.logger.error(`Error accepting friend request: ${error.message}`, error.stack);
      throw error;
    }
  }

  // Reject/Cancel friend request
  async rejectFriendRequest(requestId: string, userId: string) {
    try {
      const request = await this.prisma.friendRequest.findUnique({
        where: { id: requestId },
      });

      if (!request) {
        throw new NotFoundException('Friend request not found');
      }

      if (request.receiverId !== userId && request.senderId !== userId) {
        throw new BadRequestException('Not authorized to reject this request');
      }

      await this.prisma.friendRequest.delete({
        where: { id: requestId },
      });

      this.logger.log(`Friend request ${requestId} rejected/cancelled`);
      return { message: 'Friend request rejected' };
    } catch (error) {
      this.logger.error(`Error rejecting friend request: ${error.message}`, error.stack);
      throw error;
    }
  }

  // Remove friend
  async removeFriend(userId: string, friendId: string) {
    try {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      if (!user.friends.includes(friendId)) {
        throw new BadRequestException('Not friends');
      }

      // Remove from both users' friends lists
      await Promise.all([
        this.prisma.user.update({
          where: { id: userId },
          data: {
            friends: user.friends.filter(id => id !== friendId),
          },
        }),
        this.prisma.user.update({
          where: { id: friendId },
          data: {
            friends: {
              set: (await this.prisma.user.findUnique({ where: { id: friendId } }))
                .friends.filter(id => id !== userId),
            },
          },
        }),
      ]);

      this.logger.log(`Friendship removed between ${userId} and ${friendId}`);
      return { message: 'Friend removed' };
    } catch (error) {
      this.logger.error(`Error removing friend: ${error.message}`, error.stack);
      throw error;
    }
  }
}
