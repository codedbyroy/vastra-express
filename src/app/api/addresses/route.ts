import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ addresses: await prisma.address.findMany({ where: { userId: user.id } }) });
}
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const body = await request.json().catch(() => null);
  const fields = ['houseName', 'landmark', 'mohalla', 'village', 'phone'] as const;
  if (!body || fields.some(field => typeof body[field] !== 'string') || !/^\d{10}$/.test(body.phone) || (body.isDefault !== undefined && typeof body.isDefault !== 'boolean')) return NextResponse.json({ error: 'Invalid address' }, { status: 400 });
  const address = await prisma.address.create({ data: { userId: user.id, houseName: body.houseName, landmark: body.landmark, mohalla: body.mohalla, village: body.village, phone: body.phone, isDefault: body.isDefault } });
  return NextResponse.json({ address }, { status: 201 });
}
