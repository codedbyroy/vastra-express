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
  if (order.status !== 'DELIVERED') return NextResponse.json({ error: 'Order is not delivered' }, { status: 409 });
  let address: unknown;
  try { address = JSON.parse(order.addressSnapshot); } catch { address = null; }
  const snapshot = address && typeof address === 'object' && !Array.isArray(address)
    ? { ...address, returnReason: body.reason.trim() }
    : { originalAddressSnapshot: order.addressSnapshot, returnReason: body.reason.trim() };
  const updated = await prisma.order.updateMany({ where: { id, userId: user.id, status: 'DELIVERED', addressSnapshot: order.addressSnapshot }, data: { status: 'RETURN_REQUESTED', addressSnapshot: JSON.stringify(snapshot) } });
  if (!updated.count) return NextResponse.json({ error: 'Order changed; please try again' }, { status: 409 });
  return NextResponse.json({ order: await prisma.order.findUnique({ where: { id } }) });
}
