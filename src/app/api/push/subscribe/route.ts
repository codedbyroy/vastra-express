import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { isAllowedPushEndpoint } from '@/lib/push';

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const window = Math.floor(Date.now() / 600000);
  const id = `push:${user.id}:${window}`;
  const limit = await prisma.authRateLimit.upsert({ where: { id }, create: { id, count: 1, expiresAt: new Date((window + 1) * 600000) }, update: { count: { increment: 1 } } });
  if (limit.count > 10) return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  const body = await request.json().catch(() => null);
  if (typeof body?.endpoint !== 'string' || typeof body?.keys?.p256dh !== 'string' || !body.keys.p256dh || typeof body?.keys?.auth !== 'string' || !body.keys.auth) return NextResponse.json({ error: 'Invalid subscription' }, { status: 400 });
  if (!isAllowedPushEndpoint(body.endpoint)) return NextResponse.json({ error: 'Invalid subscription endpoint' }, { status: 400 });
  const data = { p256dh: body.keys.p256dh, auth: body.keys.auth, userId: user.id };
  const subscription = await prisma.pushSubscription.upsert({ where: { endpoint: body.endpoint }, create: { endpoint: body.endpoint, ...data }, update: data });
  return NextResponse.json({ subscription }, { status: 201 });
}
