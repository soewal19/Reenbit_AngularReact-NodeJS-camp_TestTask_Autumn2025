export class CreateChatDto {
  title: string;
  description?: string;
  isPrivate: boolean = false;
  isGroup: boolean = false;
  memberIds?: string[]; // For group chats
  avatar?: string;
}
