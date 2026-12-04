import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { pagination } from '@/lib/pagination';
import { expireUnpaidOrders } from '@/lib/order-expiry';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const paging = pagination(params);
  if (!paging) return NextResponse.json({ error: 'Invalid pagination' }, { status: 400 });
  await expireUnpaidOrders();
  const category = params.get('category');
  const q = params.get('q');
  const products = await prisma.product.findMany({ where: {
    ...(category ? { category } : {}),
    ...(params.get('newArrival') === 'true' ? { isNewArrival: true } : {}),
    ...(q ? { OR: [{ title: { contains: q } }, { titleHi: { contains: q } }] } : {}),
  }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], ...paging });
  return NextResponse.json({ products });
}
export async function POST(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  const body = await request.json().catch(() => null);
  const strings = ['title', 'titleHi', 'description', 'descriptionHi', 'category'] as const;
  const lists = ['sizes', 'colors', 'images'] as const;
  if (!body || strings.some(k => typeof body[k] !== 'string') || lists.some(k => typeof body[k] !== 'string' && (!Array.isArray(body[k]) || body[k].some((v: unknown) => typeof v !== 'string'))) || (body.stockQuantity !== undefined && (!Number.isSafeInteger(body.stockQuantity) || body.stockQuantity < 0)) || !Number.isSafeInteger(body.price) || body.price < 0 || !Number.isSafeInteger(body.mrp) || body.mrp < 0 || (body.inStock !== undefined && typeof body.inStock !== 'boolean') || (body.isNewArrival !== undefined && typeof body.isNewArrival !== 'boolean')) return NextResponse.json({ error: 'Invalid product' }, { status: 400 });
  const product = await prisma.product.create({ data: { title: body.title, titleHi: body.titleHi, description: body.description, descriptionHi: body.descriptionHi, category: body.category, price: body.price, mrp: body.mrp, stockQuantity: body.stockQuantity, sizes: typeof body.sizes === 'string' ? body.sizes : JSON.stringify(body.sizes), colors: typeof body.colors === 'string' ? body.colors : JSON.stringify(body.colors), images: typeof body.images === 'string' ? body.images : JSON.stringify(body.images), inStock: (body.stockQuantity ?? 0) > 0, isNewArrival: body.isNewArrival } });
  return NextResponse.json({ product }, { status: 201 });
}
