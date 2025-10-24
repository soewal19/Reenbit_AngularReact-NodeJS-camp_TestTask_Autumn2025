import { Controller, Get, Post, Delete, Param, Body, UseGuards, Request } from '@nestjs/common';
import { FriendsService } from './friends.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('friends')
@UseGuards(JwtAuthGuard)
export class FriendsController {
  constructor(private readonly friendsService: FriendsService) {}

  @Get()
  async getFriends(@Request() req) {
    return this.friendsService.getFriends(req.user.userId);
  }

  @Get('requests')
  async getFriendRequests(@Request() req) {
    return this.friendsService.getFriendRequests(req.user.userId);
  }

  @Post('requests')
  async sendFriendRequest(@Request() req, @Body('userId') receiverId: string) {
    return this.friendsService.sendFriendRequest(req.user.userId, receiverId);
  }

  @Post('requests/:id/accept')
  async acceptFriendRequest(@Request() req, @Param('id') requestId: string) {
    return this.friendsService.acceptFriendRequest(requestId, req.user.userId);
  }

  @Delete('requests/:id')
  async rejectFriendRequest(@Request() req, @Param('id') requestId: string) {
    return this.friendsService.rejectFriendRequest(requestId, req.user.userId);
  }

  @Delete(':friendId')
  async removeFriend(@Request() req, @Param('friendId') friendId: string) {
    return this.friendsService.removeFriend(req.user.userId, friendId);
  }
}
