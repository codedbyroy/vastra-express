import { NextResponse } from 'next/server';
import { createHash } from 'node:crypto';
import { prisma } from '@/lib/prisma';
import { getSessionUser, requireAdmin } from '@/lib/auth';
import { createRazorpayOrder, findRazorpayOrder } from '@/lib/razorpay';
import type { Order } from '@prisma/client';
import { expireUnpaidOrders } from '@/lib/order-expiry';
import { pagination } from '@/lib/pagination';


async function orderResponse(order: Order, status = 200) {
  if (order.paymentMethod !== 'RAZORPAY') return NextResponse.json({ order, razorpayOrder: null }, { status });
  if (order.status === 'EXPIRED') return NextResponse.json({ error: 'Order expired; use a new idempotency key' }, { status: 409 });
  if (order.razorpayOrderId) return NextResponse.json({ order, razorpayOrder: { id: order.razorpayOrderId, amount: order.total * 100, currency: 'INR' } }, { status });
  const now = new Date();
  const leaseUntil = new Date(now.getTime() + 5 * 60 * 1000);
  const leaseId = `razorpay-order:${order.id}`;
  await prisma.authRateLimit.upsert({ where: { id: leaseId }, create: { id: leaseId, count: 0, expiresAt: now }, update: {} });
  const claim = await prisma.authRateLimit.updateMany({ where: { id: leaseId, expiresAt: { lte: now } }, data: { count: { increment: 1 }, expiresAt: leaseUntil } });
  if (!claim.count) return NextResponse.json({ error: 'Payment order creation pending; retry later' }, { status: 503 });
  try {
    const current = await prisma.order.findUnique({ where: { id: order.id } });
    if (!current || current.status !== 'PLACED' || current.paymentStatus !== 'PENDING') throw new Error('Order no longer payable');
    if (current.razorpayOrderId) return orderResponse(current, status);
    const lease = await prisma.authRateLimit.findUniqueOrThrow({ where: { id: leaseId } });
    const razorpayOrder = (lease.count > 1 ? await findRazorpayOrder(order.id, order.createdAt) : null) ?? await createRazorpayOrder(order.total * 100, order.id);
    if (razorpayOrder.amount !== order.total * 100 || razorpayOrder.currency !== 'INR') throw new Error('Razorpay order mismatch');
    const updated = await prisma.order.update({ where: { id: order.id }, data: { razorpayOrderId: razorpayOrder.id } });
    if (updated.status === 'EXPIRED') return NextResponse.json({ error: 'Order expired; use a new idempotency key' }, { status: 409 });
    return NextResponse.json({ order: updated, razorpayOrder }, { status });
  } catch {
    return NextResponse.json({ error: 'Payment order creation pending; retry later' }, { status: 503 });
  }
}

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
  if (existing) return orderResponse(existing);
  const addressFields = ['houseName', 'landmark', 'mohalla', 'village'];
  if (addressFields.some(field => typeof body.address[field] !== 'string' || !body.address[field].trim() || body.address[field].length > 200) || typeof body.address.phone !== 'string' || !/^\d{10}$/.test(body.address.phone)) return NextResponse.json({ error: 'Invalid address' }, { status: 400 });
  const products = await prisma.product.findMany({ where: { id: { in: body.items.map((item: { productId: string }) => item.productId) } } });
  const items: { productId: string; qty: number; size?: string; color?: string; title: string; price: number; variantId?: string }[] = [];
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
      const variants = await tx.productVariant.count({ where: { productId: item.productId } });
      if (variants) {
        const variant = await tx.productVariant.findUnique({ where: { productId_size_color: { productId: item.productId, size: item.size || '', color: item.color || '' } } });
        if (!variant) throw new Error('INSUFFICIENT_STOCK');
        const reserved = await tx.productVariant.updateMany({ where: { id: variant.id, stockQuantity: { gte: item.qty } }, data: { stockQuantity: { decrement: item.qty } } });
        if (!reserved.count) throw new Error('INSUFFICIENT_STOCK');
        item.variantId = variant.id;
      }
      const updated = await tx.product.updateMany({ where: { id: item.productId, inStock: true, stockQuantity: { gte: item.qty } }, data: { stockQuantity: { decrement: item.qty }, soldCount: { increment: item.qty } } });
      if (!updated.count) throw new Error('INSUFFICIENT_STOCK');
      await tx.product.updateMany({ where: { id: item.productId, stockQuantity: 0 }, data: { inStock: false } });
    }
    const order = await tx.order.create({ data: { userId, idempotencyKey, requestHash, addressSnapshot: JSON.stringify(body.address), itemsSnapshot: JSON.stringify(items), subtotal, discount, total, paymentMethod: body.paymentMethod } });
    await tx.user.update({ where: { id: userId }, data: { totalSpent: { increment: total }, orderCount: { increment: 1 }, lastOrderAt: new Date() } });
    return order;
  });
  return orderResponse(result, 201);
  } catch (error) {
    const duplicate = await prisma.order.findUnique({ where: { idempotencyKey } });
    if (duplicate && duplicate.requestHash !== requestHash) return NextResponse.json({ error: 'Idempotency key reused with different order' }, { status: 409 });
    if (duplicate) return orderResponse(duplicate);
    if (error instanceof Error && error.message === 'INSUFFICIENT_STOCK') return NextResponse.json({ error: 'Insufficient stock' }, { status: 409 });
    return NextResponse.json({ error: 'Could not place order' }, { status: 503 });
  }
}
