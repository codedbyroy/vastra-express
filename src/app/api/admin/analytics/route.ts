import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const params = new URL(request.url).searchParams;
  const minSpent = Number(params.get('minSpent') ?? 10000);
  const minOrders = Number(params.get('minOrders') ?? 0);
  const sortBy = params.get('sortBy') ?? 'spent';
  if (!Number.isFinite(minSpent) || minSpent < 0 || !Number.isInteger(minOrders) || minOrders < 0 || !['spent', 'orders', 'recent'].includes(sortBy)) return NextResponse.json({ error: 'Invalid filters' }, { status: 400 });
  const [revenue, totalOrders, totalCustomers, lowStockCount, allProducts, premiumCustomers] = await Promise.all([
    prisma.order.aggregate({ where: { paymentStatus: 'PAID', status: { notIn: ['CANCELLED', 'EXPIRED', 'RETURNED'] } }, _sum: { total: true } }), prisma.order.count(),
    prisma.user.count({ where: { role: 'CUSTOMER' } }), prisma.product.count({ where: { stockQuantity: { lte: 5 } } }),
    prisma.product.findMany({ orderBy: { soldCount: 'desc' } }),
    prisma.user.findMany({ where: { role: 'CUSTOMER', totalSpent: { gte: minSpent }, orderCount: { gte: minOrders } }, orderBy: sortBy === 'orders' ? { orderCount: 'desc' } : sortBy === 'recent' ? { lastOrderAt: 'desc' } : { totalSpent: 'desc' } }),
  ]);
  return NextResponse.json({ summary: { totalRevenue: revenue._sum.total ?? 0, totalOrders, totalCustomers, lowStockCount }, topProducts: allProducts.slice(0, 10), allProducts, premiumCustomers });
}
