import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { expireUnpaidOrders } from '@/lib/order-expiry';

export async function POST() {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  await expireUnpaidOrders();
  return NextResponse.json({ ok: true });
}
