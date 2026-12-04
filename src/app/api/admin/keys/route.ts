import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';

export async function GET() {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const keyId = process.env.RAZORPAY_KEY_ID || '';
  return NextResponse.json({
    razorpayKeyId: keyId ? `••••${keyId.length > 4 ? keyId.slice(-4) : ''}` : '',
    isTestPlaceholder: !keyId || keyId.startsWith('rzp_test_placeholder'),
    razorpaySecretConfigured: Boolean(process.env.RAZORPAY_KEY_SECRET),
    razorpayWebhookConfigured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
    vapidConfigured: Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY),
    cloudinaryConfigured: Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET),
    twilioConfigured: Boolean(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_VERIFY_SERVICE_SID),
    adminPinConfigured: Boolean(process.env.ADMIN_PIN),
    shopPhone: process.env.SHOP_PHONE || process.env.NEXT_PUBLIC_SHOP_PHONE || '',
  }, { headers: { 'Cache-Control': 'no-store' } });
}
