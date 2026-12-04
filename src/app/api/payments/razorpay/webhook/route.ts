import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyWebhookSignature } from '@/lib/razorpay';
import { recordCapturedPayment } from '@/lib/record-payment';
export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifyWebhookSignature(raw, request.headers.get('x-razorpay-signature') ?? '')) return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  let event;
  try { event = JSON.parse(raw); } catch { return NextResponse.json({ error: 'Invalid payload' }, { status: 400 }); }
  if (!event || typeof event !== 'object' || Array.isArray(event)) return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  const eventId = request.headers.get('x-razorpay-event-id');
  if (!eventId || eventId.length > 200) return NextResponse.json({ error: 'Event ID required' }, { status: 400 });
  const payment = event.payload?.payment?.entity;
  if (event?.event === 'payment.captured' && (typeof payment?.order_id !== 'string' || typeof payment?.id !== 'string')) return NextResponse.json({ error: 'Invalid payment' }, { status: 400 });
  try {
    if (await prisma.webhookEvent.findUnique({ where: { id: eventId } })) return NextResponse.json({ ok: true });
    if (event?.event === 'payment.captured') {
      const order = await prisma.order.findUnique({ where: { razorpayOrderId: payment.order_id } });
      if (!order || order.paymentMethod !== 'RAZORPAY' || payment.amount !== order.total * 100 || payment.currency !== 'INR') throw new Error('Invalid payment');
      await recordCapturedPayment(order.id, payment.id);
    }
    if (event?.event === 'refund.processed') {
      const refund = event.payload?.refund?.entity;
      if (typeof refund?.payment_id !== 'string' || refund.status !== 'processed' || !Number.isSafeInteger(refund.amount)) throw new Error('Invalid refund');
      const order = await prisma.order.findUnique({ where: { razorpayPaymentId: refund.payment_id } });
      if (!order || order.paymentMethod !== 'RAZORPAY' || order.total * 100 !== refund.amount || !['REFUND_PENDING', 'REFUNDED'].includes(order.paymentStatus)) throw new Error('Invalid refund transition');
      await prisma.order.updateMany({ where: { id: order.id, status: order.status, paymentStatus: { in: ['REFUND_PENDING', 'REFUNDED'] }, razorpayPaymentId: refund.payment_id }, data: { paymentStatus: 'REFUNDED', ...(order.status === 'RETURN_REQUESTED' ? { status: 'RETURNED' } : {}) } });
    }
    await prisma.webhookEvent.create({ data: { id: eventId } });
  } catch {
    if (await prisma.webhookEvent.findUnique({ where: { id: eventId } })) return NextResponse.json({ ok: true });
    return NextResponse.json({ error: 'Event processing failed' }, { status: 409 });
  }
  return NextResponse.json({ ok: true });
}
