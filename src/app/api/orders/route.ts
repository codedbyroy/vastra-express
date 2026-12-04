import { NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { prisma } from '@/lib/prisma';
import { getSessionUser, requireAdmin } from '@/lib/auth';
import { createRazorpayOrder } from '@/lib/razorpay';
import { expireUnpaidOrders } from '@/lib/order-expiry';
import { pagination } from '@/lib/pagination';

export async function GET(request: Request) {
  const paging = pagination(new URL(request.url).searchParams);
  if (!paging) return NextResponse.json({ error: 'Invalid pagination' }, { status: 400 });
  const admin = await requireAdmin();
  const user = await getSessionUser();
  if (!admin && !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  await expireUnpaidOrders();
  return NextResponse.json({ orders: await prisma.order.findMany({ where: admin ? {} : { userId: user!.id }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], ...paging }) });
}
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || !Array.isArray(body.items) || !body.items.length || body.items.length > 100 || !body.address || typeof body.address !== 'object' || Array.isArray(body.address) || !['COD', 'RAZORPAY'].includes(body.paymentMethod) || (body.couponCode !== undefined && typeof body.couponCode !== 'string') || body.items.some((item: { productId?: unknown; qty?: unknown; size?: unknown; color?: unknown }) => !item || typeof item.productId !== 'string' || !Number.isSafeInteger(item.qty) || (item.qty as number) < 1 || (item.qty as number) > 100 || (item.size !== undefined && typeof item.size !== 'string') || (item.color !== undefined && typeof item.color !== 'string'))) return NextResponse.json({ error: 'Invalid order' }, { status: 400 });
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const key = request.headers.get('Idempotency-Key');
  if (!key || !/^[a-zA-Z0-9_-]{16,128}$/.test(key)) return NextResponse.json({ error: 'Idempotency-Key required' }, { status: 400 });
  const idempotencyKey = `${user.id}:${key}`;
  const requestHash = createHash('sha256').update(JSON.stringify(body)).digest('hex');
  await expireUnpaidOrders();
  const existing = await prisma.order.findUnique({ where: { idempotencyKey } });
  if (existing && existing.requestHash !== requestHash) return NextResponse.json({ error: 'Idempotency key reused with different order' }, { status: 409 });
  if (existing?.status === 'EXPIRED') return NextResponse.json({ error: 'Order expired; use a new idempotency key' }, { status: 409 });
  if (existing) return NextResponse.json({ order: existing, razorpayOrder: existing.razorpayOrderId ? { id: existing.razorpayOrderId, amount: existing.total * 100, currency: 'INR' } : null });
  const addressFields = ['houseName', 'landmark', 'mohalla', 'village'];
  if (addressFields.some(field => typeof body.address[field] !== 'string' || !body.address[field].trim() || body.address[field].length > 200) || typeof body.address.phone !== 'string' || !/^\d{10}$/.test(body.address.phone)) return NextResponse.json({ error: 'Invalid address' }, { status: 400 });
  const products = await prisma.product.findMany({ where: { id: { in: body.items.map((item: { productId: string }) => item.productId) } } });
  const items: { productId: string; qty: number; size?: string; color?: string; title: string; price: number }[] = [];
  for (const item of body.items) {
    const product = products.find(p => p.id === item.productId);
    if (!product || !product.inStock || product.price < 0) return NextResponse.json({ error: 'Product unavailable' }, { status: 400 });
    const validVariant = (value: string, selected: unknown) => { try { const options = JSON.parse(value); return Array.isArray(options) && options.every(v => typeof v === 'string') && (options.length === 0 ? selected === undefined || selected === '' : typeof selected === 'string' && options.includes(selected)); } catch { return false; } };
    if (!validVariant(product.sizes, item.size) || !validVariant(product.colors, item.color)) return NextResponse.json({ error: 'Invalid product variant' }, { status: 400 });
    items.push({ productId: product.id, qty: item.qty, size: item.size, color: item.color, title: product.title, price: product.price });
  }
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  if (!Number.isSafeInteger(subtotal) || subtotal > 2147483647) return NextResponse.json({ error: 'Order total too large' }, { status: 400 });
  let discount = 0;
  if (body.couponCode) {
    const offer = await prisma.offer.findUnique({ where: { code: body.couponCode } });
    if (!offer || !offer.isActive || subtotal < offer.minOrder) return NextResponse.json({ error: 'Invalid coupon' }, { status: 400 });
    discount = Math.min(subtotal, Math.max(0, Math.floor(subtotal * offer.discountPct / 100) + offer.flatDiscount));
  }
  const total = subtotal - discount;
  if (body.paymentMethod === 'RAZORPAY' && total === 0) return NextResponse.json({ error: 'Razorpay order total must be positive' }, { status: 400 });
  const userId = user.id;
  try {
  const result = await prisma.$transaction(async tx => {
    for (const item of items) {
      const updated = await tx.product.updateMany({ where: { id: item.productId, inStock: true, stockQuantity: { gte: item.qty } }, data: { stockQuantity: { decrement: item.qty }, soldCount: { increment: item.qty } } });
      if (!updated.count) throw new Error('INSUFFICIENT_STOCK');
      await tx.product.updateMany({ where: { id: item.productId, stockQuantity: 0 }, data: { inStock: false } });
    }
    let order = await tx.order.create({ data: { userId, idempotencyKey, requestHash, addressSnapshot: JSON.stringify(body.address), itemsSnapshot: JSON.stringify(items), subtotal, discount, total, paymentMethod: body.paymentMethod } });
    const razorpayOrder = body.paymentMethod === 'RAZORPAY' ? await createRazorpayOrder(total * 100, order.id) : null;
    if (razorpayOrder) order = await tx.order.update({ where: { id: order.id }, data: { razorpayOrderId: razorpayOrder.id } });
    await tx.user.update({ where: { id: userId }, data: { totalSpent: { increment: total }, orderCount: { increment: 1 }, lastOrderAt: new Date() } });
    return { order, razorpayOrder };
  });
  return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const duplicate = await prisma.order.findUnique({ where: { idempotencyKey } });
    if (duplicate && duplicate.requestHash !== requestHash) return NextResponse.json({ error: 'Idempotency key reused with different order' }, { status: 409 });
    if (duplicate) return NextResponse.json({ order: duplicate, razorpayOrder: duplicate.razorpayOrderId ? { id: duplicate.razorpayOrderId, amount: duplicate.total * 100, currency: 'INR' } : null });
    if (error instanceof Error && error.message === 'INSUFFICIENT_STOCK') return NextResponse.json({ error: 'Insufficient stock' }, { status: 409 });
    return NextResponse.json({ error: 'Could not place order' }, { status: 503 });
  }
}
