import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser } from '@/lib/auth';
import { isCapturedPayment, verifyRazorpaySignature } from '@/lib/razorpay';
import { recordCapturedPayment } from '@/lib/record-payment';
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  if (!body || ['orderId', 'razorpay_order_id', 'razorpay_payment_id', 'razorpay_signature'].some(k => typeof body[k] !== 'string' || !body[k])) return NextResponse.json({ error: 'Invalid payment' }, { status: 400 });
  const order = await prisma.order.findFirst({ where: { id: body.orderId, userId: user.id, paymentMethod: 'RAZORPAY', razorpayOrderId: body.razorpay_order_id } });
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  if (!verifyRazorpaySignature(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature)) return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  try { if (!await isCapturedPayment(body.razorpay_payment_id, body.razorpay_order_id, order.total * 100)) return NextResponse.json({ error: 'Payment not captured' }, { status: 409 }); } catch { return NextResponse.json({ error: 'Payment verification unavailable' }, { status: 503 }); }
  try { await recordCapturedPayment(order.id, body.razorpay_payment_id); }
  catch { return NextResponse.json({ error: 'Payment processing or refund pending; retry later' }, { status: 503 }); }
  return NextResponse.json({ order: await prisma.order.findUnique({ where: { id: order.id } }) });
}
