import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { id } = await params;
  return NextResponse.json({ variants: await prisma.productVariant.findMany({ where: { productId: id } }) });
}

export async function PUT(request: Request, { params }: Context) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body.size !== 'string' || typeof body.color !== 'string' || !Number.isSafeInteger(body.stockQuantity) || body.stockQuantity < 0 || body.stockQuantity > 2147483647) return NextResponse.json({ error: 'Invalid variant' }, { status: 400 });
  const { id } = await params;
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  const valid = (value: string, selected: string) => { try { const options = JSON.parse(value); return Array.isArray(options) && (options.length ? options.includes(selected) : selected === ''); } catch { return false; } };
  if (!valid(product.sizes, body.size) || !valid(product.colors, body.color)) return NextResponse.json({ error: 'Invalid variant' }, { status: 400 });
  const variant = await prisma.$transaction(async tx => {
    const variant = await tx.productVariant.upsert({ where: { productId_size_color: { productId: id, size: body.size, color: body.color } }, create: { productId: id, size: body.size, color: body.color, stockQuantity: body.stockQuantity }, update: { stockQuantity: body.stockQuantity } });
    const total = await tx.productVariant.aggregate({ where: { productId: id }, _sum: { stockQuantity: true } });
    await tx.product.update({ where: { id }, data: { stockQuantity: total._sum.stockQuantity ?? 0, inStock: (total._sum.stockQuantity ?? 0) > 0 } });
    return variant;
  });
  return NextResponse.json({ variant });
}
