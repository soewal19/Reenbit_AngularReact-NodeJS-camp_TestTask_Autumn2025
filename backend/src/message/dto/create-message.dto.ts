import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateMessageDto {
  @ApiProperty({ example: 'Hello, how are you?', description: 'Message content' })
  @IsString()
  @IsNotEmpty()
  content: string;

  @ApiProperty({ example: '507f1f77bcf86cd799439011', description: 'Chat ID' })
  @IsString()
  @IsNotEmpty()
  chatId: string;
}
