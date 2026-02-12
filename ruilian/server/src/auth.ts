import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Request } from 'express';

export type JwtUserPayload = {
  sub: string;
};

export function getJwtSecret(): string {
  // 生产环境务必显式设置 JWT_SECRET
  return process.env.JWT_SECRET || 'dev-secret-change-me';
}

export async function hashPassword(password: string): Promise<string> {
  const saltRounds = 10;
  return bcrypt.hash(password, saltRounds);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signUserToken(userId: string): string {
  const secret = getJwtSecret();
  return jwt.sign({ sub: userId } satisfies JwtUserPayload, secret, { expiresIn: '30d' });
}

export function verifyUserToken(token: string): JwtUserPayload {
  const secret = getJwtSecret();
  const payload = jwt.verify(token, secret) as any;
  return { sub: String(payload?.sub || '') };
}

export function getBearerToken(req: Request): string | null {
  const h = String(req.headers.authorization || '').trim();
  const m = h.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : null;
}
