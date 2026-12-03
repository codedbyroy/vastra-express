import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyWebhookSignature } from '@/lib/razorpay';
export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifyWebhookSignature(raw, request.headers.get('x-razorpay-signature') ?? '')) return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  let event;
  try { event = JSON.parse(raw); } catch { return NextResponse.json({ error: 'Invalid payload' }, { status: 400 }); }
  if (event?.event === 'payment.captured') {
    const payment = event.payload?.payment?.entity;
    if (typeof payment?.order_id !== 'string' || typeof payment?.id !== 'string') return NextResponse.json({ error: 'Invalid payment' }, { status: 400 });
    await prisma.order.updateMany({ where: { razorpayOrderId: payment.order_id, paymentMethod: 'RAZORPAY', OR: [{ razorpayPaymentId: null }, { razorpayPaymentId: payment.id }] }, data: { paymentStatus: 'PAID', razorpayPaymentId: payment.id } });
  }
  return NextResponse.json({ ok: true });
}
