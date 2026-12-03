import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  const statuses = ['PLACED', 'PACKED', 'OUT_FOR_DELIVERY', 'DELIVERED'];
  const paymentStatuses = ['PENDING', 'PAID', 'FAILED', 'REFUNDED'];
  if (!body || (body.status === undefined && body.paymentStatus === undefined) || (body.status !== undefined && !statuses.includes(body.status)) || (body.paymentStatus !== undefined && !paymentStatuses.includes(body.paymentStatus))) return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  const { id } = await params;
  const updated = await prisma.order.updateMany({ where: { id }, data: { status: body.status, paymentStatus: body.paymentStatus } });
  if (!updated.count) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  return NextResponse.json({ order: await prisma.order.findUnique({ where: { id } }) });
}
