import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (typeof body?.reason !== 'string' || !body.reason.trim() || body.reason.trim().length > 500) return NextResponse.json({ error: 'Valid return reason required' }, { status: 400 });
  const { id } = await params;
  const order = await prisma.order.findFirst({ where: { id, userId: user.id } });
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  if (order.status !== 'DELIVERED' || order.paymentStatus !== 'PAID' || !order.deliveredAt || order.deliveredAt < cutoff || order.deliveredAt > new Date()) return NextResponse.json({ error: 'Order is not eligible for return' }, { status: 409 });
  const updated = await prisma.order.updateMany({ where: { id, userId: user.id, status: 'DELIVERED', paymentStatus: 'PAID', deliveredAt: { gte: cutoff, lte: new Date() } }, data: { status: 'RETURN_REQUESTED', returnReason: body.reason.trim() } });
  if (!updated.count) return NextResponse.json({ error: 'Order changed; please try again' }, { status: 409 });
  return NextResponse.json({ order: await prisma.order.findUnique({ where: { id } }) });
}
