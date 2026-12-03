import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (typeof body?.endpoint !== 'string' || typeof body?.keys?.p256dh !== 'string' || !body.keys.p256dh || typeof body?.keys?.auth !== 'string' || !body.keys.auth) return NextResponse.json({ error: 'Invalid subscription' }, { status: 400 });
  try { if (new URL(body.endpoint).protocol !== 'https:') throw new Error(); } catch { return NextResponse.json({ error: 'Invalid subscription endpoint' }, { status: 400 }); }
  const user = await getSessionUser();
  const data = { p256dh: body.keys.p256dh, auth: body.keys.auth, userId: user?.id ?? null };
  const subscription = await prisma.pushSubscription.upsert({ where: { endpoint: body.endpoint }, create: { endpoint: body.endpoint, ...data }, update: data });
  return NextResponse.json({ subscription }, { status: 201 });
}
