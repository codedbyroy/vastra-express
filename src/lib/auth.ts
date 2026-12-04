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
    // A global limit cannot be bypassed with spoofed proxy headers or IP rotation.
    const window = Math.floor(Date.now() / 600000);
    const id = `admin-pin:${window}`;
    const limit = await prisma.authRateLimit.upsert({ where: { id }, create: { id, count: 1, expiresAt: new Date((window + 1) * 600000) }, update: { count: { increment: 1 } } });
    if (limit.count > 5) return false;
    const a = Buffer.from(pin), b = Buffer.from(expected);
    if (a.length === b.length && timingSafeEqual(a, b)) {
      await prisma.authRateLimit.update({ where: { id }, data: { count: { decrement: 1 } } });
      return true;
    }
  }
  return (await getSessionUser())?.role === 'ADMIN';
}
