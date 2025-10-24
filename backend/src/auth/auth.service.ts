import { Injectable, UnauthorizedException, ConflictException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async validateUser(email: string, password: string) {
    try {
      const user = await this.prisma.user.findUnique({ where: { email } });
      if (!user || !user.password) {
        this.logger.warn(`Failed login attempt for email: ${email}`);
        throw new UnauthorizedException('Invalid credentials');
      }

      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        this.logger.warn(`Invalid password for email: ${email}`);
        throw new UnauthorizedException('Invalid credentials');
      }

      this.logger.log(`User validated successfully: ${email}`);
      return user;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      this.logger.error(`Error validating user: ${error.message}`, error.stack);
      throw new UnauthorizedException('Authentication failed');
    }
  }

  async register(registerDto: RegisterDto) {
    try {
      const existingUser = await this.prisma.user.findUnique({
        where: { email: registerDto.email },
      });

      if (existingUser) {
        this.logger.warn(`Registration attempt with existing email: ${registerDto.email}`);
        throw new ConflictException('User already exists');
      }

      const hashedPassword = await bcrypt.hash(registerDto.password, 10);

      const user = await this.prisma.user.create({
        data: {
          email: registerDto.email,
          name: registerDto.name,
          password: hashedPassword,
        },
      });

      this.logger.log(`New user registered: ${user.email}`);
      return this.generateToken(user);
    } catch (error) {
      if (error instanceof ConflictException) {
        throw error;
      }
      this.logger.error(`Error during registration: ${error.message}`, error.stack);
      throw new Error('Registration failed');
    }
  }

  async login(loginDto: LoginDto) {
    try {
      const user = await this.validateUser(loginDto.email, loginDto.password);
      this.logger.log(`User logged in successfully: ${user.email}`);
      return this.generateToken(user);
    } catch (error) {
      this.logger.error(`Login error: ${error.message}`);
      throw error;
    }
  }

  async googleLogin(profile: any) {
    try {
      let user = await this.prisma.user.findUnique({
        where: { googleId: profile.id },
      });

      if (!user) {
        user = await this.prisma.user.create({
          data: {
            email: profile.emails[0].value,
            name: profile.displayName,
            googleId: profile.id,
          },
        });
        this.logger.log(`New user created via Google OAuth: ${user.email}`);
      } else {
        this.logger.log(`User logged in via Google OAuth: ${user.email}`);
      }

      return this.generateToken(user);
    } catch (error) {
      this.logger.error(`Google OAuth error: ${error.message}`, error.stack);
      throw new UnauthorizedException('Google authentication failed');
    }
  }

  async facebookLogin(profile: any) {
    try {
      let user = await this.prisma.user.findUnique({
        where: { facebookId: profile.id },
      });
  
      if (!user) {
        // Проверяем, существует ли пользователь с таким email
        if (profile.emails && profile.emails.length > 0) {
          const existingUser = await this.prisma.user.findUnique({
            where: { email: profile.emails[0].value },
          });
  
          if (existingUser) {
            // Обновляем существующего пользователя с Facebook ID
            user = await this.prisma.user.update({
              where: { id: existingUser.id },
              data: { facebookId: profile.id },
            });
          } else {
            // Создаем нового пользователя
            user = await this.prisma.user.create({
              data: {
                email: profile.emails[0].value,
                name: profile.displayName,
                facebookId: profile.id,
              },
            });
          }
        } else {
          // Если email не предоставлен, создаем пользователя только с Facebook ID
          user = await this.prisma.user.create({
            data: {
              name: profile.displayName,
              facebookId: profile.id,
            },
          });
        }
        this.logger.log(`New user created via Facebook OAuth: ${user.email || user.id}`);
      } else {
        this.logger.log(`User logged in via Facebook OAuth: ${user.email || user.id}`);
      }
  
      return this.generateToken(user);
    } catch (error) {
      this.logger.error(`Facebook OAuth error: ${error.message}`, error.stack);
      throw new UnauthorizedException('Facebook authentication failed');
    }
  }

  private generateToken(user: any) {
    const payload = { sub: user.id, email: user.email };
    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
      },
    };
  }
}
