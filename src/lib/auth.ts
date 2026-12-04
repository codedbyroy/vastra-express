import { SignJWT, jwtVerify } from 'jose';
import { cookies, headers } from 'next/headers';
import { timingSafeEqual } from 'node:crypto';
import { prisma } from './prisma';

function secret() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is required');
  return new TextEncoder().encode(process.env.JWT_SECRET);
}
export async function signSession(userId: string) {
  return new SignJWT({ phoneVerified: true }).setProtectedHeader({ alg: 'HS256' }).setSubject(userId).setIssuedAt().setExpirationTime('30d').sign(secret());
}
export async function getSessionUser() {
  const token = (await cookies()).get('vx_session')?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] });
    return payload.sub && payload.phoneVerified === true ? await prisma.user.findUnique({ where: { id: payload.sub } }) : null;
  } catch { return null; }
}
export async function requireAdmin() {
  const pin = (await headers()).get('x-admin-pin');
  const expected = process.env.ADMIN_PIN;
  if (pin && expected) {
    const a = Buffer.from(pin), b = Buffer.from(expected);
    if (a.length === b.length && timingSafeEqual(a, b)) return true;
  }
  return (await getSessionUser())?.role === 'ADMIN';
}
