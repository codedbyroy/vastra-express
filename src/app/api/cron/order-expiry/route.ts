import { timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { expireUnpaidOrders } from '@/lib/order-expiry';

// Schedule a POST to this endpoint with Authorization: Bearer <CRON_SECRET>.
export async function POST(request: Request) {
  const secret = process.env.CRON_SECRET;
  const provided = request.headers.get('authorization') ?? '';
  const expected = secret ? `Bearer ${secret}` : '';
  const actualBytes = Buffer.from(provided);
  const expectedBytes = Buffer.from(expected);
  if (!secret || actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const processed = await expireUnpaidOrders();
  return NextResponse.json({ processed });
}
