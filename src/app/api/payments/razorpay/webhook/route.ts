import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyWebhookSignature } from '@/lib/razorpay';
export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifyWebhookSignature(raw, request.headers.get('x-razorpay-signature') ?? '')) return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  let event;
  try { event = JSON.parse(raw); } catch { return NextResponse.json({ error: 'Invalid payload' }, { status: 400 }); }
  const eventId = request.headers.get('x-razorpay-event-id');
  if (!eventId || eventId.length > 200) return NextResponse.json({ error: 'Event ID required' }, { status: 400 });
  const payment = event.payload?.payment?.entity;
  if (event?.event === 'payment.captured' && (typeof payment?.order_id !== 'string' || typeof payment?.id !== 'string')) return NextResponse.json({ error: 'Invalid payment' }, { status: 400 });
  try {
    await prisma.$transaction(async tx => {
      await tx.webhookEvent.create({ data: { id: eventId } });
      if (event?.event === 'payment.captured') {
        const order = await tx.order.findUnique({ where: { razorpayOrderId: payment.order_id } });
        if (!order || order.paymentMethod !== 'RAZORPAY' || payment.amount !== order.total * 100 || payment.currency !== 'INR') throw new Error('Invalid payment');
        const updated = await tx.order.updateMany({ where: { id: order.id, paymentStatus: { in: ['PENDING', 'PAID'] }, status: { notIn: ['RETURN_REQUESTED', 'RETURNED'] }, OR: [{ razorpayPaymentId: null }, { razorpayPaymentId: payment.id }] }, data: { paymentStatus: 'PAID', razorpayPaymentId: payment.id } });
        if (!updated.count && !(order.paymentStatus === 'REFUNDED' && order.razorpayPaymentId === payment.id)) throw new Error('Invalid payment transition');
      }
    });
  } catch {
    if (await prisma.webhookEvent.findUnique({ where: { id: eventId } })) return NextResponse.json({ ok: true });
    return NextResponse.json({ error: 'Event processing failed' }, { status: 409 });
  }
  return NextResponse.json({ ok: true });
}
