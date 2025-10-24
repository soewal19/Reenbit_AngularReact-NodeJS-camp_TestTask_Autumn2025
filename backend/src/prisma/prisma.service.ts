import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaClient } from '@prisma/client';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables from .env file
const envPath = path.resolve(process.cwd(), '.env');
dotenv.config({ path: envPath });

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger: Logger;
  private readonly configService: ConfigService;

  constructor(configService: ConfigService) {
    // First try to get from ConfigService, then from process.env, then fallback
    const databaseUrl = configService.get<string>('DATABASE_URL') || 
      process.env.DATABASE_URL ||
      'mongodb+srv://Admin2025:Pass321@cluster0.tavfxtx.mongodb.net/chates?retryWrites=true&w=majority';
    
    if (!databaseUrl) {
      console.error('DATABASE_URL is not defined in any configuration source');
      console.error(`Current working directory: ${process.cwd()}`);
      throw new Error('DATABASE_URL is not defined in any configuration source');
    }

    console.log(`Attempting to connect to database with URL: ${databaseUrl ? databaseUrl.substring(0, 30) + '...' : 'undefined'}`);
    
    super({
      datasources: {
        db: {
          url: databaseUrl,
        },
      },
    });
    
    this.configService = configService;
    this.logger = new Logger(PrismaService.name);
    this.logger.log('Successfully initialized Prisma with database connection');
  }

  async onModuleInit() {
    try {
      await this.$connect();
      this.logger.log('Successfully connected to the database');
    } catch (error) {
      this.logger.error('Error connecting to the database', error.stack);
      throw error;
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }
}
