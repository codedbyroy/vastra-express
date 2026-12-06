import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser, signSession } from '@/lib/auth';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (typeof body?.phone !== 'string' || !/^\d{10}$/.test(body.phone) || typeof body?.name !== 'string' || !body.name.trim()) return NextResponse.json({ error: 'Valid phone and name required' }, { status: 400 });
  if (typeof body?.pin !== 'string' || !/^\d{4,6}$/.test(body.pin)) return NextResponse.json({ error: 'Valid 4 to 6 digit PIN required' }, { status: 400 });
  const window = Math.floor(Date.now() / 600000);
  const client = request.headers.get('x-real-ip')?.trim() || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (client && client.length <= 100) {
    const id = `client:${client}:${window}`;
    const clientLimit = await prisma.authRateLimit.upsert({ where: { id }, create: { id, count: 1, expiresAt: new Date((window + 1) * 600000) }, update: { count: { increment: 1 } } });
    if (clientLimit.count > 20) return NextResponse.json({ error: 'Too many attempts' }, { status: 429 });
  }
  const limitKey = `${body.phone}:${window}:check`;
  const limit = await prisma.authRateLimit.upsert({ where: { id: limitKey }, create: { id: limitKey, count: 1, expiresAt: new Date((window + 1) * 600000) }, update: { count: { increment: 1 } } });
  if (limit.count > 5) return NextResponse.json({ error: 'Too many attempts' }, { status: 429 });
  const failureKey = `pinfail:${body.phone}`;
  const now = new Date();
  const failure = await prisma.authRateLimit.findUnique({ where: { id: failureKey } });
  const lockoutError = 'Too many wrong PIN attempts. Try again tomorrow or contact the shop. / बहुत बार गलत पिन। कल प्रयास करें या दुकान से संपर्क करें।';
  if (failure && failure.expiresAt >= now && failure.count >= 10) return NextResponse.json({ error: lockoutError }, { status: 429 });
  let user = await prisma.user.findUnique({ where: { phone: body.phone }, include: { addresses: true } });
  if (user?.role === 'ADMIN') return NextResponse.json({ error: 'Admin must use PIN authentication' }, { status: 403 });
  if (user && !user.pinHash) return NextResponse.json({ error: 'Account requires shopkeeper PIN activation / कृपया दुकानदार से पिन सक्रिय करवाएं' }, { status: 403 });
  if (!user) {
    const salt = randomBytes(16).toString('hex');
    const pinHash = `${salt}:${scryptSync(body.pin, salt, 64).toString('hex')}`;
    await prisma.user.upsert({ where: { phone: body.phone }, create: { phone: body.phone, name: body.name.trim(), pinHash }, update: {} });
    user = await prisma.user.findUniqueOrThrow({ where: { phone: body.phone }, include: { addresses: true } });
  }
  if (user.role === 'ADMIN') return NextResponse.json({ error: 'Admin must use PIN authentication' }, { status: 403 });
  if (!user.pinHash) return NextResponse.json({ error: 'Account requires shopkeeper PIN activation / कृपया दुकानदार से पिन सक्रिय करवाएं' }, { status: 403 });
  const [salt, hash] = user.pinHash.split(':');
  const expected = Buffer.from(hash || '', 'hex');
  const actual = scryptSync(body.pin, salt || '', 64);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    const attemptTime = new Date();
    const expiresAt = new Date(attemptTime.getTime() + 24 * 60 * 60 * 1000);
    await prisma.authRateLimit.updateMany({ where: { id: failureKey, expiresAt: { lt: attemptTime } }, data: { count: 0, expiresAt } });
    const attempts = await prisma.authRateLimit.upsert({ where: { id: failureKey }, create: { id: failureKey, count: 1, expiresAt }, update: { count: { increment: 1 } } });
    if (attempts.count >= 10) return NextResponse.json({ error: lockoutError }, { status: 429 });
    return NextResponse.json({ error: 'Wrong PIN / गलत पिन' }, { status: 401 });
  }
  await prisma.authRateLimit.deleteMany({ where: { id: failureKey } });
  const { addresses, pinHash: _pinHash, ...profile } = user;
  void _pinHash;
  const response = NextResponse.json({ user: profile, addresses });
  response.cookies.set('vx_session', await signSession(user.id), { httpOnly: true, secure: request.url.startsWith('https://') || request.headers.get('x-forwarded-proto') === 'https', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
  return response;
}
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ user: null, addresses: [] });
  const addresses = await prisma.address.findMany({ where: { userId: user.id } });
  const { pinHash: _pinHash, ...profile } = user;
  void _pinHash;
  return NextResponse.json({ user: profile, addresses });
}
export async function DELETE(request: Request) {
  const response = NextResponse.json({ ok: true });
  response.cookies.set('vx_session', '', { httpOnly: true, path: '/', maxAge: 0, sameSite: 'lax', secure: request.url.startsWith('https://') || request.headers.get('x-forwarded-proto') === 'https' });
  return response;
}
