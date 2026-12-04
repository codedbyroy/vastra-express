import { prisma } from './prisma';
import { refundPayment } from './razorpay';

// An expired reservation may still receive a captured payment. Refund it, never revive it.
export async function recordCapturedPayment(orderId: string, paymentId: string) {
  const paid = await prisma.order.updateMany({ where: { id: orderId, status: { notIn: ['EXPIRED', 'RETURN_REQUESTED', 'RETURNED'] }, paymentStatus: { in: ['PENDING', 'PAID'] }, OR: [{ razorpayPaymentId: null }, { razorpayPaymentId: paymentId }] }, data: { paymentStatus: 'PAID', razorpayPaymentId: paymentId } });
  if (paid.count) return;
  const claimed = await prisma.order.updateMany({ where: { id: orderId, status: 'EXPIRED', paymentStatus: { in: ['PENDING', 'REFUND_PENDING'] }, OR: [{ razorpayPaymentId: null }, { razorpayPaymentId: paymentId }] }, data: { paymentStatus: 'REFUND_PENDING', razorpayPaymentId: paymentId } });
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (order?.paymentStatus === 'REFUNDED' && order.razorpayPaymentId === paymentId) return;
  if (!claimed.count || !order) throw new Error('Invalid payment transition');
  await refundPayment(paymentId, orderId, order.total * 100);
  await prisma.order.updateMany({ where: { id: orderId, status: 'EXPIRED', paymentStatus: 'REFUND_PENDING', razorpayPaymentId: paymentId }, data: { paymentStatus: 'REFUNDED' } });
}
