import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateChatDto {
  @ApiProperty({ example: 'My New Chat', description: 'Chat title' })
  @IsString()
  @IsNotEmpty()
  title: string;
}
