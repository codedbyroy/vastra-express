import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
export async function GET() {
  return NextResponse.json({ offers: await prisma.offer.findMany({ where: { isActive: true }, orderBy: { createdAt: 'desc' } }) });
}
export async function POST(request: Request) {
  if (!await requireAdmin()) return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Invalid offer' }, { status: 400 });
  if (typeof body.id === 'string') {
    if (body.isActive !== undefined && typeof body.isActive !== 'boolean') return NextResponse.json({ error: 'Invalid offer' }, { status: 400 });
    const existing = await prisma.offer.findUnique({ where: { id: body.id } });
    if (!existing) return NextResponse.json({ error: 'Offer not found' }, { status: 404 });
    return NextResponse.json({ offer: await prisma.offer.update({ where: { id: body.id }, data: { isActive: body.isActive ?? !existing.isActive } }) });
  }
  if (['title', 'titleHi', 'code'].some(k => typeof body[k] !== 'string' || !body[k].trim()) || ['discountPct', 'flatDiscount', 'minOrder'].some(k => body[k] !== undefined && (!Number.isSafeInteger(body[k]) || body[k] < 0)) || body.discountPct > 100 || (body.isActive !== undefined && typeof body.isActive !== 'boolean') || (body.bannerColor !== undefined && typeof body.bannerColor !== 'string')) return NextResponse.json({ error: 'Invalid offer' }, { status: 400 });
  if (await prisma.offer.findUnique({ where: { code: body.code } })) return NextResponse.json({ error: 'Offer code already exists' }, { status: 409 });
  const offer = await prisma.offer.create({ data: { title: body.title, titleHi: body.titleHi, code: body.code, discountPct: body.discountPct, flatDiscount: body.flatDiscount, minOrder: body.minOrder, isActive: body.isActive, bannerColor: body.bannerColor } });
  return NextResponse.json({ offer }, { status: 201 });
}
