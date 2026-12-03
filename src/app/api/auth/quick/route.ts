import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getSessionUser, signSession } from '@/lib/auth';

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (typeof body?.phone !== 'string' || !/^\d{10}$/.test(body.phone) || typeof body?.name !== 'string' || !body.name.trim()) return NextResponse.json({ error: 'Valid phone and name required' }, { status: 400 });
  const user = await prisma.user.upsert({ where: { phone: body.phone }, create: { phone: body.phone, name: body.name.trim() }, update: {}, include: { addresses: true } });
  if (user.role === 'ADMIN') return NextResponse.json({ error: 'Admin must use PIN authentication' }, { status: 403 });
  const { addresses, ...profile } = user;
  const response = NextResponse.json({ user: profile, addresses });
  response.cookies.set('vx_session', await signSession(user.id), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 60 * 60 * 24 * 30 });
  return response;
}
export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ user: null, addresses: [] });
  const addresses = await prisma.address.findMany({ where: { userId: user.id } });
  return NextResponse.json({ user, addresses });
}
export async function DELETE() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set('vx_session', '', { httpOnly: true, path: '/', maxAge: 0, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' });
  return response;
}
