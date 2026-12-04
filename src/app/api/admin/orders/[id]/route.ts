import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { refundPayment } from '@/lib/razorpay';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || (body.status === undefined && body.paymentStatus === undefined) || (body.status !== undefined && typeof body.status !== 'string') || (body.paymentStatus !== undefined && typeof body.paymentStatus !== 'string')) return NextResponse.json({ error: 'Invalid status' }, { status: 400 });
  const { id } = await params;
  const order = await prisma.order.findUnique({ where: { id } });
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  const next: Record<string, string> = { PLACED: 'PACKED', PACKED: 'OUT_FOR_DELIVERY', OUT_FOR_DELIVERY: 'DELIVERED', RETURN_REQUESTED: 'RETURNED' };
  if (body.status !== undefined && body.status !== next[order.status]) return NextResponse.json({ error: 'Invalid order transition' }, { status: 409 });
  if (body.paymentStatus !== undefined && !(order.paymentMethod === 'COD' && ((order.paymentStatus === 'PENDING' && body.paymentStatus === 'PAID' && (body.status === 'DELIVERED' || order.status === 'DELIVERED')) || (order.paymentStatus === 'PAID' && body.paymentStatus === 'REFUNDED' && order.status === 'RETURN_REQUESTED' && body.status === 'RETURNED')))) return NextResponse.json({ error: 'Invalid payment transition' }, { status: 409 });
  if (body.status && order.paymentMethod === 'RAZORPAY' && order.paymentStatus !== 'PAID' && !(body.status === 'RETURNED' && ['REFUND_PENDING', 'REFUNDED'].includes(order.paymentStatus))) return NextResponse.json({ error: 'Payment required' }, { status: 409 });
  const paymentStatus = body.paymentStatus;
  if (body.status === 'RETURNED' && ['PAID', 'REFUND_PENDING'].includes(order.paymentStatus)) {
    if (order.paymentMethod === 'COD') {
      if (body.paymentStatus !== 'REFUNDED') return NextResponse.json({ error: 'Confirm manual refund with paymentStatus REFUNDED' }, { status: 409 });
    } else {
      if (!order.razorpayPaymentId) return NextResponse.json({ error: 'Payment ID missing' }, { status: 409 });
      const claimed = order.paymentStatus === 'REFUND_PENDING' ? { count: 1 } : await prisma.order.updateMany({ where: { id, status: 'RETURN_REQUESTED', paymentStatus: 'PAID' }, data: { paymentStatus: 'REFUND_PENDING' } });
      if (!claimed.count) return NextResponse.json({ error: 'Order changed; please try again' }, { status: 409 });
      try { await refundPayment(order.razorpayPaymentId, order.id, order.total * 100); }
      catch { return NextResponse.json({ error: 'Refund pending or unavailable' }, { status: 503 }); }
      await prisma.order.updateMany({ where: { id, status: 'RETURN_REQUESTED', paymentStatus: 'REFUND_PENDING' }, data: { status: 'RETURNED', paymentStatus: 'REFUNDED' } });
      return NextResponse.json({ order: await prisma.order.findUnique({ where: { id } }) });
    }
  }
  const updated = await prisma.order.updateMany({ where: { id, status: order.status, paymentStatus: order.paymentStatus }, data: { status: body.status, paymentStatus, ...(body.status === 'DELIVERED' ? { deliveredAt: new Date() } : {}) } });
  if (!updated.count) return NextResponse.json({ error: 'Order changed; please try again' }, { status: 409 });
  return NextResponse.json({ order: await prisma.order.findUnique({ where: { id } }) });
}
