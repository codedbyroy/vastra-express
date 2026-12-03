import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { sendPushToUsers } from '@/lib/push';

export async function POST(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (typeof body?.title !== 'string' || !body.title.trim() || typeof body?.body !== 'string' || !body.body.trim() || !['all', 'premium'].includes(body.target) || (body.minSpent !== undefined && (typeof body.minSpent !== 'number' || !Number.isFinite(body.minSpent) || body.minSpent < 0)) || (body.url !== undefined && (typeof body.url !== 'string' || !body.url.startsWith('/') || body.url.startsWith('//')))) return NextResponse.json({ error: 'Invalid notification' }, { status: 400 });
  const subscriptions = await prisma.pushSubscription.findMany({ where: body.target === 'premium' ? { user: { role: 'CUSTOMER', totalSpent: { gte: body.minSpent ?? 10000 } } } : {} });
  const result = await sendPushToUsers(subscriptions, { title: body.title, body: body.body, url: body.url });
  return NextResponse.json({ targeted: subscriptions.length, sent: result.sent });
}
