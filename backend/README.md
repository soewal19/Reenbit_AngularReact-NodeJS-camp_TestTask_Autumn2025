# NestJS Chat Application Backend

A robust backend application built with NestJS, TypeScript, MongoDB Atlas, and Socket.io for real-time chat functionality.

## Features

- **Authentication**
  - Email/Password registration and login
  - Google OAuth 2.0 integration
  - JWT-based authentication

- **Chat Management**
  - Create, read, update, and delete chats
  - User-specific chat isolation

- **Messaging**
  - Real-time messaging with WebSocket (Socket.io)
  - Auto-response functionality
  - Message persistence with MongoDB

- **Security**
  - Password hashing with bcrypt
  - JWT token validation
  - Protected routes with guards
  - User authorization checks

## Tech Stack

- **Framework**: NestJS 10
- **Language**: TypeScript
- **Database**: MongoDB Atlas
- **ORM**: Prisma
- **Real-time**: Socket.io
- **Authentication**: Passport.js (JWT & Google OAuth 2.0)

## Project Structure

```
backend/
├── src/
│   ├── auth/                 # Authentication module
│   │   ├── dto/             # Data transfer objects
│   │   ├── guards/          # Auth guards
│   │   └── strategies/      # Passport strategies
│   ├── chat/                # Chat CRUD module
│   ├── message/             # Message module with auto-response
│   ├── websocket/           # WebSocket gateway
│   ├── prisma/              # Prisma service
│   ├── app.module.ts        # Root module
│   └── main.ts              # Application entry point
├── prisma/
│   └── schema.prisma        # Database schema
└── package.json
```

## Setup Instructions

### 1. Environment Variables

Create a `.env` file in the backend directory:

```env
DATABASE_URL="mongodb+srv://username:password@cluster.mongodb.net/database?retryWrites=true&w=majority"
JWT_SECRET=your-jwt-secret-key-here
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback
PORT=3000
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Generate Prisma Client

```bash
npx prisma generate
```

### 4. Run the Application

Development mode:
```bash
npm run start:dev
```

Production mode:
```bash
npm run build
npm run start:prod
```

## API Endpoints

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login with email/password
- `GET /auth/google` - Initiate Google OAuth
- `GET /auth/google/callback` - Google OAuth callback

### Chats (Protected)
- `POST /chats` - Create new chat
- `GET /chats` - Get all user chats
- `GET /chats/:id` - Get specific chat
- `PATCH /chats/:id` - Update chat
- `DELETE /chats/:id` - Delete chat

### Messages (Protected)
- `POST /messages` - Create message (with auto-response)
- `GET /messages/chat/:chatId` - Get messages by chat ID
- `DELETE /messages/:id` - Delete message

## WebSocket Events

### Client to Server
- `joinChat` - Join a chat room
- `leaveChat` - Leave a chat room
- `sendMessage` - Send a message
- `typing` - Notify typing status

### Server to Client
- `connected` - Connection successful
- `newMessage` - New message received
- `userTyping` - User typing notification

## Database Schema

### User
- id (ObjectId)
- email (unique)
- name
- googleId (optional)
- password (optional, hashed)
- timestamps

### Chat
- id (ObjectId)
- title
- userId (references User)
- timestamps

### Message
- id (ObjectId)
- content
- isUser (boolean)
- chatId (references Chat)
- userId (references User)
- timestamps

## Auto-Response Feature

The message service includes intelligent auto-response functionality that:
- Detects greetings and responds appropriately
- Recognizes common phrases (help, thank you, etc.)
- Provides contextual responses
- Adds variety with multiple response options

## Security Features

1. **Password Security**: Bcrypt hashing with salt rounds
2. **JWT Authentication**: Secure token-based auth with expiration
3. **Route Protection**: Guards on all protected endpoints
4. **User Authorization**: Ownership verification for resources
5. **CORS**: Configurable cross-origin resource sharing

## Development

The application uses:
- TypeScript for type safety
- Class validators for DTO validation
- Decorators for clean, readable code
- Dependency injection for modularity

## Notes

- Ensure MongoDB Atlas connection string is properly configured
- Google OAuth requires valid client credentials
- WebSocket connections require JWT token for authentication
- All timestamps are automatically managed by Prisma
