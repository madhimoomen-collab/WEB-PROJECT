import { describe, it, expect } from 'vitest';
import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard.js';
import { Role } from '../../modules/users/schemas/user.schema.js';

function createGuard(requiredRoles?: Role[]) {
  const reflector = {
    getAllAndOverride: () => requiredRoles,
  } as unknown as Reflector;
  return new RolesGuard(reflector);
}

function createContext(user?: { role: Role }) {
  return {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  it('allows access when no role is required', () => {
    expect(createGuard(undefined).canActivate(createContext())).toBe(true);
  });

  it('allows a user with the required role', () => {
    const guard = createGuard([Role.DOCTOR]);
    expect(guard.canActivate(createContext({ role: Role.DOCTOR }))).toBe(true);
  });

  it('denies a user with the wrong role', () => {
    const guard = createGuard([Role.DOCTOR]);
    expect(guard.canActivate(createContext({ role: Role.PATIENT }))).toBe(false);
  });

  it('denies access when there is no user', () => {
    const guard = createGuard([Role.ADMIN]);
    expect(guard.canActivate(createContext())).toBe(false);
  });

  it('allows any listed role', () => {
    const guard = createGuard([Role.DOCTOR, Role.ADMIN]);
    expect(guard.canActivate(createContext({ role: Role.ADMIN }))).toBe(true);
  });
});