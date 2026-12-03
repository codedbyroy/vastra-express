import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser, requireAdmin, signSession } from '@/lib/auth';
import { createRazorpayOrder } from '@/lib/razorpay';

export async function GET() {
  const admin = await requireAdmin();
  const user = await getSessionUser();
  if (!admin && !user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ orders: await prisma.order.findMany({ where: admin ? {} : { userId: user!.id }, orderBy: { createdAt: 'desc' } }) });
}
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || !Array.isArray(body.items) || !body.items.length || body.items.length > 100 || !body.address || typeof body.address !== 'object' || Array.isArray(body.address) || !['COD', 'RAZORPAY'].includes(body.paymentMethod) || (body.couponCode !== undefined && typeof body.couponCode !== 'string') || body.items.some((item: { productId?: unknown; qty?: unknown; size?: unknown; color?: unknown }) => !item || typeof item.productId !== 'string' || !Number.isSafeInteger(item.qty) || (item.qty as number) < 1 || (item.qty as number) > 100 || (item.size !== undefined && typeof item.size !== 'string') || (item.color !== undefined && typeof item.color !== 'string'))) return NextResponse.json({ error: 'Invalid order' }, { status: 400 });
  let user = await getSessionUser();
  let newSession = false;
  if (!user) {
    if (typeof body.phone !== 'string' || !/^\d{10}$/.test(body.phone) || typeof body.name !== 'string' || !body.name.trim()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    user = await prisma.user.upsert({ where: { phone: body.phone }, create: { phone: body.phone, name: body.name.trim() }, update: {} });
    if (user.role === 'ADMIN') return NextResponse.json({ error: 'Admin must use PIN authentication' }, { status: 403 });
    newSession = true;
  }
  const token = newSession ? await signSession(user.id) : null;
  const products = await prisma.product.findMany({ where: { id: { in: body.items.map((item: { productId: string }) => item.productId) } } });
  const items: { productId: string; qty: number; size?: string; color?: string; title: string; price: number }[] = [];
  for (const item of body.items) {
    const product = products.find(p => p.id === item.productId);
    if (!product || !product.inStock || product.price < 0) return NextResponse.json({ error: 'Product unavailable' }, { status: 400 });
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
  const result = await prisma.$transaction(async tx => {
    let order = await tx.order.create({ data: { userId, addressSnapshot: JSON.stringify(body.address), itemsSnapshot: JSON.stringify(items), subtotal, discount, total, paymentMethod: body.paymentMethod } });
    const razorpayOrder = body.paymentMethod === 'RAZORPAY' ? await createRazorpayOrder(total * 100, order.id) : null;
    if (razorpayOrder) order = await tx.order.update({ where: { id: order.id }, data: { razorpayOrderId: razorpayOrder.id } });
    await tx.user.update({ where: { id: userId }, data: { totalSpent: { increment: total }, orderCount: { increment: 1 }, lastOrderAt: new Date() } });
    for (const item of items) await tx.product.update({ where: { id: item.productId }, data: { soldCount: { increment: item.qty } } });
    return { order, razorpayOrder };
  });
  const response = NextResponse.json(result, { status: 201 });
  if (token) response.cookies.set('vx_session', token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
  return response;
}
