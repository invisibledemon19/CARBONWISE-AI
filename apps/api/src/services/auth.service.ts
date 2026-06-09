import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { prisma } from '../db/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { RegisterRequest, LoginRequest, AuthResponse } from '@cw/types';

export class AuthService {
  private static jwtSecret = process.env.JWT_SECRET || 'supersecretkey';
  private static accessTokenExpiry = process.env.JWT_EXPIRES_IN || '15m';

  static async register(data: RegisterRequest): Promise<AuthResponse> {
    const existingUser = await prisma.user.findFirst({
      where: {
        email: data.email,
        deletedAt: null,
      },
    });

    if (existingUser) {
      throw new AppError('Email is already registered', 400, 'EMAIL_EXISTS');
    }

    if (!data.password) {
      throw new AppError('Password is required', 400, 'BAD_REQUEST');
    }

    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(data.password, saltRounds);

    const user = await prisma.user.create({
      data: {
        email: data.email,
        passwordHash,
        region: data.region,
        locale: data.locale || 'en',
      },
    });

    const accessToken = this.generateToken(user);

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        region: user.region,
        locale: user.locale,
      },
    };
  }

  static async login(data: LoginRequest): Promise<AuthResponse> {
    const user = await prisma.user.findFirst({
      where: {
        email: data.email,
        deletedAt: null,
      },
    });

    if (!user) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    if (!data.password) {
      throw new AppError('Password is required', 400, 'BAD_REQUEST');
    }

    const isMatch = await bcrypt.compare(data.password, user.passwordHash);
    if (!isMatch) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const accessToken = this.generateToken(user);

    return {
      accessToken,
      user: {
        id: user.id,
        email: user.email,
        region: user.region,
        locale: user.locale,
      },
    };
  }

  static async getProfile(userId: string) {
    const user = await prisma.user.findFirst({
      where: {
        id: userId,
        deletedAt: null,
      },
      select: {
        id: true,
        email: true,
        region: true,
        locale: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new AppError('User not found', 404, 'NOT_FOUND');
    }

    return user;
  }

  static async softDeleteUser(userId: string): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || user.deletedAt) {
      throw new AppError('User not found', 404, 'NOT_FOUND');
    }

    await prisma.user.update({
      where: { id: userId },
      data: { deletedAt: new Date() },
    });
  }

  private static generateToken(user: { id: string; email: string; region: string; locale: string }): string {
    return jwt.sign(
      {
        id: user.id,
        email: user.email,
        region: user.region,
        locale: user.locale,
      },
      this.jwtSecret,
      { expiresIn: this.accessTokenExpiry as any }
    );
  }
}
