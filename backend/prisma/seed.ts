import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Starting database seeding...');

  const hashedPassword = await bcrypt.hash('password123', 10);

  const user = await prisma.user.upsert({
    where: { email: 'demo@example.com' },
    update: {},
    create: {
      email: 'demo@example.com',
      name: 'Demo User',
      password: hashedPassword,
    },
  });

  console.log(`Created/Updated user: ${user.email}`);

  const chat1 = await prisma.chat.create({
    data: {
      title: 'Welcome Chat',
      userId: user.id,
      messages: {
        create: [
          {
            content: 'Hello! Welcome to our chat application.',
            isUser: true,
            userId: user.id,
          },
          {
            content: 'Hello! How can I help you today?',
            isUser: false,
            userId: user.id,
          },
          {
            content: 'Can you tell me more about this app?',
            isUser: true,
            userId: user.id,
          },
          {
            content: 'This is a real-time chat application with authentication, messaging, and quote integration features.',
            isUser: false,
            userId: user.id,
          },
        ],
      },
    },
  });

  console.log(`Created chat: ${chat1.title}`);

  const chat2 = await prisma.chat.create({
    data: {
      title: 'Tech Discussion',
      userId: user.id,
      messages: {
        create: [
          {
            content: 'What technologies are used in this project?',
            isUser: true,
            userId: user.id,
          },
          {
            content: 'This project uses NestJS, TypeScript, MongoDB, Prisma, and Socket.io for real-time communication.',
            isUser: false,
            userId: user.id,
          },
          {
            content: 'That sounds great! How does authentication work?',
            isUser: true,
            userId: user.id,
          },
          {
            content: 'Authentication is handled using JWT tokens and Passport.js. We support both email/password and Google OAuth 2.0.',
            isUser: false,
            userId: user.id,
          },
        ],
      },
    },
  });

  console.log(`Created chat: ${chat2.title}`);

  const chat3 = await prisma.chat.create({
    data: {
      title: 'Random Quotes',
      userId: user.id,
      messages: {
        create: [
          {
            content: 'Can you provide some inspiration?',
            isUser: true,
            userId: user.id,
          },
          {
            content: 'I\'m here to help! You can ask me questions and I\'ll do my best to respond.',
            isUser: false,
            userId: user.id,
          },
          {
            content: 'Tell me something motivating!',
            isUser: true,
            userId: user.id,
          },
          {
            content: 'That\'s interesting! Tell me more.',
            isUser: false,
            userId: user.id,
          },
        ],
      },
    },
  });

  console.log(`Created chat: ${chat3.title}`);

  console.log('Database seeding completed successfully!');
  console.log('\nDemo credentials:');
  console.log('Email: demo@example.com');
  console.log('Password: password123');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
