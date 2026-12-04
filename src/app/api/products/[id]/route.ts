import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import type { Prisma } from '@prisma/client';

type Context = { params: Promise<{ id: string }> };
export async function GET(_request: Request, { params }: Context) {
  const product = await prisma.product.findUnique({ where: { id: (await params).id } });
  return product ? NextResponse.json({ product }) : NextResponse.json({ error: 'Product not found' }, { status: 404 });
}
export async function PATCH(request: Request, { params }: Context) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object' || Array.isArray(body)) return NextResponse.json({ error: 'Invalid product' }, { status: 400 });
  const data: Prisma.ProductUpdateInput = {};
  if ('stockDelta' in body && (!Number.isSafeInteger(body.stockDelta) || Math.abs(body.stockDelta) > 2147483647 || 'stockQuantity' in body || 'inStock' in body)) return NextResponse.json({ error: 'Invalid product' }, { status: 400 });
  for (const key of ['price', 'mrp', 'stockQuantity'] as const) if (key in body) { if (!Number.isSafeInteger(body[key]) || body[key] < 0) return NextResponse.json({ error: 'Invalid product' }, { status: 400 }); data[key] = body[key]; }
  for (const key of ['inStock', 'isNewArrival'] as const) if (key in body) { if (typeof body[key] !== 'boolean') return NextResponse.json({ error: 'Invalid product' }, { status: 400 }); data[key] = body[key]; }
  if (typeof body.stockQuantity === 'number') data.inStock = body.stockQuantity > 0;
  else if ('inStock' in body) return NextResponse.json({ error: 'Set stockQuantity to change availability' }, { status: 400 });
  for (const key of ['title', 'titleHi'] as const) if (key in body) { if (typeof body[key] !== 'string') return NextResponse.json({ error: 'Invalid product' }, { status: 400 }); data[key] = body[key]; }
  for (const key of ['sizes', 'colors', 'images'] as const) if (key in body) { if (typeof body[key] !== 'string' && (!Array.isArray(body[key]) || body[key].some((v: unknown) => typeof v !== 'string'))) return NextResponse.json({ error: 'Invalid product' }, { status: 400 }); data[key] = typeof body[key] === 'string' ? body[key] : JSON.stringify(body[key]); }
  const id = (await params).id;
  if (!await prisma.product.findUnique({ where: { id } })) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  if (('stockQuantity' in body || 'stockDelta' in body || 'sizes' in body || 'colors' in body) && await prisma.productVariant.count({ where: { productId: id } })) return NextResponse.json({ error: 'Manage stock through variants' }, { status: 400 });
  if ('stockDelta' in body) {
    const delta = body.stockDelta as number;
    const product = await prisma.$transaction(async tx => {
      const result = await tx.product.updateMany({
        where: { id, stockQuantity: { gte: Math.max(0, -delta), lte: Math.min(2147483647, 2147483647 - delta) } },
        data: { ...data, stockQuantity: { increment: delta } },
      });
      if (!result.count) return null;
      const updated = await tx.product.findUniqueOrThrow({ where: { id } });
      return tx.product.update({ where: { id }, data: { inStock: updated.stockQuantity > 0 } });
    });
    return product ? NextResponse.json({ product }) : NextResponse.json({ error: 'Invalid stock quantity' }, { status: 400 });
  }
  return NextResponse.json({ product: await prisma.product.update({ where: { id }, data }) });
}
export async function DELETE(_request: Request, { params }: Context) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  const result = await prisma.product.deleteMany({ where: { id: (await params).id } });
  return result.count ? NextResponse.json({ ok: true }) : NextResponse.json({ error: 'Product not found' }, { status: 404 });
}
