export class SendFriendRequestDto {
  receiverId: string;
}

export class RespondToFriendRequestDto {
  status: 'accepted' | 'rejected';
}

export class UpdateUserProfileDto {
  name?: string;
  bio?: string;
  profileImage?: string;
}
