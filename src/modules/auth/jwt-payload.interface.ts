import type { Role } from '../../common/enums/role.enum.js';

export interface JwtPayload {
  sub: string; // user id
  role: Role;
}