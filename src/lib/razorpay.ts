import { createHmac, timingSafeEqual } from 'node:crypto';
import Razorpay from 'razorpay';

function mockMode() {
  const key = process.env.RAZORPAY_KEY_ID;
  return process.env.NODE_ENV !== 'production' && (!key || key.startsWith('rzp_test_placeholder'));
}
function verify(value: string, signature: string, secret: string | undefined) {
  if (mockMode() && signature === 'sig_test_ok') return true;
  if (!secret || !/^[a-f\d]{64}$/i.test(signature)) return false;
  const expected = createHmac('sha256', secret).update(value).digest();
  const actual = Buffer.from(signature, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
export async function createRazorpayOrder(amountPaise: number, receipt: string) {
  if (mockMode()) return { id: 'order_test_' + Date.now(), amount: amountPaise, currency: 'INR', isMock: true };
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret || key_id.startsWith('rzp_test_placeholder')) throw new Error('Razorpay credentials are required');
  return new Razorpay({ key_id, key_secret }).orders.create({ amount: amountPaise, currency: 'INR', receipt });
}
export function verifyRazorpaySignature(orderId: string, paymentId: string, signature: string) {
  return verify(`${orderId}|${paymentId}`, signature, process.env.RAZORPAY_KEY_SECRET);
}
export function verifyWebhookSignature(rawBody: string, signature: string) {
  return verify(rawBody, signature, process.env.RAZORPAY_WEBHOOK_SECRET);
}

export async function refundPayment(paymentId: string, orderId: string, amount: number) {
  const key = process.env.RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key || !secret || key.startsWith('rzp_test_placeholder')) throw new Error('Razorpay credentials are required for refunds');
  const response = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/refund`, {
    method: 'POST',
    headers: { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}`, 'Content-Type': 'application/json', 'X-Refund-Idempotency': orderId },
    body: JSON.stringify({ amount, speed: 'normal' }),
  });
  if (!response.ok) throw new Error('Refund request failed');
  const refund = await response.json();
  if (refund.status !== 'processed') throw new Error('Refund pending; retry after processing');
}

export async function isCapturedPayment(paymentId: string, orderId: string, amount: number) {
  if (mockMode()) return true;
  const key = process.env.RAZORPAY_KEY_ID, secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key || !secret) return false;
  const response = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`, { headers: { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString('base64')}` } });
  if (!response.ok) return false;
  const payment = await response.json();
  return payment.status === 'captured' && payment.order_id === orderId && payment.amount === amount && payment.currency === 'INR';
}
