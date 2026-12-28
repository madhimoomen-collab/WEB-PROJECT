import { describe, it, expect, vi } from 'vitest';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { AuthService } from './auth.service.js';
import { Role } from '../../common/enums/role.enum.js';

const password = 'Password123';
const dto = {
  email: 'sarra@test.com',
  password,
  firstName: 'Sarra',
  lastName: 'Ben Ali',
  role: Role.PATIENT,
};

async function existingUser(overrides = {}) {
  return {
    id: 'u1',
    email: dto.email,
    role: Role.PATIENT,
    firstName: 'Sarra',
    lastName: 'Ben Ali',
    isActive: true,
    passwordHash: await bcrypt.hash(password, 4),
    ...overrides,
  };
}

function setup(initial?: any) {
  let user = initial;
  const usersService = {
    findByEmail: vi.fn(async () => user ?? null),
    create: vi.fn(async (data: any) => {
      user = { id: 'u1', isActive: true, ...data };
      return user;
    }),
    findByIdWithRefreshHash: vi.fn(async () => user ?? null),
    setRefreshTokenHash: vi.fn(async (_id: string, hash: string) => {
      user.refreshTokenHash = hash;
    }),
  };
  const values: Record<string, string> = {
    JWT_ACCESS_SECRET: 'access-secret',
    JWT_REFRESH_SECRET: 'refresh-secret',
  };
  const config = {
    getOrThrow: (key: string) => values[key],
    get: (key: string, fallback?: string) => values[key] ?? fallback,
  };
  const service = new AuthService(usersService as any, new JwtService({}), config as any);
  return { service, usersService };
}

describe('AuthService', () => {
  it('registers a user with a hashed password', async () => {
    const { service, usersService } = setup();

    const result = await service.register(dto);

    const saved = usersService.create.mock.calls[0][0];
    expect(saved.passwordHash).not.toBe(password);
    expect(await bcrypt.compare(password, saved.passwordHash)).toBe(true);
    expect(result.accessToken).toBeDefined();
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('rejects an email that is already used', async () => {
    const { service, usersService } = setup(await existingUser());

    await expect(service.register(dto)).rejects.toBeInstanceOf(ConflictException);
    expect(usersService.create).not.toHaveBeenCalled();
  });

  it('logs in with the right password', async () => {
    const { service } = setup(await existingUser());

    const result = await service.login({ email: dto.email, password });

    expect(result.accessToken).toBeDefined();
    expect(result.refreshToken).toBeDefined();
  });

  it('rejects a wrong password', async () => {
    const { service } = setup(await existingUser());

    await expect(service.login({ email: dto.email, password: 'wrong' })).rejects.toThrow(
      'Invalid credentials',
    );
  });

  it('gives the same error for an unknown email', async () => {
    const { service } = setup();

    await expect(service.login({ email: 'no@test.com', password })).rejects.toThrow(
      'Invalid credentials',
    );
  });

  it('rejects a disabled account', async () => {
    const { service } = setup(await existingUser({ isActive: false }));

    await expect(service.login({ email: dto.email, password })).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('rotates the refresh token', async () => {
    const { service } = setup(await existingUser());
    const first = await service.login({ email: dto.email, password });

    const second = await service.refresh(first.refreshToken);

    expect(second.refreshToken).not.toBe(first.refreshToken);
    await expect(service.refresh(first.refreshToken)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects a fake refresh token', async () => {
    const { service } = setup(await existingUser());

    await expect(service.refresh('fake')).rejects.toBeInstanceOf(UnauthorizedException);
  });
});