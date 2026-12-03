import { createHmac, timingSafeEqual } from 'node:crypto';
import Razorpay from 'razorpay';

function mockMode() {
  const key = process.env.RAZORPAY_KEY_ID;
  return !key || key.startsWith('rzp_test_placeholder');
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
